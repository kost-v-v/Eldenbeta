(()=>{
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 document.querySelectorAll('.db-index').forEach(root=>{
   const id=root.id.replace(/Index$/,'');
   const dataNode=document.getElementById(id+'Data');
   const results=document.getElementById(id+'Results');
   const search=root.querySelector('[data-index-search]');
   const sort=root.querySelector('[data-index-sort]');
   if(!dataNode||!results||!search||!sort)return;
   let data=[];try{data=JSON.parse(dataNode.textContent)}catch(e){results.innerHTML='<div class="db-empty">Не удалось загрузить записи.</div>';return} const normTitle=v=>String(v||'').trim().replace(/\s+/g,' ').toLocaleLowerCase('ru').replace(/ё/g,'е'); const seenTitles=new Set(); data=data.filter(x=>{const k=normTitle(x.title||x.ash);if(!k||seenTitles.has(k))return false;seenTitles.add(k);return true;});
   const render=()=>{
     const q=search.value.trim().toLocaleLowerCase('ru');
     const list=data.filter(x=>normTitle(x.title||x.ash).includes(normTitle(q))); 
     list.sort((a,b)=>sort.value==='page'?a.page-b.page:a.title.localeCompare(b.title,'ru'));
     if(!list.length){results.innerHTML='<div class="db-empty">По вашему запросу ничего не найдено.</div>';return}
     results.innerHTML=list.map((x)=>{const ix=data.indexOf(x);let body='';if(id==='ash'){body=`<div class="ash-fields"><div><span class="ash-label">Пепел</span><b>${esc(x.ash)}</b></div><div><span class="ash-label">Сродство</span><b>${esc(x.affinity)}</b></div><div><span class="ash-label">Совместимое оружие</span><b>${esc(x.compatible)}</b></div><div><span class="ash-label">Навык</span><b>${esc(x.skillName)}</b>${x.skillCost?`<span class="db-tag">${esc(x.skillCost)} ОЗ</span>`:''}</div><div class="ash-description"><span class="ash-label">Описание эффекта из книги</span>${x.skillDescription?`<p>${esc(x.skillDescription)}</p>`:`<p class="muted">Для этой записи в таблице совместимости указаны название, оружие и сродство; отдельное описание эффекта под этим названием в перечне навыков не найдено.</p>`}<span class="db-tag">${esc(x.skillSource)}${x.skillPage?` · стр. ${x.skillPage}`:''}</span></div></div>`;}else if(id==='subclass'){body=`<div class="subclass-class">${esc(x.className)} · Подкласс</div><div class="subclass-text">${esc(x.body).split(/\n\n+/).map(p=>`<p>${p.replace(/\n/g,'<br>')}</p>`).join('')}</div>`;}else if(id==='race'){
 const raceEnglish={'Живой кувшин':'Living Jar','Знамение':'Omen','Альбинор':'Albinauric','Нумен':'Numen','Полулюд':'Demi-Human','Предок':'Ancestor'};
 const raceRaw=String(x.body||'').replace(/^<p>|<\/p>$/g,'').replace(/<b>(.*?)<\/b>/g,'**$1**');
 const raceParas=raceRaw.split(/\n\s*\n+/).map(v=>v.trim()).filter(Boolean);
 const raceHtml=raceParas.map((v,i)=>{
   const safe=esc(v).replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>').replace(/\n/g,'<br>');
   return i===0 && /^(Общие черты|Ваш персонаж)/i.test(v) ? `<p class="race-intro">${safe}</p>` : `<p>${safe}</p>`;
 }).join('');
 body=`<div class="race-detail"><div class="race-detail-heading"><div class="race-detail-title">${esc(x.title)} <span>[${raceEnglish[x.title]||''}]</span></div><span class="race-page">Книга игрока · стр. ${esc(x.page)}</span></div><div class="race-detail-text">${raceHtml}</div><img class="race-illustration" src="${x.image}" alt="Иллюстрация: ${esc(x.title)}"></div>`;
}else{body=`<div class="db-entry-body">${esc(x.body||'').split(/\n\n+/).map(p=>`<p>${p.replace(/\n/g,'<br>')}</p>`).join('')}</div>`;}const add=['weaponry','artifact','ash','spirit'].includes(id)?`<div class="catalog-actions"><button class="btn add-to-sheet" onclick="addCatalogItem('${id}',${ix})">＋ Добавить персонажу</button><button class="btn secondary" onclick="sendCatalogToTreasury('${id}',${ix})">＋ В общую сокровищницу</button>${id==='ash'?`<button class="btn secondary" onclick="useWeaponSkill(${ix})">Использовать навык · ОЗ</button>`:''}<span class="small">Персонаж: ${esc(char().name||'Персонаж '+(current+1))}</span></div>`:'';return `<details class="db-entry ${id==='subclass'?'db-subclass-entry':id==='race'?'db-race-entry':''}"><summary><div><div class="db-entry-title">${esc(x.title)}</div><div class="db-entry-meta"><span class="db-tag">${esc(x.category||'')}</span><span class="db-tag">${esc(x.source||'')} · стр. ${esc(x.page||'')}</span></div></div></summary>${body}${add}</details>`}).join('');
   };
   search.addEventListener('input',render);sort.addEventListener('change',render);render();
 });
})();
