// 動作播放：所有動作（含尾巴、耳朵、布料的擺動）都事先算好，這裡只查表、換片段時短暫混合
(function () {
  const { V, U } = SF, S = Math.sin;
  // 換到這個片段要混合幾格（1/60 秒）
  const FADE = { idle: 11, run: 6, walk: 7, stop: 4, land: 3, jump: 4, fall: 12, dash: 3, hurt0: 2, hurt1: 2, dizzy: 6, fly: 5, down: 5, getup: 4, roll: 4, ledge: 5, climb: 3, held: 4, heldslam: 6, grab: 3, carry: 3, swirl: 4, win: 12, move: 6 };
  const LIE = 11.5, AIRG = SF.GRAV / 3600; // 飛起來翻到第幾格時背朝下；飛行時每格往下加速多少（只用來估計還有幾格落地）
  const turn = (o, j, v) => { const x = o[j], y = o[j + 1], z = o[j + 2], w = o[j + 3], a = 2 * (y * v[2] - z * v[1]), b = 2 * (z * v[0] - x * v[2]), c = 2 * (x * v[1] - y * v[0]); v[0] += w * a + y * c - z * b; v[1] += w * b + z * a - x * c; v[2] += w * c + x * b - y * a; };
  const TA = [0, 0, 0], TB = [0, 0, 0];
  class Animator {
    constructor(model, def) { this.m = model; this.def = def; const c = model.c, h = c.h, B = h.bones.length; this.B = B; this.R = B * 4; this.W = this.R + h.mov.length * 3; this.mov = h.mov.map((i) => model.list[i]); this.cur = new Float32Array(this.W); this.old = new Float32Array(this.W); this.ov = new Float32Array(this.W); this.e0 = new Float32Array(this.W); this.e1 = new Float32Array(this.W); this.key = ''; this.ct = 0; this.u = 1; this.fd = 1; this.blink = 1 + Math.random() * 3; this.kv = 0; this.kt = 9; this.win = 0; this.hk = 0; this.lf = 0; this.ih = Math.random() * 60; this.ph = 0;
      this.yaw = this.roll = this.lean = this.fv = 0; this.ly = null; this.air = 0; this.gy = null; this.lg = ['L', 'R'].map((s) => ['leg', 'shin', 'foot'].map((n) => h.bones.indexOf(n + s))); this.hp = h.bones.indexOf('hips'); this.read('idle', 0); this.write(); this.old.set(this.cur); this.ov.set(this.cur); }
    // 取樣：t 是格數（1/60 秒），循環片段頭尾相接
    read(n, t) { const c = this.m.clip(n) || this.m.clip('idle'), D = c.D, W = c.W, N = c.n, o = this.cur; let x = t / c.step; if (c.loop) { x %= N; if (x < 0) x += N; } else x = x < 0 ? 0 : x > N - 1 ? N - 1 : x; const i = Math.floor(x), k = x - i, r = 1 - k, a = i * W, b = (i + 1 < N ? i + 1 : c.loop ? 0 : i) * W, R = this.R;
      for (let j = 0; j < R; j += 4) { const s = D[a + j] * D[b + j] + D[a + j + 1] * D[b + j + 1] + D[a + j + 2] * D[b + j + 2] + D[a + j + 3] * D[b + j + 3] < 0 ? -k : k, X = D[a + j] * r + D[b + j] * s, Y = D[a + j + 1] * r + D[b + j + 1] * s, Z = D[a + j + 2] * r + D[b + j + 2] * s, w = D[a + j + 3] * r + D[b + j + 3] * s, l = 1 / Math.sqrt(X * X + Y * Y + Z * Z + w * w || 1); o[j] = X * l; o[j + 1] = Y * l; o[j + 2] = Z * l; o[j + 3] = w * l; }
      for (let j = R; j < W; j++) o[j] = D[a + j] * r + D[b + j] * k; }
    // 換片段：記下舊姿勢與新片段差多少、差距正往哪個方向變，之後幾格讓差距順著原本的力道收掉。新片段從第一格就照常播，動作不會停一下
    leave(o, e) { const c = this.cur, R = this.R; for (let j = 0; j < R; j += 4) { const x = -c[j], y = -c[j + 1], z = -c[j + 2], w = c[j + 3], X = o[j], Y = o[j + 1], Z = o[j + 2], q = o[j + 3], s = q * w - X * x - Y * y - Z * z < 0 ? -1 : 1; e[j] = s * (q * x + X * w + Y * z - Z * y); e[j + 1] = s * (q * y - X * z + Y * w + Z * x); e[j + 2] = s * (q * z + X * y - Y * x + Z * w); } for (let j = R; j < this.W; j++) e[j] = o[j] - c[j]; }
    settle(s, T) { const o = this.cur, a = this.e0, v = this.e1, R = this.R, k = (1 - s) * (1 - s), h = k * (1 + 2 * s), g = k * s * T;
      for (let j = 0; j < R; j += 4) { let x = a[j] * h + v[j] * g, y = a[j + 1] * h + v[j + 1] * g, z = a[j + 2] * h + v[j + 2] * g, l = x * x + y * y + z * z; if (l < 1e-7) continue; if (l > 1) { l = 1 / Math.sqrt(l); x *= l; y *= l; z *= l; l = 1; } const w = Math.sqrt(1 - l), X = o[j], Y = o[j + 1], Z = o[j + 2], q = o[j + 3]; o[j] = w * X + x * q + y * Z - z * Y; o[j + 1] = w * Y - x * Z + y * q + z * X; o[j + 2] = w * Z + x * Y - y * X + z * q; o[j + 3] = w * q - x * X - y * Y - z * Z; }
      for (let j = R; j < this.W; j++) o[j] += a[j] * h + v[j] * g; }
    // 混合時腳可能會陷進地裡：算出兩隻鞋最低的地方，不夠高就把腰抬起來
    floor() { const o = this.cur, h = this.m.c.h, S = h.sole; if (!S) return; const P = h.off, H = this.hp * 4; let low = 0; for (const g of this.lg) { const a = TA, b = TB; a[0] = b[0] = 0; a[1] = b[1] = -S[0]; a[2] = S[1]; b[2] = -S[2]; for (let i = 2; i >= 0; i--) { const j = g[i] * 4, p = P[g[i]]; turn(o, j, a); turn(o, j, b); for (let k = 0; k < 3; k++) { a[k] += p[k]; b[k] += p[k]; } } turn(o, H, a); turn(o, H, b); const y = Math.min(a[1], b[1]) + o[this.R + 1]; if (y < low) low = y; } if (low < -0.004) o[this.R + 1] -= low; }
    // 直接寫進四元數的欄位：不必每根骨頭都再換算一次用不到的角度（省一半時間）
    write() { const o = this.cur, L = this.m.list; for (let i = 0, j = 0; i < this.B; i++, j += 4) { const q = L[i].quaternion; q._x = o[j]; q._y = o[j + 1]; q._z = o[j + 2]; q._w = o[j + 3]; } for (let i = 0, j = this.B * 4; i < this.mov.length; i++, j += 3) this.mov[i].position.set(o[j], o[j + 1], o[j + 2]); }
    debug(clip, t) { this.u = 1; this.yaw = this.roll = this.lean = 0; this.read(this.m.clip(clip) ? clip : 'idle', t || 0); this.write(); this.m.face('open'); }
    kick(v) { const y = this.kt < 0.5 ? this.kv * Math.exp(-11 * this.kt) : 0; this.kv = U.clamp(y * 0.4 + v / 17.3, -0.42, 0.42); this.kt = 0; }
    // 打得到人的那幾格，武器（或拳頭）畫大一點，尖端才會伸到真正打得到的距離。大多少是做角色時算好的（h.big），這裡只查表
    grow(n, m, fr) {
      const L = this.gl; if (L && (n !== this.gk || !m)) { for (const q of L) this.m.list[q[0]].scale.set(1, 1, 1); this.gl = null; } this.gk = n; const B = n && this.m.c.h.big && this.m.c.h.big[n], h = m && m.hits && m.hits.find((q) => q.R); if (!B || !h) return; this.gl = B;
      const k = U.smooth(U.sat((fr - h.f0 + 3.5) / 3)) * (1 - U.smooth(U.sat((fr - h.f1 - 0.5) / 6))); for (const [i, s] of B) this.m.list[i].scale.setScalar(1 + (s - 1) * k);
    }
    // 整個身體繞著腳底傾斜：轉彎往內倒、起跑往前壓；規則讓角色瞬間轉向時，畫面上用幾格轉過去
    body(f, dt, tk, s, n) {
      const y = this.m.group.rotation.y, d = this.ly === null ? 0 : U.wrap(y - this.ly), run = f.ground && (n === 'run' || n === 'walk'), fv = (f.vx || 0) * 60 * S(y) + (f.vz || 0) * 60 * Math.cos(y); this.ly = y; if (dt <= 0) return;
      if (Math.abs(d) > Math.max(0.5, 0.4 * tk) && s !== 'spawn' && s !== 'climb' && s !== 'ledge') this.yaw = U.wrap(this.yaw - d); this.yaw *= Math.exp(-tk / (s === 'roll' ? 3 : s === 'hurt' ? 1.6 : 2)); if (Math.abs(this.yaw) < 0.004) this.yaw = 0;
      const w = d / tk, R = run ? U.clamp(-w * Math.abs(fv) * 0.35, -0.24, 0.24) : 0, L = run ? U.clamp(((fv - this.fv) / tk) * 0.11, -0.1, 0.2) : 0; this.fv = fv; this.roll += (R - this.roll) * (1 - Math.exp(-tk * (Math.abs(R) > Math.abs(this.roll) ? 0.3 : 0.13))); this.lean += (L - this.lean) * (1 - Math.exp(-tk * (Math.abs(L) > Math.abs(this.lean) ? 0.35 : 0.13)));
      if (this.yaw || Math.abs(this.roll) + Math.abs(this.lean) > 0.002) { const q = this.m.bones.root.quaternion, a = this.lean / 2, b = this.yaw / 2, c = this.roll / 2, A = S(a), B = S(b), C = S(c), X = Math.cos(a), Y = Math.cos(b), Z = Math.cos(c); q._x = A * Y * Z + X * B * C; q._y = X * B * Z - A * Y * C; q._z = X * Y * C - A * B * Z; q._w = X * Y * Z + A * B * C; }
    }
    // f：角色；dt：畫面秒數；fr：招式幀（含插值）；sp：水平速度
    update(f, dt, fr, sp) {
      const s = f.state, m = this.m, P = this.key, tk = dt * 60, i = f.inp, go = i ? U.hyp(i.mx, i.mz) : 0, free = s === 'free', G = m.c.h.gait; let n = 'idle', rate = 1, t = -1;
      if (s === 'move' && f.mvd) { n = f.lg && f.mv === 'gu' ? 'lg' : f.mv; t = f.mvd.pace ? fr * f.mvd.pace : fr; if (n === 'bm' && !f.ground && m.clip('bmA')) n = 'bmA'; if (!m.clip(n)) n = 'use'; }
      else if (s === 'dash') n = 'dash'; else if (s === 'hurt') n = f.dizzyT > 0 ? 'dizzy' : 'hurt' + this.hk;
      else if (s === 'launch' || s === 'dead') { n = 'fly'; rate = ((s === 'dead' ? 16 : Math.min(12, 3 + sp * 0.8)) * 48) / 377; if (s === 'launch' && f.vy < 0.12 && this.gy !== null && P === 'fly') { // 快落地了：調整翻轉的快慢，剛好背朝下著地
        const h = Math.max(0, f.y - this.gy), k = Math.max(1.5, (f.vy + Math.sqrt(f.vy * f.vy + 2 * AIRG * h)) / AIRG); if (k < 34) { let D = (LIE - this.ct) % 48; if (D < 0) D += 48; if (D > 44) D = 0; if ((D + 48) / k < 1.7) D += 48; rate = Math.min(3.2, D / k); } } }
      else if (s === 'down') n = 'down'; else if (s === 'getup') n = 'getup'; else if (s === 'roll') n = 'roll'; else if (s === 'ledge') n = 'ledge'; else if (s === 'climb') n = 'climb'; else if (s === 'trap') n = 'trap'; else if (s === 'swirl') n = 'swirl';
      else if (f.zip && f.zip.ride) n = 'zip'; else if (s === 'held') n = f.held && f.held.throwK === 'slam' ? 'heldslam' : 'held'; else if (s === 'throw') n = f.throwK === 'flip' ? 'carry' : 'grab'; else if (s === 'spawn') n = 'fall'; else if (this.win) n = 'win';
      else if (!f.ground) n = f.vy > 0.02 ? 'jump' : f.def.float && f.floatT && i && i.jumpH ? 'glide' : 'fall';
      else if (f.rootT > 0) n = 'stuck';
      else if (go > 0.2 && (sp > 0.35 || P === 'run' || P === 'walk')) { const k = sp / this.def.spd; n = P === 'walk' ? (k > 0.62 ? 'run' : 'walk') : P === 'run' ? (k < 0.42 ? ((this.sl = (this.sl || 0) + tk) > 9 ? 'walk' : 'run') : ((this.sl = 0), 'run')) : go < 0.55 || f.carry || f.slowT > 0 ? 'walk' : 'run'; }
      else if (this.air && free) n = 'land'; else if (P === 'land' && this.ct < 17) n = 'land';
      else if (P === 'run' && sp > this.def.spd * 0.4) n = 'stop'; else if (P === 'stop' && this.ct < 19) { n = 'stop'; if (sp > 1.4 && this.ct > 5) rate = 0; }
      else if (sp > 0.6) n = P === 'run' || P === 'walk' ? P : P === 'idle' && sp < 1.6 ? 'idle' : P === '' ? 'idle' : sp > 1.6 && free ? 'stop' : 'idle';
      this.air = !f.ground;
      const ga = (n === 'run' || n === 'walk') && G, again = t >= 0 && fr + 1.5 < this.lf, ch = n !== P || again;
      if (ch) { this.key = n; if (ga) { if (P !== 'run' && P !== 'walk') this.ph = (P === 'roll' ? 0.96 : P === 'dash' ? 0.46 : 0.16) / (G.laps || 1); } else this.ct = n === 'idle' ? this.ih : 0; }
      else if (dt > 0 && !ga) this.ct += tk * rate;
      if (ga) { this.ph = (this.ph + (Math.max(sp, this.def.spd * 0.2) * dt) / (G[n] * (f.size || 1))) % 1; this.ct = this.ph * m.clip(n).len; }
      this.lf = t >= 0 ? fr : 0; const T = this.ov; this.ov = this.old; this.old = this.cur; this.cur = T; this.read(n, t >= 0 ? t : this.ct); // old、ov 是上一個、上上個畫面的姿勢
      if (ch) { const first = !P; this.u = first ? 1 : s === 'hurt' || (s === 'launch' && P !== 'fly') ? 0.55 : 0; // 被打中的定格就要看到身體已經被打歪
        const h0 = t >= 0 && f.mvd.hits && f.mvd.hits[0] ? f.mvd.hits[0].f0 : 0; this.fd = t >= 0 ? (h0 ? U.clamp((h0 - 1) * 0.75, 2.5, 12) : FADE.move) : FADE[n] || 5; this.leave(this.old, this.e0); if (first) this.e1.fill(0); else { this.leave(this.ov, this.e1); const e = this.e0, g = this.e1, k = 1 / Math.max(tk, 0.25), M = 0.09; for (let j = 0; j < this.W; j++) { const v = (e[j] - g[j]) * k; g[j] = v > M ? M : v < -M ? -M : v; } } }
      else if (this.u < 1) this.u = Math.min(1, this.u + tk / this.fd);
      if (this.u < 1) { this.settle(this.u, this.fd); if (f.ground && (free || s === 'move' || s === 'hurt' || s === 'dash')) this.floor(); }
      this.write(); this.body(f, dt, tk, s, n);
      if (s === 'move' && f.mvd) this.grow(n, f.mvd, fr); else if (this.gk) this.grow(null);
      // 表情
      this.blink -= dt; if (this.blink < -0.11) this.blink = 1.5 + Math.random() * 3.5; const h = f.mvd && f.mvd.hits, hurt = s === 'hurt' || s === 'launch' || s === 'held' || s === 'dead' || s === 'trap' || s === 'swirl';
      m.face(hurt ? 'hurt' : s === 'down' ? 'shut' : this.win ? 'joy' : s === 'move' && f.mvd && (!h || !h.length || fr < h[0].f1 + 16) ? 'fierce' : this.blink < 0 ? 'shut' : 'open');
      // 擠壓與拉伸：一條寫好的衰減曲線
      this.kt += Math.min(dt, 0.04); const q = this.kt < 0.5 ? this.kv * Math.exp(-11 * this.kt) * S(17.3 * this.kt) : 0, y = 1 + U.clamp(q, -0.32, 0.36), x = 1 / Math.sqrt(y); m.bones.root.scale.set(x, y, x);
    }
  }
  V.Animator = Animator;
})();
