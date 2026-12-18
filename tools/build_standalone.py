import shutil, os, json, re, datetime
SRC='app'; X='standalone-src'; OUT='standalone'
if os.path.exists(OUT): shutil.rmtree(OUT)
shutil.copytree(SRC, OUT)
shutil.copy(X+'/standalone.js', OUT)
shutil.copytree(X+'/icons', OUT+'/icons')
h=open(OUT+'/index.html').read()
h=re.sub(r'<script type="application/json" class="claude-artifacts-manifest">.*?</script>\n','',h)
head='''<meta name="theme-color" content="#0D0D0D">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="apple-mobile-web-app-title" content="Sori">
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="icons/icon-192.png">
<link rel="apple-touch-icon" href="icons/icon-180.png">
<title>Sori</title>
</head>'''
h=re.sub(r'<title>.*?</title>\n?','',h)
h=h.replace('</head>',head,1)
h=h.replace('<meta name="viewport" content="width=device-width, initial-scale=1">','<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">')
h=h.replace('<script src="data.js"></script>','<script src="standalone.js"></script>\n<script src="data.js"></script>')
open(OUT+'/index.html','w').write(h)
json.dump({"name":"Sori","short_name":"Sori","description":"Learn Korean, starting with Hangul","id":"./","start_url":"./","scope":"./","display":"standalone","background_color":"#0D0D0D","theme_color":"#0D0D0D",
 "icons":[{"src":"icons/icon-192.png","sizes":"192x192","type":"image/png"},{"src":"icons/icon-512.png","sizes":"512x512","type":"image/png"},{"src":"icons/maskable-512.png","sizes":"512x512","type":"image/png","purpose":"maskable"}]},open(OUT+'/manifest.webmanifest','w'),indent=1)
files=['./','index.html','app.css','app.js','data.js','standalone.js','manifest.webmanifest','WantedSansVariable.woff2']+['sfx/'+f for f in sorted(os.listdir(OUT+'/sfx'))]+['icons/'+f for f in sorted(os.listdir(OUT+'/icons'))]+(['voice/'+f for f in sorted(os.listdir(OUT+'/voice'))] if os.path.isdir(OUT+'/voice') else [])
v='sori-'+datetime.datetime.now().strftime('%Y%m%d%H%M')
open(OUT+'/sw.js','w').write(f"""// Sori service worker: keeps the app working offline, and lets updates in.
const V = '{v}';
const SHELL = {json.dumps(files)};
self.addEventListener('install', e => {{ e.waitUntil(caches.open(V).then(c => c.addAll(SHELL.map(u => new Request(u, {{ cache: 'reload' }})))).then(() => self.skipWaiting())); }});
self.addEventListener('activate', e => {{ e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); }});
self.addEventListener('fetch', e => {{
  const r = e.request; if (r.method !== 'GET') return;
  const url = new URL(r.url); if (url.origin !== location.origin) return;
  const fresh = r.mode === 'navigate' ? new Request(r.url, {{ cache: 'no-cache', credentials: 'same-origin' }}) : new Request(r, {{ cache: 'no-cache' }});
  e.respondWith(fetch(fresh).then(res => {{ if (res.ok) {{ const cp = res.clone(); caches.open(V).then(c => c.put(r, cp)); }} return res; }})
    .catch(() => caches.match(r, {{ ignoreSearch: true }}).then(m => m || (r.mode === 'navigate' ? caches.match('index.html') : Response.error()))));
}});
""")
open(OUT+'/.nojekyll','w').write('')
open(OUT+'/README.md','w').write("""# Sori 소리

A personal app for learning Korean: Hangul first, then words, sentences and scenes from shows. Short daily sessions with listening, reading, handwriting and spaced reviews.

Progress is kept on the device and can be shared between phone and computer through Dropbox (Settings › Sync).

Install on iPhone: open the site in Safari → Share → Add to Home Screen.
Install on a computer: open the site in Chrome or Edge → the install icon in the address bar (or Settings › Install Sori).
""")
print('built', len(files), 'cached files')
