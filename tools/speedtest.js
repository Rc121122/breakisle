// 斜走速度測試：把兩軸都推滿，不管在哪個狀態都不能比正常推桿走得遠
// 用法：node tools/speedtest.js
const SF = require('./nettest').ctx(0), N = SF.Net, U = SF.U, ids = SF.ROSTER.map((r) => r.id); let bad = 0;
const world = (id, seed) => { const w = new SF.World({ stage: 'meadow', mode: 'duel', seed, items: false, hazards: false, players: [{ id, team: 0, human: true }, { id: 'timber', team: 1, human: true }] }); for (let i = 0; i < 200; i++) w.step([]); const f = w.fighters[0]; w.place(w.fighters[1], 9, -5); f.x = f.px = 0; f.z = f.pz = 5; f.vx = f.vz = 0; f.inv = 0; return [w, f]; };
// 正常的推桿：長度最多 1；也試封包裡兩軸都寫滿
const net = (q) => N.unpack(N.pack(q)), D = Math.SQRT1_2, raw = (a, b, k) => (a << 16) | (b << 8) | (k || 0);
const way = { 直走: () => net({ mx: 1, mz: 0 }), 斜走: () => net({ mx: D, mz: -D }), 兩軸推滿: () => N.unpack(raw(255, 1)), 超出範圍: () => N.unpack(raw(0, 0, 128)) };
const kind = {
  跑步: (w, f, q) => q, 跳躍: (w, f, q, i) => (i % 30 === 5 ? Object.assign(q, { jump: 1 }) : q), 閃避: (w, f, q, i) => (i % 40 === 5 ? Object.assign(q, { dash: 1 }) : q),
  攻擊: (w, f, q, i) => (i % 9 === 0 ? Object.assign(q, { atk: 1 }) : q), 技能: (w, f, q, i) => (i === 5 ? Object.assign(q, { skl: 1 }) : q), 大招: (w, f, q, i) => { if (i === 5) { f.ult = 100; q.ult = 1; } return q; },
};
const R = {}; for (const k in kind) {
  const o = {}; for (const n in way) { o[n] = 0; for (const id of ids) { const [w, f] = world(id, 5); let top = 0; for (let i = 0; i < 45; i++) { const x = f.x, z = f.z; w.step([kind[k](w, f, way[n](), i)]); if (f.state === 'free' && f.ground) top = Math.max(top, U.hyp(f.x - x, f.z - z) * 60 / f.def.spd); } o[n] = Math.max(o[n], top); } }
  const ok = Math.max(o.兩軸推滿, o.超出範圍) <= Math.max(o.直走, o.斜走) * 1.01; if (!ok) bad++; R[k] = o;
  console.log(' ', k, Object.entries(o).map(([a, b]) => `${a} ${b.toFixed(3)}`).join('  '), ok ? '' : '← 比正常快');
}
for (const [a, b] of [[255, 1], [0, 0], [0, 255], [255, 255]]) { const [w, f] = world('flick', 5); w.step([N.unpack(raw(a, b, 128))]); const m = U.hyp(f.inp.mx, f.inp.mz); if (m > 1.0001) { bad++; console.log('  方向太長', a, b, m); } }
console.log(bad ? `有 ${bad} 個問題` : '都正常'); process.exit(bad ? 1 : 0);
