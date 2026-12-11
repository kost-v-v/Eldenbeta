/* Keep the character selector, sheet data and hero summary bound to the same selected character. */
(()=>{
'use strict';
const active=()=>{const el=document.getElementById('charSelect');const c=typeof window.char==='function'?window.char():null;return {index:el?Number(el.value):NaN,character:c}};
function syncHero(){
 const {index,character:c}=active();if(!c)return;
 const set=(id,value)=>{const el=document.getElementById(id);if(el)el.textContent=String(value)};
 const n=Math.max(1,Number(c.level)||1),prof=2+Math.floor((n-1)/4),hp=Math.max(0,Number(c.hp)||0),max=Math.max(1,Number(c.maxhp)||1);
 set('heroName',c.name||'Персонаж');set('heroMeta',[c.race||'Раса не выбрана',c.klass||'Класс не выбран'].join(' — '));set('heroLevel',n+' УРОВЕНЬ');set('heroRunes',(Number(c.runes)||0).toLocaleString('ru-RU')+' рун');set('ac',Number(c.ac)||10);set('prof','+'+prof);set('heroHP',hp+'/'+max);set('heroTempHP','Временные хиты: '+Math.max(0,Number(c.thp)||0));set('heroBattlePoints',Math.max(0,Number(c.battlePoints)||0)+'/'+Math.max(0,Number(c.battlePointsMax)||0));
 const bar=document.getElementById('heroHPBar');if(bar)bar.style.width=Math.min(100,hp/max*100)+'%';
 const speed=document.getElementById('c-speed');if(speed&&document.activeElement!==speed)speed.value=c.speed||'30 футов';
 const init=document.getElementById('c-initiative');if(init&&document.activeElement!==init)init.value=c.initiative??'';
 const ac=document.getElementById('c-ac');if(ac&&document.activeElement!==ac)ac.value=Number(c.ac)||10;
 const avatar=document.getElementById('heroAvatar');if(avatar)avatar.dataset.activeCharacterSlot=String(c._slot||index+1);
}
function bind(){
 const oldSelect=window.selectChar;
 if(typeof oldSelect==='function'&&!oldSelect.__eldenbetaBound){
  const wrapped=function(v){const result=oldSelect.apply(this,arguments);const sel=document.getElementById('charSelect');if(sel)sel.value=String(Number(v));window.renderSheet?.();syncHero();return result};
  wrapped.__eldenbetaBound=true;window.selectChar=wrapped;
 }
 const oldOpen=window.openChar;
 if(typeof oldOpen==='function'&&!oldOpen.__eldenbetaBound){
  const wrapped=function(i){const result=oldOpen.apply(this,arguments);const sel=document.getElementById('charSelect');if(sel)sel.value=String(Number(i));window.renderSheet?.();syncHero();return result};
  wrapped.__eldenbetaBound=true;window.openChar=wrapped;
 }
 const sel=document.getElementById('charSelect');
 if(sel&&!sel.dataset.activeCharacterGuard){sel.dataset.activeCharacterGuard='1';sel.addEventListener('change',()=>{syncHero()})}
 syncHero();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bind,{once:true});else bind();
})();
