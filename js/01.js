(function(){
  const input=document.getElementById('featSearch');
  const cards=[...document.querySelectorAll('#featCatalog [data-feat-search]')];
  if(input&&!input.dataset.featSearchBound){
    input.dataset.featSearchBound='1';
    input.addEventListener('input',()=>{
      const q=input.value.trim().toLocaleLowerCase('ru');
      cards.forEach(card=>card.hidden=!card.dataset.featSearch.includes(q));
    });
  }
})();
