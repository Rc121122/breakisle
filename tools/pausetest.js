// 大招暫停測試：六個真人同時或輪流開大招時，每個人被停住多久、全場停住多久
// 用法：node tools/pausetest.js
const SF = require('./load')(), NAME = ['無', '附近', '全場'];
const run = (pause, gap, spread) => {
  const ids = ['cobble', 'flurry', 'skid', 'moonpip', 'hemly', 'rumble'], w = new SF.World({ stage: 'quarry', mode: 'royale', seed: 5, pause, items: false, hazards: false, players: ids.map((id, i) => ({ id, team: i, human: true, name: id })) }), N = 900, stop = ids.map(() => 0), most = ids.map(() => 0), row = ids.map(() => 0); let all = 0, n = 0;
  for (let i = 0; i < 260; i++) w.step([]);
  w.fighters.forEach((f, i) => { const a = i * 1.047; f.x = f.px = Math.sin(a) * spread; f.z = f.pz = Math.cos(a) * spread; f.y = f.py = w.ter.top(f.x, f.z); f.ult = 100; f.inv = 0; });
  for (let t = 0; t < N; t++) {
    const inp = ids.map((_, i) => ({ mx: 0, mz: 0, ult: t >= 20 + i * gap ? 1 : 0 })), fr = w.freeze > 0; for (const f of w.fighters) f.hp = f.hpMax; w.step(inp); for (const e of w.ev) if (e.k === 'super') n++; w.ev.length = 0; if (fr) all++;
    w.fighters.forEach((f, i) => { const s = fr || f.haltT > 0; if (s) { stop[i]++; row[i]++; most[i] = Math.max(most[i], row[i]); } else row[i] = 0; });
  }
  const s = (v) => (v / 60).toFixed(2); console.log(NAME[pause], '全場停', s(all), '秒｜每人停', stop.map(s).join(' '), '｜最長一次', s(Math.max(...most)), '｜開出大招', n);
};
for (const [n, gap, d] of [['六人擠在一起，同時開', 0, 2.5], ['六人擠在一起，每 0.5 秒一個', 30, 2.5], ['六人分散，每 0.5 秒一個', 30, 13]]) { console.log(n); for (const p of [2, 1, 0]) run(p, gap, d); }
