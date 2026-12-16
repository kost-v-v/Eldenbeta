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
   #combatAbilityRows .lss-combat-card .lss-spell-facts{grid-column:1/-1;grid-row:2;grid-template-columns:repeat(4,minmax(0,1fr))}\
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
  const compact=document.createElement('style');compact.id='eldenbeta-v27-combat-compact';compact.textContent="\n   #combatAbilitiesList.combat-abilities-panel{margin-top:16px;padding-top:13px;border-top:1px solid #8d754b55}\n   #combatAbilitiesList .combat-abilities-heading{display:flex;align-items:baseline;justify-content:space-between;gap:10px;margin-bottom:9px}\n   #combatAbilitiesList .combat-abilities-heading h4{margin:0;font-size:14px;color:var(--gold2)}\n   #combatAbilitiesList .combat-abilities-heading>span{font-size:10px;color:var(--muted)}\n   #combatAbilityRows .lss-combat-card{display:flex;align-items:center;justify-content:flex-start;flex-wrap:wrap;gap:10px;margin:7px 0;padding:9px 10px;border-radius:8px;cursor:pointer;min-width:0}\n   #combatAbilityRows .combat-card-main{flex:0 1 auto;min-width:0;max-width:100%}\n   #combatAbilityRows .combat-card-main .lss-spell-title{font-size:13px}\n   #combatAbilityRows .combat-card-main .lss-spell-sub{font-size:9px;overflow-wrap:anywhere}\n   #combatAbilityRows .combat-card-controls{display:flex;align-items:center;justify-content:flex-start;gap:6px;flex:0 1 auto;flex-wrap:wrap;max-width:100%;min-width:0}\n   #combatAbilityRows .combat-payment-switch{display:inline-flex;gap:3px;padding:3px;border:1px solid #75613c66;border-radius:7px;background:#100e0a66}\n   #combatAbilityRows .combat-payment-switch button{min-height:27px;padding:4px 8px;border:1px solid transparent;border-radius:5px;background:transparent;color:var(--muted);font-size:10px;font-weight:700;cursor:pointer;white-space:nowrap}\n   #combatAbilityRows .combat-payment-switch button.is-active.is-battle{border-color:#a98a4d;background:#5b4724;color:#f4dfae}\n   #combatAbilityRows .combat-payment-switch button.is-active.is-spell{border-color:#718b9a;background:#263e4b;color:#d7edf7}\n   #combatAbilityRows .combat-cost-edit{display:flex;align-items:center;gap:4px;color:var(--muted);font-size:10px;white-space:nowrap}\n   #combatAbilityRows .combat-cost-edit input{width:48px;min-width:48px;height:28px;padding:3px 5px;text-align:center;font-size:12px}\n   #combatAbilityRows .combat-cost-fixed{font-size:10px;color:var(--gold2);white-space:nowrap}\n   #combatAbilityRows .lss-spell-cast{width:30px!important;min-width:30px!important;height:30px!important;max-width:30px;font-size:14px}\n   #combatAbilityRows .lss-combat-remove{width:25px;height:25px;border:1px solid #8b5146;border-radius:6px;background:#38211d;color:#e8b7a9;line-height:1;cursor:pointer}\n   @media(max-width:760px){#combatAbilityRows .lss-combat-card{align-items:flex-start;flex-direction:column;flex-wrap:nowrap;gap:8px;padding:10px}#combatAbilityRows .combat-card-main{width:100%;max-width:100%}#combatAbilityRows .combat-card-controls{max-width:100%;width:100%;justify-content:flex-start;gap:6px}#combatAbilityRows .combat-payment-switch button{padding:5px 8px}#combatAbilityRows .combat-cost-fixed{font-size:11px}}\n";document.head.appendChild(compact);
  const ashDescriptionStyle=document.createElement('style');
  ashDescriptionStyle.id='eldenbeta-v27-ash-description-mobile';
  ashDescriptionStyle.textContent=[
   '@media(max-width:700px){',
   '#combatAbilityInfoModal[data-ash-description="true"] .lss-spell-modal-description{display:block;width:100%;min-width:0;max-width:100%;box-sizing:border-box;margin:0;padding:11px 0 0;font:14px/1.58 Georgia,serif;color:var(--text);text-align:left!important;text-align-last:auto!important;white-space:normal!important;overflow:visible;overflow-wrap:break-word;word-break:normal;word-spacing:normal;letter-spacing:normal;-webkit-hyphens:none;hyphens:none}',
   '#combatAbilityInfoModal[data-ash-description="true"] .lss-spell-modal-description p{display:block;margin:0 0 10px;padding:0;font:inherit;text-align:left!important;text-align-last:auto!important;white-space:normal!important;overflow-wrap:break-word;word-break:normal;word-spacing:normal;letter-spacing:normal}',
   '#combatAbilityInfoModal[data-ash-description="true"] .lss-spell-modal-description p:last-child{margin-bottom:0}',
   '}'
  ].join('');
  document.head.appendChild(ashDescriptionStyle);
 }
 function ensureCombatPanel(){
   const tab=$('tab-spells');if(!tab)return null;
   const resource=$('battlePointsValue')?.closest('.panel');if(!resource)return null;
   let panel=$('combatAbilitiesList');
   if(!panel){
    panel=document.createElement('section');panel.id='combatAbilitiesList';
    panel.innerHTML='<div class="combat-abilities-heading"><h4>Боевые способности</h4><span>Навыки оружия и пеплы войны</span></div><div id="combatAbilityRows"></div>';
   }
   panel.classList.add('combat-abilities-panel');
   if(panel.parentElement!==resource)resource.appendChild(panel);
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
    const pool=a.resourceType==='spellPoints'?'spellPoints':'battlePoints';
    const source=String(a.source||'Навык оружия');
    const ash=source.startsWith('Пепел войны ·')||Boolean(a.ash);
    const locked=source.startsWith('Навык оружия ·');
    const payment='<div class="combat-payment-switch" role="group" aria-label="Источник оплаты"><button type="button" data-combat-payment="battlePoints" data-combat-index="'+i+'" class="'+(pool==='battlePoints'?'is-active is-battle':'')+'" aria-pressed="'+(pool==='battlePoints')+'">Боевые</button><button type="button" data-combat-payment="spellPoints" data-combat-index="'+i+'" class="'+(pool==='spellPoints'?'is-active is-spell':'')+'" aria-pressed="'+(pool==='spellPoints')+'">Обычные</button></div>';
    const costControl='<span class="combat-cost-fixed">'+(hasCost?cost+' очк.':'Цена не задана')+'</span>';
    return '<article class="lss-spell-card lss-combat-card" data-combat-open="'+i+'" tabindex="0" role="button" aria-label="Открыть описание: '+esc(a.name||'Навык оружия')+'"><div class="combat-card-main"><div class="lss-spell-title">'+esc(a.name||'Навык оружия')+'</div><div class="lss-spell-sub">'+(ash?'ПЕПЕЛ ВОЙНЫ':'БОЕВАЯ СПОСОБНОСТЬ')+' · '+esc(source)+'</div></div><div class="combat-card-controls">'+payment+costControl+'<button class="lss-spell-cast" type="button" data-combat-use="'+i+'" aria-label="Применить '+esc(a.name)+'" '+(!hasCost?'disabled title="Стоимость не указана"':'')+'>✦</button><button class="lss-combat-remove" type="button" data-combat-remove="'+i+'" aria-label="Удалить '+esc(a.name)+'">×</button></div></article>';
   }).join(''):'<p class="muted">Пока нет добавленных боевых способностей. Добавь Пепел войны из справочника, чтобы он появился здесь.</p>';
  }
 function bindCombatEvents(){
   const root=$('combatAbilityRows');if(!root||root.dataset.v27Bound)return;root.dataset.v27Bound='1';
   root.addEventListener('click',e=>{
    const use=e.target.closest('[data-combat-use]');if(use){e.preventDefault();e.stopPropagation();window.useCombatAbility?.(Number(use.dataset.combatUse));return}
    const remove=e.target.closest('[data-combat-remove]');if(remove){e.preventDefault();e.stopPropagation();window.removeCombatAbility?.(Number(remove.dataset.combatRemove));return}
    const payment=e.target.closest('[data-combat-payment]');if(payment){e.preventDefault();e.stopPropagation();window.updateCombatAbilitySetting?.(Number(payment.dataset.combatIndex),'resourceType',payment.dataset.combatPayment);return}
    if(e.target.closest('input,select,label'))return;
    const card=e.target.closest('[data-combat-open]');if(card&&root.contains(card))openCombatAbilityPopup(Number(card.dataset.combatOpen));
   });
   root.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches('[data-combat-open]')){e.preventDefault();openCombatAbilityPopup(Number(e.target.dataset.combatOpen))}});
   root.addEventListener('change',e=>{
    const el=e.target.closest('[data-combat-setting]');if(!el)return;
    e.stopPropagation();window.updateCombatAbilitySetting?.(Number(el.dataset.combatIndex),el.dataset.combatSetting,el.value);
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
 function openCombatAbilityPopup(index){
  const c=current(),a=c?.combatAbilities?.[index];if(!a)return;
  let modal=$('combatAbilityInfoModal');
  if(!modal){
   modal=document.createElement('div');modal.id='combatAbilityInfoModal';modal.className='lss-spell-modal';
   modal.innerHTML='<div class="lss-spell-modal-backdrop" data-close-combat></div><section class="lss-spell-modal-panel" role="dialog" aria-modal="true" aria-labelledby="combatAbilityModalTitle"><button type="button" class="lss-spell-modal-close" data-close-combat aria-label="Закрыть">×</button><div class="lss-spell-modal-level"></div><h2 id="combatAbilityModalTitle"></h2><div class="lss-spell-modal-facts"></div><div class="lss-spell-modal-description"></div></section>';
   document.body.appendChild(modal);
   modal.addEventListener('click',e=>{if(e.target.closest('[data-close-combat]'))closeCombatAbilityPopup()});
   modal.addEventListener('keydown',e=>{if(e.key==='Escape')closeCombatAbilityPopup()});
  }
  const source=String(a.source||'Навык оружия'),ash=source.startsWith('Пепел войны ·')||Boolean(a.ash);
  modal.querySelector('.lss-spell-modal-level').textContent=ash?'ПЕПЕЛ ВОЙНЫ':'БОЕВАЯ СПОСОБНОСТЬ';
  modal.querySelector('#combatAbilityModalTitle').textContent=a.name||'Навык оружия';
  const facts=[['Стоимость',a.cost===null||a.cost===''?'Не указана':Math.max(0,Number(a.cost)||0)+' очк.'],['Оплата',a.resourceType==='spellPoints'?'Обычные очки заклинаний':'Боевые очки заклинаний'],['Сродство',a.affinity||'—'],['Совместимость',a.compatible||'—']];
  modal.querySelector('.lss-spell-modal-facts').innerHTML=facts.map(([k,v])=>'<div><small>'+esc(k)+'</small><b>'+esc(v)+'</b></div>').join('');
  const desc=modal.querySelector('.lss-spell-modal-description');
  modal.dataset.ashDescription=ash?'true':'false';
  const descriptionText=String(a.description||'Описание для этой способности пока не добавлено.').replace(/\r\n?/g,'\n').trim();
  if(ash&&window.matchMedia&&window.matchMedia('(max-width:700px)').matches){
   const paragraphs=descriptionText.split(/\n[ \t]*\n+/)
    .map(p=>p.replace(/[ \t]*\n[ \t]*/g,' ').replace(/[ \t]{2,}/g,' ').trim())
    .filter(Boolean);
   desc.innerHTML=paragraphs.map(p=>'<p>'+esc(p)+'</p>').join('');
   desc.style.whiteSpace='normal';
  }else{
   desc.textContent=descriptionText;
   desc.style.whiteSpace='pre-line';
  }
  modal.classList.add('is-open');document.body.classList.add('lss-spell-modal-open');modal.querySelector('.lss-spell-modal-close').focus();
 }
 function closeCombatAbilityPopup(){const modal=$('combatAbilityInfoModal');if(!modal)return;modal.classList.remove('is-open');if(!$('lssSpellInfoModal')?.classList.contains('is-open'))document.body.classList.remove('lss-spell-modal-open')}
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
    description:String(source.description??''),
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