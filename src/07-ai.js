// 電腦對手：網格尋路 + 反應延遲 + 各角色的出招習慣。不讀玩家按鍵，只看畫面上看得到的事
(function () {
  const { U } = SF;
  // 尋路範圍跟著場景大小走：小場景 ±18 x ±14，大場景在 nav 裡寫自己的範圍
  let X0 = -18, Z0 = -14, NX = 37, NZ = 29; const MAXN = 57 * 47, VOID = -50, BLOCK = -60;
  const idx = (x, z) => (z - Z0) * NX + (x - X0);
  // 全場共用的高度網格，每 20 步更新
  function grid(w) {
    const [ax, az] = w.stage.nav || [18, 14]; X0 = -ax; Z0 = -az; NX = ax * 2 + 1; NZ = az * 2 + 1; const n = w.nav || (w.nav = { t: -99, h: new Float32Array(NX * NZ), c: new Uint8Array(NX * NZ) });
    if (w.t - n.t < 20) return n; n.t = w.t; const ore = w.rules.ores && w.props.filter((p) => p.kind === 'ore'); const ter = w.ter, bl = ter.solids.filter((s) => s.on && s.wall && !s.oneWay && !(s.hp > 0) && !s.walk), soft = ter.solids.filter((s) => s.on && s.hp > 0 && s.wall && !s.oneWay), hot = ter.solids.filter((s) => s.hot), env = w.dangers.filter((d) => !d.owner && !d.lane);
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
      const x = i + X0, z = j + Z0; let v = ter.ground(x, z, 6, -0.15, 0);
      if (v < -20) v = VOID; else if (ter.gs.hot) v = BLOCK;
      for (const s of bl) if (s.inside(x, z, 0.45)) { v = BLOCK; break; }
      if (v > BLOCK) for (const s of hot) if (s.inside(x, z, 0.3) && ter.ground(x, z, 6, 0, 0) < -0.3) v = BLOCK;
      // 打得破的東西擋得住，但值得繞路就繞、繞不過就打破它
      let c = 0; if (v > BLOCK) for (const s of soft) if (s.inside(x, z, 0.45)) { c = 9; v = ter.ground(x, z, s.y0 + 0.2, -0.15, 0); if (v < -20) v = BLOCK; break; }
      if (v > BLOCK && !c) for (const d of env) if (U.hyp(x - d.x, z - d.z) < d.r + 0.4) { c = 14; break; } // 快要收起來的地板：能繞就繞
      if (ore && !c && v > VOID) for (const p of ore) if (U.hyp(x - p.x, z - p.z) < p.r + 0.6) { c = 6; break; }
      n.h[idx(x, z)] = v; n.c[idx(x, z)] = c;
    }
    return n;
  }
  const open = new Int32Array(MAXN), gs = new Float32Array(MAXN), fr = new Int32Array(MAXN), stamp = new Int32Array(MAXN); let st = 0;
  function path(w, sx, sz, tx, tz) {
    const nv = grid(w), h = nv.h, xc = nv.c, cl = (v, a, n) => U.clamp(Math.round(v) - a, 0, n - 1), s0 = cl(sz, Z0, NZ) * NX + cl(sx, X0, NX); let s = s0, t = cl(tz, Z0, NZ) * NX + cl(tx, X0, NX);
    if (h[t] <= VOID) { let b = -1, bd = 1e9; const ti = t % NX, tj = (t / NX) | 0; for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { const a = ti + i, c = tj + j; if (a < 0 || c < 0 || a >= NX || c >= NZ) continue; const q = c * NX + a; if (h[q] > VOID && i * i + j * j < bd) { bd = i * i + j * j; b = q; } } if (b < 0) return null; t = b; }
    // 人站在格子邊邊時，腳下那一格可能算成牆或洞：改從旁邊最近能站的格子出發
    if (h[s] <= VOID) { let bd = 9; const si = s0 % NX, sj = (s0 / NX) | 0; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const a = si + i, c = sj + j; if (a < 0 || c < 0 || a >= NX || c >= NZ || h[c * NX + a] <= VOID) continue; const D = U.hyp(a + X0 - sx, c + Z0 - sz); if (D < bd) { bd = D; s = c * NX + a; } } }
    if (s === t) return []; st++; let n = 0; const tx_ = t % NX, tz_ = (t / NX) | 0, H = (q) => U.hyp((q % NX) - tx_, ((q / NX) | 0) - tz_);
    open[n++] = s; gs[s] = 0; fr[s] = -1; stamp[s] = st; const closed = path.c || (path.c = new Int32Array(MAXN)); let guard = 0, nb = s, nd = H(s) - 0.5;
    const near = (p) => { if (h[p] > VOID) return p; for (const o of [1, -1, NX, -NX, NX + 1, NX - 1, -NX + 1, -NX - 1]) if (h[p + o] > VOID) return p + o; return p; };
    // 要用跳的缺口：場景裡寫好的兩端，兩個方向都能走
    const lk = w.stage.links && (w.stage.lk || (w.stage.lk = w.stage.links.reduce((L, [a, b, c, d]) => { const p = near(cl(b, Z0, NZ) * NX + cl(a, X0, NX)), q = near(cl(d, Z0, NZ) * NX + cl(c, X0, NX)), D = U.hyp(a - c, b - d) + 1.5; return L.concat([[p, q, D], [q, p, D]]); }, [])));
    while (n && guard++ < NX * NZ) {
      let bi = 0, bv = 1e9; for (let i = 0; i < n; i++) { const v = gs[open[i]] + H(open[i]); if (v < bv) { bv = v; bi = i; } }
      const q = open[bi]; open[bi] = open[--n]; if (q === t) break; closed[q] = st; { const v = H(q); if (v < nd) { nd = v; nb = q; } } const qx = q % NX, qz = (q / NX) | 0, hq = h[q] > VOID ? h[q] : 0;
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
        if (!i && !j) continue; const a = qx + i, c = qz + j; if (a < 0 || c < 0 || a >= NX || c >= NZ) continue; const p = c * NX + a; if (closed[p] === st || h[p] <= VOID) continue;
        if (i && j && (h[qz * NX + a] <= VOID || h[c * NX + qx] <= VOID)) continue;
        const dh = h[p] - hq; if (dh > 3.1) continue; const g = gs[q] + (i && j ? 1.41 : 1) + (dh > 1.7 ? 5 : dh > 0.45 ? 2.2 : 0) + xc[p];
        if (stamp[p] !== st || g < gs[p]) { if (stamp[p] !== st) { open[n++] = p; stamp[p] = st; } gs[p] = g; fr[p] = q; }
      }
      if (lk) for (const [a, c, d] of lk) if (a === q && closed[c] !== st && h[c] > VOID) { const g = gs[q] + d; if (stamp[c] !== st || g < gs[c]) { if (stamp[c] !== st) { open[n++] = c; stamp[c] = st; } gs[c] = g; fr[c] = q; } }
    }
    const part = stamp[t] !== st; if (part) t = nb; const out = []; out.part = part; for (let q = t; q !== s && q >= 0; q = fr[q]) { const b = fr[q]; out.push([(q % NX) + X0, ((q / NX) | 0) + Z0, h[q], b >= 0 && Math.abs((q % NX) - (b % NX)) + Math.abs(((q / NX) | 0) - ((b / NX) | 0)) > 2 ? 1 : 0]); } out.reverse(); return out;
  }
  // 直線能不能走
  function straight(w, f, tx, tz) {
    const nv = grid(w), h = nv.h, dx = tx - f.x, dz = tz - f.z, d = U.hyp(dx, dz), n = Math.ceil(d / 0.6); let y = f.y;
    for (let i = 1; i <= n; i++) { const x = f.x + (dx * i) / n, z = f.z + (dz * i) / n, a = Math.round(x) - X0, b = Math.round(z) - Z0; if (a < 0 || b < 0 || a >= NX || b >= NZ) return false; const v = h[b * NX + a]; if (v <= VOID || nv.c[b * NX + a]) return false; if (v - y > 0.5) return false; y = v; }
    return true;
  }
  const LV = [
    { think: 26, react: 24, dodge: 0.05, chain: 0.6, skill: 0.25, gu: 0.25, idle: 0.42, item: 0.5, aim: 0.5 },
    { think: 14, react: 14, dodge: 0.22, chain: 0.88, skill: 0.6, gu: 0.6, idle: 0.14, item: 0.85, aim: 0.85 },
    { think: 7, react: 8, dodge: 0.48, chain: 0.98, skill: 0.92, gu: 0.85, idle: 0.02, item: 1, aim: 1 },
  ];
  // 什麼時候放技能：d 距離、t 對手、f 自己、foes 看得到的敵人、w 世界
  const crowd = (f, L, r) => L.filter((o) => U.hyp(o.x - f.x, o.z - f.z) < r).length, hurtPal = (w, f, r) => w.fighters.some((o) => o.team === f.team && o.active() && o.hp < o.hpMax * 0.8 && U.hyp(o.x - f.x, o.z - f.z) < r);
  const SK = {
    cobble: (d, t, f, L, w) => (d < 2.8 && t.move && !t.move.fin) || w.projs.some((p) => p.owner.team !== f.team && U.hyp(p.x - f.x, p.z - f.z) < 4.5),
    flurry: (d, t) => d < 4.2 && d > 1.2,
    dewcap: (d, t, f, L, w) => (hurtPal(w, f, 3.4) && d < 7) || d < 2.6,
    flick: (d) => d < 4.8,
    inkwell: (d) => d > 3 && d < 9,
    timber: (d, t, f, L, w, ai) => { if (d > 2.2 && d < 6 && f.hp < f.hpMax * 0.5) { ai.lift = 0; return true; } if (d < 1.9) { ai.lift = w.rng() < 0.45 ? 1 : 0; return true; } return false; },
    skid: (d, t, f, L, w) => SF.bombs(w, f).length < f.def.bombs && (d < 3 || (d < 6 && w.rng() < 0.3)),
    moonpip: (d) => d > 1.5 && d < 7,
    hemly: (d) => d < 5.5,
    rumble: (d, t) => d < 3 || (d < 5 && t.def.gun),
  };
  const UL = { cobble: (d, t, f, L) => d < 3, flurry: (d) => d < 5, dewcap: (d, t, f, L, w) => (f.hp < f.hpMax * 0.62 && d < 5) || f.hp < f.hpMax * 0.4 || w.fighters.some((o) => o.team === f.team && o.active() && o.hp < o.hpMax * 0.35 && U.hyp(o.x - f.x, o.z - f.z) < 5), flick: (d) => d < 6.5, inkwell: (d) => d < 5.5, timber: (d) => d < 3.6, skid: (d) => d > 2 && d < 11, moonpip: (d) => d < 6.5, hemly: (d, t, f, L) => crowd(f, L, 7.6) >= Math.min(2, L.length) && d < 6.5, rumble: (d) => d < 2.8 };
  class AI {
    constructor(w, f, lv) { this.w = w; this.f = f; this.p = LV[lv === undefined ? 1 : lv]; this.next = 0; this.mx = this.mz = 0; this.press = {}; this.path = null; this.pt = 0; this.tg = null; this.seenMv = null; this.lastS = ''; this.str = 1; this.wait = 0; this.stuck = 0; this.goal = null; this.sd = 1; this.sdT = -99; this.strT = 0; this.rollT = 0; this.rv = 0; this.still = 0; this.ldx = this.ldz = 0; this.zoneB = true; this.zin = 0; this.eng = 0; this.back = 0; this.bkT = 0; this.gap = 0; this.edge = 0; this.held = 0; this.pin = 0; this.ex = 0; this.fade = this.shy = false; }
    out(mx, mz, b) { const o = { mx: mx || 0, mz: mz || 0, jumpH: this.hold > 0 }; if (this.hold > 0) this.hold--; Object.assign(o, b); return o; }
    think() { return this.calm(this.plan()); }
    // 這個危險區要不要理會。隨機的部分每半秒才換一次主意，不然會一步進一步退
    heed(d) {
      const { f, p, w } = this; if ((d.owner && d.owner.team === f.team) || d.t > 70 - p.react) return false;
      const k = ((w.t / 45) | 0) * 7 + f.i * 3 + Math.round(d.x + d.z); return !(d.soft && k % 2 === 0) && !(p.react > 20 && k % 4 === 1);
    }
    // 最後一關：不走進旁邊的危險區，站在外面等它過去；短時間內一直改變方向就先站定
    calm(o) {
      const { w, f } = this; if (this.still > 0) this.still--; if (this.rv > 0) this.rv -= 0.02;
      if (f.state !== 'free' || !f.ground || f.blindT > 0 || o.atk || o.skl || o.ult || o.dash || o.jump || o.item) return o;
      let k = U.hyp(o.mx, o.mz); if (k < 0.2) return o;
      for (const d of w.dangers) {
        if (d.lane ? Math.abs(f.z - d.z) > d.r + 1.4 : U.hyp(f.x - d.x, f.z - d.z) > d.r + 1.4) continue; if (!this.heed(d)) continue;
        if (d.lane) { const z = f.z - d.z; if (Math.abs(z) > d.r + 0.4 && z * o.mz < 0 && !(Math.abs(f.x - d.x) > 9 && w.st.tram && w.st.tram.on)) o.mz = 0; continue; }
        const x = f.x - d.x, z = f.z - d.z, D = U.hyp(x, z) || 1, v = (o.mx * x + o.mz * z) / D; if (D > d.r + 0.4 && v < 0) { o.mx -= (v * x) / D; o.mz -= (v * z) / D; }
      }
      const q = U.hyp(o.mx, o.mz); if (q < 0.3 * k) { o.mx = o.mz = 0; return o; }
      if (o.mx * this.ldx + o.mz * this.ldz < -0.2 * q) { this.rv += 1; if (this.rv > 3) { this.rv = 0; this.still = 26 + (f.i % 4) * 5; } }
      this.ldx = o.mx / q; this.ldz = o.mz / q; if (this.still > 0) o.mx = o.mz = 0; return o;
    }
    plan() {
      const { w, f, p } = this, r = w.rng, b = {};
      if (!f.active() || f.dummy) return this.out();
      if (this.delay) { if (--this.delay.t <= 0) { Object.assign(b, this.delay.b); if (this.delay.m) { this.mx = this.delay.m[0]; this.mz = this.delay.m[1]; } this.delay = null; return this.out(this.mx, this.mz, b); } }
      const S = f.state, fresh = S !== this.lastS; this.lastS = S;
      if (f.blindT > 0) { if (w.t % 40 === 0) { this.mx = r() * 2 - 1; this.mz = r() * 2 - 1; } if (S === 'free' && f.ground) { if (r() < 0.05) b.atk = 1; const q = this.safe(this.mx, this.mz); return this.out(q[0] * 0.6, q[1] * 0.6, b); } } // 被閃到就看不見
      if (S === 'ledge') { if (f.sf > 12 + p.react) { const n = w.nearestFoe(f, 3); if (n && r() < p.gu) b.atk = 1; else b.jump = 1; } return this.out(0, 0, b); }
      if (S === 'trap') { if (w.t % (p.react > 20 ? 9 : 6) === 0) b.atk = 1; return this.out(0, 0, b); }
      if (S === 'launch' || S === 'hurt') {
        const below = w.ter.ground(f.x, f.z, f.y + 1, 0) > -20;
        if (fresh) this.tech = r(); if (S === 'launch' && f.spk && f.sf >= p.react * 0.8 && this.tech < (below ? p.dodge : 0.55 + p.gu * 0.5)) b.jump = 1; // 被往下打：反應過來就按跳躍
        const g = below ? null : w.nearestGround(f.x, f.z, f.y, 14); if (f.gv && !f.gv.y) return this.out(-f.gv.x, -f.gv.z, b); return g ? this.out(...this.to(g.x, g.z), b) : this.out(0, 0, b);
      }
      if (S === 'down') { // 躺著等：有人靠近就起身反擊，沒人就起來
        if (fresh) this.gu = r() < p.gu; const n = w.nearestFoe(f, 6), D = n ? U.hyp(n.x - f.x, n.z - f.z) : 99, R = f.def.m.gu.hits[0].R;
        if (f.sf < 14 + p.react * 0.5) return this.out();
        if (fresh) this.rl = r() < 0.65; if (this.gu && D < R - 0.1 && (!n.isInv() || n.state === 'down') && r() < (n.state === 'down' ? 0.5 : 0.3)) b.atk = 1; /* 對方也躺著：先站起來的贏 */
        else if (f.sf > (this.gu && D < 5 ? 60 : 24) + p.react || D > 5.5) { // 有人在旁邊就往旁邊或後面滾開，沒人就直接站起
          if (this.rl && n && D < 5) { const m = this.to(n.x, n.z), s = this.str, q = this.safe(-m[0] * 0.7 - m[1] * s * 0.7, -m[1] * 0.7 + m[0] * s * 0.7); if (U.hyp(q[0], q[1]) > 0.5) return this.out(q[0], q[1], b); } b.jump = 1;
        }
        return this.out(0, 0, b);
      }
      if (S === 'held' || S === 'swirl' || S === 'getup' || S === 'roll' || S === 'climb' || S === 'spawn') return this.out();
      if (f.gv && !f.gv.y && !(w.ter.ground(f.x + f.gv.x * 3, f.z + f.gv.z * 3, f.y + 0.5, 0) > -20)) return this.out(-f.gv.x, -f.gv.z, b);
      if (f.zip && f.zip.ride) return this.out();
      const below = w.ter.ground(f.x, f.z, f.y + 0.5, 0) > -20;
      // 正在跳過缺口：對準落點，高度或距離不夠就再跳一次
      if (this.hop) { const q = this.hop, D = U.hyp(q[0] - f.x, q[1] - f.z); if (w.t > this.hopT || (f.ground && (D < 1.4 || w.t > this.hopT - 60)) || S !== 'free') this.hop = null; else if (!f.ground) { if (f.jumps > 0 && f.vy < 0.02 && (f.y < q[2] + 0.5 || D > 3) && D > 1) b.jump = 1; this.hold = 2; const m = D < 0.4 ? [0, 0] : this.to(q[0], q[1]); return this.out(m[0], m[1], b); } }
      // 回場
      if (!f.ground && !below && f.padT <= 0 && S !== 'throw') {
        const g = w.nearestGround(f.x, f.z, f.y, 15); if (g) {
          const m = this.to(g.x, g.z);
          if (f.vy < -0.02 && f.y < g.y + 0.6 && S !== 'move') {
            const d = U.hyp(g.x - f.x, g.z - f.z);
            if (f.jumps > 0) b.jump = 1; else if (!f.airSk && f.cdS <= 0 && (d < 9 || f.y < g.y - 1)) b.skl = 1;
          }
          this.path = null; return this.out(m[0], m[1], b);
        }
      }
      // 危險區
      for (const d of w.dangers) {
        if (!this.heed(d)) continue;
        const dx = f.x - d.x, dz = f.z - d.z, D = d.lane ? Math.abs(dz) : U.hyp(dx, dz); if (D > d.r + 0.6 || (d.lane && Math.abs(dx) > 9 && w.st.tram && w.st.tram.on)) continue;
        const m = d.lane ? [0, dz >= 0 ? 1 : -1] : D < 0.1 ? [1, 0] : [dx / D, dz / D]; this.pin = U.hyp(f.vx, f.vz) < 0.012 ? this.pin + 1 : Math.max(0, this.pin - 0.2); if (this.pin > 8 && D > d.r) return this.out(0, 0, b); if (this.pin > 8) { const c = m[0]; m[0] = m[1] * this.sd + c * 0.2; m[1] = -c * this.sd + m[1] * 0.2; if (this.pin > 30) { this.pin = 9; this.sd *= -1; } } /* 背後是牆就沿著牆閃 */ const s = this.safe(m[0], m[1]);
        if (d.t < 9 && D < d.r && f.dashes > 0 && f.ground && r() < p.dodge * 0.5 && S === 'free') b.dash = 1; return this.out(s[0], s[1], b);
      }
      const foes = w.foes(f).filter((o) => w.seen(f, o));
      if (w.t >= this.next || !this.tg || !this.tg.active()) {
        this.next = w.t + p.think + r.int(p.think); let bs = 1e9; this.tg = null;
        for (const o of foes) { let s = U.hyp(o.x - f.x, o.z - f.z) + (o.hp / o.hpMax) * 3 + (o === this.old ? -2 : 0) + (o.isInv() ? 4 : 0); for (const q of w.fighters) if (q !== f && q.team !== o.team && q.brain && q.brain.tg === o) s += 2.4; if (s < bs) { bs = s; this.tg = o; } }
        this.old = this.tg; this.wait = r() < p.idle ? 10 + r.int(24) : 0; this.useS = r() < p.skill;
        // 繞圈的方向、要不要撿道具、要不要顧星核圈，都要維持一陣子
        if (w.t >= this.strT) { this.str = r() < 0.5 ? 1 : -1; this.strT = w.t + 40 + r.int(50); } if (w.t >= this.rollT) { this.goItem = r() < p.item; this.zoneB = r() < 0.7; this.rollT = w.t + 150 + r.int(150); }
      }
      const t = this.tg, d = t ? U.hyp(t.x - f.x, t.z - f.z) : 99, dy = t ? t.y - f.y : 0;
      // 看到對手起手才閃
      if (S === 'free' || S === 'move') for (const o of foes) {
        const m = o.move; if (!m || (p.react < 10 && !m.hits.length && o.mv !== 'ul' && o.mv !== 'sk')) continue; const key = o.i + ':' + (w.t - o.mf); if (this.seenMv === key) continue; const D = U.hyp(o.x - f.x, o.z - f.z);
        if (D > (o.mv === 'ul' ? 7 : o.mv === 'sk' ? 5.5 : 3) || Math.abs(U.wrap(SF.M.atan2(f.x - o.x, f.z - o.z) - o.dir)) > 0.9) continue; this.seenMv = key;
        const busy = S === 'move' && f.mf < f.mvd.cancel; if (busy || !f.ground) continue; const hf = (m.hits[0] ? m.hits[0].f0 : 12) - o.mf; if (r() < p.dodge && f.dashes > 0) { const a = o.dir + (r() < 0.5 ? 1.5 : -1.5), s = this.safe(SF.M.sin(a), SF.M.cos(a)); this.delay = { t: Math.max(1, Math.max(p.react - 4 - r.int(4), hf - 5 + r.int(4))), b: { dash: 1 }, m: s }; }
      }
      for (const q of w.projs) if (q.owner && q.owner.team !== f.team && q.hit && f.ground && !this.delay && q.sp > 6 && f.dashes > 0) { const dx = f.x - q.x, dz = f.z - q.z, D = U.hyp(dx, dz); if (D < 4 && D > 1.4 && dx * q.dirx + dz * q.dirz > D * 0.93 && this.seenP !== q.id) { this.seenP = q.id; if (r() < p.dodge * 0.8) { const s = this.safe(q.dirz * this.str, -q.dirx * this.str); this.delay = { t: 2, b: { dash: 1 }, m: s }; } } }
      // 身上黏著炸彈就想辦法閃掉
      if (S === 'free' && f.ground && f.dashes > 0 && w.t % 10 === f.i && w.props.some((q) => q.kind === 'sbomb' && q.to === f) && r() < p.dodge * 0.9) { const s = this.safe(this.str * 0.7, 0.7); b.dash = 1; return this.out(s[0], s[1], b); }
      // 企隊長：有人在炸彈旁邊就引爆。放滿了直接按，沒放滿就跳起來按
      if (f.def.bombs && (S === 'free' || S === 'move') && !(f.peace > 0)) {
        const B = SF.bombs(w, f), n = B.length ? foes.filter((o) => !o.isInv() && B.some((q) => U.hyp(q.x - o.x, q.z - o.z) < 2.1 && Math.abs(q.y - o.y) < 2)).length : 0;
        if (this.bm && (f.ground ? w.t > this.bm + 12 : true)) { if (!f.ground && B.length) { b.skl = 1; this.bm = 0; return this.out(0, 0, b); } if (f.ground) this.bm = 0; }
        if (n && S === 'free' && f.ground && !this.bm && r() < (B.length > 1 || n > 1 ? 0.05 : 0.009) * (0.4 + p.aim)) { if (B.length >= f.def.bombs) { if (f.cdS <= 0) { b.skl = 1; return this.out(0, 0, b); } } else { b.jump = 1; this.bm = w.t; return this.out(0, 0, b); } }
      }
      if (S === 'move') {
        if (f.mvHit && f.mf >= f.mvd.cancel - 3 && r() < p.chain) { b.atk = 1; }
        else if (!f.mvHit && f.mf >= f.mvd.cancel - 2 && d < f.def.range + 0.6 && r() < p.chain * 0.7) b.atk = 1;
        if (f.mvd.jc && f.mvHit && f.mf > f.mvHit + 4 && r() < p.chain * 0.8) { b.jump = 1; this.chase = 1; }
        if (f.mv === 'as' && f.mvd.glide) { const g = w.nearestGround(f.x, f.z, f.y, 14); if (!below && g) return this.out(...this.to(g.x, g.z), b); }
        if (f.mv === 'ul' && f.def.id === 'timber' && t) { const k = d > 3.2 ? 1 : d < 2 ? -1 : 0, m = this.to(t.x, t.z); return this.out(m[0] * k, m[1] * k, b); }
        const m = t ? this.to(t.x, t.z) : [0, 0]; return this.out(m[0], m[1], b);
      }
      if (S !== 'free') return this.out(this.mx, this.mz, b);
      if (this.chase && !f.ground) { if (t && (t.state === 'launch' || t.state === 'hurt') && d < 2.2) { if (f.vy < 0.1 || t.y < f.y + 1.2) { b.atk = 1; this.chase = 0; } } const m = t ? this.to(t.x, t.z) : [0, 0]; if (f.sf > 40) this.chase = 0; return this.out(m[0], m[1], b); } else this.chase = 0;
      // 道具
      if (f.carry && w.t % 20 === f.i) { const R = w.rules, b0 = R.bases[f.team], pal = w.fighters.find((o) => o !== f && o.team === f.team && o.active() && U.hyp(o.x - f.x, o.z - f.z) < 9 && U.hyp(o.x - b0.x, o.z - b0.z) < U.hyp(f.x - b0.x, f.z - b0.z) - 2.5); if (pal && (d < 3.5 || r() < 0.25)) { b.item = 1; return this.out(...this.to(pal.x, pal.z), b); } }
      if (f.item && !f.carry && f.ground && r() < 0.09 * (0.4 + p.item)) {
        const id = f.item.id, hp = f.hp / f.hpMax;
        const go = { tuna: d < 2.3 && Math.abs(dy) < 1, popcorn: d > 2.5 && d < 8.5, pearl: d > 1.5 && d < 9, soda: d > 3 || r() < 0.2, charm: d > 2.5, bento: hp < 0.62 && d > 3.5 }[id];
        if (go) { b.item = 1; const m = t ? this.to(t.x, t.z) : [0, 0]; return this.out(m[0], m[1], b); }
      }
      let gx, gz, near = 0.4, want = null;
      const R = w.rules;
      if (this.goItem && w.items.length && !f.item && !f.carry) { let bi = null, bd = f.hp / f.hpMax < 0.5 ? 9 : 6.5; for (const it of w.items) { const D = U.hyp(it.x - f.x, it.z - f.z); if (D < bd && D < d + 2) { bd = D; bi = it; } } if (bi) want = [bi.x, bi.z, 0.2]; }
      const goal = R.goal ? R.goal(f, this, d) : null; if (goal) { want = goal; if (goal[3] && U.hyp(goal[0] - f.x, goal[1] - f.z) < f.def.range + 0.5 && f.ground) { if (r() < 0.25) b.atk = 1; return this.out(...this.to(goal[0], goal[1]), b); } this.eng = d < (this.eng ? 3.4 : 2.4) ? 1 : 0; if (!this.eng || f.carry) { if (U.hyp(goal[0] - f.x, goal[1] - f.z) >= goal[2]) { const m = this.walk(goal[0], goal[1], b); return this.out(m[0], m[1], b); } } else want = null; }
      if (R.zone && this.zoneB && !want) { // 進圈要走到裡面才算到，快出圈才回頭；對手在圈外就守在自己的位置，靠近了才迎上去
        const z = R.zone, D = U.hyp(z.x - f.x, z.z - f.z), e = f.def.gun ? f.def.range + 0.2 : f.def.range + 1.4; this.zin = D < z.r * (this.zin ? 0.9 : 0.6) ? 1 : 0;
        const tin = t && U.hyp(t.x - z.x, t.z - z.z) < z.r * 0.95; this.zf = t && (this.zin ? d < e + (this.zf ? 1.6 : 0) || tin : d < (f.def.gun ? 2.2 : f.def.range) + (this.zf ? 0.9 : 0.3)) ? 1 : 0;
        if (!this.zf) want = [z.x + SF.M.sin(f.i * 2.1) * z.r * 0.42, z.z + SF.M.cos(f.i * 2.1) * z.r * 0.42, this.posted ? 1.1 : 0.5], this.posted = U.hyp(want[0] - f.x, want[1] - f.z) < want[2] ? 1 : 0; else this.posted = 0;
      }
      // 暗黑森林：打完就跑，躲回隱形再偷襲一次；對方正在挨打就繼續追
      if (R.dark) { if (f.exposeT > this.ex + 30) this.fade = r() < (this.hide === undefined ? 0.15 + p.skill * 0.45 : this.hide); this.ex = f.exposeT; }
      // 搶禮物：手上沒禮物就別跟有禮物的人硬拼
      if (R.mode === 'gift' && w.t % 45 === f.i) this.shy = r() < p.aim * 0.6;
      const slip = !want && f.ground && (R.dark ? this.fade && f.exposeT > 0 : R.mode === 'gift' && this.shy && f.giftT <= 0 && t && t.giftT > 0 && d < 5);
      if (slip && (!t || (t.state !== 'hurt' && t.state !== 'launch' && t.state !== 'down') || d > 3)) {
        if (!t || d > 8) { const q = this.safe(-(f.z || 1) * this.str, (f.x || 1) * this.str); return this.out(q[0], q[1], b); } // 沒人追就繞著場地走，等自己消失
        const m = this.to(t.x, t.z), q = this.safe(-m[0] - m[1] * this.str * 0.5, -m[1] + m[0] * this.str * 0.5); if (this.dev < 1.5) return this.out(q[0], q[1], b);
      }
      if (t && !want) {
        const far = f.def.range > 4, rg = f.def.range;
        const los = Math.abs(dy) < 1.2 && !w.ter.blocked(f.x, f.y + 0.9, f.z, t.x, t.y + 0.9, t.z);
        if (R.mode === 'tower' && f.ground && d < 3.6 && !f.boss) { let q = 0; for (const o of w.fighters) if (o !== f && o.team === f.team && o.active() && !o.dummy && (o.state === 'move' || U.hyp(o.x - t.x, o.z - t.z) < d - 0.2)) q = 1; if (q && r() < 0.97) this.wait = Math.max(this.wait, 2); }
        // 對手躺著或掛在邊緣時不要貼上去，退到起身反擊打不到的地方等
        // 對手躺著：技能和必殺一定打得到，先用；沒有就偶爾上去補一刀，不然就在外面等
        if (f.ground && t.state === 'down' && !t.isInv() && los && t.sf % 12 === 0) this.poke = r() < 0.25 + p.aim * 0.2;
        if (f.ground && t.state === 'down' && !t.isInv() && los && ((f.cdS <= 0 && this.useS && SK[f.def.id](d, t, f, foes, w, this)) || (f.ult >= 100 && UL[f.def.id](d, t, f, foes, w)) || this.poke)) { /* 往下走一般的進攻 */ }
        else if (f.ground && (t.state === 'down' || t.state === 'ledge' || t.state === 'getup') && r() < 0.3 + p.aim * 0.68 && d < 6) { const k = (this.gap = d < 3.2 ? -1 : d > 4.6 ? 1 : this.gap * (d - 3.9) > 0 ? this.gap : 0), m = this.to(t.x, t.z), q = this.safe(m[0] * k - m[1] * this.str * 0.6, m[1] * k + m[0] * this.str * 0.6); return this.out(q[0] * 0.7, q[1] * 0.7, b); }
        if (this.wait > 0) { this.wait--; const m = this.safe(-(t.z - f.z) / d * this.str, ((t.x - f.x) / d) * this.str); return this.out(m[0] * 0.6, m[1] * 0.6, b); }
        if (f.peace > 0 && f.ground && d < (far ? 5 : 2.2)) return this.out(0, 0, b); // 派對圈裡打不了人，站著補血就好，不要頂著對方推
        if (f.ground && !t.isInv()) {
          const id = f.def.id;
          if (f.ult >= 100 && !(f.peace > 0) && d < 12 && (los || id === 'skid') && t.state !== 'dash' && UL[id](d, t, f, foes, w) && r() < 0.1 + p.skill * 0.1 && (id !== 'rumble' || this.rushOk(t, 3))) { b.ult = 1; return this.out(...this.to(t.x, t.z), b); }
          if (this.useS && f.cdS <= 0 && r() < 0.16) {
            this.lift = 0; if (SK[id](d, t, f, foes, w, this) && (los || id === 'dewcap' || id === 'inkwell')) { b.skl = 1; this.useS = r() < p.skill; return this.out(...(this.lift ? [0, 0] : this.to(t.x, t.z)), b); }
          }
          if (t.shielding() && r() < p.aim && d < 6) { const k = d < 3.4 ? -1 : 0, m = this.to(t.x, t.z), q = this.safe(m[0] * k - m[1] * this.str * 0.6, m[1] * k + m[0] * this.str * 0.6); return this.out(q[0] * 0.8, q[1] * 0.8, b); } // 對方舉盾就先退開
          if (los && d < (far ? rg + 0.4 : rg + 0.25) && Math.abs(dy) < 1) { const m = this.to(t.x, t.z), hit = r() < 0.2 + p.chain * 0.4;
            // 遠程被貼近：一次退開一小段，退完站定再射，不要一步射一步退
            if (far && d < 2.9 && !this.back && w.t > this.bkT) { this.back = 16 + r.int(16); this.bkT = w.t + 90 + r.int(60); }
            if (far && this.back > 0) { this.back--; const s = this.safe(-m[0], -m[1]); if (this.dev < 1.5) return this.out(s[0], s[1], b); this.back = 0; }
            if (hit) b.atk = 1; return far && !hit && d < 5 ? this.out(0, 0, b) : this.out(m[0], m[1], b); }
          if (d > 3.5 && d < 5.5 && f.dashes > 1 && los && r() < 0.006 * (1 + p.skill)) b.dash = 1;
          if (d < 3.4 && d > 1.8 && !far && r() < 0.008) b.jump = 1;
        }
        if (!f.ground && w.rules.airMulti ? !f.airAtk && below && f.sf > 3 && dy > -1.9 - (f.def.gun ? 2.5 : 0) && dy < 1.5 && d < (f.def.gun ? 1.6 + Math.max(0, -dy) * 1.3 : f.def.range + 0.3) && r() < 0.1 + 0.2 * p.aim : !f.ground && d < 1.9 && dy < 0.8 && f.vy < 0.03 && below && r() < 0.15) b.atk = 1;
        if (!f.ground && f.y > t.y + 0.4 && !f.airSk && f.cdS <= 0 && !f.airAtk && below && r() < 0.03 * p.skill && ({ cobble: d < 2.6, flick: d < 6 && d > 2, inkwell: d < 6, skid: d < 2, moonpip: d > 3 && d < 6, hemly: d < 6 && d > 2, rumble: d < 4 && this.rushOk(t, 5), dewcap: hurtPal(w, f, 3) || d < 2.3 }[f.def.id])) { b.skl = 1; return this.out(...this.to(t.x, t.z), b); }
        if (far && d < 5 && d > 3 && los) { const m = this.safe(-((t.z - f.z) / d) * this.str, ((t.x - f.x) / d) * this.str); return this.out(m[0] * 0.8, m[1] * 0.8, b); }
        want = [t.x, t.z, far ? rg * 0.72 : rg * 0.7];
      }
      if (!want) { if (!this.goal || U.hyp(this.goal[0] - f.x, this.goal[1] - f.z) < 1.2 || r() < 0.004) { const s = r.pick(w.stage.spawns); this.goal = s; } want = [this.goal[0], this.goal[1], 0.8]; }
      // 上下層重疊時別呆站：在下面就跳上去打，在上面就往外走
      if (t && want[0] === t.x && Math.abs(dy) > 1.15 && d < 1.9) {
        if (dy > 0) { if (f.ground) { b.jump = 1; this.hold = 14; } else if (f.jumps > 0 && f.vy < 0.05 && f.sf > 8 && dy > 0.6) b.jump = 1; else if (r() < 0.12) b.atk = 1; const m = this.to(t.x, t.z); return this.out(m[0], m[1], b); }
        const a = (f.i * 2 + ((w.t / 50) | 0)) * 1.3, s = this.safe(SF.M.sin(a), SF.M.cos(a)); return this.out(s[0], s[1], b);
      }
      [gx, gz, near] = want;
      if (U.hyp(gx - f.x, gz - f.z) < near) return this.out(0, 0, b);
      const m = this.walk(gx, gz, b); return this.out(m[0], m[1], b);
    }
    to(x, z) { const dx = x - this.f.x, dz = z - this.f.z, d = U.hyp(dx, dz) || 1; return [dx / d, dz / d]; }
    // 正前方跳得到的落腳處。等太久還是沒路，就願意往更低的地方跳
    over(dx, dz, far, drop) { const f = this.f, T = this.w.ter; for (let k = 1.6; k <= far; k += 0.4) { const x = f.x + dx * k, z = f.z + dz * k, g = T.ground(x, z, f.y + 1.2, -0.2, 0); if (g > f.y - drop && g > -20 && !(T.gs && T.gs.hot)) return [x + dx * 0.3, z + dz * 0.3, g]; } return null; }
    ok(x, z) { const g = this.w.ter.ground(x, z, this.f.y + 0.5, 0); return g > -20 && !(this.w.ter.gs && this.w.ter.gs.hot); }
    rushOk(t, d) { const f = this.f, m = this.to(t.x, t.z); return this.p.react > 20 || this.ok(f.x + m[0] * d, f.z + m[1] * d) || this.ok(f.x + m[0] * d * 0.7, f.z + m[1] * d * 0.7); }
    safe(mx, mz) {
      const f = this.f, t = this.w.t; if (!f.ground) return [mx, mz]; if (t - this.sdT > 45) this.sd = this.str; const a0 = SF.M.atan2(mx, mz), slip = f.gs && f.gs.slip ? 1.8 : 1.05;
      for (const o of [0, 0.6, -0.6, 1.2, -1.2, 1.9, -1.9, 2.6, -2.6, 3.14]) { const a = a0 + o * this.sd, s = SF.M.sin(a), c = SF.M.cos(a); if (this.ok(f.x + s * slip, f.z + c * slip) && this.ok(f.x + s * 0.55, f.z + c * 0.55)) { if (o) { this.sdT = t; if (o < 0) this.sd *= -1; } this.dev = Math.abs(o); return [s, c]; } }
      this.dev = 9;
      return this.to(0, 0);
    }
    walk(gx, gz, b) {
      const { w, f } = this; let tx = gx, tz = gz;
      if (straight(w, f, gx, gz)) this.path = null;
      else {
        if (!this.path || w.t - this.pt > (this.path.part ? 24 : 36)) { this.path = path(w, f.x, f.z, gx, gz); this.pt = w.t; }
        const P = this.path; if (P && P.part) { const e = P[P.length - 1]; if (!e || U.hyp(e[0] - f.x, e[1] - f.z) < (this.held ? 1.3 : 0.7)) { if (++this.held < 100) return [0, 0]; if (this.held > 220) this.held = 1; } } else this.held = 0; if (P && P.length) { while (P.length > 1 && U.hyp(P[0][0] - f.x, P[0][1] - f.z) < 0.75) P.shift(); if (P[0][3] && f.ground) { b.jump = 1; this.hop = P[0]; this.hopT = w.t + 110; this.path = null; this.wantUp = -99; return this.to(P[0][0], P[0][1]); } const k = P.length > 1 && !P[1][3] && straight(w, f, P[1][0], P[1][1]) ? P[1] : P[0]; tx = k[0]; tz = k[1]; }
      }
      let m = this.to(tx, tz); const dx = m[0], dz = m[1];
      if (f.ground && w.t % 4 === 0) { const s = w.ter.solidAt(f.x + dx * 0.9, f.y + 0.7, f.z + dz * 0.9, 0.2); if (s && s.hp > 0 && s.tag !== 'cwall' && s.y1 > f.y + 0.5) { b.atk = 1; return m; } if (w.rules.ores && U.hyp(f.vx, f.vz) < 0.02 && w.props.some((p) => p.kind === 'ore' && Math.abs(p.y - f.y) < 1 && U.hyp(p.x - f.x - dx * 0.8, p.z - f.z - dz * 0.8) < p.r + 0.4)) { b.atk = 1; return m; } } // 前面有打得破的東西擋路
      const g1 = w.ter.ground(f.x + dx * 0.95, f.z + dz * 0.95, f.y + 3.2, 0, 0);
      if (f.ground && g1 > f.y + 0.46 && !(w.ter.gs && w.ter.gs.kind === 'ramp' && g1 < f.y + 0.7)) { b.jump = 1; this.wantUp = g1; }
      else if (!f.ground && this.wantUp > f.y + 0.1 && f.vy < 0.02 && f.jumps > 0 && f.sf > 8) b.jump = 1;
      else if (f.ground) { this.wantUp = -99; m = this.safe(dx, dz);
        if (this.dev > 0) { const q = this.over(dx, dz, Math.min(U.hyp(tx - f.x, tz - f.z) + 0.6, 3.6), this.held > 99 ? 9 : 3); if (q) { b.jump = 1; this.hop = q; this.hopT = w.t + 110; this.path = null; return [dx, dz]; } } // 前面是窄縫：跳過去
        if (this.dev > 1.5) { m = [0, 0]; if (++this.edge < 110) this.stuck = 0; else this.edge = 0; } else this.edge = 0; }
      const mv = U.hyp(f.x - (this.lx || 0), f.z - (this.lz || 0)); this.lx = f.x; this.lz = f.z; if (mv < 0.02 && f.ground) { if (++this.stuck > 24) { b.jump = 1; this.stuck = 0; this.str *= -1; this.sd *= -1; } } else this.stuck = 0;
      return m;
    }
  }
  SF.AI = AI; AI.path = path; // 測試也用得到尋路
  SF.attachAI = (w) => { for (const f of w.fighters) if (!f.human && !f.dummy) f.brain = new AI(w, f, f.ai ? f.ai.lv : 1); };
  SF.aiInputs = (w, human) => w.fighters.map((f) => (f.human && human ? human : f.brain ? f.brain.think() : null));
})();
