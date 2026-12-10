// v45: native-feeling horizontal transitions between character-sheet sections.
(function(){
  'use strict';
  const order=['stats','attacks','equipment','personality','notes','spells'];
  const original=window.selectSheetSection;
  if(typeof original!=='function')return;
  function activeSection(){
    const tab=document.querySelector('#sheet .sheet-right-column>.tabpage:not(.hidden)');
    if(tab?.id?.startsWith('tab-'))return tab.id.slice(4);
    const stats=document.querySelector('#sheet .sheet-abilities-fixed');
    return stats&&!stats.classList.contains('hidden')?'stats':null;
  }
  function targetFor(section){
    return section==='stats'?document.querySelector('#sheet .sheet-abilities-fixed'):document.getElementById('tab-'+section);
  }
  window.selectSheetSection=function(section,label){
    const from=activeSection();
    const result=original.apply(this,arguments);
    const target=targetFor(section);
    if(!target)return result;
    const explicit=document.documentElement.dataset.sheetNavDirection;
    delete document.documentElement.dataset.sheetNavDirection;
    const fromIndex=order.indexOf(from),toIndex=order.indexOf(section);
    const direction=explicit||(toIndex>=0&&fromIndex>=0&&toIndex<fromIndex?'right':'left');
    const reduce=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if(!reduce&&typeof target.animate==='function'){
      target.style.willChange='transform,opacity';
      const x=direction==='left'?26:-26;
      const animation=target.animate(
        [{opacity:.55,transform:'translate3d('+x+'px,0,0)'},{opacity:1,transform:'translate3d(0,0,0)'}],
        {duration:270,easing:'cubic-bezier(.22,.75,.25,1)',fill:'both'}
      );
      animation.onfinish=()=>{target.style.willChange='';target.style.transform='';target.style.opacity='';};
      animation.oncancel=()=>{target.style.willChange='';target.style.transform='';target.style.opacity='';};
    }
    return result;
  };
})();