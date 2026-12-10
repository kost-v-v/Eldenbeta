(function(){
 const $=id=>document.getElementById(id), norm=s=>String(s||'').trim().replace(/\s+/g,' ').toLocaleLowerCase('ru').replace(/ё/g,'е');
 const root=$('ashIndex'),node=$('ashData'),results=$('ashResults');if(!root||!results)return;
 let data=Array.isArray(window.ELDEN_CATALOG_DATA?.ash)?window.ELDEN_CATALOG_DATA.ash:[];if(!data.length){try{data=JSON.parse(node?.textContent||'[]')}catch(e){return}}if(!data.length)return;
 if(root.querySelector('.v39-ash-filters'))return;
 const unique=(values)=>Array.from(new Set(values.filter(Boolean))).sort((a,b)=>a.localeCompare(b,'ru'));
 const affinities=unique(data.map(x=>x.affinity||'Не указано'));
 const compatible=unique(data.flatMap(x=>String(x.compatible||'').split(',').map(v=>v.trim()).filter(Boolean)));
 const row=document.createElement('div');row.className='catalog-filter-row v39-ash-filters';
 row.innerHTML=`<label>Сродство<select data-ash-filter="affinity"><option value="all">Все сродства</option>${affinities.map(v=>`<option value="${v.replace(/&/g,'&amp;').replace(/"/g,'&quot;')}">${v}</option>`).join('')}</select></label><label>Совместимость оружия<select data-ash-filter="compatible"><option value="all">Любое оружие</option>${compatible.map(v=>`<option value="${v.replace(/&/g,'&amp;').replace(/"/g,'&quot;')}">${v}</option>`).join('')}</select></label>`;
 const tools=root.querySelector('.db-tools');if(tools)tools.insertAdjacentElement('afterend',row);
 const byName=new Map(data.map(x=>[norm(x.title||x.ash),x]));
 function apply(){
  const affinity=row.querySelector('[data-ash-filter="affinity"]')?.value||'all';
  const weapon=row.querySelector('[data-ash-filter="compatible"]')?.value||'all';
  results.querySelectorAll('.db-entry').forEach(card=>{
   const title=card.querySelector('.db-entry-title')?.textContent||'';const item=byName.get(norm(title));
   if(!item){card.hidden=false;return;}
   const parts=String(item.compatible||'').split(',').map(norm);
   card.hidden=(affinity!=='all'&&norm(item.affinity||'Не указано')!==norm(affinity))||(weapon!=='all'&&!parts.includes(norm(weapon)));
  });
 }
 row.querySelectorAll('select').forEach(el=>el.addEventListener('change',apply));
 const observer=new MutationObserver(()=>apply());observer.observe(results,{childList:true,subtree:true});apply();
})();
