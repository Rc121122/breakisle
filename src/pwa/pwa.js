// 只有安裝版才會載入：離線快取、安裝提示、更新、安卓返回鍵
(function () {
  const g = SF.Game, I = SF.I, $ = (i) => document.getElementById(i), ua = navigator.userAgent;
  const ios = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1), android = /Android/i.test(ua);
  const app = () => ['standalone', 'fullscreen'].some((m) => matchMedia(`(display-mode: ${m})`).matches && (m !== 'fullscreen' || !document.fullscreenElement)) || navigator.standalone === true;
  const P = (SF.PWA = { ios, android, app, prompt: null, ready: false, done: false, st: '' });

  /* ---------- 離線與更新 ---------- */
  const sw = navigator.serviceWorker; let wait = null, reg = null, going = false;
  if (sw) {
    const had = !!sw.controller; let re = false;
    sw.addEventListener('controllerchange', () => { if ((!had && !going) || re) return; re = true; location.reload(); });
    sw.register('./sw.js').then((r) => {
      reg = r;
      const see = (w) => { if (!w) return; const f = () => { if (w.state === 'installed' && sw.controller) wait = w; }; f(); w.addEventListener('statechange', f); };
      see(r.waiting); see(r.installing); r.addEventListener('updatefound', () => see(r.installing));
      document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => {}); });
    }).catch((e) => console.warn('離線快取沒有啟用', e));
    sw.ready.then(() => { P.ready = true; });
  }
  /* ---------- 檢查並更新：設定裡的按鈕，以及版本不同時加入房間 ---------- */
  const PRE = 'breakisle-', N = SF.Net, nap = (t) => new Promise((f) => setTimeout(f, t));
  const newest = async () => { const c = new AbortController(), t = setTimeout(() => c.abort(), 9000); try { const r = await fetch(`./version.json?t=${Date.now()}`, { cache: 'no-store', signal: c.signal }); if (!r.ok) throw new Error(r.status); return await r.json(); } finally { clearTimeout(t); } };
  // 等新的離線檔案準備好；沒有新的就回傳 null
  const fresh = async () => { if (!reg) return null; try { await reg.update(); } catch (e) { return wait; } for (let i = 0; i < 150; i++) { if (wait) return wait; if (i > 8 && !reg.installing && !reg.waiting) return null; await nap(200); } return null; };
  // 不靠離線快取的換法：先確定抓得到新檔案，才清掉舊的
  const hard = async () => {
    for (const f of ['./', './three.min.js', './manifest.webmanifest']) { const r = await fetch(f, { cache: 'reload' }); if (!r.ok) throw new Error(f); await r.arrayBuffer(); }
    await SF.Online.keep(); if (globalThis.caches) for (const k of await caches.keys()) if (k.startsWith(PRE) && !/tailcat|audio/.test(k)) await caches.delete(k);
    if (reg) await reg.unregister(); location.reload();
  };
  // 回傳 latest（已是最新）、off（抓不到）或 load（正在更新，馬上會重新整理）。force：就算是最新版也重新下載
  P.update = async (force) => {
    if (P.st === 'check' || P.st === 'load') return P.st; P.st = 'check';
    try {
      const v = await newest(), same = v.build === N.BUILD; if (same && !force) return (P.st = 'latest'); P.st = 'load';
      const w = same ? null : await fresh(); if (!w) { await hard(); return P.st; }
      await SF.Online.keep(); going = true; wait = null; w.postMessage('go'); setTimeout(() => location.reload(), 6000); return P.st;
    } catch (e) { console.warn('update', e); return (P.st = 'off'); }
  };
  if (navigator.storage && navigator.storage.persist && app()) navigator.storage.persist().catch(() => {});

  /* ---------- 安裝提示 ---------- */
  const btn = $('inst'), box = $('how');
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); P.prompt = e; });
  addEventListener('appinstalled', () => { P.done = true; P.prompt = null; });
  btn.addEventListener('click', async () => {
    if (P.prompt) { const e = P.prompt; P.prompt = null; e.prompt(); try { const c = await e.userChoice; if (c.outcome === 'accepted') P.done = true; } catch (_) { /* 使用者關掉了 */ } return; }
    $(ios ? 'hi' : 'ha').hidden = false; $(ios ? 'ha' : 'hi').hidden = true; box.hidden = false; $('hx').focus();
  });
  const close = () => { box.hidden = true; btn.focus(); }; $('hx').addEventListener('click', close); box.addEventListener('click', (e) => { if (e.target === box) close(); }); box.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } });

  /* ---------- 安卓返回鍵：先暫停或退回上一頁，標題與主選單才離開 ---------- */
  if (android && app()) {
    const root = () => g.state === 'title' || g.state === 'menu'; let armed = false;
    P.arm = () => { if (!root() && !armed) { armed = true; history.pushState({ g: 1 }, ''); } };
    addEventListener('popstate', () => { armed = false; if (!root()) I.hit.pause = 1; });
  }

  // 每半秒看一次狀態就夠了
  P.tick = () => {
    const t = g.state === 'title'; btn.hidden = !(t && !app() && !P.done && (P.prompt || ios || android));
    if (P.arm) P.arm(); if (wait && !going && P.st !== 'load' && (t || g.state === 'menu') && box.hidden) { const w = wait; wait = null; w.postMessage('go'); }
  };
  P.tick(); setInterval(P.tick, 500);
})();
