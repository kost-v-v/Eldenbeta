/* Targeted fixes: live maximum HP in health modal, Grimoire-clean spell text,
   and compact mobile weapon-skill cards. No combat or healing mechanics changed. */
(()=>{
 'use strict';
 const $=id=>document.getElementById(id);
 const current=()=>typeof window.char==='function'?window.char():null;

 // The max-HP field is part of the health dialog. Save and refresh the hero
 // panel as the value is typed; do not run the Heal action or alter current HP.
 function ensureMaxHpField(){
  const modal=$('sheetHealthModal'),card=modal?.querySelector('.sheet-action-card');
  if(!card)return null;
  let input=$('healthMaxAmount');
  if(!input){
   const label=document.createElement('label');
   label.textContent='Максимум хитов';
   input=document.createElement('input');
   input.id='healthMaxAmount';input.type='number';input.min='1';input.step='1';
   label.appendChild(input);
   const temp=$('healthTempAmount')?.closest('label');
   if(temp)temp.insertAdjacentElement('beforebegin',label);else card.appendChild(label);
  }
  return input;
 }
 function refreshMaxHp(){
  const c=current(),input=$('healthMaxAmount');if(!c||!input)return;
  const raw=Number(input.value);if(!Number.isFinite(raw)||raw<1)return;
  c.maxhp=Math.floor(raw);
  window.save?.();
  const balance=$('healthModalBalance');
  if(balance)balance.textContent=(Number(c.hp)||0)+' / '+c.maxhp+' ОЗ';
  window.updateDerived?.();
  window.renderSheetHero?.();
  window.renderParty?.();
  const hitDiceButton=$('hitDiceModalSection')?.querySelector('[data-hit-dice-roll]');
  if(hitDiceButton)hitDiceButton.disabled=(Number(c.hitDiceSpent)||0)>=Math.max(1,Number(c.level)||1)||Number(c.hp)>=c.maxhp;
 }
 function installHealth(){
  ensureMaxHpField();
  const original=window.openHealthModal;
  if(typeof original==='function'&&!original.__eldenLiveMaxHp){
   const wrapped=function(){
    const result=original.apply(this,arguments);
    const c=current(),input=ensureMaxHpField();
    if(c&&input)input.value=Math.max(1,Number(c.maxhp)||1);
    return result;
   };
   wrapped.__eldenLiveMaxHp=true;window.openHealthModal=wrapped;
  }
  if(!document.__eldenLiveMaxHpBound){
   document.__eldenLiveMaxHpBound=true;
   document.addEventListener('input',e=>{
    if(e.target?.id==='healthMaxAmount')refreshMaxHp();
   },true);
  }
 }

 // The same text-cleaning rule is used when a spell is added from Grimoire
 // and when its detail popup is rendered. Remove only duplicated metadata lines.
 function cleanSpellDescription(raw){
  let value=String(raw??'').replace(/\r\n?/g,'\n').trim();
  value=value.replace(/([а-яё])-[ \t]*\n[ \t]*([а-яё])/giu,'$1$2');
  value=value.replace(/^\s*(?:(?:чары|молитвы?|заклинание|заговор-молитва|заговор|ритуал)\s*(?:\d+\s*[-–]?\s*(?:го|й)\s+уровня)?(?:\s*\([^)]*\))?\s*)\n?/i,'');
  value=value.split('\n').filter(line=>!/^\s*(?:время\s+накладывания|время|дистанция|дальность|компоненты|длительность)\s*:/i.test(line.trim())).join('\n');
  return value.trim();
 }
 window.eldenbetaCleanSpellDescription=cleanSpellDescription;

 // Compact, readable layout for weapon skills and Ashes of War on phones.
 function installCombatMobileStyles(){
  if($('eldenbeta-combat-mobile-fix'))return;
  const style=document.createElement('style');style.id='eldenbeta-combat-mobile-fix';
  style.textContent=`
   @media(max-width:700px){
    #combatAbilityRows{display:grid!important;grid-template-columns:minmax(0,1fr)!important;gap:8px!important;width:100%!important;min-width:0!important}
    #combatAbilityRows .lss-combat-card{
     display:grid!important;grid-template-columns:minmax(0,1fr)!important;
     grid-template-areas:"main" "controls"!important;grid-template-rows:auto auto!important;
     align-items:start!important;justify-content:stretch!important;flex-direction:initial!important;
     flex-wrap:initial!important;gap:9px!important;width:100%!important;min-width:0!important;
     max-width:100%!important;box-sizing:border-box!important;padding:11px 12px!important;
     margin:0!important;overflow:hidden!important;
    }
    #combatAbilityRows .lss-combat-card .combat-card-main{
     grid-area:main!important;display:block!important;width:100%!important;min-width:0!important;
     max-width:100%!important;overflow-wrap:anywhere!important;
    }
    #combatAbilityRows .lss-combat-card .combat-card-main .lss-spell-title{
     font-size:14px!important;line-height:1.3!important;white-space:normal!important;overflow-wrap:anywhere!important;
    }
    #combatAbilityRows .lss-combat-card .combat-card-main .lss-spell-sub{
     margin-top:3px!important;font-size:10px!important;line-height:1.35!important;white-space:normal!important;overflow-wrap:anywhere!important;
    }
    #combatAbilityRows .lss-combat-card .combat-card-controls{
     grid-area:controls!important;display:flex!important;flex-direction:row!important;
     align-items:center!important;justify-content:flex-start!important;flex-wrap:wrap!important;
     gap:7px!important;width:100%!important;max-width:100%!important;min-width:0!important;
     margin:0!important;
    }
    #combatAbilityRows .combat-payment-switch{display:inline-flex!important;flex:0 0 auto!important;max-width:100%!important}
    #combatAbilityRows .combat-payment-switch button{min-height:32px!important;padding:6px 9px!important;font-size:11px!important}
    #combatAbilityRows .combat-cost-fixed{display:inline-flex!important;align-items:center!important;min-height:30px!important;font-size:11px!important;white-space:nowrap!important}
    #combatAbilityRows .lss-spell-cast,#combatAbilityRows .lss-combat-remove{
     flex:0 0 32px!important;width:32px!important;min-width:32px!important;height:32px!important;
     max-width:32px!important;margin:0!important;
    }
   }
  `;
  document.head.appendChild(style);
 }
 function init(){installHealth();installCombatMobileStyles()}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
 (window.eldenbetaSheetRenderCallbacks||(window.eldenbetaSheetRenderCallbacks=[])).push(()=>{ensureMaxHpField();installCombatMobileStyles()});
})();
