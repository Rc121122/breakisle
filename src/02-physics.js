// 地形碰撞：盒、圓柱、環、六角磚、斜坡。全部是「直立」形狀，計算量小，手機也跑得動
(function () {
  const { U } = SF;
  const STEP = 0.45;
  let uid = 1;
  class Solid {
    constructor(o) {
      // 每個欄位都先逐一寫好，再蓋上地圖給的值：這樣引擎會把它當成固定格式的物件，查欄位快很多
      this.id = uid++; this.kind = 'box'; this.x = 0; this.z = 0; this.hw = 1; this.hd = 1; this.r = 1; this.ri = 0; this.rot = 0;
      this.y0 = -1.2; this.y1 = 0; this.ya = 0; this.yb = 0; this.on = true; this.walk = true; this.wall = true; this.ledge = false;
      this.oneWay = false; this.slip = 0; this.conv = null; this.bounce = 0; this.hot = 0; this.hp = 0; this.hpMax = 0;
      this.vx = 0; this.vy = 0; this.vz = 0; this.surf = 'stone'; this.tag = ''; this.c = 1; this.s = 0; this.bx = 0; this.bz = 0; this.by0 = 0; this.by1 = 0;
      this.look = this.base = this.drop = this.deadAt = this.crack = this.back = this.reflect = this.ph = this.k = this.vh = this.om = this.dyn = this.i = this.j = this.cz = this.own = this.die = undefined;
      for (const k in o) this[k] = o[k];
      this.setRot(this.rot);
      if (this.hp) this.hpMax = this.hp;
      if (this.kind === 'ramp') this.y1 = Math.max(this.ya, this.yb);
      this.bx = this.x; this.bz = this.z; this.by1 = this.y1; this.by0 = this.y0;
    }
    setRot(a) { this.rot = a; this.c = SF.M.cos(a); this.s = SF.M.sin(a); }
    inside(x, z, pad) {
      const dx = x - this.x, dz = z - this.z;
      if (this.kind === 'cyl') { const R = this.r + pad; return dx * dx + dz * dz <= R * R; }
      if (this.kind === 'ring') { const d = dx * dx + dz * dz, R = this.r + pad, q = Math.max(0, this.ri - pad); return d <= R * R && d >= q * q; }
      if (this.kind === 'hex') { const a = this.r + pad, ax = Math.abs(dx), az = Math.abs(dz); return ax <= a && az * 0.866 + ax * 0.5 <= a; }
      const lx = dx * this.c - dz * this.s, lz = dx * this.s + dz * this.c;
      return Math.abs(lx) <= this.hw + pad && Math.abs(lz) <= this.hd + pad;
    }
    topAt(x, z) {
      if (this.kind !== 'ramp') return this.y1;
      const lz = (x - this.x) * this.s + (z - this.z) * this.c;
      return U.lerp(this.ya, this.yb, U.sat((lz + this.hd) / (2 * this.hd)));
    }
    // 到邊界的帶號距離與朝外法線
    sdf(x, z, out) {
      const dx = x - this.x, dz = z - this.z;
      if (this.kind === 'cyl' || this.kind === 'hex' || this.kind === 'ring') {
        const d = Math.sqrt(dx * dx + dz * dz) || 1e-5, r = this.kind === 'hex' ? this.r * 1.05 : this.r;
        out.d = d - r; out.nx = dx / d; out.nz = dz / d;
        if (this.kind === 'ring' && this.ri - d > out.d) { out.d = this.ri - d; out.nx = -dx / d; out.nz = -dz / d; }
        return out;
      }
      const lx = dx * this.c - dz * this.s, lz = dx * this.s + dz * this.c;
      const qx = Math.abs(lx) - this.hw, qz = Math.abs(lz) - this.hd;
      let nx = 0, nz = 0, d;
      if (qx < 0 && qz < 0) { if (qx > qz) { d = qx; nx = Math.sign(lx) || 1; } else { d = qz; nz = Math.sign(lz) || 1; } }
      else { const ex = Math.max(qx, 0), ez = Math.max(qz, 0); d = Math.sqrt(ex * ex + ez * ez) || 1e-5; nx = (Math.sign(lx) * ex) / d; nz = (Math.sign(lz) * ez) / d; }
      out.d = d; out.nx = nx * this.c + nz * this.s; out.nz = -nx * this.s + nz * this.c;
      return out;
    }
  }
  const tmp = { d: 0, nx: 0, nz: 0 };
  class Terrain {
    constructor(list) { this.solids = list.map((o) => (o instanceof Solid ? o : new Solid(o))); this.rev = 0; }
    add(o) { const s = new Solid(o); this.solids.push(s); this.rev++; return s; }
    // 腳下最高的可站面
    ground(x, z, y, pad, step) {
      let best = -Infinity, hit = null;
      const lim = y + (step === undefined ? STEP : step);
      for (const s of this.solids) {
        if (!s.on || !s.walk || !s.inside(x, z, pad || 0)) continue;
        const t = s.topAt(x, z);
        if (t <= lim && t > best) { best = t; hit = s; }
      }
      this.gs = hit;
      return best;
    }
    top(x, z) { return this.ground(x, z, 50, 0, 0); }
    // 把圓柱身體推出牆外；回傳撞到的實體與法線
    // 牆角有兩面以上的牆，推開一面可能又撞進另一面，所以要重複推到都不重疊為止（最多四輪）
    push(p, r, h, step) {
      let hit = null; const st = step === undefined ? STEP : step;
      for (let k = 0; k < 4; k++) {
        let moved = false;
        for (const s of this.solids) {
          if (!s.on || !s.wall || s.oneWay) continue;
          if (s.y0 >= p.y + h) continue;
          s.sdf(p.x, p.z, tmp);
          if (tmp.d >= r - 1e-4) continue;
          const t = s.topAt(p.x - tmp.nx * Math.max(tmp.d, 0), p.z - tmp.nz * Math.max(tmp.d, 0));
          if (t <= p.y + st) continue;
          if (tmp.d < -1.3) continue;
          p.x += tmp.nx * (r - tmp.d); p.z += tmp.nz * (r - tmp.d); moved = true;
          if (!k || !hit) { hit = hit || { s, nx: 0, nz: 0 }; hit.s = s; hit.nx = tmp.nx; hit.nz = tmp.nz; }
        }
        if (!moved) break;
      }
      return hit;
    }
    // 身體中心是不是在某個實心物裡面；回傳那個實心物
    within(x, y, z, h, step) {
      const st = step === undefined ? STEP : step;
      for (const s of this.solids) if (s.on && s.wall && !s.oneWay && s.y0 < y + h * 0.6 && s.inside(x, z, -0.02) && s.topAt(x, z) > y + st) return s;
      return null;
    }
    // 往上跳時頭頂到的底面
    ceil(x, z, y0, y1) {
      let c = Infinity; for (const s of this.solids) if (s.on && s.wall && !s.oneWay && s.y0 >= y0 - 0.02 && s.y0 < y1 && s.y0 < c && s.inside(x, z, 0)) c = s.y0;
      return c;
    }
    // 掉在不能站的東西頂上（圍籬、列車）：往最近的一側滑下去；護欄一律滑回場內
    cap(p, y0, y1) {
      for (const s of this.solids) {
        if (!s.on || s.walk || !s.wall || s.oneWay || !s.inside(p.x, p.z, 0.05)) continue; const t = s.topAt(p.x, p.z); if (t > y0 + 0.05 || t < y1) continue;
        s.sdf(p.x, p.z, tmp); if (s.tag === 'rail' && tmp.nx * p.x + tmp.nz * p.z > 0) { tmp.nx = -tmp.nx; tmp.nz = -tmp.nz; } return { s, y: t, nx: tmp.nx, nz: tmp.nz };
      }
      return null;
    }
    // 射線式視線檢查（擋子彈、判斷掩體）
    blocked(x0, y0, z0, x1, y1, z1) {
      const dx = x1 - x0, dz = z1 - z0, n = Math.max(1, Math.ceil(U.hyp(dx, dz) / 0.5));
      for (let i = 1; i < n; i++) {
        const t = i / n, x = x0 + dx * t, z = z0 + dz * t, y = y0 + (y1 - y0) * t;
        for (const s of this.solids) if (s.on && s.wall && !s.oneWay && s.y0 < y && s.topAt(x, z) > y && s.inside(x, z, 0)) return s;
      }
      return null;
    }
    solidAt(x, y, z, pad) {
      for (const s of this.solids) if (s.on && s.wall && !s.oneWay && s.y0 < y && s.topAt(x, z) > y && s.inside(x, z, pad || 0)) return s;
      return null;
    }
    // 可抓的邊緣
    ledge(p) {
      for (const s of this.solids) {
        if (!s.on || !s.ledge) continue;
        s.sdf(p.x, p.z, tmp);
        if (tmp.d < -0.15 || tmp.d > 0.95) continue;
        const ex = p.x - tmp.nx * (tmp.d + 0.05), ez = p.z - tmp.nz * (tmp.d + 0.05), t = s.topAt(ex, ez);
        if (p.y > t - 0.25 || p.y < t - 2.1) continue;
        if (this.ground(p.x + tmp.nx * 0.2, p.z + tmp.nz * 0.2, t, 0, 0.3) > t - 1.6) continue;
        const nx = tmp.nx, nz = tmp.nz; if (this.within(ex + nx * (p.r + 0.05), t - 1.25, ez + nz * (p.r + 0.05), p.h, 0)) continue; tmp.nx = nx; tmp.nz = nz; // 掛著的位置被別的東西佔住
        return { s, x: ex, z: ez, nx: tmp.nx, nz: tmp.nz, y: t };
      }
      return null;
    }
  }
  // 站在會移動、輸送帶或旋轉地板上的東西跟著走；k 是輸送帶的作用比例
  SF.ride = (p, s, k) => { p.x += s.vx; p.z += s.vz; if (s.conv) { p.x += (s.conv.x / 60) * k; p.z += (s.conv.z / 60) * k; } if (s.om) { const c = SF.M.cos(s.om), q = SF.M.sin(s.om), x = p.x - s.x, z = p.z - s.z; p.x = s.x + x * c + z * q; p.z = s.z + z * c - x * q; } };
  SF.Solid = Solid; SF.Terrain = Terrain; SF.STEP = STEP;
})();
