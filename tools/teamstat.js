// 隊伍勝率分析（條件機率）。電腦對電腦，抽籤組隊，回答三個問題：
//   一、P(贏｜隊伍裡有 A)、P(贏｜A 和 B 同隊)：哪些組合比兩個人各自的實力加起來還強？
//   二、P(贏｜A，對手有 B)：誰剋誰？
//   三、增益效果真正值多少：同一批隊伍、同一批亂數，只把「幫到隊友的那一部分」關掉再打一次，看勝率掉多少。
//      （只看「有補到血的場次贏得比較多」不準：領先的隊伍本來就比較有空補血，那是結果，不是原因。）
// 用法：node tools/teamstat.js 組合場數 每種增益場數 [輸出.json] [模式 duo] [電腦強度 2]
const cp = require('child_process'), fs = require('fs'); const [NA = '4000', NB = '600', out = '', mode = 'duo', lv = '2'] = process.argv.slice(2), PART = process.env.PART === undefined ? -1 : +process.env.PART, K = 4;
const SF = require('./load')(); if (process.env.BAL) { const b = JSON.parse(process.env.BAL); Object.assign(SF.POW, b.pow || {}); for (const m in b.multi || {}) SF.MULTI[m] = b.multi[m]; }
const ids = SF.ROSTER.map((r) => r.id), M = SF.mode(mode), half = M.n / 2, ST = SF.fits(mode).map((s) => s.id), nm = (i) => SF.fighter(i).name.zh || SF.fighter(i).name;
// 幫到隊友的部分；off(w, f) 只關掉給隊友的好處，自己的那份與對敵人的效果都留著
const HELP = {
  dewcap: ['補血圈和花園派對', (w, on) => { const h = w.heal; w.heal = function (f, n, by) { if (by && by !== f && by.team === f.team && by.def.id === 'dewcap') { w.H[f.team] += Math.min(n, f.hpMax - f.hp); if (!on) return; } return h.call(this, f, n, by); }; }],
  cobble: ['守護結界', (w, on) => { w.after = () => { for (const f of w.fighters) if (f.domeT > 0 && f.def.id !== 'cobble') { w.H[f.team]++; if (!on) f.domeT = 0; } }; }],
  inkwell: ['全隊隱形', (w, on) => { const c = w.cloak; w.cloak = function (f, t, a) { if (a && f.def.id !== 'inkwell') { w.H[f.team]++; if (!on) return; } return c.call(this, f, t, a); }; }],
  hemly: ['紅線縫合', (w, on) => { const h = w.hurt; w.hurt = function (v, d, by, q, ...r) { if (v.link && by && by !== v.link.by && by.team === v.link.by.team && !(q && q.linked)) { w.H[by.team]++; if (!on) { const L = v.link; v.link = null; const o = h.call(this, v, d, by, q, ...r); if (v.active()) v.link = L; return o; } } return h.call(this, v, d, by, q, ...r); }; }],
};
const why = (w) => { const W = w.rules.winner; return typeof W === 'number' ? W : W && W.team !== undefined ? W.team : -1; };
function play(T, seed, fx, on) {
  const P = []; for (let i = 0; i < half; i++) for (const t of [0, 1]) P.push({ id: T[t][i], team: t, ai: { lv: +lv } });
  const w = new SF.World({ mode, stage: ST[seed % ST.length], seed, players: P }); w.H = [0, 0]; SF.attachAI(w); if (fx) HELP[fx][1](w, on); let n = 0, fk = -1;
  while (!w.rules.over && n++ < 20000) { w.step(SF.aiInputs(w)); if (w.after) w.after(); if (fk < 0) for (const e of w.ev) if (e.k === 'ko') { fk = 1 - e.v.team; break; } w.ev.length = 0; }
  return { w, win: why(w), fk };
}
if (PART >= 0) {
  const A = [], B = {}; const na = Math.ceil(+NA / K), nb = Math.ceil(+NB / K);
  for (let i = 0; i < na; i++) { const sd = 1 + i * K + PART, r = SF.U.rng(sd * 13 + 5), p = SF.U.shuffle(ids, r).slice(0, M.n), T = [p.slice(0, half), p.slice(half)], o = play(T, sd); A.push([T[0], T[1], o.win, o.fk, o.w.fighters.map((f) => [f.def.id, f.stat.ko, f.stat.death, Math.round(f.stat.dmg)])]); }
  for (const x of Object.keys(HELP)) { B[x] = []; for (let i = 0; i < nb; i++) { const sd = 700001 + i * K + PART, r = SF.U.rng(sd * 17 + 3), p = SF.U.shuffle(ids.filter((q) => q !== x), r), s = i % 2, me = [x, ...p.slice(0, half - 1)], he = p.slice(half - 1, half - 1 + half), T = s ? [he, me] : [me, he], a = play(T, sd, x, 1), b = play(T, sd, x, 0); B[x].push([a.win === s ? 1 : 0, b.win === s ? 1 : 0, a.w.H[s]]); } }
  process.stdout.write(JSON.stringify({ A, B })); return;
}
const E = (p, n) => 1.96 * Math.sqrt(Math.max(p * (1 - p), 1e-4) / Math.max(1, n)), pc = (x) => (100 * x).toFixed(1), key = (a, b) => (ids.indexOf(a) < ids.indexOf(b) ? a + '+' + b : b + '+' + a);
Promise.all([0, 1, 2, 3].map((i) => new Promise((ok, no) => cp.execFile('node', [__filename, NA, NB, '-', mode, lv], { env: Object.assign({}, process.env, { PART: String(i) }), maxBuffer: 1e9 }, (e, o, r) => (e ? no(r) : ok(JSON.parse(o))))))).then((L) => {
  const A = [].concat(...L.map((l) => l.A)).filter((m) => m[2] >= 0), B = {}; for (const l of L) for (const x in l.B) B[x] = (B[x] || []).concat(l.B[x]);
  const one = {}, two = {}, vs = {}, add = (T, k, w) => { const q = (T[k] = T[k] || { n: 0, w: 0 }); q.n++; q.w += w; }, mate = {};
  for (const i of ids) mate[i] = { g: 0, ko: 0, d: 0, dmg: 0 };
  let fk = [0, 0]; for (const [a, b, win, f, S] of A) { if (f >= 0) { fk[0]++; if (f === win) fk[1]++; } [a, b].forEach((T, t) => { const w = win === t ? 1 : 0, U = t ? a : b; for (const x of T) { add(one, x, w); for (const y of U) add(vs, x + '>' + y, w); } for (let i = 0; i < T.length; i++) for (let j = i + 1; j < T.length; j++) add(two, key(T[i], T[j]), w); }); for (const [id, ko, d, dmg] of S) { const T = a.includes(id) ? a : b; for (const m of T) if (m !== id) { const q = mate[m]; q.g++; q.ko += ko; q.d += d; q.dmg += dmg; } } }
  // 每個人單獨的實力：最簡單的對數勝算加法模型（隊友相加、對手相減），用牛頓法式的小步迭代求解
  const s = Object.fromEntries(ids.map((i) => [i, 0])), sg = (x) => 1 / (1 + Math.exp(-x)), pred = (a, b) => sg(a.reduce((q, i) => q + s[i], 0) - b.reduce((q, i) => q + s[i], 0));
  for (let k = 0; k < 400; k++) { const g = {}, h = {}; for (const i of ids) (g[i] = 0), (h[i] = 1e-6); for (const [a, b, win] of A) { const p = pred(a, b), e = (win === 0 ? 1 : 0) - p, v = p * (1 - p); for (const i of a) (g[i] += e), (h[i] += v); for (const i of b) (g[i] -= e), (h[i] += v); } for (const i of ids) s[i] += (0.4 * g[i]) / h[i]; }
  const ex = {}, exv = {}; for (const [a, b] of A) { const p = pred(a, b); [a, b].forEach((T, t) => { const q = t ? 1 - p : p; for (let i = 0; i < T.length; i++) for (let j = i + 1; j < T.length; j++) { const k = key(T[i], T[j]); ex[k] = (ex[k] || 0) + q; } for (const x of T) for (const y of t ? a : b) exv[x + '>' + y] = (exv[x + '>' + y] || 0) + q; }); }
  const R = { mode, lv: +lv, matches: A.length, first: { n: fk[0], p: fk[1] / fk[0] }, one: {}, two: {}, vs: {}, mate: {}, help: {} };
  for (const i of ids) { const q = one[i], p = q.w / q.n; R.one[i] = { p, n: q.n, e: E(p, q.n) }; const m = mate[i]; R.mate[i] = { ko: m.ko / m.g, d: m.d / m.g, dmg: m.dmg / m.g }; }
  for (const k in two) { const q = two[k], p = q.w / q.n; R.two[k] = { p, n: q.n, e: E(p, q.n), x: ex[k] / q.n, lift: p - ex[k] / q.n }; }
  for (const k in vs) { const q = vs[k], p = q.w / q.n; R.vs[k] = { p, n: q.n, e: E(p, q.n), lift: p - exv[k] / q.n }; }
  for (const x in B) { const Q = B[x], n = Q.length, a = Q.reduce((t, q) => t + q[0], 0) / n, b = Q.reduce((t, q) => t + q[1], 0) / n, d = Q.map((q) => q[0] - q[1]), v = d.reduce((t, q) => t + (q - (a - b)) ** 2, 0) / (n - 1), H = Q.map((q) => q[2]).sort((p, q) => p - q), md = H[n >> 1], hi = Q.filter((q) => q[2] > md), lo = Q.filter((q) => q[2] <= md), av = (T) => T.reduce((t, q) => t + q[0], 0) / Math.max(1, T.length); R.help[x] = { name: HELP[x][0], n, on: a, off: b, d: a - b, e: 1.96 * Math.sqrt(v / n), used: Q.filter((q) => q[2] > 0).length / n, hi: av(hi), lo: av(lo), nh: hi.length, nl: lo.length }; }
  if (out && out !== '-') fs.writeFileSync(out, JSON.stringify(R));
  console.log(mode, '場數', A.length, '先拿第一個擊倒的隊伍勝率', pc(R.first.p) + '%');
  console.log('\nP(贏｜隊伍裡有這個人)，以及隊友的平均表現'); for (const i of ids.slice().sort((a, b) => R.one[b].p - R.one[a].p)) console.log(nm(i).padEnd(4, '　'), pc(R.one[i].p) + '% ±' + pc(R.one[i].e), 'n', R.one[i].n, ' 隊友 擊倒', R.mate[i].ko.toFixed(2), '被擊倒', R.mate[i].d.toFixed(2), '傷害', R.mate[i].dmg.toFixed(0));
  const S = Object.entries(R.two).sort((a, b) => b[1].lift - a[1].lift), sh = ([k, q]) => k.split('+').map(nm).join('＋').padEnd(6, '　') + ' ' + pc(q.p) + '% ±' + pc(q.e) + ' 預期 ' + pc(q.x) + '% 差 ' + (q.lift >= 0 ? '+' : '') + pc(q.lift) + ' n ' + q.n + (Math.abs(q.lift) > q.e ? ' *' : '');
  console.log('\n一起上場比各自實力相加更好的組合（* 超過誤差；45 組裡單靠運氣也會有兩三組）'); S.slice(0, 8).forEach((q) => console.log(sh(q))); console.log('更差的組合'); S.slice(-8).forEach((q) => console.log(sh(q)));
  const V = Object.entries(R.vs).sort((a, b) => b[1].lift - a[1].lift); console.log('\n對手有某人時特別好打'); V.slice(0, 8).forEach(([k, q]) => console.log(k.split('>').map(nm).join(' 對 '), pc(q.p) + '% ±' + pc(q.e), '差 +' + pc(q.lift), 'n', q.n));
  console.log('\n增益效果：同一批隊伍開與關'); for (const x in R.help) { const q = R.help[x]; console.log(nm(x), q.name, '開', pc(q.on) + '%', '關', pc(q.off) + '%', '差', (q.d >= 0 ? '+' : '') + pc(q.d), '±' + pc(q.e), 'n', q.n, '有幫到的場次', pc(q.used) + '%', '| 只看相關：幫得多的場次', pc(q.hi) + '%', '幫得少', pc(q.lo) + '%'); }
}).catch((e) => { console.error(e); process.exit(1); });
