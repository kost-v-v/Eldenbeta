/* v3: reliable active-character portrait, single spell activation, aligned spell facts and damage dice only. */
(()=>{
'use strict';
const $=id=>document.getElementById(id),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const current=()=>typeof window.char==='function'?window.char():null;
function damageInfo(sp,source){
 const raw=String(sp.damageSummary||sp.damage||sp.description||sp.full||source?.full||source?.description||'').replace(/\s+/g,' ');
 const rx=/(?:\d+\s*\(\s*(\d+\s*[кkкd]\s*\d+)\s*\)|(\d+\s*[кkкd]\s*\d+))\s*([а-яё-]+)?\s*урона/giu;
 const types={'огненного':'Огонь','кислотного':'Кислота','холодного':'Холод','холода':'Холод','электрического':'Молния','молниевого':'Молния','силового':'Силовой','некротического':'Некротический','ядовитого':'Яд','психического':'Психический','сияющего':'Излучение','излучением':'Излучение','громового':'Гром','дробящего':'Дробящий','колющего':'Колющий','рубящего':'Рубящий'};
 const out=[];let m;while((m=rx.exec(raw))){const dice=(m[1]||m[2]||'').replace(/\s+/g,'').replace(/[kк]/gi,'к'),type=types[(m[3]||'').toLowerCase()]||(m[3]||'').toLowerCase();if(dice&&!out.some(x=>x.dice===dice&&x.type===type))out.push({dice,type})}
 return out;
}
function renderCards(){
 const c=current(),root=$('spellList');if(!c||!root||!Array.isArray(c.spells))return;
 const catalog=Array.isArray(window.SPELL_CATALOG)?window.SPELL_CATALOG:[];
 const circle=s=>typeof window.spellCircle==='function'?Math.max(0,Number(window.spellCircle(s))||0):(/заговор|^0/i.test(String(s.circle??s.level??''))?0:Number((String(s.circle??s.level??'').match(/[1-9]/)||[])[0]||0));
 const max=Array.isArray(c.spellSlotsMax)?c.spellSlotsMax:Array(9).fill(0),used=Array.isArray(c.spellSlotsUsed)?c.spellSlotsUsed:Array(9).fill(0),groups=new Map();
 c.spells.forEach((sp,i)=>{const lv=circle(sp);if(!groups.has(lv))groups.set(lv,[]);groups.get(lv).push({sp,i})});
 for(let i=0;i<9;i++)if(Number(max[i])>0&&!groups.has(i+1))groups.set(i+1,[]);
 root.innerHTML=[...groups.keys()].sort((a,b)=>a-b).map(lv=>{
  const total=Number(max[lv-1])||0,spent=Number(used[lv-1])||0;
  const pips=total?'<div class="lss-slot-pips">'+Array.from({length:Math.min(20,total)},(_,j)=>'<button type="button" class="lss-slot-pip '+(j<total-spent?'ready':'spent')+'" data-slot-toggle="'+lv+'" data-slot-index="'+j+'" aria-label="Ячейка '+lv+' круга"></button>').join('')+'</div>':'';
  const icons='<div class="lss-spell-columns"><span title="Время накладывания">⌛</span><span title="Дистанция">▤</span><span title="Атака или спасбросок">⚔</span><span title="Компоненты">◇</span></div>';
  return '<section class="lss-spell-group"><div class="lss-spell-level"><b>'+(lv===0?'Заговоры':lv+'-й уровень')+'</b>'+pips+'</div>'+icons+groups.get(lv).map(({sp,i})=>{
   const source=catalog.find(x=>x.name===sp.name)||{},desc=sp.description||sp.full||source.full||source.description||'',damage=damageInfo(sp,source),time=sp.casting||source.casting||sp.time||'—',range=sp.range||source.range||'—',attack=damage.length?damage.map(x=>x.dice).join(' / '):(sp.attack||sp.save||source.attack||'—'),components=sp.components||source.components||'—',meta=[sp.school||source.school,sp.type||source.type].filter(Boolean).join(' · ');
   return '<article class="lss-spell-card"><div class="lss-spell-main"><div class="lss-spell-title">'+esc(sp.name||'Без названия')+'</div><div class="lss-spell-sub">'+(lv===0?'ЗАГОВОР':lv+'-Й УРОВЕНЬ')+(meta?' · '+esc(meta):'')+'</div></div><div class="lss-spell-actions"><span>'+(lv===0?'Бесплатно':'Ячейка '+lv+'+')+'</span><button class="lss-spell-cast" type="button" data-cast-spell="'+i+'" aria-label="Применить '+esc(sp.name)+'">✦</button></div><div class="lss-spell-facts"><span>'+esc(time)+'</span><span>'+esc(range)+'</span><span>'+esc(attack)+'</span><span>'+esc(components)+'</span></div>'+(desc?'<details class="lss-spell-description"><summary>Описание</summary><div>'+esc(desc)+'</div></details>':'')+'</article>'
  }).join('')+'</section>'
 }).join('')||'<p class="muted">Заклинания не добавлены.</p>';
 root.dataset.lss24='1';
 if(!root.dataset.lss24Bound){root.dataset.lss24Bound='1';root.addEventListener('click',e=>{
  const cast=e.target.closest('[data-cast-spell]');if(cast){e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();window.castKnownSpell?.(Number(cast.dataset.castSpell));return}
  const pip=e.target.closest('[data-slot-toggle]');if(pip){const ch=current(),lv=Number(pip.dataset.slotToggle)-1,idx=Number(pip.dataset.slotIndex);ch.spellSlotsUsed=Array.isArray(ch.spellSlotsUsed)?ch.spellSlotsUsed:Array(9).fill(0);const free=(Number(ch.spellSlotsMax?.[lv])||0)-(Number(ch.spellSlotsUsed[lv])||0);ch.spellSlotsUsed[lv]=Math.max(0,Math.min(Number(ch.spellSlotsMax?.[lv])||0,(Number(ch.spellSlotsUsed[lv])||0)+(idx<free?1:-1)));window.save?.();window.renderSpells?.()}
 },true)}
 const legacy=$('spellSlotsPanel');if(legacy)legacy.hidden=true;
}
function renderAvatar(){
 const c=current(),el=$('heroAvatar');if(!el||!c)return;
 const slot=Number(c._slot)||0,publicCard=(window.eldenbetaPublicCards||[]).find(x=>Number(x.slot)===slot);
 const src=(typeof c.avatarData==='string'&&c.avatarData.startsWith('data:image/')?c.avatarData:'')||(typeof publicCard?.avatar_data==='string'&&publicCard.avatar_data.startsWith('data:image/')?publicCard.avatar_data:'');
 let img=el.querySelector('img.sheet-avatar-image');
 if(src){
  if(!img){img=document.createElement('img');img.className='sheet-avatar-image';img.alt='Портрет персонажа';img.decoding='async';el.replaceChildren(img)}
  if(img.getAttribute('src')!==src)img.setAttribute('src',src);
  el.style.backgroundImage='none';el.classList.add('has-photo');el.setAttribute('aria-label','Портрет персонажа');
 }else{if(img)img.remove();el.style.backgroundImage='none';el.classList.remove('has-photo');el.textContent='✦'}
}
function styles(){
 if($('eldenbeta-v25-styles'))return;const st=document.createElement('style');st.id='eldenbeta-v25-styles';st.textContent=`
 #heroAvatar.sheet-avatar{display:grid!important;place-items:center;position:relative;overflow:hidden;background:#100e0a!important;padding:0!important}#heroAvatar.sheet-avatar>.sheet-avatar-image{display:block!important;width:100%!important;height:100%!important;min-width:100%;min-height:100%;max-width:none!important;max-height:none!important;object-fit:cover!important;object-position:center!important;border:0!important;border-radius:inherit!important;grid-area:1/1}
 #heroAvatar.sheet-avatar.has-photo{color:transparent!important;text-indent:0!important}
 #heroAvatar.sheet-avatar.has-photo::before,#heroAvatar.sheet-avatar.has-photo::after{display:none!important;content:none!important}#heroAvatar.sheet-avatar.has-photo>.sheet-avatar-image{visibility:visible!important;opacity:1!important}
 .lss-spell-group{width:100%;min-width:0;box-sizing:border-box}
 .lss-spell-columns{display:grid!important;grid-template-columns:repeat(4,minmax(0,1fr))!important;gap:0!important;width:100%;box-sizing:border-box;padding:8px 22px 5px!important;text-align:center!important;align-items:center}
 .lss-spell-columns>span{display:block;min-width:0;text-align:center}
 .lss-spell-card{display:grid!important;grid-template-columns:minmax(0,1fr) 42px!important;grid-template-rows:auto auto auto;align-items:center;gap:8px 6px!important;width:100%;min-width:0;box-sizing:border-box;margin:7px 0!important;padding:10px 12px!important}
 .lss-spell-main{grid-column:1;grid-row:1;min-width:0}.lss-spell-actions{grid-column:2;grid-row:1;display:flex;flex-direction:column;align-items:center;justify-content:center;min-width:0}
 .lss-spell-facts{grid-column:1/-1!important;grid-row:2;display:grid!important;grid-template-columns:repeat(4,minmax(0,1fr))!important;gap:0!important;width:100%;min-width:0;box-sizing:border-box;text-align:center;padding:3px 0 0!important}
 .lss-spell-facts>span{display:block;min-width:0;padding:0 2px;text-align:center;overflow-wrap:anywhere;line-height:1.25}
 .lss-spell-damage{grid-column:1/-1;grid-row:3;display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%;box-sizing:border-box;padding:5px 8px;border-left:2px solid #a98a4c;background:#342817;color:#ead8aa;font-size:11px;line-height:1.35}
 .lss-damage-dice{font-weight:800;font-variant-numeric:tabular-nums}.lss-damage-type{margin-left:auto;text-align:right;color:#d6c49a}
 .lss-spell-description{grid-column:1/-1;min-width:0}.lss-spell-description div{overflow-wrap:anywhere;white-space:pre-line}
 @media(max-width:600px){.lss-spell-columns{padding:8px 20px 5px!important}.lss-spell-card{padding:9px 10px!important;gap:7px 5px!important}.lss-spell-facts>span{font-size:10px;line-height:1.2}.lss-spell-title{font-size:13px;line-height:1.25}.lss-spell-actions{font-size:9px}.lss-spell-cast{width:36px;height:36px}}
 `;document.head.appendChild(st)
}
const oldHero=window.renderSheetHero;if(typeof oldHero==='function')window.renderSheetHero=function(){const r=oldHero.apply(this,arguments);renderAvatar();return r};
const oldRender=window.renderSheet;if(typeof oldRender==='function')window.renderSheet=function(){const r=oldRender.apply(this,arguments);renderAvatar();renderCards();return r};
const oldSpells=window.renderSpells;if(typeof oldSpells==='function')window.renderSpells=function(){const r=oldSpells.apply(this,arguments);renderCards();return r};
const oldOpen=window.openChar;if(typeof oldOpen==='function')window.openChar=function(i){const r=oldOpen.apply(this,arguments);window.renderSheet?.();window.renderSheetHero?.();renderAvatar();return r};
styles();if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>{renderAvatar();renderCards()},{once:true});else{renderAvatar();renderCards()}
})();
