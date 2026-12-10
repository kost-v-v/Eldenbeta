/* v1: stable catalog-to-sheet actions and D&D rest controls. */
(()=>{
 'use strict';
 const $=id=>document.getElementById(id);
 const norm=s=>String(s??'').replace(/\s+/g,' ').trim().toLocaleLowerCase('ru').replace(/ё/g,'е');
 const uniqueCatalog=kind=>{
  const ids={weaponry:'weaponryData',artifact:'artifactData',ash:'ashData',spirit:'spiritData'};
  let rows=window.ELDEN_CATALOG_DATA?.[kind];
  if(!Array.isArray(rows)||!rows.length){
   try{rows=JSON.parse($(ids[kind])?.textContent||'[]')}catch(e){rows=[]}
  }
  if(!Array.isArray(rows))return [];
  const seen=new Set();return rows.filter(x=>{const key=norm(x.title||x.ash);if(!key||seen.has(key))return false;seen.add(key);return true});
 };
 const addAbility=item=>{
  if(typeof window.addCombatAbility!=='function')return false;
  window.addCombatAbility(item);return true;
 };
 const weaponSkillRecords=x=>{
  const body=String(x.body||'');const re=/([^\n]+?)\s*\((\d+)\s*ОЗ\)\s*:\s*([\s\S]*?)(?=\n{2,}[А-ЯЁA-Z][^\n]{1,90}\s*\(\d+\s*ОЗ\)\s*:|$)/g;
  let m,out=[];while((m=re.exec(body))!==null)out.push({name:m[1].trim().replace(/[.]+$/,''),cost:Number(m[2]),description:m[3].trim()});
  if(!out.length){const costMatch=body.match(/(\d+)\s*ОЗ/i);if(costMatch)out.push({name:x.title,cost:Number(costMatch[1]),description:body.slice(body.indexOf(costMatch[0])+costMatch[0].length).trim()})}
  return out;
 };
 const ashCostFallback=(x)=>{
  const skill=norm(x.skillName||x.ash);
  if(!skill)return null;
  for(const weapon of uniqueCatalog('weaponry')){
   for(const skillRecord of weaponSkillRecords(weapon))if(norm(skillRecord.name)===skill)return skillRecord.cost;
  }
  return null;
 };
 window.addCatalogCombatSkill=function(kind,index){
  const x=uniqueCatalog(kind)[Number(index)];if(!x)return false;
  if(kind==='weaponry'){
   const skills=weaponSkillRecords(x);if(!skills.length){alert('В записи не удалось найти навык с указанной стоимостью.');return false}
   skills.forEach(v=>addAbility({...v,resourceType:'battlePoints',source:'Навык оружия · '+x.title}));
   return true;
  }
  if(kind==='ash'){
   const raw=String(x.skillCost??'').trim(),fallback=raw?null:ashCostFallback(x);
   const cost=raw?Number(raw.replace(/[^\d]/g,'')):fallback;
   const name=String(x.skillName||x.ash||x.title||'Навык Пепла войны').replace(/\s+/g,' ').trim();
   if(/^(нет навыка|правила применения|точильные инструменты)$/i.test(name))return alert('Эта запись описывает правило или предмет, а не боевой навык.');
   addAbility({name,cost:Number.isFinite(cost)?cost:null,description:x.skillDescription||'Описание навыка не найдено в источнике.',resourceType:'battlePoints',source:'Пепел войны · '+String(x.ash||x.title)});
   return true;
  }
  return false;
 };
 const oldAdd=window.addCatalogItem;
 if(typeof oldAdd==='function'&&!oldAdd.__eldenRestWrapped){
  const wrapped=function(kind,index){const result=oldAdd.apply(this,arguments);if(kind==='ash')window.addCatalogCombatSkill('ash',index);return result};
  wrapped.__eldenRestWrapped=true;window.addCatalogItem=wrapped;
 }
 function updateRestStatus(){
  const c=typeof window.char==='function'?window.char():null;if(!c)return;
  const root=$('restCurrent');if(root){
   const total=Math.max(1,Math.min(20,Number(c.level)||1)),spent=Math.max(0,Math.min(total,Number(c.hitDiceSpent)||0));
   root.textContent=(c.name||'Персонаж')+' · Кости хитов: '+(total-spent)+'/'+total;
   root.title='Кость хитов: '+(c.hitdie||'d8')+'. Короткий отдых — 1 час; продолжительный — 8 часов.';
  }
 }
 function installRestToolbar(){
  const host=document.querySelector('.top .row');if(!host||$('restControls'))return;
  // The old buttons inside the spell panel caused duplicate entry points.
  document.querySelectorAll('#tab-spells button[onclick^="shortRest"],#tab-spells button[onclick^="longRest"]').forEach(button=>button.closest('.row')?.remove());
  const wrap=document.createElement('div');wrap.id='restControls';wrap.className='rest-controls';
  wrap.innerHTML='<span id="restCurrent" class="rest-current"></span><button id="shortRestTop" class="btn secondary" type="button">Короткий отдых</button><button id="longRestTop" class="btn" type="button">Продолжительный отдых</button>';
  host.prepend(wrap);
  $('shortRestTop').addEventListener('click',()=>window.shortRest());
  $('longRestTop').addEventListener('click',()=>window.longRest());
  updateRestStatus();
 }
 function renderAfterRest(){
  try{window.renderSheet?.()}catch(e){console.warn(e)}
  try{window.renderResources?.()}catch(e){}
  try{window.renderParty?.()}catch(e){}
  try{window.renderConditions?.()}catch(e){}
  try{window.renderCustomResources?.()}catch(e){}
  try{window.renderCombatAbilities?.()}catch(e){}
  try{window.renderSpells?.()}catch(e){}
  updateRestStatus();
 }
 let restBusy=false;
 const ensureRestState=c=>{
  if(!Array.isArray(c.resources))c.resources=[];
  if(!Array.isArray(c.resourceLogs))c.resourceLogs=[];
  if(!c.abilities||typeof c.abilities!=='object')c.abilities={};
  if(!Number.isFinite(Number(c.abilities.con)))c.abilities.con=10;
 };
 window.shortRest=function(){
  if(restBusy)return;restBusy=true;
  try{
   const c=window.char();if(!c)return;ensureRestState(c);
   const level=Math.max(1,Math.min(20,Number(c.level)||1)),spent=Math.max(0,Math.min(level,Number(c.hitDiceSpent)||0)),available=level-spent;
   const raw=prompt('Короткий отдых длится 1 час. Сколько костей хитов потратить для восстановления здоровья? Доступно: '+available+'. Введи 0, если не тратишь кости.','0');
   if(raw===null)return;
   const count=Number(raw);if(!Number.isInteger(count)||count<0||count>available)return alert('Можно потратить от 0 до '+available+' костей хитов.');
   const dieMatch=String(c.hitdie||'d8').match(/[dк]\s*(\d+)/i),sides=Number(dieMatch?.[1]||8),con=Math.floor((Number(c.abilities.con||10)-10)/2);
   let rolls=[],healing=0;
   for(let i=0;i<count;i++){const die=1+Math.floor(Math.random()*sides),gain=Math.max(0,die+con);rolls.push(die+' '+(con>=0?'+':'−')+' '+Math.abs(con)+' = '+gain);healing+=gain}
   const oldHP=Math.max(0,Number(c.hp)||0),maxHP=Math.max(1,Number(c.maxhp)||1);
   c.hp=Math.min(maxHP,oldHP+healing);c.hitDiceSpent=spent+count;
   if(typeof window.syncBattlePointMaximum==='function')window.syncBattlePointMaximum();
   const oldBattle=Number(c.battlePoints)||0;c.battlePoints=Math.max(0,Number(c.battlePointsMax)||0);
   let warlockNote='';
   if(typeof window.normalizedClass==='function'&&window.normalizedClass(c)==='колдун'){
    const old=Number(c.spellPoints)||0;c.spellPoints=Math.max(0,Number(c.spellPointsMax??window.calculatedSpellPointMaximum?.(c))||0);warlockNote=' Очки колдуна: '+old+' → '+c.spellPoints+'.';
   }
   c.resources.forEach(r=>{if(r.reset==='short')r.current=r.max});
   if(typeof window.resourceLog==='function')window.resourceLog('Короткий отдых (1 час): боевые очки '+oldBattle+' → '+c.battlePoints+'; кости хитов потрачены '+count+'. Восстановлено ОЗ: '+healing+'.'+warlockNote);
   window.save?.();renderAfterRest();
   alert('Короткий отдых завершён.\\nВосстановлено ОЗ: '+healing+' ('+(rolls.join('; ')||'кости хитов не тратились')+').\\nБоевые очки: '+c.battlePoints+'/'+c.battlePointsMax+'.');
  }finally{restBusy=false}
 };
 window.longRest=function(){
  if(restBusy)return;restBusy=true;
  try{
   const c=window.char();if(!c)return;ensureRestState(c);
   if(!confirm('Продолжительный отдых длится 8 часов. Подтверждаешь отдых у места благодати? Он восстановит здоровье, часть костей хитов и ресурсы.'))return;
   const level=Math.max(1,Math.min(20,Number(c.level)||1)),spent=Math.max(0,Math.min(level,Number(c.hitDiceSpent)||0));
   const regained=Math.min(spent,Math.max(1,Math.floor(level/2)));
   const oldHP=Number(c.hp)||0,oldBattle=Number(c.battlePoints)||0,oldSpell=Number(c.spellPoints)||0,oldExhaustion=Math.max(0,Number(c.exhaustion)||0);
   c.hp=Math.max(1,Number(c.maxhp)||1);c.thp=0;c.hitDiceSpent=spent-regained;
   if(typeof window.syncBattlePointMaximum==='function')window.syncBattlePointMaximum();
   c.battlePoints=Math.max(0,Number(c.battlePointsMax)||0);
   if(typeof window.calculatedSpellPointMaximum==='function'){
    c.spellPointsMax=Math.max(0,Number(window.calculatedSpellPointMaximum(c))||0);c.spellPoints=c.spellPointsMax;
   }else c.spellPoints=Math.max(0,Number(c.spellPointsMax)||0);
   c.resources.forEach(r=>{if(r.reset==='short'||r.reset==='long')r.current=r.max});
   c.exhaustion=Math.max(0,oldExhaustion-1);
   if(typeof window.resourceLog==='function')window.resourceLog('Продолжительный отдых (8 часов) у места благодати: ОЗ '+oldHP+' → '+c.hp+'; боевые очки '+oldBattle+' → '+c.battlePoints+'; очки заклинаний '+oldSpell+' → '+c.spellPoints+'; восстановлено костей хитов: '+regained+'; истощение '+oldExhaustion+' → '+c.exhaustion+'.');
   window.save?.();renderAfterRest();
   alert('Продолжительный отдых завершён.\\nЗдоровье восстановлено полностью.\\nВосстановлено костей хитов: '+regained+'.\\nБоевые и обычные очки заклинаний восстановлены.\\nИстощение: '+c.exhaustion+'.');
  }finally{restBusy=false}
 };
 const oldRender=window.renderSheet;
 if(typeof oldRender==='function')window.renderSheet=function(){const result=oldRender.apply(this,arguments);updateRestStatus();return result};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',installRestToolbar,{once:true});else installRestToolbar();
})();
