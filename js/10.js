(function(){
  const oldShow=window.showDiceModal;
  let diceToastTimer=null;
  window.showDiceModal=function(title,total,detail,dieLabel='ИТОГ'){
    if(typeof oldShow==='function')oldShow(title,total,detail,dieLabel);
    const modal=document.getElementById('diceModal');if(!modal)return;
    modal.setAttribute('aria-modal','false');
    if(diceToastTimer)clearTimeout(diceToastTimer);
    diceToastTimer=setTimeout(()=>{modal.classList.remove('open');modal.setAttribute('aria-hidden','true');},6500);
  };
  const oldClose=window.closeDiceModal;
  window.closeDiceModal=function(){if(diceToastTimer)clearTimeout(diceToastTimer);if(typeof oldClose==='function')oldClose();};
  document.addEventListener('DOMContentLoaded',()=>{if(typeof window.mountSheetSectionLayout==='function')window.mountSheetSectionLayout();if(typeof window.renderCharacterFeats==='function')window.renderCharacterFeats();});
  if(typeof window.mountSheetSectionLayout==='function')window.mountSheetSectionLayout();
  if(typeof window.renderCharacterFeats==='function')window.renderCharacterFeats();
})();
