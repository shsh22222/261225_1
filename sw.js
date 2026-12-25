// 一度開けばオフラインでも遊べるようにする。つながるときは常に新しいものを優先。
const NAME = 'atama-punk-1';
const FILES = ['./', 'index.html', 'css/style.css', 'js/main.js', 'js/core.js', 'js/data.js', 'js/art.js', 'js/audio.js', 'js/store.js', 'manifest.webmanifest', 'icons/icon-192.png'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(NAME).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n.startsWith('atama-punk-') && n !== NAME).map((n) => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request).then((r) => { if (r.ok || r.type === 'opaque') { const k = r.clone(); e.waitUntil(caches.open(NAME).then((c) => c.put(e.request, k))); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
