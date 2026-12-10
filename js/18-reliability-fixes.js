// v1: stable character-section navigation, smooth transitions, map recovery and text-only lore cards.
(()=>{
 'use strict';
 const order=['spells','stats','attacks','equipment','personality','notes'];
 const labels={spells:'Заклинания',stats:'Характеристики и навыки',attacks:'Атаки и бой',equipment:'Снаряжение',personality:'Личность',notes:'Заметки'};
 const reduced=()=>window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 const getActive=()=>{
  const root=document.querySelector('#sheet .sheet-abilities-fixed');
  if(root&&!root.classList.contains('hidden'))return 'stats';
  const tab=document.querySelector('#sheet .sheet-right-column>.tabpage:not(.hidden)');
  return tab?.id?.startsWith('tab-')?tab.id.slice(4):'stats';
 };
 function applySection(section,label){
  if(!order.includes(section))return;
  if(typeof window.mountSheetSectionLayout==='function')window.mountSheetSectionLayout();
  const root=document.querySelector('#sheet .sheet-abilities-fixed');
  const right=document.querySelector('#sheet .sheet-right-column');
  if(root&&right&&root.parentElement!==right)right.insertBefore(root,right.firstChild);
  document.querySelectorAll('#sheet .sheet-right-column>.tabpage').forEach(el=>el.classList.add('hidden'));
  const target=section==='stats'?root:document.getElementById('tab-'+section);
  if(!target)return;
  target.classList.remove('hidden','collapsed');
  const title=document.getElementById('sheetSectionCurrent');
  if(title)title.textContent=String(label||labels[section]).toLocaleUpperCase('ru');
  document.querySelectorAll('#sheet [data-sheet-section]').forEach(b=>b.classList.toggle('active',b.dataset.sheetSection===section));
  const dd=document.getElementById('sheetSectionDropdown');if(dd)dd.open=false;
  document.documentElement.dataset.sheetActiveSection=section;
 }
 window.selectSheetSection=function(section,label){
  const previous=getActive();
  const direction=document.documentElement.dataset.sheetNavDirection||(order.indexOf(section)<order.indexOf(previous)?'right':'left');
  delete document.documentElement.dataset.sheetNavDirection;
  if(section===previous){applySection(section,label);return}
  if(!reduced()&&typeof document.startViewTransition==='function'){
   try{document.startViewTransition(()=>applySection(section,label));return}catch(e){}
  }
  applySection(section,label);
  const target=section==='stats'?document.querySelector('#sheet .sheet-abilities-fixed'):document.getElementById('tab-'+section);
  if(target&&!reduced()&&typeof target.animate==='function'){
   const x=direction==='left'?28:-28;
   target.animate([{opacity:0,transform:'translate3d('+x+'px,0,0)'},{opacity:1,transform:'translate3d(0,0,0)'}],{duration:390,easing:'cubic-bezier(.18,.72,.22,1)'});
  }
 };
 document.addEventListener('click',e=>{
  const b=e.target?.closest?.('#sheet [data-sheet-section]');
  if(!b)return;
  e.preventDefault();e.stopImmediatePropagation();
  window.selectSheetSection(b.dataset.sheetSection,b.textContent.trim());
 },true);
 // Map visibility changes invalidate the dimensions measured while its panel was hidden.
 const oldShow=window.show;
 if(typeof oldShow==='function')window.show=function(id){
  const result=oldShow.apply(this,arguments);
  if(id==='worldmap'){
   const img=document.getElementById('worldMapImage');
   const refresh=()=>requestAnimationFrame(()=>{if(typeof window.mapFit==='function')window.mapFit();if(typeof window.renderMapPins==='function')window.renderMapPins()});
   if(img?.complete&&img.naturalWidth)refresh();else if(img)img.addEventListener('load',refresh,{once:true});
  }
  return result;
 };
 const mapImage=document.getElementById('worldMapImage');
 if(mapImage){
  mapImage.addEventListener('load',()=>{if(document.getElementById('worldmap')?.classList.contains('active')){window.mapFit?.();window.renderMapPins?.()}});
  mapImage.addEventListener('error',()=>{const frame=document.getElementById('mapFrame');if(frame)frame.insertAdjacentHTML('beforeend','<div class="map-load-error">Не удалось загрузить карту. Обнови страницу; если ошибка останется, проверь файл карты в репозитории.</div>')});
 }
 const mapFrame=document.getElementById('mapFrame');
 if(mapFrame&&'ResizeObserver'in window){const ro=new ResizeObserver(()=>{if(document.getElementById('worldmap')?.classList.contains('active'))window.mapFit?.()});ro.observe(mapFrame)}
 function cleanLore(){
  const root=document.getElementById('playerBookLore');if(!root)return;
  root.querySelectorAll('.source-book-page,.book-art-grid,.book-page-number').forEach(el=>el.remove());
  root.querySelectorAll('.book-page-content>.eyebrow').forEach(el=>el.remove());
  root.querySelectorAll('.book-page').forEach(el=>el.classList.add('lore-text-entry'));
  root.querySelectorAll('[data-lore-filter]').forEach(b=>{
   const value=b.dataset.loreFilter;
   if(value==='all')b.textContent='Весь материал';
   if(value==='intro')b.textContent='Введение и правила';
   if(value==='master-lore')b.textContent='Лор Междуземья';
  });
  root.querySelectorAll('.book-lore-head .pill').forEach(el=>el.textContent='Материалы Книги мастера');
  const hint=root.querySelector('.book-lore-head .muted');
  if(hint)hint.textContent='Текстовые материалы о мире, истории, богах и фракциях. Иллюстрации книжных страниц убраны.';
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',cleanLore,{once:true});else cleanLore();
 // Ensure first visible state and all six section buttons remain synchronized.
 if(document.getElementById('sheet')?.classList.contains('active'))window.selectSheetSection('stats',labels.stats);
})();