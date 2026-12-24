// 只有安裝版才會載入：離線快取、安裝提示、更新、安卓返回鍵
(function () {
  const g = SF.Game, I = SF.I, $ = (i) => document.getElementById(i), ua = navigator.userAgent;
  const ios = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1), android = /Android/i.test(ua);
  const app = () => ['standalone', 'fullscreen'].some((m) => matchMedia(`(display-mode: ${m})`).matches && (m !== 'fullscreen' || !document.fullscreenElement)) || navigator.standalone === true;
  const P = (SF.PWA = { ios, android, app, prompt: null, ready: false, done: false });

  /* ---------- 離線與更新 ---------- */
  const sw = navigator.serviceWorker; let wait = null;
  if (sw) {
    const had = !!sw.controller; let re = false;
    sw.addEventListener('controllerchange', () => { if (!had || re) return; re = true; location.reload(); });
    sw.register('./sw.js').then((r) => {
      const see = (w) => { if (!w) return; const f = () => { if (w.state === 'installed' && sw.controller) wait = w; }; f(); w.addEventListener('statechange', f); };
      see(r.waiting); see(r.installing); r.addEventListener('updatefound', () => see(r.installing));
      document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => {}); });
    }).catch((e) => console.warn('離線快取沒有啟用', e));
    sw.ready.then(() => { P.ready = true; });
  }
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
    if (P.arm) P.arm(); if (wait && (t || g.state === 'menu') && box.hidden) { const w = wait; wait = null; w.postMessage('go'); }
  };
  P.tick(); setInterval(P.tick, 500);
})();
