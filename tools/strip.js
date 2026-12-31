// 連續動作圖：照劇本真的操作一次，每隔幾格拍一張，看動作有沒有滑步、抖動、穿模。
// 用法：xvfb-run -a node tools/strip.js 角色[,角色] 劇本 輸出.png [每幾格一張] [side|game|front]
// 劇本：run start stop turn jump land combo hit fall down getup roll ledge dash walk
const E = require('./env'), SF = require('./load')(15), V = SF.V, T = THREE; const [, , idl, sc, out, st = '3', vw = 'side'] = process.argv, ids = idl === 'all' ? SF.ROSTER.map((f) => f.id) : idl.split(','), CW = 150, CH = 170, r = E.renderer(CW, CH); r.outputColorSpace = T.LinearSRGBColorSpace;
const K = (o) => Object.assign({ mx: 0, mz: 0 }, o), step = +st;
const hang = (w, f) => { for (let a = 0; a < 6.3; a += 0.1) for (let d = 4; d < 16; d += 0.25) { f.x = Math.cos(a) * d; f.z = Math.sin(a) * d; f.y = -1.1; if (w.ter.ground(f.x, f.z, 1, 0, 0) < -20) { const l = w.ter.ledge(f); if (l) { f.set('ledge'); f.ledge = l; f.hang = 200; f.ground = false; return; } } } };
// 每個劇本：f 開始前的準備、in(i) 第 i 格的輸入、a 從第幾格拍、n 拍幾張
const SCN = {
  run: { in: () => K({ mx: 1 }), a: 60, n: 12 }, start: { in: (i) => K({ mx: i > 10 ? 1 : 0 }), a: 9, n: 14 }, stop: { in: (i) => K({ mx: i < 50 ? 1 : 0 }), a: 48, n: 14 },
  turn: { in: (i) => K({ mx: i < 50 ? 1 : -1 }), a: 48, n: 14 }, turn90: { in: (i) => K(i < 50 ? { mx: 1 } : { mz: 1 }), a: 48, n: 14 },
  jump: { in: (i) => K({ jump: i === 10 ? 1 : 0, jumpH: i >= 10 && i < 30 ? 1 : 0 }), a: 8, n: 18 }, runjump: { in: (i) => K({ mx: 1, jump: i === 40 ? 1 : 0, jumpH: i >= 40 && i < 60 ? 1 : 0 }), a: 38, n: 20 },
  combo: { in: (i) => K({ atk: i > 9 && i % 4 === 0 ? 1 : 0 }), a: 9, n: 40 }, dash: { in: (i) => K({ dash: i === 10 ? 1 : 0, mx: i >= 10 && i < 20 ? 1 : 0 }), a: 9, n: 14 },
  hit: { ev: { 10: (w, f, o) => w.applyHit(f, { dmg: 20, kb: 3, kbg: 0, ang: 8, lvl: 1, el: 'blunt', stun: 26 }, o, o, o), 26: (w, f, o) => w.applyHit(f, { dmg: 20, kb: 3, kbg: 0, ang: 8, lvl: 1, el: 'blunt', stun: 26 }, o, o, o) }, in: () => K(), a: 9, n: 18 },
  fall: { ev: { 10: (w, f, o) => w.applyHit(f, { dmg: 60, kb: 13, kbg: 6, ang: 40, lvl: 3, el: 'blunt' }, o, o, o) }, in: () => K(), a: 9, n: 30 },
  climb: { ev: { 2: hang }, in: (i) => K({ jump: i === 14 ? 1 : 0 }), a: 10, n: 16 }, climbhit: { ev: { 2: hang }, in: (i) => K({ atk: i === 14 ? 1 : 0 }), a: 12, n: 20 }, walk: { in: () => K({ mx: 0.5 }), a: 60, n: 14 },
  skill: { in: (i) => K({ skl: i === 10 ? 1 : 0 }), a: 9, n: 24 }, air: { in: (i) => K({ jump: i === 10 ? 1 : 0, jumpH: i >= 10 && i < 30 ? 1 : 0, atk: i === 26 ? 1 : 0 }), a: 24, n: 22 },
  getup: { ev: { 10: (w, f, o) => w.applyHit(f, { dmg: 60, kb: 9, kbg: 4, ang: 40, lvl: 3, el: 'blunt' }, o, o, o) }, in: (i, f) => K({ jump: f.state === 'down' && f.sf > 40 ? 1 : 0 }), from: (f) => f.state === 'down' && f.sf > 38, n: 14 },
  roll: { ev: { 10: (w, f, o) => w.applyHit(f, { dmg: 60, kb: 9, kbg: 4, ang: 40, lvl: 3, el: 'blunt' }, o, o, o) }, in: (i, f) => K({ mx: f.state === 'down' && f.sf > 40 || f.state === 'roll' || (f.state === 'free' && i > 90) ? 1 : 0 }), from: (f) => f.state === 'down' && f.sf > 38, n: 18 },
};
const S = SCN[sc], W = +(process.env.WRAP || S.n), L = Math.ceil(S.n / W), C = E.C.createCanvas(CW * W, CH * ids.length * L), x = C.getContext('2d'); x.font = '13px sans-serif';
ids.forEach((id, j) => {
  const w = new SF.World({ stage: 'dojo', mode: 'train', refill: false, items: false, hazards: false, seed: 3, players: [{ id, team: 0, human: true }, { id: 'cobble', team: 1 }] }), [f, o] = w.fighters; w.place(f, -6, 1); w.place(o, 8, -4); f.dir = f.pdir = 1.57; 
  const v = new V.View(r, w, { quality: 2 }); v.resize(CW, CH); const cam = new T.PerspectiveCamera(22, CW / CH, 0.1, 60); let n = 0, a = S.a || 0, go = !S.from;
  for (let i = 0; n < S.n && i < 500; i++) {
    if (S.ev && S.ev[i]) { const sx = o.x, sz = o.z; o.x = f.x + 1; o.z = f.z; S.ev[i](w, f, o); o.x = sx; o.z = sz; }
    w.step([S.in(i, f)]); v.update(1 / 60, 1, false); w.freeze = 0; if (!go && S.from(f)) { go = true; a = i; } if (!go || i < a || (i - a) % step) continue;
    const X = f.vis.x, Y = f.vis.y, Z = f.vis.z, d = 5.6; if (vw === 'game') cam.position.set(X, Y + 5.2, Z + 4.4); else if (vw === 'front') cam.position.set(X + d, Y + 1.2, Z + 0.8); else if (/climb/.test(sc)) cam.position.set(X + Math.cos(f.dir) * d + 0.3, Y + 1.6, Z - Math.sin(f.dir) * d);  else cam.position.set(X + 0.5, Y + 1.15, Z + d); cam.lookAt(X, Y + 0.75, Z); r.setRenderTarget(null); r.render(v.scene, cam); const px = (n % W) * CW, py = (j * L + Math.floor(n / W)) * CH; x.drawImage(E.grab(r, CW, CH), px, py); x.fillStyle = '#fff'; x.fillText(`${n ? '' : id + ' '}${i} ${f.state === 'move' ? f.mv + f.mf : f.state}`, px + 4, py + 14); n++;
  } v.dispose();
}); E.save(C, out); console.log(sc, ids.length, r.getContext().getError());
