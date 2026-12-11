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
function formatSpellDescription(raw,meta={}){
  let value=String(raw??'').replace(/\r\n?/g,'\n').trim();
  // Remove catalog metadata duplicated in the popup facts, including inline prefixes.
  value=value.replace(/^\s*(?:заговор-молитва|заговор|ритуал|заклинание)(?:\s*\([^)]*\))?\s*(?=(?:время накладывания|время|дистанция|компоненты|длительность|урон)\s*:)/i,'');
  const fields=[
    ['Время накладывания',meta.time],['Время',meta.time],['Дистанция',meta.range],
    ['Компоненты',meta.components],['Длительность',meta.duration],['Урон',meta.damage]
  ].filter(([,v])=>v&&v!=='—').sort((a,b)=>String(b[1]).length-String(a[1]).length);
  let changed=true;
  while(changed){
    changed=false;
    value=value.replace(/^\s+/,'');
    for(const [label,expected] of fields){
      const escaped=label.replace(/[.*+?^$()|[\]\\]/g,'\\function formatSpellDescription(raw){
  let value=String(raw??'').replace(/\r\n?/g,'\n').trim();
  const metadata=/^\s*(?:время накладывания|время|дистанция|компоненты|длительность|урон|атака\s*\/\s*спасбросок)\s*:/i;
  const lines=value.split('\n');
  while(lines.length&&(!lines[0].trim()||metadata.test(lines[0])||/^\s*(?:заговор-молитва|ритуал|заклинание)\b/i.test(lines[0])))lines.shift();
  value=lines.join('\n').replace(/([а-яё])-[ \t]*\n[ \t]*([а-яё])/giu,'$1$2');
  return value.split(/\n[ \t]*\n+/).map(p=>p.replace(/[ \t]*\n[ \t]*/g,' ').trim()).filter(Boolean).map(p=>'<p>'+esc(p)+'</p>').join('');
}');
      const match=value.match(new RegExp('^'+escaped+'\\s*:\\s*','i'));
      if(!match)continue;
      const rest=value.slice(match[0].length),expectedText=String(expected).trim();
      if(rest.slice(0,expectedText.length).toLocaleLowerCase('ru')===expectedText.toLocaleLowerCase('ru')){
        value=rest.slice(expectedText.length).replace(/^\s+/,'');
        changed=true;break;
      }
    }
  }
  value=value.replace(/([а-яё])-[ \t]*\n[ \t]*([а-яё])/giu,'$1$2');
  return value.split(/\n[ \t]*\n+/).map(p=>p.replace(/[ \t]*\n[ \t]*/g,' ').trim()).filter(Boolean).map(p=>'<p>'+esc(p)+'</p>').join('');
}
function renderCards(){
 const c=current(),root=$('spellList');if(!c||!root||!Array.isArray(c.spells))return;
 const catalog=Array.isArray(window.SPELL_CATALOG)?window.SPELL_CATALOG:[];
 const circle=s=>typeof window.spellCircle==='function'?Math.max(0,Number(window.spellCircle(s))||0):(/заговор|^0/i.test(String(s.circle??s.level??''))?0:Number((String(s.circle??s.level??'').match(/[1-9]/)||[])[0]||0));
 const max=Array.isArray(c.spellSlotsMax)?c.spellSlotsMax:Array(9).fill(0),used=Array.isArray(c.spellSlotsUsed)?c.spellSlotsUsed:Array(9).fill(0),groups=new Map();
 c.spells.forEach((sp,i)=>{const lv=circle(sp);if(!groups.has(lv))groups.set(lv,[]);groups.get(lv).push({sp,i})});
 for(let i=0;i<9;i++)if(Number(max[i])>0&&!groups.has(i+1))groups.set(i+1,[]);
 root.innerHTML=[...groups.keys()].sort((a,b)=>a-b).map(lv=>{
  const total=Number(max[lv-1])||0,spent=Math.max(0,Math.min(total,Number(used[lv-1])||0)),free=total-spent;
  const pips=total?'<div class="lss-slot-pips" role="group" aria-label="Ячейки '+lv+' круга"><span class="lss-slot-count">'+free+' / '+total+'</span>'+Array.from({length:Math.min(20,total)},(_,j)=>'<button type="button" class="lss-slot-pip '+(j<free?'ready':'spent')+'" data-slot-toggle="'+lv+'" data-slot-index="'+j+'" aria-pressed="'+(j<free?'false':'true')+'" aria-label="'+(j<free?'Потратить':'Восстановить')+' ячейку '+lv+' круга"></button>').join('')+'</div>':'';
  return '<section class="lss-spell-group"><div class="lss-spell-level"><b>'+(lv===0?'Заговоры':lv+'-й уровень')+'</b>'+pips+'</div>'+groups.get(lv).map(({sp,i})=>{
   const source=catalog.find(x=>x.name===sp.name)||{},desc=sp.description||sp.full||source.full||source.description||'',damage=damageInfo(sp,source),time=sp.casting||source.casting||sp.time||'—',range=sp.range||source.range||'—',attack=sp.attack||sp.save||source.attack||'—',components=sp.components||source.components||'—',meta=[sp.school||source.school,sp.type||source.type].filter(Boolean).join(' · '),damageText=damage.map(x=>x.dice+(x.type?' '+x.type:'')).join(' · ')||'—';
   const info=[['Время накладывания',time],['Дистанция',range],['Урон',damageText],['Компоненты',components]];
   const mobileTags=[sp.type||source.type,lv===0?'Заговор':lv+' уровень',sp.school||source.school,lv===0?'Бесплатно':'Ячейка '+lv+'+',sp.source||source.source].filter(Boolean);
   return '<article class="lss-spell-card" data-open-spell="'+i+'" tabindex="0" role="button" aria-label="Открыть сведения о заклинании '+esc(sp.name||'Без названия')+'"><div class="lss-spell-main"><div class="lss-spell-title">'+esc(sp.name||'Без названия')+'</div><div class="lss-spell-sub">'+(lv===0?'ЗАГОВОР':lv+'-Й УРОВЕНЬ')+(meta?' · '+esc(meta):'')+'</div><div class="lss-spell-mobile-tags">'+mobileTags.map(tag=>'<span class="lss-spell-mobile-tag">'+esc(tag)+'</span>').join('')+'</div></div><div class="lss-spell-actions"><span>'+(lv===0?'Бесплатно':'Ячейка '+lv+'+')+'</span><button class="lss-spell-cast" type="button" data-cast-spell="'+i+'" aria-label="Применить '+esc(sp.name)+'">✦</button></div><div class="lss-spell-facts">'+info.map(([label,value])=>'<span class="lss-spell-fact"><small>'+label+'</small><b>'+esc(value)+'</b></span>').join('')+'</div>'+(attack!=='—'?'<div class="lss-spell-attack"><small>Атака / спасбросок</small><b>'+esc(attack)+'</b></div>':'')+'</article>';
  }).join('')+'</section>'
 }).join('')||'<p class="muted">Заклинания не добавлены.</p>';
 root.dataset.lss24='1';
 if(!root.dataset.lss24Bound){root.dataset.lss24Bound='1';root.addEventListener('click',e=>{
  const cast=e.target.closest('[data-cast-spell]');if(cast){e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();window.castKnownSpell?.(Number(cast.dataset.castSpell));return}
  const pip=e.target.closest('button[data-slot-toggle]');if(pip){e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();const ch=current(),lv=Number(pip.dataset.slotToggle)-1,idx=Number(pip.dataset.slotIndex);if(!ch||lv<0||lv>8||!Number.isInteger(idx))return;ch.spellSlotsUsed=Array.isArray(ch.spellSlotsUsed)?ch.spellSlotsUsed:Array(9).fill(0);const mx=Math.max(0,Number(ch.spellSlotsMax?.[lv])||0),usedNow=Math.max(0,Math.min(mx,Number(ch.spellSlotsUsed[lv])||0)),available=mx-usedNow;if(idx<available)ch.spellSlotsUsed[lv]=Math.min(mx,usedNow+1);else if(idx<mx)ch.spellSlotsUsed[lv]=Math.max(0,usedNow-1);else return;window.save?.();window.renderSpells?.();return}
  const card=e.target.closest('[data-open-spell]');if(card&&root.contains(card)){openSpellPopup(Number(card.dataset.openSpell))}
 },true)}
 if(!root.dataset.lss24Keys){root.dataset.lss24Keys='1';root.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches('[data-open-spell]')){e.preventDefault();openSpellPopup(Number(e.target.dataset.openSpell))}})}
 const legacy=$('spellSlotsPanel');if(legacy)legacy.hidden=true;
}
function openSpellPopup(index){
 const c=current();if(!c||!Array.isArray(c.spells)||!c.spells[index])return;
 const sp=c.spells[index],catalog=Array.isArray(window.SPELL_CATALOG)?window.SPELL_CATALOG:[],source=catalog.find(x=>x.name===sp.name)||{},lv=typeof window.spellCircle==='function'?Math.max(0,Number(window.spellCircle(sp))||0):Math.max(0,Number((String(sp.circle??sp.level??'').match(/[1-9]/)||[])[0]||0));
 const desc=sp.description||sp.full||source.full||source.description||'Описание для этого заклинания пока не добавлено.',damage=damageInfo(sp,source),time=sp.casting||source.casting||sp.time||'—',range=sp.range||source.range||'—',components=sp.components||source.components||'—',duration=sp.duration||source.duration||'—';
 let modal=$('lssSpellInfoModal');if(!modal){modal=document.createElement('div');modal.id='lssSpellInfoModal';modal.className='lss-spell-modal';modal.innerHTML='<div class="lss-spell-modal-backdrop" data-close-spell></div><section class="lss-spell-modal-panel" role="dialog" aria-modal="true" aria-labelledby="lssSpellModalTitle"><button type="button" class="lss-spell-modal-close" data-close-spell aria-label="Закрыть">×</button><div class="lss-spell-modal-level"></div><h2 id="lssSpellModalTitle"></h2><div class="lss-spell-modal-facts"></div><div class="lss-spell-modal-description"></div></section>';document.body.appendChild(modal);modal.addEventListener('click',e=>{if(e.target.closest('[data-close-spell]'))closeSpellPopup()});modal.addEventListener('keydown',e=>{if(e.key==='Escape')closeSpellPopup()})}
 modal.querySelector('.lss-spell-modal-level').textContent=lv===0?'ЗАГОВОР':lv+'-Й УРОВЕНЬ';
 modal.querySelector('#lssSpellModalTitle').textContent=sp.name||'Без названия';
 const facts=[['Время накладывания',time],['Дистанция',range],['Длительность',duration],['Урон',damage.map(x=>x.dice+(x.type?' '+x.type:'')).join(' · ')||'—'],['Компоненты',components]];
 modal.querySelector('.lss-spell-modal-facts').innerHTML=facts.map(([k,v])=>'<div><small>'+esc(k)+'</small><b>'+esc(v)+'</b></div>').join('');
 modal.querySelector('.lss-spell-modal-description').innerHTML=formatSpellDescription(desc,{time,range,components,duration,damage:damage.map(x=>x.dice+(x.type?' '+x.type:'')).join(' · ')});
 modal.classList.add('is-open');document.body.classList.add('lss-spell-modal-open');modal.querySelector('.lss-spell-modal-close').focus();
}
function closeSpellPopup(){const modal=$('lssSpellInfoModal');if(!modal)return;modal.classList.remove('is-open');document.body.classList.remove('lss-spell-modal-open')}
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
 .lss-spell-columns{display:none!important}
 .lss-spell-level{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:0 4px 8px;border-bottom:1px solid var(--line);font-size:16px}
 .lss-slot-pips{display:flex;align-items:center;justify-content:flex-end;gap:2px;flex-wrap:wrap;min-width:0}
 .lss-slot-count{display:inline-flex;align-items:center;justify-content:center;min-width:36px;height:28px;margin-right:3px;padding:0 5px;border:1px solid #806b43;border-radius:7px;color:var(--gold2);font-size:11px;font-weight:700;font-variant-numeric:tabular-nums}
 .lss-slot-pip{appearance:none;-webkit-appearance:none;display:inline-flex;align-items:center;justify-content:center;flex:0 0 34px;width:34px!important;min-width:34px!important;height:38px!important;min-height:38px!important;margin:0;padding:0;border:0;border-radius:8px;background:transparent;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
 .lss-slot-pip:before{content:"";display:block;width:14px;height:14px;border:1.5px solid #a58a55;border-radius:50%;background:transparent;pointer-events:none}
 .lss-slot-pip.ready:before{background:#b49a63;box-shadow:0 0 5px #b49a6355}.lss-slot-pip.spent:before{opacity:.75}
 .lss-spell-card{display:grid!important;grid-template-columns:minmax(0,1fr) 46px!important;grid-template-rows:auto auto;align-items:center;gap:8px 12px!important;width:100%;min-width:0;box-sizing:border-box;margin:8px 0!important;padding:12px 14px!important;border:1px solid #75613c66;border-radius:9px;background:linear-gradient(105deg,#29251d,#1d1b17);color:var(--text);cursor:pointer;transition:border-color .15s,background .15s}
 .lss-spell-card:hover{border-color:#b49a6388;background:linear-gradient(105deg,#302a1f,#211e18)}.lss-spell-card:focus-visible{outline:2px solid var(--gold2);outline-offset:2px}
 .lss-spell-main{grid-column:1;grid-row:1;min-width:0}.lss-spell-title{font-weight:750;font-size:15px;line-height:1.25;overflow-wrap:anywhere}.lss-spell-sub{margin-top:4px;font-size:10px;color:var(--muted)}
 .lss-spell-actions{grid-column:2;grid-row:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;min-width:0;width:46px;box-sizing:border-box;font-size:10px;color:var(--gold2);white-space:nowrap}
 .lss-spell-actions>span{font-size:10px;white-space:nowrap;color:var(--gold2)}
 .lss-spell-cast{display:inline-flex!important;align-items:center;justify-content:center;width:38px!important;min-width:38px!important;height:38px!important;max-width:38px;padding:0!important;box-sizing:border-box;border:1px solid var(--gold2);border-radius:8px;background:#342b1d;color:#f1dfb8;font-size:17px;font-weight:700;line-height:1;cursor:pointer}
 .lss-spell-facts{grid-column:1/-1!important;grid-row:2;display:grid!important;grid-template-columns:1fr 1.2fr 1fr 1fr!important;gap:8px!important;width:100%;min-width:0;box-sizing:border-box;text-align:left;padding:8px 0 0!important;border-top:1px solid #75613c33}
 .lss-spell-fact{display:flex!important;flex-direction:column;align-items:flex-start;gap:3px;min-width:0;padding:0 4px!important;overflow-wrap:anywhere;line-height:1.25}
 .lss-spell-fact small,.lss-spell-attack small{font-size:9px;font-weight:600;letter-spacing:.04em;text-transform:uppercase;color:var(--muted)}
 .lss-spell-fact b,.lss-spell-attack b{font-size:12px;font-weight:700;color:var(--text);overflow-wrap:anywhere}
 .lss-spell-attack{grid-column:1/-1;display:flex;align-items:center;gap:8px;padding:2px 4px 0}
 .lss-spell-mobile-tags{display:none}
 .lss-spell-mobile-tag{font-size:10px;line-height:1.4;padding:3px 7px;border-radius:4px;background:rgba(190,151,84,.12);border:1px solid rgba(190,151,84,.22);color:#c9ad79}
 .lss-spell-modal{display:none;position:fixed;inset:0;z-index:99999;align-items:center;justify-content:center;padding:18px;box-sizing:border-box}
 .lss-spell-modal.is-open{display:flex}.lss-spell-modal-backdrop{position:absolute;inset:0;background:#080705d9;backdrop-filter:blur(4px)}
 .lss-spell-modal-panel{position:relative;z-index:1;display:flex;flex-direction:column;align-items:stretch;width:min(820px,calc(100vw - 48px));min-width:0;max-width:100%;max-height:min(86vh,820px);overflow-x:hidden;overflow-y:auto;overscroll-behavior:contain;padding:18px 22px 22px;box-sizing:border-box;border:1px solid #9a804e;border-radius:12px;background:linear-gradient(145deg,#29251d,#17140f);box-shadow:0 18px 70px #000b;color:var(--text)}
 .lss-spell-modal-close{position:absolute;top:10px;right:12px;width:34px;height:34px;border:1px solid #806b43;border-radius:8px;background:#342b1d;color:#f1dfb8;font-size:23px;line-height:1;cursor:pointer}
 .lss-spell-modal-level{margin:0 42px 6px 0;font-size:10px;letter-spacing:.06em;color:var(--gold2);font-weight:700}
 .lss-spell-modal-panel h2{margin:0 42px 12px 0;font-size:21px;line-height:1.25}
 .lss-spell-modal-facts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px;margin-bottom:10px}
 .lss-spell-modal-facts>div{display:flex;flex-direction:column;gap:4px;min-width:0;padding:9px 10px;border:1px solid #75613c55;border-radius:7px;background:#ffffff05}
 .lss-spell-modal-facts small{font-size:9px;text-transform:uppercase;letter-spacing:.04em;color:var(--muted)}
 .lss-spell-modal-facts b{font-size:12px;overflow-wrap:anywhere}
 .lss-spell-modal-description{display:block;flex:0 0 auto;width:100%;min-width:0;max-width:100%;box-sizing:border-box;margin:0;padding:11px 0 0;border-top:1px solid #75613c66;font-size:14px;line-height:1.58;text-align:left!important;text-align-last:auto!important;white-space:normal;overflow-wrap:break-word;word-break:normal;hyphens:none;overflow:visible}.lss-spell-modal-description p{margin:0 0 10px;padding:0;text-align:left!important;text-align-last:auto!important;white-space:normal;word-spacing:normal;letter-spacing:normal}.lss-spell-modal-description p:last-child{margin-bottom:0}
 body.lss-spell-modal-open{overflow:hidden}
 @media(min-width:900px){.lss-spell-card{grid-template-columns:minmax(240px,1.25fr) minmax(0,2.75fr) 46px!important;grid-template-rows:auto!important;gap:12px!important;padding:12px 16px!important}.lss-spell-main{grid-column:1;grid-row:1;align-self:center}.lss-spell-actions{grid-column:3;grid-row:1}.lss-spell-facts{grid-column:2!important;grid-row:1;align-self:center;border:0;border-left:1px solid #75613c33;padding:0 12px!important;grid-template-columns:1fr 1.3fr 1fr 1fr!important}.lss-spell-attack{grid-column:2;grid-row:2;border-left:1px solid #75613c33;margin-left:12px;padding-left:12px}}
 @media(max-width:700px){#tab-spells #spellList .lss-spell-card{grid-template-columns:minmax(0,1fr) 38px!important;grid-template-rows:auto auto;gap:10px!important;padding:13px 12px!important;border-radius:7px;background:linear-gradient(145deg,#201d16,#11110e)}#tab-spells #spellList .lss-spell-title{font-family:Georgia,serif;font-size:17px;line-height:1.35;color:var(--gold2)}#tab-spells #spellList .lss-spell-sub{display:none}#tab-spells #spellList .lss-spell-mobile-tags{display:flex;flex-wrap:wrap;gap:5px;margin-top:8px}#tab-spells #spellList .lss-spell-actions{grid-column:2;grid-row:1;align-self:start;width:38px}#tab-spells #spellList .lss-spell-actions>span{display:none}#tab-spells #spellList .lss-spell-cast{width:36px!important;min-width:36px!important;height:36px!important;max-width:36px}#tab-spells #spellList .lss-spell-facts{grid-column:1/-1!important;grid-row:2;grid-template-columns:1fr!important;gap:9px!important;margin:0;padding:11px 0 0!important;border-top:1px solid rgba(173,139,82,.2)}#tab-spells #spellList .lss-spell-fact{gap:4px;padding:0 2px!important}#tab-spells #spellList .lss-spell-fact small{font-size:9px}#tab-spells #spellList .lss-spell-fact b{font-size:13px;font-weight:600;color:#eee2ca;line-height:1.45}#tab-spells #spellList .lss-spell-attack{grid-column:1/-1;margin:0;padding:8px 2px 0;border-top:1px solid rgba(173,139,82,.12);font-size:12px}.lss-spell-modal{padding:10px;align-items:flex-start}.lss-spell-modal-panel{width:100%;padding:16px 15px 18px;max-height:calc(100vh - 20px)}.lss-spell-modal-facts{gap:7px;margin-bottom:10px}.lss-spell-modal-description{font-size:14px;line-height:1.58;padding-top:11px}.lss-spell-modal-description p{margin-bottom:9px}.lss-spell-modal-panel h2{font-size:18px}.lss-spell-modal-description{font-size:14px;line-height:1.58;white-space:normal;overflow-wrap:break-word;word-break:normal}}
 `;document.head.appendChild(st)
}
const oldHero=window.renderSheetHero;if(typeof oldHero==='function')window.renderSheetHero=function(){const r=oldHero.apply(this,arguments);renderAvatar();return r};
(window.eldenbetaSheetRenderCallbacks||(window.eldenbetaSheetRenderCallbacks=[])).push(()=>{renderAvatar();renderCards()});
const oldSpells=window.renderSpells;if(typeof oldSpells==='function')window.renderSpells=function(){const r=oldSpells.apply(this,arguments);renderCards();return r};
// openChar already runs the full render chain; avatar and spell cards refresh through renderSheet.
styles();if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>{renderAvatar();renderCards()},{once:true});else{renderAvatar();renderCards()}
})();
