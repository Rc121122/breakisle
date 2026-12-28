// 牆角測試：把人用遊戲裡真正會出現的力道打進每張地圖的每一個牆角與邊縫，不能陷進牆裡、不能穿過地板
// 用法：node tools/cornertest.js [地圖|-] [每個點幾次] [印出幾筆]
// 力道取自真正的對戰紀錄：一般 3，重招 15 到 22，殘血時最大約 30
const cp = require('child_process'), [, , only = '-', N0 = '6', SHOW = '6'] = process.argv, SF = require(process.env.SRC ? process.env.SRC + '/tools/load' : './load')(), U = SF.U, PART = process.env.PART;
if (PART === undefined) { Promise.all([0, 1, 2, 3].map((i) => new Promise((ok) => cp.execFile('node', [__filename, only, N0, SHOW], { env: Object.assign({}, process.env, { PART: String(i) }), maxBuffer: 1e8 }, (e, o, r) => { if (e) console.log(r); ok(JSON.parse(o || '[]')); })))).then((L) => { const R = {}; for (const q of [].concat(...L)) { const t = (R[q.id] = R[q.id] || { pts: 0, n: 0, sunk: 0, lost: 0, ex: [] }); for (const k of ['pts', 'n', 'sunk', 'lost']) t[k] += q[k]; t.ex.push(...q.ex); } let bad = 0; for (const id in R) { const t = R[id]; if (t.sunk + t.lost) bad++; console.log(' ', id.padEnd(9), `牆角 ${t.pts} 個 打進去 ${t.n} 次 陷進牆裡 ${t.sunk} 穿過地板 ${t.lost}`, t.sunk + t.lost ? '← 有問題' : ''); t.ex.slice(0, +SHOW).forEach((x) => console.log('      ' + x)); } console.log(bad ? `有 ${bad} 張有問題` : '都正常'); process.exit(bad ? 1 : 0); }); return; }
const modeOf = (s) => { const m = (s.for && s.for[0]) || 'ffa'; return /royale/.test(m) ? 'ffa' : m; }, HP = 'cobble,flurry,rumble,inkwell'.split(',');
// 一個人的身體中心在某個實心物裡面嗎？（腳比頂面低半公尺以上、頭又比底面高）
// 電車除外：它會先把人撞飛，人停頓的那幾格本來就會重疊
const inSolid = (w, f) => { for (const s of w.ter.solids) if (s.on && s.wall && !s.oneWay && !s.hot && s.tag !== 'tram' && s.inside(f.x, f.z, -0.12) && f.y < s.topAt(f.x, f.z) - 0.5 && f.y + 1.0 > s.y0) return s; return null; };
const out = []; let k = -1;
for (const st of SF.STAGES) {
  if (only !== '-' && !only.split(',').includes(st.id)) continue;
  const M = SF.mode(modeOf(st)), mk = (sd) => new SF.World({ stage: st.id, mode: M.id, seed: sd, items: false, players: Array.from({ length: Math.max(2, M.n) }, (_, i) => ({ id: HP[i % 4], team: M.teams ? i % 2 : i, human: true })) });
  const R = { id: st.id, pts: 0, n: 0, sunk: 0, lost: 0, ex: [] }; let w = mk(1); const T = w.ter, P = [], seen = new Set(), E = Math.max(st.ext || 16, (st.nav || [0, 0])[0] + 2, (st.nav || [0, 0])[1] + 2);
  // 牆角：站得住、身邊 1.1 公尺內同時碰到兩個以上比腳高的實心物，或一面牆加上一條地板接縫
  for (let x = -E; x <= E; x += 0.35) for (let z = -E; z <= E; z += 0.35) for (const y0 of [6, 1.4, -0.4]) {
    const y = T.ground(x, z, y0, 0, 0), g = T.gs; if (y < -5 || !g || g.hot || !g.wall) continue; let n = 0, seam = 0, in1 = 0; for (const s of T.solids) { if (!s.on || !s.wall || s.oneWay || s === g) continue; const o = { d: 0, nx: 0, nz: 0 }; s.sdf(x, z, o); if (o.d < 0.1 && s.topAt(x, z) > y + 0.5 && s.y0 < y + 1) in1 = 1; if (o.d < 0.9 && s.y0 < y + 1) { if (s.topAt(x, z) > y + 0.5) n++; else if (Math.abs(s.topAt(x, z) - y) < 0.5) seam++; } } if (in1 || n + (seam ? 1 : 0) < 2 || !n) continue;
    const key = Math.round(x / 0.8) + ',' + Math.round(z / 0.8) + ',' + Math.round(y * 2); if (seen.has(key)) continue; seen.add(key); P.push([x, y, z]);
  }
  P.forEach((p, i) => {
    if (i % 4 !== +PART) return; R.pts++;
    for (let j = 0; j < +N0; j++) {
      if (++k % 40 === 0) w = mk(k + 7); const f = w.fighters[0], a = w.fighters[1], r = U.rng(i * 131 + j * 7 + 3), an = r() * 6.283, d = 0.6 + r() * 2.2, y = p[1], x = p[0] + Math.cos(an) * d, z = p[2] + Math.sin(an) * d, gy = w.ter.ground(x, z, y + 1.2, 0, 0); w.rules.tick = () => {}; w.rules.onKO = () => true; w.rules.drop = null; w.rules.over = false; w.freeze = 0;
      for (const o of w.fighters) { if (o === f || o === a) continue; o.set('out'); } if (gy < y - 1.6 || w.ter.solidAt(x, gy + 0.9, z, 0.5)) continue;
      f.clear(); a.clear(); for (const o of [f, a]) { o.hp = o.hpMax; o.inv = 0; o.hitstop = 0; o.set('free'); } w.warp(a, x + (x - p[0]) * 0.4, gy, z + (z - p[2]) * 0.4, 1); w.warp(f, x, gy + (j % 3 ? r() * 2 : 0), z, 1); f.hp = f.hpMax * (0.12 + r() * 0.6); a.inv = 999;
      const m = [[3, 30, 11], [3, 8, 15], [3, -62, 12], [3, 12, 21], [2, 20, 8], [3, 24, 26]][j % 6], o1 = (r() - 0.5) * (j % 4 > 1 ? 3 : 0), dx = p[0] + Math.sin(an) * o1 - x, dz = p[2] - Math.cos(an) * o1 - z, l = Math.hypot(dx, dz) || 1; if (j % 2) { f.vx = dx / l * 0.1; f.vz = dz / l * 0.1; }
      w.applyHit(f, { dmg: 30, kb: m[2], kbg: 7, ang: m[1], lvl: m[0], el: 'blunt' }, { x: x - dx / l, z: z - dz / l, y: f.y }, null, null); R.n++; let s = 0, was = null, log = [], done = 0;
      for (let t = 0; t < 110 && !done; t++) {
        const hit = t % 9 === 4 && t < 60; if (hit && f.active()) w.applyHit(f, { dmg: 10, kb: 7 + (t % 3) * 2, kbg: 3, ang: 24, lvl: 2, el: 'blunt' }, { x: f.x - dx / l, z: f.z - dz / l, y: f.y }, null, null);
        const oy = f.y, ox = f.x, oz = f.z, ov = [f.vx, f.vz]; w.step([]); w.ev.length = 0; if (f.state === 'dead') break; const q = inSolid(w, f); log.push(`t${t} ${f.state} (${f.x.toFixed(2)}, ${f.y.toFixed(2)}, ${f.z.toFixed(2)})`); if (log.length > 5) log.shift();
        for (const g of w.ter.solids) if (g.on && g.walk && g.wall && !g.oneWay && g.inside(f.x, f.z, -0.1) && g.inside(ox, oz, -0.1) && oy >= g.topAt(ox, oz) - 0.45 && f.y < g.topAt(f.x, f.z) - 0.5 && !done) { R.lost++; done = 1; R.ex.push(`穿過地板 ${g.tag || g.look || g.surf}（頂面 ${g.topAt(f.x, f.z).toFixed(2)}） 牆角 (${p.map((v) => v.toFixed(1))}) ` + log.join(' ')); }
        if (q && !done) { if (++s >= 4) { R.sunk++; done = 1; R.ex.push(`陷進 ${q.look || q.tag || q.surf}（${q.kind} 中心 ${q.x.toFixed(1)}, ${q.z.toFixed(1)}，頂面 ${q.topAt(f.x, f.z).toFixed(2)}） 牆角 (${p.map((v) => v.toFixed(1))}) ` + log.join(' ')); } } else s = 0;
      }
    }
  });
  // 二、貼著牆、擦著斜坡側面飛過去：從每個實心物旁邊的空中往任意方向打飛（專案主人遇到的就是這一種）
  { const B = T.solids.filter((s) => s.wall && !s.oneWay && !/tram/.test(s.tag)), nB = Math.max(600, B.length * 5 * +N0); w = mk(3);
    for (let i = +PART; i < nB; i += 4) {
      if (i % 200 < 4) w = mk(i + 3); w.rules.tick = () => {}; w.rules.onKO = () => true; w.rules.drop = null; const f = w.fighters[0], r = U.rng(i + 1), L = w.ter.solids, s = L[L.length - 1 - (i >> 2) % Math.min(L.length, B.length)], hw = s.kind === 'box' || s.kind === 'ramp' ? Math.max(s.hw, s.hd) : s.r; for (const o of w.fighters) if (o !== f) o.set('out');
      if (!s.on || s.x < -50) continue; const x = s.x + (r() - 0.5) * 2 * (hw + 1.4), z = s.z + (r() - 0.5) * 2 * (hw + 1.4), g = w.ter.ground(x, z, r() < 0.5 ? 6 : s.y0 + 0.9, 0, 0); if (g < -5) continue; const y = g + r() * 1.3; if (w.ter.solidAt(x, y + 0.5, z, 0.45)) continue;
      f.clear(); f.hp = f.hpMax; f.hitstop = 0; f.x = f.px = x; f.y = f.py = y; f.z = f.pz = z; f.set('launch'); f.big = f.prot = 1; f.stunT = 90; f.airStun = 60; f.ground = false; f.gs = null; const an = r() * 6.283, v = 0.12 + r() * 0.36; f.vx = Math.cos(an) * v; f.vz = Math.sin(an) * v; f.vy = r() * 0.25 - 0.05; R.n++; let c = 0; const log = [];
      for (let t = 0; t < 90; t++) { w.step([]); w.ev.length = 0; if (f.state === 'dead') break; log.push(`(${f.x.toFixed(2)}, ${f.y.toFixed(2)}, ${f.z.toFixed(2)})`); if (log.length > 7) log.shift(); const q = f.state === 'climb' || f.state === 'ledge' ? null : inSolid(w, f); if (q && ++c === 3) { const y0 = f.y; let t2 = 0; while (t2++ < 80 && f.state !== 'dead' && f.y > -4) { w.step([]); w.ev.length = 0; } const lost = f.state === 'dead' || f.y <= -4; R[lost ? 'lost' : 'sunk']++; R.ex[lost ? 'unshift' : 'push'](`${lost ? '擠進牆裡後掉進虛空' : '擠進'} ${q.look || q.tag || q.surf}（${q.kind} 中心 ${q.x.toFixed(1)}, ${q.z.toFixed(1)}） 旁邊是 ${s.kind} (${s.x.toFixed(1)}, ${s.z.toFixed(1)}) 高度 ${y0.toFixed(1)}：` + log.join(' ')); break; } if (!q) c = 0; }
    } }
  out.push(R);
}
process.stdout.write(JSON.stringify(out));
