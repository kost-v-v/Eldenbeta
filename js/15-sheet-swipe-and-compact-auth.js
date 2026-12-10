// v46: full-surface swipe navigation using Pointer Events, with Touch Events fallback.
(function(){
 'use strict';
 const order=['stats','spells','attacks','equipment','personality','notes'];
 const labels={stats:'ХАРАКТЕРИСТИКИ И НАВЫКИ',spells:'ЗАКЛИНАНИЯ',attacks:'АТАКИ И БОЙ',equipment:'СНАРЯЖЕНИЕ',personality:'ЛИЧНОСТЬ',notes:'ЗАМЕТКИ'};
 const root=()=>document.getElementById('sheet');
 function selectStats(){if(typeof window.selectSheetSection==='function')window.selectSheetSection('stats',labels.stats)}
 document.addEventListener('click',e=>{if(e.target.closest('[data-view="sheet"]'))setTimeout(selectStats,0)},true);
 if(typeof window.openChar==='function'){const fn=window.openChar;window.openChar=function(){const r=fn.apply(this,arguments);setTimeout(selectStats,0);return r}}
 if(typeof window.show==='function'){const fn=window.show;window.show=function(v){const r=fn.apply(this,arguments);if(v==='sheet')setTimeout(selectStats,0);return r}}
 let start=null,lastHandled=0;
 function begin(x,y,id){if(!root()?.classList.contains('active')||document.getElementById('avatarCropModal')?.hidden===false)return;start={x,y,id,at:Date.now()}}
 function finish(x,y,id){
  if(!start||!root()?.classList.contains('active')){start=null;return}
  if(start.id!==null&&id!==null&&start.id!==id)return;
  const dx=x-start.x,dy=y-start.y,elapsed=Date.now()-start.at;start=null;
  if(Math.abs(dx)<38||Math.abs(dx)<Math.abs(dy)*1.15||elapsed>1400)return;
  if(Date.now()-lastHandled<350)return;lastHandled=Date.now();
  const visible=root().querySelector('.sheet-right-column>.tabpage:not(.hidden)');
  let active=visible?.id?.replace('tab-','')||'stats';
  if(!visible&&!root().querySelector('.sheet-abilities-fixed.hidden'))active='stats';
  let i=order.indexOf(active);if(i<0)i=0;
  const next=(i+(dx<0?1:-1)+order.length)%order.length;
  document.documentElement.dataset.sheetNavDirection=dx<0?'left':'right';
  if(typeof window.selectSheetSection==='function')window.selectSheetSection(order[next],labels[order[next]]);
 }
 if(window.PointerEvent){
  document.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'||e.pointerType==='pen')begin(e.clientX,e.clientY,e.pointerId)},{capture:true,passive:true});
  document.addEventListener('pointerup',e=>{if(e.pointerType==='touch'||e.pointerType==='pen')finish(e.clientX,e.clientY,e.pointerId)},{capture:true,passive:true});
  document.addEventListener('pointercancel',()=>{start=null},{capture:true,passive:true});
 }else{
  document.addEventListener('touchstart',e=>{if(e.touches.length===1)begin(e.touches[0].clientX,e.touches[0].clientY,null)},{capture:true,passive:true});
  document.addEventListener('touchend',e=>{if(e.changedTouches.length)finish(e.changedTouches[0].clientX,e.changedTouches[0].clientY,null)},{capture:true,passive:true});
  document.addEventListener('touchcancel',()=>{start=null},{capture:true,passive:true});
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