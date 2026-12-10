document.addEventListener('click',function(e){
 const lf=e.target.closest('[data-lore-filter]');
 if(lf){const group=lf.dataset.loreFilter;document.querySelectorAll('[data-lore-filter]').forEach(b=>b.classList.toggle('active',b===lf));document.querySelectorAll('#bookPageList .book-page').forEach(d=>{d.style.display=(group==='all'||d.dataset.bookGroup===group)?'':'none';});}
 const bf=e.target.closest('[data-background-filter]');
 if(bf){const group=bf.dataset.backgroundFilter;document.querySelectorAll('[data-background-filter]').forEach(b=>b.classList.toggle('active',b===bf));document.querySelectorAll('#backgroundPageList .background-page').forEach(d=>{const kind=d.dataset.backgroundKind||'background';d.style.display=(group==='all'||kind===group)?'':'none';});}
});
