// Sori service worker: keeps the app working offline, and lets updates in.
const V = 'sori-202612191315';
const SHELL = ["./", "index.html", "app.css", "app.js", "data.js", "standalone.js", "manifest.webmanifest", "WantedSansVariable.woff2", "sfx/done.wav", "sfx/right0.wav", "sfx/right1.wav", "sfx/right2.wav", "sfx/right3.wav", "sfx/right4.wav", "sfx/right5.wav", "sfx/step.wav", "sfx/tap.wav", "sfx/wrong.wav", "icons/icon-180.png", "icons/icon-192.png", "icons/icon-512.png", "icons/maskable-512.png", "voice/index.json", "voice/n-core.mp3", "voice/n0.mp3", "voice/n1.mp3", "voice/n2.mp3", "voice/n3.mp3", "voice/n4.mp3", "voice/n5.mp3", "voice/n6.mp3"];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const url = new URL(r.url); if (url.origin !== location.origin) return;
  const fresh = r.mode === 'navigate' ? new Request(r.url, { cache: 'no-cache', credentials: 'same-origin' }) : new Request(r, { cache: 'no-cache' });
  e.respondWith(fetch(fresh).then(res => { if (res.ok) { const cp = res.clone(); caches.open(V).then(c => c.put(r, cp)); } return res; })
    .catch(() => caches.match(r, { ignoreSearch: true }).then(m => m || (r.mode === 'navigate' ? caches.match('index.html') : Response.error()))));
});
