(function(){
 'use strict';
 const $=id=>document.getElementById(id);
 const escHtml=value=>String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
 const catalogLabels={weaponry:'Оружие',artifact:'Артефакт',ash:'Пепел войны',spirit:'Прах духов'};
 const inventoryFilters=[['all','Все'],['weaponry','Вооружение'],['artifact','Артефакты'],['ash','Пеплы войны'],['spirit','Прахи духов'],['custom','Добавлено игроком']];
 const inventoryFilterOf=item=>['weaponry','artifact','ash','spirit'].includes(item?.catalogType)?item.catalogType:'custom';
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
 const catalogKindLabels={weaponry:'Оружие',artifact:'Артефакты',ash:'Пеплы войны',spirit:'Прахи духов'};
 const catalogKinds=['weaponry','artifact','ash','spirit'];
 function catalogRows(kind){
  let rows=window.ELDEN_CATALOG_DATA?.[kind];
  if(!Array.isArray(rows)||!rows.length){
   const node=$(kind+'Data');
   if(node){try{rows=JSON.parse(node.textContent||'[]')}catch(e){rows=[]}}
  }
  if(!Array.isArray(rows))rows=[];
  const seen=new Set();
  return rows.filter(x=>{
   const key=String(x.title||x.ash||'').trim().replace(/\\s+/g,' ').toLocaleLowerCase('ru');
   if(!key||seen.has(key))return false;seen.add(key);return true;
  });
 }
 function ensureCatalogSearch(root){
  let panel=$('inventoryCatalogSearch');
  if(!panel){
   panel=document.createElement('section');panel.id='inventoryCatalogSearch';panel.className='inventory-catalog-search';
   panel.innerHTML='<div class="inventory-catalog-search-head"><b>Найти предмет в справочниках</b><span>Оружие · Артефакты · Пеплы · Прахи</span></div><div class="inventory-catalog-search-controls"><input id="inventoryCatalogQuery" type="search" autocomplete="off" placeholder="Название предмета или часть описания…" aria-label="Поиск предмета в каталогах"><select id="inventoryCatalogKind" aria-label="Категория предмета"><option value="all">Все категории</option><option value="weaponry">Оружие</option><option value="artifact">Артефакты</option><option value="ash">Пеплы войны</option><option value="spirit">Прахи духов</option></select></div><div id="inventoryCatalogResults" class="inventory-catalog-results" aria-live="polite"></div>';
   root.parentElement?.insertBefore(panel,root);
  }
  const input=$('inventoryCatalogQuery'),select=$('inventoryCatalogKind'),results=$('inventoryCatalogResults');
  if(!input||!select||!results||panel.dataset.bound)return;
  const render=()=>{
   const q=String(input.value||'').trim().toLocaleLowerCase('ru').replace(/ё/g,'е');
   const kinds=select.value==='all'?catalogKinds:[select.value];
   if(!q){results.innerHTML='<div class="inventory-catalog-hint">Введи название или часть описания, чтобы найти предмет в справочниках.</div>';return}
   const found=[];
   kinds.forEach(kind=>catalogRows(kind).forEach((item,index)=>{
    const text=Object.values(item||{}).filter(v=>typeof v==='string'||typeof v==='number').join(' ').toLocaleLowerCase('ru').replace(/ё/g,'е');
    if(text.includes(q))found.push({kind,item,index});
   }));
   if(!found.length){results.innerHTML='<div class="inventory-catalog-hint">Ничего не найдено. Попробуй другое название.</div>';return}
   results.innerHTML=found.slice(0,15).map(({kind,item,index})=>{
    const name=item.title||item.ash||'Без названия',source=item.source||'Книга кампании';
    const detail=kind==='ash'?[item.affinity,item.skillName].filter(Boolean).join(' · '):kind==='spirit'?String(item.body||'').slice(0,140):String(item.category||'');
    return '<div class="inventory-catalog-result"><div class="inventory-catalog-result-info"><b>'+escHtml(name)+'</b><small>'+escHtml(catalogKindLabels[kind]+' · '+source)+'</small>'+(detail?'<span>'+escHtml(detail)+'</span>':'')+'</div><button type="button" class="btn secondary" data-inventory-catalog-add="'+kind+'" data-inventory-catalog-index="'+index+'">＋ Добавить</button></div>';
   }).join('')+(found.length>15?'<div class="inventory-catalog-hint">Показаны первые 15 результатов. Уточни поиск, чтобы сузить список.</div>':'');
  };
  input.addEventListener('input',render);select.addEventListener('change',render);
  results.addEventListener('click',e=>{
   const button=e.target.closest('[data-inventory-catalog-add]');if(!button)return;
   const add=window.addCatalogItem;
   if(typeof add!=='function'){results.insertAdjacentHTML('beforeend','<div class="inventory-catalog-hint">Добавление из справочника временно недоступно.</div>');return}
   add(button.dataset.inventoryCatalogAdd,Number(button.dataset.inventoryCatalogIndex));
   render();
  });
  panel.dataset.bound='1';render();
 }
 function renderInventoryCards(){
  const c=typeof char==='function'?char():null;
  const root=$('personalList');
  if(!root||!c)return;
  ensureCatalogSearch(root);
  const items=Array.isArray(c.items)?c.items:[];
  const active=root.dataset.inventoryFilter||'all';
  const counts=Object.fromEntries(inventoryFilters.map(([key])=>[key,key==='all'?items.length:items.filter(item=>inventoryFilterOf(item)===key).length]));
  const visible=active==='all'?items:items.filter(item=>inventoryFilterOf(item)===active);
  const filters='<div class="inventory-category-filters" role="group" aria-label="Фильтр снаряжения">'+inventoryFilters.map(([key,label])=>'<button type="button" class="inventory-category-filter'+(active===key?' is-active':'')+'" data-inventory-filter="'+key+'" aria-pressed="'+(active===key)+'">'+label+' <span>'+counts[key]+'</span></button>').join('')+'</div>';
  root.innerHTML=filters+(visible.length?'<div class="personal-catalog-items inventory-card-list">'+visible.map(item=>{const i=items.indexOf(item);
   const category=item.category||catalogLabels[item.catalogType]||'Личный предмет';
   const qty=Math.max(0,Number(item.qty)||0);
   const source=item.source||'Личный предмет';
   const tags=[category,'Количество: '+qty].filter(Boolean);
   return '<article class="lss-spell-card inventory-item-card" data-inventory-open="'+i+'" tabindex="0" role="button" aria-label="Открыть предмет '+escHtml(item.name||'Без названия')+'"><div class="lss-spell-main inventory-item-main"><div class="lss-spell-title">'+escHtml(item.name||'Без названия')+'</div><div class="lss-spell-sub">'+escHtml(source)+'</div><div class="inventory-item-tags">'+tags.map(t=>'<span>'+escHtml(t)+'</span>').join('')+'</div></div><div class="inventory-item-actions"><button class="btn secondary" type="button" data-inventory-transfer="'+i+'">В общее</button><button class="btn danger" type="button" data-inventory-remove="'+i+'" aria-label="Удалить предмет">×</button></div></article>';
  }).join('')+'</div>':'<p class="muted inventory-filter-empty">'+(items.length?'В этой категории пока нет предметов.':'Личный инвентарь пуст.')+'</p>');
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
  modal.dataset.itemCatalogType=item.catalogType||'custom';
  modal.querySelector('#inventoryItemModalTitle').textContent=item.name||'Без названия';
  modal.querySelector('.lss-spell-modal-facts').innerHTML=itemFacts(item).map(([label,value])=>'<div><small>'+escHtml(label)+'</small><b>'+escHtml(value)+'</b></div>').join('');
  const description=modal.querySelector('.lss-spell-modal-description');
  let descriptionText=item.description||'Для этого предмета подробное описание не добавлено.';
  if(item.catalogType==='ash')descriptionText=descriptionText.split(/\r?\n/).filter(line=>!/^\s*(?:Пепел|Сродство|Совместимое\s+оружие|Навык)\s*:/i.test(line)).join('\n').replace(/^\s+|\s+$/g,'').replace(/\n{3,}/g,'\n\n');
  /* On phones, render weapon/artifact/Ash descriptions with the same paragraph
     formatter used by the spell grimoire. Desktop keeps its original plain-text flow. */
  if((item.catalogType==='weaponry'||item.catalogType==='artifact'||item.catalogType==='ash')&&window.matchMedia&&window.matchMedia('(max-width:700px)').matches){
   const paragraphs=String(descriptionText).replace(/\r\n?/g,'\n').trim()
    .split(/\n[ \t]*\n+/)
    .map(p=>p.replace(/[ \t]*\n[ \t]*/g,' ').replace(/[ \t]{2,}/g,' ').trim())
    .filter(Boolean);
   description.innerHTML=paragraphs.map(p=>'<p>'+escHtml(p)+'</p>').join('');
   description.style.whiteSpace='normal';
  }else{
   description.textContent=descriptionText;
   description.style.whiteSpace='pre-line';
  }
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
   const filter=e.target.closest('[data-inventory-filter]');
   if(filter){e.preventDefault();e.stopPropagation();root.dataset.inventoryFilter=filter.dataset.inventoryFilter;renderInventoryCards();return}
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
    #personalList .inventory-category-filters{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 10px}
    #personalList .inventory-category-filter{display:inline-flex;align-items:center;gap:6px;padding:6px 9px;border:1px solid #75613c66;border-radius:6px;background:#ffffff05;color:var(--muted);font:inherit;font-size:11px;cursor:pointer}
    #personalList .inventory-category-filter span{font-size:9px;opacity:.75}
    #personalList .inventory-category-filter.is-active{border-color:var(--gold2);background:#b18b4b22;color:var(--gold2)}
    #personalList .inventory-filter-empty{padding:8px 2px;font-size:12px}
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
  const catalogStyle=document.createElement('style');catalogStyle.id='eldenbeta-inventory-catalog-search-styles';catalogStyle.textContent="\n   #inventoryCatalogSearch{margin:10px 0 14px;padding:11px;border:1px solid #75613c66;border-radius:9px;background:linear-gradient(105deg,#29251d,#1d1b17)}\n   #inventoryCatalogSearch .inventory-catalog-search-head{display:flex;align-items:baseline;justify-content:space-between;gap:8px;margin-bottom:8px}\n   #inventoryCatalogSearch .inventory-catalog-search-head b{font-size:13px;color:var(--gold2)}\n   #inventoryCatalogSearch .inventory-catalog-search-head span{font-size:10px;color:var(--muted)}\n   #inventoryCatalogSearch .inventory-catalog-search-controls{display:grid;grid-template-columns:minmax(0,1fr) 150px;gap:7px}\n   #inventoryCatalogSearch .inventory-catalog-search-controls input,#inventoryCatalogSearch .inventory-catalog-search-controls select{width:100%;min-width:0;box-sizing:border-box}\n   #inventoryCatalogSearch .inventory-catalog-results{display:grid;gap:5px;margin-top:8px}\n   #inventoryCatalogSearch .inventory-catalog-hint{padding:7px 2px;color:var(--muted);font-size:11px}\n   #inventoryCatalogSearch .inventory-catalog-result{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 9px;border:1px solid #75613c44;border-radius:7px;background:#ffffff04}\n   #inventoryCatalogSearch .inventory-catalog-result-info{display:flex;flex:1;min-width:0;flex-direction:column;gap:3px}\n   #inventoryCatalogSearch .inventory-catalog-result-info b{font-size:12px;overflow-wrap:anywhere}\n   #inventoryCatalogSearch .inventory-catalog-result-info small{font-size:9px;color:var(--muted)}\n   #inventoryCatalogSearch .inventory-catalog-result-info span{font-size:10px;color:var(--text);overflow-wrap:anywhere}\n   #inventoryCatalogSearch .inventory-catalog-result .btn{flex-shrink:0;padding:6px 9px;font-size:10px}\n   @media(max-width:600px){#inventoryCatalogSearch .inventory-catalog-search-head{align-items:flex-start;flex-direction:column;gap:3px}#inventoryCatalogSearch .inventory-catalog-search-controls{grid-template-columns:1fr}#inventoryCatalogSearch .inventory-catalog-result{align-items:flex-start}#inventoryCatalogSearch .inventory-catalog-result .btn{align-self:center}}\n";document.head.appendChild(catalogStyle);
 }
 window.renderPersonal=renderInventoryCards;
 installStyles();
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',renderInventoryCards,{once:true});
 else renderInventoryCards();
})();