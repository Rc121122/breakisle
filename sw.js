// 離線快取。安裝時把整個遊戲存進手機，之後先用手機裡的版本，新版在背景準備好再換
const V = 'breakisle-e550b1bc34', FILES = ["./", "./three.min.js", "./manifest.webmanifest", "./icons/apple-touch-icon.png", "./icons/favicon-32.png", "./icons/icon-192.png", "./icons/icon-512.png", "./icons/icon-maskable-512.png"];
self.addEventListener('install', (e) => e.waitUntil(caches.open(V).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' }))))));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n.startsWith('breakisle-') && n !== V).map((n) => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('message', (e) => { if (e.data === 'go') self.skipWaiting(); });
self.addEventListener('fetch', (e) => {
  const q = e.request; if (q.method !== 'GET' || new URL(q.url).origin !== self.location.origin) return;
  e.respondWith(caches.open(V).then((c) => c.match(q.mode === 'navigate' ? './' : q, { ignoreSearch: true })).then((r) => r || fetch(q)));
});
