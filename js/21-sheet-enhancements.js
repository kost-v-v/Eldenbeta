// v1: character-sheet inspiration points, condition details, free d20 and source-card replacement.
(()=>{
 'use strict';
 const $=id=>document.getElementById(id);
 const descriptions={
  blinded:'Существо не видит. Автоматически проваливает проверки характеристик, зависящие от зрения. Атаки по нему совершаются с преимуществом, а его атаки — с помехой.',
  charmed:'Очарованное существо не может атаковать очаровавшего его или выбирать его целью вредоносных эффектов. Очаровавший совершает с преимуществом проверки взаимодействия с ним.',
  deafened:'Существо не слышит и автоматически проваливает проверки характеристик, требующие слуха.',
  frightened:'Существо испытывает страх перед источником страха. Проверки характеристик и атаки совершаются с помехой, пока источник страха находится в пределах видимости. Существо не может добровольно приблизиться к нему.',
  grappled:'Скорость существа становится равной 0, и оно не получает преимуществ от бонусов к скорости. Состояние заканчивается, если схвативший становится недееспособен или существо оказывается вне досягаемости схватившего.',
  incapacitated:'Существо не может совершать действия и реакции.',
  invisible:'Существо невозможно увидеть без особого чувства или магии. Оно считается сильно заслонённым для целей скрытности. Атаки по нему совершаются с помехой, а его атаки — с преимуществом.',
  paralyzed:'Существо недееспособно и не может двигаться или говорить. Автоматически проваливает спасброски Силы и Ловкости. Атаки по нему совершаются с преимуществом; любая атака в пределах 5 футов, попавшая по нему, является критическим попаданием.',
  petrified:'Существо вместе со всем немагическим снаряжением превращено в твёрдое неживое вещество. Оно недееспособно, не осознаёт происходящего и не стареет. Имеет сопротивление всему урону, иммунитет к яду и болезням, а также преимущество на спасброски Силы и Ловкости.',
  poisoned:'Существо совершает с помехой броски атаки и проверки характеристик.',
  prone:'Существо может только ползти, если не встанет. Атаки по нему в пределах 5 футов совершаются с преимуществом, а более дальние — с помехой. Собственные атаки существа совершаются с помехой.',
  restrained:'Скорость существа становится равной 0. Атаки по нему совершаются с преимуществом, его атаки — с помехой. Спасброски Ловкости оно совершает с помехой.',
  stunned:'Существо недееспособно, не может двигаться и говорит, запинаясь. Автоматически проваливает спасброски Силы и Ловкости. Атаки по нему совершаются с преимуществом.',
  unconscious:'Существо недееспособно, не может двигаться и говорить, не осознаёт окружения и роняет всё, что держит. Падает ничком, автоматически проваливает спасброски Силы и Ловкости. Атаки по нему совершаются с преимуществом; атака в пределах 5 футов, попавшая по нему, является критическим попаданием.',
  bleeding:'Кровотечение X: существо должно преуспеть в спасброске Телосложения против Сл эффекта, вызвавшего Кровотечение. При провале оно получает рубящий урон, равный броску X собственных Костей Хитов. Если уже кровоточащее существо получает Кровотечение повторно, Сл спасброска Кровотечения увеличивается на 1.',
  frostbite:'Скорость обмороженного существа уменьшается вдвое. Оно получает штраф −2 к КД и спасброскам Ловкости и не может совершать реакции.',
  rot:'Гниющее существо считается отравленным. В начале каждого своего хода оно получает урон, равный броску его наибольшей Кости Хитов.'
 };
 function cNow(){return typeof window.char==='function'?window.char():null}
 function ensureInspiration(){
  const c=cNow(),target=$('tab-attacks');if(!c||!target)return;
  c.inspirationPoints=Math.max(0,Math.min(3,Math.floor(Number(c.inspirationPoints)||0)));
  const boxes=Array.from(document.querySelectorAll('.inspiration-points'));
  let box=boxes.shift()||document.createElement('div');
  boxes.forEach(el=>el.remove());
  box.className='inspiration-points';
  if(!box.querySelector('#inspirationPointsValue'))box.innerHTML='<div><b>Очки вдохновения</b><small>Максимум 3</small></div><button type="button" class="btn secondary" data-inspiration-step="-1">−</button><strong id="inspirationPointsValue">0 / 3</strong><button type="button" class="btn secondary" data-inspiration-step="1">＋</button>';
  const firstPanel=target.querySelector(':scope > .panel');
  if(firstPanel&&box.parentElement!==target)target.insertBefore(box,firstPanel);
  else if(!box.parentElement)target.insertBefore(box,target.firstChild);
  else if(box.parentElement!==target)target.insertBefore(box,target.firstChild);
  $('inspirationPointsValue').textContent=c.inspirationPoints+' / 3';
 }
 window.changeInspirationPoints=function(delta){const c=cNow();if(!c)return;c.inspirationPoints=Math.max(0,Math.min(3,Math.floor(Number(c.inspirationPoints)||0)+Number(delta||0)));window.save?.();ensureInspiration()};
 function ensureConditionInfo(){
  const grid=$('conditionGrid');if(!grid)return;
  const seen=new Set();
  grid.querySelectorAll('label').forEach(label=>{
   const input=label.querySelector('input[type="checkbox"]');
   const key=input?.getAttribute('onchange')?.match(/toggleCondition\('([^']+)'/)?.[1]||label.dataset.conditionKey;
   if(key&&seen.has(key)){label.remove();return;}
   if(key)seen.add(key);
   if(!input||!key)return;
   label.dataset.conditionKey=key;
   const existing=label.querySelector('.condition-info');
   const textNodes=Array.from(label.childNodes).filter(n=>n.nodeType===3&&n.textContent.trim());
   if(!label.querySelector('.condition-name')){
    const name=textNodes.map(n=>n.textContent).join(' ').trim();
    textNodes.forEach(n=>n.remove());
    const span=document.createElement('span');span.className='condition-name';span.textContent=name;span.dataset.conditionInfo=key;span.title='Нажми, чтобы прочитать описание';
    if(existing)label.insertBefore(span,existing);else label.appendChild(span);
   }
   if(existing){existing.dataset.conditionInfo=key;existing.title='Описание состояния';return;}
   const btn=document.createElement('button');btn.type='button';btn.className='condition-info';btn.textContent='ⓘ';btn.title='Описание состояния';btn.dataset.conditionInfo=key;label.appendChild(btn);
  });
 }
 function openConditionInfo(key){
  const label=Array.from($('conditionGrid')?.querySelectorAll('label')||[]).find(el=>(el.querySelector('input')?.getAttribute('onchange')||'').includes("toggleCondition('"+key+"'"));
  const title=label?.querySelector('.condition-name')?.textContent||label?.textContent?.replace('ⓘ','').trim()||key;
  let modal=$('conditionInfoModal');
  if(!modal){modal=document.createElement('div');modal.id='conditionInfoModal';modal.className='condition-info-backdrop';modal.innerHTML='<div class="condition-info-card" role="dialog" aria-modal="true"><button type="button" class="condition-info-close" aria-label="Закрыть">×</button><div class="eyebrow">СОСТОЯНИЕ ПЕРСОНАЖА</div><h3 id="conditionInfoTitle"></h3><p id="conditionInfoText"></p></div>';document.body.appendChild(modal);modal.addEventListener('click',e=>{if(e.target===modal||e.target.closest('.condition-info-close'))modal.classList.remove('open')});}
  $('conditionInfoTitle').textContent=title;$('conditionInfoText').textContent=descriptions[key]||'Описание для этого состояния пока не добавлено.';modal.classList.add('open');
 }
 function moveCombatPanel(){
  const value=$('battlePointsValue'),target=$('tab-attacks'),condition=$('conditionPanel');if(!value||!target)return;
  const panel=value.closest('.panel');if(!panel||target.contains(panel))return;
  if(condition&&condition.parentElement===target)target.insertBefore(panel,condition);else target.appendChild(panel);
 }
 function installFreeDice(){
  if($('freeDiceButton'))return;
  const btn=document.createElement('button');btn.id='freeDiceButton';btn.type='button';btn.className='free-dice-button';btn.title='Бросить чистый к20 без модификаторов';btn.setAttribute('aria-label','Бросить к20 без модификаторов');btn.innerHTML='<span aria-hidden="true">⚄</span>';
  btn.addEventListener('click',()=>{const roll=Math.floor(Math.random()*20)+1,note=roll===20?' · Натуральная 20':roll===1?' · Натуральная 1':'';if(typeof window.sheetRoll==='function')window.sheetRoll('Свободный бросок: к20 ('+roll+')'+note);if(typeof window.showDiceModal==='function')window.showDiceModal('Свободный бросок · к20',roll,'<div class="dice-equation">к20 ('+roll+')'+note+'</div><p>Без модификаторов</p>','РЕЗУЛЬТАТ');else alert('к20: '+roll+note)});
  document.body.appendChild(btn);
 }
 function hideDuplicateFields(){
  ['c-race','c-background','c-level','inspirationToggle'].forEach(id=>{const el=$(id);if(!el)return;const label=el.closest('label');if(label)label.hidden=true;else el.hidden=true;});
  const box=document.querySelector('.character-source-pickers');if(box)box.querySelectorAll('button').forEach(b=>b.hidden=true);
 }
 function installSourceReplacement(){
  if(typeof window.addSourceCard==='function'&&!window.addSourceCard.__replacePerKind){
   const old=window.addSourceCard;
   const replacement=function(kind,title){const c=cNow();if(!c)return;c.sourceCards=Array.isArray(c.sourceCards)?c.sourceCards:[];c.sourceCards=c.sourceCards.filter(x=>x.kind!==kind);c[kind]=title;const field=$('c-'+kind);if(field)field.value=title;old(kind,title);};
   replacement.__replacePerKind=true;window.addSourceCard=replacement;
  }
  if(!document.__eldenSourcePickerBound){
   document.__eldenSourcePickerBound=true;
   document.addEventListener('change',e=>{const sel=e.target.closest('[data-source-select]');if(!sel||!sel.value)return;e.stopImmediatePropagation();window.addSourceCard?.(sel.dataset.sourceSelect,sel.value);hideDuplicateFields();},true);
  }
 }
 function installHealthMax(){
  const modal=$('sheetHealthModal');if(!modal)return;
  const card=modal.querySelector('.sheet-action-card');
  if(card&&!$('healthMaxAmount')){const label=document.createElement('label');label.textContent='Максимум хитов';const input=document.createElement('input');input.id='healthMaxAmount';input.type='number';input.min='1';input.step='1';label.appendChild(input);const temp=$('healthTempAmount')?.closest('label');if(temp)temp.insertAdjacentElement('beforebegin',label);else card.appendChild(label);}
  const oldOpen=window.openHealthModal;
  if(typeof oldOpen==='function'&&!oldOpen.__maxHp){const wrapped=function(){oldOpen();const c=cNow();if($('healthMaxAmount'))$('healthMaxAmount').value=Math.max(1,Number(c?.maxhp)||1);};wrapped.__maxHp=true;window.openHealthModal=wrapped;}
  window.applyHealthChange=function(mode){
   const c=cNow();if(!c)return;
   const nextMax=Math.max(1,Math.floor(Number($('healthMaxAmount')?.value)||Number(c.maxhp)||1));c.maxhp=nextMax;
   const n=Math.max(0,Math.floor(Number($('healthAmount')?.value)||0));
   if(mode==='heal')c.hp=Math.min(nextMax,Math.max(0,Number(c.hp)||0)+n);
   if(mode==='damage'){let dmg=n,temp=Math.max(0,Number(c.thp)||0),used=Math.min(temp,dmg);c.thp=temp-used;dmg-=used;c.hp=Math.max(0,(Number(c.hp)||0)-dmg);}
   if(mode==='temp')c.thp=Math.max(0,Math.floor(Number($('healthTempAmount')?.value)||0));
   if(mode==='clearTemp')c.thp=0;
   c.hp=Math.min(nextMax,Math.max(0,Number(c.hp)||0));window.save?.();window.renderSheetHero?.();window.renderSheet?.();
   if($('healthModalBalance'))$('healthModalBalance').textContent=c.hp+' / '+nextMax+' ОЗ';
   if($('healthMaxAmount'))$('healthMaxAmount').value=nextMax;
  };
 }
 function refresh(){
  moveCombatPanel();ensureInspiration();hideDuplicateFields();installSourceReplacement();installFreeDice();installHealthMax();ensureConditionInfo();
 }
 (window.eldenbetaSheetRenderCallbacks||(window.eldenbetaSheetRenderCallbacks=[])).push(refresh);
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',refresh,{once:true});else refresh();
 document.addEventListener('click',e=>{const b=e.target.closest('[data-condition-info]');if(b){e.preventDefault();e.stopPropagation();openConditionInfo(b.dataset.conditionInfo);return;}const step=e.target.closest('[data-inspiration-step]');if(step){e.preventDefault();window.changeInspirationPoints(Number(step.dataset.inspirationStep));}},true);
 const grid=$('conditionGrid');if(grid){const observer=new MutationObserver(ensureConditionInfo);observer.observe(grid,{childList:true,subtree:true});}
})();
