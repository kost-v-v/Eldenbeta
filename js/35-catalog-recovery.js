/* v1: isolated recovery for the four dynamic Elden Ring reference catalogs. */
(()=>{'use strict';
 const kinds=['ash','spirit','subclass','race'];
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const norm=s=>String(s??'').replace(/\s+/g,' ').trim().toLocaleLowerCase('ru').replace(/ё/g,'е');
 const paras=s=>String(s??'').replace(/\r/g,'').split(/\n\s*\n+/).map(p=>p.replace(/[ \t]*\n[ \t]*/g,' ').trim()).filter(Boolean);
 const data=kind=>Array.isArray(window.ELDEN_CATALOG_DATA?.[kind])?window.ELDEN_CATALOG_DATA[kind]:[];
 function render(kind){
  const root=document.getElementById(kind+'Index'),out=document.getElementById(kind+'Results');
  if(!root||!out||out.querySelector('.db-entry'))return;
  const rows=data(kind); if(!rows.length){out.innerHTML='<div class="db-empty">Не удалось загрузить данные справочника.</div>';return;}
  let search=root.querySelector('[data-index-search]'),sort=root.querySelector('[data-index-sort]');
  if(!search){search=document.createElement('input');search.type='search';search.placeholder='Поиск по названию и описанию';search.dataset.indexSearch=kind;root.prepend(search);}
  if(!sort){sort=document.createElement('select');sort.dataset.indexSort=kind;sort.innerHTML='<option value="title">По названию</option><option value="page">По странице</option>';search.insertAdjacentElement('afterend',sort);}
  const seen=new Set(),unique=rows.filter(x=>{const t=norm(x.title||x.ash);if(!t||seen.has(t))return false;seen.add(t);return true;});
  const body=x=>{
   if(kind==='ash')return '<div class="ash-fields"><div><span class="ash-label">Пепел</span><b>'+esc(x.ash||x.title)+'</b></div><div><span class="ash-label">Сродство</span><b>'+esc(x.affinity||'—')+'</b></div><div><span class="ash-label">Совместимое оружие</span><b>'+esc(x.compatible||'—')+'</b></div><div><span class="ash-label">Навык</span><b>'+esc(x.skillName||'—')+'</b><span class="db-tag">'+esc(x.skillCost||'—')+' ОЗ</span></div><div class="ash-description"><span class="ash-label">Описание эффекта</span><div class="db-entry-body">'+paras(x.skillDescription||'Описание отсутствует').map(p=>'<p>'+esc(p)+'</p>').join('')+'</div></div></div>';
   if(kind==='spirit')return '<div class="db-entry-body">'+paras(String(x.body||'').split('Полный текст страницы источника:')[0]).map(p=>'<p>'+esc(p)+'</p>').join('')+'</div>';
   if(kind==='subclass')return '<div class="subclass-class">'+esc(x.className||'Класс не указан')+' · Подкласс</div><div class="subclass-text">'+paras(x.body||'').map(p=>'<p>'+esc(p)+'</p>').join('')+'</div>';
   const raw=String(x.body||'').replace(/^<p>|<\/p>$/g,'').replace(/<b>(.*?)<\/b>/g,'**$1**');
   return '<div class="race-detail"><div class="race-detail-heading"><div class="race-detail-title">'+esc(x.title)+'</div><span class="race-page">Книга игрока · стр. '+esc(x.page||'—')+'</span></div><div class="race-detail-text">'+paras(raw).map(p=>'<p>'+esc(p).replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>')+'</p>').join('')+'</div>'+(x.image?'<img class="race-illustration" src="'+esc(x.image)+'" alt="Иллюстрация: '+esc(x.title)+'">':'')+'</div>';
  };
  const actions=(x,i)=>kind==='ash'?'<div class="catalog-actions"><button class="btn add-to-sheet" data-recovery-action="add" data-kind="ash" data-index="'+i+'">＋ Добавить пепел и навык персонажу</button><button class="btn secondary" data-recovery-action="ash-skill" data-index="'+i+'">＋ Только навык в оружейные навыки</button></div>':kind==='spirit'?'<div class="catalog-actions"><button class="btn add-to-sheet" data-recovery-action="add" data-kind="spirit" data-index="'+i+'">＋ Добавить прах персонажу</button></div>':'';
  const draw=()=>{
   const q=norm(search.value);let list=unique.filter(x=>!q||norm(Object.values(x).filter(v=>typeof v==='string'||typeof v==='number').join(' ')).includes(q));
   list.sort((a,b)=>sort.value==='page'?(Number(a.page)||0)-(Number(b.page)||0):String(a.title||a.ash).localeCompare(String(b.title||b.ash),'ru'));
   out.innerHTML=list.map(x=>{const i=unique.indexOf(x),name=x.title||x.ash||'Без названия';let meta=kind==='ash'?'<span class="db-tag">'+esc(x.affinity||'Сродство не указано')+'</span>':kind==='spirit'?'<span class="db-tag">'+esc((String(x.body||'').match(/Прах духов\s*\([^)]+\)/)||[])[0]||'Прах духов')+'</span>':'<span class="db-tag">'+esc(x.source||'Книга игрока')+(x.page?' · стр. '+esc(x.page):'')+'</span>';
    return '<details class="db-entry '+(kind==='subclass'?'db-subclass-entry':kind==='race'?'db-race-entry':'')+'"><summary><div><div class="db-entry-title">'+esc(name)+'</div><div class="db-entry-meta">'+meta+'</div></div></summary>'+body(x)+actions(x,i)+'</details>';
   }).join('')||'<div class="db-empty">По вашему запросу ничего не найдено.</div>';
   out.querySelectorAll('[data-recovery-action]').forEach(b=>b.addEventListener('click',()=>{const i=Number(b.dataset.index),action=b.dataset.recoveryAction;if(action==='add'&&typeof window.addCatalogItem==='function')window.addCatalogItem(b.dataset.kind,i);if(action==='ash-skill'&&typeof window.addCatalogCombatSkill==='function')window.addCatalogCombatSkill('ash',i);}));
  };
  if(!search.dataset.recoveryBound){search.dataset.recoveryBound='1';search.addEventListener('input',draw);}
  if(!sort.dataset.recoveryBound){sort.dataset.recoveryBound='1';sort.addEventListener('change',draw);}
  draw();
 }
 function boot(){kinds.forEach(k=>{try{render(k)}catch(e){console.error('Catalog recovery failed:',k,e)}})}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();