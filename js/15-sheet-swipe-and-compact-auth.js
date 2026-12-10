// v44: reliable default sheet section, touch navigation, and compact signed-in account UI.
(function(){
  'use strict';
  const sections=[
    ['stats','ХАРАКТЕРИСТИКИ И НАВЫКИ'],
    ['attacks','АТАКИ И БОЙ'],
    ['equipment','СНАРЯЖЕНИЕ'],
    ['personality','ЛИЧНОСТЬ'],
    ['notes','ЗАМЕТКИ'],
    ['spells','ЗАКЛИНАНИЯ']
  ];
  function selectStats(){
    if(typeof window.selectSheetSection==='function') window.selectSheetSection('stats','ХАРАКТЕРИСТИКИ И НАВЫКИ');
  }
  // Catch every route into the sheet, including calls from inline handlers.
  document.addEventListener('click',function(event){
    const nav=event.target.closest('[data-view="sheet"]');
    if(nav) setTimeout(selectStats,0);
  },true);
  if(typeof window.openChar==='function'){
    const originalOpenChar=window.openChar;
    window.openChar=function(index){const result=originalOpenChar.apply(this,arguments);setTimeout(selectStats,0);return result;};
  }
  if(typeof window.show==='function'){
    const originalShow=window.show;
    window.show=function(view){const result=originalShow.apply(this,arguments);if(view==='sheet')setTimeout(selectStats,0);return result;};
  }
  // Horizontal swipe changes the active sheet section. Ignore form controls and
  // interactive widgets so editing fields and using controls remains reliable.
  let startX=0,startY=0,startAt=0;
  const sheet=()=>document.getElementById('sheet');
  document.addEventListener('touchstart',function(event){
    if(!sheet()?.classList.contains('active')||event.touches.length!==1)return;
    const target=event.target;
    if(target.closest('input,textarea,select,button,a,summary,[contenteditable="true"],.sheet-section-dropdown')){startAt=0;return;}
    startX=event.touches[0].clientX;startY=event.touches[0].clientY;startAt=Date.now();
  },{passive:true});
  document.addEventListener('touchend',function(event){
    if(!startAt||!sheet()?.classList.contains('active')||!event.changedTouches.length)return;
    const dx=event.changedTouches[0].clientX-startX,dy=event.changedTouches[0].clientY-startY;
    const elapsed=Date.now()-startAt;startAt=0;
    if(Math.abs(dx)<65||Math.abs(dx)<Math.abs(dy)*1.35||elapsed>850)return;
    const active=document.querySelector('#sheet [data-sheet-section].active');
    let index=sections.findIndex(x=>x[0]===active?.dataset.sheetSection);
    if(index<0)index=0;
    const next=dx<0?sections.findIndex(x=>x[0]==='spells'):Math.max(0,index-1);
    if(next!==index&&typeof window.selectSheetSection==='function'){
      document.documentElement.dataset.sheetNavDirection=dx<0?'left':'right';
      window.selectSheetSection(sections[next][0],sections[next][1]);
    }
  },{passive:true});
  // Once authenticated, remove the large cloud panel from the page. Keep a
  // compact sign-out control in the existing header for account management.
  function compactAuthPanel(){
    const panel=document.getElementById('cloudAuthPanel'),logout=document.getElementById('cloudLogoutButton'),header=document.querySelector('.top .row');
    if(!panel||!logout||!header||logout.dataset.compactMoved==='1')return;
    logout.dataset.compactMoved='1';
    logout.classList.add('cloud-compact-logout');
    header.appendChild(logout);
    const observer=new MutationObserver(()=>{
      const signed=panel.classList.contains('signed-in');
      document.body.classList.toggle('cloud-authenticated-compact',signed);
      panel.hidden=signed;
    });
    observer.observe(panel,{attributes:true,attributeFilter:['class']});
    const signed=panel.classList.contains('signed-in');
    document.body.classList.toggle('cloud-authenticated-compact',signed);
    panel.hidden=signed;
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',compactAuthPanel,{once:true});else compactAuthPanel();
  // Supabase can update the panel class after this script initializes.
  setTimeout(compactAuthPanel,0);
})();
