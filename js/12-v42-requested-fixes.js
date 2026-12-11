(()=>{
 const $=id=>document.getElementById(id);
 const norm=s=>String(s||'').trim().replace(/\s+/g,' ').toLocaleLowerCase('ru').replace(/ё/g,'е');
 const escText=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const readJson=id=>{const kind=String(id).replace(/Data$/,'');const direct=window.ELDEN_CATALOG_DATA?.[kind];if(Array.isArray(direct))return direct;try{return JSON.parse($(id)?.textContent||'[]')}catch(e){return []}};
 function sourceEntries(kind){
  if(kind==='race')return readJson('raceData').map(x=>({kind,title:x.title,description:plain(x.body),source:'Расы · Книга игрока',page:x.page}));
  if(kind==='subclass')return readJson('subclassData').map(x=>({kind,title:x.title,description:plain(x.body),source:`Подклассы · ${x.className||'Книга игрока'}`,page:x.page}));
  if(kind==='background')return [...document.querySelectorAll('#backgroundPageList details[data-background-kind="background"]')].map(d=>{
   const title=d.querySelector('summary b')?.textContent?.trim()||'';
   if(!title||/предыстории погасших|рассудок/i.test(title))return null;
   const page=d.querySelector('.book-page-number')?.textContent?.trim()||'Книга игрока';
   // The source details are collapsed in the catalogue. innerText omits their
   // hidden contents, so read the stored HTML and convert block elements to text.
   const content=d.querySelector('.book-page-content')||d.querySelector('.book-page-text');
   const body=content?htmlToText(content.innerHTML):htmlToText(d.innerHTML);
   return {kind,title,description:body,source:'Предыстории · '+page,page};
  }).filter(Boolean);
  return [];
 }
 function htmlToText(raw){
  const box=document.createElement('div');box.innerHTML=String(raw||'');
  box.querySelectorAll('br').forEach(el=>el.replaceWith('\n'));
  box.querySelectorAll('p,div,li,tr,h1,h2,h3,h4,h5,section,article').forEach(el=>el.append('\n'));
  return String(box.textContent||'').replace(/\u00a0/g,' ').replace(/[ \t]+\n/g,'\n').replace(/\n[ \t]+/g,'\n').replace(/\n{3,}/g,'\n\n').trim();
 }
 function plain(raw){return htmlToText(raw).replace(/\*\*/g,'').replace(/\n{3,}/g,'\n\n').trim()}
 function ensureSourceCardUI(){
  const tab=$('tab-personality');if(!tab)return;
  let box=tab.querySelector('.character-source-pickers');
  if(!box){const panel=tab.querySelector('.panel');if(!panel)return;box=document.createElement('div');box.className='character-source-pickers';panel.appendChild(box)}
  if(box.dataset.v42==='1')return;
  box.dataset.v42='1';
  box.innerHTML='';
  const fields=[['race','Раса','Выбрать расу…'],['subclass','Подкласс','Выбрать подкласс…'],['background','Предыстория','Выбрать предысторию…']];
  fields.forEach(([kind,label,placeholder])=>{
   const wrap=document.createElement('label');wrap.textContent=label;
   const select=document.createElement('select');select.dataset.sourceSelect=kind;
   select.innerHTML=`<option value="">${placeholder}</option>`;
   sourceEntries(kind).forEach(x=>{const o=document.createElement('option');o.value=x.title;o.textContent=x.title;select.appendChild(o)});
   const add=document.createElement('button');add.type='button';add.className='btn secondary';add.textContent='＋ Добавить карточку';
   add.addEventListener('click',()=>{if(!select.value)return alert('Сначала выбери запись из каталога.');addSourceCard(kind,select.value)});
   select.addEventListener('change',()=>{if(!select.value)return;const c=char();c[kind]=select.value;const target=$('c-'+kind);if(target)target.value=select.value;save();renderSheetHero()});
   wrap.append(select,add);box.appendChild(wrap);
  });
  let cards=tab.querySelector('#characterSourceCards');if(!cards){cards=document.createElement('div');cards.id='characterSourceCards';cards.className='character-source-cards';box.insertAdjacentElement('afterend',cards)}
  renderSourceCards();
 }
 window.addSourceCard=function(kind,title){
  const entry=sourceEntries(kind).find(x=>norm(x.title)===norm(title));if(!entry)return;
  const c=char();c.sourceCards=Array.isArray(c.sourceCards)?c.sourceCards:[];
  if(c.sourceCards.some(x=>x.kind===kind&&norm(x.title)===norm(title)))return alert('Эта карточка уже добавлена в лист персонажа.');
  c.sourceCards.push({...entry,kind});c[kind]=title;const target=$('c-'+kind);if(target)target.value=title;
  save();renderSourceCards();if(typeof renderSheetHero==='function')renderSheetHero();
 };
 window.removeSourceCard=function(index){const c=char();if(!Array.isArray(c.sourceCards))return;c.sourceCards.splice(index,1);save();renderSourceCards()};
 function renderSourceCards(){
  const root=$('characterSourceCards');if(!root)return;let active;try{active=char()}catch(e){root.innerHTML='<p class="muted">Лист персонажа ещё не загружен.</p>';return}const cards=active.sourceCards||[];
  const previouslyOpen=new Set(Array.from(root.querySelectorAll('details.character-source-card[open]')).map(el=>el.dataset.cardKey));
  root.innerHTML=cards.length?cards.map((x,i)=>{const key=String(x.kind||'')+'|'+String(x.title||'');return `<details class="character-source-card" data-card-key="${escText(key)}"><summary>${escText(x.title)}</summary><div class="source-card-meta">${escText(x.source||'Каталог сайта')}${x.page?' · '+escText(x.page):''}</div><div class="source-card-body">${escText(x.description||'Описание отсутствует')}</div><div class="source-card-actions"><button class="btn danger" type="button" onclick="removeSourceCard(${i})">Удалить карточку</button></div></details>`}).join(''):'<p class="muted">Добавь карточку расы, подкласса или предыстории — здесь будут собраны все её навыки и особенности.</p>';
  root.querySelectorAll('details.character-source-card').forEach(el=>{el.open=previouslyOpen.has(el.dataset.cardKey)});
 }
 // Use either pool for a weapon skill; keep the selected pool and price on each ability card.
 window.spendFrom=function(key,cost,label){
  const c=char();if(!['battlePoints','spellPoints'].includes(key))return alert('Выбери обычные или боевые очки заклинаний.');
  cost=Math.max(0,Math.floor(Number(cost)||0));if(!cost)return alert('Укажи стоимость больше нуля.');
  if(key==='spellPoints')syncSpellPointMaximum(false);
  const available=Math.max(0,Number(c[key])||0);if(available<cost)return alert(`Недостаточно ${key==='spellPoints'?'обычных':'боевых'} очков заклинаний. Нужно ${cost}, доступно ${available}.`);
  c[key]=available-cost;resourceLog(`${label}: −${cost} ${key==='spellPoints'?'обычных':'боевых'} очков заклинаний. Остаток ${c[key]}.`);save();renderResources();if(typeof renderSpellPointPool==='function')renderSpellPointPool();
 };
 window.spendWeaponSkill=function(){const cost=Number($('weaponSkillCost')?.value),source=$('weaponSkillSource')?.value||'battlePoints';spendFrom(source,cost,'Навык оружия')};
 window.updateCombatAbilitySetting=function(index,field,value){const c=char(),a=c.combatAbilities?.[index];if(!a)return;if(field==='cost'&&String(a.source||'').startsWith('Навык оружия ·'))return alert('Стоимость навыка оружия берётся из описания предмета и не может быть изменена.');if(field==='cost')a.cost=Math.max(0,Number(value)||0);else if(field==='resourceType'&&['battlePoints','spellPoints'].includes(value))a.resourceType=value;save();renderCombatAbilities()};
 window.useCombatAbility=function(index){
  const c=char(),a=c.combatAbilities?.[index];if(!a)return;const key=a.resourceType==='spellPoints'?'spellPoints':'battlePoints';
  if(a.cost===null||a.cost===''||!Number.isFinite(Number(a.cost)))return alert('Для этого навыка не указана стоимость. Сначала заполни поле «Стоимость».');
  const cost=Math.max(0,Math.floor(Number(a.cost)));
  if(key==='spellPoints')syncSpellPointMaximum(false);
  if(cost<=0)return alert('Укажи стоимость навыка больше нуля.');
  const now=Math.max(0,Number(c[key])||0);if(now<cost)return alert(`Недостаточно ${key==='spellPoints'?'обычных':'боевых'} очков заклинаний. Требуется ${cost}, доступно ${now}.`);
  c[key]=now-cost;resourceLog(`${a.source||'Навык оружия'}: ${a.name} — −${cost} ${key==='spellPoints'?'обычных':'боевых'} очков заклинаний.`);save();renderResources();if(typeof renderSpellPointPool==='function')renderSpellPointPool();renderCombatAbilities();
 };
 window.renderCombatAbilities=function(){
  if(typeof ensureCombatList==='function')ensureCombatList();const root=$('combatAbilityRows');if(!root)return;const a=char().combatAbilities||[];
  root.innerHTML=a.length?a.map((x,i)=>{const key=x.resourceType==='spellPoints'?'spellPoints':'battlePoints',locked=String(x.source||'').startsWith('Навык оружия ·'),costLabel=x.cost===null||x.cost===''?'Стоимость не указана':Number(x.cost)+' очк.';return `<div class="combat-ability-row"><div class="combat-ability-main"><b>${escText(x.name)}</b><small>${escText(x.source||'Навык оружия')} · ${costLabel}</small>${x.description?`<details><summary>Описание</summary><div class="spell-detail">${escText(x.description)}</div></details>`:''}<div class="combat-ability-settings"><label class="small">Оплата<select onchange="updateCombatAbilitySetting(${i},'resourceType',this.value)"><option value="battlePoints" ${key==='battlePoints'?'selected':''}>Боевые очки заклинаний</option><option value="spellPoints" ${key==='spellPoints'?'selected':''}>Обычные очки заклинаний</option></select></label>${locked?`<span class="small locked-weapon-cost">Стоимость фиксирована: ${costLabel}</span>`:`<label class="small">Стоимость<input type="number" min="0" step="1" placeholder="Не указана" value="${x.cost===null||x.cost===''?'':Math.max(0,Number(x.cost)||0)}" onchange="updateCombatAbilitySetting(${i},'cost',this.value)"></label>`}</div></div><div class="combat-ability-actions"><button class="btn" type="button" onclick="useCombatAbility(${i})">Применить</button><button class="btn danger" type="button" onclick="removeCombatAbility(${i})">×</button></div></div>`}).join(''):'<p class="muted">Пока нет добавленных боевых способностей.</p>';
 };
 // Keep the source selectors and their cards bound to the same character as the main sheet.
 function refreshSourceCharacterUI(){
  let c;try{c=char()}catch(e){return}
  const box=$('tab-personality')?.querySelector('.character-source-pickers');
  if(box)box.querySelectorAll('select[data-source-select]').forEach(select=>{
   const kind=select.dataset.sourceSelect,value=String(c[kind]??'');
   if(value&&!Array.from(select.options).some(option=>option.value===value)){
    const option=document.createElement('option');option.value=value;option.textContent=value+' (сохранено в листе)';select.appendChild(option);
   }
   select.value=value;
  });
  renderSourceCards();
 }
 window.eldenbetaRefreshSourceCharacterUI=function(){ensureSourceCardUI();refreshSourceCharacterUI()};
 const previousRender=window.renderSheet;
 window.renderSheet=function(){const result=typeof previousRender==='function'?previousRender.apply(this,arguments):undefined;window.eldenbetaRefreshSourceCharacterUI();return result};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>{ensureSourceCardUI();refreshSourceCharacterUI()});else{ensureSourceCardUI();refreshSourceCharacterUI()}
})();
