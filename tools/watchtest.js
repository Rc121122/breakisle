// 觀戰與震動的檢查：每種模式都把自己打倒幾次，看鏡頭有沒有去看活著的隊友（沒有就看敵人）、復活後有沒有回來；擊倒震動時自己有沒有留在畫面裡
// 用法：xvfb-run -a node tools/watchtest.js [寬 高]
const E = require('./env'), SF = require('./load')(15); SF.FONT = 'sans-serif'; const V = SF.V, T = THREE, W = +(process.argv[2] || 844), H = +(process.argv[3] || 390), r = E.renderer(64, 36), q = new T.Vector3(); let bad = 0; const ok = (n, c, x) => { if (!c) bad++; console.log(c ? 'ok  ' : 'BAD ', n, x === undefined ? '' : x); };
for (const M of SF.MODES.filter((m) => m.g < 3 && m.id !== 'duel')) {
  const ids = SF.ROSTER.map((x) => x.id), st = { n: 0, pal: 0, foe: 0, none: 0, wrong: 0, late: 0, home: 0, cut: 0, slide: 0, next: 0, far: 0, out: 0, fr: 0, sh: 0, mv: 0 };
  for (let k = 0; k < 2; k++) {
    const L = SF.fits(M.id), w = new SF.World({ stage: L[k % L.length].id, mode: M.id, seed: 21 + k, players: Array.from({ length: M.n }, (_, i) => ({ id: ids[(k + i * 3) % 10], team: M.teams ? i % 2 : i, human: i === 0, ai: { lv: 1 } })) }); SF.attachAI(w); const h = w.fighters[0]; h.brain = new SF.AI(w, h, 1); const v = new V.View(r, w, { quality: 0 }); v.resize(W, H); v.camUpdate(0, 1);
    let acc = 0, t = 0, dead = 0, back = 0, pf = v.focus; const step = () => { acc += v.slow; while (acc >= 1) { w.step(SF.aiInputs(w)); acc--; } const a = v.cam.position.clone(); v.update(1 / 60, acc, false); v.cam.updateMatrixWorld(); return a.distanceTo(v.cam.position); };
    for (let i = 0; i < 1500 && !w.rules.over; i++) {
      if (i % 420 === 200 && h.active()) { h.inv = 0; h.domeT = 0; h.haltT = 0; w.hurt(h, 99999, w.fighters.find((f) => f !== h && f.active() && f.team !== h.team) || null, {}, 1, 0, 1); st.n++; } if (i % 420 === 100 && h.active()) { const o = w.fighters.find((f) => f !== h && f.active() && f.team !== h.team && f !== w.rules.king); if (o && M.id !== 'infect') w.hurt(o, 99999, h, {}, 1, 0, 1); }
      const mv = step(), down = h.state === 'dead'; if (v.focus !== pf) { if (down && pf !== h) st.next++; pf = v.focus; }
      if (down) { dead++; back = 0; if (dead === 100) { const f = v.focus, pals = w.fighters.filter((o) => o !== h && o.team === h.team && o.active()); if (f === h) { if (w.fighters.some((o) => o !== h && o.active() && (o.team === h.team || !o.hidden || !h.waiting))) st.late++; else st.none++; } else if (f.team === h.team) st.pal++; else { st.foe++; if (pals.length) st.wrong++; } } } else { if (dead) back = 1; dead = 0; if (back) { back++; if (back === 62) { back = 0; if (v.focus === h) st.home++; else st.far++; } } }
      if (h.active() && v.focus === h && !v.gl && h.state !== 'spawn') { st.fr++; let m = 0; for (const y of [0.1, 1.5 * h.size]) { q.set(h.vis.x, h.vis.y + y, h.vis.z).project(v.cam); m = Math.max(m, Math.abs(q.x), Math.abs(q.y)); } if (v.qk) { st.sh++; st.mv = Math.max(st.mv, mv); } if (m > 1.0) st.out++; }
    } v.dispose();
  }
  const good = st.wrong === 0 && st.late === 0 && st.far === 0 && st.out / st.fr < 0.004; ok(M.id.padEnd(7), good, `倒下 ${st.n}，看隊友 ${st.pal}、看敵人 ${st.foe}、沒人可看 ${st.none}、選錯 ${st.wrong}、沒動 ${st.late}，復活後回到自己 ${st.home}／沒回來 ${st.far}，換看下一個 ${st.next}，出框 ${st.out}/${st.fr}，震動 ${st.sh} 幀、單幀最多移動 ${st.mv.toFixed(2)} 公尺`);
}
console.log(bad ? bad + ' 項不對' : '都正常', 'gl', r.getContext().getError()); process.exit(bad ? 1 : 0);
