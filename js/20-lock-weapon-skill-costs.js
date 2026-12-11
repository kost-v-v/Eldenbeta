(()=>{
 const $=id=>document.getElementById(id);
 const message='Стоимость навыка задаётся каталогом вооружения или Пеплом войны и не редактируется в листе персонажа.';
 const originalUpdate=window.updateCombatAbilitySetting;
 window.updateCombatAbilitySetting=function(index,field,value){
  if(field==='cost') { alert(message); return; }
  if(typeof originalUpdate==='function')return originalUpdate(index,field,value);
 };
 function lockCostFields(){
  const root=$('combatAbilityRows');if(!root)return;
  root.querySelectorAll('.combat-ability-row').forEach(row=>{
   row.querySelectorAll('label').forEach(label=>{
    if(!/стоимость/i.test(label.textContent||''))return;
    const input=label.querySelector('input');if(!input)return;
    const value=String(input.value||'').trim();
    const fixed=document.createElement('span');fixed.className='small locked-weapon-cost';fixed.textContent=value?('Стоимость фиксирована: '+value+' очк.'):'Стоимость не указана';
    label.replaceWith(fixed);
   });
  });
 }
 const originalRender=window.renderCombatAbilities;
 if(typeof originalRender==='function')window.renderCombatAbilities=function(){const result=originalRender.apply(this,arguments);lockCostFields();return result};
 const root=$('combatAbilityRows');
 if(root)new MutationObserver(lockCostFields).observe(root,{childList:true,subtree:true});
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',lockCostFields);else lockCostFields();
})();
