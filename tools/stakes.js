// 搶禮物和暗黑森林的規則檢查：有沒有禮物的傷害、偷襲只算第一下、跑開比較快消失。node tools/stakes.js
const SF = require('./load')(), K = (o) => Object.assign({ mx: 0, mz: 0 }, o); let bad = 0; const ok = (n, c, x) => { if (!c) bad++; console.log(c ? 'ok  ' : 'BAD ', n, x === undefined ? '' : x); };
const make = (mode, stage, id = 'rumble') => { const w = new SF.World({ mode, stage, seed: 5, items: false, hazards: false, players: [{ id, team: 0, human: true }, { id: 'cobble', team: 1, dummy: 1 }, { id: 'cobble', team: 2, dummy: 1 }, { id: 'cobble', team: 3, dummy: 1 }] }); for (let i = 0; i < 130; i++) w.step([K(), K(), K(), K()]); return w; };
const HIT = { dmg: 50, kb: 1, kbg: 0, ang: 10, lvl: 1, el: 'blunt', stun: 10 };
const punch = (w, h) => { const [f, o] = w.fighters; o.hp = o.hpMax; o.set('free'); o.jug = o.jugT = 0; o.inv = 0; w.place(o, f.x + 1.2, f.z); const a = o.hp; w.ev.length = 0; w.applyHit(o, Object.assign({}, HIT, h), f, f, f); const e = w.ev.find((q) => q.k === 'hit'); w.ev.length = 0; return { d: a - o.hp, tag: e && e.tag }; };
{ const w = make('gift', SF.fits('gift')[0].id), f = w.fighters[0], a = punch(w).d; f.giftT = 600; const b = punch(w).d; ok('有禮物是沒禮物的十倍', Math.abs(b / a - SF.GIFT.on[0] / SF.GIFT.off[0]) < 0.35, (b / a).toFixed(2)); f.giftT = 0; ok('禮物用完就變回來', Math.abs(punch(w).d - a) < 1.01); }
for (const s of SF.fits('dark')) {
  const w = make('dark', s.id), f = w.fighters[0], step = (k, n = 1) => { for (let i = 0; i < n; i++) w.step([K(k), K(), K(), K()]); }; f.exposeT = 0; for (const o of w.fighters.slice(1)) w.place(o, f.x + 6, f.z + 4); step({}, 3); ok(s.id + ' 站著沒事就是隱形', f.hidden === 2);
  f.amb = 0; const plain = punch(w).d; f.set('free'); step({}, 20); f.exposeT = 0; step({}, 2); step({ atk: 1 }); step({}, 1); ok('　從隱形出手：偷襲就緒，而且現形', f.amb > 0 && f.exposeT > 60, f.amb);
  const a = punch(w), b = punch(w); ok('　第一下是偷襲', a.tag === 'amb' && a.d > plain * 2.4, `${plain.toFixed(0)} → ${a.d.toFixed(0)}`); ok('　第二下就沒有', b.tag !== 'amb' && b.d <= plain * 1.01, b.d.toFixed(0));
  step({}, 60); f.exposeT = 80; f.amb = 0; f.set('free'); step({ atk: 1 }); step({}, 1); ok('　現形時出手不算偷襲', f.amb === 0);
}
{ const w = make('dark', 'beacon'), f = w.fighters[0]; const t = (run, close) => { for (const [i, o] of w.fighters.slice(1).entries()) w.place(o, close && !i ? f.x + 1.5 : 60, f.z); f.set('free'); f.exposeT = 100; let n = 0; while (f.exposeT > 0 && n++ < 200) { const a = n * 0.09; w.stage.beam && 0; w.step([K(run ? { mx: Math.cos(a), mz: Math.sin(a) } : {}), K(), K(), K()]); if (close) { const o = w.fighters[1]; w.place(o, f.x + 1.5, f.z); } } return n; }; const a = t(0, 0), b = t(1, 0), c = t(1, 1); ok('跑開消失得比較快', b < a * 0.75, `站著 ${a} 格，跑開 ${b} 格`); ok('旁邊有人就沒有比較快', c > a * 0.9, c); }
console.log(bad ? '有 ' + bad + ' 個問題' : '都正常'); process.exit(bad ? 1 : 0);
