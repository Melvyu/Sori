/* Sori outside Claude: the installed app on phone and computer.
   Gives app.js the same small surface it uses inside Claude:
   - db: progress synced through Dropbox (one file, Apps › <app> › sori/progress.json)
   - dictation: the browser's own speech recognition, listening for Korean
   - install: the browser's "Install app" prompt on computers and Android */
(function () {
  const KEY_DEFAULT = 'y7i3b6ka2nz5lz9';
  const AUTH = 'https://www.dropbox.com/oauth2/authorize';
  const TOKEN = 'https://api.dropboxapi.com/oauth2/token';
  const CONTENT = 'https://content.dropboxapi.com/2/';
  const FILE = '/sori/progress.json';
  const LS = 'sori.dropbox';

  const load = () => { try { return JSON.parse(localStorage.getItem(LS) || '{}'); } catch (e) { return {}; } };
  const save = st => { try { localStorage.setItem(LS, JSON.stringify(st)); } catch (e) { /* ignore */ } };
  const b64u = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

  async function startAuth() {
    const st = load(); st.key = st.key || KEY_DEFAULT;
    const v = st.verifier || b64u(crypto.getRandomValues(new Uint8Array(32)));
    const ch = b64u(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(v)));
    st.verifier = v; save(st);
    return `${AUTH}?client_id=${encodeURIComponent(st.key)}&response_type=code&code_challenge=${ch}&code_challenge_method=S256&token_access_type=offline`;
  }
  async function finishAuth(code) {
    const st = load(); st.key = st.key || KEY_DEFAULT;
    let r;
    try { r = await fetch(TOKEN, { method: 'POST', body: new URLSearchParams({ grant_type: 'authorization_code', code: String(code).replace(/\s+/g, ''), code_verifier: st.verifier || '', client_id: st.key }) }); }
    catch (e) { throw new Error('Couldn’t reach Dropbox. Check your connection and try again.'); }
    if (!r.ok) {
      let d = ''; try { const j = await r.json(); d = `${j.error || ''} ${j.error_description || ''}`; } catch (e) { /* ignore */ }
      if (/verifier/i.test(d)) { delete st.verifier; save(st); throw new Error('That code came from an older try. Tap Connect Dropbox again.'); }
      throw new Error('Dropbox didn’t accept that code. Tap Connect Dropbox again for a new one.');
    }
    const j = await r.json();
    Object.assign(st, { refresh: j.refresh_token, access: j.access_token, exp: Date.now() + ((j.expires_in || 14400) - 120) * 1000 });
    delete st.verifier; save(st);
  }
  async function token() {
    const st = load(); if (!st.refresh) throw new Error('not connected');
    if (st.access && Date.now() < st.exp) return st.access;
    const r = await fetch(TOKEN, { method: 'POST', body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: st.refresh, client_id: st.key || KEY_DEFAULT }) });
    if (!r.ok) { if (r.status === 400 || r.status === 401) { st.refresh = null; save(st); } throw new Error('auth'); }
    const j = await r.json(); st.access = j.access_token; st.exp = Date.now() + ((j.expires_in || 14400) - 120) * 1000; save(st); return st.access;
  }
  async function download() {
    const r = await fetch(CONTENT + 'files/download', { method: 'POST', headers: { Authorization: 'Bearer ' + await token(), 'Dropbox-API-Arg': JSON.stringify({ path: FILE }) } });
    if (r.status === 409) return { items: {}, state: null, session: null };
    if (!r.ok) throw new Error('download ' + r.status);
    try { return await r.json(); } catch (e) { return { items: {}, state: null, session: null }; }
  }
  async function upload(obj) {
    const r = await fetch(CONTENT + 'files/upload', { method: 'POST', headers: { Authorization: 'Bearer ' + await token(), 'Dropbox-API-Arg': JSON.stringify({ path: FILE, mode: 'overwrite', mute: true }), 'Content-Type': 'application/octet-stream' }, body: JSON.stringify(obj) });
    if (!r.ok) throw new Error('upload ' + r.status);
  }

  /* Newer record wins, item by item. Course position never goes backwards. */
  function merge(a, b) {
    const out = { items: { ...(a.items || {}) }, state: a.state || null, session: a.session || null };
    for (const [id, it] of Object.entries(b.items || {})) if (!out.items[id] || (it.u || 0) > (out.items[id].u || 0)) out.items[id] = it;
    if (b.state) {
      const keep = out.state;
      out.state = !keep || (b.state.u || 0) > (keep.u || 0) ? { ...b.state } : { ...keep };
      if (keep) { out.state.dayDone = Math.max(keep.dayDone || 0, b.state.dayDone || 0); out.state.wordDone = Math.max(keep.wordDone || 0, b.state.wordDone || 0); }
    }
    if (b.session && (!out.session || (b.session.t || 0) > (out.session.t || 0))) out.session = b.session;
    return out;
  }

  function makeDb() {
    let mirror = { items: {}, state: null, session: null }, dirty = false, timer = null, busy = false;
    const subs = { items: [], state: [], session: [] };
    const notify = () => {
      subs.items.forEach(cb => cb({ docs: Object.entries(mirror.items).map(([id, v]) => ({ id, data: () => ({ ...v }) })) }));
      subs.state.forEach(cb => cb({ exists: !!mirror.state, data: () => ({ ...mirror.state }) }));
      subs.session.forEach(cb => cb({ exists: !!mirror.session, data: () => ({ ...mirror.session }) }));
    };
    async function pull() {
      if (busy) return; busy = true;
      try { const remote = await download(); mirror = merge(mirror, remote); notify(); } catch (e) { /* offline: try later */ }
      busy = false;
    }
    async function push() {
      if (!dirty || busy) return; busy = true;
      try { const remote = await download(); mirror = merge(remote, mirror); dirty = false; await upload(mirror); }
      catch (e) { dirty = true; }
      busy = false;
    }
    const schedule = () => { dirty = true; clearTimeout(timer); timer = setTimeout(push, 1500); };
    setInterval(() => { if (dirty) push(); else if (document.visibilityState === 'visible') pull(); }, 45000);
    addEventListener('online', () => dirty ? push() : pull());
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') pull(); else if (dirty) push(); });
    const first = pull();
    const watch = (kind, cb) => { subs[kind].push(cb); first.then(() => cb(kind === 'items' ? { docs: Object.entries(mirror.items).map(([id, v]) => ({ id, data: () => ({ ...v }) })) } : { exists: !!mirror[kind], data: () => ({ ...mirror[kind] }) })); return () => {}; };
    return {
      collection(name) { return { onSnapshot: cb => watch('items', cb) }; },
      doc(path) {
        const kind = path === 'state/main' ? 'state' : path === 'session/current' ? 'session' : 'item';
        return {
          onSnapshot: cb => watch(kind === 'item' ? 'items' : kind, cb),
          async set(data) {
            if (kind === 'item') mirror.items[path.slice(6)] = { ...data };
            else mirror[kind] = { ...data };
            schedule();
          }
        };
      }
    };
  }

  /* Speech to text with the browser's own recognition, set to Korean. */
  function makeDictation() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return null;
    const h = { partial: [], final: [], state: [] };
    let rec = null;
    const emit = (k, v) => h[k].forEach(fn => fn(v));
    return {
      onPartial: fn => h.partial.push(fn), onFinal: fn => h.final.push(fn), onState: fn => h.state.push(fn),
      start() {
        return new Promise((resolve, reject) => {
          try {
            rec = new SR(); rec.lang = 'ko-KR'; rec.interimResults = true; rec.continuous = false; rec.maxAlternatives = 1;
            rec.onstart = () => { emit('state', { state: 'listening' }); resolve(); };
            rec.onresult = e => {
              let partial = '';
              for (let i = e.resultIndex; i < e.results.length; i++) {
                const t = e.results[i][0].transcript;
                if (e.results[i].isFinal) emit('final', { text: t }); else partial += t;
              }
              if (partial) emit('partial', { text: partial });
            };
            rec.onerror = e => { if (e.error === 'not-allowed' || e.error === 'service-not-allowed') reject({ code: 'not_granted' }); };
            rec.onend = () => emit('state', { state: 'idle' });
            rec.start();
          } catch (e) { reject(e); }
        });
      },
      stop() { try { rec && rec.stop(); } catch (e) { /* ignore */ } return Promise.resolve(); }
    };
  }

  const connected = () => !!load().refresh;
  const db = connected() ? makeDb() : null;
  const dictation = makeDictation();
  window.claude = { use: async name => name === 'db' ? db : name === 'dictation' ? dictation : null };

  /* Settings › Sync */
  window.soriSync = {
    row(row, isOn) {
      if (!row) return;
      const box = document.createElement('div'); box.className = 'seg';
      row.appendChild(box);
      const note = row.querySelector('.sync-note');
      const draw = () => {
        box.innerHTML = '';
        if (connected()) {
          const b = document.createElement('button'); b.textContent = 'Disconnect';
          b.onclick = () => { const st = load(); delete st.refresh; delete st.access; save(st); location.reload(); };
          box.appendChild(b);
          if (!isOn()) note.textContent = 'Connected to Dropbox. Reopen Sori to start sharing progress.';
          return;
        }
        const b = document.createElement('button'); b.className = 'on'; b.textContent = 'Connect Dropbox';
        b.onclick = async () => {
          const url = await startAuth(); window.open(url, '_blank');
          note.textContent = 'Allow Sori in Dropbox, copy the code it shows, then paste it here.';
          box.innerHTML = '';
          const input = document.createElement('input'); input.placeholder = 'Paste the code'; input.className = 'sync-code';
          const done = document.createElement('button'); done.className = 'on'; done.textContent = 'Done';
          done.onclick = async () => {
            if (!input.value.trim()) return;
            done.textContent = '…';
            try { await finishAuth(input.value); location.reload(); }
            catch (e) { note.textContent = e.message; done.textContent = 'Done'; }
          };
          box.append(input, done); input.focus();
        };
        box.appendChild(b);
      };
      draw();
    }
  };

  /* Settings › Computer app: the browser's install prompt where it offers one. */
  let deferred = null;
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; });
  const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  window.soriInstall = {
    row(root) {
      const row = root.querySelector('.install-row'); if (!row || standalone()) return;
      const btn = row.querySelector('.install-btn'), note = row.querySelector('.install-note');
      row.querySelector('h2').textContent = 'Install Sori';
      row.hidden = false;
      if (deferred) {
        note.textContent = 'Adds Sori as an app with its own icon and window.';
        btn.onclick = async () => { deferred.prompt(); try { await deferred.userChoice; } catch (e) { /* ignore */ } deferred = null; row.hidden = true; };
      } else if (/iphone|ipad|ipod/i.test(navigator.userAgent)) {
        note.textContent = 'In Safari: tap Share, then Add to Home Screen.'; btn.parentNode.remove();
      } else {
        note.textContent = 'Use your browser menu: Install Sori, or Add to Home screen.'; btn.parentNode.remove();
      }
    }
  };

  if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
})();
