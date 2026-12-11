/* v2: reliable avatar image node and aligned spell cards with damage extracted from spell text. */
(()=>{
'use strict';
const $=id=>document.getElementById(id),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const current=()=>typeof window.char==='function'?window.char():null;
function damageOf(sp,source){
 const raw=String(sp.damageSummary||sp.damage||sp.description||sp.full||source?.full||source?.description||'');
 const rx=/(\d+\s*\(\s*\d+\s*[кkкd]\s*\d+\s*\)|\d+\s*[кkкd]\s*\d+)\s*(?:единиц(?:ы)?\s*)?урона\s*([а-яё-]+)?/giu;
 const out=[];let m;while((m=rx.exec(raw))){const dice=m[1].replace(/\s+/g,' ').replace(/[kк]/gi,'к'),type=(m[2]||'').trim(),v=dice+' урона'+(type?' '+type:'');if(!out.includes(v))out.push(v)}
 return out.join(' · ');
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
  const icons='<div class="lss-spell-columns"><span title="Время">⌛</span><span title="Дистанция">▤</span><span title="Атака / спасбросок">⚔</span><span title="Компоненты">◇</span></div>';
  return '<section class="lss-spell-group"><div class="lss-spell-level"><b>'+(lv===0?'Заговоры':lv+'-й уровень')+'</b>'+pips+'</div>'+icons+groups.get(lv).map(({sp,i})=>{
   const source=catalog.find(x=>x.name===sp.name)||{},desc=sp.description||sp.full||source.full||source.description||'',damage=damageOf(sp,source),time=sp.casting||source.casting||sp.time||'—',range=sp.range||source.range||'—',attack=sp.attack||sp.save||'—',components=sp.components||source.components||'—',meta=[sp.school||source.school,sp.type||source.type].filter(Boolean).join(' · ');
   return '<article class="lss-spell-card"><div class="lss-spell-main"><div class="lss-spell-title">'+esc(sp.name||'Без названия')+'</div><div class="lss-spell-sub">'+(lv===0?'ЗАГОВОР':lv+'-Й УРОВЕНЬ')+(meta?' · '+esc(meta):'')+'</div></div><div class="lss-spell-actions"><span>'+(lv===0?'Бесплатно':'Ячейка '+lv+'+')+'</span><button class="lss-spell-cast" type="button" data-cast-spell="'+i+'">✦</button></div><div class="lss-spell-facts"><span>'+esc(time)+'</span><span>'+esc(range)+'</span><span>'+esc(attack)+'</span><span>'+esc(components)+'</span></div>'+(damage?'<div class="lss-spell-damage"><b>Урон:</b> '+esc(damage)+'</div>':'')+(desc?'<details class="lss-spell-description"><summary>Описание</summary><div>'+esc(desc)+'</div></details>':'')+'</article>'
  }).join('')+'</section>'
 }).join('')||'<p class="muted">Заклинания не добавлены.</p>';
 if(!root.dataset.lss24){root.dataset.lss24='1';root.addEventListener('click',e=>{const cast=e.target.closest('[data-cast-spell]');if(cast){window.castKnownSpell?.(Number(cast.dataset.castSpell));return}const pip=e.target.closest('[data-slot-toggle]');if(pip){const ch=current(),lv=Number(pip.dataset.slotToggle)-1,idx=Number(pip.dataset.slotIndex);ch.spellSlotsUsed=Array.isArray(ch.spellSlotsUsed)?ch.spellSlotsUsed:Array(9).fill(0);const free=(Number(ch.spellSlotsMax?.[lv])||0)-(Number(ch.spellSlotsUsed[lv])||0);ch.spellSlotsUsed[lv]=Math.max(0,Math.min(Number(ch.spellSlotsMax?.[lv])||0,(Number(ch.spellSlotsUsed[lv])||0)+(idx<free?1:-1)));window.save?.();window.renderSpells?.()}})}
 const legacy=$('spellSlotsPanel');if(legacy)legacy.hidden=true;
}
function renderAvatar(){
 const c=current(),el=$('heroAvatar');if(!el||!c)return;
 let img=el.querySelector('img.sheet-avatar-image');
 if(c.avatarData){
  if(!img){img=document.createElement('img');img.className='sheet-avatar-image';img.alt='Портрет персонажа';el.replaceChildren(img)}
  if(img.getAttribute('src')!==c.avatarData)img.src=c.avatarData;
  el.classList.add('has-photo');
 }else{img?.remove();el.classList.remove('has-photo');if(!el.textContent.trim())el.textContent='✦'}
}
function styles(){
 if($('eldenbeta-v24-styles'))return;
 const st=document.createElement('style');st.id='eldenbeta-v24-styles';st.textContent=`
 #sheet .sheet-avatar{position:relative;overflow:hidden;padding:0;isolation:isolate}
 #sheet .sheet-avatar-image{display:block;width:100%;height:100%;min-width:100%;min-height:100%;object-fit:cover;object-position:center;border-radius:inherit}
 #sheet .sheet-avatar.has-photo{background-image:none!important;background-color:#100e0a!important}
 .lss-spell-columns{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;padding:8px 52px 4px 4px;color:var(--gold2);text-align:center;font-size:17px}
 .lss-spell-card{display:grid;grid-template-columns:minmax(0,1fr) 42px;align-items:center;gap:6px;margin:7px 0;padding:9px 10px;border:1px solid #75613c55;border-radius:8px;background:linear-gradient(105deg,#29251d,#1d1b17);color:var(--text);min-width:0}
 .lss-spell-main{min-width:0}.lss-spell-title{font-weight:750;font-size:14px;line-height:1.25;overflow-wrap:anywhere}.lss-spell-sub{margin-top:4px;font-size:10px;color:var(--muted)}
 .lss-spell-actions{display:flex;flex-direction:column;align-items:center;gap:4px;font-size:9px;color:var(--gold2);white-space:nowrap}
 .lss-spell-cast{width:38px;height:38px;border:1px solid var(--gold2);border-radius:7px;background:#342b1d;color:#f1dfb8;font-size:21px}
 .lss-spell-facts{grid-column:1/-1;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;text-align:center;font-size:11px;font-weight:650;overflow-wrap:anywhere;min-width:0}
 .lss-spell-damage{grid-column:1/-1;padding:6px 8px;border-left:2px solid #a98a4c;background:#342817;color:#ead8aa;font-size:11px;line-height:1.4}
 .lss-spell-description{grid-column:1/-1;font-size:12px;min-width:0}.lss-spell-description summary{color:var(--gold2);cursor:pointer}.lss-spell-description div{padding:8px 2px;line-height:1.5;white-space:pre-line;overflow-wrap:anywhere}
 @media(max-width:600px){.lss-spell-columns{grid-template-columns:repeat(4,minmax(0,1fr));padding-right:48px;font-size:15px}.lss-spell-facts{grid-template-columns:repeat(4,minmax(0,1fr));font-size:10px}.lss-spell-card{gap:5px;padding:8px}.lss-spell-title{font-size:13px}}
 `;document.head.appendChild(st)
}
const oldHero=window.renderSheetHero;
if(typeof oldHero==='function')window.renderSheetHero=function(){const r=oldHero.apply(this,arguments);renderAvatar();return r};
const oldRender=window.renderSheet;
if(typeof oldRender==='function')window.renderSheet=function(){const r=oldRender.apply(this,arguments);renderAvatar();renderCards();return r};
const oldSpells=window.renderSpells;
if(typeof oldSpells==='function')window.renderSpells=function(){const r=oldSpells.apply(this,arguments);renderCards();return r};
const oldOpen=window.openChar;
if(typeof oldOpen==='function')window.openChar=function(i){const r=oldOpen.apply(this,arguments);window.renderSheet?.();window.renderSheetHero?.();renderAvatar();return r};
styles();
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>{renderAvatar();renderCards()},{once:true});else{renderAvatar();renderCards()}
})();
