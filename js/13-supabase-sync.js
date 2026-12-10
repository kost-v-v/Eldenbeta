/* Eldenbeta shared campaign sync — pinned Supabase JS v2.120.0 */
(() => {
  'use strict';
  const SUPABASE_URL = 'https://wpvivtfpqflkjnrzbnnh.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_jew_aIbUyf2ZVEBjQHAwnA_l4ep7Fu2';
  const client = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
  });
  const panel = document.getElementById('cloudAuthPanel');
  const status = document.getElementById('cloudAuthStatus');
  const message = document.getElementById('cloudAuthMessage');
  const appLayout = document.querySelector('.layout');
  const loginForm = document.getElementById('cloudLoginForm');
  const emailInput = document.getElementById('cloudEmail');
  const passwordInput = document.getElementById('cloudPassword');
  const loginButton = document.getElementById('cloudLoginButton');
  const signupButton = document.getElementById('cloudSignupButton');
  const logoutButton = document.getElementById('cloudLogoutButton');
  let activeUser = null;
  let startingUserId = null;
  let channel = null;
  let saveTimer = null;
  let writing = false;
  let lastOwnUpdate = null;
  let loadedFromServer = false;

  function say(text, kind) {
    message.textContent = text || '';
    message.dataset.kind = kind || 'info';
  }
  function setBusy(value) {
    loginButton.disabled = signupButton.disabled = !!value;
    loginButton.textContent = value ? 'Подождите…' : 'Войти';
  }
  function showAuth(session) {
    const signedIn = !!session?.user;
    document.body.classList.toggle('cloud-ready', signedIn && loadedFromServer);
    panel.classList.toggle('signed-in', signedIn);
    status.textContent = signedIn ? 'ОБЛАКО · ' + (session.user.email || 'ВЫ В СЕТИ') : 'ОБЛАКО · НЕ ВОЙДЕН';
    document.getElementById('cloudSignedEmail').textContent = signedIn ? session.user.email : '';
    logoutButton.hidden = !signedIn;
    loginForm.hidden = signedIn;
    if (appLayout) appLayout.setAttribute('aria-hidden', signedIn ? 'false' : 'true');
  }
  function hasMeaningfulData(value) {
    return !!value && typeof value === 'object' && Object.keys(value).length > 0;
  }
  function refreshViews() {
    try { if (typeof renderParty === 'function') renderParty(); } catch (e) { console.warn(e); }
    try { if (typeof renderSheet === 'function') renderSheet(); } catch (e) { console.warn(e); }
    try { if (typeof renderLogs === 'function') renderLogs(); } catch (e) { console.warn(e); }
    try { if (typeof renderBestiary === 'function') renderBestiary(); } catch (e) { console.warn(e); }
    try { if (typeof renderLore === 'function') renderLore(); } catch (e) { console.warn(e); }
    try { if (typeof renderGM === 'function') renderGM(); } catch (e) { console.warn(e); }
    try { if (typeof renderMapPins === 'function') renderMapPins(); } catch (e) { console.warn(e); }
  }
  async function readCampaign() {
    const { data: row, error } = await client.from('campaign_state')
      .select('data,updated_at,updated_by').eq('id', 'main').maybeSingle();
    if (error) throw error;
    return row;
  }
  async function saveCampaign(snapshot) {
    if (!activeUser || !loadedFromServer || writing) return;
    writing = true;
    const stamp = new Date().toISOString();
    try {
      const { data: rows, error } = await client.from('campaign_state')
        .update({ data: snapshot, updated_at: stamp, updated_by: activeUser.id })
        .eq('id', 'main').select('updated_at');
      if (error) throw error;
      if (!rows || !rows.length) throw new Error('Сервер не разрешил сохранить состояние кампании.');
      lastOwnUpdate = rows[0].updated_at;
      say('Все изменения сохранены в облаке.', 'success');
    } catch (error) {
      console.error('Cloud save failed:', error);
      say('Не удалось сохранить в облако: ' + (error.message || error), 'error');
    } finally {
      writing = false;
    }
  }
  function queueCloudSave() {
    if (!activeUser || !loadedFromServer) return;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      try { saveCampaign(JSON.parse(JSON.stringify(data))); }
      catch (error) { say('Не удалось подготовить данные к синхронизации: ' + error.message, 'error'); }
    }, 650);
    say('Есть несохранённые изменения…', 'pending');
  }
  function connectRealtime() {
    if (channel) client.removeChannel(channel);
    channel = client.channel('eldenbeta-campaign-main')
      .on('postgres_changes', {
        event: 'UPDATE', schema: 'public', table: 'campaign_state', filter: 'id=eq.main'
      }, payload => {
        const row = payload.new;
        if (!row || !hasMeaningfulData(row.data)) return;
        if (lastOwnUpdate && row.updated_at === lastOwnUpdate) return;
        if (writing) return;
        clearTimeout(saveTimer);
        data = row.data;
        try { localStorage.setItem('lb_party_v2', JSON.stringify(data)); } catch (e) {}
        refreshViews();
        say('Получены изменения другого участника.', 'success');
      })
      .subscribe(state => {
        if (state === 'SUBSCRIBED') say('Облако подключено. Изменения синхронизируются автоматически.', 'success');
        if (state === 'CHANNEL_ERROR' || state === 'TIMED_OUT') say('Потеряно соединение с обновлениями. Переподключаемся…', 'error');
      });
  }
  async function startSession(session) {
    if (!session?.user) return;
    if (startingUserId === session.user.id) return;
    if (activeUser?.id === session.user.id && loadedFromServer) return;
    startingUserId = session.user.id;
    activeUser = session.user;
    showAuth(session);
    say('Загружаем общие данные кампании…', 'pending');
    try {
      const row = await readCampaign();
      if (!row) throw new Error('Не найдена основная запись кампании.');
      if (hasMeaningfulData(row.data)) {
        data = row.data;
        localStorage.setItem('lb_party_v2', JSON.stringify(data));
        loadedFromServer = true;
        showAuth(session);
        refreshViews();
        connectRealtime();
        say('Общие данные кампании загружены.', 'success');
      } else {
        const localRaw = localStorage.getItem('lb_party_v2');
        const localData = localRaw ? JSON.parse(localRaw) : data;
        const snapshot = hasMeaningfulData(localData) ? localData : data;
        const { data: rows, error } = await client.from('campaign_state')
          .update({ data: snapshot, updated_at: new Date().toISOString(), updated_by: activeUser.id })
          .eq('id', 'main').select('updated_at');
        if (error) throw error;
        if (!rows || !rows.length) throw new Error('Не удалось выполнить первоначальную загрузку данных.');
        data = snapshot;
        localStorage.setItem('lb_party_v2', JSON.stringify(data));
        loadedFromServer = true;
        showAuth(session);
        lastOwnUpdate = rows[0].updated_at;
        refreshViews();
        connectRealtime();
        say('Текущие данные этого браузера загружены в общую кампанию. Остальные участники увидят их после входа.', 'success');
      }
    } catch (error) {
      loadedFromServer = false;
      showAuth(null);
      say('Ошибка подключения к кампании: ' + (error.message || error), 'error');
    } finally { startingUserId = null; }
  }
  loginForm.addEventListener('submit', async event => {
    event.preventDefault();
    const email = emailInput.value.trim();
    const password = passwordInput.value;
    if (!email || !password) return say('Введи почту и пароль.', 'error');
    setBusy(true);
    try {
      const { data: result, error } = await client.auth.signInWithPassword({ email, password });
      if (error) throw error;
      await startSession(result.session);
    } catch (error) {
      say(error.message || 'Не удалось войти.', 'error');
    } finally { setBusy(false); }
  });
  signupButton.addEventListener('click', async () => {
    const email = emailInput.value.trim();
    const password = passwordInput.value;
    if (!email || !password) return say('Для регистрации введи почту и пароль.', 'error');
    if (password.length < 6) return say('Пароль должен содержать не менее 6 символов.', 'error');
    setBusy(true);
    try {
      const { data: result, error } = await client.auth.signUp({
        email, password,
        options: { emailRedirectTo: window.location.origin + window.location.pathname }
      });
      if (error) throw error;
      if (result.session) await startSession(result.session);
      else say('Регистрация создана. Подтверди адрес по ссылке из письма, затем войди.', 'success');
    } catch (error) {
      say(error.message || 'Не удалось зарегистрироваться.', 'error');
    } finally { setBusy(false); }
  });
  logoutButton.addEventListener('click', async () => {
    if (!confirm('Выйти из общей кампании на этом устройстве?')) return;
    await client.auth.signOut();
    activeUser = null; loadedFromServer = false;
    if (channel) { await client.removeChannel(channel); channel = null; }
    showAuth(null);
    say('Вы вышли. Локальная резервная копия на этом устройстве сохранена.', 'info');
  });

  // Preserve the original local backup while mirroring each saved change to Supabase.
  const originalSave = window.save;
  if (typeof originalSave === 'function') {
    window.save = function() {
      const result = originalSave.apply(this, arguments);
      queueCloudSave();
      return result;
    };
  }
  client.auth.onAuthStateChange((event, session) => {
    if (session?.user && !activeUser) {
      // Defer work outside the auth callback to avoid locking the Supabase client.
      setTimeout(() => startSession(session), 0);
    } else if (!session?.user && activeUser) {
      activeUser = null; loadedFromServer = false;
      if (channel) { client.removeChannel(channel); channel = null; }
      showAuth(null);
    }
  });
  client.auth.getSession().then(({ data: result, error }) => {
    if (error) say(error.message, 'error');
    if (result.session) startSession(result.session);
    else { showAuth(null); say('Войди или создай аккаунт участника кампании.', 'info'); }
  });
  window.eldenbetaSupabase = client;
})();
