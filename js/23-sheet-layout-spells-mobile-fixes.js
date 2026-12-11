/* v1: sheet layout, spellcasting ability, spell cards, battle-point manual cap, mobile auth stability and per-slot portrait refresh. */
(()=>{
 'use strict';
 const $=id=>document.getElementById(id),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const abilityOptions=[['int','Интеллект'],['wis','Мудрость'],['cha','Харизма']];
 function current(){return typeof window.char==='function'?window.char():null}
 function refreshSpellStats(){
  const c=current();if(!c)return;
  const stat=String(c.spellstat||'').toLowerCase();
  const modKey=({int:'int',wis:'wis',cha:'cha','интеллект':'int','мудрость':'wis','харизма':'cha','интеллект (int)':'int','мудрость (wis)':'wis','харизма (cha)':'cha'})[stat]||null;
  const prof=2+Math.floor((Math.max(1,Number(c.level)||1)-1)/4),m=modKey?Math.floor(((Number(c.abilities?.[modKey])||10)-10)/2):null;
  const atk=$('spellAttack'),dc=$('spellDC');
  if(atk)atk.value=modKey?(m+prof>=0?'+':'')+(m+prof):'—';
  if(dc)dc.value=modKey?String(8+prof+m):'—';
 }
 function installSpellAbility(){
  const tab=$('tab-spells'),old=$('c-spellstat');if(!tab||!old)return;
  if(old.tagName==='SELECT'){old.value=current()?.spellstat||'';return}
  const select=document.createElement('select');select.id='c-spellstat';select.dataset.key='spellstat';select.setAttribute('aria-label','Заклинательная характеристика');
  select.innerHTML='<option value="">Не выбрана</option>'+abilityOptions.map(([v,n])=>'<option value="'+v+'">'+n+'</option>').join('');
  select.value=current()?.spellstat||'';
  old.replaceWith(select);
  select.addEventListener('change',()=>{const c=current();if(!c)return;c.spellstat=select.value;window.save?.();refreshSpellStats()});
  select.addEventListener('input',refreshSpellStats);
  const statRow=select.closest('label')?.parentElement;
  statRow?.addEventListener('change',refreshSpellStats);
 }
 function moveBattlePoints(){
  const panel=$('battlePointsValue')?.closest('.panel'),attacks=$('tab-attacks');if(!panel||!attacks)return;
  panel.classList.add('battle-points-primary');
  const attackPanel=[...attacks.querySelectorAll(':scope > .panel')].find(p=>/^атаки$/i.test(p.querySelector('h3')?.textContent?.trim()||''));
  if(attackPanel&&panel.parentElement===attacks){if(panel.previousElementSibling!==attackPanel)attackPanel.insertAdjacentElement('afterend',panel)}
  else if(attackPanel)attackPanel.insertAdjacentElement('afterend',panel);
  const max=$('battlePointsMax');if(max&&!max.dataset.manualBound){max.dataset.manualBound='1';max.addEventListener('change',()=>{const c=current();if(!c)return;c._battlePointsMaxManual=true;c.battlePointsMax=Math.max(0,Math.floor(Number(max.value)||0));c.battlePoints=Math.min(Math.max(0,Number(c.battlePoints)||0),c.battlePointsMax);window.save?.();window.renderResources?.()})}
  const c=current();if(c&&c._battlePointsMaxManual&&max)max.value=String(Math.max(0,Number(c.battlePointsMax)||0));
 }
 function patchManualMaximumSetter(){
  const original=window.setResourceMax;if(typeof original!=='function'||original.__manualWrapped)return;
  const wrapped=function(k,v){if(k==='battlePoints'){const c=current();if(!c)return;c._battlePointsMaxManual=true;c.battlePointsMax=Math.max(0,Math.floor(Number(v)||0));c.battlePoints=Math.min(Math.max(0,Number(c.battlePoints)||0),c.battlePointsMax);window.save?.();window.renderResources?.();return}return original.apply(this,arguments)};
  wrapped.__manualWrapped=true;window.setResourceMax=wrapped;
 }
 function patchBattleMaximum(){
  const original=window.syncBattlePointMaximum;if(typeof original!=='function'||original.__manualWrapped)return;
  const wrapped=function(){const c=current();if(c?._battlePointsMaxManual){const mx=Math.max(0,Math.floor(Number(c.battlePointsMax)||0));c.battlePointsMax=mx;c.battlePoints=Math.max(0,Math.min(mx,Number(c.battlePoints)||0));return}return original.apply(this,arguments)};
  wrapped.__manualWrapped=true;window.syncBattlePointMaximum=wrapped;
 }
 function renderSpellCards(){
  const c=current(),root=$('spellList');if(!c||!root||!Array.isArray(c.spells))return;
  const circle=s=>{if(typeof window.spellCircle==='function')return Math.max(0,Number(window.spellCircle(s))||0);const v=String(s.circle??s.level??'');if(/заговор|^0/.test(v.toLowerCase()))return 0;return Math.max(0,Number((v.match(/[1-9]/)||[])[0]||0))};
  const max=Array.isArray(c.spellSlotsMax)?c.spellSlotsMax:Array(9).fill(0),used=Array.isArray(c.spellSlotsUsed)?c.spellSlotsUsed:Array(9).fill(0);
  const groups=new Map();c.spells.forEach((sp,i)=>{const lv=circle(sp);if(!groups.has(lv))groups.set(lv,[]);groups.get(lv).push({sp,i})});
  for(let i=0;i<9;i++)if(Number(max[i])>0&&!groups.has(i+1))groups.set(i+1,[]);
  root.innerHTML=[...groups.keys()].sort((a,b)=>a-b).map(lv=>{
   const total=Number(max[lv-1])||0,spent=Number(used[lv-1])||0;
   const pips=total?'<div class="lss-slot-pips" role="group" aria-label="Ячейки '+lv+' круга"><span class="lss-slot-count">'+(total-spent)+' / '+total+'</span>'+Array.from({length:Math.min(20,total)},(_,j)=>'<button type="button" class="lss-slot-pip '+(j<total-spent?'ready':'spent')+'" data-slot-toggle="'+lv+'" data-slot-index="'+j+'" aria-pressed="'+(j<total-spent?'false':'true')+'" aria-label="'+(j<total-spent?'Потратить':'Восстановить')+' ячейку '+lv+' круга"></button>').join('')+'</div>':'';
   return '<section class="lss-spell-group"><div class="lss-spell-level"><b>'+(lv===0?'Заговоры':lv+'-й уровень')+'</b>'+pips+'</div><div class="lss-spell-columns"><span></span><span title="Время накладывания">⌛</span><span title="Дистанция">▤</span><span title="Атака и спасбросок">⚔</span><span title="Компоненты">◇</span></div>'+groups.get(lv).map(({sp,i})=>{
    const time=sp.casting||sp.time||'Д',range=sp.range||sp.distance||'—',attack=sp.attack||sp.save||'—',components=sp.components||'—',meta=[sp.school,sp.type].filter(Boolean).join(' · ');
    return '<article class="lss-spell-card"><div class="lss-spell-main"><div class="lss-spell-title">'+esc(sp.name||'Без названия')+'</div><div class="lss-spell-sub">'+(lv===0?'ЗАГОВОР':lv+'-Й УРОВЕНЬ')+(meta?' · '+esc(meta):'')+'</div></div><div class="lss-spell-facts"><span>'+esc(time)+'</span><span>'+esc(range)+'</span><span>'+esc(attack)+'</span><span>'+esc(components)+'</span></div><div class="lss-spell-actions"><span>'+(lv===0?'Бесплатно':'Ячейка '+lv+'+')+'</span><button class="lss-spell-cast" type="button" data-cast-spell="'+i+'" aria-label="Применить '+esc(sp.name)+'">✦</button></div>'+(sp.description?'<details class="lss-spell-description"><summary>Описание</summary><div>'+esc(sp.description)+'</div></details>':'')+'</article>'
   }).join('')+'</section>'
  }).join('')||'<p class="muted">Заклинания не добавлены.</p>';
  if(!root.dataset.lssBound){root.dataset.lssBound='1';root.addEventListener('click',e=>{const cast=e.target.closest('[data-cast-spell]');if(cast){if(root.dataset.lss24)return;window.castKnownSpell?.(Number(cast.dataset.castSpell));return}const pip=e.target.closest('button[data-slot-toggle]');if(pip&&root.contains(pip)){e.preventDefault();e.stopPropagation();const ch=current(),level=Number(pip.dataset.slotToggle)-1,index=Number(pip.dataset.slotIndex);if(!ch||level<0||level>8||!Number.isInteger(index))return;ch.spellSlotsUsed=Array.isArray(ch.spellSlotsUsed)?ch.spellSlotsUsed:Array(9).fill(0);const maximum=Number(ch.spellSlotsMax?.[level])||0,usedNow=Number(ch.spellSlotsUsed[level])||0,available=Math.max(0,maximum-usedNow);if(index<available){ch.spellSlotsUsed[level]=Math.min(maximum,usedNow+1)}else if(index<maximum){ch.spellSlotsUsed[level]=Math.max(0,usedNow-1)}else{return}window.save?.();window.renderSpells?.()}})}
  const panel=$('spellSlotsPanel');if(panel)panel.hidden=true;
 }
 function installStyles(){
  if($('eldenbeta-v23-styles'))return;const s=document.createElement('style');s.id='eldenbeta-v23-styles';s.textContent=`
   #tab-spells .battle-points-primary{margin-bottom:16px;border-color:var(--gold2);background:linear-gradient(145deg,#272116,#17140f)}
   #tab-spells .spell-slots-panel{margin-top:12px}
   #tab-spells .grid2 label:first-child select{margin-top:5px}
   .lss-spell-group{margin:18px 0}.lss-spell-level{display:flex;align-items:center;justify-content:space-between;padding:0 4px 8px;border-bottom:1px solid var(--line);font-size:16px}.lss-spell-level span{font-size:11px;color:var(--gold2)}\n   .lss-slot-pips{display:flex;align-items:center;justify-content:flex-end;gap:2px;flex-wrap:wrap;min-width:0}.lss-slot-count{display:inline-flex;align-items:center;justify-content:center;min-width:36px;height:28px;margin-right:3px;padding:0 5px;border:1px solid #806b43;border-radius:7px;color:var(--gold2);font-size:11px;font-weight:700;font-variant-numeric:tabular-nums}.lss-slot-pip{appearance:none;-webkit-appearance:none;display:inline-flex;align-items:center;justify-content:center;flex:0 0 34px;width:34px!important;min-width:34px!important;height:38px!important;min-height:38px!important;margin:0;padding:0;border:0;border-radius:8px;background:transparent;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}.lss-slot-pip:before{content:"";display:block;width:14px;height:14px;border:1.5px solid #a58a55;border-radius:50%;background:transparent;pointer-events:none}.lss-slot-pip.ready:before{background:#b49a63;box-shadow:0 0 5px #b49a6355}.lss-slot-pip.spent:before{opacity:.75}.lss-slot-pip:active{background:#b49a632b}.lss-slot-pip:focus-visible{outline:2px solid var(--gold2);outline-offset:-2px}
   .lss-spell-columns{display:grid;grid-template-columns:minmax(0,1fr) repeat(4,minmax(44px,62px));gap:7px;padding:8px 12px 4px;color:var(--gold2);text-align:center;font-size:17px}
   .lss-spell-card{display:grid;grid-template-columns:minmax(0,1fr) minmax(190px,auto) 48px;align-items:center;gap:10px;margin:7px 0;padding:9px 10px;border:1px solid #75613c55;border-radius:8px;background:linear-gradient(105deg,#29251d,#1d1b17);color:var(--text)}
   .lss-spell-title{font-weight:750;font-size:14px;line-height:1.25}.lss-spell-sub{margin-top:4px;font-size:10px;letter-spacing:.04em;color:var(--muted)}
   .lss-spell-facts{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px;text-align:center;font-size:11px;font-weight:650;color:var(--text);overflow-wrap:anywhere}
   .lss-spell-actions{display:flex;flex-direction:column;align-items:center;gap:4px;font-size:9px;color:var(--gold2);white-space:nowrap}
   .lss-spell-cast{width:38px;height:38px;border:1px solid var(--gold2);border-radius:7px;background:#342b1d;color:#f1dfb8;font-size:21px}
   .lss-spell-description{grid-column:1/-1;font-size:12px}.lss-spell-description summary{color:var(--gold2);cursor:pointer}.lss-spell-description div{padding:8px 2px;color:var(--text);line-height:1.5}
   .elden-dice-picker{border-color:var(--gold2)!important;background:radial-gradient(ellipse at top,#332a1b,#17140f 78%)!important;color:var(--text)!important}
   .elden-die-choice,.elden-dice-expression button{background:#302819!important;border-color:#80683d!important;color:#f0dfbd!important}
   .elden-die-choice:focus-visible,.elden-dice-mode:focus-visible{outline:2px solid var(--gold2);outline-offset:2px}
   @media(max-width:600px){.lss-spell-card{grid-template-columns:minmax(0,1fr) 42px;gap:6px}.lss-spell-facts{grid-column:1/-1;grid-row:2;grid-template-columns:repeat(4,minmax(0,1fr));padding:4px 0}.lss-spell-actions{grid-column:2;grid-row:1}.lss-spell-columns{grid-template-columns:minmax(0,1fr) repeat(4,minmax(34px,1fr));font-size:15px}.lss-spell-title{font-size:13px}}
  `;document.head.appendChild(s)
 }
 function refresh(){
  installStyles();installSpellAbility();patchManualMaximumSetter();patchBattleMaximum();moveBattlePoints();refreshSpellStats();
  if(typeof window.renderResources==='function')window.renderResources();
  renderSpellCards();
 }
 (window.eldenbetaSheetRenderCallbacks||(window.eldenbetaSheetRenderCallbacks=[])).push(refresh);
 const oldUpdate=window.updateDerived;if(typeof oldUpdate==='function')window.updateDerived=function(){const r=oldUpdate.apply(this,arguments);refreshSpellStats();return r};
 const oldSpellRender=window.renderSpells;if(typeof oldSpellRender==='function')window.renderSpells=function(){const r=oldSpellRender.apply(this,arguments);installSpellAbility();renderSpellCards();return r};
 const oldHero=window.renderSheetHero;if(typeof oldHero==='function')window.renderSheetHero=function(){const r=oldHero.apply(this,arguments);const c=current(),avatar=$('heroAvatar');if(avatar&&c){avatar.style.backgroundImage=c.avatarData?'url("'+String(c.avatarData).replace(/["\\\\]/g,'')+'")':'';avatar.textContent=c.avatarData?'':'✦';avatar.classList.toggle('has-photo',!!c.avatarData)}return r};
 // openChar already runs the full render chain through show('sheet'); extra redraw removed.
 document.addEventListener('change',e=>{if(e.target.matches('[data-key="level"],[data-key="klass"],[data-key^="ability"]'))refreshSpellStats()});
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',refresh,{once:true});else refresh();
})();
