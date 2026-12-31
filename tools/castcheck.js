// 角色成品檢查：新角色或改過的角色都要全部通過才能放進遊戲。node tools/castcheck.js [id ...]
const SF = (require('./env'), require('./load')(15)), V = SF.V, T = THREE, ids = process.argv.slice(2).length ? process.argv.slice(2) : SF.ROSTER.map((f) => f.id);
// 上限由 2026-12-26 十個角色的實測值訂出來，再留一點空間
const MAX = { faces: 2400, bones: 30, mesh: 72, tex: 48, move: 78 }, TALL = [1.3, 1.8];
const COMMON = 'idle run walk stop land jump fall dash hurt0 hurt1 dizzy fly down getup roll ledge climb trap swirl zip held heldslam carry grab stuck win tuna throw use shoot'.split(' ');
const LEVEL = /^(idle|run|walk|stop|land|dash|hurt\d|dizzy|stuck|a\d|gu|sk)$/; let bad = 0;
for (const id of ids) {
  const e = [], w = [], say = (ok, t) => ok || e.push(t), m = new V.Model(id, {}), an = new V.Animator(m, SF.fighter(process.env.LIKE || id)), h = m.c.h, r = V.CAST[id], D = SF.fighter(process.env.LIKE || id), g = m.mesh.geometry, kb = (s) => (s.length * 0.75) / 1024, pos = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, v = new T.Vector3();
  const n = { faces: h.mesh.nt, bones: h.bones.length, mesh: kb(r.m), tex: kb(r.t), move: kb(r.a) }; for (const k in MAX) say(n[k] <= MAX[k], `${k} ${Math.round(n[k])} > ${MAX[k]}`);
  // 片段齊全、長度夠
  const need = COMMON.concat(Object.keys(D.m).filter((k) => k !== 'lg'), 'lg', D.float ? 'glide' : []); for (const k of need) say(m.clip(k), '缺片段 ' + k);
  for (const k in D.m) { const c = m.clip(k), d = Math.ceil(D.m[k].dur * (D.m[k].pace || 1)); if (c && c.len < d - 2) say(D.m[k].hold || c.loop, `${k} 只有 ${c.len} 格，招式要 ${d}`); }
  for (let i = 0; i < pos.count; i++) { let s = 0; for (let j = 0; j < 4; j++) s += sw.getComponent(i, j); if (Math.abs(s - 1) > 0.02) { say(false, '權重加起來不是 1'); break; } }
  // 身體、手裡的東西各取一些點，逐格看它們在哪裡
  const nm = h.bones, own = Array.from({ length: pos.count }, (_, i) => nm[si.getX(i)]), body = [], hand = [], BODY = /^(hips|torso|chest|head|arm|fore|hand|leg|shin|foot)/; own.forEach((b, i) => { if (/^(leg|shin|foot)/.test(b) ? i % 2 === 0 : BODY.test(b) && i % 6 === 0) body.push(i); if (/^(wpn|hand|orb)/.test(b) && i % 3 === 0) hand.push(i); });
  const at = (k, t) => { an.debug(k, t); m.group.updateMatrixWorld(true); m.skel.update(); }, pt = (i) => m.mesh.applyBoneTransform(i, v.fromBufferAttribute(pos, i));
  const low = () => { let y = 9; for (const i of body) y = Math.min(y, pt(i).y); return y; }, high = () => { let y = -9; for (let i = 0; i < pos.count; i += 2) y = Math.max(y, pt(i).y); return y; };
  at('idle', 0); const tall = high(); say(tall > TALL[0] && tall < TALL[1], `站著高 ${tall.toFixed(2)}，要在 ${TALL.join(' 到 ')}`);
  for (const k in h.clips) { const c = m.clip(k); if (!LEVEL.test(k)) continue; let a = 9, b = -9, fa = 0; for (let t = 0; t <= c.len; t += 3) { at(k, t); const y = low(); if (y < a) { a = y; fa = t; } b = Math.max(b, y); } say(a > -0.1, `${k} 第 ${fa} 格陷進地裡 ${a.toFixed(2)}`); if (/idle|dizzy/.test(k)) say(b < 0.06, `${k} 腳離地 ${b.toFixed(2)}`); }
  at('down', 120); { const y = low(), z = high(); say(y > -0.1 && y < 0.1, `躺下離地 ${y.toFixed(2)}`); void z; }
  // 循環片段接得起來
  for (const k in h.clips) { const c = m.clip(k); if (!c.loop) continue; const d = (a, b) => { let s = 0; for (let j = 0; j < h.bones.length * 4; j += 4) { let q = 0; for (let i = 0; i < 4; i++) q += c.D[a * c.W + j + i] * c.D[b * c.W + j + i]; s = Math.max(s, 2 * Math.acos(Math.min(1, Math.abs(q)))); } return s; }; let mx = 0; for (let i = 1; i < c.n; i++) mx = Math.max(mx, d(i - 1, i)); const j = d(c.n - 1, 0); say(j < mx * 1.6 + 0.05, `${k} 頭尾接不起來（${j.toFixed(2)}，平常最多 ${mx.toFixed(2)}）`); }
  // 打中的那一刻，手或武器要真的在動、真的伸到前面
  for (const k in D.m) { const q = D.m[k].hits && D.m[k].hits[0], c = m.clip(k); if (!q || !c || /ul|sk|as/.test(k)) continue; const P = [], pc = D.m[k].pace || 1; for (const t of [Math.max(0, q.f0 - 8) * pc, (q.f0 + 1) * pc]) { at(k, t); P.push(hand.map((i) => pt(i).clone())); } let go = 0, far = 0;  P[0].forEach((p, i) => { go = Math.max(go, p.distanceTo(P[1][i])); far = Math.max(far, Math.hypot(P[1][i].x, P[1][i].z)); }); if (go < 0.3) e.push(`${k} 打中前手幾乎沒動（${go.toFixed(2)}）`); if (far < 0.4) e.push(`${k} 打中時沒伸出去（${far.toFixed(2)}）`);  }
  console.log(`${e.length ? '不行' : '通過'} ${id.padEnd(8)} ${n.faces} 面 ${n.bones} 骨 網格 ${n.mesh.toFixed(0)} 貼圖 ${n.tex.toFixed(0)} 動作 ${n.move.toFixed(0)} KB 高 ${tall.toFixed(2)}${e.length ? '\n   ' + e.join('\n   ') : ''}${w.length ? '\n   提醒：' + w.join('；') : ''}`); bad += e.length; m.dispose();
}
console.log(bad ? `有 ${bad} 個問題` : '都正常'); process.exit(bad ? 1 : 0);
