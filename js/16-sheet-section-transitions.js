// v46: smooth section transitions in the same circular order as touch navigation.
(function(){
 'use strict';
 const order=['spells','stats','attacks','equipment','personality','notes'];
 const original=window.selectSheetSection;
 if(typeof original!=='function')return;
 function activeSection(){
  const tab=document.querySelector('#sheet .sheet-right-column>.tabpage:not(.hidden)');
  if(tab?.id?.startsWith('tab-'))return tab.id.slice(4);
  return 'stats';
 }
 function targetFor(section){return section==='stats'?document.querySelector('#sheet .sheet-abilities-fixed'):document.getElementById('tab-'+section)}
 window.selectSheetSection=function(section,label){
  const from=activeSection(),result=original.apply(this,arguments),target=targetFor(section);
  if(!target)return result;
  const explicit=document.documentElement.dataset.sheetNavDirection;delete document.documentElement.dataset.sheetNavDirection;
  const a=order.indexOf(from),b=order.indexOf(section),direction=explicit||(a>=0&&b>=0&&b<a?'right':'left');
  if(!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches&&typeof target.animate==='function'){
   const x=direction==='left'?24:-24;
   const animation=target.animate([{opacity:.55,transform:'translate3d('+x+'px,0,0)'},{opacity:1,transform:'translate3d(0,0,0)'}],{duration:250,easing:'cubic-bezier(.22,.75,.25,1)',fill:'both'});
   animation.onfinish=animation.oncancel=()=>{target.style.transform='';target.style.opacity='';};
  }
  return result;
 };
})();