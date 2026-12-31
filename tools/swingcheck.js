// 打擊畫面檢查：把每一招真的演一遍，量「看起來」打多遠、多寬、哪幾格亮著，跟真正的判定比。
// 用法：xvfb-run -a node tools/swingcheck.js [--json 檔案] [角色 ...]。圓圈（V.reach）不算，只算身體、武器和揮擊的光。
const E = require('./env'), SF = require('./load')(15); SF.FONT = 'sans-serif'; const V = SF.V, T = THREE, fs = require('fs');
let av = process.argv.slice(2), jf = null; const ji = av.indexOf('--json'); if (ji >= 0) { jf = av[ji + 1]; av.splice(ji, 2); }
const ids = av.length ? av : SF.ROSTER.map((f) => f.id), N = 192, r = E.renderer(N, N), gl = r.getContext(), px = new Uint8Array(N * N * 4), out = {}; r.setClearColor(0, 1); r.outputColorSpace = T.LinearSRGBColorSpace;
const cam = new T.OrthographicCamera(-5, 5, 5, -5, 0.1, 80), none = () => ({ mx: 0, mz: 0 }), v3 = new T.Vector3(); let bad = 0, n = 0;
const lum = (k) => Math.max(px[k], px[k + 1], px[k + 2]) / 255, BR = 0.3;
for (const id of ids) {
  const D = SF.fighter(id); out[id] = {};
  for (const mv in D.m) {
    const m = D.m[mv]; if (mv === 'lg') continue; const tl = !m.hits.length && (m.tl || []).find((q) => !q.k && q.f1 - q.f0 < 12), h = m.hits.find((q) => q.R) || (tl && { R: tl.R, arc: tl.arc || 360, f0: tl.f0, f1: tl.f1, tl: 1 }); if (!h) continue; n++; const air = mv === 'aa' || mv === 'as', SPAN = Math.max(5, h.R * 1.25); Object.assign(cam, { left: -SPAN, right: SPAN, top: SPAN, bottom: -SPAN }); cam.updateProjectionMatrix();
    const w = new SF.World({ stage: 'forge', mode: 'train', refill: false, items: false, hazards: false, seed: 3, players: [{ id, team: 0, human: true }, { id: 'cobble', team: 1 }] }), [f, o] = w.fighters; w.place(f, 0, 6); w.place(o, 9, -9); const v = new V.View(r, w, { quality: 2 }); v.resize(N, N); f.dir = 0; f.pdir = 0;
    for (let i = 0; i < 3; i++) { w.step([none()]); v.update(1 / 60, 1, false); } if (air) { f.y += 4; f.py = f.y; f.vy = 0; f.ground = false; } f.dir = 0; w.start(f, mv); f.dir = 0;
    const vw = v.f[0], M = vw.m, pos = M.mesh.geometry.attributes.position, si = M.mesh.geometry.attributes.skinIndex, nm = M.c.h.bones, hand = []; for (let i = 0; i < pos.count; i++) if (/^(wpn|hand|orb|fore|foot|horn|head)/.test(nm[si.getX(i)])) hand.push(i);
    const L = []; for (let t = 1; t <= m.dur + 14; t++) {
      w.step([none()]); const mf = f.mvd === m ? f.mf : t; v.update(1 / 60, 1, false); const S = f.size, X = f.vis.x, Y = f.vis.y, Z = f.vis.z;
      // 武器伸到哪
      M.group.updateMatrixWorld(true); M.skel.update(); let far = 0, fa = 0; for (const i of hand) { M.mesh.applyBoneTransform(i, v3.fromBufferAttribute(pos, i)); v3.applyMatrix4(M.mesh.matrixWorld); const dx = v3.x - X, dz = v3.z - Z, q = Math.hypot(dx, dz); if (q > far) { far = q; fa = Math.atan2(dx, dz); } }
      // 光：從正上方看，只留揮擊的光
      const keep = new Set(v.fx.arcs.map((a) => a.m).concat(h.tl ? v.fx.discs.filter((d) => d.kind === 1 && !d.free && Math.hypot(d.m.position.x - X, d.m.position.z - Z) < 0.3).map((d) => d.m) : [])), hid = []; v.scene.traverse((q) => { if ((q.isMesh || q.isSprite || q.isPoints || q.isLine) && !keep.has(q) && q.layers.mask === 1) { q.layers.set(5); hid.push(q); } }); const bg = v.scene.background, fg = v.scene.fog; v.scene.background = null; v.scene.fog = null;
      cam.position.set(X, Y + 30, Z); cam.up.set(0, 0, -1); cam.lookAt(X, Y, Z); r.setRenderTarget(null); r.clear(); r.render(v.scene, cam); gl.readPixels(0, 0, N, N, gl.RGBA, gl.UNSIGNED_BYTE, px); for (const q of hid) q.layers.set(0); v.scene.background = bg; v.scene.fog = fg;
      let R = 0, bins = new Uint8Array(72), pk = 0; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = (j * N + i) * 4, l = lum(k); pk = Math.max(pk, l); if (l < BR) continue; const x = ((i + 0.5) / N * 2 - 1) * SPAN, z = -((j + 0.5) / N * 2 - 1) * SPAN, d = Math.hypot(x, z); if (d > R) R = d; if (d > h.R * 0.7) bins[Math.floor(((Math.atan2(x, z) + Math.PI) / (2 * Math.PI)) * 72) % 72] = 1; }
      L.push({ t, R: R / S, bins, pk, far: far / S, fa });
      if (w.freeze > 0) t--;
    }
    v.dispose();
    const on = L.filter((q) => q.R > 0.3), hit = L.filter((q) => q.t >= h.f0 && q.t <= h.f1), un = (a) => { const b = new Uint8Array(72); for (const q of a) q.bins.forEach((x, i) => (b[i] |= x)); return b.reduce((x, y) => x + y, 0) * 5; };
    const q = { real: { tl: h.tl || 0, R: h.R, arc: h.arc, f0: h.f0, f1: h.f1 }, light: { R: +Math.max(0, ...hit.map((x) => x.R)).toFixed(2), Rall: +Math.max(0, ...L.map((x) => x.R)).toFixed(2), arc: un(hit), arcAll: un(L), from: on.length ? on[0].t : 0, to: on.length ? on[on.length - 1].t : 0 }, wpn: { R: +Math.max(...hit.map((x) => x.far)).toFixed(2), peak: L.reduce((a, b) => (b.far > a.far && b.t <= h.f1 + 6 ? b : a)).t }, L: L.map((x) => [x.t, +x.R.toFixed(2), +x.far.toFixed(2), Math.round((x.fa * 180) / Math.PI)]) }; out[id][mv] = q;
    const e = []; if (Math.abs(q.light.R - h.R) > Math.max(0.12, h.R * 0.06) && !(h.tl && q.light.R > h.R && q.light.R < h.R * 1.1)) e.push('遠近'); if (Math.abs(q.light.arc - h.arc) > 25) e.push('寬度'); if (q.light.from < h.f0 - 2 || q.light.from > h.f0 + 1) e.push('開始'); if (q.light.to < h.f1 || (!h.tl && q.light.to > h.f1 + 7)) e.push('結束'); if (!h.tl && q.wpn.R < h.R * 0.5 && !(((V.SLASH || {})[id] || {})[mv] || {}).cast) e.push('武器太短'); q.bad = e; if (e.length) bad++;
    console.log(`${e.length ? '✗' : '✓'} ${id.padEnd(8)} ${mv}  判定 ${h.R.toFixed(2)}m ${String(h.arc).padStart(3)}° ${h.f0}-${h.f1}格 | 光 ${q.light.R.toFixed(2)}m ${String(q.light.arc).padStart(3)}° ${q.light.from}-${q.light.to}格 | 武器 ${q.wpn.R.toFixed(2)}m 最遠在第 ${q.wpn.peak} 格 ${e.join('、')}`);
  }
}
if (jf) fs.writeFileSync(jf, JSON.stringify(out)); console.log(bad ? `${n} 招裡有 ${bad} 招對不上` : `${n} 招都對得上`); process.exitCode = bad ? 1 : 0;
