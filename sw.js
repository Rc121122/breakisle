// 離線快取。安裝時把整個遊戲存進手機，之後先用手機裡的版本，新版在背景準備好再換
const V = 'breakisle-a12a992059', FILES = ["./", "./three.min.js", "./manifest.webmanifest", "./icons/apple-touch-icon.png", "./icons/favicon-32.png", "./icons/icon-192.png", "./icons/icon-512.png", "./icons/icon-maskable-512.png"], TC = 'breakisle-tailcat-0b64be48cf'; // 連線工具很大，第一次玩連線時才下載，之後留著
self.addEventListener('install', (e) => e.waitUntil(caches.open(V).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' }))))));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n.startsWith('breakisle-') && n !== V && n !== TC).map((n) => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('message', (e) => { if (e.data === 'go') self.skipWaiting(); });
self.addEventListener('fetch', (e) => {
  const q = e.request; if (q.method !== 'GET' || new URL(q.url).origin !== self.location.origin) return;
  if (q.mode !== 'navigate' && (q.cache === 'reload' || q.cache === 'no-store')) return; // 檢查更新時要直接問網站
  if (q.url.includes('/tailcat/')) { e.respondWith(caches.open(TC).then((c) => c.match(q).then((r) => r || fetch(q).then((n) => { if (n.ok) { const k = n.clone(); e.waitUntil(c.put(q, k).catch(() => {})); } return n; })))); return; }
  e.respondWith(caches.open(V).then((c) => c.match(q.mode === 'navigate' ? './' : q, { ignoreSearch: true })).then((r) => r || fetch(q)));
});
