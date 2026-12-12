/* v1: Elden-style combat ability cards and in-sheet Grimoire spell picker. */
(()=>{
 'use strict';
 const $=id=>document.getElementById(id);
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const norm=s=>String(s??'').trim().replace(/\s+/g,' ').toLocaleLowerCase('ru').replace(/ё/g,'е');
 const current=()=>typeof window.char==='function'?window.char():null;
 const ashRows=()=>{
  const direct=window.ELDEN_CATALOG_DATA?.ash;
  if(Array.isArray(direct))return direct;
  try{return JSON.parse($('ashData')?.textContent||'[]')}catch(e){return []}
 };
 const spellRows=()=>{
  try{if(typeof SPELL_CATALOG!=='undefined'&&Array.isArray(SPELL_CATALOG))return SPELL_CATALOG}catch(e){}
  return Array.isArray(window.SPELL_CATALOG)?window.SPELL_CATALOG:[];
 };
 function installStyles(){
  if($('eldenbeta-v27-styles'))return;
  const style=document.createElement('style');style.id='eldenbeta-v27-styles';
  style.textContent='\
   #combatAbilitiesList.combat-abilities-panel{margin-top:14px}\
   #combatAbilitiesList .combat-ability-row{display:block;margin:8px 0;padding:0;border:0;background:transparent}\
   #combatAbilityRows .lss-combat-card{grid-template-columns:minmax(0,1fr) 48px;grid-template-rows:auto auto;align-items:center;gap:8px 10px}\
   #combatAbilityRows .lss-combat-card .lss-spell-main{grid-column:1;grid-row:1;min-width:0}\
   #combatAbilityRows .lss-combat-card .lss-spell-actions{grid-column:2;grid-row:1;display:flex;flex-direction:column;align-items:center;gap:5px}\
   #combatAbilityRows .lss-combat-card .lss-spell-facts{grid-column:1/-1;grid-row:2;grid-template-columns:repeat(3,minmax(0,1fr))}\
   #combatAbilityRows .lss-combat-card .lss-spell-description{grid-column:1/-1;grid-row:3;margin:0;font-size:12px}\
   #combatAbilityRows .lss-combat-card .lss-spell-description summary{color:var(--gold2);cursor:pointer;font-size:11px}\
   #combatAbilityRows .lss-combat-card .lss-spell-description>div{padding:8px 2px;color:var(--text);line-height:1.5;white-space:pre-line}\
   #combatAbilityRows .lss-combat-card .lss-combat-remove{width:27px;height:24px;border:1px solid #8b5146;border-radius:6px;background:#38211d;color:#e8b7a9;line-height:1}\
   #combatAbilityRows .lss-combat-card .lss-combat-settings{grid-column:1/-1;margin-top:2px;font-size:11px}\
   #combatAbilityRows .lss-combat-card .lss-combat-settings summary{cursor:pointer;color:var(--muted)}\
   #combatAbilityRows .lss-combat-card .lss-combat-settings>div{display:flex;flex-wrap:wrap;gap:8px 12px;padding:8px 0}\
   #combatAbilityRows .lss-combat-card .lss-combat-settings label{display:flex;align-items:center;gap:6px;min-width:0}\
   #combatAbilityRows .lss-combat-card .lss-combat-settings select,#combatAbilityRows .lss-combat-card .lss-combat-settings input{max-width:155px;min-width:85px}\
   .sheet-spell-picker{position:relative;margin:8px 0 14px}\
   .sheet-spell-picker input{width:100%}\
   .sheet-spell-picker-hint{margin-top:6px;font-size:11px;color:var(--muted)}\
   .sheet-spell-picker-results{position:absolute;z-index:30;top:calc(100% + 5px);left:0;right:0;max-height:min(360px,55vh);overflow:auto;border:1px solid var(--gold2);border-radius:9px;background:var(--panel,#211d17);box-shadow:0 12px 30px #0009}\
   .sheet-spell-picker-results[hidden]{display:none}\
   .sheet-spell-option{display:block;width:100%;padding:10px 12px;border:0;border-bottom:1px solid var(--line);background:transparent;color:var(--text);text-align:left;cursor:pointer}\
   .sheet-spell-option:last-child{border-bottom:0}\
   .sheet-spell-option:hover:not(:disabled),.sheet-spell-option:focus-visible{background:#8c71301f;outline:1px solid var(--gold2);outline-offset:-1px}\
   .sheet-spell-option:disabled{opacity:.55;cursor:default}\
   .sheet-spell-option b{display:block;font-size:13px}\
   .sheet-spell-option small{display:block;margin-top:3px;color:var(--muted);font-size:10px}\
   .sheet-spell-picker-empty{padding:12px;color:var(--muted);font-size:12px}\
   .sheet-spell-picker-status{min-height:16px;margin-top:5px;color:var(--gold2);font-size:11px}\
   @media(max-width:600px){#combatAbilityRows .lss-combat-card{grid-template-columns:minmax(0,1fr) 40px;gap:7px}#combatAbilityRows .lss-combat-card .lss-spell-facts{grid-template-columns:repeat(2,minmax(0,1fr))}#combatAbilityRows .lss-combat-card .lss-spell-actions{grid-column:2;grid-row:1}#combatAbilityRows .lss-combat-card .lss-combat-settings>div{display:grid;grid-template-columns:1fr}}\
  ';
  document.head.appendChild(style);
 }
 function ensureCombatPanel(){
  const tab=$('tab-attacks');if(!tab)return null;
  let panel=$('combatAbilitiesList');
  if(!panel){
   panel=document.createElement('div');panel.id='combatAbilitiesList';
   panel.innerHTML='<h3>Боевые способности оружия и пеплы войны</h3><div class="small">Навыки, добавленные из справочников вооружения и Пепла войны.</div><div id="combatAbilityRows"></div>';
  }
  panel.classList.add('panel','combat-abilities-panel');
  const anchor=$('conditionPanel');
  if(anchor&&panel.previousElementSibling!==anchor)anchor.insertAdjacentElement('afterend',panel);
  else if(!panel.parentElement)tab.appendChild(panel);
  if(!$('combatAbilityRows')){const root=document.createElement('div');root.id='combatAbilityRows';panel.appendChild(root)}
  return panel;
 }
 function renderCombatAbilities(){
  const c=current();if(!c)return;
  c.combatAbilities=Array.isArray(c.combatAbilities)?c.combatAbilities:[];
  ensureCombatPanel();
  const root=$('combatAbilityRows');if(!root)return;
  root.innerHTML=c.combatAbilities.length?c.combatAbilities.map((a,i)=>{
   const costRaw=a.cost,hasCost=costRaw!==null&&costRaw!==''&&Number.isFinite(Number(costRaw))&&Number(costRaw)>0;
   const cost=hasCost?Math.floor(Number(costRaw)):0;
   const pool=a.resourceType==='spellPoints'?'Обычные очки':'Боевые очки';
   const source=String(a.source||'Навык оружия');
   const ash=source.startsWith('Пепел войны ·')||Boolean(a.ash);
   const locked=source.startsWith('Навык оружия ·');
   const facts=[['Стоимость',hasCost?cost+' очк.':'Не указана'],['Оплата',pool],['Сродство',a.affinity||'—'],['Совместимость',a.compatible||'—']];
   const visibleFacts=ash?facts.filter((f,j)=>j!==1):facts;
   return '<article class="lss-spell-card lss-combat-card"><div class="lss-spell-main"><div class="lss-spell-title">'+esc(a.name||'Навык оружия')+'</div><div class="lss-spell-sub">'+(ash?'ПЕПЕЛ ВОЙНЫ':'БОЕВАЯ СПОСОБНОСТЬ')+' · '+esc(source)+'</div></div><div class="lss-spell-actions"><span>'+(hasCost?cost+' ОЧК.':'—')+'</span><button class="lss-spell-cast" type="button" data-combat-use="'+i+'" aria-label="Применить '+esc(a.name)+'" '+(!hasCost?'disabled title="Стоимость не указана"':'')+'>✦</button><button class="lss-combat-remove" type="button" data-combat-remove="'+i+'" aria-label="Удалить '+esc(a.name)+'">×</button></div><div class="lss-spell-facts">'+visibleFacts.map(([k,v])=>'<span class="lss-spell-fact"><small>'+esc(k)+'</small><b>'+esc(v)+'</b></span>').join('')+'</div>'+(a.description?'<details class="lss-spell-description"><summary>Описание навыка</summary><div>'+esc(a.description)+'</div></details>':'')+'<details class="lss-combat-settings"><summary>Настройки стоимости и оплаты</summary><div><label>Источник оплаты <select data-combat-setting="resourceType" data-combat-index="'+i+'"><option value="battlePoints" '+(a.resourceType!=='spellPoints'?'selected':'')+'>Боевые очки</option><option value="spellPoints" '+(a.resourceType==='spellPoints'?'selected':'')+'>Обычные очки</option></select></label>'+(!locked?'<label>Стоимость <input type="number" min="0" step="1" data-combat-setting="cost" data-combat-index="'+i+'" value="'+(hasCost?cost:'')+'" placeholder="Не указана"></label>':'<span>Стоимость задана источником</span>')+'</div></details></article>';
  }).join(''):'<p class="muted">Пока нет добавленных боевых способностей. Добавь Пепел войны из справочника, чтобы он появился здесь.</p>';
 }
 function bindCombatEvents(){
  const root=$('combatAbilityRows');if(!root||root.dataset.v27Bound)return;root.dataset.v27Bound='1';
  root.addEventListener('click',e=>{
   const use=e.target.closest('[data-combat-use]');if(use){e.preventDefault();e.stopPropagation();window.useCombatAbility?.(Number(use.dataset.combatUse));return}
   const remove=e.target.closest('[data-combat-remove]');if(remove){e.preventDefault();e.stopPropagation();window.removeCombatAbility?.(Number(remove.dataset.combatRemove))}
  });
  root.addEventListener('change',e=>{
   const el=e.target.closest('[data-combat-setting]');if(!el)return;
   window.updateCombatAbilitySetting?.(Number(el.dataset.combatIndex),el.dataset.combatSetting,el.value);
  });
 }
 function overrideAshAdder(){
  window.addAshSkillToSheet=function(index){
   const x=ashRows()[index];if(!x)return;
   const item={
    name:x.skillName||x.ash||x.title,
    cost:x.skillCost===''||x.skillCost==null?null:Number(String(x.skillCost).replace(',','.')),
    description:x.skillDescription||'Описание эффекта не указано.',
    source:'Пепел войны · '+(x.ash||x.title),
    ash:x.ash||x.title,
    affinity:x.affinity||'',
    compatible:x.compatible||'',
    resourceType:'battlePoints'
   };
   if(typeof window.addCombatAbility==='function')window.addCombatAbility(item);
   else{
    const c=current();if(!c)return;c.combatAbilities=Array.isArray(c.combatAbilities)?c.combatAbilities:[];
    if(!c.combatAbilities.some(v=>v.name===item.name&&v.source===item.source))c.combatAbilities.push(item);
    window.save?.();renderCombatAbilities();
   }
  };
 }
 function pickerCatalog(){return spellRows()}
 function setupSpellPicker(){
  const tab=$('tab-spells'),oldInput=$('spellName');if(!tab||!oldInput)return;
  const oldRow=oldInput.parentElement;
  let title=Array.from(tab.querySelectorAll('h4')).find(x=>norm(x.textContent)==='известные заклинания');
  if(title)title.textContent='Добавить заклинание из гримуара';
  let picker=$('sheetSpellPicker');
  if(!picker){
   picker=document.createElement('div');picker.id='sheetSpellPicker';picker.className='sheet-spell-picker';
   picker.innerHTML='<input id="sheetSpellSearch" type="search" autocomplete="off" placeholder="Найти заклинание в гримуаре…" aria-label="Поиск заклинания в гримуаре"><div class="sheet-spell-picker-hint">Начни вводить название, школу или часть описания. Выбранное заклинание попадёт в лист текущего персонажа.</div><div id="sheetSpellPickerResults" class="sheet-spell-picker-results" hidden></div><div id="sheetSpellPickerStatus" class="sheet-spell-picker-status" aria-live="polite"></div>';
   if(title)title.insertAdjacentElement('afterend',picker);else oldRow.insertAdjacentElement('beforebegin',picker);
  }
  if(oldRow)oldRow.hidden=true;
  const input=$('sheetSpellSearch'),results=$('sheetSpellPickerResults'),status=$('sheetSpellPickerStatus');
  if(!input||!results||input.dataset.v27Bound)return;
  const render=()=>{
   const q=norm(input.value);
   if(!q){results.hidden=true;results.innerHTML='';return}
   const c=current(),known=new Set((Array.isArray(c?.spells)?c.spells:[]).map(x=>norm(x.name)));
   const found=pickerCatalog().map((x,index)=>({x,index})).filter(({x})=>norm([x.name,x.type,x.school,x.full,x.description,x.source].join(' ')).includes(q)).slice(0,12);
   if(!found.length){results.innerHTML='<div class="sheet-spell-picker-empty">Ничего не найдено. Попробуй другое название или часть описания.</div>';results.hidden=false;return}
   results.innerHTML=found.map(({x,index})=>{
    const level=Number(x.level)||0,label=level===0?'Заговор':level+'-й уровень',meta=[x.type,label,x.school,x.source].filter(Boolean).join(' · '),already=known.has(norm(x.name));
    return '<button type="button" class="sheet-spell-option" data-sheet-spell-index="'+index+'" '+(already?'disabled':'')+'><b>'+esc(x.name)+(already?' · Уже в листе':'')+'</b><small>'+esc(meta)+'</small></button>';
   }).join('');
   results.hidden=false;
  };
  input.addEventListener('input',render);
  input.addEventListener('keydown',e=>{
   if(e.key==='Escape'){results.hidden=true;return}
   if(e.key==='Enter'&&!results.hidden){const first=results.querySelector('button[data-sheet-spell-index]:not(:disabled)');if(first){e.preventDefault();addFromGrimoire(Number(first.dataset.sheetSpellIndex))}}
  });
  results.addEventListener('click',e=>{const button=e.target.closest('[data-sheet-spell-index]');if(button&&!button.disabled)addFromGrimoire(Number(button.dataset.sheetSpellIndex))});
  document.addEventListener('click',e=>{if(!picker.contains(e.target))results.hidden=true});
  input.dataset.v27Bound='1';
  function addFromGrimoire(index){
   const source=pickerCatalog()[index],c=current();if(!source||!c)return;
   c.spells=Array.isArray(c.spells)?c.spells:[];
   if(c.spells.some(x=>norm(x.name)===norm(source.name))){if(status)status.textContent='Это заклинание уже есть в листе персонажа.';render();return}
   const level=Math.max(0,Math.min(9,Number(source.level)||0));
   c.spells.push({
    name:source.name,
    level:level===0?'Заговор':level+' уровень',
    circle:level,
    type:source.type||'Заклинание',
    school:source.school||'',
    casting:source.casting||'',
    range:source.range||'',
    components:source.components||'',
    duration:source.duration||'',
    description:source.full||source.description||'',
    source:source.source||''
   });
   window.save?.();window.renderSpells?.();
   input.value='';results.hidden=true;results.innerHTML='';
   if(status)status.textContent='«'+source.name+'» добавлено в лист персонажа.';
  }
 }
 function init(){
  installStyles();
  window.renderCombatAbilities=renderCombatAbilities;
  window.addCombatAbility=function(item){const c=current();if(!c)return;c.combatAbilities=Array.isArray(c.combatAbilities)?c.combatAbilities:[];if(c.combatAbilities.some(x=>x.name===item.name&&x.source===item.source))return;c.combatAbilities.push(item);window.save?.();renderCombatAbilities();};
  window.removeCombatAbility=function(index){const c=current();if(!c||!Array.isArray(c.combatAbilities))return;c.combatAbilities.splice(index,1);window.save?.();renderCombatAbilities();};
  ensureCombatPanel();bindCombatEvents();overrideAshAdder();setupSpellPicker();renderCombatAbilities();
  if(!window.eldenbetaV27Callback){
   window.eldenbetaV27Callback=()=>{ensureCombatPanel();renderCombatAbilities();};
   (window.eldenbetaSheetRenderCallbacks||(window.eldenbetaSheetRenderCallbacks=[])).push(window.eldenbetaV27Callback);
  }
  if(typeof window.renderSheet==='function'&&!window.renderSheet.__eldenbetaV27){
   const old=window.renderSheet;
   const wrapped=function(){const result=old.apply(this,arguments);ensureCombatPanel();renderCombatAbilities();return result};
   wrapped.__eldenbetaV27=true;window.renderSheet=wrapped;
  }
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();