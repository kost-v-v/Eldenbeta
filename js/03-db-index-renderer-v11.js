// v13: robustly initialize every catalog; one malformed catalog must not hide the others.
(()=>{
 'use strict';
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const norm=s=>String(s??'').replace(/\s+/g,' ').trim().toLocaleLowerCase('ru').replace(/ё/g,'е');
 const dataMap=window.ELDEN_CATALOG_DATA||{};
 const title=x=>String(x?.title||x?.ash||'');
 const arrays={race:dataMap.race||[],subclass:dataMap.subclass||[],ash:dataMap.ash||[],spirit:dataMap.spirit||[]};
 const spiritTitles=arrays.spirit.map(title).filter(Boolean);
 document.querySelectorAll('.db-index').forEach(root=>{
  try{
   const kind=root.id.replace(/Index$/,'');
   const results=document.getElementById(kind+'Results'),search=root.querySelector('[data-index-search]'),sort=root.querySelector('[data-index-sort]');
   if(!results||!search||!sort)return;
   let data=Array.isArray(arrays[kind])?arrays[kind]:[];
   if(!data.length){const node=document.getElementById(kind+'Data');try{if(node)data=JSON.parse(node.textContent||'[]')}catch(e){console.error('Catalog JSON error:',kind,e)}}
   const seen=new Set();data=data.filter(x=>{const k=norm(title(x));if(!k||seen.has(k))return false;seen.add(k);return true});
   if(!data.length){results.innerHTML='<div class="db-empty">Не удалось загрузить данные справочника. Перезагрузи страницу.</div>';return}
   const full=x=>Object.values(x||{}).filter(v=>typeof v==='string'||typeof v==='number').join(' ');
   const spiritBody=x=>{let b=String(x.body||'').split('Полный текст страницы источника:')[0].trim();const cuts=spiritTitles.filter(t=>t!==title(x)).map(t=>b.indexOf('\n'+t)).filter(i=>i>0);if(cuts.length)b=b.slice(0,Math.min(...cuts)).trim();return b};
   const render=()=>{
    const q=norm(search.value),list=data.filter(x=>!q||norm(full(x)).includes(q));
    list.sort((a,b)=>sort.value==='page'?(Number(a.page)||0)-(Number(b.page)||0):title(a).localeCompare(title(b),'ru'));
    if(!list.length){results.innerHTML='<div class="db-empty">По вашему запросу ничего не найдено.</div>';return}
    results.innerHTML=list.map(x=>{
     const ix=data.indexOf(x);let body='';
     if(kind==='ash')body='<div class="ash-fields"><div><span class="ash-label">Пепел</span><b>'+esc(x.ash||x.title)+'</b></div><div><span class="ash-label">Сродство</span><b>'+esc(x.affinity)+'</b></div><div><span class="ash-label">Совместимое оружие</span><b>'+esc(x.compatible)+'</b></div><div><span class="ash-label">Навык</span><b>'+esc(x.skillName)+'</b><span class="db-tag">'+esc(x.skillCost||'—')+' ОЗ</span></div><div class="ash-description"><span class="ash-label">Описание эффекта</span><p>'+esc(x.skillDescription||'Описание эффекта не указано.').replace(/\n/g,'<br>')+'</p><span class="db-tag">'+esc(x.skillSource||x.source||'Источник не указан')+(x.skillPage?' · стр. '+esc(x.skillPage):'')+'</span></div></div>';
     else if(kind==='subclass'){const t=String(x.body||'').replace(/^Подклассы\s*\n/i,'');body='<div class="subclass-class">'+esc(x.className||'Класс не указан')+' · Подкласс</div><div class="subclass-text">'+esc(t).split(/\n\s*\n+/).map(p=>'<p>'+p.replace(/\n/g,'<br>')+'</p>').join('')+'</div>'}
     else if(kind==='race'){const en={'Живой кувшин':'Living Jar','Знамение':'Omen','Альбинор':'Albinauric','Полулюд':'Demi-Human','Нумен':'Numen','Предок':'Ancestor'};const raw=String(x.body||'').replace(/^<p>|<\/p>$/g,'').replace(/<b>(.*?)<\/b>/g,'**$1**');const paras=raw.split(/\n\s*\n+/).map(v=>v.trim()).filter(Boolean);const content=paras.map((v,i)=>{const z=esc(v).replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>').replace(/\n/g,'<br>');return i===0&&/^(Общие черты|Ваш персонаж)/i.test(v)?'<p class="race-intro">'+z+'</p>':'<p>'+z+'</p>'}).join('');body='<div class="race-detail"><div class="race-detail-heading"><div class="race-detail-title">'+esc(x.title)+' <span>['+(en[x.title]||'')+']</span></div><span class="race-page">Книга игрока · стр. '+esc(x.page)+'</span></div><div class="race-detail-text">'+content+'</div>'+(x.image?'<img class="race-illustration" src="'+esc(x.image)+'" alt="Иллюстрация: '+esc(x.title)+'">':'')+'</div>'}
     else if(kind==='spirit'){const b=spiritBody(x);const cost=(b.match(/Прах духов\s*\([^)]+\)/)||[])[0]||'Прах духов';body='<div class="spirit-detail"><span class="db-tag">'+esc(cost)+'</span><div class="db-entry-body">'+esc(b.replace(/^Прах духов\s*\([^)]+\)\s*/,'')).split(/\n\s*\n+/).map(p=>'<p>'+p.replace(/\n/g,'<br>')+'</p>').join('')+'</div></div>'}
     const add=['ash','spirit'].includes(kind)?'<div class="catalog-actions"><button class="btn add-to-sheet" onclick="addCatalogItem(\''+kind+'\','+ix+')">＋ Добавить персонажу</button><button class="btn secondary" onclick="sendCatalogToTreasury(\''+kind+'\','+ix+')">＋ В общую сокровищницу</button>'+(kind==='ash'?'<button class="btn secondary" onclick="useWeaponSkill('+ix+')">Использовать навык · ОЗ</button>':'')+'</div>':'';
     return '<details class="db-entry '+(kind==='subclass'?'db-subclass-entry':kind==='race'?'db-race-entry':'')+'"><summary><div><div class="db-entry-title">'+esc(title(x))+'</div><div class="db-entry-meta"><span class="db-tag">'+esc(x.category||'')+'</span><span class="db-tag">'+esc(x.source||'')+(x.page?' · стр. '+esc(x.page):'')+'</span></div></div></summary>'+body+add+'</details>';
    }).join('');
   };
   search.addEventListener('input',render);sort.addEventListener('change',render);render();
  }catch(error){console.error('Catalog render failed for '+root.id,error);const out=root.querySelector('[id$="Results"]');if(out)out.innerHTML='<div class="db-empty">Ошибка отображения справочника. Обнови страницу.</div>'}
 });
})();