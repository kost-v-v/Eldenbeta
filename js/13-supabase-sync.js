/* Shared campaign sync with database-enforced private character sheets. */
(() => {
'use strict';
const authStore=(()=>{
 const dbName='eldenbeta-auth-persistence',storeName='sessions';let dbPromise;
 const db=()=>dbPromise||(dbPromise=new Promise((resolve,reject)=>{if(!('indexedDB' in window))return reject(Error('IndexedDB недоступен'));const req=indexedDB.open(dbName,1);req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains(storeName))req.result.createObjectStore(storeName)};req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error||Error('Не удалось открыть хранилище авторизации'))}));
 const idb=async(mode,fn)=>{const d=await db();return new Promise((resolve,reject)=>{const tx=d.transaction(storeName,mode),st=tx.objectStore(storeName);let req;try{req=fn(st)}catch(e){reject(e);return}if(req){req.onsuccess=()=>resolve(req.result??null);req.onerror=()=>reject(req.error)}else{tx.oncomplete=()=>resolve(null);tx.onerror=()=>reject(tx.error)}})};
 return {getItem:async key=>{try{const v=await idb('readonly',st=>st.get(key));if(v!==null&&v!==undefined)return v}catch(e){console.warn('Auth IndexedDB read fallback',e)}try{const v=localStorage.getItem(key);if(v!==null){try{await idb('readwrite',st=>st.put(v,key))}catch(e){}return v}}catch(e){}return null},setItem:async(key,value)=>{try{await idb('readwrite',st=>st.put(value,key))}catch(e){console.warn('Auth IndexedDB write fallback',e);try{localStorage.setItem(key,value)}catch(x){console.error('Не удалось сохранить сессию авторизации',x)}}},removeItem:async key=>{try{await idb('readwrite',st=>st.delete(key))}catch(e){}try{localStorage.removeItem(key)}catch(e){}}};
})();
try{navigator.storage?.persist?.().catch(()=>{})}catch(e){}
const client=window.supabase.createClient('https://wpvivtfpqflkjnrzbnnh.supabase.co','sb_publishable_jew_aIbUyf2ZVEBjQHAwnA_l4ep7Fu2',{auth:{storage:authStore,persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
const $=id=>document.getElementById(id), panel=$('cloudAuthPanel'),status=$('cloudAuthStatus'),message=$('cloudAuthMessage'),layout=document.querySelector('.layout'),form=$('cloudLoginForm'),email=$('cloudEmail'),password=$('cloudPassword'),login=$('cloudLoginButton'),signup=$('cloudSignupButton'),logout=$('cloudLogoutButton'),party=$('partyCards');
let user=null,isMaster=false,loaded=false,starting=null,channel=null,timer=null,writing=false,saveRetryCount=0,lastUpdate=null,members=[],publicCards=[],pendingSnapshot=null,lastSharedSnapshot=null,lastSharedSerialized=null,lastCharSnapshot=new Map(),pendingSheetRefresh=false,pendingCharReload=false,reloadInFlight=false;
const say=(s,k='info')=>{message.textContent=s;message.dataset.kind=k};
const escapeHtml=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const meaningful=x=>!!x&&typeof x==='object'&&Object.keys(x).length>0;
const shared=x=>{const y=JSON.parse(JSON.stringify(x||{}));delete y.chars;return y};
const backup=()=>{try{localStorage.setItem('lb_party_v2',JSON.stringify(data))}catch(e){}};
function authUI(session){const yes=!!session?.user;document.body.classList.toggle('cloud-ready',yes&&loaded);document.body.classList.toggle('is-master-account',yes&&isMaster);panel.classList.toggle('signed-in',yes);status.textContent=yes?'ОБЛАКО · '+(isMaster?'МАСТЕР':'УЧАСТНИК'):'ОБЛАКО · НЕ ВОЙДЕН';$('cloudSignedEmail').textContent=yes?session.user.email:'';logout.hidden=!yes;form.hidden=yes;if(layout)layout.setAttribute('aria-hidden',yes?'false':'true');const role=$('roleLabel');if(role)role.textContent=yes?(isMaster?'МАСТЕР КАМПАНИИ':'УЧАСТНИК КАМПАНИИ'):'НЕ АВТОРИЗОВАН';document.querySelector('.role')?.setAttribute('hidden','')}
async function getShared(){const r=await client.from('campaign_state').select('data,updated_at').eq('id','main').maybeSingle();if(r.error)throw r.error;return r.data}
async function getChars(){const r=await client.from('campaign_characters').select('slot,owner_user_id,character_data').order('slot');if(r.error)throw r.error;return(r.data||[]).map(x=>({...x.character_data,_slot:x.slot,_owner:x.owner_user_id}))}
async function getPublicCards(){const r=await client.from('campaign_character_public').select('slot,name,player,race,klass,level,hp,maxhp,avatar_data').order('slot');if(r.error)throw r.error;publicCards=r.data||[];window.eldenbetaPublicCards=publicCards}
async function getMembers(){const r=await client.from('campaign_members').select('user_id,email').order('email');if(r.error)throw r.error;members=r.data||[]}
function renderPublicParty(){
 if(!party)return;
 party.innerHTML=publicCards.map(card=>{
  const ownIndex=data.chars.findIndex(c=>Number(c._slot)===Number(card.slot));
  const canOpen=isMaster||ownIndex>=0;
  const image=card.avatar_data?'<img class="party-card-portrait" src="'+escapeHtml(card.avatar_data)+'" alt="Портрет персонажа"/>':'<div class="party-card-placeholder">✦</div>';
  const who=card.player||'Игрок не назначен';
  const hp=Math.max(0,Number(card.hp)||0),max=Math.max(0,Number(card.maxhp)||0),pct=max?Math.max(0,Math.min(100,hp/max*100)):0;return '<article class="party-character-card'+(canOpen?' is-editable':' is-locked')+'"><div class="party-card-image">'+image+'</div><div class="party-card-info"><div class="row between"><span class="pill">СЛОТ '+card.slot+'</span><span class="small">УРОВЕНЬ '+(card.level||1)+'</span></div><h3>'+escapeHtml(card.name||'Безымянный герой')+'</h3><p class="muted">'+escapeHtml([card.race,card.klass].filter(Boolean).join(' · ')||'Раса и класс не указаны')+'</p><p class="small">'+escapeHtml(who)+'</p><div class="party-card-hp"><div class="party-card-hp-label"><span>ЗДОРОВЬЕ</span><strong>'+hp+' / '+max+' ОЗ</strong></div><div class="party-card-hpbar"><i style="width:'+pct+'%"></i></div></div><div class="row" style="justify-content:flex-end">'+(canOpen?'<button class="btn" data-open-slot="'+card.slot+'">Открыть свой лист</button>':'<span class="party-lock-label">🔒 Лист закрыт</span>')+'</div></div></article>';
 }).join('');
 party.querySelectorAll('[data-open-slot]').forEach(button=>button.addEventListener('click',()=>{
  const slot=Number(button.dataset.openSlot),idx=data.chars.findIndex(c=>Number(c._slot)===slot);
  if(idx<0)return;say('Открываем твой лист персонажа…','info');window.openChar(idx);
 }));
}
function renderAssignments(){
 if(!isMaster||!party)return;let root=$('characterAssignments');if(!root){root=document.createElement('div');root.id='characterAssignments';root.className='panel';party.insertAdjacentElement('afterend',root)}
 const opts='<option value="">Не назначен</option>'+members.map(m=>'<option value="'+m.user_id+'">'+escapeHtml(m.email)+'</option>').join('');
 root.innerHTML='<h3>Доступ к листам персонажей</h3><p class="small muted">Назначай зарегистрированного участника на слот. Мастер видит все листы, игрок — только назначенный ему.</p>'+Array.from({length:6},(_,i)=>{const slot=i+1,c=data.chars.find(x=>Number(x._slot)===slot);return '<label class="row between" style="margin:10px 0">Слот '+slot+' · '+escapeHtml(c?.name||'Персонаж')+'<select data-slot="'+slot+'" style="max-width:360px">'+opts+'</select></label>'}).join('');
 root.querySelectorAll('select[data-slot]').forEach(sel=>{const slot=Number(sel.dataset.slot),c=data.chars.find(x=>Number(x._slot)===slot);sel.value=c?c._owner||'':'';sel.addEventListener('change',async()=>{sel.disabled=true;try{const r=await client.from('campaign_characters').update({owner_user_id:sel.value||null}).eq('slot',slot).select('slot');if(r.error)throw r.error;if(!r.data?.length)throw Error('Назначение не сохранено');await reloadChars();say('Доступ к слоту '+slot+' обновлён','success')}catch(e){say('Ошибка назначения: '+e.message,'error')}finally{sel.disabled=false}})})
}
const clone=x=>JSON.parse(JSON.stringify(x??{}));
const charPayload=c=>{const x={...(c||{})};delete x._slot;delete x._owner;return x};
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function mergeRemote(base,local,remote){
 const out={...(remote||{})},keys=new Set([...Object.keys(base||{}),...Object.keys(local||{}),...Object.keys(remote||{})]);
 for(const key of keys){if(!same(local?.[key],base?.[key])){if(Object.prototype.hasOwnProperty.call(local||{},key))out[key]=local[key];else delete out[key]}}
 return out;
}
function setSyncBase(snapshot){
 lastSharedSnapshot=clone(shared(snapshot));lastSharedSerialized=JSON.stringify(lastSharedSnapshot);
 lastCharSnapshot=new Map((snapshot.chars||[]).filter(c=>Number(c._slot)).map(c=>[Number(c._slot),clone(charPayload(c))]));
}
function renderCurrentSheetPreservingFocus(){
 const root=document.getElementById('sheet');
 if(!root||!root.classList.contains('active')||!data.chars.length||typeof window.renderSheet!=='function')return;
 // Focus may belong to a health/rest modal outside #sheet; preserve that control too.
 const slotBefore=Number(root.dataset.characterSlot)||null;
 // Re-anchor the renderer to the character already visible on screen. During render,
 // char() intentionally ignores the DOM slot, so a stale activeCharacterSlot would
 // otherwise redraw a different character into the currently open sheet.
 if(slotBefore!==null){
  const visibleMatches=data.chars.filter(c=>Number(c?._slot)===slotBefore);
  if(visibleMatches.length!==1){console.warn('Не удалось безопасно обновить видимый лист: слот '+slotBefore+' недоступен или неоднозначен.');return}
  setActiveCharacterSlot(slotBefore);
 }
 const active=document.activeElement;
 const focused=active instanceof HTMLElement&&active!==document.body&&active!==document.documentElement?active:null;
 const keepValue=focused&&(focused instanceof HTMLInputElement||focused instanceof HTMLTextAreaElement);
 const value=keepValue?focused.value:null;
 const start=keepValue&&typeof focused.selectionStart==='number'?focused.selectionStart:null;
 const end=keepValue&&typeof focused.selectionEnd==='number'?focused.selectionEnd:null;
 const direction=keepValue?focused.selectionDirection:null;
 try{
  if(typeof window.eldenbetaWithCharacterSheetRender==='function')window.eldenbetaWithCharacterSheetRender(()=>window.renderSheet());
  else window.renderSheet();
 }catch(e){console.warn(e);return}
 const slotAfter=Number(root.dataset.characterSlot)||null;
 const sameCharacter=slotBefore!==null&&slotBefore===slotAfter;
 // Preserve an in-progress edit only when the refresh still targets the same character.
 // Reusing a focused DOM input after a slot switch can write the previous character's
 // unsaved value into the newly selected character.
 if(focused&&focused.isConnected&&sameCharacter){
  if(keepValue){focused.value=value;if(start!==null&&end!==null)try{focused.setSelectionRange(start,end,direction||'none')}catch(e){}}
  if(document.activeElement!==focused)try{focused.focus({preventScroll:true})}catch(e){focused.focus()}
 }else if(focused&&focused.isConnected){
  try{focused.blur()}catch(e){}
 }
 pendingSheetRefresh=false;
}
window.eldenbetaRefreshCharacterSheet=renderCurrentSheetPreservingFocus;
function refresh(renderCurrent=true){
 try{renderPublicParty()}catch(e){console.warn(e)}
 if(renderCurrent)try{renderCurrentSheetPreservingFocus()}catch(e){console.warn(e)}
 for(const fn of ['renderLogs','renderBestiary','renderLore','renderGM','renderMapPins','renderShared','renderTreasury'])try{if(typeof window[fn]==='function')window[fn]()}catch(e){console.warn(e)}
 renderAssignments();document.querySelectorAll('.navbtn[data-view="sheet"]').forEach(b=>b.hidden=!isMaster&&!data.chars.length);
 if(!isMaster&&!data.chars.length&&document.getElementById('sheet')?.classList.contains('active'))window.show('party');
}
document.addEventListener('focusout',()=>{if(pendingSheetRefresh)setTimeout(()=>renderCurrentSheetPreservingFocus(),0)});
async function reloadChars(){
 if(pendingSnapshot||writing){pendingCharReload=true;return}
 if(reloadInFlight){pendingCharReload=true;return}
 reloadInFlight=true;
 try{
  do{
   pendingCharReload=false;
   if(pendingSnapshot||writing){pendingCharReload=true;break}
   // Preserve the selected DB slot while keeping the UI pointer as the array index.
   const remote=await getChars();
   if(pendingSnapshot||writing){pendingCharReload=true;break}
   // The rendered sheet is the source of truth for identity. The array pointer can
   // briefly lag behind the visible sheet during async refreshes or legacy handlers.
   const sheetRoot=document.getElementById('sheet');
   const renderedSlot=sheetRoot?.classList.contains('active')?Number(sheetRoot.dataset.characterSlot)||null:null;
   const indexedSlot=Number(data.chars?.[current]?._slot)||null;
   const selectedSlot=renderedSlot||Number(activeCharacterSlot)||indexedSlot;
   const selectedCharacter=selectedSlot===null?data.chars?.[current]:data.chars.find(c=>Number(c._slot)===selectedSlot);
   const before=JSON.stringify(charPayload(selectedCharacter));
   const merged=[];let dirty=false;
   for(const rc of remote){
    const slot=Number(rc._slot);
    if(!Number.isInteger(slot)||slot<1||slot>6)continue;
    const local=data.chars.find(c=>Number(c._slot)===slot);
    const base=lastCharSnapshot.get(slot)||charPayload(rc);
    const mergedPayload=mergeRemote(base,charPayload(local||rc),charPayload(rc));
    if(!same(mergedPayload,charPayload(rc)))dirty=true;
    merged.push({...mergedPayload,_slot:slot,_owner:rc._owner});
    lastCharSnapshot.set(slot,clone(charPayload(rc)));
   }
   // A stable slot order makes UI indices deterministic for both master and players.
   merged.sort((a,b)=>Number(a._slot)-Number(b._slot));
   data.chars=merged;
   setActiveCharacterSlot(selectedSlot);
   await getPublicCards();
   if(pendingSnapshot||writing){pendingCharReload=true;if(dirty)queueSave();break}
   backup();
   const activeAfter=data.chars[current];
   const activeSlotAfter=Number(activeAfter?._slot)||null;
   const changed=selectedSlot!==activeSlotAfter||before!==JSON.stringify(charPayload(activeAfter));
   refresh(changed);
   if(dirty)queueSave();
  }while(pendingCharReload&&!pendingSnapshot&&!writing);
 }finally{
  reloadInFlight=false;
  if(pendingCharReload&&!pendingSnapshot&&!writing){
   pendingCharReload=false;
   Promise.resolve().then(()=>reloadChars().catch(console.warn));
  }
 }
}
async function saveCloud(snapshot){
 if(!user||!loaded)return;
 const stamp=new Date().toISOString(),sharedPayload=shared(snapshot),sharedSerialized=JSON.stringify(sharedPayload);
 if(sharedSerialized!==lastSharedSerialized){
  const r=await client.from('campaign_state').update({data:sharedPayload,updated_at:stamp,updated_by:user.id}).eq('id','main').select('updated_at');
  if(r.error)throw r.error;if(!r.data?.length)throw Error('Нет прав на запись общих данных');
  lastUpdate=r.data[0].updated_at;lastSharedSnapshot=clone(sharedPayload);lastSharedSerialized=sharedSerialized;
 }
 for(const c of(snapshot.chars||[])){
  const slot=Number(c._slot);if(!slot)continue;
  const cd=charPayload(c),serialized=JSON.stringify(cd);
  if(serialized===JSON.stringify(lastCharSnapshot.get(slot)))continue;
  const u=await client.from('campaign_characters').update({character_data:cd,updated_at:stamp}).eq('slot',slot).select('slot');
  if(u.error)throw u.error;if(!u.data?.length)throw Error('Нет прав на изменение листа слота '+slot);
  lastCharSnapshot.set(slot,clone(cd));
 }
}
async function flushSaveQueue(){
 if(!user||!loaded||!pendingSnapshot){timer=null;return}
 if(writing){clearTimeout(timer);timer=setTimeout(flushSaveQueue,180);return}
 timer=null;
 const snapshot=pendingSnapshot;pendingSnapshot=null;writing=true;
 let retryPaused=false;
 try{
  await saveCloud(snapshot);
  saveRetryCount=0;
  say('Изменения сохранены','success');
 }
 catch(e){
  console.error(e);
  if(!pendingSnapshot)pendingSnapshot=snapshot;
  saveRetryCount++;
  const delay=Math.min(1000*Math.pow(2,Math.min(saveRetryCount-1,5)),30000);
  retryPaused=saveRetryCount>=6;
  say('Ошибка облачного сохранения: '+e.message+(retryPaused?' Автоповторы приостановлены; после следующего изменения попробуем снова.':''),'error');
  if(!retryPaused)timer=setTimeout(flushSaveQueue,delay);
 }
 finally{
  writing=false;
  if(pendingSnapshot&&!retryPaused&&!timer){clearTimeout(timer);timer=setTimeout(flushSaveQueue,1000)}
  else if(!pendingSnapshot&&pendingCharReload){pendingCharReload=false;reloadChars().catch(console.warn)}
 }
}
function snapshotHasChanges(snapshot){
 if(JSON.stringify(shared(snapshot))!==lastSharedSerialized)return true;
 for(const c of (snapshot.chars||[])){
  const slot=Number(c._slot);if(!Number.isInteger(slot)||slot<1)continue;
  const base=lastCharSnapshot.get(slot);
  if(!base||!same(charPayload(c),base))return true;
 }
 return false;
}
function queueSave(){
 if(!user||!loaded)return;
 const snapshot=clone(data);
 // A character switch or a modal's temporary input must not count as a data edit.
 // Otherwise a no-op save can defer a realtime refresh from another device.
 if(!snapshotHasChanges(snapshot)){backup();return}
 pendingSnapshot=snapshot;saveRetryCount=0;backup();clearTimeout(timer);timer=setTimeout(flushSaveQueue,500);say('Есть несохранённые изменения…','pending');
}
 // Last-resort delegated persistence: several sheet controls are created dynamically.
 // Their own handlers update the active character; this schedules the same cloud queue
 // after those handlers have committed the edited value.
 document.addEventListener('change',e=>{
  const target=e.target;
  if(!loaded||!user||!target?.closest?.('#sheet'))return;
  // Selecting another sheet and editing staged HP values are not character-data mutations.
  if(target.id==='charSelect'||target.matches?.('#healthAmount,#healthMaxAmount,#healthTempAmount'))return;
  queueMicrotask(()=>{if(loaded&&user)queueSave()});
 },true);
function connectRealtime(){
 if(channel)client.removeChannel(channel);
 channel=client.channel('eldenbeta-campaign')
 .on('postgres_changes',{event:'UPDATE',schema:'public',table:'campaign_state',filter:'id=eq.main'},p=>{
  if(!p.new||!meaningful(p.new.data)||p.new.updated_by===user?.id)return;
  const remote=p.new.data,local=shared(data),base=lastSharedSnapshot||{},merged=mergeRemote(base,local,remote);
  const localChanges=!same(merged,remote);
  lastSharedSnapshot=clone(remote);lastSharedSerialized=JSON.stringify(remote);lastUpdate=p.new.updated_at;
  data={...merged,chars:data.chars};backup();refresh(false);
  if(localChanges)queueSave();else say('Получены изменения общей кампании','success');
 })
 .on('postgres_changes',{event:'*',schema:'public',table:'campaign_characters'},()=>{
  if(writing||pendingSnapshot){pendingCharReload=true;return}
  reloadChars().catch(console.warn)
 })
 .on('postgres_changes',{event:'*',schema:'public',table:'campaign_character_public'},()=>{getPublicCards().then(renderPublicParty).catch(console.warn)})
 .on('postgres_changes',{event:'INSERT',schema:'public',table:'campaign_members'},()=>{if(isMaster)getMembers().then(renderAssignments).catch(console.warn)})
 .subscribe(s=>{if(s==='SUBSCRIBED')say('Облако подключено. Листы защищены правами базы данных.','success');if(s==='CHANNEL_ERROR'||s==='TIMED_OUT')say('Потеряно соединение с обновлениями…','error')})
}
let cloudPollBusy=false;
async function pollCloudChanges(){
 if(cloudPollBusy||!user||!loaded||document.visibilityState==='hidden'||pendingSnapshot||writing)return;
 cloudPollBusy=true;
 try{
  const [remoteChars,remoteShared]=await Promise.all([getChars(),getShared()]);
  if(pendingSnapshot||writing)return;
  const changed=remoteChars.some(rc=>!same(charPayload(rc),lastCharSnapshot.get(Number(rc._slot))||{}));
  if(changed)await reloadChars();
  if(remoteShared?.updated_at&&remoteShared.updated_at!==lastUpdate&&meaningful(remoteShared.data)){
   const remote=remoteShared.data,local=shared(data),base=lastSharedSnapshot||{},merged=mergeRemote(base,local,remote),localChanges=!same(merged,remote);
   lastSharedSnapshot=clone(remote);lastSharedSerialized=JSON.stringify(remote);lastUpdate=remoteShared.updated_at;
   data={...merged,chars:data.chars};backup();refresh(false);
   if(localChanges)queueSave();
  }
 }catch(e){console.warn('Резервная синхронизация:',e)}
 finally{cloudPollBusy=false}
}
setInterval(pollCloudChanges,5000);
window.addEventListener('focus',()=>pollCloudChanges());
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')pollCloudChanges()});
function preferredCharacterSlot(){
 const sheetRoot=document.getElementById('sheet');
 // If a sheet is already visible, its rendered DB slot outranks stale in-memory pointers.
 const renderedSlot=sheetRoot?.classList.contains('active')?Number(sheetRoot.dataset.characterSlot)||null:null;
 return renderedSlot||Number(activeCharacterSlot)||Number(data.chars?.[current]?._slot)||null;
}
window.eldenbetaPreferredCharacterSlot=preferredCharacterSlot;
async function start(session){
 if(!session?.user||starting===session.user.id)return;if(user?.id===session.user.id&&loaded)return;starting=session.user.id;
 try{
  const activeSession=await client.auth.getSession();if(activeSession.error)throw activeSession.error;session=activeSession.data.session||session;user=session.user;isMaster=user.app_metadata?.role==='master';if(typeof master!=='undefined')master=isMaster;authUI(session);say('Загружаем кампанию и доступные листы…','pending');
  const profile=await client.from('campaign_members').upsert({user_id:user.id,email:user.email||''},{onConflict:'user_id'});if(profile.error)throw profile.error;
  const row=await getShared();
  if(meaningful(row?.data)){data={...row.data};lastUpdate=row.updated_at||null;}
  else{const local=localStorage.getItem('lb_party_v2'),old=local?JSON.parse(local):data,s=shared(old);const w=await client.from('campaign_state').update({data:s,updated_at:new Date().toISOString(),updated_by:user.id}).eq('id','main').select('updated_at');if(w.error)throw w.error;if(!w.data?.length)throw Error('Не удалось загрузить начальные данные');data=s;lastUpdate=w.data[0].updated_at}
  data.chars=await getChars();data.chars.sort((a,b)=>Number(a._slot)-Number(b._slot));await getPublicCards();await getMembers();
  // Resolve selection at commit time, after all startup awaits. The user may have
  // switched sheets while Supabase requests were in flight.
  const rememberedSlot=preferredCharacterSlot();setActiveCharacterSlot(rememberedSlot);loaded=true;setSyncBase(data);backup();authUI(session);refresh(true);connectRealtime();say(isMaster?'Вход мастера выполнен: доступны все шесть листов.':data.chars.length?'Загружен только назначенный этому аккаунту лист.':'Персонаж ещё не назначен мастером. Общая кампания доступна.','success')
 }catch(e){console.error(e);user=null;isMaster=false;loaded=false;authUI(null);say('Ошибка подключения: '+e.message,'error')}finally{starting=null}
}
login.addEventListener('click',()=>{});form.addEventListener('submit',async e=>{e.preventDefault();if(!email.value.trim()||!password.value)return say('Введи почту и пароль','error');login.disabled=signup.disabled=true;try{const r=await client.auth.signInWithPassword({email:email.value.trim(),password:password.value});if(r.error)throw r.error;await start(r.data.session)}catch(x){say(x.message,'error')}finally{login.disabled=signup.disabled=false}});
signup.addEventListener('click',async()=>{if(!email.value.trim()||!password.value)return say('Для регистрации введи почту и пароль','error');if(password.value.length<6)return say('Пароль должен содержать не менее 6 символов','error');login.disabled=signup.disabled=true;try{const r=await client.auth.signUp({email:email.value.trim(),password:password.value,options:{emailRedirectTo:location.origin+location.pathname}});if(r.error)throw r.error;if(r.data.session)await start(r.data.session);else say('Подтверди адрес по ссылке из письма, затем войди','success')}catch(x){say(x.message,'error')}finally{login.disabled=signup.disabled=false}});
logout.addEventListener('click',async()=>{if(!confirm('Выйти из общей кампании на этом устройстве?'))return;await client.auth.signOut();user=null;isMaster=false;loaded=false;if(channel){await client.removeChannel(channel);channel=null}authUI(null);say('Вы вышли. Локальная резервная копия сохранена.','info')});
const oldSave=window.save;if(typeof oldSave==='function')window.save=function(){let x;try{x=oldSave.apply(this,arguments)}catch(e){console.warn('Локальная копия не записалась; продолжаем облачное сохранение.',e)}finally{queueSave()}return x};
const oldShow=window.show;if(typeof oldShow==='function')window.show=function(id){if(id==='sheet'&&!isMaster&&!data.chars.length){say('Мастер ещё не назначил этому аккаунту персонажа.','info');return}return oldShow.apply(this,arguments)};
const oldOpen=window.openChar;if(typeof oldOpen==='function')window.openChar=function(index){const i=Number(index);if(!Number.isInteger(i)||i<0||i>=data.chars.length){say('Лист с индексом '+index+' недоступен. Выбери персонажа из списка.','error');return}return oldOpen.call(this,i)};
document.querySelector('.role')?.setAttribute('hidden','');
client.auth.onAuthStateChange((event,session)=>{if(session?.user&&!user)setTimeout(()=>start(session),0);else if(!session?.user&&user){user=null;isMaster=false;loaded=false;if(channel){client.removeChannel(channel);channel=null}authUI(null)}});
client.auth.getSession().then(r=>{if(r.error)say(r.error.message,'error');if(r.data.session)start(r.data.session);else{authUI(null);say('Войди или создай аккаунт участника кампании','info')}});
window.eldenbetaSupabase=client;
})();