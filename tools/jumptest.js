// 二段跳的測試：被打飛、拉走、困住、往下打之後，一能動二段跳就一定在，按了一定跳；還不能動的時候先按不會把它用掉
// 用法：node tools/jumptest.js [-v]
const SF = require('./load')(), V = process.argv.includes('-v'), ids = SF.ROSTER.map((r) => r.id), K = (o) => Object.assign({ mx: 0, mz: 0 }, o), GR = 3;
const NAMES = { eaten: '能動了，按跳躍卻沒跳', slow: '能動了，按跳躍卻慢半拍', spent: '還不能動時先按，二段跳就被用掉', again: '先按過，能動之後再按卻沒跳', near: '能動前最後 3 格按，沒跳', none: '往下打自救之後，二段跳不見了', mash: '連按把自救和二段跳一口氣用光' }, bad = {}, count = {};
const tell = (k, t) => { (bad[k] = bad[k] || []).push(t); }, seen = (k) => { count[k] = (count[k] || 0) + 1; };
const mk = (a, off) => {
  const w = new SF.World({ stage: 'meadow', mode: 'duel', seed: 7, items: false, hazards: false, players: [{ id: a, team: 0, human: true }, { id: a === 'flick' ? 'timber' : 'flick', team: 1, human: true }] }); for (let i = 0; i < 200; i++) w.step([]);
  const [f, o] = w.fighters; for (const [q, dx] of [[f, 0], [o, 1.1]]) { w.place(q, 0, 5); q.set('free'); q.inv = 0; q.x = q.px = (off ? 40 : 0) + dx; q.z = q.pz = off ? 0 : 3; q.y = q.py = off ? 8 : 5; q.ground = false; q.gs = null; q.vx = q.vy = q.vz = 0; q.hp = q.hpMax = 9000; }
  f.dir = Math.PI / 2; o.jumps = 0; o.airAtk = o.airSk = 1; return [w, f, o]; // 被打之前：二段跳、空中攻擊、空中技能全都用掉了
};
const HURT = ['hurt', 'launch', 'trap', 'swirl', 'held'];
// 打一次，照 when(現在, 被打中的時間, 能動的時間) 按跳躍；回傳什麼時候能動、什麼時候跳了
function go(hit, off, when) {
  const [w, f, o] = mk(hit.id || 'timber', off); if (hit.mv) { w.start(f, hit.mv); f.dir = Math.PI / 2; } else { f.y = f.py = 30; hit.do(w, o, f); } w.ev.length = 0;
  let h = null, c = null, tr = 0; const J = [], P = []; let hits = 0, was = o.hp;
  for (let i = 0; i < 330; i++) {
    const p = h !== null && when(i, h, c, o); if (p) P.push(i); w.step([K(), K(p ? { jump: 1 } : {})]); if (o.hp < was) { hits++; was = o.hp; o.landLag = c === null ? 12 : o.landLag; }
    for (const e of w.ev) if (e.k === 'djump') J.push({ t: i, tech: e.tech ? 1 : 0 }); w.ev.length = 0; if (o.state === 'trap') tr = 1;
    if (o.state === 'dead' || o.state === 'down' || o.state === 'ledge') return { end: o.state, h, c, J, P, o, tr };
    if (h === null) { if (HURT.includes(o.state)) h = i; } else if (c === null) { if (o.state === 'free') { if (o.ground) return { end: 'ground' }; c = i; } } else if (HURT.includes(o.state)) return { end: 'again' }; else if (o.ground || i > c + 45) return { end: o.ground ? 'land' : 'ok', h, c, J, P, o, tr };
  }
  return { end: h === null ? 'miss' : 'long' };
}
const H = [];
for (const id of ids) for (const mv of Object.keys(SF.fighter(id).m)) if (/^(a[1-5ar]|as|sk|ul|gu)$/.test(mv)) H.push({ n: id + '.' + mv, id, mv });
const hitBy = (h) => (w, o, f) => w.applyHit(o, Object.assign({ dmg: 20, kb: 5, kbg: 2, ang: 30, lvl: 1, el: 'blunt' }, h), { x: o.x - 1, z: o.z }, f, f);
for (const [n, h] of [['light', {}], ['medium', { kb: 9, lvl: 2, ang: 45 }], ['heavy', { kb: 14, lvl: 3, ang: 50 }], ['down', { kb: 9, lvl: 2, ang: -60 }], ['reel', { reel: 1, stun: 30 }], ['pull', { pull: 1, stun: 24 }], ['dizzy', { dizzy: 40 }], ['trap', { trap: 50 }], ['swap', { swap: 1 }]]) H.push({ n, do: hitBy(h) });
let ran = 0;
for (const off of [1, 0]) for (const hit of H) {
  const tag = `${hit.n}${off ? '（場外）' : '（場上）'}`, base = go(hit, off, () => 0); if (base.c === undefined || base.c === null || !/^(ok|land|dead|ledge)$/.test(base.end)) continue; ran++; const c = base.c, h = base.h;
  // 1. 能動之後才按：馬上跳
  for (const d of [1, 4, 9]) { const r = go(hit, off, (i) => i === c + d); if (!r.P || !r.P.length || r.end === 'again') continue; seen('eaten'); const j = r.J.find((q) => q.t >= c + d); if (!j) { if (r.o.state !== 'ledge' && r.end !== 'land') tell('eaten', `${tag} +${d}`); else if (r.J.length === 0 && r.end === 'land' && off === 0 && d < 5) tell('eaten', `${tag} +${d}`); } else if (j.t > c + d + 1) tell('slow', `${tag} +${d} 慢 ${j.t - c - d} 格`); }
  // 2. 還不能動時先按（被困住時連按是掙脫，不算）：不會跳，之後再按還是有
  if (!base.tr) for (let e = h + 1; e < c - GR; e += 2) { const r = go(hit, off, (i) => i === e || i === c + 12); if (!r.P || r.P.length < 2 || r.end === 'again') continue; const tech = r.J.some((q) => q.tech); if (tech) continue; seen('spent'); if (r.J.some((q) => q.t < c + 12)) tell('spent', `${tag} 早 ${c - e} 格`); if (!r.J.some((q) => q.t >= c + 12)) tell('again', `${tag} 早 ${c - e} 格`); }
  for (let k = 0; k < GR; k++) { const r = go(hit, off, (i) => i === c - k); if (base.tr || !r.P || !r.P.length || r.end === 'again') continue; seen('near'); if (!r.J.length) tell('near', `${tag} 早 ${k} 格`); }
}
// 3. 被往下打：自救之後二段跳還在，連按也不會一口氣用光
for (const off of [1, 0]) {
  const hit = { n: 'down', do: hitBy({ kb: 9, lvl: 2, ang: -60 }) }, two = go(hit, off, (i, h) => i === h + 3 || i === h + 40); seen('none'); if (two.J && (two.J.length < 2 || !two.J[0].tech || two.J[1].tech)) tell('none', off ? '場外' : '場上'); if (!two.J) tell('none', '沒測到 ' + two.end);
  const m = go(hit, off, (i, h) => i <= h + 12 && (i - h) % 3 === 0 && i > h); seen('mash'); if (!m.J || m.J.length !== 1) tell('mash', `${off ? '場外' : '場上'} ${m.J ? m.J.length : m.end}`);
}
let n = 0; for (const k in NAMES) { const L = bad[k] || []; n += L.length; console.log(`${L.length ? '✗' : '✓'} ${NAMES[k]}：${L.length} / ${count[k] || (k === 'slow' ? count.eaten : k === 'again' ? count.spent : 0)}${L.length ? '  ' + L.slice(0, V ? 999 : 6).join('、') : ''}`); }
console.log(`${ran} 種打飛的情況，${n ? `有 ${n} 個問題` : '都正常'}`); process.exit(n || ran < 60 ? 1 : 0);
