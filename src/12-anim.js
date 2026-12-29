// 動作播放：所有動作（含尾巴、耳朵、布料的擺動）都事先算好，這裡只查表、換片段時短暫混合
(function () {
  const { V, U } = SF, S = Math.sin;
  // 換到這個片段要混合幾格（1/60 秒）
  const FADE = { idle: 9, run: 7, jump: 4, fall: 9, dash: 3, hurt0: 2, hurt1: 2, dizzy: 6, fly: 4, down: 4, getup: 4, roll: 3, ledge: 5, climb: 3, held: 4, heldslam: 6, grab: 3, carry: 3, swirl: 4, win: 12, move: 4 };
  class Animator {
    constructor(model, def) { this.m = model; this.def = def; const c = model.c, B = c.h.bones.length; this.B = B; this.W = B * 4 + c.h.mov.length * 3; this.mov = c.h.mov.map((i) => model.list[i]); this.cur = new Float32Array(this.W); this.from = new Float32Array(this.W); this.key = ''; this.ct = 0; this.u = 1; this.fd = 1; this.blink = 1 + Math.random() * 3; this.kv = 0; this.kt = 9; this.win = 0; this.hk = 0; this.lf = 0; this.ph = Math.random() * 60; this.show('idle', 0, 0); this.write(); }
    // 取樣：t 是格數（1/60 秒），循環片段頭尾相接
    read(n, t) { const c = this.m.clip(n) || this.m.clip('idle'), D = c.D, W = c.W, N = c.n, o = this.cur, p = this.from, q = this.u < 1 ? U.smooth(this.u) : 1; let x = t / c.step; if (c.loop) { x %= N; if (x < 0) x += N; } else x = x < 0 ? 0 : x > N - 1 ? N - 1 : x; const i = Math.floor(x), k = x - i, a = i * W, b = (i + 1 < N ? i + 1 : c.loop ? 0 : i) * W, R = this.B * 4;
      for (let j = 0; j < R; j += 4) { let s = D[a + j] * D[b + j] + D[a + j + 1] * D[b + j + 1] + D[a + j + 2] * D[b + j + 2] + D[a + j + 3] * D[b + j + 3] < 0 ? -k : k, r = 1 - k, X = D[a + j] * r + D[b + j] * s, Y = D[a + j + 1] * r + D[b + j + 1] * s, Z = D[a + j + 2] * r + D[b + j + 2] * s, w = D[a + j + 3] * r + D[b + j + 3] * s; if (q < 1) { const g = 1 - q, h = X * p[j] + Y * p[j + 1] + Z * p[j + 2] + w * p[j + 3] < 0 ? -g : g; X = X * q + p[j] * h; Y = Y * q + p[j + 1] * h; Z = Z * q + p[j + 2] * h; w = w * q + p[j + 3] * h; } const l = 1 / Math.sqrt(X * X + Y * Y + Z * Z + w * w || 1); o[j] = X * l; o[j + 1] = Y * l; o[j + 2] = Z * l; o[j + 3] = w * l; }
      for (let j = R; j < W; j++) { const v = D[a + j] * (1 - k) + D[b + j] * k; o[j] = q < 1 ? p[j] + (v - p[j]) * q : v; } }
    show(n, t, fade) { if (fade) { this.from.set(this.cur); this.u = 0; this.fd = fade; } this.read(n, t); }
    write() { const o = this.cur, L = this.m.list; for (let i = 0, j = 0; i < this.B; i++, j += 4) L[i].quaternion.set(o[j], o[j + 1], o[j + 2], o[j + 3]); for (let i = 0, j = this.B * 4; i < this.mov.length; i++, j += 3) this.mov[i].position.set(o[j], o[j + 1], o[j + 2]); }
    debug(clip, t) { this.u = 1; this.read(this.m.clip(clip) ? clip : 'idle', t || 0); this.write(); this.m.face('open'); }
    kick(v) { const y = this.kt < 0.5 ? this.kv * Math.exp(-11 * this.kt) : 0; this.kv = U.clamp(y * 0.4 + v / 17.3, -0.42, 0.42); this.kt = 0; }
    // f：角色；dt：畫面秒數；fr：招式幀（含插值）；sp：水平速度
    update(f, dt, fr, sp) {
      const s = f.state, m = this.m; let n = 'idle', rate = 1, t = -1;
      if (s === 'move' && f.mvd) { n = f.lg && f.mv === 'gu' ? 'lg' : f.mv; t = f.mvd.pace ? fr * f.mvd.pace : fr; if (n === 'ar') { n = f.mf < 12 ? 'a1' : 'a2'; t = 6 + (f.mf % 12); } else if (n === 'bm') n = f.ground ? 'sk' : 'as'; if (!m.clip(n)) n = 'use'; }
      else if (s === 'dash') n = 'dash'; else if (s === 'hurt') n = f.dizzyT > 0 ? 'dizzy' : 'hurt' + this.hk;
      else if (s === 'launch' || s === 'dead') { n = 'fly'; rate = ((s === 'dead' ? 16 : Math.min(12, 3 + sp * 0.8)) * 48) / 377; }
      else if (s === 'down') n = 'down'; else if (s === 'getup') n = 'getup'; else if (s === 'roll') n = 'roll'; else if (s === 'ledge') n = 'ledge'; else if (s === 'climb') n = 'climb'; else if (s === 'trap') n = 'trap'; else if (s === 'swirl') n = 'swirl';
      else if (f.zip && f.zip.ride) n = 'zip'; else if (s === 'held') n = f.held && f.held.throwK === 'slam' ? 'heldslam' : 'held'; else if (s === 'throw') n = f.throwK === 'flip' ? 'carry' : 'grab'; else if (s === 'spawn') n = 'jump'; else if (this.win) n = 'win';
      else if (!f.ground) n = f.vy > 0.02 ? 'jump' : f.def.float && f.floatT && f.inp && f.inp.jumpH ? 'glide' : 'fall';
      else if (sp > 0.35) { n = 'run'; rate = 0.45 + (0.62 * sp) / this.def.spd; } else if (f.rootT > 0) n = 'stuck';
      const again = t >= 0 && fr + 1.5 < this.lf; if (n !== this.key || again) { const first = !this.key; this.key = n; this.ct = n === 'run' || n === 'idle' ? this.ph : 0; this.from.set(this.cur); this.u = first ? 1 : 0; this.fd = t >= 0 ? (f.mvd.hits && f.mvd.hits[0] && f.mvd.hits[0].f0 < 9 ? 2.5 : FADE.move) : FADE[n] || 5; }
      else if (dt > 0) this.ct += dt * 60 * rate; this.lf = t >= 0 ? fr : 0; if (this.u < 1) this.u = Math.min(1, this.u + (dt * 60) / this.fd); this.read(n, t >= 0 ? t : this.ct); this.write();
      // 表情
      this.blink -= dt; if (this.blink < -0.11) this.blink = 1.5 + Math.random() * 3.5; const h = f.mvd && f.mvd.hits, hurt = s === 'hurt' || s === 'launch' || s === 'held' || s === 'dead' || s === 'trap' || s === 'swirl';
      m.face(hurt ? 'hurt' : s === 'down' ? 'shut' : this.win ? 'joy' : s === 'move' && f.mvd && (!h || !h.length || fr < h[0].f1 + 16) ? 'fierce' : this.blink < 0 ? 'shut' : 'open');
      // 擠壓與拉伸：一條寫好的衰減曲線
      this.kt += Math.min(dt, 0.04); const q = this.kt < 0.5 ? this.kv * Math.exp(-11 * this.kt) * S(17.3 * this.kt) : 0, y = 1 + U.clamp(q, -0.32, 0.36), x = 1 / Math.sqrt(y); m.bones.root.scale.set(x, y, x);
    }
  }
  V.Animator = Animator;
})();
