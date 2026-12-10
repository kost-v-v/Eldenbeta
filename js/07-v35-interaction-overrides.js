(function(){
 const $=id=>document.getElementById(id);
 const catalogData=kind=>{const direct=window.ELDEN_CATALOG_DATA?.[kind];if(Array.isArray(direct))return direct;const node=$(kind+'Data');try{return JSON.parse(node?.textContent||'[]')}catch(e){return []}};
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 window.closeSheetModal=id=>{const e=$(id);if(e){e.classList.remove('open');e.setAttribute('aria-hidden','true')}};
 function openModal(id){const e=$(id);if(e){e.classList.add('open');e.setAttribute('aria-hidden','false')}}
 window.openRunesModal=function(){const c=char();$('runesModalBalance').textContent=(Number(c.runes)||0).toLocaleString('ru-RU')+' рун';$('runesModalAmount').value=100;openModal('sheetRunesModal')};
 window.applyRuneChange=function(dir){const amount=Math.floor(Number($('runesModalAmount').value)||0),c=char(),bal=Math.max(0,Number(c.runes)||0);if(amount<=0)return;if(dir<0&&amount>bal)return;c.runes=bal+dir*amount;save();renderSheetHero();renderRuneWallet();renderLevelUpPanel();$('runesModalBalance').textContent=c.runes.toLocaleString('ru-RU')+' рун'};
 window.openHealthModal=function(){const c=char();$('healthModalBalance').textContent=`${Number(c.hp)||0} / ${Number(c.maxhp)||1} ОЗ`;$('healthAmount').value=1;$('healthTempAmount').value=Number(c.thp)||0;openModal('sheetHealthModal')};
 window.applyHealthChange=function(mode){const c=char(),n=Math.max(0,Math.floor(Number($('healthAmount').value)||0)),mx=Math.max(1,Number(c.maxhp)||1);if(mode==='heal')c.hp=Math.min(mx,Math.max(0,Number(c.hp)||0)+n);if(mode==='damage'){let dmg=n,temp=Math.max(0,Number(c.thp)||0),used=Math.min(temp,dmg);c.thp=temp-used;dmg-=used;c.hp=Math.max(0,(Number(c.hp)||0)-dmg)}if(mode==='temp')c.thp=Math.max(0,Math.floor(Number($('healthTempAmount').value)||0));if(mode==='clearTemp')c.thp=0;save();renderSheetHero();renderSheet();$('healthModalBalance').textContent=`${Number(c.hp)||0} / ${mx} ОЗ`;};
 document.addEventListener('click',e=>{
  if(e.target.closest('#heroRunes')){e.preventDefault();openRunesModal()}
  const hp=e.target.closest('.hero-hp-details>summary');if(hp){e.preventDefault();e.stopPropagation();openHealthModal()}
  if(e.target.classList.contains('sheet-action-modal')||e.target.id==='sheetHealthModal')closeSheetModal(e.target.id);
 });
 // No extra confirmation dialogs for routine rests, level-ups or spell use.
 window.longRest=function(){const c=char(),b=Number(c.battlePoints)||0,sp=Number(c.spellPoints)||0;c.battlePoints=Number(c.battlePointsMax)||0;c.spellPoints=Number(c.spellPointsMax??calculatedSpellPointMaximum(c))||0;resourceLog(`Продолжительный отдых у благодати: боевые очки ${b} → ${c.battlePoints}; очки заклинаний ${sp} → ${c.spellPoints}.`);save();renderResources();renderSpellPointPool();renderSpells()};
 const oldCast=window.castKnownSpell;
 window.castKnownSpell=function(i){const c=char(),sp=c.spells?.[i];if(!sp)return;const circle=spellCircle(sp),cost=spellPointCost(circle);if(circle>0&&Number(c.spellPoints||0)<cost){const hint=$('spellPointsHint');if(hint)hint.textContent=`Недостаточно очков для «${sp.name}»: требуется ${cost}, доступно ${Number(c.spellPoints)||0}.`;return}if(circle>0){c.spellPoints=Math.max(0,(Number(c.spellPoints)||0)-cost);resourceLog(`Применено «${sp.name}»: −${cost} очков заклинаний.`)}save();renderSpellPointPool();renderSpells()};
 const originalLevelPanel=window.renderLevelUpPanel;
 window.renderLevelUpPanel=function(){originalLevelPanel();const panel=$('levelUpPanel');if(panel&&!$('lowerLevelButton')){const b=document.createElement('button');b.id='lowerLevelButton';b.type='button';b.className='btn secondary';b.textContent='− Понизить уровень';b.onclick=lowerCharacterLevel;panel.appendChild(b)}};
 const oldBuy=window.buyNextLevel;
 window.buyNextLevel=function(){const c=char(),lv=Math.max(1,Math.min(20,Number(c.level)||1));if(lv>=20)return;const cost=nextLevelRuneCost(lv);if(Number(c.runes||0)<cost)return; c.runes=Number(c.runes||0)-cost;c.level=lv+1;save();renderSheet();renderParty();const p=$('levelUpPanel');if(p)p.hidden=false;renderLevelUpPanel()};
 window.lowerCharacterLevel=function(){const c=char(),lv=Math.max(1,Math.min(20,Number(c.level)||1));if(lv<=1)return;const refund=LEVEL_RUNE_THRESHOLDS[lv]-LEVEL_RUNE_THRESHOLDS[lv-1];c.level=lv-1;c.runes=(Number(c.runes)||0)+refund;const maxSpell=calculatedSpellPointMaximum(c);c.spellPointsMax=maxSpell;c.spellPoints=Math.min(Number(c.spellPoints)||0,maxSpell);save();renderSheet();renderParty();const p=$('levelUpPanel');if(p)p.hidden=false;renderLevelUpPanel()};
 // Level control includes both directions.
 // Existing rune count in hero becomes an accessible action.
 const runeLabel=$('heroRunes');if(runeLabel){runeLabel.setAttribute('role','button');runeLabel.setAttribute('tabindex','0');runeLabel.title='Нажми, чтобы начислить или списать руны';runeLabel.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openRunesModal()}})}
 // Ensure legacy spell application never uses browser confirmation/alert for free cantrips.
 // Combat skill and Ash of War actions use the separate battle-point pool.
 function ensureCombatList(){const bp=$('battlePointsValue');if(!bp)return;let root=$('combatAbilitiesList');if(!root){root=document.createElement('div');root.id='combatAbilitiesList';root.innerHTML='<h4 style="margin-top:18px">Боевые способности оружия и пеплы войны</h4><div class="small">Навыки, добавленные из справочников вооружения и пепла войны.</div><div id="combatAbilityRows"></div>' ;bp.closest('.panel').appendChild(root)}}
 window.addCombatAbility=function(item){const c=char();c.combatAbilities=Array.isArray(c.combatAbilities)?c.combatAbilities:[];if(c.combatAbilities.some(x=>x.name===item.name&&x.source===item.source))return;c.combatAbilities.push(item);save();renderCombatAbilities()};
 window.removeCombatAbility=function(i){const c=char();c.combatAbilities.splice(i,1);save();renderCombatAbilities()};
 window.useCombatAbility=function(i){const c=char(),a=c.combatAbilities?.[i];if(!a)return;const cost=Math.max(0,Number(a.cost)||0),now=Math.max(0,Number(c.battlePoints)||0);if(now<cost)return; c.battlePoints=now-cost;resourceLog(`${a.source}: ${a.name} — −${cost} боевых очков.`);save();renderResources();renderCombatAbilities()};
 window.renderCombatAbilities=function(){ensureCombatList();const root=$('combatAbilityRows');if(!root)return;const a=char().combatAbilities||[];root.innerHTML=a.length?a.map((x,i)=>`<div class="combat-ability-row"><div><b>${esc(x.name)}</b><small>${esc(x.source||'Навык оружия')} · ${Number(x.cost)||0} боевых очков</small>${x.description?`<details><summary>Описание</summary><div class="spell-detail">${esc(x.description)}</div></details>`:''}</div><div class="row"><button class="btn" type="button" onclick="useCombatAbility(${i})">Применить</button><button class="btn danger" type="button" onclick="removeCombatAbility(${i})">×</button></div></div>`).join(''):'<p class="muted">Пока нет добавленных боевых способностей.</p>'};
 const oldRenderSheet=window.renderSheet;window.renderSheet=function(){oldRenderSheet();renderCombatAbilities()};
 // Add combat skills from weapon records by extracting the skill title, cost and text from source description.
 window.addWeaponSkillToSheet=function(ix){const a=catalogData('weaponry'),x=a[ix];if(!x)return;const body=x.body||'';const re=/([^\n]+?)\s*\((\d+)\s*ОЗ\)\s*:\s*([\s\S]*?)(?=\n{2,}[А-ЯЁA-Z][^\n]{1,90}\s*\(\d+\s*ОЗ\)\s*:|$)/g;let m,skills=[];while((m=re.exec(body))!==null)skills.push({name:m[1].trim().replace(/[.]+$/,''),cost:Number(m[2]),description:m[3].trim()});if(!skills.length){const costMatch=body.match(/(\d+)\s*ОЗ/);if(costMatch)skills.push({name:x.title,cost:Number(costMatch[1]),description:body.slice(body.indexOf(costMatch[0])+costMatch[0].length).trim()})}if(!skills.length)return;skills.forEach(v=>addCombatAbility({...v,source:'Навык оружия · '+x.title}));};
 window.addAshSkillToSheet=function(ix){const x=catalogData('ash')[ix];if(!x)return;addCombatAbility({name:x.skillName||x.ash,cost:Number(x.skillCost)||0,description:x.skillDescription||'В источнике не найдено отдельное описание навыка.',source:'Пепел войны · '+x.ash})};
 // Catalog filters: add rarity/affinity selectors to the existing full-text book indexes.
 function rarityOf(body){
  const text=String(body||'').split(/\n/).slice(0,5).join(' ').toLocaleLowerCase('ru').replace(/ё/g,'е');
  if(/очень\s+редк/.test(text))return 'Очень редкий';
  if(/различн\w*\s+редк/.test(text))return 'Различная редкость';
  if(/легендарн/.test(text))return 'Легендарный';
  if(/необычн/.test(text))return 'Необычный';
  if(/уникальн/.test(text))return 'Уникальный';
  if(/редк/.test(text))return 'Редкий';
  if(/обычн/.test(text))return 'Обычный';
  return 'Не указана';
 }
 function affinityOf(body){const m=String(body||'').match(/Сродство\s*\n?\s*\(([^)]+)\)/i);return m?m[1].trim():'Не указано'}
 function typeOfArtifact(x){
  const body=String(x.body||'').trim();
  const first=body.split(/\n/)[0].trim().replace(/ё/g,'е');
  const crystalText=(String(x.category||'')+' '+String(x.title||'')+' '+first).toLocaleLowerCase('ru').replace(/ё/g,'е');
  if(crystalText.includes('кристальн')&&crystalText.includes('слез'))return '';
  if(/^доспех\b/i.test(first))return 'Доспех';
  if(/^чудесный\s+предмет\b/i.test(first))return 'Чудесный предмет';
  if(/^оружие\b/i.test(first))return 'Оружие';
  if(/^боеприпас\b/i.test(first))return 'Боеприпасы';
  if(/^расходуемый\s+предмет\b/i.test(first))return 'Расходуемый предмет';
  if(/^набор\b/i.test(first))return 'Набор';
  if(/^инструмент\b/i.test(first))return 'Инструмент';
  return x.category||'';
 }
 const rarityOrder=['Обычный','Необычный','Редкий','Очень редкий','Легендарный','Уникальный','Различная редкость','Не указана'];
 function orderedRarities(data){const present=new Set(data.map(x=>rarityOf(x.body)));return rarityOrder.filter(x=>present.has(x));}
 function installFilters(id,kind){
  const root=$(id+'Index');if(!root||root.querySelector('.v35-catalog-filters'))return;
  const tools=root.querySelector('.db-tools');if(!tools)return;
  const data=catalogData(id);if(!data.length)return;
  const row=document.createElement('div');row.className='catalog-filter-row v35-catalog-filters';
  let options=kind==='weapon'?
   [['rarity','Редкость',['Все редкости',...orderedRarities(data)]],['affinity','Сродство',['Все сродства',...Array.from(new Set(data.map(x=>affinityOf(x.body)))).sort((a,b)=>a.localeCompare(b,'ru'))]]]:
   [['rarity','Редкость',['Все редкости',...orderedRarities(data)]],['type','Тип предмета',['Все типы',...Array.from(new Set(data.map(typeOfArtifact).filter(Boolean))).sort((a,b)=>a.localeCompare(b,'ru'))]]];
  row.innerHTML=options.map(([key,label,vals])=>`<label>${label}<select data-v35-filter="${key}">${vals.map((v,i)=>`<option value="${i===0?'all':esc(v)}">${esc(v)}</option>`).join('')}</select></label>`).join('');
  tools.insertAdjacentElement('afterend',row);
  const render=()=>{
   const q=(root.querySelector('[data-index-search]')?.value||'').toLocaleLowerCase('ru');
   const f=root.querySelector('[data-v35-filter="rarity"]')?.value||'all';
   const second=root.querySelector('[data-v35-filter="'+(kind==='weapon'?'affinity':'type')+'"]')?.value||'all';
   const arr=data.filter(x=>String(x.title||'').toLocaleLowerCase('ru').replace(/ё/g,'е').includes(q.trim().replace(/ё/g,'е'))&&(f==='all'||rarityOf(x.body)===f)&&(second==='all'||(kind==='weapon'?affinityOf(x.body):typeOfArtifact(x))===second));
   const sort=root.querySelector('[data-index-sort]')?.value||'title';
   arr.sort((a,b)=>sort==='page'?(Number(a.page)||0)-(Number(b.page)||0):String(a.title||'').localeCompare(String(b.title||''),'ru'));
   const results=$(id+'Results');if(!results)return;
   results.innerHTML=arr.length?arr.map(x=>{
    const ix=data.indexOf(x),type=kind==='weapon'?(x.category||'Особое оружие'):(typeOfArtifact(x)||x.category||'');
    const meta=`<span class="db-tag">${esc(type)}</span><span class="db-tag">${esc(rarityOf(x.body))}</span>${kind==='weapon'?`<span class="db-tag">Сродство: ${esc(affinityOf(x.body))}</span>`:''}`;
    let add=`<div class="catalog-actions"><button class="btn" onclick="addCatalogItem('${kind==='weapon'?'weaponry':'artifact'}',${ix})">＋ Добавить персонажу</button>`;
    if(kind==='weapon')add+=` <button class="btn secondary" onclick="addWeaponSkillToSheet(${ix})">＋ Добавить навык в лист</button>`;
    add+='</div>';
    const body=String(x.body||'').split(/\n\n+/).map(p=>`<p>${esc(p).replace(/\n/g,'<br>')}</p>`).join('');
    return `<details class="db-entry"><summary><div><div class="db-entry-title">${esc(x.title)}</div><div class="db-entry-meta">${meta}</div></div></summary><div class="db-entry-body">${body}</div>${add}</details>`;
   }).join(''):'<div class="db-empty">По выбранным фильтрам ничего не найдено.</div>';
  };
  root.querySelector('[data-index-search]').addEventListener('input',render);root.querySelector('[data-index-sort]')?.addEventListener('change',render);row.querySelectorAll('select').forEach(x=>x.addEventListener('change',render));render();
 }
 // Add "add Ash skill" to full Ashes catalog's add-to-sheet controls.
 function enhanceAshCatalog(){const root=$('ashIndex');if(!root)return;const data=catalogData('ash');if(!data.length)return;const results=$('ashResults');if(!results||results.dataset.v35)return;results.dataset.v35='1';const enhance=()=>{results.querySelectorAll('.catalog-actions').forEach((box)=>{const btn=box.querySelector('button[onclick^="addCatalogItem"]');if(!btn||box.querySelector('.v35-add-ash-skill'))return;const m=btn.getAttribute('onclick').match(/addCatalogItem\('ash',(\d+)\)/);if(!m)return;const b=document.createElement('button');b.className='btn secondary v35-add-ash-skill';b.textContent='＋ Добавить навык в боевые способности';b.onclick=()=>addAshSkillToSheet(Number(m[1]));box.appendChild(b)})};const observer=new MutationObserver(enhance);observer.observe(results,{childList:true,subtree:true});enhance();}
 installFilters('weaponry','weapon');installFilters('artifact','artifact');ensureCombatList();renderCombatAbilities();
 // Existing spell cast buttons should be immediate; no confirmation popups.
})();
