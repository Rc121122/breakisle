// 真的打起來時對不對：電腦互打，每次揮擊打中人的那一格，光要亮著，而且被打的人要在光的範圍裡。node tools/swinglive.js [秒數]
const E = require('./env'), SF = require('./load')(23), V = SF.V, r = E.renderer(64, 64), N = +(process.argv[2] || 60) * 60; let n = 0, dark = 0, far = 0, wide = 0, lit = 0, idle = 0; const bad = {};
for (let k = 0; k < 5; k++) {
  const ids = SF.ROSTER.slice(k * 2, k * 2 + 2).concat(SF.ROSTER[(k * 2 + 5) % 10], SF.ROSTER[(k * 2 + 6) % 10]).map((f) => f.id), w = new SF.World({ stage: 'forge', mode: 'ffa', seed: 7 + k, players: ids.map((id, i) => ({ id, team: i, ai: { lv: 2 } })) }); SF.attachAI(w); const v = new V.View(r, w, { quality: 0 }); v.resize(64, 64);
  for (let i = 0; i < N; i++) {
    w.step(SF.aiInputs(w)); const L = w.ev.filter((e) => e.k === 'hit' && e.att && e.att.mvd && e.att.mvd.hits.some((h) => h.R) && !e.chain).map((e) => ({ a: e.att, m: e.att.mvd, mf: e.att.mf, v: e.v, x: e.v.x - e.att.x, z: e.v.z - e.att.z, dir: e.att.dir })); v.update(1 / 60, 1, w.freeze > 0);
    for (const q of L) { const h = q.m.hits.find((h) => h.R && q.mf >= h.f0 && q.mf <= h.f1); if (!h) continue; n++; const b = v.fx.arcs.find((b) => b.on && b.o.f === q.a && b.o.m === q.m && b.m.visible && b.fd < 0.2), d = Math.hypot(q.x, q.z), key = q.a.def.id + ' ' + q.a.mv; if (!b) { dark++; bad[key] = (bad[key] || 0) + 1; } else if (d - q.v.r > h.R * q.a.size + 0.05) far++; }
    for (const b of v.fx.arcs) if (b.on && b.m.visible && b.o.m && b.fd === 0 && !b.o.hold) { lit++; const f = b.o.f; if (f.mvd === b.o.m && (f.mf < b.o.f0 - 2 || f.mf > b.o.f1 + 1)) idle++; }
  } v.dispose();
}
console.log(`打中 ${n} 次：光沒亮 ${dark}，人在光外 ${far}。光亮著 ${lit} 格，其中打不到人的 ${idle} 格`, bad);
process.exitCode = dark + far > n * 0.01 ? 1 : 0;
