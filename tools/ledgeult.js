// 犀霸在邊緣開必殺：兩個人一起摔下去時，誰先出局？目標：對手先 65% 左右，犀霸先 35% 左右
// 用法：node tools/ledgeult.js [每組幾次] [地圖,地圖]    SRC=其他版本的資料夾 可以量舊版
const SF = require((process.env.SRC || __dirname + '/..') + '/tools/load')(), { U } = SF, N = +(process.argv[2] || 6), pick = process.argv[3];
const maps = SF.STAGES.filter((s) => (pick ? pick.split(',').includes(s.id) : 1)), foes = SF.ROSTER.map((r) => r.id).filter((x) => x !== 'rumble'), R = {}, tot = {};
const none = { mx: 0, mz: 0 }; let seed = 1;
for (const st of maps) for (const id of foes) for (let n = 0; n < N; n++) {
  const mode = (st.for || ['duel'])[0] === 'moon' ? 'moon' : 'duel', w = new SF.World({ stage: st.id, mode, seed: ++seed, items: false, hazards: false, players: [{ id: 'rumble', team: 0, human: true }, { id, team: 1, ai: { lv: 2 } }].concat(mode === 'moon' ? [{ id: 'cobble', team: 2, human: true }, { id: 'cobble', team: 3, human: true }] : []) }), r = U.rng(seed * 7), [f, o] = w.fighters; for (let i = 0; i < 200; i++) w.step([]);
  // 找一個邊緣：從隨機的站立點往隨機方向走，直到腳下沒有地
  let E = null; for (let k = 0; k < 400 && !E; k++) { const a = r() * 6.283, sx = SF.M.sin(a), sz = SF.M.cos(a), x0 = (r() - 0.5) * 2 * st.ext, z0 = (r() - 0.5) * 2 * st.ext, y0 = w.ter.top(x0, z0); if (y0 < -3) continue; let ok = 1; for (let d = 0; d < 9; d += 0.25) { const g = w.ter.top(x0 + sx * d, z0 + sz * d); if (g < -20) { let clear = 1; for (let q = 0.3; q < 6; q += 0.4) if (w.ter.top(x0 + sx * (d + q), z0 + sz * (d + q)) > -20) clear = 0; if (clear && d > 3.2) E = { x: x0 + sx * d, z: z0 + sz * d, a, sx, sz }; break; } if (Math.abs(g - y0) > 0.3 || w.ter.blocked(x0, y0 + 0.9, z0, x0 + sx * (d + 0.5), y0 + 0.9, z0 + sz * (d + 0.5))) { ok = 0; break; } } if (!ok) E = null; }
  if (!E) continue; const b = 0.5 + r() * 0.8; for (const q of w.fighters.slice(2)) w.place(q, 0, 0);
  w.place(f, E.x - E.sx * (b + 1.2), E.z - E.sz * (b + 1.2)); w.place(o, E.x - E.sx * b, E.z - E.sz * b); for (const q of [f, o]) { q.set('free'); q.inv = 0; } f.dir = f.pdir = E.a; f.ult = 100; o.ult = 0; SF.attachAI(w); w.ev.length = 0;
  let over = 0, res = '', push = 0.6 + r() * 0.4; const out = { mx: E.sx * push, mz: E.sz * push }; o.set('hurt'); o.stunT = 30;
  for (let i = 0; i < 420 && !res; i++) { w.step([i ? out : { mx: E.sx, mz: E.sz, ult: 1 }, SF.aiInputs(w)[1]]); if (f.grab === o && f.y < -1 && w.ter.ground(f.x, f.z, f.y + 0.5, 0) < -20) over = 1; for (const e of w.ev) if (e.k === 'ko' && !res && (e.v === f || e.v === o)) res = e.v === f ? 'rumble' : 'foe'; w.ev.length = 0; if (over && !res && i > 200 && f.ground && o.ground) res = 'none'; }
  if (over && res !== 'none') { const L = res === 'foe' ? f : o; for (let i = 0; i < 200 && L.active() && !L.ground; i++) { w.step([{ mx: -E.sx, mz: -E.sz, jump: i === 8 ? 1 : 0, skl: i === 20 ? 1 : 0 }, SF.aiInputs(w)[1]]); w.ev.length = 0; } if (L.active()) tot[res] = (tot[res] || 0) + 1; }
  if (!over) { tot.land = (tot.land || 0) + 1; continue; } res = res || 'none'; for (const k of [st.id, id, 'all']) { const q = (R[k] = R[k] || { foe: 0, rumble: 0, none: 0 }); q[res]++; }
}
for (const k in R) { const q = R[k], n = q.foe + q.rumble + q.none; console.log(k.padEnd(10), '一起摔下去', String(n).padStart(4), '次　對手先出局', ((100 * q.foe) / n).toFixed(0).padStart(3) + '%　犀霸先', ((100 * q.rumble) / n).toFixed(0).padStart(3) + '%　都活著', ((100 * q.none) / n).toFixed(0).padStart(3) + '%'); }
console.log('落在場上的', tot.land || 0, '次');
console.log('對手先出局之後犀霸自己爬回來', tot.foe || 0, '次；犀霸先出局之後對手爬回來', tot.rumble || 0, '次');
