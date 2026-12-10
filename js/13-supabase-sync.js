/* Shared campaign sync with database-enforced private character sheets. */
(() => {
'use strict';
const client=window.supabase.createClient('https://wpvivtfpqflkjnrzbnnh.supabase.co','sb_publishable_jew_aIbUyf2ZVEBjQHAwnA_l4ep7Fu2',{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
const $=id=>document.getElementById(id), panel=$('cloudAuthPanel'),status=$('cloudAuthStatus'),message=$('cloudAuthMessage'),layout=document.querySelector('.layout'),form=$('cloudLoginForm'),email=$('cloudEmail'),password=$('cloudPassword'),login=$('cloudLoginButton'),signup=$('cloudSignupButton'),logout=$('cloudLogoutButton'),party=$('partyCards');
let user=null,isMaster=false,loaded=false,starting=null,channel=null,timer=null,writing=false,lastUpdate=null,members=[],publicCards=[];
const say=(s,k='info')=>{message.textContent=s;message.dataset.kind=k};
const escapeHtml=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const meaningful=x=>!!x&&typeof x==='object'&&Object.keys(x).length>0;
const shared=x=>{const y=JSON.parse(JSON.stringify(x||{}));delete y.chars;return y};
const backup=()=>{try{localStorage.setItem('lb_party_v2',JSON.stringify(data))}catch(e){}};
function authUI(session){const yes=!!session?.user;document.body.classList.toggle('cloud-ready',yes&&loaded);document.body.classList.toggle('is-master-account',yes&&isMaster);panel.classList.toggle('signed-in',yes);status.textContent=yes?'ОБЛАКО · '+(isMaster?'МАСТЕР':'УЧАСТНИК'):'ОБЛАКО · НЕ ВОЙДЕН';$('cloudSignedEmail').textContent=yes?session.user.email:'';logout.hidden=!yes;form.hidden=yes;if(layout)layout.setAttribute('aria-hidden',yes?'false':'true');const role=$('roleLabel');if(role)role.textContent=yes?(isMaster?'МАСТЕР КАМПАНИИ':'УЧАСТНИК КАМПАНИИ'):'НЕ АВТОРИЗОВАН';document.querySelector('.role')?.setAttribute('hidden','')}
async function getShared(){const r=await client.from('campaign_state').select('data,updated_at').eq('id','main').maybeSingle();if(r.error)throw r.error;return r.data}
async function getChars(){const r=await client.from('campaign_characters').select('slot,owner_user_id,character_data').order('slot');if(r.error)throw r.error;return(r.data||[]).map(x=>({...x.character_data,_slot:x.slot,_owner:x.owner_user_id}))}
async function getPublicCards(){const r=await client.from('campaign_character_public').select('slot,name,player,race,klass,level,hp,maxhp,avatar_data').order('slot');if(r.error)throw r.error;publicCards=r.data||[]}
async function getMembers(){const r=await client.from('campaign_members').select('user_id,email').order('email');if(r.error)throw r.error;members=r.data||[]}
function renderPublicParty(){
 if(!party)return;
 party.innerHTML=publicCards.map(card=>{
  const ownIndex=data.chars.findIndex(c=>Number(c._slot)===Number(card.slot));
  const canOpen=isMaster||ownIndex>=0;
  const image=card.avatar_data?'<img class="party-card-portrait" src="'+escapeHtml(card.avatar_data)+'" alt="Портрет персонажа"/>':'<div class="party-card-placeholder">✦</div>';
  const who=card.player||'Игрок не назначен';
  return '<article class="party-character-card'+(canOpen?' is-editable':' is-locked')+'"><div class="party-card-image">'+image+'</div><div class="party-card-info"><div class="row between"><span class="pill">СЛОТ '+card.slot+'</span><span class="small">УРОВЕНЬ '+(card.level||1)+'</span></div><h3>'+escapeHtml(card.name||'Безымянный герой')+'</h3><p class="muted">'+escapeHtml([card.race,card.klass].filter(Boolean).join(' · ')||'Раса и класс не указаны')+'</p><p class="small">'+escapeHtml(who)+'</p><div class="row between"><span class="small">Хиты: '+(card.hp||0)+'/'+(card.maxhp||0)+'</span>'+(canOpen?'<button class="btn" data-open-slot="'+card.slot+'">Открыть свой лист</button>':'<span class="party-lock-label">🔒 Лист закрыт</span>')+'</div></div></article>';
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
function refresh(){try{renderPublicParty()}catch(e){console.warn(e)}try{if(data.chars.length&&typeof renderSheet==='function')renderSheet()}catch(e){console.warn(e)}for(const fn of ['renderLogs','renderBestiary','renderLore','renderGM','renderMapPins','renderShared','renderTreasury'])try{if(typeof window[fn]==='function')window[fn]()}catch(e){console.warn(e)}renderAssignments();document.querySelectorAll('.navbtn[data-view="sheet"]').forEach(b=>b.hidden=!isMaster&&!data.chars.length);if(!isMaster&&!data.chars.length&&document.getElementById('sheet')?.classList.contains('active'))window.show('party')}
async function reloadChars(){data.chars=await getChars();await getPublicCards();if(data.chars.length&&typeof current!=='undefined'&&current>=data.chars.length)current=0;backup();refresh()}
async function saveCloud(snapshot){
 if(!user||!loaded||writing)return;writing=true;const stamp=new Date().toISOString();
 try{
  const r=await client.from('campaign_state').update({data:shared(snapshot),updated_at:stamp,updated_by:user.id}).eq('id','main').select('updated_at');
  if(r.error)throw r.error;if(!r.data?.length)throw Error('Нет прав на запись общих данных');lastUpdate=r.data[0].updated_at;
  for(const c of(snapshot.chars||[])){const slot=Number(c._slot);if(!slot)continue;const cd={...c};delete cd._slot;delete cd._owner;const u=await client.from('campaign_characters').update({character_data:cd,updated_at:stamp}).eq('slot',slot).select('slot');if(u.error)throw u.error;if(!u.data?.length)throw Error('Нет прав на изменение листа слота '+slot)}
  say('Общие данные и доступные листы сохранены','success')
 }catch(e){console.error(e);say('Ошибка облачного сохранения: '+e.message,'error')}finally{writing=false}
}
function queueSave(){if(!user||!loaded)return;clearTimeout(timer);timer=setTimeout(()=>{try{saveCloud(JSON.parse(JSON.stringify(data)))}catch(e){say(e.message,'error')}},650);say('Есть несохранённые изменения…','pending')}
function connectRealtime(){
 if(channel)client.removeChannel(channel);
 channel=client.channel('eldenbeta-campaign')
 .on('postgres_changes',{event:'UPDATE',schema:'public',table:'campaign_state',filter:'id=eq.main'},p=>{if(!p.new||!meaningful(p.new.data)||writing||(lastUpdate&&p.new.updated_at===lastUpdate))return;clearTimeout(timer);data={...p.new.data,chars:data.chars};backup();refresh();say('Получены изменения общей кампании','success')})
 .on('postgres_changes',{event:'*',schema:'public',table:'campaign_characters'},()=>{if(!writing)reloadChars().catch(console.warn)})
 .on('postgres_changes',{event:'*',schema:'public',table:'campaign_character_public'},()=>{getPublicCards().then(renderPublicParty).catch(console.warn)})
 .on('postgres_changes',{event:'INSERT',schema:'public',table:'campaign_members'},()=>{if(isMaster)getMembers().then(renderAssignments).catch(console.warn)})
 .subscribe(s=>{if(s==='SUBSCRIBED')say('Облако подключено. Листы защищены правами базы данных.','success');if(s==='CHANNEL_ERROR'||s==='TIMED_OUT')say('Потеряно соединение с обновлениями…','error')})
}
async function start(session){
 if(!session?.user||starting===session.user.id)return;if(user?.id===session.user.id&&loaded)return;starting=session.user.id;
 try{
  const refreshed=await client.auth.refreshSession();if(refreshed.error)throw refreshed.error;session=refreshed.data.session||session;user=session.user;isMaster=user.app_metadata?.role==='master';if(typeof master!=='undefined')master=isMaster;authUI(session);say('Загружаем кампанию и доступные листы…','pending');
  const profile=await client.from('campaign_members').upsert({user_id:user.id,email:user.email||''},{onConflict:'user_id'});if(profile.error)throw profile.error;
  const row=await getShared();
  if(meaningful(row?.data)){data={...row.data};lastUpdate=row.updated_at||null;}
  else{const local=localStorage.getItem('lb_party_v2'),old=local?JSON.parse(local):data,s=shared(old);const w=await client.from('campaign_state').update({data:s,updated_at:new Date().toISOString(),updated_by:user.id}).eq('id','main').select('updated_at');if(w.error)throw w.error;if(!w.data?.length)throw Error('Не удалось загрузить начальные данные');data=s;lastUpdate=w.data[0].updated_at}
  data.chars=await getChars();await getPublicCards();if(data.chars.length&&typeof current!=='undefined'&&current>=data.chars.length)current=0;await getMembers();loaded=true;backup();authUI(session);refresh();connectRealtime();say(isMaster?'Вход мастера выполнен: доступны все шесть листов.':data.chars.length?'Загружен только назначенный этому аккаунту лист.':'Персонаж ещё не назначен мастером. Общая кампания доступна.','success')
 }catch(e){console.error(e);user=null;isMaster=false;loaded=false;authUI(null);say('Ошибка подключения: '+e.message,'error')}finally{starting=null}
}
login.addEventListener('click',()=>{});form.addEventListener('submit',async e=>{e.preventDefault();if(!email.value.trim()||!password.value)return say('Введи почту и пароль','error');login.disabled=signup.disabled=true;try{const r=await client.auth.signInWithPassword({email:email.value.trim(),password:password.value});if(r.error)throw r.error;await start(r.data.session)}catch(x){say(x.message,'error')}finally{login.disabled=signup.disabled=false}});
signup.addEventListener('click',async()=>{if(!email.value.trim()||!password.value)return say('Для регистрации введи почту и пароль','error');if(password.value.length<6)return say('Пароль должен содержать не менее 6 символов','error');login.disabled=signup.disabled=true;try{const r=await client.auth.signUp({email:email.value.trim(),password:password.value,options:{emailRedirectTo:location.origin+location.pathname}});if(r.error)throw r.error;if(r.data.session)await start(r.data.session);else say('Подтверди адрес по ссылке из письма, затем войди','success')}catch(x){say(x.message,'error')}finally{login.disabled=signup.disabled=false}});
logout.addEventListener('click',async()=>{if(!confirm('Выйти из общей кампании на этом устройстве?'))return;await client.auth.signOut();user=null;isMaster=false;loaded=false;if(channel){await client.removeChannel(channel);channel=null}authUI(null);say('Вы вышли. Локальная резервная копия сохранена.','info')});
const oldSave=window.save;if(typeof oldSave==='function')window.save=function(){const x=oldSave.apply(this,arguments);queueSave();return x};
const oldShow=window.show;if(typeof oldShow==='function')window.show=function(id){if(id==='sheet'&&!isMaster&&!data.chars.length){say('Мастер ещё не назначил этому аккаунту персонажа.','info');return}return oldShow.apply(this,arguments)};
const oldOpen=window.openChar;if(typeof oldOpen==='function')window.openChar=function(i){if(!data.chars[i])return;return oldOpen.apply(this,arguments)};
document.querySelector('.role')?.setAttribute('hidden','');
client.auth.onAuthStateChange((event,session)=>{if(session?.user&&!user)setTimeout(()=>start(session),0);else if(!session?.user&&user){user=null;isMaster=false;loaded=false;if(channel){client.removeChannel(channel);channel=null}authUI(null)}});
client.auth.getSession().then(r=>{if(r.error)say(r.error.message,'error');if(r.data.session)start(r.data.session);else{authUI(null);say('Войди или создай аккаунт участника кампании','info')}});
window.eldenbetaSupabase=client;
})();