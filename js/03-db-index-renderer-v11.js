/* v17: avoid duplicate catalog rendering catalogue actions and initialize every catalogue after all payloads are available; tolerate one broken section. */
(()=>{
 'use strict';
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const norm=s=>String(s??'').replace(/\s+/g,' ').trim().toLocaleLowerCase('ru').replace(/ё/g,'е');
 const plainParagraphs=s=>String(s??'').replace(/\r/g,'').split(/\n\s*\n+/).map(p=>p.replace(/[ \t]*\n[ \t]*/g,' ').replace(/\s+/g,' ').trim()).filter(Boolean);
 const keys=['weaponry','artifact','ash','spirit','subclass','race'];
 const title=x=>String(x?.title||x?.ash||'');
 let datasets={};
 function loadData(kind){
  const direct=window.ELDEN_CATALOG_DATA?.[kind];if(Array.isArray(direct)&&direct.length)return direct;
  const node=document.getElementById(kind+'Data');
  if(node){try{const parsed=JSON.parse(node.textContent||'[]');if(Array.isArray(parsed))return parsed}catch(e){console.error('Catalogue payload parse error:',kind,e)}}
  return [];
 }
 function renderRoot(root){
  const kind=root.id.replace(/Index$/,'');
  const results=document.getElementById(kind+'Results');
  let search=root.querySelector('[data-index-search]'),sort=root.querySelector('[data-index-sort]');
  if(!results)return;
  if(!search){search=document.createElement('input');search.type='search';search.placeholder='Поиск по названию и описанию';search.dataset.indexSearch=kind;root.prepend(search)}
  if(!sort){sort=document.createElement('select');sort.dataset.indexSort=kind;sort.innerHTML='<option value="title">По названию</option><option value="page">По источнику</option>';search.insertAdjacentElement('afterend',sort)}
  const data=datasets[kind]||[];
  if(!data.length){results.innerHTML='<div class="db-empty">Данные справочника не загрузились. Проверь подключение файлов каталога.</div>';return}
  const seen=new Set(),unique=data.filter(x=>{const k=norm(title(x));if(!k||seen.has(k))return false;seen.add(k);return true});
  const allText=x=>Object.values(x||{}).filter(v=>typeof v==='string'||typeof v==='number').join(' ');
  const spiritTitles=(datasets.spirit||[]).map(title).filter(Boolean);
  const spiritBody=x=>{let b=String(x.body||'').split('Полный текст страницы источника:')[0].trim();const cuts=spiritTitles.filter(t=>t!==title(x)).map(t=>b.indexOf('\n'+t)).filter(i=>i>0);if(cuts.length)b=b.slice(0,Math.min(...cuts)).trim();return b};
  const render=()=>{
   const q=norm(search.value),list=unique.filter(x=>!q||norm(allText(x)).includes(q));
   list.sort((a,b)=>sort.value==='page'?(Number(a.page)||0)-(Number(b.page)||0):title(a).localeCompare(title(b),'ru'));
   if(!list.length){results.innerHTML='<div class="db-empty">По вашему запросу ничего не найдено.</div>';return}
   results.innerHTML=list.map(x=>{
    const ix=unique.indexOf(x);let body='',headerDetail='';
    if(kind==='ash'){
     body='<div class="ash-fields"><div><span class="ash-label">Пепел</span><b>'+esc(x.ash||x.title)+'</b></div><div><span class="ash-label">Сродство</span><b>'+esc(x.affinity||'—')+'</b></div><div><span class="ash-label">Совместимое оружие</span><b>'+esc(x.compatible||'—')+'</b></div><div><span class="ash-label">Навык</span><b>'+esc(x.skillName||'—')+'</b><span class="db-tag">'+esc(x.skillCost||'—')+' ОЗ</span></div><div class="ash-description"><span class="ash-label">Описание эффекта</span><div class="db-entry-body">'+plainParagraphs(x.skillDescription||'Описание эффекта не указано.').map(p=>'<p>'+esc(p)+'</p>').join('')+'</div><span class="db-tag">'+esc(x.skillSource||x.source||'Источник не указан')+(x.skillPage?' · стр. '+esc(x.skillPage):'')+'</span></div></div>';
    }else if(kind==='spirit'){
     const b=spiritBody(x).replace(/^Прах духов\s*\([^)]+\)\s*/,'');
     const cost=(String(x.body||'').match(/Прах духов\s*\([^)]+\)/)||[])[0]||'Прах духов';
     headerDetail=cost;body='<div class="spirit-detail"><div class="db-entry-body">'+plainParagraphs(b).map(p=>'<p>'+esc(p)+'</p>').join('')+'</div></div>';
    }else if(kind==='subclass'){
     const t=String(x.body||'').replace(/^Подклассы\s*\n/i,'');
     body='<div class="subclass-class">'+esc(x.className||'Класс не указан')+' · Подкласс</div><div class="subclass-text">'+plainParagraphs(t).map(p=>'<p>'+esc(p)+'</p>').join('')+'</div>';
    }else if(kind==='race'){
     const raw=String(x.body||'').replace(/^<p>|<\/p>$/g,'').replace(/<b>(.*?)<\/b>/g,'**$1**');
     body='<div class="race-detail"><div class="race-detail-heading"><div class="race-detail-title">'+esc(x.title)+'</div><span class="race-page">Книга игрока · стр. '+esc(x.page||'—')+'</span></div><div class="race-detail-text">'+plainParagraphs(raw).map(p=>'<p>'+esc(p).replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>')+'</p>').join('')+'</div>'+(x.image?'<img class="race-illustration" src="'+esc(x.image)+'" alt="Иллюстрация: '+esc(x.title)+'">':'')+'</div>';
    }else{
     let description=String(x.body||'Описание отсутствует.').trim();
     if(kind==='weaponry'||kind==='artifact'){const parts=description.replace(/\r/g,'').split('\n');while(parts.length&&!parts[0].trim())parts.shift();const first=(parts[0]||'').trim();const typePattern=/^(?:Оружие|Чудесный предмет|Доспех|Щит|Инструмент|Боеприпас|Предмет)\b/i;const rarityPattern=/(?:обычный|необычный|редкий|очень редкий|легендарный|артефактный)\s*$/i;const isMetadata=typePattern.test(first)&&rarityPattern.test(first);if(isMetadata){headerDetail=parts.shift().trim();if(/\bСродство\s*$/i.test(headerDetail)&&/^\s*\([^\r\n)]*\)\s*$/.test(parts[0]||'')){headerDetail+=' '+parts.shift().trim();}}description=parts.join('\n').trim();}
     body='<div class="db-entry-body">'+plainParagraphs(description).map(p=>'<p>'+esc(p)+'</p>').join('')+'</div>';
    }
    let add='';
    if(kind==='weaponry')add='<div class="catalog-actions"><button class="btn add-to-sheet" data-catalog-action="add" data-catalog-kind="weaponry" data-catalog-index="'+ix+'">＋ Добавить оружие персонажу</button><button class="btn secondary" data-catalog-action="weapon-skill" data-catalog-index="'+ix+'">＋ Добавить навык в оружейные навыки</button></div>';
    else if(kind==='artifact')add='<div class="catalog-actions"><button class="btn add-to-sheet" data-catalog-action="add" data-catalog-kind="artifact" data-catalog-index="'+ix+'">＋ Добавить артефакт персонажу</button></div>';
    else if(kind==='ash')add='<div class="catalog-actions"><button class="btn add-to-sheet" data-catalog-action="add" data-catalog-kind="ash" data-catalog-index="'+ix+'">＋ Добавить пепел и навык персонажу</button><button class="btn secondary" data-catalog-action="ash-skill" data-catalog-index="'+ix+'">＋ Только навык в оружейные навыки</button></div>';
    else if(kind==='spirit')add='<div class="catalog-actions"><button class="btn add-to-sheet" data-catalog-action="add" data-catalog-kind="spirit" data-catalog-index="'+ix+'">＋ Добавить прах персонажу</button></div>';
    if(kind==='weaponry'){const raw=String(x.body||'').replace(/\\r/g,'');const lines=raw.split('\\n').map(v=>v.trim()).filter(Boolean);const metaLine=lines.find(v=>/^Оружие\\s*\\(/i.test(v))||'';const type=(metaLine.match(/^(Оружие\\s*\\([^)]*\\))/i)||[])[1]||'Оружие';const rarity=(metaLine.match(/,\\s*([^,.]+?)(?:\\.\\s*Сродство|$)/i)||[])[1]?.trim()||'';let affinity=(metaLine.match(/Сродство\\s*(\\([^)]*\\))/i)||[])[1]||'';if(!affinity){const affinityLine=lines.findIndex(v=>/^Сродство\\b/i.test(v));if(affinityLine>=0){affinity=lines[affinityLine].replace(/^Сродство\\s*/i,'').trim();if(!affinity&&lines[affinityLine+1])affinity=lines[affinityLine+1].trim();}}affinity=affinity.replace(/^\\(|\\)$/g,'').trim();return '<details class="db-entry"><summary><div><div class="db-entry-title">'+esc(title(x))+'</div><div class="db-entry-meta"><span class="db-tag db-entry-kind">'+esc(rarity||'Редкость не указана')+'</span><span class="db-tag">'+esc(affinity||'Сродство не указано')+'</span><span class="db-tag">'+esc(type)+'</span></div></div></summary>'+body+add+'</details>';}return '<details class="db-entry '+(kind==='subclass'?'db-subclass-entry':kind==='race'?'db-race-entry':'')+'"><summary><div><div class="db-entry-title">'+esc(title(x))+'</div><div class="db-entry-meta">'+(headerDetail?'<span class="db-tag db-entry-kind">'+esc(headerDetail)+'</span>':'')+(x.category?'<span class="db-tag">'+esc(x.category)+'</span>':'')+(x.source?'<span class="db-tag">'+esc(x.source)+(x.page?' · стр. '+esc(x.page):'')+'</span>':'')+'</div></div></summary>'+body+add+'</details>';
   }).join('');
   results.querySelectorAll('[data-catalog-action]').forEach(button=>{
    if(button.dataset.bound)return;button.dataset.bound='1';
    button.addEventListener('click',()=>{
     const index=Number(button.dataset.catalogIndex),action=button.dataset.catalogAction,kind=button.dataset.catalogKind;
     if(action==='add'&&typeof window.addCatalogItem==='function')window.addCatalogItem(kind,index);
     if(action==='weapon-skill'&&typeof window.addCatalogCombatSkill==='function')window.addCatalogCombatSkill('weaponry',index);
     if(action==='ash-skill'&&typeof window.addCatalogCombatSkill==='function')window.addCatalogCombatSkill('ash',index);
    });
   });
  };
  if(!search.dataset.catalogBound){search.dataset.catalogBound='1';search.addEventListener('input',render)}
  if(!sort.dataset.catalogBound){sort.dataset.catalogBound='1';sort.addEventListener('change',render)}
  render();
 }
 function renderSpellbook(){
  const root=document.getElementById('spellCatalog');if(!root)return;
  try{
   if(typeof window.renderSpellCatalog==='function'){
    const search=document.getElementById('spellSearch');
    if(search&&!search.dataset.catalogBound){search.dataset.catalogBound='1';search.addEventListener('input',()=>window.renderSpellCatalog())}
    ['spellType','spellLevelFilter','spellSchool'].forEach(id=>{const el=document.getElementById(id);if(el&&!el.dataset.catalogBound){el.dataset.catalogBound='1';el.addEventListener('change',()=>window.renderSpellCatalog())}});
    if(typeof window.initSpellbook==='function'&&document.getElementById('spellSchool')?.options.length<=1)window.initSpellbook();
    else window.renderSpellCatalog();
    return;
   }
   const spells=typeof SPELL_CATALOG!=='undefined'?SPELL_CATALOG:[];
   if(!spells.length){root.innerHTML='<div class="db-empty">Каталог заклинаний не загрузился. Проверь файл каталога заклинаний.</div>';return}
   const search=document.getElementById('spellSearch'),type=document.getElementById('spellType'),level=document.getElementById('spellLevelFilter'),school=document.getElementById('spellSchool'),count=document.getElementById('spellCount');
   const render=()=>{const q=norm(search?.value),items=spells.filter(x=>(!type||type.value==='all'||x.type===type.value)&&(!level||level.value==='all'||x.level===Number(level.value))&&(!school||school.value==='all'||x.school===school.value)&&(!q||norm([x.name,x.full,x.description,x.school,x.type].join(' ')).includes(q)));if(count)count.textContent='Найдено: '+items.length+' из '+spells.length;root.innerHTML=items.map(x=>'<details class="db-entry spell-db-entry"><summary><div><div class="db-entry-title">'+esc(x.name)+'</div><div class="db-entry-meta"><span class="db-tag">'+esc(x.type)+'</span><span class="db-tag">'+esc(x.level===0?'Заговор':x.level+' уровень')+'</span><span class="db-tag">'+esc(x.school||'Без школы')+'</span></div></div></summary><div class="db-entry-body">'+plainParagraphs(x.description||x.full||'Описание отсутствует').map(p=>'<p>'+esc(p)+'</p>').join('')+'</div></details>').join('')};['spellSearch','spellType','spellLevelFilter','spellSchool'].forEach(id=>{const el=document.getElementById(id);if(el&&!el.dataset.catalogBound){el.dataset.catalogBound='1';el.addEventListener(id==='spellSearch'?'input':'change',render)}});render();
  }catch(e){console.error('Spell catalogue recovery failed',e);root.innerHTML='<div class="db-empty">Не удалось отобразить гримуар. Подробности в консоли браузера.</div>'}
 }
 function boot(){
  datasets=Object.fromEntries(keys.map(k=>[k,loadData(k)]));
  keys.forEach(k=>{
   const root=document.getElementById(k+'Index');
   if(!root)return;
   try{
    renderRoot(root);
   }catch(e){
    console.error('Catalogue render failed:',k,e);
    const out=document.getElementById(k+'Results');
    if(out)out.innerHTML='<div class="db-empty">Не удалось загрузить раздел. Обнови страницу; подробности доступны в консоли.</div>';
   }
  });
  renderSpellbook();
  const backgroundList=document.getElementById('backgroundPageList');
  if(backgroundList&&!backgroundList.dataset.filtersReady){
   backgroundList.dataset.filtersReady='1';
   document.querySelectorAll('[data-background-filter]').forEach(button=>{
    button.addEventListener('click',()=>{
     const group=button.dataset.backgroundFilter;
     document.querySelectorAll('[data-background-filter]').forEach(item=>item.classList.toggle('active',item===button));
     backgroundList.querySelectorAll('.background-page').forEach(page=>{
      const kind=page.dataset.backgroundKind||'background';
      page.hidden=!(group==='all'||kind===group);
     });
    });
   });
  }
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();
