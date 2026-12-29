/* v36: Bestiary card rebuild, Russian stat-block parsing, master-only access and HP cap. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const escHtml = value => String(value ?? '').replace(/[&<>"']/g, ch => ({
    '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
  }[ch]));
  const clampCharacterHP = c => {
    if (!c || typeof c !== 'object') return;
    const max = Math.max(1, Math.floor(Number(c.maxhp) || 1));
    c.maxhp = max;
    c.hp = Math.max(0, Math.min(max, Math.floor(Number(c.hp) || 0)));
  };

  // Enforce the invariant at the persistence boundary, not only in the visible inputs.
  const originalSave = window.save;
  if (typeof originalSave === 'function' && !originalSave.__eldenbetaHpGuard) {
    const guardedSave = function () {
      if (Array.isArray(data?.chars)) data.chars.forEach(clampCharacterHP);
      return originalSave.apply(this, arguments);
    };
    guardedSave.__eldenbetaHpGuard = true;
    window.save = guardedSave;
  }
  const hpNow = $('c-hp'), hpMax = $('c-maxhp');
  if (hpNow) {
    hpNow.setAttribute('min','0');
    hpNow.addEventListener('input', () => {
      const c = typeof char === 'function' ? char() : null;
      if (!c) return;
      clampCharacterHP(c);
      const n = Math.max(0, Math.min(c.maxhp, Math.floor(Number(hpNow.value) || 0)));
      c.hp = n;
      hpNow.value = String(n);
      if (typeof save === 'function') save();
      if (typeof updateDerived === 'function') updateDerived();
      if (typeof renderParty === 'function') renderParty();
    });
  }
  if (hpMax) {
    hpMax.setAttribute('min','1');
    hpMax.addEventListener('input', () => {
      const c = typeof char === 'function' ? char() : null;
      if (!c) return;
      const n = Math.max(1, Math.floor(Number(hpMax.value) || 1));
      c.maxhp = n;
      clampCharacterHP(c);
      if (hpNow) hpNow.value = String(c.hp);
      if (typeof save === 'function') save();
      if (typeof updateDerived === 'function') updateDerived();
      if (typeof renderParty === 'function') renderParty();
    });
  }

  const sectionNames = new Map([
    ['особенности','Особенности'],['traits','Особенности'],
    ['действия','Действия'],['actions','Действия'],
    ['бонусные действия','Бонусные действия'],['bonus actions','Бонусные действия'],
    ['реакции','Реакции'],['reactions','Реакции'],
    ['легендарные действия','Легендарные действия'],['legendary actions','Легендарные действия'],
    ['действия логова','Действия логова'],['lair actions','Действия логова'],
    ['мифические действия','Мифические действия'],['mythic actions','Мифические действия']
  ]);
  const abilityHeader = /^(?:(?:STR|DEX|CON|INT|WIS|CHA)\s+){5}(?:STR|DEX|CON|INT|WIS|CHA)$/i;
  const abilityHeaderRu = /^(?:(?:СИЛ|ЛОВ|ТЕЛ|ИНТ|МДР|ХАР)\s+){5}(?:СИЛ|ЛОВ|ТЕЛ|ИНТ|МДР|ХАР)$/i;
  const abilityValue = /^\d{1,2}\s*\([+-]\d{1,2}\)$/;

  function translate(value) {
    let s = String(value ?? '').trim();
    if (typeof window.beastTranslate === 'function') s = window.beastTranslate(s);
    return s
      .replace(/\bLegendary Actions\b/gi,'Легендарные действия')
      .replace(/\bLair Actions\b/gi,'Действия логова')
      .replace(/\bMythic Actions\b/gi,'Мифические действия')
      .replace(/\bBonus Actions\b/gi,'Бонусные действия')
      .replace(/\bActions\b/gi,'Действия')
      .replace(/\bReactions\b/gi,'Реакции')
      .replace(/\bTraits\b/gi,'Особенности')
      .replace(/\bInitiative\b/gi,'Инициатива')
      .replace(/\bFly\b/gi,'Полёт')
      .replace(/\bSwim\b/gi,'Плавание')
      .replace(/\bClimb\b/gi,'Лазание')
      .replace(/\bWalk\b/gi,'Ходьба')
      .replace(/\bft\.?\b/gi,'фут.')
      .replace(/\bXP\b/g,'опыта');
  }
  const RU_WORDS = [
    [/\bArmor Class\b/gi,'Класс доспеха'],[/\bHit Points?\b/gi,'Хиты'],[/\bSpeed\b/gi,'Скорость'],
    [/\bSTR\b/g,'СИЛ'],[/\bDEX\b/g,'ЛОВ'],[/\bCON\b/g,'ТЕЛ'],[/\bINT\b/g,'ИНТ'],[/\bWIS\b/g,'МДР'],[/\bCHA\b/g,'ХАР'],
    [/\bSaving Throws?\b/gi,'Спасброски'],[/\bSkills\b/gi,'Навыки'],[/\bDamage Vulnerabilities\b/gi,'Уязвимость к урону'],
    [/\bDamage Resistances\b/gi,'Сопротивление урону'],[/\bDamage Immunities\b/gi,'Иммунитет к урону'],
    [/\bCondition Immunities\b/gi,'Иммунитет к состояниям'],[/\bSenses\b/gi,'Чувства'],[/\bLanguages\b/gi,'Языки'],
    [/\bChallenge\b/gi,'Опасность'],[/\bProficiency Bonus\b/gi,'Бонус мастерства'],
    [/\bTraits\b/gi,'Особенности'],[/\bActions\b/gi,'Действия'],[/\bBonus Actions\b/gi,'Бонусные действия'],
    [/\bReactions\b/gi,'Реакции'],[/\bLegendary Actions\b/gi,'Легендарные действия'],[/\bLair Actions\b/gi,'Действия логова'],
    [/\bMythic Actions\b/gi,'Мифические действия'],[/\bMultiattack\b/gi,'Мультиатака'],
    [/\bMelee Weapon Attack\b/gi,'Рукопашная атака оружием'],[/\bRanged Weapon Attack\b/gi,'Дальнобойная атака оружием'],
    [/\bMelee Spell Attack\b/gi,'Рукопашная атака заклинанием'],[/\bRanged Spell Attack\b/gi,'Дальнобойная атака заклинанием'],
    [/\bto hit\b/gi,'к попаданию'],[/\breach\b/gi,'досягаемость'],[/\bHit:\s*/gi,'Попадание: '],
    [/\bMiss:\s*/gi,'Промах: '],[/\bTarget\b/g,'цель'],[/\bone target\b/gi,'одна цель'],
    [/\bEach creature\b/gi,'Каждое существо'],[/\bEach target\b/gi,'Каждая цель'],
    [/\bcreature\b/gi,'существо'],[/\bcreatures\b/gi,'существа'],[/\btarget\b/gi,'цель'],
    [/\bslashing damage\b/gi,'рубящего урона'],[/\bpiercing damage\b/gi,'колющего урона'],
    [/\bbludgeoning damage\b/gi,'дробящего урона'],[/\bfire damage\b/gi,'урона огнём'],
    [/\bcold damage\b/gi,'урона холодом'],[/\blightning damage\b/gi,'урона электричеством'],
    [/\bthunder damage\b/gi,'урона звуком'],[/\bpoison damage\b/gi,'урона ядом'],
    [/\bnecrotic damage\b/gi,'некротического урона'],[/\bradiant damage\b/gi,'урона излучением'],
    [/\bpsychic damage\b/gi,'психического урона'],[/\bforce damage\b/gi,'урона силовым полем'],
    [/\bStrength saving throw\b/gi,'спасбросок Силы'],[/\bDexterity saving throw\b/gi,'спасбросок Ловкости'],
    [/\bConstitution saving throw\b/gi,'спасбросок Телосложения'],[/\bIntelligence saving throw\b/gi,'спасбросок Интеллекта'],
    [/\bWisdom saving throw\b/gi,'спасбросок Мудрости'],[/\bCharisma saving throw\b/gi,'спасбросок Харизмы'],
    [/\bsuccessful save\b/gi,'при успешном спасброске'],[/\bsaving throw\b/gi,'спасбросок'],
    [/\bhalf as much damage\b/gi,'половину этого урона'],[/\bhalf damage\b/gi,'половину урона'],
    [/\bon a failed save\b/gi,'при провале спасброска'],[/\bon a successful save\b/gi,'при успехе спасброска'],
    [/\buntil the end of its next turn\b/gi,'до конца следующего хода этого существа'],
    [/\bat the start of its turn\b/gi,'в начале своего хода'],[/\bat the end of its turn\b/gi,'в конце своего хода'],
    [/\bthe target is grappled\b/gi,'цель становится схваченной'],[/\bis frightened\b/gi,'испугано'],
    [/\bis poisoned\b/gi,'отравлено'],[/\bis restrained\b/gi,'опутано'],[/\bis prone\b/gi,'сбито с ног'],
    [/\badvantage\b/gi,'преимущество'],[/\bdisadvantage\b/gi,'помеху'],
    [/\bmagical\b/gi,'магический'],[/\bnonmagical\b/gi,'немагический'],[/\bweapon attacks\b/gi,'атаки оружием'],
    [/\battack roll\b/gi,'бросок атаки'],[/\bmelee attack\b/gi,'рукопашная атака'],
    [/\branged attack\b/gi,'дальнобойная атака'],[/\bbonus action\b/gi,'бонусное действие'],
    [/\breaction\b/gi,'реакция'],[/\blegendary action\b/gi,'легендарное действие'],
    [/\bshort rest\b/gi,'короткий отдых'],[/\blong rest\b/gi,'продолжительный отдых'],
    [/\bwalk\b/gi,'ходьба'],[/\bfly\b/gi,'полёт'],[/\bswim\b/gi,'плавание'],[/\bclimb\b/gi,'лазание'],
    [/\bft\.?\b/gi,'фт.'],[/\bfeet\b/gi,'футов'],[/\bfoot\b/gi,'фут'],[/\bXP\b/g,'опыта'],
    [/\bmedium\b/gi,'средний'],[/\blarge\b/gi,'большой'],[/\bhuge\b/gi,'огромный'],[/\bgargantuan\b/gi,'исполинский'],
    [/\bsmall\b/gi,'маленький'],[/\btiny\b/gi,'крошечный'],[/\bhumanoid\b/gi,'гуманоид'],
    [/\bconstruct\b/gi,'конструкт'],[/\baberration\b/gi,'аберрация'],[/\bfey\b/gi,'фея'],
    [/\bundead\b/gi,'нежить'],[/\bbeast\b/gi,'зверь'],[/\bmonstrosity\b/gi,'чудовище'],
    [/\bdragon\b/gi,'дракон'],[/\bfiend\b/gi,'исчадие'],[/\bcelestial\b/gi,'небожитель'],
    [/\bgiant\b/gi,'великан'],[/\bplant\b/gi,'растение'],[/\belemental\b/gi,'элементаль'],
    [/\blawful evil\b/gi,'законно-злой'],[/\bneutral evil\b/gi,'нейтрально-злой'],
    [/\bchaotic evil\b/gi,'хаотично-злой'],[/\blawful good\b/gi,'законно-добрый'],
    [/\bneutral good\b/gi,'нейтрально-добрый'],[/\bchaotic good\b/gi,'хаотично-добрый'],
    [/\blawful neutral\b/gi,'законно-нейтральный'],[/\bchaotic neutral\b/gi,'хаотично-нейтральный'],
    [/\btrue neutral\b/gi,'нейтральный'],[/\bneutral\b/gi,'нейтральный'],
    [/\bnone\b/gi,'отсутствуют'],[/\bCommon\b/g,'Общий'],[/\bperception\b/gi,'Восприятие'],
    [/\bAthletics\b/gi,'Атлетика'],[/\bAcrobatics\b/gi,'Акробатика'],[/\bStealth\b/gi,'Скрытность'],
    [/\bInsight\b/gi,'Проницательность'],[/\bSurvival\b/gi,'Выживание'],[/\bMedicine\b/gi,'Медицина'],
    [/\bArcana\b/gi,'Магия'],[/\bHistory\b/gi,'История'],[/\bNature\b/gi,'Природа'],
    [/\bReligion\b/gi,'Религия'],[/\bIntimidation\b/gi,'Запугивание'],[/\bPersuasion\b/gi,'Убеждение'],
    [/\bDeception\b/gi,'Обман'],[/\bPerformance\b/gi,'Выступление'],[/\bInvestigation\b/gi,'Расследование'],
    [/\bAnimal Handling\b/gi,'Уход за животными'],[/\bSleight of Hand\b/gi,'Ловкость рук']
  ];
  function translate(value) {
    let s = String(value ?? '').trim();
    if (typeof window.beastTranslate === 'function') s = window.beastTranslate(s);
    for (const [pattern,replacement] of RU_WORDS) s = s.replace(pattern,replacement);
    return s.replace(/\b(\d+)\s*ft\b/gi,'$1 фт.').replace(/\s{2,}/g,' ').trim();
  }
  const headingMap = new Map([
    ['traits','Особенности'],['особенности','Особенности'],['actions','Действия'],['действия','Действия'],['bonus actions','Бонусные действия'],['бонусные действия','Бонусные действия'],
    ['reactions','Реакции'],['реакции','Реакции'],['legendary actions','Легендарные действия'],['легендарные действия','Легендарные действия'],
    ['lair actions','Действия логова'],['действия логова','Действия логова'],['mythic actions','Мифические действия'],['мифические действия','Мифические действия']
  ]);
  function renderAbilityScores(lines) {
    const labels=['СИЛ','ЛОВ','ТЕЛ','ИНТ','МДР','ХАР'];
    const labelRe=/^(?:STR|DEX|CON|INT|WIS|CHA|СИЛ|ЛОВ|ТЕЛ|ИНТ|МДР|ХАР)$/i;
    const scoreRe=/^\d{1,2}\s*\([+-]\d{1,2}\)$/;
    const consumed=new Set(), values=[];
    const inlineIndex=lines.findIndex(line=>/\bSTR\s+DEX\s+CON\s+INT\s+WIS\s+CHA\b/i.test(line));
    if(inlineIndex>=0){
      const found=lines[inlineIndex].match(/\d{1,2}\s*\([+-]\d{1,2}\)/g)||[];
      if(found.length>=6){values.push(...found.slice(0,6));consumed.add(inlineIndex);}
    }
    let i=values.length===6?-1:lines.findIndex(line=>labelRe.test(line.trim()));
    if(i<0&&values.length<6)return {html:'',consumed};
    for(;i>=0&&i<lines.length&&values.length<6;i++){
      const line=lines[i].trim();
      if(labelRe.test(line)){consumed.add(i);continue;}
      if(scoreRe.test(line)){values.push(line);consumed.add(i);continue;}
      if(values.length===0)continue;
      break;
    }
    const html=labels.map((label,index)=>'<div class="beast-ability"><b>'+label+'</b><span>'+escHtml(values[index]||'—')+'</span></div>').join('');
    return {html:'<div class="beast-ability-grid" aria-label="Характеристики монстра">'+html+'</div>',consumed};
  }
  const fieldNames=[
    ['Спасброски',/^(?:Saving Throws?|Спасброски)\s*:?\s*/i],['Навыки',/^(?:Skills|Навыки)\s*:?\s*/i],
    ['Уязвимость к урону',/^(?:Damage Vulnerabilities|Уязвимость к урону)\s*:?\s*/i],['Сопротивление урону',/^(?:Damage Resistances|Сопротивление урону)\s*:?\s*/i],
    ['Иммунитет к урону',/^(?:Damage Immunities|Иммунитет к урону)\s*:?\s*/i],['Иммунитет к состояниям',/^(?:Condition Immunities|Иммунитет к состояниям)\s*:?\s*/i],
    ['Чувства',/^(?:Senses|Чувства)\s*:?\s*/i],['Языки',/^(?:Languages|Языки)\s*:?\s*/i],['Бонус мастерства',/^(?:Proficiency Bonus|Бонус мастерства)\s*:?\s*/i]
  ];
  function formatFeature(text) {
    const translated=translate(text);
    const m=translated.match(/^([^.!?]{2,90}\.)\s*(.*)$/);
    if(m)return '<p class="beast-entry"><strong>'+escHtml(m[1])+'</strong>'+(m[2]?' '+escHtml(m[2]):'')+'</p>';
    return '<p class="beast-entry">'+escHtml(translated)+'</p>';
  }
  function buildStatBlock(raw) {
    const normalized=String(raw||'').replace(/\r/g,'').replace(/\u00a0/g,' ')
      .replace(/(?<!\n)\s+(?=(?:Armor Class|Hit Points?|Speed|Skills|Senses|Languages|Challenge|Proficiency Bonus|Actions|Bonus Actions|Reactions|STR\s+DEX)\b)/gi,'\n');
    const lines=normalized.split(/\n+/).map(x=>x.trim()).filter(Boolean);
    const abilities=renderAbilityScores(lines),used=new Set(abilities.consumed),fields=[],groups=[];
    let active={title:'Особенности',items:[]},sectionSeen=false,skipBeforeActions=true;
    const pushGroup=()=>{if(active.items.length)groups.push(active);};
    const appendLine=(line)=>{
      if(!line)return;
      if(active.items.length && !/^[A-ZА-ЯЁ][^.!?]{0,65}\\.\\s/.test(line) && !/^(?:Cantrips?|\\d+(?:st|nd|rd|th) level|At will|Recharge)/i.test(line)){
        active.items[active.items.length-1]+=' '+line;
      }else active.items.push(line);
    };
    for(let i=0;i<lines.length;i++){
      if(used.has(i))continue;
      const line=lines[i].replace(/\s+/g,' ').trim();
      if(/^(?:STR|DEX|CON|INT|WIS|CHA)$/i.test(line)||/^\d{1,2}\s*\([+-]\d{1,2}\)$/.test(line))continue;
      const lower=line.toLowerCase().replace(/:$/,'');
      if(headingMap.has(lower)){
        pushGroup();active={title:headingMap.get(lower),items:[]};sectionSeen=true;skipBeforeActions=false;continue;
      }
      const field=fieldNames.find(([,re])=>re.test(line));
      if(field){const value=line.replace(field[1],'').trim();if(value)fields.push({label:field[0],value:translate(value)});if(field[0]==='Бонус мастерства')skipBeforeActions=false;continue;}
      if(/^(?:Armor Class|Hit Points?|Speed|Challenge|Класс доспеха|Хиты|Скорость|Опасность)\b/i.test(line))continue;
      if(/^Proficiency Bonus\b/i.test(line)){skipBeforeActions=false;continue;}
      if(/^Challenge\b/i.test(line)){skipBeforeActions=false;continue;}
      if(skipBeforeActions&&!sectionSeen)continue;
      appendLine(line);
    }
    pushGroup();
    const fieldsHtml=fields.length?'<div class="beast-field-list">'+fields.map(f=>'<div class="beast-field"><b>'+escHtml(f.label)+'</b><span>'+escHtml(f.value)+'</span></div>').join('')+'</div>':'';
    const groupsHtml=groups.map(g=>'<section class="beast-section-block"><h4>'+escHtml(g.title)+'</h4>'+g.items.map(formatFeature).join('')+'</section>').join('');
    return (abilities.html||'')+fieldsHtml+groupsHtml;
  }
  function renderBestiaryPolished() {
    const target = $('bestiaryList');
    if (!target || typeof BUILTIN_BESTIARY === 'undefined' || !Array.isArray(BUILTIN_BESTIARY)) return;
    const query = ($('beastSearch')?.value || '').trim().toLocaleLowerCase('ru');
    const russianTitle = x => x.nameRu || String(x.raw||'').split(/\r?\n/).map(v=>v.trim()).find(Boolean) || x.name || 'Безымянное существо';
    const builtin = BUILTIN_BESTIARY.filter(x => [russianTitle(x),x.name,x.kind,x.sizeType].join(' ').toLocaleLowerCase('ru').includes(query));
    const custom = (data.bestiary || []).filter(x => [x.name,x.type].join(' ').toLocaleLowerCase('ru').includes(query));
    const cards = builtin.map(x => {
      const title = russianTitle(x);
      const kind = translate(x.kind || x.sizeType || '');
      const fields = [
        ['Класс доспеха',translate(x.ac)],['Хиты',translate(x.hp)],['Скорость',translate(x.speed)],
        ['Опасность',translate(x.cr)]
      ];
      return '<details class="bestiary-card"><summary class="beast-card-head"><span class="beast-card-title">'+escHtml(title)+'</span><span class="beast-card-kind">'+escHtml(kind)+'</span><span class="beast-card-cr">Опасность '+escHtml(x.cr || '—')+'</span><span class="beast-card-chevron">⌄</span></summary><div class="beast-body"><div class="beast-core">'+fields.map(f=>'<div class="beast-core-stat"><b>'+escHtml(f[0])+'</b><span>'+escHtml(f[1] || '—')+'</span></div>').join('')+'</div>'+buildStatBlock(x.raw)+'<div class="beast-page">Источник: книга бестиария, страница '+escHtml(x.page || '—')+'.</div></div></details>';
    }).join('');
    const customHtml = custom.map(x => {
      const i = (data.bestiary || []).indexOf(x);
      return '<details class="bestiary-card custom-beast-card"><summary class="beast-card-head"><span class="beast-card-title">'+escHtml(x.name)+'</span><span class="beast-card-kind">'+escHtml(x.type || 'Пользовательская запись')+'</span><span class="beast-card-chevron">⌄</span></summary><div class="beast-body"><div class="beast-custom-meta">'+(x.cr?'<span><b>Опасность:</b> '+escHtml(x.cr)+'</span>':'')+(x.stats?'<span><b>Характеристики:</b> '+escHtml(x.stats)+'</span>':'')+'</div><div class="beast-custom-description">'+String(x.desc||'Описание не добавлено').split(/\n\s*\n/).map(p=>'<p>'+escHtml(p)+'</p>').join('')+'</div>'+(x.loot?'<p class="beast-custom-loot"><b>Награда и добыча:</b> '+escHtml(x.loot)+'</p>':'')+'<button class="btn danger" onclick="deleteBestiary('+i+')">Удалить запись</button></div></details>';
    }).join('');
    target.innerHTML = '<div class="beast-list-summary">Найдено: '+builtin.length+' из '+BUILTIN_BESTIARY.length+' существ из книги · пользовательских записей: '+custom.length+'</div>'+(cards+customHtml || '<div class="empty">Ничего не найдено.</div>');
  }
  window.renderBestiary = renderBestiaryPolished;

  function updateBestiaryAccess() {
    const allowed = document.body.classList.contains('is-master-account');
    const nav = document.querySelector('.navbtn[data-view="bestiary"]');
    if (nav) nav.hidden = !allowed;
    const view = $('bestiary');
    if (!allowed && view?.classList.contains('active')) {
      document.querySelectorAll('.view').forEach(el=>el.classList.toggle('active',el.id==='party'));
      document.querySelectorAll('.navbtn').forEach(el=>el.classList.toggle('active',el.dataset.view==='party'));
    }
  }
  const previousShow = window.show;
  if (typeof previousShow === 'function') {
    window.show = function(id) {
      if (id === 'bestiary' && !document.body.classList.contains('is-master-account')) {
        const message = $('cloudAuthMessage');
        if (message) { message.textContent = 'Бестиарий доступен только мастеру кампании.'; message.dataset.kind = 'error'; }
        return;
      }
      const result = previousShow.apply(this, arguments);
      if (id === 'bestiary') renderBestiaryPolished();
      return result;
    };
  }
  const observer = new MutationObserver(updateBestiaryAccess);
  observer.observe(document.body,{attributes:true,attributeFilter:['class']});
  updateBestiaryAccess();
  document.querySelectorAll('.navbtn[data-view="bestiary"]').forEach(btn=>{
    btn.addEventListener('click',e=>{
      if (!document.body.classList.contains('is-master-account')) { e.preventDefault(); e.stopImmediatePropagation(); updateBestiaryAccess(); }
    },true);
  });
  if (typeof window.renderSheet === 'function') {
    const originalRenderSheet = window.renderSheet;
    window.renderSheet = function(){ const out=originalRenderSheet.apply(this,arguments); const c=typeof char==='function'?char():null; if(c)clampCharacterHP(c); return out; };
  }
  if (typeof window.refresh === 'function') {
    const originalRefresh = window.refresh;
    window.refresh = function(){ const out=originalRefresh.apply(this,arguments); if(Array.isArray(data?.chars))data.chars.forEach(clampCharacterHP);updateBestiaryAccess();return out; };
  }
  window.eldenbetaClampCharacterHP = clampCharacterHP;
})();
