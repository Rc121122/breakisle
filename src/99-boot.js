// 瀏覽器啟動：建立畫布、載入字型、處理錯誤與前後景切換
(function () {
  const $ = (i) => document.getElementById(i), msg = (t) => { const m = $('msg'); if (m) m.textContent = t; }, g = SF.Game;
  // 頁面上的字跟著遊戲語言換
  SF.onLang = () => { for (const e of document.querySelectorAll('[data-zh]')) { if (!e.dataset.en) e.dataset.en = e.textContent; e.textContent = SF.T(e.dataset.en, e.dataset.zh); } document.title = SF.T('Breakisle', '碎島狂鬥'); };
  const go = async () => {
    try {
      if (document.fonts && document.fonts.load) await Promise.race([Promise.all([document.fonts.load('900 20px "SF Sans"', 'Aa碎島'), document.fonts.load('700 20px "SF Sans"', '碎島')]), new Promise((r) => setTimeout(r, 2500))]).catch(() => {});
      await Promise.race([SF.V.castReady(), new Promise((r) => setTimeout(r, 8000))]); // 頭像在開場就要拍，先等角色貼圖解開
      const ui = $('ui'), probe = $('safe');
      // 螢幕這一層只負責貼上畫好的圖，平滑邊緣在離屏緩衝做過了，不用再開多重取樣、深度和模板
      const make = (cv) => { const r = new THREE.WebGLRenderer({ canvas: cv, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' }); let tm = 0; cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); g.lost(); clearTimeout(tm); tm = setTimeout(() => fresh(cv), 2500); }); cv.addEventListener('webglcontextrestored', () => { clearTimeout(tm); if (cv.isConnected) setTimeout(() => g.back(r), 0); }); return r; };
      // 系統沒有把資源還回來：換一塊新的畫布重新開始，遊戲進度都還在
      let tries = 0; const fresh = (old) => {
        if (!old.isConnected || !g.gone) return; if (document.hidden) return void setTimeout(() => fresh(old), 1000);
        try { const cv = old.cloneNode(false); const r = make(cv); if (r.getContext().isContextLost()) throw new Error('lost'); old.replaceWith(cv); tries = 0; g.back(r); } catch (e) { console.error(e); if (++tries < 4) setTimeout(() => fresh(old), 1500 * tries); else { $('load').style.display = 'grid'; msg(SF.T('This device is out of graphics memory. Close other apps, then reload the page.', '手機的畫面記憶體不夠了，請關掉其他 App 再重新整理')); } }
      };
      const renderer = make($('gl'));
      // 開場前量一下螢幕每秒更新幾次，省電模式會鎖在 30
      const beat = await new Promise((done) => { const L = []; let p = 0; const f = (t) => { if (p) L.push(t - p); p = t; if (L.length < 11) requestAnimationFrame(f); else done(L.slice(2)); }; requestAnimationFrame(f); setTimeout(() => done(L.slice(2)), 900); });
      const safe = () => { const s = getComputedStyle(probe), p = (k) => parseFloat(s[k]) || 0; return { l: p('paddingLeft'), r: p('paddingRight'), t: p('paddingTop'), b: p('paddingBottom') }; };
      const mobile = /iPhone|iPad|Android/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && Math.min(screen.width, screen.height) < 900); SF.I.touch = mobile; SF.I.gesture = () => SF.A.unlock(); SF.I.attach(ui); addEventListener('keydown', () => SF.A.unlock());
      g.init({ renderer, ui, mobile, width: () => ui.clientWidth || innerWidth, height: () => ui.clientHeight || innerHeight, dpr: () => devicePixelRatio || 1, safe }); g.rate(beat); SF.Online.hash(); SF.Online.resume();
      let rt = 0; const rs = () => { clearTimeout(rt); rt = setTimeout(() => g.resize(), 80); }; addEventListener('resize', rs); addEventListener('orientationchange', rs); if (globalThis.visualViewport && visualViewport.addEventListener) visualViewport.addEventListener('resize', rs); addEventListener('pageshow', rs); setTimeout(rs, 400); setTimeout(rs, 1500);
      document.addEventListener('visibilitychange', () => { if (document.hidden) { if (!g.net) g.pauseGame(); SF.A.pause(true); } else SF.A.pause(false); });
      $('load').style.display = 'none'; let last = performance.now(), bad = 0; const loop = (t) => { requestAnimationFrame(loop); const dt = (t - last) / 1000; last = t; if (dt > 0 && dt < 0.2) g.perf(dt * 1000); try { g.frame(Math.max(0.001, dt)); bad = 0; const sh = $('share'), hd = g.state !== 'title'; if (sh && sh.hidden !== hd) { sh.hidden = hd; sh.style.display = hd ? 'none' : ''; } } catch (e) { console.error(e); if (++bad > 5) { $('load').style.display = 'grid'; msg(SF.T('Something broke. Please reload. ', '遊戲出錯了，請重新整理。') + e.message); } } }; requestAnimationFrame(loop); ui.focus();
    } catch (e) { console.error(e); $('load').style.display = 'grid'; msg(/webgl/i.test(e.message) ? SF.T('WebGL is off on this device or browser, so 3D cannot be shown.', '這台裝置或瀏覽器沒有開啟 WebGL，無法顯示 3D 畫面') : SF.T('Could not start: ', '啟動失敗：') + e.message); }
  };
  if (globalThis.THREE) go(); else msg(SF.T('The 3D library did not load. Check your connection and reload.', '3D 函式庫沒有載入成功，請檢查網路後重新整理'));
})();
