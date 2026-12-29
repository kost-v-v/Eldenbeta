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
  const fieldNames = [
    ['Класс доспеха', /^(?:класс\s+доспеха|armor class)\s*:?\s*/i],
    ['Хиты', /^(?:хиты|очки\s+здоровья|hit points)\s*:?\s*/i],
    ['Скорость', /^(?:скорость|speed)\s*:?\s*/i],
    ['Спасброски', /^(?:спасброски|saving throws)\s*:?\s*/i],
    ['Навыки', /^(?:навыки|skills)\s*:?\s*/i],
    ['Уязвимость к урону', /^(?:уязвимость\s+к\s+урону|damage vulnerabilities)\s*:?\s*/i],
    ['Сопротивление урону', /^(?:сопротивление\s+урону|damage resistances)\s*:?\s*/i],
    ['Иммунитет к урону', /^(?:иммунитет\s+к\s+урону|damage immunities)\s*:?\s*/i],
    ['Иммунитет к состояниям', /^(?:иммунитет\s+к\s+состояниям|condition immunities)\s*:?\s*/i],
    ['Чувства', /^(?:чувства|senses)\s*:?\s*/i],
    ['Языки', /^(?:языки|languages)\s*:?\s*/i],
    ['Бонус мастерства', /^(?:бонус\s+мастерства|proficiency bonus)\s*:?\s*/i]
  ];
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
  function renderAbilityScores(lines) {
    // Russian stat blocks list six ability labels first, then six values.
    // Do not use \\b after Cyrillic: JavaScript word-boundaries are ASCII-centric.
    const labels = ['СИЛ','ЛОВ','ТЕЛ','ИНТ','МДР','ХАР'];
    const labelRe = /^(?:СИЛ|ЛОВ|ТЕЛ|ИНТ|МДР|ХАР|STR|DEX|CON|INT|WIS|CHA)(?:\\s|$)/i;
    const scoreRe = /^\\d{1,2}\\s*\\([+-]\\d{1,2}\\)$/;
    let start = lines.findIndex(line => labelRe.test(line));
    if (start < 0) return {html:'', consumed:new Set()};
    const consumed = new Set();
    const values = [];
    let i = start;
    // consume label rows and then collect exactly six ability values
    while (i < lines.length && values.length < 6) {
      const line = lines[i].trim();
      if (labelRe.test(line)) { consumed.add(i); i++; continue; }
      const found = line.match(/\\d{1,2}\\s*\\([+-]\\d{1,2}\\)/g) || [];
      if (found.length) {
        values.push(...found);
        consumed.add(i);
        i++;
        continue;
      }
      if (values.length === 0 && i - start < 12) { i++; continue; }
      break;
    }
    const html = labels.map((label,index) =>
      '<div class="beast-ability"><b>'+label+'</b><span>'+escHtml(values[index] || '—')+'</span></div>'
    ).join('');
    return {html:'<div class="beast-ability-grid" aria-label="Характеристики монстра">'+html+'</div>',consumed};
  }
  function formatFeature(line) {
    let text = translate(line);
    const m = text.match(/^([^.!?]{2,100}[.!?])\s*(.*)$/);
    if (m) return '<p class="beast-entry"><strong>'+escHtml(m[1])+'</strong>'+(m[2]?' '+escHtml(m[2]):'')+'</p>';
    return '<p class="beast-entry">'+escHtml(text)+'</p>';
  }
  function buildStatBlock(raw) {
    const lines = String(raw || '').replace(/\\r/g,'').replace(/\\u00a0/g,' ')
      .split(/\\n+/).map(x=>x.trim()).filter(Boolean);
    const abilities = renderAbilityScores(lines);
    const fields = [], groups = [];
    let active = {title:'Особенности',items:[]};
    let passedHeader = false;
    const used = new Set(abilities.consumed);
    for (let i=0;i<lines.length;i++) {
      if (used.has(i)) { passedHeader = true; continue; }
      const line = lines[i].replace(/\\s+/g,' ').trim();
      const section = sectionNames.get(line.toLocaleLowerCase('ru').replace(/:$/,''));
      if (section) {
        if (active.items.length) groups.push(active);
        active = {title:section,items:[]};
        passedHeader = true;
        continue;
      }
      const field = fieldNames.find(([,re])=>re.test(line));
      if (field) {
        passedHeader = true;
        const value = line.replace(field[1],'').trim();
        if (value && !['Класс доспеха','Хиты','Скорость'].includes(field[0])) {
          fields.push({label:field[0],value:translate(value)});
        }
        continue;
      }
      if (!passedHeader) {
        if (/^(?:Класс\\s+доспеха|Хиты|Скорость|Опасность|Бонус\\s+мастерства)\\b/i.test(line)) continue;
        // The first rows are name, size/type/alignment and headline stats already shown above.
        continue;
      }
      if (/^(?:Класс\\s+доспеха|Хиты|Скорость|Опасность|Бонус\\s+мастерства)\\b/i.test(line)) continue;
      if (/^(?:СИЛ|ЛОВ|ТЕЛ|ИНТ|МДР|ХАР|STR|DEX|CON|INT|WIS|CHA)(?:\\s|$)/i.test(line)) continue;
      if (/^\\d{1,2}\\s*\\([+-]\\d{1,2}\\)$/.test(line)) continue;
      if (/^(?:Легендарные действия|Legendary Actions)\\b/i.test(line)) {
        if(active.items.length) groups.push(active);
        active={title:'Легендарные действия',items:[]};
        continue;
      }
      active.items.push(line);
    }
    if (active.items.length) groups.push(active);
    const fieldHtml = fields.length
      ? '<div class="beast-field-list">'+fields.map(f=>'<div class="beast-field"><b>'+escHtml(f.label)+'</b><span>'+escHtml(f.value)+'</span></div>').join('')+'</div>'
      : '';
    const groupsHtml = groups.map(group=>
      '<section class="beast-section-block"><h4>'+escHtml(group.title)+'</h4>'+group.items.map(formatFeature).join('')+'</section>'
    ).join('');
    return (abilities.html || '') + fieldHtml + groupsHtml;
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
