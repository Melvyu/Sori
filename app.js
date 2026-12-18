/* Sori · app logic
   Sections: helpers · progress store (sync) · audio · session builder · screens · boot */

'use strict';

/* ================= Helpers ================= */

const $app = document.getElementById('app');
const isVowel = ch => LETTERS[ch].kind === 'vowel';
/* A record id: sentences already carry one (s-day-number), letters get one from their code point. */
const itemId = key => /^[swf]-/.test(key) ? key : 'l-' + key.codePointAt(0).toString(16);
const shuffle = list => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = list => list[Math.floor(Math.random() * list.length)];

function dateKey(offsetDays = 0) {
  const d = new Date(); d.setDate(d.getDate() + offsetDays);
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

/* Build one syllable block from a consonant and a vowel, e.g. ㄱ + ㅏ = 가. */
function syllable(consonant, vowel, finalIndex = 0) {
  return String.fromCharCode(0xAC00 + INITIALS.indexOf(consonant) * 588 + MEDIALS.indexOf(vowel) * 28 + finalIndex);
}
/* What the voice says for a single letter: consonants ride on ㅏ, vowels on the silent ㅇ. */
const spoken = ch => isVowel(ch) ? syllable('ㅇ', ch) : syllable(ch, 'ㅏ');
/* The core kit: every word from the word days, with the day it is taught on. */
const DICT = new Map();
WORD_DAYS.forEach((W, n) => W.sentences.forEach(x => x.parts.forEach(([ko, en]) => { if (!GRAMMAR.has(ko) && !DICT.has(ko)) DICT.set(ko, { en, day: n + 1 }); })));
SCENES.forEach(sc => sc.lines.forEach(l => l.t.forEach(([, en, key]) => { if (key && !DICT.has(key)) DICT.set(key, { en, day: 0 }); })));
/* A word counts as known once its day is done, or once it has been added by hand. */
function knownWord(key) {
  const d = DICT.get(key);
  return !!((d && d.day && d.day <= (store.state.wordDone || 0)) || (store.items['w-' + key] && store.items['w-' + key].seen));
}
/* What a recall card shows: a sentence, or a single added word. */
function recallTarget(id) {
  if (id && id.startsWith('w-')) { const it = store.items[id]; return it ? { ko: id.slice(2), en: it.en || '' } : null; }
  return findSentence(id);
}
/* Look a sentence up from its record id. */
function findSentence(id) {
  const m = /^s-(\d+)-(\d+)$/.exec(id || ''); if (!m) return null;
  const day = WORD_DAYS[+m[1] - 1]; return day && day.sentences[+m[2]] ? { ...day.sentences[+m[2]], id, day: +m[1] } : null;
}

/* Stroke order: each stroke draws itself in turn, with its number at the start and an arrow at the end. */
function strokeSVG(ch, size = 'big') {
  const strokes = STROKES[ch]; if (!strokes) return '';
  const pts = st => st.map(([x, y]) => x.toFixed(1) + ',' + y.toFixed(1)).join(' ');
  const paths = strokes.map((st, i) => `<polyline class="sk" points="${pts(st)}" pathLength="100" style="animation-delay:${i * 0.8}s" marker-end="url(#ah-${size})"/>`).join('');
  const nums = strokes.map((st, i) => { const [x, y] = st[0]; return `<g class="sk-n" style="animation-delay:${i * 0.8}s"><circle cx="${x}" cy="${y}" r="6"/><text x="${x}" y="${y + 2.6}">${i + 1}</text></g>`; }).join('');
  return `<svg class="strokes ${size}" viewBox="-10 -10 120 120" role="img" aria-label="Stroke order for ${ch}"><defs><marker id="ah-${size}" viewBox="0 0 10 10" refX="5" refY="5" markerUnits="userSpaceOnUse" markerWidth="11" markerHeight="11" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z"/></marker></defs><text class="sk-ghost" x="50" y="50" lang="ko">${ch}</text>${paths}${nums}</svg>`;
}

function shapeHTML(ch, extraClass = '') {
  const L = LETTERS[ch];
  if (L.kind === 'vowel') return `<div class="bar ${extraClass}">${ch}</div>`;
  const f = FAMILIES[L.fam];
  return `<div class="disc ${L.kind} ${extraClass}" style="--c:${f.color};--lab:${f.label}"><span>${ch}</span></div>`;
}

/* ================= Progress store =================
   One small record per letter, plus one record for the course position.
   Saved to the account database so phone and computer share it; falls back to this browser only. */

const store = {
  items: {},                       // id -> { step, due, seen, miss, u }
  state: { dayDone: 0, wordDone: 0, lastDone: '', hand: 'right', sounds: true, slow: false, minutes: 15, reads: 'no', setup: false, u: 0 },
  db: null, synced: false, pending: new Set(), listeners: [],

  item(ch) { return this.items[itemId(ch)] || null; },
  onChange(fn) { this.listeners.push(fn); },
  emit() { this.listeners.forEach(fn => fn()); },

  loadLocal() {
    try {
      const raw = JSON.parse(localStorage.getItem('sori.v1') || 'null');
      if (raw) { this.items = raw.items || {}; Object.assign(this.state, raw.state || {}); }
    } catch (e) { /* storage unavailable: start empty */ }
  },
  saveLocal() {
    try { localStorage.setItem('sori.v1', JSON.stringify({ items: this.items, state: this.state })); } catch (e) { /* ignore */ }
  },

  async connect() {
    const db = window.claude && window.claude.use ? await window.claude.use('db').catch(() => null) : null;
    if (!db) return false;
    this.db = db;
    await new Promise(resolve => {
      let got = 0; const ready = () => { if (++got >= 2) resolve(); };
      const timer = setTimeout(resolve, 9000);
      try {
        db.collection('items').onSnapshot(snap => {
          (snap.docs || []).forEach(d => {
            const remote = d.data(), local = this.items[d.id];
            if (!local || (remote.u || 0) >= (local.u || 0)) this.items[d.id] = { ...remote };
          });
          this.saveLocal(); this.emit(); ready();
        }, () => ready());
        db.doc('state/main').onSnapshot(s => {
          if (s.exists) {
            const remote = s.data();
            const dayDone = Math.max(remote.dayDone || 0, this.state.dayDone || 0);
            const wordDone = Math.max(remote.wordDone || 0, this.state.wordDone || 0);
            if ((remote.u || 0) >= (this.state.u || 0)) Object.assign(this.state, remote);
            this.state.dayDone = dayDone; this.state.wordDone = wordDone;
          }
          this.saveLocal(); this.emit(); ready();
        }, () => ready());
      } catch (e) { clearTimeout(timer); resolve(); }
    });
    this.synced = true;
    this.flush(); this.emit();
    return true;
  },

  saveItem(ch, patch) {
    const id = itemId(ch);
    this.items[id] = { step: 0, due: '', seen: false, miss: [], ...this.items[id], ...patch, ch, u: Date.now() };
    this.saveLocal(); this.pending.add('items/' + id); this.flush();
  },
  saveState(patch) {
    Object.assign(this.state, patch, { u: Date.now() });
    this.saveLocal(); this.pending.add('state/main'); this.flush(); this.emit();
  },
  async flush() {
    if (!this.db || !this.synced) return;
    for (const path of [...this.pending]) {
      const data = path === 'state/main' ? this.state : this.items[path.slice(6)];
      try { await this.db.doc(path).set({ ...data }); this.pending.delete(path); } catch (e) { break; }
    }
    renderSyncMark();
  },

  dueLetters() {
    const today = dateKey();
    return Object.values(this.items).filter(it => it.seen && it.due && it.due <= today && LETTERS[it.ch])
      .sort((a, b) => a.due < b.due ? -1 : 1).slice(0, 60).map(it => it.ch);
  },
  dueSentences() {
    const today = dateKey();
    return Object.values(this.items).filter(it => it.seen && it.due && it.due <= today && recallTarget(it.ch))
      .sort((a, b) => a.due < b.due ? -1 : 1).slice(0, 30).map(it => it.ch);
  },
  dueFinals() {
    const today = dateKey();
    return Object.values(this.items).filter(it => it.seen && it.due && it.due <= today && /^f-/.test(it.ch || '')).map(it => it.ch.slice(2));
  },
  isSticky(key) { const it = this.item(key); return !!(it && (it.miss || []).length >= 3 && it.step < LEARNED_STEP); },
  counts() {
    const all = Object.values(this.items).filter(it => it.seen);
    return { learned: all.filter(it => it.step >= LEARNED_STEP).length, going: all.filter(it => it.step < LEARNED_STEP).length, due: this.dueLetters().length + this.dueSentences().length + this.dueFinals().length };
  },
  /* Move a letter on the review ladder after a review answer. */
  grade(ch, right) {
    const it = this.item(ch) || { step: 1, miss: [] };
    if (right) {
      const step = Math.max(1, it.step) + 1;
      const gap = step - 1 < LADDER.length ? LADDER[step - 1] : Math.round(LADDER[LADDER.length - 1] * Math.pow(2.5, step - LADDER.length));
      this.saveItem(ch, { step, due: dateKey(gap), seen: true });
    } else {
      const miss = [...new Set([...(it.miss || []), dateKey()])].slice(-5);
      this.saveItem(ch, { step: Math.max(1, it.step - 2), due: dateKey(1), seen: true, miss });
    }
  }
};
setInterval(() => store.flush(), 20000);
addEventListener('online', () => store.flush());

function renderSyncMark() {
  let el = document.querySelector('.sync-mark');
  const text = store.db && store.pending.size ? 'Saving when back online' : '';
  if (!text) { if (el) el.remove(); return; }
  if (!el) { el = document.createElement('div'); el.className = 'sync-mark'; document.body.appendChild(el); }
  el.textContent = text;
}

/* ================= Audio ================= */

const audio = {
  tts: null, streak: 0, lastKorean: 0,

  async init() {
    try { this.tts = window.claude && window.claude.use ? await Promise.race([window.claude.use('tts'), new Promise(r => setTimeout(() => r(null), 9000))]) : null; } catch (e) { this.tts = null; }
  },

  /* Speak Korean text. Order of choice:
     1. a recorded clip, if one exists (instant and identical every time)
     2. the device's own Korean voice (instant, same every time)
     3. the Claude voice (slower to start, and can vary between plays) */
  clips: {}, koVoice: null,
  findVoice() {
    try { this.koVoice = speechSynthesis.getVoices().find(v => /^ko/i.test(v.lang)) || null; } catch (e) { this.koVoice = null; }
  },
  async say(text, speed) {
    this.lastKorean = Date.now() + 4000;
    const rate = speed || (store.state.slow || store.state.gentle === dateKey() ? 0.8 : 1);
    document.querySelectorAll('.record').forEach(r => r.classList.add('spin'));
    try {
      if (await this.playRecorded(text, rate)) { /* played a recorded clip */ }
      else if (this.clips[text]) {
        await new Promise(resolve => { const el = this.clips[text]; el.currentTime = 0; el.playbackRate = rate; el.onended = el.onerror = resolve; const p = el.play(); if (p) p.catch(resolve); setTimeout(resolve, 6000); });
      } else if (this.koVoice) {
        await new Promise(resolve => {
          const u = new SpeechSynthesisUtterance(text); u.voice = this.koVoice; u.lang = this.koVoice.lang; u.rate = rate * 0.9; u.onend = u.onerror = resolve;
          speechSynthesis.cancel(); speechSynthesis.speak(u); setTimeout(resolve, 4000);
        });
      } else if (this.tts) await this.tts.speak(text, { language: 'ko', rate });
    } catch (e) { /* stopped or refused: carry on silently */ }
    this.lastKorean = Date.now();
    document.querySelectorAll('.record').forEach(r => r.classList.remove('spin'));
  },

  /* Recorded voices: a few sound files, each holding many clips back to back.
     voice/index.json maps each Korean text to [file, start, length] (and a slower take under "slow").
     Played through Web Audio so a clip starts the instant it is tapped and sounds the same every time. */
  voice: null, voiceSlow: null, actx: null, buffers: {},
  async loadVoice() {
    try {
      const r = await fetch('voice/index.json', { cache: 'no-cache' }); if (!r.ok) return;
      const j = await r.json(); this.voice = j.normal || null; this.voiceSlow = j.slow || null;
      const files = new Set([...Object.values(this.voice || {}), ...Object.values(this.voiceSlow || {})].map(v => v[0]));
      const unlock = () => { try { this.actx = this.actx || new (window.AudioContext || window.webkitAudioContext)(); if (this.actx.state === 'suspended') this.actx.resume(); } catch (e) { /* no Web Audio */ } };
      addEventListener('pointerdown', unlock, { capture: true }); addEventListener('keydown', unlock, { capture: true });
      /* Normal clips load in the background; slow ones only when Slow is on. */
      for (const f of files) if (f.startsWith('n') || store.state.slow) this.fetchBuffer(f);
    } catch (e) { this.voice = null; }
  },
  fetchBuffer(file) {
    if (!this.buffers[file]) this.buffers[file] = fetch('voice/' + file).then(r => r.ok ? r.arrayBuffer() : null).catch(() => null);
    return this.buffers[file];
  },
  async playRecorded(text, rate) {
    const find = map => map && (map[text] || map[text.trim()] || map[text.trim().replace(/[.!?]+$/, '')] || map[text.trim() + '.']);
    const slow = rate < 0.95 && find(this.voiceSlow);
    const entry = slow || find(this.voice); if (!entry) return false;
    try {
      this.actx = this.actx || new (window.AudioContext || window.webkitAudioContext)();
      if (this.actx.state === 'suspended') await this.actx.resume();
      const key = 'decoded:' + entry[0];
      if (!this.buffers[key]) this.buffers[key] = this.fetchBuffer(entry[0]).then(ab => ab ? new Promise((ok, no) => this.actx.decodeAudioData(ab.slice(0), ok, no)) : null);
      const buf = await this.buffers[key]; if (!buf) return false;
      if (this.current) { try { this.current.stop(); } catch (e) { /* already ended */ } }
      const src = this.actx.createBufferSource(); src.buffer = buf; src.connect(this.actx.destination);
      this.current = src;
      await new Promise(resolve => { src.onended = resolve; src.start(0, entry[1], entry[2]); setTimeout(resolve, entry[2] * 1000 + 300); });
      return true;
    } catch (e) { return false; }
  },

  /* Speech to text, where this device offers it. Used to check what you said, never to grade you. */
  dict: null, micTarget: null,
  async initMic() {
    try { this.dict = window.claude && window.claude.use ? await Promise.race([window.claude.use('dictation'), new Promise(r => setTimeout(() => r(null), 9000))]) : null; } catch (e) { this.dict = null; }
    if (!this.dict) return;
    this.dict.onPartial(({ text }) => { if (this.micTarget) this.micTarget.partial(text); });
    this.dict.onFinal(({ text }) => { if (this.micTarget) this.micTarget.final(text); });
    this.dict.onState(({ state }) => { if (this.micTarget) this.micTarget.state(state); });
  },

  /* Interface sounds: small recorded files, never played on top of Korean audio. */
  sfx: {}, unlocked: false,
  loadSfx() {
    ['tap', 'right0', 'right1', 'right2', 'right3', 'right4', 'right5', 'wrong', 'step', 'done'].forEach(name => {
      const el = new Audio('sfx/' + name + '.wav'); el.preload = 'auto'; this.sfx[name] = el;
    });
    /* Phones only allow sound after a touch: wake every sound once on the first one. */
    const unlock = () => {
      if (this.unlocked) return; this.unlocked = true;
      Object.values(this.sfx).forEach(el => { el.muted = true; const p = el.play(); if (p) p.then(() => { el.pause(); el.currentTime = 0; el.muted = false; }).catch(() => { el.muted = false; }); });
    };
    addEventListener('pointerdown', unlock, { capture: true, once: true });
    addEventListener('keydown', unlock, { capture: true, once: true });
  },
  play(name, volume = 0.7) {
    if (!store.state.sounds) return;
    const el = this.sfx[name]; if (!el) return;
    const go = () => { try { el.muted = false; el.volume = volume; el.currentTime = 0; const p = el.play(); if (p) p.catch(() => {}); } catch (e) { /* no audio output */ } };
    const wait = this.lastKorean + 300 - Date.now();
    if (wait > 0) setTimeout(go, wait); else go();
  },
  tap() { this.play('tap', 0.35); },
  right() { this.play('right' + Math.min(this.streak, 5)); this.streak++; if (navigator.vibrate) navigator.vibrate(12); },
  wrong() { this.streak = 0; this.play('wrong'); if (navigator.vibrate) navigator.vibrate([18, 40, 18]); },
  stepDone() { this.play('step'); },
  sessionDone() { this.play('done', 0.8); }
};

/* ================= Session builder ================= */

function knownLetters(day) { return DAYS.slice(0, day).flatMap(d => d.letters); }

/* Letters a learner could confuse with the target: same type, same mouth place first. */
function choicesFor(target, pool, count) {
  const same = pool.filter(ch => ch !== target && isVowel(ch) === isVowel(target));
  const near = same.filter(ch => !isVowel(target) && LETTERS[ch].fam === LETTERS[target].fam);
  const rest = shuffle(same.filter(ch => !near.includes(ch)));
  return shuffle([target, ...[...shuffle(near), ...rest].slice(0, count - 1)]);
}

/* Reviews that are due, with a short rescue in front of anything that keeps slipping. */
function dueCards(easiestFirst) {
  const cards = [];
  let letters = store.dueLetters();
  if (easiestFirst) letters = letters.sort((a, b) => (store.item(b).step || 0) - (store.item(a).step || 0));
  letters.forEach(ch => {
    if (store.isSticky(ch)) {
      const L = LETTERS[ch], pool = L.kind === 'vowel' ? Object.keys(LETTERS).filter(isVowel) : Object.keys(LETTERS).filter(k => LETTERS[k].fam === L.fam);
      cards.push({ step: 'meet', ch, again: 'sticky' }, { step: 'ear', ch, pool }, { step: 'ear', ch, pool });
    }
    cards.push({ step: 'review', ch });
  });
  store.dueFinals().forEach(f => cards.push({ step: 'ear', final: f, lead: pick(['ㄱ', 'ㄴ', 'ㅁ', 'ㅅ']), graded: true }));
  store.dueSentences().forEach(id => {
    const S = findSentence(id);
    if (S && store.isSticky(id)) cards.push({ step: 'word', day: S.day, i: +id.split('-')[2], again: 'sticky' });
    cards.push({ step: 'recall', sid: id, graded: true });
  });
  return cards;
}

function buildWordSession(day) {
  const W = WORD_DAYS[day - 1];
  const cards = dueCards(false);
  W.sentences.forEach((x, i) => cards.push({ step: 'word', day, i }));
  cards.push({ step: 'pattern', day });
  W.sentences.forEach((x, i) => { if (x.parts.length >= 3) cards.push({ step: 'build', day, i }); });
  shuffle(W.sentences.map((x, i) => i)).forEach(i => cards.push({ step: 'recall', sid: sentenceId(day, i) }));
  W.style.forEach((x, k) => cards.push({ step: 'style', day, k }));
  cards.push({ step: 'shadow', day, i: 0 });
  return { kind: 'words', day, cards, index: 0, wrongRun: 0, retried: [], right: 0, total: 0, spent: 0, date: dateKey() };
}

/* Stage 1 check: the hardest contrasts by ear, then blocks to read. */
function buildCheckSession() {
  const sets = [['ㄱ', 'ㅋ', 'ㄲ'], ['ㄷ', 'ㅌ', 'ㄸ'], ['ㅂ', 'ㅍ', 'ㅃ'], ['ㅈ', 'ㅊ', 'ㅉ'], ['ㅓ', 'ㅗ'], ['ㅡ', 'ㅜ']];
  const ear = [];
  for (let i = 0; i < 12; i++) { const set = sets[i % sets.length]; ear.push({ step: 'ear', ch: pick(set), pool: set, fixed: true }); }
  const reads = shuffle(['가', '카', '까', '도', '토', '또', '바', '파', '빠', '어', '오', '으', '우', '한', '물', '밥']).slice(0, 8).map(text => ({ step: 'read', text }));
  return { kind: 'check', day: 0, cards: shuffle(ear).concat(reads), index: 0, wrongRun: 0, retried: [], right: 0, total: 0, spent: 0, date: dateKey() };
}

function buildSession(day, reviewOnly, opts = {}) {
  let cards = [];
  if (reviewOnly) { cards = dueCards(!!opts.easiest); if (opts.quick) cards = cards.slice(0, 12); }
  else cards = store.dueLetters().map(ch => ({ step: 'review', ch }));
  if (!reviewOnly && day && DAYS[day - 1].finals) {
    const [earCount, readCount] = ({ 10: [6, 4], 15: [8, 6], 20: [10, 8], 30: [12, 10] })[store.state.minutes] || [8, 6];
    FINALS.forEach(f => cards.push({ step: 'meet', final: f.ch }));
    [...shuffle(FINALS), ...shuffle(FINALS)].slice(0, earCount).forEach(f => cards.push({ step: 'ear', final: f.ch, lead: pick(['ㄱ', 'ㄴ', 'ㅁ', 'ㅅ']) }));
    FINAL_READS.slice(0, readCount).forEach(text => cards.push({ step: 'read', text }));
  } else if (!reviewOnly && day && DAYS[day - 1].changes) {
    CHANGES.forEach((g, gi) => g.items.forEach((it, k) => cards.push({ step: 'change', g: gi, k })));
    shuffle(CHANGES.flatMap(g => g.items)).forEach(it => cards.push({ step: 'read', text: it.ko, sound: it.sound }));
  } else if (!reviewOnly && day) {
    const fresh = DAYS[day - 1].letters, known = knownLetters(day);
    const vowels = known.filter(isVowel), consonants = known.filter(ch => !isVowel(ch));
    fresh.forEach(ch => cards.push({ step: 'meet', ch }));
    /* Minutes a day sets how many ear and reading questions a session holds. */
    const [earCount, readCount] = ({ 10: [6, 4], 15: [8, 6], 20: [10, 8], 30: [12, 10] })[store.state.minutes] || [8, 6];
    const earTargets = [...shuffle(fresh), ...shuffle(fresh), ...shuffle(fresh)].slice(0, earCount);
    earTargets.forEach(ch => cards.push({ step: 'ear', ch, pool: known }));
    const reads = [];
    for (let i = 0; i < readCount; i++) {
      const f = fresh[i % fresh.length];
      const c = isVowel(f) ? pick(consonants.length ? consonants : ['ㅇ']) : f;
      const v = isVowel(f) ? f : pick(vowels);
      const s = syllable(c, v);
      if (!reads.includes(s)) reads.push(s);
    }
    reads.forEach(text => cards.push({ step: 'read', text }));
    fresh.forEach(ch => { cards.push({ step: 'write', ch, mode: 'trace' }); cards.push({ step: 'write', ch, mode: 'memory' }); });
  }
  return { day, reviewOnly, quick: !!opts.quick, cards, index: 0, wrongRun: 0, retried: [], right: 0, total: 0, spent: 0, date: dateKey() };
}

/* ================= Screens ================= */

let session = null;
let keyHandler = null;
function setKeys(fn) { keyHandler = fn; }
addEventListener('keydown', e => { if (keyHandler && ((!e.metaKey && !e.ctrlKey) || e.key === 'z')) keyHandler(e); });

function show(html, className) {
  $app.innerHTML = `<div class="screen ${className || ''}">${html}</div>`;
  $app.className = store.state.hand === 'left' ? 'hand-left' : '';
  setKeys(null);
  return $app.firstElementChild;
}
function on(root, selector, handler) { root.querySelectorAll(selector).forEach(el => el.addEventListener('click', e => { audio.tap(); handler(e, el); })); }

function ambientConfetti() {
  const colors = ['#F0412E', '#2F7BEA', '#FFD62E', '#3DBE5A', '#36B7F0', '#FF8A1F'];
  const spots = [[6, 10], [88, 16], [12, 84], [80, 88], [48, 6], [94, 52]];
  return '<div class="confetti">' + spots.map(([x, y], i) => i % 2
    ? `<i style="left:${x}%;top:${y}%;width:34px;height:10px;border-radius:5px;background:${colors[i]};transform:rotate(${i * 37}deg)"></i>`
    : `<i style="left:${x}%;top:${y}%;width:16px;height:16px;border-radius:50%;background:${colors[i]}"></i>`).join('') + '</div>';
}

/* A single burst that falls with gravity: bars tumble, dots drift. */
function burstConfetti(root) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const layer = document.createElement('div'); layer.className = 'confetti'; root.appendChild(layer);
  const colors = ['#F0412E', '#2F7BEA', '#F45FCB', '#FFD62E', '#3DBE5A', '#36B7F0', '#FF8A1F'];
  const W = root.clientWidth, H = root.clientHeight;
  const pieces = Array.from({ length: 16 }, (_, i) => {
    const el = document.createElement('i'), bar = i % 2 === 0;
    el.style.cssText = `width:${bar ? 30 : 14}px;height:${bar ? 9 : 14}px;border-radius:${bar ? 5 : 7}px;background:${colors[i % colors.length]};left:0;top:0`;
    layer.appendChild(el);
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.9, speed = 520 + Math.random() * 420;
    return { el, bar, x: W / 2, y: H * 0.55, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, rot: Math.random() * 360, spin: (Math.random() - 0.5) * 720, sway: Math.random() * 6 };
  });
  let last = performance.now(); const t0 = last;
  (function frame(now) {
    const dt = Math.min(0.033, (now - last) / 1000); last = now;
    pieces.forEach(p => {
      p.vy += 1500 * dt; p.vx *= 0.985; p.x += (p.vx + Math.sin((now - t0) / 140 + p.sway) * 40) * dt; p.y += p.vy * dt; p.rot += p.spin * dt;
      p.el.style.transform = `translate(${p.x}px,${p.y}px) rotate(${p.bar ? p.rot : 0}deg)`;
    });
    if (now - t0 < 1900) requestAnimationFrame(frame); else layer.remove();
  })(last);
}

/* ---------- Open (home) ----------
   Laid out on the approved design grid: 1440 x 900 on the computer, 390 x 844 on the phone.
   Every position below is in design pixels; the CSS scales them with one unit, --u. */
const OPEN_LAYOUT = {
  wide: {
    slots: { A: [90, 100, 460], B: [410, 500, 400], C: [30, 550, 300], D: [560, 40, 190], E: [596, 300, 120] },
    confetti: [[19, 277, 'bar', '#F4F3EF', 60], [680, 50, 'dot', '#F0412E', 40], [752, 214, 'bar', '#36B7F0', 40], [683, 327, 'dot', '#3DBE5A', 26], [36, 630, 'dot', '#2F7BEA', 40], [227, 647, 'bar', '#FF8A1F', -60], [457, 655, 'dot', '#FFD62E', 26], [636, 576, 'bar', '#F4F3EF', 20], [691, 757, 'dot', '#F0412E', 26], [547, 805, 'bar', '#7B4BF5', -45], [27, 851, 'dot', '#3DBE5A', 26], [1175, 43, 'dot', '#2F7BEA', 26], [1367, 73, 'bar', '#F4F3EF', -30], [1380, 310, 'dot', '#FFD62E', 40]]
  },
  tall: {
    slots: { A: [120, -10, 300], B: [-10, 215, 150], C: [275, 290, 110], D: [14, 70, 84], E: [318, 196, 64] },
    confetti: [[20, 60, 'dot', '#36B7F0', 20], [64, 132, 'bar', '#F4F3EF', 60], [34, 682, 'dot', '#F0412E', 20], [108, 660, 'bar', '#36B7F0', 25], [196, 674, 'dot', '#FFD62E', 18], [312, 668, 'bar', '#FF8A1F', -55]]
  }
};

function openArt(letters, slots) {
  const cons = letters.filter(ch => !isVowel(ch)), vowels = letters.filter(isVowel);
  const placed = {}; const order = ['A', 'C', 'D', 'E'];
  const ringed = cons.find(ch => LETTERS[ch].kind !== 'plain');
  if (ringed) placed.B = ringed;
  cons.filter(ch => ch !== ringed).forEach(ch => { const slot = (placed.B ? order : ['A', 'B', 'C', 'D', 'E']).find(k => !placed[k]); if (slot) placed[slot] = ch; });
  const box = ([x, y, d]) => `left:calc(${x} * var(--u));top:calc(${y} * var(--u));--d:calc(${d} * var(--u))`;
  let html = Object.entries(placed).map(([slot, ch]) => {
    const L = LETTERS[ch], f = FAMILIES[L.fam];
    return `<div class="disc ${L.kind}" style="${box(slots[slot])};--c:${f.color};--lab:${f.label}"><span>${ch}</span></div>`;
  }).join('');
  /* Vowels stand as bars inside whichever big slots are still free. */
  const free = ['C', 'B', 'A'].filter(k => !placed[k]);
  if (vowels.length && free.length) {
    const per = Math.ceil(vowels.length / free.length);
    free.forEach((slot, i) => {
      const group = vowels.slice(i * per, (i + 1) * per); if (!group.length) return;
      const [x, y, d] = slots[slot], h = d * 0.86, w = Math.min(h * 0.42, (d - 12 * (group.length - 1)) / group.length), gap = (d - w * group.length) / (group.length + 1);
      html += group.map((ch, j) => `<div class="bar" style="left:calc(${x + gap + j * (w + gap)} * var(--u));top:calc(${y + (d - h) / 2} * var(--u));--d:calc(${h} * var(--u));width:calc(${w} * var(--u))">${ch}</div>`).join('');
    });
  }
  return html;
}

function openConfetti(L, tall) {
  return L.confetti.map(([x, y, kind, color, r]) => kind === 'dot'
    ? `<i style="left:calc(${x} * var(--u));top:calc(${y} * var(--u));width:calc(${r} * var(--u));height:calc(${r} * var(--u));border-radius:50%;background:${color}"></i>`
    : `<i style="left:calc(${x} * var(--u));top:calc(${y} * var(--u));width:calc(${tall ? 9 : 12} * var(--u));height:calc(${tall ? 30 : 44} * var(--u));border-radius:calc(6 * var(--u));background:${color};transform:rotate(${r}deg)" data-rot="${r}"></i>`).join('');
}

/* Ambient confetti: a slow, endless fall. Bars tumble, dots drift, every piece sways on its own.
   It sits behind the text and buttons, and stops when the screen changes. */
function animateConfetti(root) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const layer = root.querySelector('.confetti'), box = root.querySelector('.o-box') || root;
  if (!layer) return;
  const pieces = [...layer.children].map((el, i) => ({
    el, bar: el.dataset.rot !== undefined, rot: +(el.dataset.rot || 0), y: 0,
    speed: 16 + (i * 37 % 22), sway: 10 + (i * 53 % 16), pace: 2600 + (i * 419 % 2200), spin: (i % 2 ? 1 : -1) * (24 + (i * 29 % 40)), phase: i * 1.7
  }));
  let last = performance.now();
  (function frame(now) {
    if (!layer.isConnected) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const H = box.clientHeight;
    pieces.forEach(p => {
      p.y += p.speed * dt; if (p.bar) p.rot += p.spin * dt;
      if (p.el.offsetTop + p.y > H + 30) p.y -= H + 90;
      const x = Math.sin(now / p.pace + p.phase) * p.sway;
      p.el.style.transform = `translate(${x.toFixed(1)}px,${p.y.toFixed(1)}px) rotate(${p.rot.toFixed(1)}deg)`;
    });
    requestAnimationFrame(frame);
  })(last);
}

/* Word cards for a Stage 2 day: tilted colour cards, as in the design. */
function wordArt(W, tall) {
  const spots = tall ? [[84, 34, 150, 116, 6, '#F0412E', 62], [205, 250, 172, 112, 3, '#3DBE5A', 46], [14, 222, 150, 122, -6, '#FFD62E', 50]]
    : [[160, 130, 430, 300, 6, '#F0412E', 150], [-14, 530, 370, 236, 3, '#3DBE5A', 112], [372, 490, 316, 232, -6, '#FFD62E', 120]];
  return W.cards.map(([ko, en], i) => { const [x, y, w, h, r, c, f] = spots[i];
    return `<div class="w-card" style="left:calc(${x} * var(--u));top:calc(${y} * var(--u));width:calc(${w} * var(--u));height:calc(${h} * var(--u));background:${c};transform:rotate(${r}deg);--f:calc(${f * Math.min(1, 2 / [...ko].length)} * var(--u))"><b lang="ko">${ko}</b><span>${en}</span></div>`; }).join('');
}

function daysSince(key) {
  const toDay = k => { const [y, m, d] = k.split('-').map(Number); return Date.UTC(y, m - 1, d) / 86400000; };
  return Math.round(toDay(dateKey()) - toDay(key));
}

function screenOpen() {
  if (!navigator.onLine && !store.synced && !Object.keys(store.items).length) { screenOffline(); return; }
  const st = store.state, today = dateKey();
  const stageDone = st.dayDone >= DAYS.length;
  const doneToday = st.lastDone === today;
  const day = Math.min(st.dayDone + 1, DAYS.length), D = DAYS[day - 1];
  const c = store.counts();
  const lessonToday = !stageDone && !doneToday;
  const minutes = lessonToday ? (st.minutes || 15) : Math.max(2, Math.ceil(c.due / 4));

  const waiting = savedSession();
  const wordsOpen = stageDone && (st.wordDone || 0) < WORD_DAYS.length, wordDay = (st.wordDone || 0) + 1;
  const W = wordsOpen ? WORD_DAYS[wordDay - 1] : null;
  let hero, title, sub, go, label, badge = stageDone ? DAYS.length + Math.min(wordDay, WORD_DAYS.length) : day;
  if (waiting) {
    const left = waiting.cards.length - waiting.index, src = waiting.kind === 'words' ? WORD_DAYS : DAYS;
    hero = waiting.day ? src[waiting.day - 1].hero : '복습'; title = waiting.day ? src[waiting.day - 1].title : 'Reviews';
    sub = `Paused · ${left} ${left === 1 ? 'step' : 'steps'} left`; go = 'resume'; label = 'Continue';
  } else if ((lessonToday || (W && !doneToday)) && st.lastDone && daysSince(st.lastDone) >= 7 && st.returned !== today && c.due) {
    hero = '어서 와'; title = 'Welcome back'; sub = `Easiest first · ${c.due} waiting`; go = 'return'; label = 'Begin';
  } else if (lessonToday) { hero = D.hero; title = D.title; sub = `${D.finals ? FINALS.length + ' endings' : D.changes ? CHANGES.length + ' sound changes' : D.letters.length + ' new sounds'} · ${minutes} minutes`; go = 'lesson'; label = 'Begin'; }
  else if (W && !doneToday) { hero = W.hero; title = W.title; sub = `${W.cards.length} words · 1 pattern · ${st.minutes || 15} min`; go = 'words'; label = 'Begin'; }
  else if (c.due) { hero = '복습'; title = 'Reviews are waiting'; sub = `${c.due} to review · ${minutes} minutes`; go = 'review'; label = 'Review'; }
  else if (W) { hero = '끝'; title = 'All done for today'; sub = `Day ${badge} opens tomorrow`; go = 'words'; label = `Start day ${badge} now`; }
  else if (stageDone) {
    const next = SCENES.find(sc => !(st.scenes || []).includes(sc.id) && sceneReadiness(sc).pct >= SCENE_READY);
    hero = '장면'; title = next ? next.title : 'Scenes and your own lines';
    sub = next ? `A short scene · ${sceneReadiness(next).pct}% of its words known` : 'Bring a line from a show you watch';
    go = next ? 'scene:' + SCENES.indexOf(next) : 'lines'; label = next ? 'Watch' : 'My lines';
  }
  else { hero = '끝'; title = 'All done for today'; sub = `Day ${day} opens tomorrow`; go = 'ahead'; label = `Start day ${day} now`; }

  const tall = matchMedia('(max-width: 760px)').matches;
  const L = tall ? OPEN_LAYOUT.tall : OPEN_LAYOUT.wide;
  const [ax, ay, ad] = L.slots.A, [bx, by, bd] = L.slots.B;
  const artLetters = d => d.art || d.letters;
  const sceneArt = go && go.startsWith('scene:') ? (() => { const sc = SCENES[+go.slice(6)];
      return `<div class="w-card" style="left:calc(${tall ? 40 : 120} * var(--u));top:calc(${tall ? 60 : 160} * var(--u));width:calc(${tall ? 310 : 560} * var(--u));height:calc(${tall ? 230 : 400} * var(--u));background:${sc.color};transform:rotate(-4deg);--f:calc(${tall ? 44 : 86} * var(--u))"><span>${sc.title}</span><b lang="ko">${sc.lines[0].ko}</b><span>${sc.lines[0].en}</span></div>`; })() : '';
  const art = sceneArt ? sceneArt : waiting && waiting.day && waiting.kind === 'words' ? wordArt(WORD_DAYS[waiting.day - 1], tall) : !waiting && W && go === 'words' && label === 'Begin' ? wordArt(W, tall)
    : waiting && waiting.day ? openArt(artLetters(DAYS[waiting.day - 1]), L.slots) : lessonToday && !waiting ? openArt(artLetters(D), L.slots)
    : `<div class="disc" style="left:calc(${ax} * var(--u));top:calc(${ay} * var(--u));--d:calc(${ad} * var(--u));--c:${FAMILIES.lips.color}"></div>
       <div class="bar" style="left:calc(${bx + bd * 0.3} * var(--u));top:calc(${by} * var(--u));--d:calc(${bd} * var(--u));width:calc(${bd * 0.2} * var(--u))"></div>`;
  const confetti = openConfetti(L, tall);
  const heroSize = Math.min(1, 2 / [...hero].length);

  const root = show(`
    <div class="o-box">
      <div class="confetti">${confetti}</div>
      <div class="o-art">${art}</div>
      <div class="o-hero" lang="ko" style="--fit:${heroSize}">${hero}</div>
      <div class="o-info"><h1>${title}</h1><p>${sub}</p></div>
      <div class="o-badge" aria-label="Day ${badge}"><i></i><i></i><i></i><i></i><span><small>DAY</small><b>${badge}</b></span></div>
      <div class="o-actions">
        ${go ? `<button class="o-begin" data-go="${go}"><i></i>${label}</button>` : ''}
        <div class="o-links"><button data-go="map"><i class="glyph"></i>Sound map</button></div>
      </div>
      <div class="o-more">
        <button data-go="map" class="tall-only"><i class="glyph"></i>Sound map</button>
        ${stageDone || st.wordDone ? '<button data-go="wordsroom">Words</button><button data-go="scenes">Scenes</button>' : ''}
        <button data-go="notebook" class="wide-only">Notebook</button>
        ${c.due && go && go !== 'review' && go !== 'return' ? `<button data-go="quick">Quick five</button>` : ''}
        <button data-go="path">Path</button>
        <button data-go="settings">Settings</button>
      </div>
    </div>`, 'open');
  on(root, '[data-go]', (e, el) => {
    const where = el.dataset.go;
    if (where === 'resume') resumeSession();
    else if (where === 'quick') startSession(0, true, false, { quick: true });
    else if (where === 'return') startSession(0, true, false, { easiest: true });
    else if (where === 'scenes') screenScenes();
    else if (where === 'lines') screenMyLines();
    else if (where.startsWith('scene:')) screenScene(+where.slice(6));
    else if (where === 'wordsroom') screenWords();
    else if (where === 'words') startSession(wordDay, false, true);
    else if (where === 'lesson' || where === 'ahead') startSession(day, false);
    else if (where === 'review') startSession(0, true);
    else if (where === 'map') screenMap(); else if (where === 'path') screenPath(); else if (where === 'notebook') screenNotebook(); else screenSettings();
  });
  animateConfetti(root);
  setKeys(e => { if (e.key === 'Enter') { const b = root.querySelector('.o-begin'); if (b) b.click(); } });
}

/* ---------- Welcome and Set up · first run only ---------- */
function screenWelcome() {
  const tall = matchMedia('(max-width: 760px)').matches;
  const discs = tall
    ? [['ㅁ', 133, 73, 200], ['ㄴ', 42, 238, 135], ['ㄱ', 280, 274, 115]]
    : [['ㅁ', 910, 150, 400], ['ㄴ', 725, 485, 270], ['ㄱ', 1205, 555, 230]];
  const labels = { 'ㅁ': '#FFD62E', 'ㄴ': '#F45FCB', 'ㄱ': '#36B7F0' };
  const art = discs.map(([ch, x, y, d]) => `<div class="disc" style="position:absolute;left:calc(${x} * var(--u));top:calc(${y} * var(--u));--d:calc(${d} * var(--u));--c:${FAMILIES[LETTERS[ch].fam].color};--lab:${labels[ch]}"><span>${ch}</span></div>`).join('');
  const bits = tall ? [[44, 50, 'dot', '#36B7F0', 20], [372, 40, 'bar', '#FF8A1F', -30], [218, 402, 'dot', '#FFD62E', 14]]
    : [[720, 110, 'dot', '#36B7F0', 40], [1392, 70, 'bar', '#FF8A1F', -30], [1076, 816, 'dot', '#FFD62E', 30]];
  const root = show(`
    <div class="o-box">
      <div class="confetti">${openConfetti({ confetti: bits }, tall)}</div>
      ${art}
      <div class="w-hero" lang="ko">안녕</div>
      <div class="w-copy"><p>Korean for what you actually watch.</p><p class="dim-text">Sounds first, then words, then real scenes.</p></div>
      <div class="o-actions"><button class="o-begin plain" data-act="start">Start</button></div>
    </div>`, 'open welcome');
  animateConfetti(root);
  on(root, '[data-act="start"]', screenSetup);
  setKeys(e => { if (e.key === 'Enter') screenSetup(); });
}

function screenSetup() {
  const st = store.state;
  const pills = (key, options) => `<div class="s-pills">${options.map(([value, label]) => `<button data-key="${key}" data-value="${value}" class="${String(st[key]) === String(value) ? 'on' : ''}">${label}</button>`).join('')}</div>`;
  const root = show(`
    <div class="o-box">
      <div class="s-hero" lang="ko">시작</div>
      <div class="s-sub">Three quick choices. You can change them later.</div>
      <div class="s-rows">
        <div><span>Minutes a day</span>${pills('minutes', [[10, '10'], [15, '15'], [20, '20'], [30, '30']])}</div>
        <div><span>Writing hand</span>${pills('hand', [['right', 'Right'], ['left', 'Left']])}</div>
        <div><span>Can you read Hangul yet?</span>${pills('reads', [['no', 'Not yet'], ['some', 'A little'], ['yes', 'Yes']])}</div>
      </div>
      <div class="o-actions"><button class="o-begin plain" data-act="go">Continue</button></div>
    </div>`, 'open setup');
  on(root, '.s-pills button', (e, el) => {
    const raw = el.dataset.value; store.state[el.dataset.key] = /^\d+$/.test(raw) ? +raw : raw;
    el.parentElement.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === el));
  });
  const finish = () => {
    if (store.state.reads === 'yes') {
      /* Already reads Hangul: every letter goes into review, spread over a week, and Stage 2 opens. */
      Object.keys(LETTERS).forEach((ch, i) => { if (!(store.item(ch) && store.item(ch).seen)) store.saveItem(ch, { step: 2, due: dateKey(1 + (i % 7)), seen: true }); });
      store.saveState({ setup: true, dayDone: DAYS.length });
    } else store.saveState({ setup: true });
    screenOpen();
  };
  on(root, '[data-act="go"]', finish);
  setKeys(e => { if (e.key === 'Enter') finish(); });
}

/* ---------- Notebook · a full writing page for the pen display ----------
   Design grid 1920 x 1080. One page per letter of the day.
   Each row runs Look, Trace x2, Copy x3, From memory x2; the last row is a whole word. */
function screenNotebook(page = 0) {
  const st = store.state;
  const day = Math.max(1, Math.min(st.lastDone === dateKey() ? st.dayDone : st.dayDone + 1, DAYS.length));
  let di = day - 1; while (di > 0 && !DAYS[di].letters.length) di--;
  const D = DAYS[di], letters = D.letters, ch = letters[Math.min(page, letters.length - 1)];
  const known = knownLetters(day), vowels = known.filter(isVowel);
  const pair = isVowel(ch) ? [syllable('ㅇ', ch), syllable(known.find(k => !isVowel(k)) || 'ㅇ', ch)]
    : [syllable(ch, vowels[0]), syllable(ch, vowels[1] || vowels[0])];
  const rows = [ch, pair[0], pair[1], D.word.ko];
  const kinds = ['look', 'trace', 'trace', 'copy', 'copy', 'copy', 'memory', 'memory'];
  const wideKinds = ['look', 'trace', 'copy', 'memory'];
  const rowHTML = (text, r) => {
    const wide = r === 3, list = wide ? wideKinds : kinds;
    return `<div class="n-row ${wide ? 'wide' : ''}" data-row="${r}" style="top:calc(${212 + r * 184} * var(--u))">
      <button class="n-play" data-say="${text}" aria-label="Hear this row"><i></i></button>
      ${list.map((kind, k) => `<div class="n-cell ${kind}" data-kind="${kind}" style="left:calc(${wide ? 144 + k * 344 : 144 + k * 172} * var(--u))">
        ${kind === 'look' && r === 0 && STROKES[text] ? `<span class="n-model sk-model">${strokeSVG(text, 'small')}</span>` : kind === 'look' || kind === 'trace' ? `<span class="n-model" lang="ko">${text}</span>` : ''}${kind === 'look' ? '' : '<canvas></canvas>'}</div>`).join('')}
    </div>`;
  };
  const total = 3 * 7 + 3;
  const root = show(`
    <div class="n-box">
      <div class="n-rail">
        <button class="n-close" data-act="home" aria-label="Close the notebook">×</button>
        ${letters.map((l, i) => `<button class="n-tab ${i === page ? 'on' : ''}" data-page="${i}" style="top:calc(${196 + i * 140} * var(--u))" aria-label="${l}">${shapeHTML(l)}</button>`).join('')}
        <div class="n-note" style="top:calc(${216 + letters.length * 140} * var(--u))">Today’s<br>letters</div>
      </div>
      <h1 class="n-title" lang="ko">쓰기 공책</h1>
      <p class="n-sub">Fill each row left to right. The help fades as you go.</p>
      <div class="n-tools"><button class="btn outline" data-act="undo">Undo</button><button class="btn outline" data-act="clear">Clear row</button><button class="btn dark" data-act="home">Done</button></div>
      <div class="n-heads"><span style="left:calc(444 * var(--u))">LOOK</span><span style="left:calc(616 * var(--u))">TRACE</span><span style="left:calc(960 * var(--u))">COPY</span><span style="left:calc(1476 * var(--u))">FROM MEMORY</span></div>
      <div class="n-rows">${rows.map(rowHTML).join('')}</div>
      <p class="n-count">Page ${page + 1} of ${letters.length}  ·  <span id="nFilled">0</span> of ${total} cells filled</p>
      <p class="n-hint">The model hides itself when you reach the memory cells. Tap the yellow cell to see it again. Tap a black disc to hear the row.</p>
      ${page < letters.length - 1 ? '<button class="btn outline n-next" data-act="next">Next page</button>' : ''}
    </div>`, 'notebook');

  const strokes = [];           // every finished stroke, for Undo
  let activeRow = 0;
  const pageKey = 'sori.nb.' + D.hero + '.' + page;
  let saved = []; try { saved = JSON.parse(localStorage.getItem(pageKey) || '[]'); } catch (e) { saved = []; }
  const cells = [...root.querySelectorAll('.n-cell canvas')].map(canvas => {
    const cell = { canvas, ctx: canvas.getContext('2d'), row: +canvas.closest('.n-row').dataset.row, kind: canvas.parentElement.dataset.kind, strokes: [] };
    const fit = () => { const r = canvas.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; canvas.width = r.width * dpr; canvas.height = r.height * dpr; cell.ctx.setTransform(dpr, 0, 0, dpr, 0, 0); cell.ctx.lineCap = cell.ctx.lineJoin = 'round'; cell.ctx.strokeStyle = '#0D0D0D'; cell.scale = r.width / 160; };
    fit();
    const point = e => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top, e.pressure || 0.5]; };
    let current = null;
    canvas.addEventListener('pointerdown', e => {
      current = [point(e)]; canvas.setPointerCapture(e.pointerId); activeRow = cell.row;
      if (cell.kind === 'memory') canvas.closest('.n-row').classList.add('hide-model');
    });
    canvas.addEventListener('pointermove', e => {
      if (!current) return; const p = point(e), q = current[current.length - 1];
      cell.ctx.lineWidth = (4 + p[2] * 8) * cell.scale; cell.ctx.beginPath(); cell.ctx.moveTo(q[0], q[1]); cell.ctx.lineTo(p[0], p[1]); cell.ctx.stroke(); current.push(p);
    });
    const end = () => { if (!current) return; cell.strokes.push(current); strokes.push(cell); current = null; count(); keep(); };
    canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);
    return cell;
  });
  const redraw = cell => {
    cell.ctx.clearRect(0, 0, cell.canvas.width, cell.canvas.height);
    cell.strokes.forEach(st => { for (let i = 1; i < st.length; i++) { cell.ctx.lineWidth = (4 + st[i][2] * 8) * cell.scale; cell.ctx.beginPath(); cell.ctx.moveTo(st[i - 1][0], st[i - 1][1]); cell.ctx.lineTo(st[i][0], st[i][1]); cell.ctx.stroke(); } });
  };
  /* What was written stays on this device, as points relative to the cell size. */
  const keep = () => { try { localStorage.setItem(pageKey, JSON.stringify(cells.map(c => c.strokes.map(st => st.map(([x, y, p]) => [Math.round(x / c.scale), Math.round(y / c.scale), Math.round(p * 10) / 10]))))); } catch (e) { /* full or blocked */ } };
  cells.forEach((c, i) => { (saved[i] || []).forEach(st => c.strokes.push(st.map(([x, y, p]) => [x * c.scale, y * c.scale, p]))); if (c.strokes.length) { redraw(c); if (c.kind === 'memory') c.canvas.closest('.n-row').classList.add('hide-model'); } });
  const count = () => {
    root.querySelector('#nFilled').textContent = cells.filter(c => c.strokes.length).length;
    const next = cells.find(c => !c.strokes.length);
    cells.forEach(c => c.canvas.parentElement.classList.toggle('next', c === next));
  };
  count();
  on(root, '[data-act="undo"]', () => { const cell = strokes.pop(); if (cell) { cell.strokes.pop(); redraw(cell); count(); keep(); } });
  on(root, '[data-act="clear"]', () => {
    cells.filter(c => c.row === activeRow).forEach(c => { c.strokes = []; redraw(c); });
    for (let i = strokes.length - 1; i >= 0; i--) if (strokes[i].row === activeRow) strokes.splice(i, 1);
    root.querySelector(`.n-row[data-row="${activeRow}"]`).classList.remove('hide-model'); count(); keep();
  });
  on(root, '[data-act="home"]', screenOpen);
  on(root, '[data-act="next"]', () => screenNotebook(page + 1));
  on(root, '.n-tab', (e, el) => screenNotebook(+el.dataset.page));
  root.querySelectorAll('.n-play').forEach(el => el.addEventListener('click', () => audio.say(el.dataset.say)));
  root.querySelectorAll('.n-cell.look').forEach(el => el.addEventListener('click', () => el.closest('.n-row').classList.remove('hide-model')));
  setKeys(e => { if (e.key === 'Escape') screenOpen(); else if ((e.ctrlKey || e.metaKey) && e.key === 'z') root.querySelector('[data-act="undo"]').click(); });
}

/* ---------- Words · the core kit ---------- */
/* Colour shows where a word starts in the mouth: the family of its first consonant. */
function wordColor(ko) {
  const code = ko.charCodeAt(0) - 0xAC00;
  if (code < 0 || code > 11171) return 'var(--paper)';
  const L = LETTERS[INITIALS[Math.floor(code / 588)]];
  return L && L.fam ? FAMILIES[L.fam].color : 'var(--paper)';
}

function screenWords() {
  const added = Object.values(store.items).filter(it => /^w-/.test(it.ch || '') && it.seen).map(it => [it.ch.slice(2), it.en || '']);
  const kit = [...DICT.entries()].filter(([, d]) => d.day > 0).map(([ko, d]) => [ko, d.en, d.day]);
  const anyKnown = kit.some(([ko]) => knownWord(ko)) || added.length;
  if (!anyKnown) { screenWordsEmpty(); return; }
  const due = store.dueSentences().length;
  const tile = (ko, en, known) => `<button class="wd-tile ${known ? 'known' : ''}" ${known ? '' : 'disabled'} data-ko="${ko}" style="${known ? '--c:' + wordColor(ko) : ''}"><b lang="ko">${ko}</b><span>${en}</span></button>`;
  const root = show(`<div class="room words">
    <div class="r-head"><div><h1 lang="ko">단어</h1><p>Your core kit. Colour shows where the word starts in your mouth; grey ones are still ahead.</p></div>
      <div class="r-tools"><button class="r-back" data-act="home">Today</button>${due ? `<button class="o-begin small" data-act="review"><i></i>Review ${due}</button>` : ''}</div></div>
    <div class="wd-grid">${kit.map(([ko, en]) => tile(ko, en, knownWord(ko))).join('')}</div>
    ${added.length ? `<h2 class="r-sub">Added from scenes and your lines</h2><div class="wd-grid">${added.map(([ko, en]) => tile(ko, en, true)).join('')}</div>` : ''}
  </div>`, 'roomscreen');
  on(root, '[data-act="home"]', screenOpen);
  on(root, '[data-act="review"]', () => startSession(0, true));
  root.querySelectorAll('.wd-tile.known').forEach(el => el.addEventListener('click', () => audio.say(el.dataset.ko)));
  setKeys(e => { if (e.key === 'Escape') screenOpen(); });
}

function screenWordsEmpty() {
  const tall = matchMedia('(max-width: 760px)').matches;
  const frames = (tall ? [[150, 70, 200, 130, -4], [40, 230, 150, 100, 5], [220, 250, 150, 110, -6]] : [[760, 150, 300, 190, 6], [650, 410, 210, 140, -5], [930, 430, 220, 150, 4]])
    .map(([x, y, w, h, r]) => `<i class="ghost-card" style="left:calc(${x} * var(--u));top:calc(${y} * var(--u));width:calc(${w} * var(--u));height:calc(${h} * var(--u));transform:rotate(${r}deg)"></i>`).join('');
  const root = show(`<div class="o-box">${frames}
      <div class="w-hero" lang="ko">단어</div>
      <div class="w-copy"><p>No words here yet.</p><p class="dim-text">They start arriving in stage 2, right after the alphabet.</p></div>
      <div class="o-actions"><button class="o-begin plain" data-act="home">Back to today</button></div></div>`, 'open welcome');
  on(root, '[data-act="home"]', screenOpen);
  setKeys(e => { if (e.key === 'Escape' || e.key === 'Enter') screenOpen(); });
}

/* ---------- Scenes · short dialogues built from words you know ---------- */
function sceneKeys(sc) { return [...new Set(sc.lines.flatMap(l => l.t.map(t => t[2])).filter(Boolean))]; }
function sceneReadiness(sc) { const keys = sceneKeys(sc), known = keys.filter(knownWord).length; return { known, total: keys.length, pct: Math.round(known / keys.length * 100) }; }
const SCENE_READY = 60;

function screenScenes() {
  const root = show(`<div class="room scenes">
    <div class="r-head"><div><h1 lang="ko">장면</h1><p>Short scenes built from words you know. Bright ones are ready; grey ones need a few more words.</p></div>
      <div class="r-tools"><button class="r-back" data-act="home">Today</button><button class="o-begin small" data-act="lines">My lines</button></div></div>
    <div class="sc-grid">${SCENES.map((sc, n) => {
      const r = sceneReadiness(sc), ready = r.pct >= SCENE_READY, need = Math.max(1, Math.ceil(sc.lines.length && (SCENE_READY / 100) * r.total) - r.known);
      const dots = Array.from({ length: 10 }, (_, i) => `<i class="${i < Math.round(r.pct / 10) ? 'on' : ''}"></i>`).join('');
      return `<button class="sc-card ${ready ? 'ready' : ''}" data-n="${n}" style="--c:${sc.color}"><small>${sc.title}</small><b lang="ko">${sc.lines[0].ko}</b>
        <span class="sc-foot"><span class="sc-dots">${dots}</span><em>${ready ? 'You know ' + r.pct + '%' : 'Needs ' + need + ' more ' + (need === 1 ? 'word' : 'words')}</em></span></button>`;
    }).join('')}</div>
  </div>`, 'roomscreen');
  on(root, '[data-act="home"]', screenOpen);
  on(root, '[data-act="lines"]', screenMyLines);
  on(root, '.sc-card', (e, el) => screenScene(+el.dataset.n));
  setKeys(e => { if (e.key === 'Escape') screenOpen(); });
}

/* One scene: three passes (English shown, Korean only, listen only), and any word can be tapped and added. */
function screenScene(n, pass = 0) {
  const sc = SCENES[n], r = sceneReadiness(sc);
  const passes = ['With English', 'Korean only', 'Listen only'];
  const line = (l, i) => `<div class="sc-line" data-i="${i}">
      <p class="sc-ko" lang="ko" ${pass === 2 ? 'hidden' : ''}>${l.t.map(([surface], k) => `<button class="tok" data-i="${i}" data-k="${k}">${surface}</button>`).join(' ')}</p>
      ${pass === 0 ? `<p class="sc-en">${l.en}</p>` : ''}
      ${pass === 2 ? `<button class="sc-hidden" data-i="${i}">Line ${i + 1} · tap to hear</button>` : ''}
    </div>`;
  const root = show(`
    <div class="l-top"><button class="close" aria-label="Back to scenes">×</button><div class="seg-bar">${passes.map((p, i) => `<i class="${i < pass ? 'on' : i === pass ? 'now' : ''}"></i>`).join('')}</div></div>
    <div class="field"><div class="field-mid">${recordHTML}</div><div class="field-foot">Tap the record to hear the whole scene</div></div>
    <div class="paper">
      <div class="paper-body">
        <div class="step-name">${sc.title}</div><div class="step-hero" lang="ko">장면</div>
        <div class="seg light">${passes.map((p, i) => `<button data-pass="${i}" class="${i === pass ? 'on' : ''}">${p}</button>`).join('')}</div>
        <p class="quote small">${pass === 2 ? 'Just listen. Catch what you can.' : 'Tap any word you don’t know.'}</p>
        <div class="sc-lines">${sc.lines.map(line).join('')}</div>
        <div class="tok-panel" hidden></div>
      </div>
      <div class="paper-foot sc-bar"><span>You know ${r.known} of ${r.total} words</span><button class="btn dark" data-act="next">${pass < 2 ? 'Next pass' : 'Next scene'}</button></div>
    </div>`, 'lesson scene');
  root.style.setProperty('--field', sc.color);
  on(root, '.close', screenScenes);
  let playing = false;
  const playAll = async () => {
    if (playing) return; playing = true;
    for (let i = 0; i < sc.lines.length; i++) {
      if (!root.isConnected) break;
      root.querySelectorAll('.sc-line').forEach(el => el.classList.toggle('now', +el.dataset.i === i));
      await audio.say(sc.lines[i].ko);
      await new Promise(r2 => setTimeout(r2, 350));
    }
    root.querySelectorAll('.sc-line').forEach(el => el.classList.remove('now'));
    playing = false;
    if (pass === 0 && !store.state.scenes?.includes(sc.id)) store.saveState({ scenes: [...(store.state.scenes || []), sc.id] });
  };
  root.querySelector('.record').addEventListener('click', playAll);
  root.querySelectorAll('.sc-hidden').forEach(el => el.addEventListener('click', () => audio.say(sc.lines[+el.dataset.i].ko)));
  const panel = root.querySelector('.tok-panel');
  root.querySelectorAll('.tok').forEach(el => el.addEventListener('click', () => {
    const [surface, en, key] = sc.lines[+el.dataset.i].t[+el.dataset.k];
    root.querySelectorAll('.tok').forEach(t => t.classList.toggle('on', t === el));
    const canAdd = key && !knownWord(key);
    panel.hidden = false;
    panel.innerHTML = `<b lang="ko">${surface}</b><span>${en}${key && key !== surface ? ` · from <span lang="ko">${key}</span>` : ''}</span>${canAdd ? '<button class="btn outline" data-act="add">Add</button>' : `<em>${key ? 'In your words' : 'Grammar piece'}</em>`}`;
    audio.say(surface);
    const add = panel.querySelector('[data-act="add"]');
    if (add) add.addEventListener('click', () => {
      if (!addWord(key, en)) { panel.querySelector('span').textContent = 'Five words a day is the limit, so reviews stay manageable. Try again tomorrow.'; return; }
      audio.right(); add.outerHTML = '<em>Added</em>'; el.classList.add('added');
    });
  }));
  root.querySelectorAll('[data-pass]').forEach(el => el.addEventListener('click', () => { audio.tap(); screenScene(n, +el.dataset.pass); }));
  on(root, '[data-act="next"]', () => {
    if (pass < 2) { screenScene(n, pass + 1); return; }
    const order = SCENES.map((x, i) => i).filter(i => i !== n && sceneReadiness(SCENES[i]).pct >= SCENE_READY);
    const unseen = order.find(i => !(store.state.scenes || []).includes(SCENES[i].id));
    if (unseen !== undefined) screenScene(unseen); else screenScenes();
  });
  setKeys(e => { if (e.key === ' ') { e.preventDefault(); playAll(); } else if (e.key === 'Escape') screenScenes(); else if (e.key === 'Enter') root.querySelector('[data-act="next"]').click(); });
}

/* A word added by hand becomes its own small review card. At most five a day. */
function addWord(ko, en) {
  const today = dateKey();
  const addedToday = Object.values(store.items).filter(it => /^w-/.test(it.ch || '') && it.added === today).length;
  if (addedToday >= 5) return false;
  store.saveItem('w-' + ko, { step: 1, due: dateKey(1), seen: true, en, added: today });
  return true;
}

/* ---------- My lines · paste a line from a show, get its words ---------- */
function screenMyLines() {
  const root = show(`
    <div class="l-top"><button class="close" aria-label="Back to scenes">×</button><div class="seg-bar"></div></div>
    <div class="field ml-field">
      <div class="ml-card">
        <small>Your line</small>
        <textarea id="mlText" lang="ko" rows="2" placeholder="진짜 괜찮아?" aria-label="Your line"></textarea>
        <p class="ml-en" id="mlEn"></p>
        <button class="btn dark" data-act="go">Break it down</button>
      </div>
    </div>
    <div class="paper">
      <div class="paper-body">
        <div class="step-name">My lines</div><div class="step-hero" lang="ko">내 대사</div>
        <p class="quote small">Paste a line you heard. Get its words.</p>
        ${store.state.lyricsNote ? '' : '<p class="hint" id="mlNote">Song lyrics work too. Lyrics bend grammar, so use them for words and sounds more than for sentence patterns.</p>'}
        <p class="ml-error" id="mlError" hidden></p>
        <div class="ml-words" id="mlWords"></div>
      </div>
      <div class="paper-foot"><button class="btn dark" data-act="addall" hidden>Add all to my words</button></div>
    </div>`, 'lesson mylines');
  root.style.setProperty('--field', 'var(--brown, #7A3B1E)');
  on(root, '.close', screenScenes);
  if (!store.state.lyricsNote) store.saveState({ lyricsNote: true });
  const text = root.querySelector('#mlText'), list = root.querySelector('#mlWords'), err = root.querySelector('#mlError'), en = root.querySelector('#mlEn'), addAll = root.querySelector('[data-act="addall"]');
  try { text.value = sessionStorage.getItem('sori.line') || ''; } catch (e) { /* ignore */ }
  text.addEventListener('input', () => { try { sessionStorage.setItem('sori.line', text.value); } catch (e) { /* ignore */ } });
  let words = [];
  const render = () => {
    list.innerHTML = '';
    words.forEach((w, i) => {
      const row = document.createElement('div'); row.className = 'ml-row'; row.style.setProperty('--c', i % 2 ? '#FFC4BC' : '#FFF1A8');
      const b = document.createElement('b'); b.lang = 'ko'; b.textContent = w.word;
      const sp = document.createElement('span'); sp.textContent = w.meaning;
      row.append(b, sp);
      if (knownWord(w.word)) { const em = document.createElement('em'); em.textContent = 'In your words'; row.append(em); }
      else { const btn = document.createElement('button'); btn.className = 'btn outline'; btn.textContent = 'Add'; btn.addEventListener('click', () => addOne(w, btn)); row.append(btn); }
      b.addEventListener('click', () => audio.say(w.word));
      list.append(row);
    });
    addAll.hidden = !words.some(w => !knownWord(w.word));
  };
  const addOne = (w, btn) => {
    if (!addWord(w.word, w.meaning)) { err.hidden = false; err.textContent = 'Five new words a day is the limit, so reviews stay manageable. The rest can wait for tomorrow.'; return false; }
    audio.right(); const em = document.createElement('em'); em.textContent = 'Added'; btn.replaceWith(em); return true;
  };
  on(root, '[data-act="addall"]', () => { [...list.querySelectorAll('.ml-row .btn')].every(btn => addOne(words[[...list.children].indexOf(btn.parentElement)], btn)); addAll.hidden = true; });
  on(root, '[data-act="go"]', async (e, btn) => {
    const line = text.value.trim(); err.hidden = true;
    if (!line) { err.hidden = false; err.textContent = 'Paste or type a Korean line first.'; return; }
    if (!/[\uAC00-\uD7A3]/.test(line)) { err.hidden = false; err.textContent = 'That line has no Korean in it.'; return; }
    btn.disabled = true; btn.textContent = 'Looking…';
    const sample = window.claude && window.claude.use ? await window.claude.use('sample').catch(() => null) : null;
    try {
      if (!sample) throw { code: 'none' };
      const prompt = `You help an English-speaking beginner learn Korean from lines in K-dramas and K-pop.
Line: """${line.slice(0, 200)}"""
Return JSON only: {"translation": natural English translation, "words": [{"word": a content word exactly as written in the line, without particles attached, "meaning": short English meaning, 1 to 4 words}]}.
List at most 6 content words, in the order they appear. Skip particles and endings on their own. If the line is not Korean, return {"translation":"","words":[]}.`;
      const out = await sample.json(prompt, { modelTier: 'quick' });
      words = (out && Array.isArray(out.words) ? out.words : []).filter(w => w && typeof w.word === 'string' && typeof w.meaning === 'string').slice(0, 6)
        .map(w => ({ word: w.word.replace(/[^\uAC00-\uD7A3 ]/g, '').trim().slice(0, 20), meaning: w.meaning.slice(0, 60) })).filter(w => w.word);
      en.textContent = out && out.translation ? '“' + String(out.translation).slice(0, 160) + '”' : '';
    } catch (x) {
      /* No helper here: fall back to the words already in the kit. */
      words = line.split(/[\s.,!?~…]+/).filter(Boolean).map(tok => {
        const key = [...DICT.keys()].filter(k => tok.startsWith(k)).sort((a, b) => b.length - a.length)[0];
        return key ? { word: key, meaning: DICT.get(key).en } : null;
      }).filter(Boolean);
      en.textContent = '';
      err.hidden = false;
      err.textContent = x && x.code === 'rate_limited' ? 'Too many lookups just now. These are only the words already in your kit; try again in a minute.'
        : 'Lines can only be broken down fully where the app can ask Claude. These are the words already in your kit.';
    }
    btn.disabled = false; btn.textContent = 'Break it down';
    if (!words.length && err.hidden) { err.hidden = false; err.textContent = 'No words found in that line.'; }
    render();
  });
  setKeys(e => { if (e.key === 'Escape') screenScenes(); });
}

/* ---------- When something breaks, or the connection drops ---------- */
function screenError() {
  session = null;
  const tall = matchMedia('(max-width: 760px)').matches;
  const [bx, by, bd] = tall ? [110, 90, 200] : [860, 230, 340];
  const root = show(`<div class="o-box">
      <div class="o-badge err" style="left:calc(${bx} * var(--u));top:calc(${by} * var(--u));width:calc(${bd} * var(--u));height:calc(${bd} * var(--u));--bf:${bd / 340}"><i></i><i></i><i></i><i></i><span><b>!</b></span></div>
      <div class="w-hero" lang="ko">오류</div>
      <div class="w-copy"><p>Something went wrong on our side.</p><p class="dim-text">Nothing you did was lost.</p></div>
      <div class="o-actions"><button class="o-begin plain" data-act="retry">Try again</button><div class="o-links"><button data-act="home">Back to today</button></div></div></div>`, 'open welcome error');
  on(root, '[data-act="retry"]', () => location.reload());
  on(root, '[data-act="home"]', screenOpen);
}

function screenOffline() {
  const tall = matchMedia('(max-width: 760px)').matches;
  const k = tall ? 0.5 : 1, ox = tall ? -330 : 0, oy = tall ? -150 : 0;
  const at = (x, y) => `left:calc(${(x + ox) * k} * var(--u));top:calc(${(y + oy) * k} * var(--u))`;
  const root = show(`<div class="o-box">
      <div class="disc" style="position:absolute;${at(800, 250)};--d:calc(${380 * k} * var(--u));--c:var(--grey-dark);--lab:#5C5C5C"></div>
      <div class="bar" style="position:absolute;${at(1240, 190)};--d:calc(${220 * k} * var(--u));width:calc(${56 * k} * var(--u));transform:rotate(-14deg)"></div>
      <div class="bar" style="position:absolute;${at(1250, 470)};--d:calc(${220 * k} * var(--u));width:calc(${56 * k} * var(--u));transform:rotate(18deg)"></div>
      <div style="position:absolute;${at(1268, 410)};width:calc(${40 * k} * var(--u));height:calc(${40 * k} * var(--u));border-radius:50%;background:var(--red)"></div>
      <div class="w-hero" lang="ko" style="--fit:.62">연결 끊김</div>
      <div class="w-copy"><p>No internet right now.</p><p class="dim-text">Reviews and the notebook still work. Everything syncs when you’re back.</p></div>
      <div class="o-actions"><button class="o-begin plain" data-act="retry">Try again</button><div class="o-links"><button data-act="home">Practise offline</button></div></div></div>`, 'open welcome offline');
  on(root, '[data-act="retry"]', () => { if (navigator.onLine) location.reload(); else { const b = root.querySelector('[data-act="retry"]'); b.textContent = 'Still offline'; setTimeout(() => { b.textContent = 'Try again'; }, 1500); } });
  on(root, '[data-act="home"]', screenOpen);
}

/* ---------- Sound map · a checkerboard of every letter ---------- */
const MAP_ORDER = ['한', '글', '#lips', 'ㅁ', 'ㅂ', 'ㅍ', 'ㅃ', '#throat', 'ㅇ', 'ㅎ',
  '#back', 'ㄱ', 'ㅋ', 'ㄲ', '#tip', 'ㄴ', 'ㄹ', 'ㄷ', 'ㅌ', 'ㄸ',
  '#teeth', 'ㅅ', 'ㅆ', 'ㅈ', 'ㅊ', 'ㅉ', '#vowels', 'ㅏ', 'ㅑ', 'ㅓ',
  'ㅕ', 'ㅗ', 'ㅛ', 'ㅜ', 'ㅠ', 'ㅡ', 'ㅣ', 'ㅐ', 'ㅔ', '*'];
const FAMILY_NOTES = { back: 'Tongue lifts at the back', tip: 'Tip touches behind the teeth', lips: 'Both lips close', teeth: 'Air hisses past the teeth', throat: 'Open, from the throat' };

function screenMap() {
  const tiles = MAP_ORDER.map(key => {
    if (key === '한' || key === '글') return `<div class="m-tile m-title ${key === '한' ? 'light' : ''}" lang="ko">${key}</div>`;
    if (key === '*') return `<div class="m-tile m-spare"><i></i></div>`;
    if (key === '#vowels') return `<div class="m-tile m-label" style="background:var(--paper);color:var(--ink)"><b>Vowels</b><span>Bars, not discs</span></div>`;
    if (key[0] === '#') { const f = FAMILIES[key.slice(1)]; return `<div class="m-tile m-label" style="background:${f.color}"><b>${f.name}</b><span>${FAMILY_NOTES[key.slice(1)]}</span></div>`; }
    const met = store.item(key) && store.item(key).seen, L = LETTERS[key];
    const tint = !met ? '' : L.kind === 'vowel' ? 'background:var(--violet)' : `background:color-mix(in srgb, ${FAMILIES[L.fam].color} 42%, var(--ink))`;
    return `<button class="m-tile m-cell ${met ? 'met' : ''}" data-ch="${key}" ${met ? '' : 'disabled'} style="${tint}" aria-label="${key}">${shapeHTML(key, met ? '' : 'ahead')}</button>`;
  }).join('');
  const legend = ['plain', 'breathy', 'tense'].map(kind => `<div><div class="disc ${kind}" style="--c:var(--pink);--lab:var(--yellow)"></div><span>${kind[0].toUpperCase() + kind.slice(1)}</span></div>`).join('');
  const root = show(`
    <div class="m-board">${tiles}</div>
    <div class="m-foot">
      <h1><span lang="ko">소리 지도</span> Sound map</h1>
      <div class="m-row">
        <p>Tap any sound you have met to hear it. Grey ones are still ahead.</p>
        <div class="m-legend">${legend}</div>
        <button class="o-begin" data-act="home"><i></i>Today</button>
      </div>
    </div>`, 'map');
  on(root, '[data-act="home"]', screenOpen);
  root.querySelectorAll('.m-cell.met').forEach(el => el.addEventListener('click', () => audio.say(spoken(el.dataset.ch))));
  setKeys(e => { if (e.key === 'Escape') screenOpen(); });
}

/* ---------- Path · one line, three stages ---------- */
function screenPath() {
  const done = Math.min(store.state.dayDone, DAYS.length), c = store.counts();
  const day = Math.min(done + 1, DAYS.length), finished = done >= DAYS.length;
  const root = show(`
    <div class="p-box">
      <div class="p-hero" lang="ko">길</div><div class="p-sub">Your path</div>
      <div class="p-top"><button class="p-link" data-act="settings">Settings</button><button class="o-begin" data-act="home"><i></i>Today</button></div>
      <div class="p-line"></div>
      <div class="p-arc" style="--p:${Math.round(done / DAYS.length * 100)}"></div>
      <div class="p-disc one"><span>1</span></div>
      <div class="p-disc two"><span>2</span></div>
      <div class="p-disc three"><span>3</span></div>
      <div class="p-text one"><small class="p-now">${finished ? 'DONE' : 'NOW'}</small><b lang="ko">한글</b><span>Read, write, say</span><em>${finished ? 'All ' + DAYS.length + ' days finished' : 'Day ' + day + ' of ' + DAYS.length} · ${c.learned} learned · ${c.due} due today</em></div>
      ${store.state.dayDone >= DAYS.length ? `<button class="p-check" data-act="check">${store.state.checked !== undefined ? 'Stage 1 check: ' + store.state.checked + '% · take it again' : 'Take the Stage 1 check'}</button>` : ''}
      <div class="p-text two"><b lang="ko">단어</b><span>Words and sentences</span><em>${Math.min(store.state.wordDone || 0, WORD_DAYS.length)} of ${WORD_DAYS.length} days built so far · 6 to 8 weeks in the full plan</em></div>
      <div class="p-text three"><b lang="ko">장면</b><span>Scenes and your lines</span><em>${SCENES.length} scenes · ${(store.state.scenes || []).length} watched · plus your own lines</em></div>
    </div>`, 'path');
  on(root, '[data-act="home"]', screenOpen); on(root, '[data-act="settings"]', screenSettings);
  on(root, '[data-act="check"]', () => startSession(0, false, 'check'));
  setKeys(e => { if (e.key === 'Escape') screenOpen(); });
}

/* ---------- Settings ---------- */
function screenSettings() {
  const st = store.state;
  const seg = (key, options) => `<div class="seg">${options.map(([value, label]) => `<button data-key="${key}" data-value="${value}" class="${String(st[key]) === String(value) ? 'on' : ''}">${label}</button>`).join('')}</div>`;
  const root = show(`<div class="room">
    <div class="room-head"><button class="back" aria-label="Back">←</button><h1>Settings</h1></div>
    <div class="set-row"><div><h2>Minutes a day</h2><p>Sets how many listening and reading questions each session holds.</p></div>${seg('minutes', [[10, '10'], [15, '15'], [20, '20'], [30, '30']])}</div>
    <div class="set-row"><div><h2>Writing hand</h2><p>Controls sit on the opposite side from the hand you write with.</p></div>${seg('hand', [['right', 'Right'], ['left', 'Left']])}</div>
    <div class="set-row"><div><h2>Interface sounds</h2><p>The small sounds for taps, right and wrong answers. Korean audio always plays.</p></div>${seg('sounds', [[true, 'On'], [false, 'Off']])}</div>
    <div class="set-row"><div><h2>Korean voice speed</h2><p>Slow is easier while the sounds are new.</p></div>${seg('slow', [[false, 'Normal'], [true, 'Slow']])}</div>
    <div class="set-row"><div><h2>Korean voice in use</h2><p>${audio.koVoice ? 'This device’s own Korean voice (' + audio.koVoice.name.replace(/[<>&]/g, '') + '). It starts at once and sounds the same every time.' : audio.tts ? 'The Claude voice. It takes a moment to start and can sound a little different each time. Recorded voices will replace it.' : 'No voice is available here.'}</p></div></div>
    <div class="set-row install-row" hidden><div><h2>Computer app</h2><p class="install-note">Opens Sori in its own window with its own icon, outside the browser.</p></div><div class="seg"><button class="install-btn on">Install</button></div></div>
    <div class="set-row sync-row"><div><h2>Sync</h2><p class="sync-note">${window.soriSync ? (store.db ? 'Connected to Dropbox. Progress is shared between your phone and computer.' : 'Progress is saved on this device only. Connect Dropbox to share it between your phone and computer.') : store.db ? 'Progress is saved to your account and shared between your phone and computer.' : 'Progress is saved in this browser only right now.'}</p></div></div>
  </div>`);
  on(root, '.back', screenOpen);
  on(root, '.seg button', (e, el) => {
    const raw = el.dataset.value; store.saveState({ [el.dataset.key]: raw === 'true' ? true : raw === 'false' ? false : /^\d+$/.test(raw) ? +raw : raw }); screenSettings();
  });
  setKeys(e => { if (e.key === 'Escape') screenOpen(); });
  setupInstall(root);
  if (window.soriSync) window.soriSync.row(root.querySelector('.sync-row'), () => !!store.db);
}
async function setupInstall(root) {
  try {
    if (window.soriInstall) { window.soriInstall.row(root); return; }
    const desktop = await claude.use('desktop');
    if (!desktop?.install || desktop.fs) return;
    const row = root.querySelector('.install-row'), btn = root.querySelector('.install-btn');
    if (!row || !btn || !document.body.contains(row)) return;
    const state = await desktop.install.state();
    if (state === 'available') {
      row.hidden = false;
      btn.onclick = async () => { try { await desktop.install.request(); } catch (e) {} };
    } else if (state === 'installed' && desktop.install.open) {
      row.hidden = false; btn.textContent = 'Open app';
      root.querySelector('.install-note').textContent = 'Sori is installed on this computer.';
      btn.onclick = () => { try { desktop.install.open(); } catch (e) {} };
    }
  } catch (e) {}
}

/* ---------- Lesson ---------- */
function startSession(day, reviewOnly, words, opts) {
  session = words === 'check' ? buildCheckSession() : words ? buildWordSession(day) : buildSession(day, reviewOnly, opts);
  if (!session.cards.length) { session = null; screenOpen(); return; }
  audio.streak = 0; cardShownAt = 0;
  renderCard();
}
function resumeSession() {
  session = savedSession();
  if (session) session = JSON.parse(JSON.stringify(session));
  if (!session) { screenOpen(); return; }
  audio.streak = 0; cardShownAt = 0;
  renderCard();
}

function lessonFrame(card, fieldMid, fieldFoot, body, foot) {
  const total = session.cards.length, segs = Math.min(12, total), at = Math.floor(session.index / total * segs);
  const bar = Array.from({ length: segs }, (_, i) => `<i class="${i < at ? 'on' : i === at ? 'now' : ''}"></i>`).join('');
  const root = show(`
    <div class="l-top"><button class="close" aria-label="Leave session">×</button><div class="seg-bar">${bar}</div></div>
    <div class="field">
      <div class="field-mid">${fieldMid}</div>
      <div class="field-foot">${fieldFoot || ''}</div>
    </div>
    <div class="paper">
      <div class="paper-body"><div class="step-name">${STEP_NAMES[card.step]}</div><div class="step-hero ${[...STEP_HERO[card.step]].length > 4 ? 'long' : ''}" lang="ko">${STEP_HERO[card.step]}</div>${body}</div>
      <div class="feedback" hidden></div>
      <div class="paper-foot">${foot}</div>
    </div>`, 'lesson' + (card.step === 'style' ? ' dark-field' : ''));
  root.style.setProperty('--field', STEP_COLORS[card.step]);
  on(root, '.close', confirmLeave);
  return root;
}

function nextCard() {
  if (!session) return;
  const prev = session.cards[session.index];
  session.index++;
  const next = session.cards[session.index];
  if (!next || session.endEarly) { finishSession(); return; }
  if (prev && next.step !== prev.step) audio.stepDone();
  renderCard();
}

/* The session in progress is kept in this browser, so closing the app does not lose your place. */
/* The session in progress is saved here and to the account, so it can continue on the other device. */
const DEVICE = (() => { try { let id = localStorage.getItem('sori.device'); if (!id) { id = Math.random().toString(36).slice(2, 10); localStorage.setItem('sori.device', id); } return id; } catch (e) { return 'one'; } })();
let remoteSession = null;
function saveSession() {
  if (!session) return;
  session.device = DEVICE; session.t = Date.now();
  try { localStorage.setItem('sori.session', JSON.stringify(session)); } catch (e) { /* ignore */ }
  if (store.db) store.db.doc('session/current').set({ json: JSON.stringify(session), t: session.t, device: DEVICE }).catch(() => {});
}
function clearSavedSession() {
  try { localStorage.removeItem('sori.session'); } catch (e) { /* ignore */ }
  remoteSession = null;
  if (store.db) store.db.doc('session/current').set({ json: '', t: Date.now(), device: DEVICE }).catch(() => {});
}
function savedSession() {
  let local = null;
  try { local = JSON.parse(localStorage.getItem('sori.session') || 'null'); } catch (e) { local = null; }
  const newest = remoteSession && (!local || (remoteSession.t || 0) > (local.t || 0)) ? remoteSession : local;
  return newest && newest.date === dateKey() && newest.cards && newest.index < newest.cards.length ? newest : null;
}
function watchSharedSession() {
  if (!store.db) return;
  try {
    store.db.doc('session/current').onSnapshot(snap => {
      if (!snap.exists) return;
      const data = snap.data();
      let parsed = null; try { parsed = data.json ? JSON.parse(data.json) : null; } catch (e) { parsed = null; }
      remoteSession = parsed;
      /* The session was picked up on the other device while it was open here. */
      if (session && parsed && data.device !== DEVICE && (data.t || 0) > (session.t || 0) + 500) {
        session = null;
        const dim = document.createElement('div'); dim.className = 'dim';
        dim.innerHTML = `<div class="dialog"><h2>Continued on your other device</h2><p>This session moved over there. Everything you answered here is saved.</p><div class="row"><button class="btn dark" data-act="ok">Back to today</button></div></div>`;
        document.body.appendChild(dim);
        dim.querySelector('[data-act="ok"]').addEventListener('click', () => { dim.remove(); screenOpen(); });
      } else if (!session && document.querySelector('.screen.open:not(.welcome):not(.setup):not(.done)')) screenOpen();
    }, () => {});
  } catch (e) { /* no shared session */ }
}
function score(right) {
  session.total++; if (right) session.right++;
  /* After ten answers under 60% right, the session ends kindly instead of grinding on. */
  if (session.total >= 10 && session.right / session.total < 0.6 && session.kind !== 'check') session.endEarly = true;
}
let cardShownAt = 0;

function renderCard() {
  if (!session) return;
  const now = Date.now();
  if (cardShownAt) session.spent += Math.min(now - cardShownAt, 120000);
  cardShownAt = now; saveSession();
  const card = session.cards[session.index];
  if (card.final) { (card.step === 'meet' ? cardFinalMeet : cardFinalEar)(card); return; }
  ({ change: cardChange, review: cardReview, meet: cardMeet, ear: cardEar, read: cardRead, write: cardWrite, word: cardWord, pattern: cardPattern, build: cardBuild, recall: cardRecall, style: cardStyle, shadow: cardShadow })[card.step](card);
}

const recordHTML = '<button class="record" aria-label="Play the sound"><span class="play"></span></button>';

/* Review: see the letter, say it, then check against the voice. */
function cardReview(card) { recallCard(card, card.ch, spoken(card.ch), 'What sound is this? Say it out loud, then check.', right => store.grade(card.ch, right)); }
/* Read: a whole syllable block built from letters met so far. */
function cardRead(card) { recallCard(card, card.text, card.text, card.sound ? 'Read it out loud, the way it is really said, then check.' : 'Read this block out loud, then check.', () => {}); }

function recallCard(card, shown, speech, ask, onGrade) {
  const n = [...shown].length;
  const mid = card.step === 'review' ? shapeHTML(card.ch) : `<div class="big-letter ${n >= 4 ? 'xlong' : n >= 2 ? 'long' : ''}" lang="ko">${shown}</div>`;
  const root = lessonFrame(card, mid, '', `<p class="ask">${ask}</p>`, `<button class="btn dark" data-act="check">Check</button>`);
  const foot = root.querySelector('.paper-foot'), fb = root.querySelector('.feedback');
  const check = async () => {
    foot.innerHTML = `<button class="btn outline" data-act="no">Not yet</button><button class="btn dark" data-act="yes">Got it</button>`;
    if (card.step === 'review') { fb.hidden = false; fb.textContent = LETTERS[card.ch].hint; }
    if (card.sound) { fb.hidden = false; fb.innerHTML = `Said like <b lang="ko">[${card.sound}]</b>`; }
    on(root, '[data-act="yes"]', () => grade(true)); on(root, '[data-act="no"]', () => grade(false));
    setKeys(e => { if (e.key === 'Enter' || e.key === '1') grade(true); else if (e.key === '2') grade(false); else if (e.key === ' ') { e.preventDefault(); audio.say(speech); } });
    await audio.say(speech);
  };
  const grade = right => {
    setKeys(null); onGrade(right); score(right);
    if (right) audio.right(); else { audio.wrong(); retryLater(card, shown); }
    setTimeout(nextCard, right ? 350 : 500);
  };
  on(root, '[data-act="check"]', check);
  setKeys(e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); check(); } });
}

/* A missed card comes back once, at the end of the session. */
function retryLater(card, key) {
  if (session.retried.includes(card.step + key)) return;
  session.retried.push(card.step + key); session.cards.push({ ...card });
}

/* Meet: hear a new sound, see its shape, read how the mouth makes it. */
function cardMeet(card) {
  const L = LETTERS[card.ch];
  const where = L.kind === 'vowel' ? 'A vowel, drawn as a bar' : FAMILIES[L.fam].name + (L.kind === 'breathy' ? ' · one ring: a puff of air' : L.kind === 'tense' ? ' · two rings: tight, no air' : '');
  const root = lessonFrame(card, shapeHTML(card.ch), 'Tap the shape to hear it again',
    `${card.again === 'sticky' ? '<p class="hint"><b>This one keeps slipping.</b> Here it is again, with two short listening rounds before the review.</p>' : card.again ? '<p class="hint"><b>Once more, slowly.</b> This one slipped twice, so here it is again before the next try.</p>' : ''}<p class="ask">${L.hint}</p><p class="hint">${where}</p>`,
    `<button class="btn outline" data-act="hear">Hear it</button><button class="btn dark" data-act="next">Next</button>`);
  const say = () => audio.say(spoken(card.ch));
  root.querySelector('.field-mid').addEventListener('click', say);
  on(root, '[data-act="hear"]', say); on(root, '[data-act="next"]', nextCard);
  setKeys(e => { if (e.key === 'Enter') nextCard(); else if (e.key === ' ') { e.preventDefault(); say(); } });
  say();
}

/* Ear drill: hear one sound, pick which letter it was. Feedback after every answer. */
function cardEar(card) {
  const count = session.wrongRun >= 2 || store.state.gentle === dateKey() ? 2 : 3;
  if (!card.options) card.options = card.fixed ? shuffle(card.pool) : choicesFor(card.ch, card.pool, count);
  const options = card.options;
  const vowelsKnown = card.pool.filter(isVowel);
  if (!card.speech) card.speech = isVowel(card.ch) ? spoken(card.ch) : syllable(card.ch, pick(vowelsKnown.length ? vowelsKnown : ['ㅏ']));
  const speech = card.speech;
  const root = lessonFrame(card, recordHTML, 'Tap the record to hear it again',
    `<p class="ask">Which one did you hear?</p><div class="answers">${options.map((ch, i) => `<button class="tile" data-ch="${ch}" aria-label="${ch}"><kbd>${i + 1}</kbd>${shapeHTML(ch)}</button>`).join('')}</div>`,
    `<button class="btn dark" data-act="next" disabled>Next</button>`);
  const fb = root.querySelector('.feedback'), next = root.querySelector('[data-act="next"]'), answers = root.querySelector('.answers');
  let answered = false;
  const play = () => audio.say(speech);
  root.querySelector('.record').addEventListener('click', play);
  const answer = ch => {
    if (answered) return; answered = true; answers.classList.add('locked');
    const right = ch === card.ch; score(right);
    root.querySelector(`.tile[data-ch="${card.ch}"]`).classList.add('right');
    if (right) { audio.right(); session.wrongRun = 0; fb.innerHTML = `<b>Yes.</b> That was ${card.ch}.`; }
    else {
      audio.wrong(); session.wrongRun++;
      session.misses = session.misses || {}; session.misses[card.ch] = (session.misses[card.ch] || 0) + 1;
      if (session.misses[card.ch] === 2) session.cards.push({ step: 'meet', ch: card.ch, again: true }, { step: 'ear', ch: card.ch, pool: card.pool });
      else retryLater(card, card.ch);
      root.querySelector(`.tile[data-ch="${ch}"]`).classList.add('wrong');
      const kind = LETTERS[card.ch].kind;
      const why = kind === 'breathy' ? `${card.ch} has a puff of air.` : kind === 'tense' ? `${card.ch} is tight, with no air.` : kind === 'plain' ? `${card.ch} is soft, with almost no air.` : '';
      fb.innerHTML = `<b>That was ${card.ch}.</b> ${why} <button class="link" data-act="both">Hear both</button>`;
      const both = fb.querySelector('[data-act="both"]');
      both.addEventListener('click', async () => { await audio.say(spoken(card.ch)); await audio.say(spoken(ch)); });
    }
    fb.hidden = false; next.disabled = false; next.focus({ preventScroll: true });
  };
  answers.querySelectorAll('.tile').forEach(t => t.addEventListener('click', () => answer(t.dataset.ch)));
  on(root, '[data-act="next"]', nextCard);
  setKeys(e => {
    if (e.key === ' ') { e.preventDefault(); play(); }
    else if (!answered && options[+e.key - 1]) answer(options[+e.key - 1]);
    else if (answered && e.key === 'Enter') { e.preventDefault(); nextCard(); }
  });
  play();
}

/* Sound changes: the spelling on top, how it is really said underneath. */
function cardChange(card) {
  const G = CHANGES[card.g], it = G.items[card.k];
  const root = lessonFrame(card, `<div class="change"><div class="big-letter small" lang="ko">${it.ko}</div><div class="change-arrow">said like</div><div class="change-sound" lang="ko">[${it.sound}]</div></div>`, 'Tap to hear it',
    `${card.k === 0 ? `<p class="quote small">${G.title}</p>` : ''}<p class="ask">${G.hint}</p><p class="hint"><b lang="ko">${it.ko}</b> means “${it.en}”.</p>`,
    `<button class="btn outline" data-act="hear">Hear it</button><button class="btn dark" data-act="next">Next</button>`);
  const say = () => audio.say(it.ko);
  root.querySelector('.field-mid').addEventListener('click', say);
  on(root, '[data-act="hear"]', say); on(root, '[data-act="next"]', nextCard);
  setKeys(e => { if (e.key === 'Enter') nextCard(); else if (e.key === ' ') { e.preventDefault(); say(); } });
  say();
}

/* Bottom consonants: meet one ending sound inside a block, then hear it in a real word. */
function cardFinalMeet(card) {
  const F = FINALS.find(f => f.ch === card.final), block = syllable('ㄱ', 'ㅏ', F.idx);
  const root = lessonFrame(card, `<div class="big-letter" lang="ko">${block}</div>`, 'Tap the block to hear it again',
    `<p class="ask">${F.hint}</p><p class="hint">In a real word: <b lang="ko">${F.word.ko}</b>, “${F.word.en}”.</p>`,
    `<button class="btn outline" data-act="word">The word</button><button class="btn dark" data-act="next">Next</button>`);
  const say = () => audio.say(block);
  root.querySelector('.field-mid').addEventListener('click', say);
  on(root, '[data-act="word"]', () => audio.say(F.word.ko)); on(root, '[data-act="next"]', nextCard);
  setKeys(e => { if (e.key === 'Enter') nextCard(); else if (e.key === ' ') { e.preventDefault(); say(); } });
  say();
}

/* Bottom consonants: hear a block, pick which ending it had. */
function cardFinalEar(card) {
  const target = FINALS.find(f => f.ch === card.final);
  if (!card.options) card.options = shuffle([target, ...shuffle(FINALS.filter(f => f !== target)).slice(0, session.wrongRun >= 2 ? 1 : 2)]).map(f => f.ch);
  const blockOf = ch => syllable(card.lead, 'ㅏ', FINALS.find(f => f.ch === ch).idx);
  const speech = blockOf(card.final);
  const root = lessonFrame(card, recordHTML, 'Tap the record to hear it again',
    `<p class="ask">Which block did you hear?</p><div class="answers">${card.options.map((ch, i) => `<button class="tile" data-ch="${ch}" aria-label="${blockOf(ch)}"><kbd>${i + 1}</kbd><span class="tile-text" lang="ko">${blockOf(ch)}</span></button>`).join('')}</div>`,
    `<button class="btn dark" data-act="next" disabled>Next</button>`);
  const fb = root.querySelector('.feedback'), next = root.querySelector('[data-act="next"]'), answers = root.querySelector('.answers');
  let answered = false;
  const play = () => audio.say(speech);
  root.querySelector('.record').addEventListener('click', play);
  const answer = ch => {
    if (answered) return; answered = true; answers.classList.add('locked');
    const right = ch === card.final; score(right);
    root.querySelector(`.tile[data-ch="${card.final}"]`).classList.add('right');
    if (card.graded) store.grade('f-' + card.final, right);
    if (right) { audio.right(); session.wrongRun = 0; fb.innerHTML = `<b>Yes.</b> It ended on ${card.final}.`; }
    else {
      audio.wrong(); session.wrongRun++; retryLater({ step: 'ear', final: card.final, lead: card.lead }, 'final' + card.final);
      root.querySelector(`.tile[data-ch="${ch}"]`).classList.add('wrong');
      fb.innerHTML = `<b>That was ${speech}.</b> ${target.hint} <button class="link" data-act="both">Hear both</button>`;
      fb.querySelector('[data-act="both"]').addEventListener('click', async () => { await audio.say(speech); await audio.say(blockOf(ch)); });
    }
    fb.hidden = false; next.disabled = false; next.focus({ preventScroll: true });
  };
  answers.querySelectorAll('.tile').forEach(t => t.addEventListener('click', () => answer(t.dataset.ch)));
  on(root, '[data-act="next"]', nextCard);
  setKeys(e => {
    if (e.key === ' ') { e.preventDefault(); play(); }
    else if (!answered && card.options[+e.key - 1]) answer(card.options[+e.key - 1]);
    else if (answered && e.key === 'Enter') { e.preventDefault(); nextCard(); }
  });
  play();
}

/* A microphone button that shows what it heard and whether it matches. */
const hangulOnly = t => (t || '').replace(/[^\uAC00-\uD7A3]/g, '');
function micButton(root, holder, target) {
  if (!audio.dict) return;
  const wrap = document.createElement('div'); wrap.className = 'mic-row';
  wrap.innerHTML = `<button class="mic" aria-label="Say it into the microphone"><i></i></button><div><b>Say it into the mic</b><span class="mic-out">It shows what it heard. Your own ear decides.</span></div>`;
  holder.appendChild(wrap);
  const btn = wrap.querySelector('.mic'), out = wrap.querySelector('.mic-out');
  let heard = '', timer = null;
  const judge = () => {
    const h = hangulOnly(heard), t = hangulOnly(target);
    if (!heard.trim()) { out.textContent = 'Nothing came through. Try again a little louder.'; return; }
    if (!h) { out.textContent = `Heard “${heard.slice(0, 60)}”. The mic may not be listening for Korean on this device.`; return; }
    if (h === t || (t.includes(h) && h.length >= t.length * 0.7) || (h.includes(t))) { out.innerHTML = ''; const b = document.createElement('b'); b.lang = 'ko'; b.textContent = heard.slice(0, 60); out.append('Sounds right: ', b); audio.right(); }
    else { out.innerHTML = ''; const b = document.createElement('b'); b.lang = 'ko'; b.textContent = heard.slice(0, 60); out.append('Heard ', b, '. Compare it with the answer.'); }
  };
  btn.addEventListener('click', () => {
    if (btn.classList.contains('on')) { audio.dict.stop().catch(() => {}); return; }
    heard = ''; out.textContent = 'Listening…';
    audio.micTarget = {
      partial: t => { out.textContent = t || 'Listening…'; },
      final: t => { heard = (heard + ' ' + t).trim(); out.textContent = heard; },
      state: st => { btn.classList.toggle('on', st === 'listening'); if (st === 'idle') { clearTimeout(timer); judge(); } }
    };
    audio.dict.start().catch(err => { btn.classList.remove('on'); out.textContent = err && err.code === 'not_granted' ? 'Microphone is off for this app. Speaking still works, just without the check.' : 'The microphone did not start. Try again.'; if (err && err.code === 'not_granted') wrap.remove(); });
    clearTimeout(timer); timer = setTimeout(() => { if (btn.classList.contains('on')) audio.dict.stop().catch(() => {}); }, 6000);
  });
}

/* ----- Stage 2 cards ----- */
const chip = ([ko, en, isNew], extra = '') => `<div class="chip ${isNew ? 'new' : ''} ${extra}"><b lang="ko">${ko}</b><span>${en}</span></div>`;

/* Meet a word: always inside a sentence, shown in pieces. */
function cardWord(card) {
  const S = WORD_DAYS[card.day - 1].sentences[card.i];
  const root = lessonFrame(card, recordHTML, 'Tap the record to hear the sentence',
    `${card.again ? '<p class="hint"><b>This one keeps slipping.</b> Here it is in pieces again before the review.</p>' : ''}<p class="quote">“${S.en}”</p><div class="chips">${S.parts.map(p => chip(p)).join('')}</div>${S.note ? `<p class="hint">${S.note}</p>` : ''}`,
    `<button class="btn dark" data-act="next">Got it</button>`);
  const say = () => audio.say(S.ko);
  root.querySelector('.record').addEventListener('click', say);
  on(root, '[data-act="next"]', nextCard);
  setKeys(e => { if (e.key === 'Enter') nextCard(); else if (e.key === ' ') { e.preventDefault(); say(); } });
  say();
}

/* Pattern: examples first, one line of rule. */
function cardPattern(card) {
  const W = WORD_DAYS[card.day - 1], P = W.pattern;
  const slots = P.slots.map(([ko, en], i) => en === undefined ? `<div class="slot">${ko}</div>` : `<div class="chip ${i === P.slots.length - 1 ? 'last' : 'key'}"><b lang="ko">${ko}</b><span>${en}</span></div>`).join('');
  const root = lessonFrame(card, `<div class="slot-row">${slots}</div>`, P.foot,
    `<p class="quote">${P.title}</p><div class="examples">${W.sentences.map((x, i) => `<button class="example" data-i="${i}"><b lang="ko">${x.ko}</b><span>${x.en}</span></button>`).join('')}</div>`,
    `<button class="btn dark" data-act="next">Got it</button>`);
  root.querySelectorAll('.example').forEach(el => el.addEventListener('click', () => audio.say(W.sentences[+el.dataset.i].ko)));
  on(root, '[data-act="next"]', nextCard);
  setKeys(e => { if (e.key === 'Enter') nextCard(); });
}

/* Build: put the pieces in order. The first piece is given. */
function cardBuild(card) {
  const W = WORD_DAYS[card.day - 1], S = W.sentences[card.i];
  if (!card.order) card.order = shuffle(S.parts.slice(1).map((p, k) => k + 1));
  let placed = 1, slips = 0, finished = false;
  const root = lessonFrame(card,
    `<div class="build"><p class="quote">“${S.en}”</p><div class="slot-row">${S.parts.map((p, k) => k === 0 ? chip([p[0], p[1]], 'last') : `<div class="slot" data-slot="${k}"></div>`).join('')}</div></div>`,
    W.buildFoot,
    `<p class="quote small">Put the pieces in order.</p><div class="chips pieces">${card.order.map((k, n) => `<button class="chip piece" data-k="${k}"><kbd>${n + 1}</kbd><b lang="ko">${S.parts[k][0]}</b><span>${S.parts[k][1]}</span></button>`).join('')}</div>`,
    `<button class="btn dark" data-act="next" disabled>Next</button>`);
  const fb = root.querySelector('.feedback'), next = root.querySelector('[data-act="next"]');
  const tap = el => {
    if (finished || el.disabled) return;
    const k = +el.dataset.k;
    if (k !== placed) { slips++; audio.wrong(); el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); return; }
    audio.tap(); el.disabled = true; el.classList.add('used');
    const slot = root.querySelector(`[data-slot="${k}"]`); slot.outerHTML = chip([S.parts[k][0], S.parts[k][1]], 'last pop');
    placed++;
    if (placed === S.parts.length) {
      finished = true; score(slips === 0); if (slips) retryLater({ step: 'build', day: card.day, i: card.i }, 'build' + card.i);
      audio.right(); fb.hidden = false; fb.innerHTML = `<b lang="ko">${S.ko}</b> ${slips ? 'It will come back once more.' : 'In one go.'}`;
      next.disabled = false; audio.say(S.ko);
    }
  };
  root.querySelectorAll('.piece').forEach(el => el.addEventListener('click', () => tap(el)));
  on(root, '[data-act="next"]', nextCard);
  setKeys(e => {
    const el = root.querySelectorAll('.piece')[+e.key - 1];
    if (el) tap(el); else if (finished && e.key === 'Enter') nextCard();
  });
}

/* Recall: see the meaning, say the Korean, then check yourself. */
function cardRecall(card) {
  const S = recallTarget(card.sid);
  if (!S) { nextCard(); return; }
  const root = lessonFrame(card, `<div class="build"><p class="quote">“${S.en}”</p><div class="answer-box" lang="ko">?</div></div>`, 'Say it out loud first',
    `<p class="quote small">Say it in Korean, then check yourself.</p>`,
    `<button class="btn dark" data-act="check">Check</button>`);
  const foot = root.querySelector('.paper-foot');
  micButton(root, root.querySelector('.paper-body'), S.ko);
  const grade = level => {
    setKeys(null); score(level === 2);
    if (card.graded) {
      if (level === 1) store.saveItem(card.sid, { due: dateKey(1) }); else store.grade(card.sid, level === 2);
    }
    if (level === 2) audio.right(); else { if (level === 0) audio.wrong(); else audio.tap(); retryLater({ step: 'recall', sid: card.sid }, 'recall' + card.sid); }
    setTimeout(nextCard, 350);
  };
  const check = async () => {
    const box = root.querySelector('.answer-box'); box.textContent = S.ko; box.classList.add('shown');
    root.querySelector('.field-foot').textContent = 'Tap the answer to hear it again';
    box.addEventListener('click', () => audio.say(S.ko));
    foot.innerHTML = `<button class="btn outline" data-level="0"><kbd>1</kbd>Missed</button><button class="btn outline" data-level="1"><kbd>2</kbd>Almost</button><button class="btn dark" data-level="2"><kbd>3</kbd>Got it</button>`;
    on(root, '[data-level]', (e, el) => grade(+el.dataset.level));
    setKeys(e => { if (['1', '2', '3'].includes(e.key)) grade(+e.key - 1); else if (e.key === 'Enter') grade(2); else if (e.key === ' ') { e.preventDefault(); audio.say(S.ko); } });
    await audio.say(S.ko);
  };
  on(root, '[data-act="check"]', check);
  setKeys(e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); check(); } });
}

/* Speech style: the same sentence, casual or polite. Which fits the situation? */
function cardStyle(card) {
  const W = WORD_DAYS[card.day - 1], Q = W.style[card.k], S = W.sentences[Q.s];
  const options = [['casual', S.casual, 'Casual · friends, family, people younger'], ['polite', S.ko, 'Polite · strangers, elders, work']];
  const root = lessonFrame(card, `<div class="situation"><small>SITUATION</small><p>${Q.situation}</p></div>`, 'Dramas use both, so you learn both',
    `<p class="quote small">Which one fits?</p><div class="options">${options.map(([key, ko, label], i) => `<button class="option" data-key="${key}"><span><b lang="ko">${ko}</b><em>${label}</em></span><kbd>${i + 1}</kbd></button>`).join('')}</div>`,
    `<button class="btn dark" data-act="next" disabled>Next</button>`);
  const fb = root.querySelector('.feedback'), next = root.querySelector('[data-act="next"]');
  let answered = false;
  const answer = key => {
    if (answered) return; answered = true;
    const right = key === Q.answer; score(right);
    root.querySelector(`.option[data-key="${Q.answer}"]`).classList.add('right');
    const why = Q.answer === 'casual' ? 'Casual is for friends, family and people younger than you.' : 'Polite is for strangers, elders and work.';
    if (right) { audio.right(); fb.innerHTML = `<b>Yes.</b> ${why}`; }
    else { audio.wrong(); root.querySelector(`.option[data-key="${key}"]`).classList.add('wrong'); fb.innerHTML = `<b>The other one.</b> ${why}`; retryLater({ step: 'style', day: card.day, k: card.k }, 'style' + card.k); }
    fb.hidden = false; next.disabled = false; audio.say(Q.answer === 'casual' ? S.casual : S.ko);
  };
  root.querySelectorAll('.option').forEach(el => el.addEventListener('click', () => answer(el.dataset.key)));
  on(root, '[data-act="next"]', nextCard);
  setKeys(e => { if (!answered && (e.key === '1' || e.key === '2')) answer(options[+e.key - 1][0]); else if (answered && e.key === 'Enter') nextCard(); });
}

/* Shadow a line: speak along with the voice, slow first, then at full speed. */
function cardShadow(card) {
  const S = WORD_DAYS[card.day - 1].sentences[card.i];
  let slow = true;
  const root = lessonFrame(card, recordHTML, 'Tap the record to hear the line',
    `<p class="quote" lang="ko">${S.ko}</p>
     <div class="seg light"><button data-speed="slow" class="on">Slow</button><button data-speed="full">Full speed</button></div>
     <p class="ask">Speak along with the voice, three times.</p><p class="hint">Match the rise and fall, not just the sounds.</p>`,
    `<button class="btn dark" data-act="next">Done</button>`);
  const say = () => audio.say(S.ko, slow ? 0.75 : 1);
  root.querySelector('.record').addEventListener('click', say);
  micButton(root, root.querySelector('.paper-body'), S.ko);
  root.querySelectorAll('[data-speed]').forEach(el => el.addEventListener('click', () => {
    slow = el.dataset.speed === 'slow'; root.querySelectorAll('[data-speed]').forEach(b => b.classList.toggle('on', b === el)); say();
  }));
  on(root, '[data-act="next"]', nextCard);
  setKeys(e => { if (e.key === 'Enter') nextCard(); else if (e.key === ' ') { e.preventDefault(); say(); } });
  say();
}

/* Write: trace over the letter, then write it from memory and compare. */
function cardWrite(card) {
  const trace = card.mode === 'trace';
  const root = lessonFrame(card, trace && STROKES[card.ch] ? `<button class="stroke-btn" aria-label="Play the stroke order again">${strokeSVG(card.ch)}</button>` : shapeHTML(card.ch), trace ? 'Stroke order · tap to watch again' : 'From memory',
    `<p class="ask">${trace ? 'Trace over the letter with your pen or finger.' : 'Now write it from memory, then check.'}</p>
     <div class="write-row"><div class="write-box"><div class="guide" lang="ko" ${trace ? '' : 'hidden'}>${card.ch}</div><canvas></canvas></div>
     <button class="btn outline" data-act="clear">Clear</button></div>`,
    trace ? `<button class="btn dark" data-act="next">Next</button>` : `<button class="btn dark" data-act="check">Check</button>`);
  const canvas = root.querySelector('canvas'), box = root.querySelector('.write-box'), guide = root.querySelector('.guide');
  const sb = root.querySelector('.stroke-btn');
  if (sb) sb.addEventListener('click', () => { sb.innerHTML = strokeSVG(card.ch); });
  const ctx = canvas.getContext('2d'); let drawing = false, last = null;
  const fit = () => { const r = box.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; canvas.width = r.width * dpr; canvas.height = r.height * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.lineCap = ctx.lineJoin = 'round'; ctx.strokeStyle = '#0D0D0D'; };
  fit();
  const point = e => { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top, p: e.pressure || 0.5 }; };
  canvas.addEventListener('pointerdown', e => { drawing = true; last = point(e); canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => {
    if (!drawing) return; const p = point(e);
    ctx.lineWidth = 5 + p.p * 7; ctx.beginPath(); ctx.moveTo(last.x, last.y); ctx.lineTo(p.x, p.y); ctx.stroke(); last = p;
  });
  ['pointerup', 'pointercancel'].forEach(n => canvas.addEventListener(n, () => { drawing = false; }));
  on(root, '[data-act="clear"]', () => ctx.clearRect(0, 0, canvas.width, canvas.height));
  on(root, '[data-act="next"]', nextCard);
  on(root, '[data-act="check"]', () => {
    guide.hidden = false; guide.classList.add('check');
    const foot = root.querySelector('.paper-foot');
    foot.innerHTML = `<button class="btn outline" data-act="no">Not yet</button><button class="btn dark" data-act="yes">Got it</button>`;
    on(root, '[data-act="yes"]', () => { audio.right(); setTimeout(nextCard, 350); });
    on(root, '[data-act="no"]', () => { audio.wrong(); retryLater(card, card.ch + card.mode); setTimeout(nextCard, 500); });
  });
  setKeys(e => { if (e.key === 'Enter') { const b = root.querySelector('.paper-foot .btn.dark'); if (b) b.click(); } });
}

function confirmLeave() {
  const dim = document.createElement('div'); dim.className = 'dim';
  dim.innerHTML = `<div class="dialog"><h2>Leave this session?</h2><p>What you have done so far is saved. You can pick this session up again today.</p>
    <div class="row"><button class="btn outline" data-act="leave">Leave</button><button class="btn dark" data-act="stay">Keep going</button></div></div>`;
  document.body.appendChild(dim);
  dim.querySelector('[data-act="stay"]').addEventListener('click', () => dim.remove());
  dim.querySelector('[data-act="leave"]').addEventListener('click', () => { dim.remove(); saveSession(); session = null; screenOpen(); });
}

/* ---------- Done ---------- */
function finishSession() {
  const s = session; session = null; clearSavedSession();
  let word = null, fresh = [], wordDay = null, note = '';
  if (s.endEarly) {
    /* Nothing new is marked done: tomorrow repeats today, slower, with two choices. */
    store.saveState({ gentle: dateKey(1) });
    note = 'Tough one today. Tomorrow starts with these again, slower.';
  } else if (s.kind === 'check') {
    const pct = s.total ? Math.round(s.right / s.total * 100) : 0;
    store.saveState({ checked: pct });
    note = pct >= 80 ? `${pct}% on the hardest sounds. Stage 1 is solid.` : `${pct}% on the hardest sounds. The ones you missed stay in review; nobody is held back.`;
  } else if (s.reviewOnly) {
    store.saveState({ returned: dateKey() });
  } else if (s.kind === 'words') {
    wordDay = WORD_DAYS[s.day - 1];
    wordDay.sentences.forEach((x, i) => { const id = sentenceId(s.day, i); if (!(store.item(id) && store.item(id).seen)) store.saveItem(id, { step: 1, due: dateKey(1), seen: true }); });
    store.saveState({ wordDone: Math.max(store.state.wordDone || 0, s.day), lastDone: dateKey() });
    word = { ko: wordDay.sentences[0].ko, en: wordDay.sentences[0].en.replace(/[.?]$/, '') };
  } else if (s.day) {
    fresh = DAYS[s.day - 1].letters;
    fresh.forEach(ch => { if (!(store.item(ch) && store.item(ch).seen)) store.saveItem(ch, { step: 1, due: dateKey(1), seen: true }); });
    if (DAYS[s.day - 1].finals) FINALS.forEach(f => { if (!(store.item('f-' + f.ch) && store.item('f-' + f.ch).seen)) store.saveItem('f-' + f.ch, { step: 1, due: dateKey(1), seen: true }); });
    store.saveState({ dayDone: Math.max(store.state.dayDone, s.day), lastDone: dateKey() });
    word = DAYS[s.day - 1].word;
  }
  const tall = matchMedia('(max-width: 760px)').matches;
  const L = tall ? OPEN_LAYOUT.tall : OPEN_LAYOUT.wide;
  const minutes = Math.max(1, Math.round((s.spent || 0) / 60000));
  const stats = [`${minutes} ${minutes === 1 ? 'minute' : 'minutes'}`];
  if (s.total) stats.push(`${Math.round(s.right / s.total * 100)}% right`);
  if (wordDay) stats.push(`${wordDay.cards.length} new words`);
  if (fresh.length) stats.push(`${fresh.length} new sounds`);
  else if (!wordDay && !s.reviewOnly && s.day && DAYS[s.day - 1].finals) stats.push(`${FINALS.length} ending sounds`);
  else if (!wordDay && !s.reviewOnly && s.day && DAYS[s.day - 1].changes) stats.push(`${CHANGES.length} sound changes`);
  const dueTomorrow = Object.values(store.items).filter(it => it.due === dateKey(1)).length;
  const root = show(`
    <div class="o-box">
      <div class="confetti">${openConfetti(L, tall)}</div>
      <div class="o-art">${wordDay ? wordArt(wordDay, tall) : !s.reviewOnly && s.day ? openArt(DAYS[s.day - 1].art || fresh, L.slots) : ''}</div>
      <div class="d-hero" lang="ko">${s.endEarly ? '괜찮아요' : '잘했어요'}</div>
      <div class="d-label">${s.endEarly ? 'Stopped early' : s.kind === 'check' ? 'Stage 1 check' : wordDay ? 'You can now say' : word ? 'You can now read' : 'Reviews done'}</div>
      <button class="d-word ${wordDay ? 'line' : ''}" lang="ko" style="--fit:${word && !wordDay ? Math.min(1, 3 / [...word.ko].length).toFixed(2) : 1}" ${word ? 'data-act="hear" aria-label="Hear the word"' : 'disabled'}>${s.endEarly ? '내일' : s.kind === 'check' ? '한글' : word ? word.ko : '복습'}</button>
      <div class="d-meaning">${note || (word ? `“${word.en[0].toUpperCase() + word.en.slice(1)}.” Tap the word to hear it.` : 'Everything due right now is finished.')}</div>
      <div class="d-stats">${stats.join(' · ')}${dueTomorrow ? ` · ${dueTomorrow} to review tomorrow` : ''}</div>
      <div class="o-actions">
        <button class="o-begin" data-act="home">Done</button>
        <div class="o-links"><button data-act="map"><i class="glyph"></i>Sound map</button></div>
      </div>
    </div>`, 'open done');
  audio.sessionDone(); burstConfetti(root); animateConfetti(root);
  if (word) on(root, '[data-act="hear"]', () => audio.say(word.ko));
  on(root, '[data-act="home"]', screenOpen); on(root, '[data-act="map"]', screenMap);
  setKeys(e => { if (e.key === 'Enter') screenOpen(); });
}

/* ================= Boot ================= */

/* Anything unexpected shows the error screen instead of a frozen page. */
let booted = false;
addEventListener('error', e => { if (booted && e.message && !/ResizeObserver/.test(e.message)) screenError(); });
addEventListener('offline', () => { let el = document.querySelector('.net-mark'); if (!el) { el = document.createElement('div'); el.className = 'sync-mark net-mark'; document.body.appendChild(el); } el.textContent = 'Offline · saving when you’re back'; });
addEventListener('online', () => { const el = document.querySelector('.net-mark'); if (el) el.remove(); });

(async function boot() {
  store.loadLocal();
  const started = Date.now();
  /* Wait for saved progress, but never hold the screen for more than a few seconds. */
  const wait = ms => new Promise(r => setTimeout(r, ms));
  audio.init(); audio.loadSfx(); audio.findVoice(); audio.initMic(); audio.loadVoice();
  try { speechSynthesis.addEventListener('voiceschanged', () => audio.findVoice()); } catch (e) { /* no device voices */ }
  await Promise.race([store.connect().then(() => { renderSyncMark(); watchSharedSession(); }), wait(7000)]);
  await wait(Math.max(0, 1900 - (Date.now() - started)));
  $app.hidden = false;
  if (!store.state.setup && !store.state.dayDone) screenWelcome(); else screenOpen();
  booted = true;
  renderSyncMark();
  const bootEl = document.getElementById('boot');
  bootEl.classList.add('out'); setTimeout(() => bootEl.remove(), 400);
  /* Another device finished something: refresh the Open screen if that is where we are. */
  store.onChange(() => { if (!session && document.querySelector('.screen.open:not(.welcome):not(.setup):not(.done)')) screenOpen(); });
  matchMedia('(max-width: 760px)').addEventListener('change', () => { if (document.querySelector('.screen.open:not(.welcome):not(.setup):not(.done)')) screenOpen(); });
})();
