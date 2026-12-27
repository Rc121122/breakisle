// 手機把畫面資源收走再還回來：在標題、選角、對戰、結算各收一次，比對前後的畫面是不是一樣
// 用法：node tools/losttest.js [輸出圖檔開頭]    兩種情況都試：同一個繪圖環境還回來、整個換新的
const path = require('path'), E = require('./env'), OUT = process.argv[2], W = 640, H = 300; globalThis.innerWidth = W; globalThis.innerHeight = H; globalThis.localStorage = { d: {}, getItem(k) { return this.d[k] || null; }, setItem(k, v) { this.d[k] = v; } }; globalThis.addEventListener = () => {};
for (const w of [700, 900]) E.C.GlobalFonts.registerFromPath(path.join(__dirname, `../assets/sf-${w}.ttf`), 'SF Sans');
const gl0 = E.gl; let made; E.gl = (w, h) => { const gl = gl0(w, h), S = (made = {}); for (const n of ['Texture', 'Buffer', 'Program', 'Framebuffer', 'Renderbuffer', 'VertexArray', 'Shader']) { const L = (S[n] = new Set()), c = gl['create' + n], d = gl['delete' + n]; if (!c) continue; gl['create' + n] = (...a) => { const o = c.apply(gl, a); L.add(o); return o; }; gl['delete' + n] = (o) => { if (o && !L.has(o)) return; L.delete(o); return d.call(gl, o); }; } gl.wipeAll = () => { let k = 0; for (const n in S) for (const o of S[n]) { gl['delete' + n](o); k++; } return k; }; return gl; };
// 畫布要記得事件，才能照瀏覽器的順序通知
const mkR = () => { const gl = E.gl(W, H), L = {}, cv = { width: W, height: H, style: {}, addEventListener: (k, f) => (L[k] = L[k] || []).push(f), removeEventListener() {}, getContext: () => gl }, r = new THREE.WebGLRenderer({ canvas: cv, context: gl, antialias: false, depth: false, stencil: false }); r.setSize(W, H, false); r.setPixelRatio = () => {}; r.setSize = () => {}; r._gl = gl; r.fire = (k) => { for (const f of L[k] || []) f({ preventDefault() {} }); }; return r; };
const SF = require('./load')(23), g = SF.Game; let r = mkR(); const ui = E.mk(W, H), log = console.log; console.log = (...a) => /^THREE.WebGLRenderer: Context/.test(a[0]) || log(...a); let bad = 0;
g.init({ renderer: r, ui, mobile: false, width: () => W, height: () => H, dpr: () => 1, safe: () => ({ l: 0, r: 0, t: 0, b: 0 }) }); const f = (n) => { for (let i = 0; i < n; i++) g.frame(1 / 60); };
const shot = () => { if (g.state === 'hero') g.show.render(W, H, false); else g.draw3(g.view); return E.grab(g.r, W, H); }, data = (c) => c.getContext('2d').getImageData(0, 0, W, H).data, diff = (a, b) => { const p = data(a), q = data(b); let s = 0, far = 0; for (let i = 0; i < p.length; i += 4) { const d = Math.max(Math.abs(p[i] - q[i]), Math.abs(p[i + 1] - q[i + 1]), Math.abs(p[i + 2] - q[i + 2])); s += d; if (d > 60) far++; } return [s / (p.length / 4), (400 * far) / p.length]; };
const lum = (c) => { const p = data(c); let s = 0; for (let i = 0; i < p.length; i += 4) s += p[i] + p[i + 1] + p[i + 2]; return s / (p.length * 0.75); };
const trial = (name, how) => {
  const st = g.state, q0 = g.qa, a = shot(), t = g.w.t; g.drops = 0; g.down = 0; g.scale = 1; let gone = 0; const vw = g.view; if (st === 'fight' || st === 'result') vw.update = () => {}; // 鏡頭先停住，才比得出畫面
  if (how === 'same') { r.fire('webglcontextlost'); g.lost(); gone = r._gl.wipeAll(); f(20); r.fire('webglcontextrestored'); g.back(r); } else { g.lost(); f(20); r = mkR(); g.back(r); }
  if (g.state !== st && g.state !== 'pause') { bad++; log('狀態跑掉', st, g.state); } const v = g.view, moved = g.w.t - t; let b; if (st === 'fight' || st === 'result') b = shot(); else { f(1); b = shot(); }
  const [m, far] = diff(a, b), e = g.r.getContext().getError(), ok = lum(b) > 20 && !e && !g.gone && (st === 'fight' || st === 'result' ? m < 2.5 && far < 1 : true) && Object.keys(SF.HUD.face).length === 10; if (!ok) bad++;
  log(`${ok ? 'ok  ' : '壞了'} ${name.padEnd(12)} ${how === 'same' ? '原環境還回來' : '換新的環境  '} 平均差 ${m.toFixed(2)} 明顯不同 ${far.toFixed(2)}% 亮度 ${lum(a).toFixed(0)}→${lum(b).toFixed(0)} 收走 ${gone} 件 戰況往前 ${moved} 步 狀態 ${st}→${g.state} gl ${e}`); if (OUT) { E.save(a, `${OUT}_${name}_${how}_a.png`); E.save(b, `${OUT}_${name}_${how}_b.png`); } delete vw.update; void q0; void v;
};
f(5);
for (const how of ['same', 'new']) {
  g.go('menu'); f(5); trial('選單', how); g.go('hero'); f(60); trial('選角', how);
  for (const [m, s] of [['ffa', 'market'], ['gift', 'toyshop'], ['flag', 'harbor'], ['zone', 'lake']]) { g.cfg.mode = m; g.cfg.stage = s; g.startMatch(); g.cnt = 0.01; f(150); trial(`${m}-${s}`, how); if (g.state === 'pause') g.resume(); f(30); if (g.state !== 'fight') { bad++; log('回不到對戰', g.state); } }
  g.w.rules.over = true; g.w.rules.winner = 0; g.over = 9; f(30); trial('結算', how); g.quit(); f(3);
}
log(bad ? `有 ${bad} 項要看` : '都正常'); process.exit(bad ? 1 : 0);
