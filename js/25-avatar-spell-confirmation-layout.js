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
 const slot=Number(c._slot)||Number(window.currentCharacterSlot?.())||0;
 const publicCard=(window.eldenbetaPublicCards||[]).find(x=>Number(x.slot)===slot);
 const candidates=[c.avatarData,c.avatarOriginalData,c.avatar_data,publicCard?.avatar_data];
 const src=candidates.find(v=>{if(typeof v!=='string')return false;const value=v.trim();return value.startsWith('data:image/')||value.startsWith('https://')||value.startsWith('http://')||value.startsWith('/')})?.trim()||'';
 el.replaceChildren();el.style.backgroundImage='none';el.classList.toggle('has-photo',!!src);el.setAttribute('aria-label',src?'Портрет персонажа':'Нет портрета');
 if(!src){el.textContent='✦';return}
 const img=document.createElement('img');img.className='sheet-avatar-image';img.alt='Портрет персонажа';img.decoding='async';img.loading='eager';
 img.onerror=()=>{img.remove();el.classList.remove('has-photo');el.textContent='✦'};
 img.onload=()=>{el.classList.add('has-photo')};img.src=src;el.appendChild(img);
}
function styles(){
 if($('eldenbeta-v25-styles'))return;const st=document.createElement('style');st.id='eldenbeta-v25-styles';st.textContent=`
 #heroAvatar.sheet-avatar{display:block!important;position:relative;overflow:hidden;background-color:#100e0a!important;background-size:cover!important;background-position:center!important;background-repeat:no-repeat!important}
 #heroAvatar.sheet-avatar.has-photo{color:transparent!important;text-indent:-9999px!important}
 #heroAvatar .sheet-avatar-image{display:block;width:100%;height:100%;min-width:100%;min-height:100%;object-fit:cover;object-position:center;border-radius:inherit}
 #heroAvatar.sheet-avatar.has-photo::before,#heroAvatar.sheet-avatar.has-photo::after{display:none!important;content:none!important}
 .lss-spell-group{width:100%;min-width:0;box-sizing:border-box}
 .lss-spell-columns{display:grid!important;grid-template-columns:repeat(4,minmax(0,1fr))!important;gap:0!important;width:100%;box-sizing:border-box;padding:8px 22px 5px!important;text-align:center!important;align-items:center}
 .lss-spell-columns>span{display:block;min-width:0;text-align:center}
 .lss-spell-card{display:grid!important;grid-template-columns:minmax(0,1fr) 40px!important;grid-template-rows:auto auto;align-items:center;gap:6px 8px!important;width:100%;min-width:0;box-sizing:border-box;margin:7px 0!important;padding:9px 10px!important}
 .lss-spell-main{grid-column:1;grid-row:1;min-width:0}.lss-spell-actions{grid-column:2;grid-row:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;min-width:0;width:40px;box-sizing:border-box}
 .lss-spell-facts{grid-column:1/-1!important;grid-row:2;display:grid!important;grid-template-columns:repeat(4,minmax(0,1fr))!important;gap:0!important;width:100%;min-width:0;box-sizing:border-box;text-align:center;padding:3px 0 0!important}
 .lss-spell-actions>span{font-size:11px;white-space:nowrap;color:var(--gold2)}
 .lss-spell-cast{display:inline-flex!important;align-items:center;justify-content:center;width:38px!important;min-width:38px!important;height:38px!important;max-width:38px;padding:0!important;box-sizing:border-box;border:1px solid var(--gold2);border-radius:8px;background:#342b1d;color:#f1dfb8;font-size:17px;font-weight:700;line-height:1;white-space:nowrap;cursor:pointer;justify-self:end}
 .lss-spell-facts>span{display:block;min-width:0;padding:0 2px;text-align:center;overflow-wrap:anywhere;line-height:1.25}
 .lss-spell-damage{grid-column:1/-1;grid-row:3;display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%;box-sizing:border-box;padding:5px 8px;border-left:2px solid #a98a4c;background:#342817;color:#ead8aa;font-size:11px;line-height:1.35}
 .lss-damage-dice{font-weight:800;font-variant-numeric:tabular-nums}.lss-damage-type{margin-left:auto;text-align:right;color:#d6c49a}
 .lss-spell-description{grid-column:1/-1;min-width:0}.lss-spell-description div{overflow-wrap:anywhere;white-space:pre-line}
 @media(max-width:600px){.lss-spell-columns{padding:8px 20px 5px!important}.lss-spell-card{padding:9px 10px!important;gap:7px!important}.lss-spell-facts>span{font-size:10px;line-height:1.2}.lss-spell-title{font-size:13px;line-height:1.25}.lss-spell-actions{font-size:10px}.lss-spell-cast{width:34px!important;min-width:34px!important;height:34px!important;max-width:34px;padding:0!important;font-size:16px}}
 `;document.head.appendChild(st)
}
const oldHero=window.renderSheetHero;if(typeof oldHero==='function')window.renderSheetHero=function(){const r=oldHero.apply(this,arguments);renderAvatar();return r};
(window.eldenbetaSheetRenderCallbacks||(window.eldenbetaSheetRenderCallbacks=[])).push(()=>{renderAvatar();renderCards()});
const oldSpells=window.renderSpells;if(typeof oldSpells==='function')window.renderSpells=function(){const r=oldSpells.apply(this,arguments);renderCards();return r};
// openChar already runs the full render chain; avatar and spell cards refresh through renderSheet.
styles();if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>{renderAvatar();renderCards()},{once:true});else{renderAvatar();renderCards()}
})();
