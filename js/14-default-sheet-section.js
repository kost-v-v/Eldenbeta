// v43: always open a character sheet on the ability and skills overview.
(function(){
  function showStats(){
    if(typeof window.selectSheetSection==='function'){
      window.selectSheetSection('stats','ХАРАКТЕРИСТИКИ И НАВЫКИ');
      return;
    }
    const root=document.querySelector('#sheet .sheet-abilities-fixed');
    const attacks=document.getElementById('tab-attacks');
    if(root)root.classList.remove('hidden','collapsed');
    document.querySelectorAll('#sheet .sheet-right-column .tabpage').forEach(x=>x.classList.add('hidden'));
    const title=document.getElementById('sheetSectionCurrent');
    if(title)title.textContent='ХАРАКТЕРИСТИКИ И НАВЫКИ';
    document.querySelectorAll('#sheet [data-sheet-section]').forEach(b=>b.classList.toggle('active',b.dataset.sheetSection==='stats'));
  }
  const previousShow=window.show;
  if(typeof previousShow==='function'){
    window.show=function(id){
      previousShow(id);
      if(id==='sheet')showStats();
    };
  }
  const previousSelectChar=window.selectChar;
  if(typeof previousSelectChar==='function'){
    window.selectChar=function(value){
      previousSelectChar(value);
      showStats();
    };
  }
  document.addEventListener('DOMContentLoaded',function(){
    if(document.getElementById('sheet')?.classList.contains('active'))showStats();
  });
})();