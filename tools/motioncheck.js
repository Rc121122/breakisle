// 動作檢查：滑步、陷進地裡、動作銜接時的抖動。node tools/motioncheck.js [角色 ...]
// 滑步＝踩在地上的那隻腳相對於地面移動多快（佔跑速的百分比，0 最好）；抖動＝相鄰兩格之間關節轉太多
const E = require('./env'), SF = require('./load')(15); void E; const V = SF.V, T = THREE, ids = process.argv.slice(2).length ? process.argv.slice(2) : SF.ROSTER.map((f) => f.id), K = (o) => Object.assign({ mx: 0, mz: 0 }, o), v3 = new T.Vector3();
const rig = (id) => { const m = new V.Model(id, {}), an = new V.Animator(m, SF.fighter(id)), g = m.mesh.geometry, si = g.attributes.skinIndex, nm = m.c.h.bones, by = {}; for (let i = 0; i < si.count; i++) (by[nm[si.getX(i)]] = by[nm[si.getX(i)]] || []).push(i); return { m, an, by, nm, pos: g.attributes.position }; };
const world = (id) => { const w = new SF.World({ stage: 'dojo', mode: 'train', refill: false, items: false, hazards: false, seed: 3, players: [{ id, team: 0, human: true }, { id: 'cobble', team: 1 }] }), [f, o] = w.fighters; w.place(f, -6, 1); w.place(o, 8, -4); f.dir = f.pdir = 1.57; return { w, f, o }; };
const SC = { 跑: [60, 84, () => K({ mx: 1 })], 起跑: [10, 24, (i) => K({ mx: i >= 10 ? 1 : 0 })], 停下: [50, 70, (i) => K({ mx: i < 50 ? 1 : 0 })], 回頭: [50, 70, (i) => K({ mx: i < 50 ? 1 : -1 })], 連段: [10, 70, (i) => K({ atk: i > 9 && i % 4 === 0 ? 1 : 0 })], 站: [30, 90, () => K()] };
const out = {};
for (const id of ids) {
  const R = rig(id), row = (out[id] = {});
  for (const s in SC) {
    const { w, f } = world(id), [a, b, inp] = SC[s]; let last = null, sl = 0, n = 0, low = 9, hov = -9, jit = 0, jn = 0, pq = null;
    for (let i = 0; i <= b; i++) {
      w.step([inp(i)]); w.freeze = 0; w.ev.length = 0; const sp = Math.hypot(f.vx, f.vz) * 60, S = f.size; R.m.group.position.set(f.x, f.y, f.z); R.m.group.rotation.y = f.dir; R.m.group.scale.setScalar(S); R.an.update(f, 1 / 60, f.mf, sp); R.m.group.updateMatrixWorld(true); R.m.skel.update(); if (i < a) { last = null; continue; }
      const feet = ['footL', 'footR'].map((q) => { let y = 9; const p = R.by[q].map((k) => { R.m.mesh.applyBoneTransform(k, v3.fromBufferAttribute(R.pos, k)); v3.applyMatrix4(R.m.mesh.matrixWorld); y = Math.min(y, v3.y - f.y); return [v3.x, v3.y - f.y, v3.z]; }); return { y, p }; }), g = Math.min(feet[0].y, feet[1].y); low = Math.min(low, g); hov = Math.max(hov, g);
      if (last && f.ground) { let best = 9; feet.forEach((q, j) => { let a = 0, m = 0; q.p.forEach((o, k) => { const l = last[j].p[k]; if (o[1] < q.y + 0.012 && o[1] < 0.014 && l[1] < 0.014) { a += Math.hypot(o[0] - l[0], o[2] - l[2]) * 60; m++; } }); if (m) best = Math.min(best, a / m); }); if (best < 9) { sl += best; n++; } }
      last = feet; const cur = R.an.cur.slice(0, R.an.B * 4); if (pq) for (let j = 0; j < 17 * 4; j += 4) { const d = Math.abs(cur[j] * pq[j] + cur[j + 1] * pq[j + 1] + cur[j + 2] * pq[j + 2] + cur[j + 3] * pq[j + 3]), an = 2 * Math.acos(Math.min(1, d)); if (an > jit) { jit = an; jn = R.nm[j / 4]; } } pq = cur;
    }
    row[s] = { slip: n ? sl / n / SF.fighter(id).spd : 0, low, hov, jit: (jit * 180) / Math.PI, jn };
  }
  R.m.dispose(); console.log(id.padEnd(8) + Object.entries(row).map(([k, q]) => ` ${k} 滑${(q.slip * 100).toFixed(0).padStart(3)}% 高${q.low.toFixed(2)}~${q.hov.toFixed(2)} 轉${q.jit.toFixed(0)}°${q.jn} |`).join(''));
}
