/* Service worker: deixa o aplicativo instalável e abrindo rápido (cache dos arquivos).
   Ao publicar uma nova versão, aumente VERSAO para forçar a atualização. */
const VERSAO = 'v16';
const CACHE = 'controle-arp-' + VERSAO;
const SHELL = ['./', 'index.html', 'css/app.css', 'firebase-config.js', 'js/store.js', 'js/arp.js', 'js/pdf.js', 'js/os.js', 'js/servicos.js', 'js/demandas.js', 'js/gmail.js', 'js/home.js', 'js/app.js', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png'];
const CDN = /^https:\/\/(www\.gstatic\.com\/firebasejs|cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net|fonts\.googleapis\.com|fonts\.gstatic\.com)\//;

self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === location.origin) {
    // arquivos do app: rede primeiro (sempre a versão mais nova), cache se offline
    e.respondWith(fetch(req).then(r => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then(x => x.put(req, c)); } return r; }).catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match('index.html'))));
  } else if (CDN.test(req.url)) {
    // bibliotecas versionadas: cache primeiro
    e.respondWith(caches.match(req).then(r => r || fetch(req).then(n => { if (n.ok) { const c = n.clone(); caches.open(CACHE).then(x => x.put(req, c)); } return n; })));
  }
  // Firestore, login Google e Gmail: sempre direto na rede
});
