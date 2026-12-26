// 地板測試：每張場景、每個出生點，在地板會動、會碎、會收起的各種時刻復活，不能掉進虛空；另外讓電腦對打，抓「明明站在地板上卻穿下去」的情況
// 用法：node tools/floortest.js [場景] [每張場景幾場電腦對戰]
const cp = require('child_process'), only = process.argv[2] && process.argv[2] !== '-' ? process.argv[2] : '', N = +(process.argv[3] || 4), SF = require('./load')(), ids = SF.ROSTER.map((r) => r.id);
if (process.env.PART === undefined && !only) { // 分成四份同時跑
  Promise.all([0, 1, 2, 3].map((i) => new Promise((ok) => cp.execFile('node', [__filename, '-', String(N)], { env: Object.assign({}, process.env, { PART: String(i) }), maxBuffer: 1e8 }, (e, o, r) => ok([o + r, e ? 1 : 0]))))).then((L) => { console.log(L.map((q) => q[0].trim()).filter(Boolean).join('\n')); const bad = L.reduce((a, q) => a + q[1], 0); console.log(bad ? '有問題' : '都正常'); process.exit(bad ? 1 : 0); }); return;
}
const PART = +(process.env.PART || 0), L = (only ? [SF.stage(only)] : SF.STAGES).filter((s, i) => only || i % 4 === PART), modeOf = (s) => (s.for ? s.for[0] : 'ffa'); let bad = 0;
for (const s of L) {
  const M = SF.mode(modeOf(s)), P = (seed) => ({ stage: s.id, mode: /^(royale|duel)$/.test(M.id) ? 'ffa' : M.id, seed, players: ids.slice(0, Math.max(4, M.n)).map((id, i) => ({ id: ids[(i * 3 + seed) % 10], team: M.teams ? i % 2 : i, ai: { lv: 2 } })) }); let tries = 0, fell = 0; const where = {};
  // 1. 復活：其他人站在會動的地板上來回跑，讓地板一直動
  for (let k = 0; k < s.spawns.length; k++) for (let j = 0; j < 8; j++) {
    const w = new SF.World(P(j + 1)); w.rules.tick = () => {}; w.rules.onKO = () => true; const f = w.fighters[0], mv = w.ter.solids.filter((q) => q.walk && /^(pan|piston|raft|draw|lift|mv|spin)/.test(q.tag)), at = 60 + j * 97; const all = s.spawns;
    for (let i = 0; i < at; i++) { w.step([]); w.fighters.forEach((o, n) => { if (n && mv.length && mv[0].tag !== 'spin') { const q = mv[(j % 2 + (((i / 70) | 0) % 3 ? 0 : 1)) % mv.length]; o.x = q.x; o.z = q.z; o.y = q.y1; o.vy = 0; o.ground = true; o.gs = q; o.inv = 9; if (o.state === 'dead') o.set('free'); } }); }
    s.spawns = [all[k]]; const old = w.rules.spawn; w.rules.spawn = null; f.set('dead'); w.respawn(f); s.spawns = all; w.rules.spawn = old; let out = 0;
    for (let i = 0; i < 200 && !out; i++) { w.step([]); w.ev.length = 0; w.fighters.forEach((o, n) => { if (n && mv.length && mv[0].tag !== 'spin') { const q = mv[(j + (((i + at) / 70) | 0)) % mv.length]; if (q.on) { o.x = q.x; o.z = q.z; o.y = q.y1; o.vy = 0; o.ground = true; o.gs = q; } o.hitstop = 0; o.inv = 9; } }); if (f.state === 'dead' || f.y < -3) out = 1; }
    tries++; if (out) { fell++; where[k + 1] = (where[k + 1] || 0) + 1; }
  }
  // 2. 電腦對打：沒被打、沒在跳，卻從地板上穿下去
  let thru = 0, sp = 0, spn = 0; const ex = [];
  for (let g = 0; g < N; g++) {
    const w = new SF.World(P(g + 50)); SF.attachAI(w); const born = w.fighters.map(() => -999), hitT = w.fighters.map(() => -999), prev = w.fighters.map(() => null);
    for (let i = 0; i < 5400 && !w.rules.over; i++) {
      w.step(SF.aiInputs(w)); for (const e of w.ev) { if (e.k === 'respawn') { born[e.f.i] = w.t; spn++; } if (e.k === 'hit') hitT[e.v.i] = w.t; if (e.k === 'ringout' && w.t - born[e.f.i] < 130 && hitT[e.f.i] < born[e.f.i]) sp++; } w.ev.length = 0;
      w.fighters.forEach((f, n) => { const p = prev[n]; if (p && f.active() && p.s.on && p.s.inside(f.x, f.z, -0.35) && f.y < p.s.topAt(f.x, f.z) - 0.55 && !['swirl', 'held', 'throw', 'ledge'].includes(f.state)) { thru++; if (ex.length < 3) ex.push(`${p.s.tag || p.s.surf} t${w.t} ${f.state}`); prev[n] = null; return; } prev[n] = f.active() && f.ground && f.gs && !f.gs.oneWay && f.gs.wall && f.gs.kind !== 'ramp' ? { s: f.gs } : null; });
    }
  }
  const ok = !fell && !thru && !sp; if (!ok) bad++;
  console.log(' ', s.id.padEnd(9), `復活 ${tries} 次，掉落 ${fell}`, Object.keys(where).length ? `（出生點 ${Object.entries(where).map(([a, b]) => a + '×' + b).join(' ')}）` : '', `對戰復活 ${spn} 次，沒人打就掉落 ${sp}，穿過地板 ${thru} ${ex.join('、')}`, ok ? '' : '← 有問題');
}
if (only || process.env.PART === undefined) console.log(bad ? `有 ${bad} 張有問題` : '都正常'); process.exit(bad ? 1 : 0);
