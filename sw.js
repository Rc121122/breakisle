// 離線快取。安裝時把整個遊戲存進手機，之後先用手機裡的版本，新版在背景準備好再換
const V = 'breakisle-ec105d19f4', FILES = ["./", "./three.min.js", "./manifest.webmanifest", "./icons/apple-touch-icon.png", "./icons/favicon-32.png", "./icons/icon-192.png", "./icons/icon-512.png", "./icons/icon-maskable-512.png"], TC = 'breakisle-tailcat-0b64be48cf', AC = 'breakisle-audio', AUDIO = ["beet5_base.86e693af.mp3", "beet5_hot.baf8da97.mp3", "cancan_base.b9f85fef.mp3", "cancan_hot.0f1b689a.mp3", "canon_base.377f13e6.mp3", "canon_hot.86e5ae3e.mp3", "danube_base.010f88a6.mp3", "danube_hot.3740c260.mp3", "dies_base.7b49daff.mp3", "dies_hot.f11bc154.mp3", "elise_base.a85b0af8.mp3", "elise_hot.47203900.mp3", "entertainer_base.f4f29465.mp3", "entertainer_hot.cfff7fcc.mp3", "mountain_base.f153fdd4.mp3", "mountain_hot.2d6327d7.mp3", "queen_base.b5648213.mp3", "queen_hot.e833804b.mp3", "sfx.17419c08.mp3", "sym25_base.a375f70d.mp3", "sym25_hot.d3ce4a9a.mp3", "tell_base.8afc98d7.mp3", "tell_hot.371ce30e.mp3", "toccata_base.9c394e24.mp3", "toccata_hot.6e9dc92f.mp3", "troll_base.4864efbc.mp3", "troll_hot.b9ea06f1.mp3", "turca_base.4e794460.mp3", "turca_hot.d635ff68.mp3"]; // 連線工具很大，第一次玩連線時才下載，之後留著；聲音檔名帶內容雜湊，改版時沒變的不必重抓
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
