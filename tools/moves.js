// 把每個角色的招式時間表寫成 JSON，給角色製作工具用：node tools/moves.js > moves.json
const SF = require('./load')(8), o = {};
for (const d of SF.ROSTER) { const m = {}; for (const k in d.m) { const q = d.m[k], v = { dur: q.dur, cancel: q.cancel, hits: (q.hits || []).map((h) => ({ f0: h.f0, f1: h.f1, R: h.R, arc: h.arc, ang: h.ang, lvl: h.lvl, hold: h.hold ? 1 : 0 })), ev: q.ev ? Object.keys(q.ev).map(Number) : [], sw: (q.sw || []).map((s) => ({ f: s.f, a0: s.a0, a1: s.a1, thrust: s.thrust ? 1 : 0 })) }; for (const z of ['pounce', 'root', 'arm', 'hover', 'shield', 'land', 'vel', 'mv', 'tl', 'fin']) if (q[z] !== undefined) v[z] = q[z]; m[k] = v; } o[d.id] = { spd: d.spd, n: d.n, float: d.float ? 1 : 0, m }; }
console.log(JSON.stringify(o));
