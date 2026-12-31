// 輸入：觸控搖桿與按鈕、鍵盤、手把
(function () {
  const { U } = SF;
  const KM = { KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', KeyJ: 'atk', KeyZ: 'atk', KeyK: 'skl', KeyX: 'skl', KeyL: 'ult', KeyC: 'ult', Space: 'jump', ShiftLeft: 'dash', ShiftRight: 'dash', KeyV: 'dash', Semicolon: 'dash', KeyE: 'item', KeyI: 'item', Escape: 'pause', KeyP: 'pause', Enter: 'ok' };
  const I = (SF.I = { held: {}, hit: {}, pts: new Map(), ptr: [], touch: false, stick: null, btns: [], rep: 0, pad: null, vib: true });
  const press = (k) => { if (!I.held[k]) I.hit[k] = 1; I.held[k] = 1; };
  I.attach = (el) => {
    const xy = (e) => { const r = el.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    addEventListener('keydown', (e) => { if (e.target && /^(INPUT|TEXTAREA|BUTTON|A)$/.test(e.target.tagName)) return; const k = KM[e.code]; if (!k) return; I.touch = false; if (e.repeat) { if (/up|down|left|right|jump/.test(k)) e.preventDefault(); return; } press(k); I.any = 1; e.preventDefault(); });
    addEventListener('keyup', (e) => { const k = KM[e.code]; if (k) I.held[k] = 0; });
    addEventListener('blur', () => { I.held = {}; });
    el.addEventListener('pointerdown', (e) => { e.preventDefault(); const [x, y] = xy(e); I.touch = e.pointerType !== 'mouse'; I.any = 1; I.gesture && I.gesture(); const p = { id: e.pointerId, x, y, x0: x, y0: y, k: null }; I.pts.set(e.pointerId, p); I.ptr.push({ t: 'd', x, y, p }); if (I.play) I.grab(p); try { el.setPointerCapture(e.pointerId); } catch (_) { /* 某些瀏覽器不支援 */ } });
    el.addEventListener('pointermove', (e) => { const [x, y] = xy(e); I.mx = x; I.my = y; const p = I.pts.get(e.pointerId); if (!p) return; p.x = x; p.y = y; if (I.play && p.k && p.k !== 'stick') I.slide(p); });
    const up = (e) => { const [x, y] = xy(e), p = I.pts.get(e.pointerId); if (!p) return; I.pts.delete(e.pointerId); I.ptr.push({ t: 'u', x, y, x0: p.x0, y0: p.y0 }); if (p.k === 'stick') I.stick = null; else if (p.k) I.held['t' + p.k] = 0; I.gesture && I.gesture(); };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('contextmenu', (e) => e.preventDefault());
    for (const n of ['touchstart', 'touchmove']) el.addEventListener(n, (e) => e.preventDefault(), { passive: false });
  };
  I.at = (x, y) => { let b = null, bd = 1e9; for (const q of I.btns) { const d = U.hyp(x - q.x, y - q.y) / q.r; if (d < 1.22 && d < bd) { bd = d; b = q; } } return b; };
  I.grab = (p) => { const b = I.at(p.x, p.y); if (b) { p.k = b.k; I.hit[b.k] = 1; I.held['t' + b.k] = 1; I.buzz(8); } else if (!I.stick && I.touch && I.inStick(p.x, p.y)) { p.k = 'stick'; I.stick = p; p.cx = I.fix ? I.sc.x : p.x; p.cy = I.fix ? I.sc.y : p.y; } };
  // 搖桿有兩種：跟隨（拇指按在哪就從哪開始，拉遠會跟著走）、固定（圓心不動，按在圓圈附近才算）。搖桿被搬到右邊時，跟隨的範圍也換到右半邊
  I.inStick = (x, y) => { const c = I.sc; if (I.fix) return U.hyp(x - c.x, y - c.y) < c.r * 2.2; return y > I.H * 0.22 && (c && c.x > I.W / 2 ? x > I.W * 0.45 : x < I.W * 0.55); };
  // 手指滑到另一顆按鈕也算按下
  I.slide = (p) => { const b = I.at(p.x, p.y); if (b && b.k !== p.k && b.k !== 'pause') { I.held['t' + p.k] = 0; p.k = b.k; I.hit[b.k] = 1; I.held['t' + b.k] = 1; } };
  I.buzz = (n) => { if (I.vib && I.touch && globalThis.navigator && navigator.vibrate) try { navigator.vibrate(n); } catch (_) { /* 不支援 */ } };
  I.pollPad = () => {
    const g = globalThis.navigator && navigator.getGamepads ? [...navigator.getGamepads()].find((p) => p && p.connected) : null; if (!g) { I.pad = null; return; }
    const pv = I.pad || { b: [] }, b = g.buttons.map((x) => x.pressed), M = { 2: 'atk', 3: 'skl', 5: 'ult', 7: 'ult', 0: 'jump', 1: 'dash', 4: 'item', 6: 'dash', 9: 'pause' }; for (const i in M) { if (b[i] && !pv.b[i]) { I.hit[M[i]] = 1; I.any = 1; if (M[i] === 'jump') I.hit.ok = 1; } I.held['p' + M[i]] = b[i] || (I.held['p' + M[i]] && Object.keys(M).some((j) => M[j] === M[i] && b[j])); }
    const x = Math.abs(g.axes[0]) > 0.2 ? g.axes[0] : 0, y = Math.abs(g.axes[1]) > 0.2 ? g.axes[1] : 0; for (const [i, k, v] of [[12, 'up', y < -0.6], [13, 'down', y > 0.6], [14, 'left', x < -0.6], [15, 'right', x > 0.6]]) { const on = b[i] || v; if (on && !(pv.d || {})[k]) I.hit[k] = 1; (pv.nd = pv.nd || {})[k] = on; }
    I.pad = { x: x || (b[15] ? 1 : b[14] ? -1 : 0), y: y || (b[13] ? 1 : b[12] ? -1 : 0), b, d: Object.assign({}, pv.nd), nd: pv.nd };
  };
  // 給戰鬥用的輸入；長按攻擊會自動連打
  I.game = () => {
    const h = I.held, o = { mx: 0, mz: 0 }; let x = (h.right ? 1 : 0) - (h.left ? 1 : 0), y = (h.down ? 1 : 0) - (h.up ? 1 : 0);
    if (I.stick) { const p = I.stick, R = I.sr || 52; let dx = p.x - p.cx, dy = p.y - p.cy; let d = U.hyp(dx, dy); if (d > R * 1.25 && !I.fix) { p.cx += dx * (1 - (R * 1.25) / d); p.cy += dy * (1 - (R * 1.25) / d); dx = p.x - p.cx; dy = p.y - p.cy; d = R * 1.25; } const m = U.sat((d / R - 0.14) / 0.6); if (d > 1) { x = (dx / d) * m; y = (dy / d) * m; } }
    if (I.pad && (I.pad.x || I.pad.y)) { x = I.pad.x; y = I.pad.y; }
    const m = U.hyp(x, y); if (m > 1) { x /= m; y /= m; } o.mx = x; o.mz = y;
    for (const k of ['atk', 'skl', 'ult', 'jump', 'dash', 'item']) if (I.hit[k]) o[k] = 1;
    if (h.atk || h.tatk || h.patk) { if (++I.rep > 14 && I.rep % 7 === 0) o.atk = 1; } else I.rep = 0;
    o.jumpH = !!(h.jump || h.tjump || h.pjump); return o;
  };
  I.clear = () => { I.hit = {}; I.ptr.length = 0; };
  I.reset = () => { I.held = {}; I.clear(); I.stick = null; for (const p of I.pts.values()) p.k = null; };
})();
