// 離線快取。安裝時把整個遊戲存進手機，之後先用手機裡的版本，新版在背景準備好再換
const V = 'breakisle-/*VER*/', FILES = /*FILES*/[], TC = 'breakisle-tailcat-/*TCV*/', AC = 'breakisle-audio', AUDIO = /*AUDIO*/[]; // 連線工具很大，第一次玩連線時才下載，之後留著；聲音檔名帶內容雜湊，改版時沒變的不必重抓
self.addEventListener('install', (e) => e.waitUntil(caches.open(V).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => {
  // 打擊音效跟遊戲一起裝好；抓不到也不擋安裝
  const u = AUDIO.find((f) => f.startsWith('sfx.')); if (!u) return 0; const q = new Request('./audio/' + u); return caches.open(AC).then((c) => c.match(q).then((r) => r || fetch(q).then((n) => (n.ok ? c.put(q, n) : 0)))).catch(() => 0);
})));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n.startsWith('breakisle-') && n !== V && n !== TC && n !== AC).map((n) => caches.delete(n)))).then(() => caches.open(AC)).then((c) => (c.keys ? c.keys().then((k) => Promise.all(k.filter((r) => !AUDIO.some((f) => r.url.endsWith('/' + f))).map((r) => c.delete(r)))) : 0)).then(() => self.clients.claim())));
self.addEventListener('message', (e) => { if (e.data === 'go') self.skipWaiting(); });
self.addEventListener('fetch', (e) => {
  const q = e.request; if (q.method !== 'GET' || new URL(q.url).origin !== self.location.origin) return;
  if (q.mode !== 'navigate' && (q.cache === 'reload' || q.cache === 'no-store')) return; // 檢查更新時要直接問網站
  if (/\/(tailcat|audio)\//.test(q.url)) { e.respondWith(caches.open(q.url.includes('/audio/') ? AC : TC).then((c) => c.match(q).then((r) => r || fetch(q).then((n) => { if (n.ok) { const k = n.clone(); e.waitUntil(c.put(q, k).catch(() => {})); } return n; })))); return; }
  e.respondWith(caches.open(V).then((c) => c.match(q.mode === 'navigate' ? './' : q, { ignoreSearch: true })).then((r) => r || fetch(q)));
});
