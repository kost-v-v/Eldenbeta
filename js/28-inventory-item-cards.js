(function(){
 'use strict';
 const $=id=>document.getElementById(id);
 const escHtml=value=>String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
 const catalogLabels={weaponry:'Оружие',artifact:'Артефакт',ash:'Пепел войны',spirit:'Прах духов'};
 function itemFacts(item){
  const category=item.category||catalogLabels[item.catalogType]||'Предмет';
  const qty=Math.max(0,Number(item.qty)||0);
  return [
   ['Категория',category],
   ['Количество',String(qty)],
   ['Источник',item.source||'Добавлен вручную'],
   ['Тип записи',catalogLabels[item.catalogType]||item.catalogType||'Личный предмет'],
   ['Сродство',item.affinity||''],
   ['Совместимость',item.compatible||'']
  ].filter(([,v])=>v!==''&&v!==null&&v!==undefined);
 }
 function renderInventoryCards(){
  const c=typeof char==='function'?char():null;
  const root=$('personalList');
  if(!root||!c)return;
  const items=Array.isArray(c.items)?c.items:[];
  root.innerHTML=items.length?'<div class="personal-catalog-items inventory-card-list">'+items.map((item,i)=>{
   const category=item.category||catalogLabels[item.catalogType]||'Предмет';
   const qty=Math.max(0,Number(item.qty)||0);
   const source=item.source||'Личный предмет';
   const tags=[category,'Количество: '+qty].filter(Boolean);
   return '<article class="lss-spell-card inventory-item-card" data-inventory-open="'+i+'" tabindex="0" role="button" aria-label="Открыть предмет '+escHtml(item.name||'Без названия')+'"><div class="lss-spell-main inventory-item-main"><div class="lss-spell-title">'+escHtml(item.name||'Без названия')+'</div><div class="lss-spell-sub">'+escHtml(source)+'</div><div class="inventory-item-tags">'+tags.map(t=>'<span>'+escHtml(t)+'</span>').join('')+'</div></div><div class="inventory-item-actions"><button class="btn secondary" type="button" data-inventory-transfer="'+i+'">В общее</button><button class="btn danger" type="button" data-inventory-remove="'+i+'" aria-label="Удалить предмет">×</button></div></article>';
  }).join('')+'</div>':'<p class="muted">Личный инвентарь пуст.</p>';
  bindListEvents(root);
 }
 function ensureModal(){
  let modal=$('inventoryItemInfoModal');
  if(modal)return modal;
  modal=document.createElement('div');modal.id='inventoryItemInfoModal';modal.className='lss-spell-modal';
  modal.innerHTML='<div class="lss-spell-modal-backdrop" data-inventory-close></div><section class="lss-spell-modal-panel" role="dialog" aria-modal="true" aria-labelledby="inventoryItemModalTitle"><button type="button" class="lss-spell-modal-close" data-inventory-close aria-label="Закрыть">×</button><div class="lss-spell-modal-level">ПРЕДМЕТ В ИНВЕНТАРЕ</div><h2 id="inventoryItemModalTitle"></h2><div class="lss-spell-modal-facts"></div><div class="lss-spell-modal-description"></div><div class="inventory-modal-actions"><button class="btn secondary" type="button" data-inventory-modal-action="transfer">В общую сокровищницу</button><button class="btn danger" type="button" data-inventory-modal-action="remove">Удалить предмет</button></div></section>';
  document.body.appendChild(modal);
  modal.addEventListener('click',e=>{
   if(e.target.closest('[data-inventory-close]')){closeModal();return}
   const action=e.target.closest('[data-inventory-modal-action]');
   if(action){
    const index=Number(modal.dataset.itemIndex);
    closeModal();
    if(action.dataset.inventoryModalAction==='transfer')window.toShared?.(index);
    if(action.dataset.inventoryModalAction==='remove')window.removePersonal?.(index);
   }
  });
  modal.addEventListener('keydown',e=>{if(e.key==='Escape')closeModal()});
  return modal;
 }
 function openModal(index){
  const c=typeof char==='function'?char():null,item=c?.items?.[index];
  if(!item)return;
  const modal=ensureModal();
  modal.dataset.itemIndex=String(index);
  modal.querySelector('#inventoryItemModalTitle').textContent=item.name||'Без названия';
  modal.querySelector('.lss-spell-modal-facts').innerHTML=itemFacts(item).map(([label,value])=>'<div><small>'+escHtml(label)+'</small><b>'+escHtml(value)+'</b></div>').join('');
  const description=modal.querySelector('.lss-spell-modal-description');
  description.textContent=item.description||'Для этого предмета подробное описание не добавлено.';
  description.style.whiteSpace='pre-line';
  modal.classList.add('is-open');
  document.body.classList.add('lss-spell-modal-open');
  modal.querySelector('.lss-spell-modal-close').focus();
 }
 function closeModal(){
  const modal=$('inventoryItemInfoModal');
  if(!modal)return;
  modal.classList.remove('is-open');
  if(!$('lssSpellInfoModal')?.classList.contains('is-open')&&!$('combatAbilityInfoModal')?.classList.contains('is-open'))document.body.classList.remove('lss-spell-modal-open');
 }
 function bindListEvents(root){
  if(root.dataset.inventoryCardsBound)return;
  root.dataset.inventoryCardsBound='1';
  root.addEventListener('click',e=>{
   const transfer=e.target.closest('[data-inventory-transfer]');
   if(transfer){e.preventDefault();e.stopPropagation();window.toShared?.(Number(transfer.dataset.inventoryTransfer));return}
   const remove=e.target.closest('[data-inventory-remove]');
   if(remove){e.preventDefault();e.stopPropagation();window.removePersonal?.(Number(remove.dataset.inventoryRemove));return}
   if(e.target.closest('button,input,select,label'))return;
   const card=e.target.closest('[data-inventory-open]');
   if(card&&root.contains(card))openModal(Number(card.dataset.inventoryOpen));
  });
  root.addEventListener('keydown',e=>{
   if((e.key==='Enter'||e.key===' ')&&e.target.matches('[data-inventory-open]')){e.preventDefault();openModal(Number(e.target.dataset.inventoryOpen))}
  });
 }
 function installStyles(){
  if($('eldenbeta-inventory-card-styles'))return;
  const style=document.createElement('style');style.id='eldenbeta-inventory-card-styles';
  style.textContent=`
   #personalList .inventory-card-list{display:grid;grid-template-columns:1fr;gap:7px}
   #personalList .inventory-item-card{display:grid!important;grid-template-columns:minmax(0,1fr) auto!important;grid-template-rows:auto!important;align-items:center;gap:12px;margin:0;padding:10px 12px;min-width:0}
   #personalList .inventory-item-main{grid-column:1!important;grid-row:1!important;min-width:0;flex:1}
   #personalList .inventory-item-main .lss-spell-title{font-size:13px;overflow-wrap:anywhere}
   #personalList .inventory-item-main .lss-spell-sub{font-size:10px;overflow-wrap:anywhere}
   #personalList .inventory-item-tags{display:flex;flex-wrap:wrap;gap:5px;margin-top:6px}
   #personalList .inventory-item-tags span{padding:3px 7px;border:1px solid #75613c55;border-radius:5px;background:#ffffff05;color:var(--muted);font-size:10px}
   #personalList .inventory-item-actions{grid-column:2!important;grid-row:1!important;display:flex;align-items:center;gap:6px;flex-shrink:0}
   #personalList .inventory-item-actions .btn{padding:6px 9px;font-size:11px}
   #personalList .inventory-item-actions [data-inventory-remove]{min-width:28px;padding:5px 8px}
   #inventoryItemInfoModal .inventory-modal-actions{display:flex;justify-content:flex-end;flex-wrap:wrap;gap:8px;margin-top:14px;padding-top:12px;border-top:1px solid #75613c66}
   @media(max-width:600px){#personalList .inventory-item-card{grid-template-columns:minmax(0,1fr)!important;grid-template-rows:auto auto!important;align-items:flex-start;gap:9px}#personalList .inventory-item-actions{grid-column:1!important;grid-row:2!important;width:100%;justify-content:flex-start}#inventoryItemInfoModal .inventory-modal-actions{justify-content:stretch}#inventoryItemInfoModal .inventory-modal-actions .btn{flex:1}}
  `;
  document.head.appendChild(style);
 }
 window.renderPersonal=renderInventoryCards;
 installStyles();
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',renderInventoryCards,{once:true});
 else renderInventoryCards();
})();