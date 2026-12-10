// v47: restore reliable site navigation and implement the agreed circular sheet swipe order.
(function(){
 'use strict';
 const order=['spells','stats','attacks','equipment','personality','notes'];
 const labels={spells:'ЗАКЛИНАНИЯ',stats:'ХАРАКТЕРИСТИКИ И НАВЫКИ',attacks:'АТАКИ И БОЙ',equipment:'СНАРЯЖЕНИЕ',personality:'ЛИЧНОСТЬ',notes:'ЗАМЕТКИ'};
 const sheet=()=>document.getElementById('sheet');
 // Delegate primary navigation centrally; this avoids depending on per-button onclick assignments.
 document.addEventListener('click',function(e){
  const button=e.target?.closest?.('.navbtn[data-view]');
  if(!button)return;
  e.preventDefault();e.stopImmediatePropagation();
  const id=button.dataset.view;
  if(typeof window.show==='function')window.show(id);
  else{
   document.querySelectorAll('.view').forEach(v=>v.classList.toggle('active',v.id===id));
   document.querySelectorAll('.navbtn').forEach(v=>v.classList.toggle('active',v===button));
   window.scrollTo(0,0);
  }
 },true);
 let start=null,lastHandled=0,horizontalIntent=false;
 function begin(x,y,id){
  if(!sheet()?.classList.contains('active')||document.getElementById('avatarCropModal')?.hidden===false||document.getElementById('avatarPreviewModal')?.classList.contains('open'))return;
  start={x,y,id,at:Date.now()};horizontalIntent=false;
 }
 function move(x,y,e){
  if(!start)return;
  const dx=x-start.x,dy=y-start.y;
  if(Math.abs(dx)>12&&Math.abs(dx)>Math.abs(dy)*.55){horizontalIntent=true;if(e.cancelable)e.preventDefault()}
 }
 function activeSection(){
  const visible=sheet()?.querySelector('.sheet-right-column>.tabpage:not(.hidden)');
  if(visible?.id?.startsWith('tab-'))return visible.id.slice(4);
  const stats=sheet()?.querySelector('.sheet-abilities-fixed');
  return stats&&!stats.classList.contains('hidden')?'stats':'stats';
 }
 function finish(x,y,id){
  if(!start)return;
  if(start.id!==null&&id!==null&&start.id!==id)return;
  const dx=x-start.x,dy=y-start.y,elapsed=Date.now()-start.at;start=null;
  // Accept comfortable diagonal swipes; preserve native vertical page scrolling.
  if(Math.abs(dx)<30||Math.abs(dx)<Math.abs(dy)*.55||elapsed>1700||(!horizontalIntent&&Math.abs(dx)<55))return;
  if(Date.now()-lastHandled<320)return;lastHandled=Date.now();
  let index=order.indexOf(activeSection());if(index<0)index=1;
  const next=(index+(dx<0?1:-1)+order.length)%order.length;
  document.documentElement.dataset.sheetNavDirection=dx<0?'left':'right';
  if(typeof window.selectSheetSection==='function')window.selectSheetSection(order[next],labels[order[next]]);
 }
 document.addEventListener('touchstart',e=>{if(e.touches.length===1)begin(e.touches[0].clientX,e.touches[0].clientY,null)},{capture:true,passive:true});
 document.addEventListener('touchmove',e=>{if(e.touches.length===1)move(e.touches[0].clientX,e.touches[0].clientY,e)},{capture:true,passive:false});
 document.addEventListener('touchend',e=>{if(e.changedTouches.length)finish(e.changedTouches[0].clientX,e.changedTouches[0].clientY,null)},{capture:true,passive:true});
 document.addEventListener('touchcancel',()=>{start=null;horizontalIntent=false},{capture:true,passive:true});
 if(window.PointerEvent){
  document.addEventListener('pointerdown',e=>{if(e.pointerType==='pen')begin(e.clientX,e.clientY,e.pointerId)},{capture:true,passive:true});
  document.addEventListener('pointermove',e=>{if(e.pointerType==='pen')move(e.clientX,e.clientY,e)},{capture:true,passive:false});
  document.addEventListener('pointerup',e=>{if(e.pointerType==='pen')finish(e.clientX,e.clientY,e.pointerId)},{capture:true,passive:true});
  document.addEventListener('pointercancel',()=>{start=null},{capture:true,passive:true});
 }
 function compactAuthPanel(){
  const panel=document.getElementById('cloudAuthPanel'),logout=document.getElementById('cloudLogoutButton'),header=document.querySelector('.top .row');
  if(!panel||!logout||!header||logout.dataset.compactMoved==='1')return;
  logout.dataset.compactMoved='1';logout.classList.add('cloud-compact-logout');header.appendChild(logout);
  const observer=new MutationObserver(()=>{const signed=panel.classList.contains('signed-in');document.body.classList.toggle('cloud-authenticated-compact',signed);panel.hidden=signed});
  observer.observe(panel,{attributes:true,attributeFilter:['class']});
  const signed=panel.classList.contains('signed-in');document.body.classList.toggle('cloud-authenticated-compact',signed);panel.hidden=signed;
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',compactAuthPanel,{once:true});else compactAuthPanel();
 setTimeout(compactAuthPanel,0);
})();