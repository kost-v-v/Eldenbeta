/* v1: fix floating dice mode state, additive polyhedral picker and compact mobile panel. */
(()=>{
 'use strict';
 const $=id=>document.getElementById(id);
 const sidesAllowed=[2,4,6,8,10,12,20,100];
 const modeLabels={normal:'Обычный',advantage:'Преимущество',disadvantage:'Помеха'};
 let mode='normal';
 const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 function parseFormula(raw){
  const value=String(raw||'').toLowerCase().replace(/к/g,'d').replace(/\s+/g,'');
  if(!value)return null;
  const terms=[];let pos=0;
  const re=/([+-]?)(\d*)d(2|4|6|8|10|12|20|100)/g;let m;
  while((m=re.exec(value))!==null){
   if(m.index!==pos)return null;
   const count=Math.max(1,Math.min(100,Number(m[2]||1))),die=Number(m[3]);
   terms.push({sign:m[1]==='-'?-1:1,count,die});pos=re.lastIndex;
  }
  return pos===value.length&&terms.length?terms:null;
 }
 function formatTerms(terms){return terms.map((t,i)=>(i?(t.sign<0?' − ':' + '):(t.sign<0?'−':''))+t.count+'d'+t.die).join('')}
 function addDie(sides){
  const input=$('eldenDiceExpression');if(!input)return;
  const terms=parseFormula(input.value)||[];
  const found=terms.find(t=>t.die===sides&&t.sign===1);
  if(found)found.count=Math.min(100,found.count+1);else terms.push({sign:1,count:1,die:sides});
  input.value=formatTerms(terms);input.focus();
 }
 function rollTerms(terms){
  const detail=[];let total=0;
  terms.forEach(term=>{
   const rolls=Array.from({length:term.count},()=>1+Math.floor(Math.random()*term.die));
   let kept=rolls.slice(),label='';
   if(term.die===20&&(term.count===1||term.count===2)&&mode!=='normal'){
    const pair=term.count===2?rolls:[rolls[0],1+Math.floor(Math.random()*20)],chosen=mode==='advantage'?Math.max(...pair):Math.min(...pair);
    label=' ('+pair.join(', ')+') → '+chosen+' · '+modeLabels[mode].toLowerCase();kept=[chosen];
   }
   const subtotal=kept.reduce((a,b)=>a+b,0)*term.sign;total+=subtotal;
   detail.push((term.sign<0?'− ':'')+'к'+term.die+' × '+term.count+': '+(label||rolls.join(', '))+' = '+Math.abs(subtotal));
  });
  return {total,detail:detail.join('<br>')};
 }
 function install(){
  if($('eldenDicePicker')&&$('freeDiceButton')){$('eldenDicePicker').remove();$('freeDiceButton').remove()}
  const button=document.createElement('button');
  button.id='freeDiceButton';button.type='button';button.className='free-dice-button';
  button.title='Выбрать кубики';button.setAttribute('aria-label','Выбрать кубики');
  button.setAttribute('aria-expanded','false');button.textContent='⚄';
  const panel=document.createElement('div');
  panel.id='eldenDicePicker';panel.className='elden-dice-picker';panel.hidden=true;
  panel.innerHTML='<div class="elden-dice-title"><span class="small">БРОСОК КУБИКОВ</span><button type="button" id="eldenDiceClose" aria-label="Закрыть">×</button></div>'+
   '<div class="elden-dice-grid">'+sidesAllowed.map(v=>'<button type="button" class="elden-die-choice" data-die="'+v+'">к'+v+'</button>').join('')+'</div>'+
   '<div class="elden-dice-expression"><input id="eldenDiceExpression" value="1d20" aria-label="Формула броска" placeholder="2к20 + 1к6"/><button type="button" id="eldenDiceClear" aria-label="Очистить формулу">×</button></div>'+
   '<div class="elden-dice-controls"><button type="button" id="eldenDiceMode" class="elden-dice-mode" data-mode="normal">Обычный</button><button type="button" class="btn" id="eldenDiceRoll">Бросить</button></div>'+
   '<p class="elden-dice-hint">Нажимай на кости несколько раз, чтобы добавить их в формулу.</p>';
  document.body.append(button,panel);
  const input=$('eldenDiceExpression'),modeButton=$('eldenDiceMode');
  function setMode(next){mode=next;window.eldenD20Mode=next;modeButton.dataset.mode=next;modeButton.textContent=modeLabels[next];modeButton.setAttribute('aria-label','Режим броска: '+modeLabels[next].toLowerCase())}
  function close(){panel.hidden=true;button.setAttribute('aria-expanded','false')}
  button.addEventListener('click',()=>{panel.hidden=!panel.hidden;button.setAttribute('aria-expanded',String(!panel.hidden))});
  $('eldenDiceClose').addEventListener('click',close);
  panel.querySelectorAll('[data-die]').forEach(b=>b.addEventListener('click',()=>addDie(Number(b.dataset.die))));
  $('eldenDiceClear').addEventListener('click',()=>{input.value='';input.focus()});
  modeButton.addEventListener('click',()=>{const modes=['normal','advantage','disadvantage'];setMode(modes[(modes.indexOf(mode)+1)%modes.length])});
  $('eldenDiceRoll').addEventListener('click',()=>{
   const terms=parseFormula(input.value);
   if(!terms){alert('Проверь формулу. Используй, например: 2к20 + 1к6 или 3к100.');return}
   const result=rollTerms(terms),formula=formatTerms(terms),modeNote=mode==='normal'?'':' · '+modeLabels[mode];
   const detail='<div class="dice-equation">'+esc(formula)+modeNote+'<br>'+result.detail+'<br><b>Итого: '+result.total+'</b></div>';
   if(typeof window.sheetRoll==='function')window.sheetRoll('Свободный бросок '+formula+modeNote+': '+result.total);
   if(typeof window.showDiceModal==='function')window.showDiceModal('Свободный бросок · '+formula,result.total,detail,'ИТОГ');else alert('Итог: '+result.total);
   close();setMode('normal');
  });
  document.addEventListener('click',e=>{if(!panel.contains(e.target)&&e.target!==button)close()});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden)close()});
  setMode('normal');
 }
 function styles(){
  if($('eldenbeta-dice-fix-styles'))return;
  const style=document.createElement('style');style.id='eldenbeta-dice-fix-styles';
  style.textContent=[
   '.elden-dice-picker{position:fixed;right:max(18px,env(safe-area-inset-right));bottom:calc(max(18px,env(safe-area-inset-bottom)) + 66px);z-index:99990;width:min(330px,calc(100vw - 28px));padding:12px;border:1px solid #9b804b;border-radius:11px;background:radial-gradient(ellipse at top,#342b1c,#17150f 75%);box-shadow:0 12px 36px #000c;color:#eee2ca}',
   '.elden-dice-picker[hidden]{display:none!important}.elden-dice-title{display:flex;align-items:center;justify-content:space-between}.elden-dice-title>button{border:0;background:none;color:#e8d6ad;font-size:24px;line-height:1}',
   '.elden-dice-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;margin:8px 0}',
   '.elden-die-choice{height:43px;border:1px solid #80683d;border-radius:7px;background:linear-gradient(145deg,#302719,#1c1913);color:#f1eadb;font-weight:700;font-size:13px}',
   '.elden-die-choice:active{transform:scale(.97);border-color:var(--gold2)}',
   '.elden-dice-expression{display:grid;grid-template-columns:minmax(0,1fr) 38px;gap:6px}.elden-dice-expression input{min-width:0;width:100%;height:42px;box-sizing:border-box;font-size:16px!important;font-family:monospace}',
   '.elden-dice-expression button{border:1px solid #80683d;border-radius:7px;background:#282116;color:#eee;font-size:21px}',
   '.elden-dice-controls{display:grid;grid-template-columns:1fr 1fr;gap:7px;margin-top:7px}.elden-dice-mode{border:1px solid #80683d;border-radius:7px;padding:8px;background:#201b15;color:#e8d6ad;font-size:12px;font-weight:700}',
   '.elden-dice-mode[data-mode=advantage]{background:#243d32;border-color:#69977a}.elden-dice-mode[data-mode=disadvantage]{background:#482a2a;border-color:#a66a6a}',
   '.elden-dice-hint{margin:7px 0 0;color:#b9ad96;font-size:10px;line-height:1.35}',
   '@media(max-width:600px){.elden-dice-picker{right:8px;bottom:calc(max(8px,env(safe-area-inset-bottom)) + 58px);width:min(292px,calc(100vw - 24px));padding:9px;border-radius:9px}.elden-dice-grid{gap:5px;margin:7px 0}.elden-die-choice{height:36px;font-size:12px}.elden-dice-expression input{height:38px}.elden-dice-controls{gap:5px}.elden-dice-mode,.elden-dice-controls .btn{min-height:36px;padding:6px;font-size:11px}.elden-dice-hint{font-size:9px}}'
  ].join('\n');document.head.appendChild(style);
 }
 function boot(){styles();install()}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();