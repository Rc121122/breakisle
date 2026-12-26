// 找出電腦玩家在原地高頻來回走動（跳針）的情況
// 用法：node tools/jitter.js [地圖,地圖|模式|-] [每組幾場] [難度] [印出幾筆]
// 標準：站在地上能自由走動時，1.5 秒內方向反轉 5 次以上，而且離起點不到 1.6 公尺；另外也數「想走卻走不動」和「附近沒人卻站著不動」
const cp = require('child_process'), [, , pick = '-', N0 = '4', lv = '2', SHOW = '0'] = process.argv, SRC = process.env.SRC, SF = require(SRC ? SRC + '/tools/load' : './load')(), U = SF.U, ids = SF.ROSTER.map((r) => r.id), PART = process.env.PART;
const jobs = []; for (const s of SF.STAGES) for (const m of s.for || ['ffa', 'zone']) if (pick === '-' || pick.split(',').includes(s.id) || pick.split(',').includes(m)) jobs.push([s.id, m]);
if (PART === undefined) { const out = [], Q = jobs.map((j, i) => i), T = [0, 0, 0, 0]; let run = 0; const next = () => { if (!Q.length) { if (!run) { out.forEach((l) => console.log(l)); console.log(`合計 每位電腦每分鐘 跳針 ${((T[0] / T[3]) * 60).toFixed(2)} 秒，撞牆 ${((T[1] / T[3]) * 60).toFixed(2)} 秒，發呆 ${((T[2] / T[3]) * 60).toFixed(2)} 秒`); } return; } const i = Q.shift(); run++; cp.execFile('node', [__filename, pick, N0, lv, SHOW], { env: Object.assign({}, process.env, { PART: String(i) }), maxBuffer: 1e8 }, (e, o, r) => { const [a, ...b] = (o || r).split('\n'); try { JSON.parse(a).forEach((v, k) => (T[k] += v)); } catch (q) { b.unshift(a); } out[i] = b.join('\n').trim(); run--; next(); }); }; for (let i = 0; i < 4; i++) next(); return; }
// 記下每一步是哪一行決定的，方便找原因
{ const A = SF.AI.prototype, o = A.out; Error.stackTraceLimit = 2; A.out = function (x, z, b) { const m = /:(\d+):(\d+)\)?$/.exec((new Error().stack.split('\n')[2] || '')); this.why = m ? m[1] + ':' + m[2] : '?'; return o.call(this, x, z, b); }; }
const [id, mode] = jobs[+PART], M = SF.mode(mode), W = 90, tot = [0, 0, 0, 0], why = {}, list = [];
for (let g = 0; g < +N0; g++) {
  const w = new SF.World({ stage: id, mode, seed: g * 71 + 9, players: U.shuffle(ids, U.rng(g * 13 + 5)).slice(0, M.n).map((q, i) => ({ id: q, team: M.teams && mode !== 'infect' ? i % 2 : i, ai: { lv: +lv } })) }); SF.attachAI(w); const H = w.fighters.map(() => []); let n = 0;
  while (!w.rules.over && n++ < 16000) {
    const I = SF.aiInputs(w); w.step(I); w.ev.length = 0;
    w.fighters.forEach((f, i) => {
      const L = H[i]; if (!f.active() || !f.brain) { L.length = 0; return; } tot[3]++; if (f.state !== 'free' || !f.ground) { if (f.state !== 'free' && f.state !== 'move') L.length = 0; else L.push(null); if (L.length > W) L.shift(); return; }
      const q = I[i] || { mx: 0, mz: 0 }, k = U.hyp(q.mx, q.mz); L.push([f.x, f.z, k > 0.3 ? q.mx / k : 0, k > 0.3 ? q.mz / k : 0, f.brain.why]); if (L.length > W) L.shift(); if (L.length < W) return;
      const P = L.filter((p) => p); if (P.length < 60) return; let rev = 0, last = null, far = 0, mv = 0, foe = 99; for (const p of P) { far = Math.max(far, U.hyp(p[0] - P[0][0], p[1] - P[0][1])); if (p[2] || p[3]) { mv++; if (last && p[2] * last[2] + p[3] * last[3] < -0.2) rev++; last = p; } } for (const o of w.fighters) if (o.team !== f.team && o.active()) foe = Math.min(foe, U.hyp(o.x - f.x, o.z - f.z));
      const kind = far < 1.6 && rev >= 5 ? 0 : far < 0.5 && mv > 70 ? 1 : far < 0.5 && mv < 15 && foe > 5 ? 2 : -1; if (kind < 0) return; tot[kind]++; const C = {}; for (const p of P) C[p[4]] = (C[p[4]] || 0) + 1; const Y = Object.entries(C).sort((a, b) => b[1] - a[1]).slice(0, 2).map((e) => e[0]).sort().join('+'), s = ['跳針', '撞牆', '發呆'][kind] + ' ' + Y; why[s] = (why[s] || 0) + 1;
      if (w.t - (f.jt || -999) > 200) { f.jt = w.t; list.push(`${['跳針', '撞牆', '發呆'][kind]} 第${g}場 t=${w.t} ${f.def.id} 隊${f.team} (${f.x.toFixed(1)}, ${f.y.toFixed(1)}, ${f.z.toFixed(1)}) 反轉${rev} 最近敵人${foe.toFixed(1)} 目標${f.brain.tg ? f.brain.tg.x.toFixed(1) + ',' + f.brain.tg.y.toFixed(1) + ',' + f.brain.tg.z.toFixed(1) : '無'} ${Y}`); }
    });
  }
}
console.log(JSON.stringify(tot.map((v) => v / 60))); const m = tot[3] / 3600; console.log(`${mode.padEnd(7)}${id.padEnd(10)} 每分鐘 跳針 ${(tot[0] / 60 / m).toFixed(2)} 秒 撞牆 ${(tot[1] / 60 / m).toFixed(2)} 秒 發呆 ${(tot[2] / 60 / m).toFixed(2)} 秒  ${Object.entries(why).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([a, b]) => a + ' ' + (b / 60).toFixed(1)).join('；')}`); list.slice(0, +SHOW).forEach((l) => console.log('   ' + l));
