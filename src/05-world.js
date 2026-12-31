// 戰鬥核心：角色狀態機、命中判定、擊退、飛行道具、道具、機關。每秒 60 步，與畫面無關
(function () {
  const { U } = SF;
  const G = SF.GRAV / 3600; // 每步重力（公尺/步²）
  const T = 1 / 60;
  const KEYS = ['atk', 'skl', 'ult', 'jump', 'dash', 'item'];
  const STOP = [0, 4, 7, 11, 15];
  const seg = (v, x, y, z, r) => {
    const cy = U.clamp(y, v.y + 0.35, v.y + v.h - 0.35), dx = v.x - x, dy = cy - y, dz = v.z - z, R = r + v.r * 0.9;
    return dx * dx + dy * dy + dz * dz < R * R;
  };
  SF.AILV = [[0.78, 1.14], [1, 1], [1.08, 0.93]]; // 電腦難度對應的傷害與承傷
  // 角色平衡：[傷害倍率, 承傷倍率]，由大量電腦對戰調出來
  SF.POW = { cobble: [1.265, 0.77], flurry: [1.1, 0.59], dewcap: [0.877, 1.069], flick: [0.726, 1.352], inkwell: [1.05, 0.936], timber: [1.121, 0.895], skid: [0.975, 0.959], moonpip: [1.125, 0.875], hemly: [0.706, 1.382], rumble: [0.926, 1.065] };
  // 多人模式專用微調：[傷害倍率, 承傷倍率]
  SF.MULTI = { king: { cobble: [0.835, 1.196], flurry: [0.78, 1.24], dewcap: [1.006, 1.011], flick: [1.475, 0.692], inkwell: [0.909, 1.111], timber: [0.908, 1.097], skid: [1.172, 0.881], moonpip: [0.829, 1.21], hemly: [1.3, 0.77], rumble: [1.023, 0.973] },
    moon: { cobble: [0.821, 1.215], flurry: [1.011, 0.956], dewcap: [1.041, 0.969], flick: [1.285, 0.771], inkwell: [0.833, 1.187], timber: [0.909, 1.082], skid: [1.066, 0.953], moonpip: [0.665, 1.419], hemly: [1.563, 0.626], rumble: [0.828, 1.191] },
    zone: { cobble: [0.93, 1.069], dewcap: [0.784, 1.244], flick: [1.433, 0.702], inkwell: [0.69, 1.43], timber: [1.206, 0.838], skid: [1.665, 0.596], moonpip: [0.628, 1.61], hemly: [1.428, 0.726], rumble: [1.225, 0.81], flurry: [0.768, 1.312] }, ffa: { cobble: [0.896, 1.118], flurry: [0.907, 1.088], dewcap: [1.123, 0.912], flick: [1.268, 0.808], inkwell: [0.957, 1.053], timber: [1.035, 0.966], skid: [1.021, 1.015], moonpip: [0.787, 1.278], hemly: [0.964, 1.032], rumble: [1.048, 0.953] },
    royale: { cobble: [0.802, 1.205], flurry: [0.952, 1.033], dewcap: [0.924, 1.099], flick: [1.36, 0.741], inkwell: [1, 0.986], timber: [1.049, 0.945], skid: [1.145, 0.875], moonpip: [0.965, 1.0], hemly: [1.151, 0.855], rumble: [1.133, 0.874] },
    duo: { cobble: [0.861, 1.164], flurry: [0.948, 1.038], dewcap: [0.901, 1.125], flick: [1.365, 0.749], inkwell: [1.011, 0.998], timber: [1.025, 0.972], skid: [0.982, 1.052], moonpip: [0.828, 1.227], hemly: [1.087, 0.915], rumble: [1.045, 0.955] },
    dark: { cobble: [0.789, 1.261], flurry: [0.928, 1.063], dewcap: [1.224, 0.835], flick: [1.331, 0.765], inkwell: [1.026, 0.98], timber: [0.956, 1.044], skid: [0.885, 1.165], moonpip: [0.785, 1.275], hemly: [0.96, 1.033], rumble: [1.03, 0.965] },
    gift: { cobble: [0.938, 1.065], flurry: [0.987, 0.999], dewcap: [1.091, 0.936], flick: [1.195, 0.856], inkwell: [0.806, 1.24], timber: [0.937, 1.064], skid: [1.173, 0.879], moonpip: [0.822, 1.213], hemly: [1.058, 0.941], rumble: [1.111, 0.896] },
    flag: { cobble: [1.091, 0.914], flurry: [1, 0.996], dewcap: [1.05, 0.952], flick: [1.089, 0.916], inkwell: [0.832, 1.202], timber: [1.161, 0.862], skid: [1.309, 0.76], moonpip: [0.902, 1.118], hemly: [1.197, 0.835], rumble: [1.067, 0.936] } };
  SF.newMods = () => ({ dmg: 1, hp: 1, spd: 1, cd: 1, kb: 1, vamp: 0, jumps: 0, dashes: 0, dashCd: 1, splat: 1, arm: 1, ult: 1, charm: 0, def: 1, size: 1 });

  const big0 = (h, K) => (h.lvl || 1) >= 3 || K * 60 > 8.2;

  class Fighter {
    constructor(w, c, i) {
      this.w = w; this.i = i; this.def = SF.fighter(c.id); this.team = c.team; this.human = !!c.human; this.me = c.me === undefined ? this.human : !!c.me; this.ai = c.ai || null; this.nick = c.name ? 1 : 0; this.name = c.name || this.def.name; /* nick：有自己的名字，換角色時不改 */
      this.base = c.mods ? Object.assign({}, c.mods) : SF.newMods(); this.pure = !c.mods; this.extra = {}; this.boss = c.boss || 0; this.dummy = c.dummy || 0; this.alt = c.alt || 0; this.hp = 1; this.hpMax = 0; this.dashMax = this.dashes = 0; this.refresh(1); if (c.hp) this.hp = Math.min(this.hpMax, c.hp);
      this.ult = c.ult || 0; this.stocks = c.stocks === undefined ? -1 : c.stocks;
      this.stat = { ko: 0, death: 0, fall: 0, dmg: 0, taken: 0, combo: 0, perfect: 0, splat: 0, item: 0, gu: 0, zone: 0 };
      this.score = 0; this.dir = 0; this.st = {}; this.buf = {}; this.inp = { mx: 0, mz: 0 };
      this.clear();
      this.cdS = 0; this.dashT = 0; this.ore = 0; this.carry = null; this.giftT = 0; this.perfCd = 0; this.dizCd = 0;
      this.item = null; this.charm = this.mods.charm;
      this.lastHitBy = null; this.lastHitT = 0; this.comboN = 0; this.comboT = 0; this.streakN = 0; this.streakT = 0;
      this.x = this.y = this.z = this.vx = this.vy = this.vz = 0; this.px = this.py = this.pz = 0; this.pdir = 0;
    }
    clear() {
      Object.assign(this, {
        state: 'free', sf: 0, mv: null, mf: 0, chain: 0, chainT: 0, hitstop: 0, stunT: 0, inv: 0, slowT: 0, burnT: 0, burnBy: null, rootT: 0, sodaT: 0, wslow: 0,
        empower: 0, armT: 0, prot: 0, spk: 0, hang: 0, jug: 0, jugT: 0, jumps: 1, airAtk: 0, airSk: 0, floatT: 0, padT: 0, pushx: 0, pushz: 0, acc: 0, ground: false, gs: null,
        cloakT: 0, first: 0, amb: 0, dizzyT: 0, blindT: 0, link: null, gv: null, ffT: 0, ffBy: null, peace: 0, domeT: 0, swT: 0, by: null, up: 0, zip: null, held: null, grab: null, hidden: 0, exposeT: 0, ledgeN: 0, ledge: null, landLag: 0, haltT: 0, haltCd: 0, haltMe: 0, neu: 0, lie: 1, lg: 0, cl: null, mvHit: 0, trapHits: 0, runT: 0, rapidT: 0, rapidN: 0, drainT: 0, fallT: 0, fallBy: null, airGap: 0, esc: 0, gvW: 0, chT: -99,
      });
      this.st = { gauge: 0 };
      for (const k of KEYS) this.buf[k] = 0;
    }
    // 重新計算能力：基本值 × 平衡 × 難度 × 模式加成；體力依比例保留，full 為補滿
    refresh(full) {
      const id = this.def.id, m = (this.mods = Object.assign({}, this.base)), e = this.extra, k = this.hpMax ? this.hp / this.hpMax : 1; m.dmg *= SF.POW[id][0] * (e.dmg || 1); m.def *= SF.POW[id][1] * (e.def || 1); m.kb *= e.kb || 1; m.spd *= e.spd || 1; m.size *= e.size || 1;
      if (this.ai) { const a = SF.AILV[this.ai.lv]; m.dmg *= a[0]; m.def *= a[1]; } { const K = this.w.mode, T = SF.MULTI[K] || (/^(dark|gift|moon|royale|king)$/.test(K) && SF.MULTI.ffa), q = this.pure && T && T[id]; if (q) { m.dmg *= q[0]; m.def *= q[1]; } }
      this.size = m.size; this.r = 0.48 * this.size; this.h = 1.65 * this.size; this.weight = this.def.weight * (this.boss ? 1.9 : 1) * (e.weight || 1);
      this.hpMax = Math.round(this.def.hp * m.hp * (e.hp || 1)); this.hp = full ? this.hpMax : Math.max(1, Math.min(this.hpMax, this.hpMax * k)); this.dashMax = 2 + m.dashes; this.dashes = full ? this.dashMax : Math.min(this.dashes, this.dashMax);
    }
    active() { return this.state !== 'dead' && this.state !== 'spawn' && this.state !== 'out'; }
    isInv() {
      if (this.haltT > 0) return true; // 被大招暫停時不能動，所以也不會受傷
      if (this.inv > 0 || this.state === 'dead' || this.state === 'out' || this.state === 'spawn' || this.state === 'held' || this.state === 'throw' || this.state === 'swirl') return true;
      if (this.state === 'down') return this.sf < LIE.safe; // 剛倒地還不能動，那一瞬間打不到；之後看命中率
      if (this.state === 'roll' || this.state === 'climb') return true;
      if (this.state === 'ledge') return this.sf <= this.hang;
      if (this.state === 'launch' && this.prot && this.sf > 2) return true; // 被收尾打飛後，落地前不會再被追打
      const m = this.move;
      return !!(m && m.inv && this.mf >= m.inv[0] && this.mf <= m.inv[1]);
    }
    get move() { return this.state === 'move' ? this.mvd : null; }
    armored() { const m = this.move; return this.boss > 1 || this.armT > 0 || this.domeT > 0 || !!(m && m.armor && this.mf >= m.armor[0] && this.mf <= m.armor[1]); }
    guarding() { const m = this.move; return !!(m && m.guard && this.mf >= m.guard[0] && this.mf <= m.guard[1]); }
    set(s) { this.state = s; this.sf = 0; if (s !== 'launch') this.spk = 0; if (s !== 'free') this.landLag = 0; /* 落地的硬直不能留到被打飛之後 */ this.mvd = null; this.mv = null; }
    foe(o) { return o !== this && (o.team !== this.team || this.ffT > 0); }
    shielding() { const m = this.move; return !!(m && m.shield && this.mf >= m.shield[0] && this.mf <= m.shield[1]); }
  }

  // 打躺著的人的命中率：普攻、普攻最後一下（爬上邊緣的反擊也算）、技能與必殺；safe 是剛倒地打不到的格數。倒地後站起反擊一定打得到還躺著的人（applyHit 的 first）
  const LIE = (SF.LIE = { basic: 0.35, last: 0.5, skill: 1, safe: 14 });
  // 翻滾站起：幾格翻完、起步是跑步速度的幾倍；CLIMB 是爬上邊緣要幾格
  const ROLL = (SF.ROLL = { n: 22, k: 1.7 }), CLIMB = (SF.CLIMB = 13), AIR = 0.32, STP = 0.45; // AIR：在空中腳下差這麼多以內的檯面算踩得到；STP：走路跨得上去的高度

  // 大招的局部暫停：半徑（公尺）、停多久、同一個人多久內不會再被停一次（每秒 60 格）
  const HALT = (SF.HALT = { r: 6, n: 18, cd: 240 });
  SF.STREAK = 900; // 連殺：最後一次擊倒後幾格內再擊倒才算連續（15 秒）
  SF.AIRGAP = 14; // 失重模式：空中普攻收招之後，再隔幾格才能打下一次
  SF.DROP = 0.65; // 犀霸和對手一起摔出場外時，對手先掉出去的機率
  // 閃避起步的速度（公尺/秒），整段大約滑 2 公尺
  const DASH = (SF.DASH = 12);

  class World {
    constructor(o) {
      this.o = o; this.mode = o.mode; this.rng = U.rng(o.seed || 1); this.stage = SF.stage(o.stage); this.t = 0; this.st = {}; this.ev = [];
      this.ter = new SF.Terrain(this.stage.solids()); this.pads = this.stage.pads(); this.bushes = this.stage.bushes.map((b) => ({ x: b[0], z: b[1], r: b[2], on: true, back: 0 }));
      this.projs = []; this.strikes = []; this.zones = []; this.props = []; this.items = []; this.dangers = []; this.freeze = 0; this.freezeF = null; this.superCd = 0;
      this.pauseMode = o.pause === undefined ? 1 : o.pause; this.halts = []; // 大招暫停：遊戲裡固定是 1，只停附近的對手；0（不停）和 2（全場停）只給測試比較用
      this.fighters = o.players.map((p, i) => new Fighter(this, p, i));
      this.itemsOn = o.items !== false; this.pool = o.itemPool || SF.pickItems(o.seed || 1); this.itemT = 260; this.hazards = o.hazards !== false;
      this.rules = SF.makeRules(this, o);
      const sp = this.stage.spawns; this.fighters.forEach((f, i) => { const s = (this.rules.spawn && this.rules.spawn(f)) || sp[i % sp.length]; this.place(f, s[0], s[1]); });
      if (this.stage.init) this.stage.init(this);
      this.rules.init && this.rules.init();
    }
    emit(k, d) { if (!this.mute) { d.k = k; this.ev.push(d); } }
    place(f, x, z) {
      const hp = f.hp; f.clear(); f.hp = hp; f.x = f.px = x; f.z = f.pz = z; f.vx = f.vy = f.vz = 0;
      f.y = f.py = Math.max(this.ter.top(x, z), -2); f.ground = true; f.gs = this.ter.gs; f.dir = f.pdir = SF.M.atan2(-x, -z);
    }
    foes(f) { return this.fighters.filter((o) => f.foe(o) && o.active()); }
    seen(f, o) { return !o.hidden || U.hyp(f.x - o.x, f.z - o.z) < (o.hidden > 1 ? 1.5 : 2.6); }
    nearestFoe(f, max) {
      let b = null, bd = max || 99;
      for (const o of this.foes(f)) { if (!this.seen(f, o)) continue; const d = U.hyp(o.x - f.x, o.z - f.z); if (d < bd) { bd = d; b = o; } }
      return b;
    }
    nearestGround(x, z, y, max) {
      for (let d = 0.5; d < max; d += 0.6) {
        let best = null, bs = 1e9;
        for (let i = 0; i < 16; i++) {
          const a = (i * Math.PI) / 8, gx = x + SF.M.cos(a) * d, gz = z + SF.M.sin(a) * d, g = this.ter.ground(gx, gz, y + 3, -0.4, 0);
          if (g > -20 && !(this.ter.gs && this.ter.gs.hot)) { const s = U.hyp(gx, gz); if (s < bs) { bs = s; best = { x: gx, z: gz, y: g }; } }
        }
        if (best) return best;
      }
      return null;
    }

    /* ---------- 主迴圈 ---------- */
    step(inputs) {
      this.t++; this.dangers.length = 0;
      for (const f of this.fighters) { f.px = f.x; f.py = f.y; f.pz = f.z; f.pdir = f.dir; f.pushx = f.pushz = 0; }
      for (const p of this.projs) { p.px = p.x; p.py = p.y; p.pz = p.z; }
      if (this.freeze > 0) { this.freeze--; if (this.freezeF) { const f = this.freezeF; this.latch(f, inputs[f.i]); if (f.hitstop <= 0 && this.freeze > 6) f.superPose = 1; } return; }
      this.freezeF = null; if (this.halts.length) this.halts = this.halts.filter((q) => --q.t > 0);
      if (this.superCd > 0) this.superCd--;
      for (const s of this.ter.solids) { if (s.vy && s.tag !== 'piston' && s.tag !== 'panL' && s.tag !== 'panR') s.vy = 0; }
      if (this.hazards || this.stage.always || this.stage.id === 'scales') this.stage.update(this);
      for (const p of this.pads) if (p.cd > 0) p.cd--;
      for (const b of this.bushes) if (!b.on && --b.back <= 0) { b.on = true; this.emit('bushback', { b }); }
      for (const s of this.strikes) this.dangers.push({ x: s.x, z: s.z, r: s.r, t: s.t, owner: s.owner });
      for (const f of this.fighters) { this.latch(f, inputs[f.i]); this.tick(f); }
      this.bodies();
      this.tickProjs(); this.tickStrikes(); this.tickZones(); this.tickProps(); this.tickItems();
      this.rules.tick();
    }
    latch(f, inp) {
      inp = inp || { mx: 0, mz: 0 };
      // 方向的長度最多是 1：兩軸同時推滿也不會比直走快。每支手機都對每個人的輸入做一樣的限制，結果才會一致
      const l = U.hyp(inp.mx, inp.mz); f.inp = l > 1 ? Object.assign({}, inp, { mx: inp.mx / l, mz: inp.mz / l }) : inp;
      // 跳躍只在能反應的時候才算數：挨打途中先按的不算（只留最後 3 格，按得剛剛好的不會漏掉），才不會在失控時把二段跳用掉
      const stun = f.state === 'hurt' || f.state === 'held' || f.state === 'swirl' || (f.state === 'launch' && !f.spk) || f.esc > 1;
      for (const k of KEYS) { if (inp[k]) f.buf[k] = k === 'jump' && stun ? 4 : 9; else if (f.buf[k] > 0 && f.hitstop <= 0 && f.haltT <= 0) f.buf[k]--; }
    }
    // 恢復行動的那一刻：不管被打飛之前用掉了什麼，二段跳和回場的招式一定都在
    regain(f) { f.landLag = 0; f.esc = 0; if (f.ground) return; f.jumps = Math.max(f.jumps, 1); f.airSk = f.airAtk = f.airGap = 0; }
    airJump(f) { this.take(f, 'jump'); f.jumps--; this.jump(f, 0.93); this.emit('djump', { x: f.x, y: f.y, z: f.z }); return true; }
    // 現在按跳躍有沒有用（按鈕的亮暗跟著它）
    canJump(f) {
      const s = f.state; if (s === 'launch') return !!f.spk; if (s === 'hurt' || s === 'held' || s === 'swirl' || s === 'throw' || s === 'dead' || s === 'out' || s === 'spawn') return false;
      if (f.ground || s !== 'free') return true; return f.jumps > 0 && f.esc <= 1 && !(f.airAtk && !f.esc && this.ter.ground(f.x, f.z, f.y + 0.5, 0) > -20);
    }
    take(f, k) { if (f.buf[k] > 0) { f.buf[k] = 0; return true; } return false; }

    tick(f) {
      if (f.state === 'out') return;
      if (f.state === 'dead') return this.tickDead(f);
      if (f.haltCd > 0) f.haltCd--; if (f.haltT > 0) { f.haltT--; this.carry(f); return; }
      if (f.hitstop > 0) { f.hitstop--; this.carry(f); return; }
      const m = f.mods;
      if (f.inv > 0) f.inv--;
      if (f.cdS > 0) f.cdS -= 1;
      if (f.armT > 0) f.armT--; if (f.perfCd > 0) f.perfCd--; if (f.empower > 0) f.empower--;
      if (f.comboT > 0 && --f.comboT === 0) f.comboN = 0;
      if (f.lastHitT > 0 && --f.lastHitT === 0) f.lastHitBy = null;
      if (f.dashes < f.dashMax && ++f.dashT >= 150 * m.dashCd) { f.dashT = 0; f.dashes++; }
      if (f.slowT > 0) f.slowT--; if (f.rootT > 0) f.rootT--; if (f.sodaT > 0) f.sodaT--; if (f.chainT > 0) f.chainT--; else if (f.state === 'free') f.chain = 0;
      if (f.exposeT > 0) { f.exposeT--; if (this.rules.dark && f.exposeT > 0 && SF.DARK.run && f.state === 'free' && U.hyp(f.vx, f.vz) > 2.7 * T && !this.fighters.some((o) => o !== f && o.active() && U.hyp(o.x - f.x, o.z - f.z) < SF.DARK.run)) f.exposeT--; } if (f.rapidT > 0) f.rapidT--; if (f.drainT > 0) f.drainT--; if (f.fallT > 0) f.fallT--; if (f.airGap > 0 && --f.airGap === 0 && !f.ground && f.state !== 'launch') { f.airAtk = 0; if (f.state === 'free') this.emit('airready', { f }); }
      if (f.ult < 100) f.ult = Math.min(100, f.ult + 0.045 * m.ult);
      if (f.burnT > 0) { f.burnT--; if (f.burnT % 15 === 0) this.chip(f, 7, f.burnBy); if (f.state === 'dead') return; }
      if (f.dizCd > 0) f.dizCd--; if (f.dizzyT > 0) f.dizzyT--; if (f.blindT > 0) f.blindT--; if (f.link && --f.link.t <= 0) f.link = null; if (f.first > 0 && f.first <= 50) f.first--; if (f.amb > 0) f.amb--; if (f.esc > 1) f.esc--; if (f.giftT > 0) f.giftT--; if (f.ffT > 0) f.ffT--; if (f.peace > 0) f.peace--; if (f.domeT > 0) f.domeT--;
      if (f.cloakT > 0) { if (--f.cloakT === 0) { f.first = 0; this.emit('uncloak', { f, x: f.x, y: f.y + 0.9, z: f.z }); } }
      // 暗黑森林：跑過水窪或嘎吱作響的地板會露出行蹤，慢慢走就不會
      if (this.rules.dark && this.stage.wet && f.ground && f.y < 0.6 && U.hyp(f.vx, f.vz) > 2.7 * T) for (const q of this.stage.wet.L) if (U.hyp(f.x - q[0], f.z - q[1]) < q[2]) { f.exposeT = Math.max(f.exposeT, 46); if (this.t % 12 === f.i % 12) this.emit('splash', { f, x: f.x, y: f.y, z: f.z, kind: this.stage.wet.kind }); break; }
      f.hidden = (f.cloakT > 0 || this.rules.dark) && f.exposeT <= 0 && f.state !== 'dead' ? 2 : f.exposeT <= 0 && f.ground && this.bushes.some((b) => b.on && U.hyp(b.x - f.x, b.z - f.z) < b.r) ? 1 : 0;
      let ts = 1;
      if (f.wslow > 0) { f.wslow--; ts = 0.3; }
      f.ts = ts; f.acc += ts; if (f.acc < 1) return; f.acc -= 1;
      f.sf++; this.lie = f.state === 'move' ? f.lie : 1; // 這個人現在的招打不打得到躺著的人
      this[({ free: 'sFree', move: 'sMove', dash: 'sDash', hurt: 'sHurt', launch: 'sLaunch', down: 'sDown', getup: 'sGetup', roll: 'sRoll', climb: 'sClimb', ledge: 'sLedge', trap: 'sTrap', held: 'sHeld', swirl: 'sSwirl', throw: 'sThrow', spawn: 'sSpawn' })[f.state]](f);
      if (f.state !== 'dead' && f.state !== 'held' && f.state !== 'swirl' && f.state !== 'ledge' && f.state !== 'climb' && f.state !== 'spawn') this.physics(f);
      this.lie = 1;
    }

    /* ---------- 狀態 ---------- */
    speed(f) { return f.def.spd * f.mods.spd * (f.carry ? this.rules.carry || 0.55 : 1) * (f.slowT > 0 ? 0.58 : 1) * (f.sodaT > 0 ? 1.28 : 1) * (f.rootT > 0 ? 0 : 1); }
    steer(f, k) {
      const i = f.inp, mag = Math.min(1, U.hyp(i.mx, i.mz)), sp = this.speed(f) * T;
      let a = f.ground ? (f.gs && f.gs.slip ? 0.055 : 0.3) : 0.095; a *= k === undefined ? 1 : k;
      if (f.padT > 0) { f.padT--; if (f.padT > 4) return mag; }
      f.vx += (i.mx * sp - f.vx) * a; f.vz += (i.mz * sp - f.vz) * a;
      if (mag > 0.15) f.dir = U.turn(f.dir, SF.M.atan2(i.mx, i.mz), f.ground ? 0.36 : 0.16);
      return mag;
    }
    sFree(f) {
      if (f.landLag > 0) { f.landLag--; if (f.ground) { f.vx *= 0.7; f.vz *= 0.7; } if (f.landLag > 0) return; }
      const mag = this.steer(f); f.runT = f.ground && mag > 0.2 ? f.runT + 1 : 0;
      if (f.jugT > 0) f.jugT--; else f.jug = 0;
      this.actions(f, 0);
      if (!f.ground && f.state === 'free' && f.vy < 0 && f.def.float && f.inp.jumpH && f.floatT > 0) { f.floatT--; f.vy = Math.max(f.vy, -1.6 * T); }
    }
    // lvl 0 = 全部動作；1 = 命中取消（只允許閃避、技能、必殺、跳）
    actions(f, lvl) {
      if (f.dummy === 1) return false;
      const b = f.buf; if (f.peace > 0) { b.atk = b.skl = b.ult = 0; if (b.item && f.item && SF.item(f.item.id).kind === 0) b.item = 0; } // 派對圈裡誰都不能動手
      if (b.jump && f.ground && this.lineUse(f)) return true;
      const pk = b.skl && f.def.pick ? f.def.pick(this, f) : null; if (pk && pk.free && (f.ground || f.rootT <= 0)) return this.skill(f, pk);
      // 空中攻擊只有一下，打完就落下；只有掉出場外時才能用跳躍與技能回來。失重模式例外：隔 SF.AIRGAP 格可以再打一下，每一下都是獨立的單發
      if (!f.ground && f.airAtk && this.ter.ground(f.x, f.z, f.y + 0.5, 0) > -20) return f.esc === 1 && b.jump && f.jumps > 0 && f.rootT <= 0 ? this.airJump(f) : false;
      if (b.ult && f.ult >= 100 && f.ground) { this.take(f, 'ult'); f.ult = 0; this.start(f, 'ul'); this.superFreeze(f); return true; }
      // 閃避只能在地面用，而且只有起步的一瞬間躲得掉
      if (b.dash && f.dashes > 0 && f.rootT <= 0 && f.ground && !f.carry) { this.take(f, 'dash'); return this.dash(f), true; }
      if (b.skl) {
        if (f.cdS <= 0 && (f.ground || !f.airSk)) {
          return this.skill(f, pk || (f.ground ? { key: 'sk', cd: f.def.cdS } : { key: 'as', cd: f.def.cdA }));
        }
      }
      if (b.jump && f.rootT <= 0 && !(lvl === 2 && !f.ground)) {
        if (f.ground) { this.take(f, 'jump'); this.jump(f, 1); return true; }
        if (f.jumps > 0 && f.esc <= 1) return this.airJump(f);
      }
      if (lvl) return false;
      if (b.item && f.carry) { this.take(f, 'item'); this.rules.pass(f); return true; }
      if (b.item && f.item && f.rootT <= 0) { this.take(f, 'item'); this.useItem(f); return true; }
      if (b.atk) {
        if (!f.ground) { if (!f.airAtk) { this.take(f, 'atk'); f.airAtk = 1; f.esc = 0; f.airGap = this.rules.airMulti ? f.def.m.aa.dur + SF.AIRGAP : 0; this.start(f, 'aa'); return true; } return false; }
        f.press = b.atk; this.take(f, 'atk'); if (f.rapidT > 0) { f.press = 0; this.start(f, 'ar'); f.chain = 0; return true; }
        const c = f.chainT > 0 ? f.chain % f.def.n : 0;
        this.start(f, 'a' + (c + 1)); f.chain = c + 1; f.chainT = f.mvd.dur + 16; return true;
      }
      return false;
    }
    // 放技能並開始冷卻；空中技能每次離地只有一次
    skill(f, q) { this.take(f, 'skl'); f.cdS = q.cd * (q.key === 'as' && q.free ? 1 : f.mods.cd); f.cdMax = f.cdS; if (!f.ground) f.airSk = 1; this.start(f, q.key); return true; }
    jump(f, k) { f.set('free'); f.vy = f.def.jump * k * T; f.ground = false; f.gs = null; f.padT = 0; const i = f.inp, sp = this.speed(f) * T; if (U.hyp(i.mx, i.mz) > 0.2) { f.vx = U.lerp(f.vx, i.mx * sp, 0.7); f.vz = U.lerp(f.vz, i.mz * sp, 0.7); } this.emit('jump', { f, x: f.x, y: f.y, z: f.z }); }
    dash(f) {
      const i = f.inp; f.dashes--;
      f.set('dash'); f.dashDir = U.hyp(i.mx, i.mz) > 0.2 ? SF.M.atan2(i.mx, i.mz) : f.dir; f.dir = f.dashDir; f.padT = 0; f.dodged = 0;
      this.emit('dash', { f, x: f.x, y: f.y, z: f.z, dir: f.dir });
    }
    sDash(f) {
      const k = f.sf < 3 ? 1 : 1 - (f.sf - 3) / 16, v = DASH * k * T * (f.slowT > 0 ? 0.7 : 1);
      f.vx = SF.M.sin(f.dashDir) * v; f.vz = SF.M.cos(f.dashDir) * v;
      if (f.sf >= 9 && f.buf.jump) { f.set('free'); return this.actions(f, 1); }
      if (f.sf >= 14) { f.set('free'); f.vx *= 0.6; f.vz *= 0.6; }
    }
    aim(f, range) {
      const i = f.inp, mag = U.hyp(i.mx, i.mz), want = mag > 0.25 ? SF.M.atan2(i.mx, i.mz) : f.dir;
      let b = null, bs = 1e9;
      for (const o of this.foes(f)) {
        if (!this.seen(f, o)) continue;
        const dx = o.x - f.x, dz = o.z - f.z, d = U.hyp(dx, dz); if (d > range || Math.abs(o.y - f.y) > 3.2) continue;
        const da = Math.abs(U.wrap(SF.M.atan2(dx, dz) - want));
        if (mag > 0.25 && da > 1.25 && d > 1.4) continue; if (da > 2.0 && d > 2.8) continue;
        const s = d + da * (mag > 0.25 ? 3 : 1.4); if (s < bs) { bs = s; b = o; }
      }
      if (b) f.dir = SF.M.atan2(b.x - f.x, b.z - f.z); else if (mag > 0.25) f.dir = want;
      f.aimT = b; return b;
    }
    start(f, key, def) {
      const m = def || f.def.m[key], prev = f.mvd, pf = f.mf;
      f.beat = 0; if (prev && prev.beat && pf >= prev.beat[0] && pf <= prev.beat[1] && f.press >= 7) f.beat = 1; f.press = 0;
      f.set('move'); f.lg = 0; f.lie = this.lie = key === 'gu' || (m.fin && m.combo) ? LIE.last : /^a[\dar]$/.test(key) ? LIE.basic : LIE.skill; f.mvd = m; f.mv = key; f.mf = 0; f.hs = new Set(); f.hs2 = new Set(); f.mvHit = 0; f.landed = 0; f.shocked = 0; if (m.hits.length || m.combo || key === 'ul' || m.fin || m.grab) { if (this.rules.dark && f.hidden > 1) f.amb = SF.DARK.win; f.exposeT = this.rules.dark ? SF.DARK.show : 50; if (f.cloakT) this.emit('uncloak', { f, x: f.x, y: f.y + 0.9, z: f.z }); f.cloakT = 0; if (f.first) f.first = 50; } else if (this.rules.dark) f.exposeT = Math.max(f.exposeT, 110);
      if (f.beat) this.emit('beat', { f, x: f.x, y: f.y, z: f.z });
      const rg = key === 'sk' || key === 'as' ? Math.max(f.def.sklRange, 3) + 1 : key === 'ul' ? f.def.ultRange + 1 : f.def.range + 2;
      this.aim(f, rg);
      // 場外的回場招式一定照搖桿方向出，不會被敵人吸走
      if (m.recover && U.hyp(f.inp.mx, f.inp.mz) > 0.25 && this.ter.ground(f.x, f.z, f.y + 0.5, 0) < -20) f.dir = SF.M.atan2(f.inp.mx, f.inp.mz);
      if (m.start) m.start(this, f);
      this.emit('move', { f, mv: key, m });
      if (m.cue) this.emit('cue', { f, lvl: m.cue, mv: key });
    }
    sMove(f) {
      const m = f.mvd, fr = ++f.mf, w = this;
      if (m.ev && m.ev[fr]) m.ev[fr](w, f);
      if (f.mvd !== m) return;
      if (m.tick) m.tick(w, f, fr);
      if (f.mvd !== m) return;
      let g = false;
      for (const [a, b, v] of m.go) if (fr >= a && fr <= b) {
        g = true; let s = v * T * f.mods.spd;
        // 近身時別穿過對手
        if (f.aimT && f.aimT.active() && v < 20 && v > 0 && U.hyp(f.aimT.x - f.x, f.aimT.z - f.z) < Math.max(f.r + f.aimT.r + 0.28, m.combo && !f.def.gun ? f.def.range * 0.56 : 0)) s *= 0.1;
        if (m.combo && f.ground && this.ter.ground(f.x + SF.M.sin(f.dir) * 0.75, f.z + SF.M.cos(f.dir) * 0.75, f.y + 0.3, 0) < -20) s = 0; // 連段踏步不會把自己帶下懸崖
        if (m.ghost && this.ter.ground(f.x, f.z, f.y + 0.3, 0) > -20) { let ok = 0; for (let q = s; q < Math.max(s, v * T * (b - fr + 1)) + 0.1; q += s) if (this.ter.ground(f.x + SF.M.sin(f.dir) * (q + 0.4), f.z + SF.M.cos(f.dir) * (q + 0.4), f.y + 0.3, 0) > -20) { ok = 1; break; } if (!ok) s = 0; } // 前面整段都是空的就停在邊緣
        f.vx = SF.M.sin(f.dir) * s; f.vz = SF.M.cos(f.dir) * s;
      }
      if (!g && f.ground && m.combo && !m.fin && !m.root) { // 連段中只能慢慢走
        const i = f.inp, sp = this.speed(f) * T * 0.36; f.vx += (i.mx * sp - f.vx) * 0.26; f.vz += (i.mz * sp - f.vz) * 0.26;
      } else if (!g && f.ground && (m.root || m.fin)) { const k = f.gs && f.gs.slip ? 0.9 : 0.6; f.vx *= k; f.vz *= k; if (m.combo && !m.fin && U.hyp(f.inp.mx, f.inp.mz) > 0.3) f.dir = U.turn(f.dir, SF.M.atan2(f.inp.mx, f.inp.mz), 0.05); } else if (!g) { const k = f.ground ? (f.gs && f.gs.slip ? 0.965 : 0.76) : 0.96; f.vx *= k; f.vz *= k; if (!f.ground) { const i = f.inp; f.vx += i.mx * 0.0016; f.vz += i.mz * 0.0016; } }
      if (m.rise && fr === m.rise[0]) { f.vy = m.rise[1] * T; f.ground = false; f.gs = null; }
      if (m.hop && fr === m.hop[0]) { f.vy = m.hop[1] * T; f.ground = false; f.gs = null; }
      if (m.dive && fr >= m.dive[0] && !f.ground) { f.vy = Math.min(f.vy, m.dive[1] * T); f.vx *= 0.97; f.vz *= 0.97; }
      if (m.shock === fr) this.emit('slam', { x: f.x + SF.M.sin(f.dir) * 0.9, y: f.y, z: f.z + SF.M.cos(f.dir) * 0.9, r: 1.8, f });
      for (const s of m.sw) if (s.f === fr) this.emit('swing', { f, s });
      let n = 0;
      for (const h of m.hits) {
        n++;
        if (fr < h.f0 || fr > h.f1 || (h.hold && f.landed)) continue;
        const set = h.same ? f.hs : h.f0 > (m.hits[0].f1 || 0) ? f.hs2 : f.hs, k = f.size;
        const hit = f.beat ? Object.assign({}, h, { dmg: h.dmg * 1.22, kb: h.kb * 1.1, lvl: Math.max(2, h.lvl) }) : h;
        if (h.R) { const q = h.arc > 200 ? 0 : h.R * 0.5 * k; this.hitArea(f, f.x + SF.M.sin(f.dir) * q, f.y + 0.9 * k, f.z + SF.M.cos(f.dir) * q, (h.arc > 200 ? h.R : h.R * 0.55) * k, hit, set); }
        else this.hitArea(f, f.x + SF.M.sin(f.dir) * h.x * k, f.y + h.y * k, f.z + SF.M.cos(f.dir) * h.x * k, h.r * k, hit, set);
        if (f.mvd !== m) return;
      }
      if (m.pounce && fr >= m.pounce[0] && fr <= m.pounce[1]) for (const o of this.foes(f)) {
        if (o.isInv() || !seg(o, f.x + SF.M.sin(f.dir) * 0.6, f.y + 0.8, f.z + SF.M.cos(f.dir) * 0.6, 0.85)) continue;
        if (o.state === 'dash' && this.dodge(o)) continue;
        return this.seize(f, o, 'flip');
      }
      if (m.grab && fr >= m.grab[0] && fr <= m.grab[1]) for (const o of this.foes(f)) {
        if (o.isInv() || !seg(o, f.x + SF.M.sin(f.dir) * 0.9, f.y + 0.9, f.z + SF.M.cos(f.dir) * 0.9, m.grab[2] - 0.7)) continue;
        if (o.state === 'dash' && this.dodge(o)) continue;
        return this.seize(f, o, 'slam');
      }
      if (m.jc && f.mvHit && fr > f.mvHit + 3 && fr < m.dur - 4 && f.ground && f.buf.jump) { this.take(f, 'jump'); this.jump(f, 1.04); return; } // 挑飛之後可以跳起來追
      const dur = m.whiff || m.dur;
      if (fr >= (m.whiff ? dur : m.cancel)) { if (this.actions(f, 0)) return; }
      else if (f.mvHit && fr > f.mvHit + 2 && m.combo && !m.fin && (f.buf.skl || f.buf.ult)) { f.buf.dash = f.buf.jump = 0; if (this.actions(f, 1)) return; }
      if (fr >= dur) { f.set('free'); }
    }
    sHurt(f) { const k = f.gs && f.gs.slip ? 0.965 : 0.86; f.vx *= k; f.vz *= k; if (f.sf >= f.stunT) { f.set('free'); f.jugT = 12; this.regain(f); } }
    sLaunch(f) {
      f.vx *= 0.988; f.vz *= 0.988;
      // 在空中被往下打：停頓一結束就能按跳躍救自己，停頓期間先按也算。這一跳只能逃，落地前不能反擊；它不算二段跳，二段跳還在（隔 14 格才接受，連按才不會一口氣用光）；在場外時技能會補回來，讓人回得去
      if (f.spk && f.buf.jump && f.sf >= 2) { this.take(f, 'jump'); f.spk = f.prot = f.up = 0; f.vx *= 0.35; f.vz *= 0.35; f.jumps = Math.max(f.jumps, 1); f.airSk = 0; f.airAtk = 1; f.airGap = 0; f.esc = 14; f.jugT = 12; f.inv = Math.max(f.inv, 12); this.jump(f, 1); this.emit('djump', { x: f.x, y: f.y, z: f.z, tech: 1, f }); return; }
      const over = this.ter.ground(f.x, f.z, f.y + 0.5, 0) > -20;
      if (f.sf >= (over ? f.stunT : Math.min(f.stunT, f.airStun || 40))) { f.set('free'); f.jugT = 12; this.regain(f); }
    }
    // 躺著時比較難打中，但只要被打中就會被拉起來繼續挨打（命中率在 LIE）
    // 攻擊＝原地起身反擊；推方向＝朝那邊翻滾站起；閃避＝往面前翻滾；其他鍵＝原地站起
    sDown(f) {
      f.vx *= 0.8; f.vz *= 0.8; const b = f.buf, i = f.inp, mag = U.hyp(i.mx, i.mz); if (f.jugT > 0) f.jugT--; else f.jug = 0; if (mag < 0.3) f.neu = 1; if (f.sf < LIE.safe) return;
      if (f.dummy) { if (f.sf > 24) this.rise(f); return; }
      if (b.atk && !f.peace) { this.take(f, 'atk'); this.take(f, 'dash'); this.start(f, 'gu'); return; }
      if ((mag > 0.45 && (f.neu || f.sf > 26)) || b.dash) { b.dash = 0; return this.roll(f, mag > 0.3 ? SF.M.atan2(i.mx, i.mz) : f.dir); } // 倒地前就一直推著方向的，多等一下才翻，留時間讓人選反擊
      if (b.jump || b.dash || b.skl || b.item || f.sf > 270) { b.jump = b.dash = b.skl = b.item = 0; this.rise(f); }
    }
    sSwirl(f) { if (!f.by || f.by.mv !== 'ul' || f.by.state !== 'move' || f.sf > 110) { f.by = null; f.set('launch'); f.stunT = 14; } }
    // 翻滾站起：全程打不到也不傷人，速度慢慢降到跑步速度，翻完直接接著跑
    roll(f, a) { f.set('roll'); f.dir = f.pdir = f.dashDir = a; f.jug = f.jugT = 0; this.emit('roll', { f, x: f.x, y: f.y, z: f.z, dir: a }); }
    sRoll(f) {
      const sp = Math.max(this.speed(f), f.def.spd * 0.6) * T, u = f.sf / ROLL.n, v = sp * U.lerp(ROLL.k, 1, U.sat(u * 1.25)), s = SF.M.sin(f.dir), c = SF.M.cos(f.dir);
      const edge = f.ground && this.ter.ground(f.x + s * 0.75, f.z + c * 0.75, f.y + 0.3, 0) < -20; // 不會自己滾下懸崖
      f.vx = edge ? 0 : s * v; f.vz = edge ? 0 : c * v; if (f.sf >= ROLL.n || (!f.ground && f.sf > 4)) f.set('free');
    }
    rise(f) { f.set('getup'); f.inv = Math.max(f.inv, 22); }
    sGetup(f) { f.vx *= 0.8; f.vz *= 0.8; if (f.sf >= 12) { f.set('free'); f.jug = 0; } }
    sLedge(f) {
      const l = f.ledge;
      if (!l.s.on) { f.set('free'); f.ledge = null; return; }
      l.x += l.s.vx; l.z += l.s.vz; l.y = l.s.topAt(l.x, l.z);
      f.x = l.x + l.nx * (f.r + 0.05); f.z = l.z + l.nz * (f.r + 0.05); f.y = l.y - 1.25 * f.size; f.vx = f.vy = f.vz = 0; f.dir = SF.M.atan2(-l.nx, -l.nz);
      const i = f.inp, away = i.mx * l.nx + i.mz * l.nz;
      if (f.sf < 8) return;
      if (f.buf.jump || f.buf.atk || f.buf.dash || away < -0.35 || f.sf > 170) {
        const atk = f.buf.atk; for (const k of ['jump', 'dash', 'atk']) this.take(f, k); f.set('climb'); f.cl = Object.assign({ l, atk: atk > 0 }, this.perch(l, f)); f.ledge = null; f.ledgeN++;
        this.emit('climb', { f, x: l.x, y: l.y, z: l.z });
      } else if (away > 0.8 && f.sf > 16) { f.set('free'); f.ledge = null; f.ledgeN += 2; }
    }
    // 爬上去要站在哪裡：緊貼邊緣若有箱子、欄杆或另一層檯面，就站到上面、往旁邊讓一點，或從欄杆上面翻過去，不能爬進它裡面
    perch(l, f) {
      const ter = this.ter, y = l.y + 0.02, at = (q, k) => [l.x - l.nx * q - l.nz * k, l.z - l.nz * q + l.nx * k], ok = (q, k) => { const [x, z] = at(q, k); return !ter.within(x, y, z, f.h) && ter.ground(x, z, y, 0) > l.y - 0.7; };
      if (ok(0.55, 0)) return { q: 0.55, k: 0, up: 0, hop: 0 };
      { const [x, z] = at(0.55, 0), b = ter.within(x, y, z, f.h); if (b && b.walk && !b.hot && b.topAt(x, z) - l.y < 1.6 && !ter.within(x, b.topAt(x, z) + 0.02, z, f.h, 0)) return { q: 0.55, k: 0, up: b.topAt(x, z) - l.y, hop: 0 }; }
      for (const k of [0.4, -0.4, 0.8, -0.8, 1.2, -1.2]) if (ok(0.55, k)) return { q: 0.55, k, up: 0, hop: 0 };
      for (const q of [0.85, 1.2, 1.6, 2.1]) if (ok(q, 0)) return { q, k: 0, up: 0, hop: 0.9 };
      return { q: 0.55, k: 0, up: 0, hop: 0 };
    }
    // 爬上邊緣：先把身體撐上來，再跨進去；中途按攻擊也會接反擊
    sClimb(f) {
      const c = f.cl, l = c.l; if (!l.s.on) { f.set('free'); f.cl = null; return; }
      l.x += l.s.vx; l.z += l.s.vz; l.y = l.s.topAt(l.x, l.z); if (f.buf.atk) c.atk = this.take(f, 'atk');
      const u = f.sf / CLIMB, up = U.smooth(U.sat(u / 0.66)), q = U.lerp(f.r + 0.05, -c.q, U.smooth(U.sat((u - 0.4) / 0.6)));
      const k = c.k * up; f.x = l.x + l.nx * q - l.nz * k; f.z = l.z + l.nz * q + l.nx * k; f.y = U.lerp(l.y - 1.25 * f.size, l.y + c.up + 0.02, up) + (c.hop ? c.hop * U.smooth(U.sat(u / 0.4)) * (1 - U.sat((u - 0.8) / 0.2)) : 0); f.vx = f.vy = f.vz = 0; f.dir = SF.M.atan2(-l.nx, -l.nz);
      if (f.sf < CLIMB) return;
      f.set('free'); f.cl = null; f.ground = true; f.gs = l.s; f.inv = Math.max(f.inv, 6); if (c.atk && !f.peace) { this.start(f, 'gu'); f.lg = 1; f.lie = LIE.last; }
    }
    sTrap(f) {
      f.vx *= 0.9; f.vz *= 0.9; const g = this.ter.ground(f.x, f.z, f.y, 0.1), base = g > -20 ? g : f.y - 1; f.vy = (base + 1.1 - f.y) * 0.05;
      for (const k of KEYS) if (f.buf[k] === 9) { f.stunT -= 2.4; f.buf[k] = 0; }
      if (f.sf >= f.stunT) { this.emit('pop', { x: f.x, y: f.y + 0.8, z: f.z, r: 1 }); f.set('free'); this.regain(f); f.inv = 10; }
    }
    sHeld(f) { if (!f.held || f.held.grab !== f || f.held.state !== 'throw') { f.held = null; f.set('launch'); f.stunT = 14; } }
    // 被抓著的人如果會被塞進牆裡，就貼回抓他的人身上
    near(o, f) { if (this.ter.within(o.x, o.y, o.z, o.h, AIR)) { o.x = f.x; o.z = f.z; if (this.ter.within(o.x, o.y, o.z, o.h, AIR)) o.y = f.y; } }
    seize(f, o, kind) {
      f.set('throw'); f.st.fall = 0; f.throwK = kind; f.grab = o; o.set('held'); o.held = f; o.vx = o.vy = o.vz = 0; f.exposeT = o.exposeT = 60;
      f.hitstop = o.hitstop = 8; this.emit('grab', { f, o, x: o.x, y: o.y + 0.8, z: o.z });
    }
    sThrow(f) {
      const o = f.grab, s = f.sf, i = f.inp;
      if (!o || o.held !== f) { f.set('free'); return; }
      const rel = (h, dir, dmg) => { o.held = null; f.grab = null; o.set('free'); this.applyHit(o, Object.assign({ ignoreInv: 1 }, h), { x: o.x - SF.M.sin(dir) * 2, z: o.z - SF.M.cos(dir) * 2 }, f, f); };
      if (f.throwK === 'flip') {
        if (s === 1) f.vy = 6 * T, f.ground = false;
        f.vx *= 0.9; f.vz *= 0.9;
        const k = Math.min(1, s / 15), a = k * Math.PI; f.dirT = 0;
        const fx = SF.M.sin(f.dir), fz = SF.M.cos(f.dir);
        o.x = f.x + fx * SF.M.cos(a) * 1.0; o.z = f.z + fz * SF.M.cos(a) * 1.0; o.y = f.y + 0.4 + SF.M.sin(a) * 1.5; this.near(o, f);
        if (s >= 16) { const d = U.hyp(i.mx, i.mz) > 0.4 && f.human ? SF.M.atan2(i.mx, i.mz) : f.dir + Math.PI; rel({ dmg: 122, kb: 12.5, kbg: 10, ang: 34, lvl: 3, el: 'blunt' }, d); f.set('free'); f.landLag = 14; f.vy = 4 * T; }
      } else {
        const fx = SF.M.sin(f.dir), fz = SF.M.cos(f.dir);
        if (s === 12) { f.vy = 17.5 * T; f.ground = false; this.emit('jump', { f, x: f.x, y: f.y, z: f.z, big: 1 }); }
        f.vx = i.mx * 3.2 * T; f.vz = i.mz * 3.2 * T;
        if (s >= 40) f.vy = -30 * T;
        // 摔到場外：兩個人在半空扭打，看誰被壓在下面。壓在下面的先掉出去（SF.DROP 是對手在下面的機率）
        const off = s >= 40 && f.y < -0.4 && this.ter.ground(f.x, f.z, f.y + 0.5, 0) < -20; if (off && !f.st.fall) { f.st.fall = this.rng() < SF.DROP ? 1 : 2; f.st.fy = f.y; this.emit('tumble', { f, o, win: f.st.fall === 1, x: f.x, y: f.y, z: f.z }); }
        if (off) f.vy = -17 * T; const un = f.st.fall === 1 ? U.smooth(U.sat((f.st.fy - f.y) / 1.6)) : 0;
        o.x = f.x + fx * 0.35; o.z = f.z + fz * 0.35; o.y = f.y + (s < 12 ? 0.5 : 0.9 - un * 1.9); o.dir = f.dir; this.near(o, f);
        if (s > 41 && f.ground) {
          rel({ dmg: 315, kb: 12, kbg: 9, ang: 62, lvl: 4, el: 'thorn' }, f.dir);
          this.blast(f, f.x, f.y + 0.3, f.z, 3.3, { dmg: 105, kb: 11, kbg: 7, ang: 52, lvl: 3, el: 'thorn', quake: 2 }, { kind: 'quake', big: 1 }, new Set([o])); f.set('free'); f.landLag = 16;
        } else if (f.y < -4) {
          const win = f.st.fall === 1; rel({ dmg: 160, kb: 9, kbg: 4, ang: -60, lvl: 3, el: 'thorn' }, f.dir); f.set('free'); f.st.fall = 0;
          if (win) { f.vy = -9 * T; f.hitstop = 5; if (o.active()) { o.hitstop = 5; o.vy = -0.6; o.vx *= 0.3; o.vz *= 0.3; o.spk = 0; o.stunT = o.airStun = 60; } } else f.vy = -30 * T;
        }
      }
    }
    sSpawn(f) {
      // 地板可能正在升降、移動或剛好碎掉：每一步都重新找腳下的地面，不能只記出發時的高度
      const g = this.ter.top(f.x, f.z), s = this.ter.gs; if (g > -5 && s && !s.hot) { f.spawnY = g; f.x += s.vx; f.z += s.vz; } else { const n = this.nearestGround(f.x, f.z, f.spawnY, 14); if (n) { f.x = n.x; f.z = n.z; f.spawnY = n.y; } }
      f.y = Math.max(f.spawnY, f.y - 0.42); if (f.y <= f.spawnY) { f.y = f.spawnY; f.set('free'); f.ground = true; f.gs = this.ter.ground(f.x, f.z, f.y, 0.1) > -5 ? this.ter.gs : null; f.inv = 100; f.landLag = 6; this.emit('land', { f, x: f.x, y: f.y, z: f.z, v: 20, spawn: 1 }); }
    }
    tickDead(f) {
      if (f.hitstop > 0) { f.hitstop--; return; }
      f.sf++;
      if (f.fly) { f.x += f.vx; f.y += f.vy; f.z += f.vz; f.vy -= G * 0.35; }
      if (f.sf === 1 || !f.waiting) return;
      if (--f.respawnT <= 0) this.respawn(f);
    }
    respawn(f) {
      if (this.rules.onSpawn) this.rules.onSpawn(f);
      let b = null, bs = -1e9;
      const own = this.rules.spawn && this.rules.spawn(f, 1); for (const s of own ? [own] : this.stage.spawns) {
        const g = this.ter.top(s[0], s[1]); if (g < -5) continue; let m = 99, pal = 0;
        for (const o of this.fighters) if (o !== f && o.active()) { const d = U.hyp(o.x - s[0], o.z - s[1]); if (f.foe(o)) m = Math.min(m, d); else pal += d * 0.1; }
        const sc = Math.min(m, 14) - pal + this.rng() * 2; if (sc > bs) { bs = sc; b = [s[0], s[1], g]; }
      }
      const item = null; f.hp = f.hpMax; f.clear(); f.item = item; f.set('spawn'); f.charm = f.mods.charm; f.x = f.px = b[0]; f.z = f.pz = b[1]; f.spawnY = b[2]; f.y = f.py = b[2] + 14; f.vx = f.vy = f.vz = 0; f.dashes = f.dashMax; f.cdS = 0; f.dir = SF.M.atan2(-f.x, -f.z);
      this.emit('respawn', { f, x: b[0], y: b[2], z: b[1] });
    }

    /* ---------- 物理 ---------- */
    // 擊中停頓時人不動，但腳下的平台還在動：跟著平台走，不然升上來的鍛台會穿過身體，人就掉到下面
    carry(f) { if (!f.ground && f.state !== 'ledge' && f.state !== 'climb') { const q = this.ter.within(f.x, f.y, f.z, f.h, AIR); if (q && q.vy > 0) f.y = q.topAt(f.x, f.z); return; } const s = f.gs; if (!f.ground || !s || !s.on || !(s.vx || s.vy || s.vz || s.om) || f.state === 'dead') return; SF.ride(f, s, 0); if (s.inside(f.x, f.z, 0.1)) f.y = s.topAt(f.x, f.z); }
    // 被抓著轉、被交換位置或平台移動時，可能一放開人就在牆裡：矮的站上去，不然找最近的空位
    unstick(f, st) {
      const ter = this.ter, s = ter.within(f.x, f.y, f.z, f.h, st); if (!s) return; const t = s.topAt(f.x, f.z), up = s.walk && !s.hot && !ter.within(f.x, t + 0.02, f.z, f.h, 0); if (up && t - f.y < 1.2) { f.y = t; return; }
      for (let d = 0.25; d < 3.6; d += 0.25) { let b = null, bs = 1e9; for (let i = 0; i < 16; i++) { const a = (i * Math.PI) / 8, x = f.x + SF.M.cos(a) * d, z = f.z + SF.M.sin(a) * d; if (ter.within(x, f.y, z, f.h, st) || ter.ground(x, z, f.y, 0, STP) < -20) continue; const q = U.hyp(x, z); if (q < bs) { bs = q; b = [x, z]; } } if (b) { f.x = b[0]; f.z = b[1]; return; } }
      if (up) f.y = t;
    }
    physics(f) {
      const ter = this.ter, m = f.mvd;
      if (f.zip) {
        const z = f.zip, dx = z.x - f.x, dy = z.y - f.y, dz = z.z - f.z, d = Math.sqrt(dx * dx + dy * dy + dz * dz), s = Math.min(d, z.sp || 0.52);
        if (--z.t <= 0 || d < 0.5) { f.zip = null; f.vx *= 0.3; f.vz *= 0.3; f.vy = 4 * T; f.airSk = 0; } else { f.vx = (dx / d) * s; f.vy = (dy / d) * s; f.vz = (dz / d) * s; f.ground = false; }
      }
      if (f.gv) { // 重力翻轉（只有在重力圈裡才會一直續）：往那個方向掉，往反方向推搖桿可以抵抗
        const g = f.gv, k = Math.min(1, ++g.n / 20) * Math.min(1, g.t / 14); if (g.y) { const b = Math.max(ter.ground(f.x, f.z, f.y, 0), -3); f.ground = false; f.gs = null; if (g.t > 13) f.vy = U.lerp(f.vy, U.clamp((b + 3.6 - f.y) * 0.07, -0.05, 0.09), 0.25) + G * 1.05; } else { g.k = SF.FLIP.push * k; f.pushx += g.x * g.k; f.pushz += g.z * g.k; }
        if (--g.t <= 0 || f.state === 'ledge') f.gv = null;
      }
      if (f.ground && f.gs) { if (!f.gs.on) f.ground = false; else { SF.ride(f, f.gs, 1); if (f.gs.om) f.dir = U.wrap(f.dir + f.gs.om); } }
      // 一格走很遠時分成幾小段，每一段都推出牆外；推完身體中心還在牆裡，就退回上一個好的位置。
      // 腳步能跨上去的高度，在空中要跟下面「落地」用的一樣（AIR），不然差一點點的檯面會既不擋人也不接人，人就穿下去了
      const st = f.ground ? undefined : AIR; if (!f.zip && ter.within(f.x, f.y, f.z, f.h, st)) this.unstick(f, st);
      const tx = f.vx + f.pushx * T, tz = f.vz + f.pushz * T, cut = Math.max(1, Math.ceil(Math.max(Math.abs(tx), Math.abs(tz)) / 0.28)); let h = null;
      for (let i = 0; i < cut; i++) {
        const x0 = f.x, z0 = f.z; f.x += tx / cut; f.z += tz / cut; h = ter.push(f, f.r, f.h, st) || h;
        if (!f.zip && ter.within(f.x, f.y, f.z, f.h, st)) { f.x = x0; f.z = z0; f.vx *= 0.3; f.vz *= 0.3; break; }
      }
      if (h && f.state === 'launch') this.wall(f, h); if (h && f.gv && f.gv.k) this.pin(f, h);
      if (f.ground) {
        const g = ter.ground(f.x, f.z, f.y, 0.1);
        if (g > f.y - 0.5) { f.y = g; f.vy = 0; f.gs = ter.gs; }
        else { f.ground = false; f.gs = null; f.jumps = Math.max(f.jumps, 1 + f.mods.jumps); if (f.vy > 0) f.vy = 0; }
      }
      if (!f.ground) {
        let g = G;
        if (f.zip) g = 0; else if (f.state === 'trap') g = 0; else if (m && m.glide) { g *= 0.4; f.vy = Math.max(f.vy, -1.7 * T); const i = f.inp, sp = this.speed(f) * T * 0.8; f.vx += (i.mx * sp - f.vx) * 0.08; f.vz += (i.mz * sp - f.vz) * 0.08; } else if (m && m.float) g *= 0.28; else if (f.vy < 0) g *= f.airAtk && !this.rules.airMulti ? 1.3 : 1.12;
        if (this.rules.grav && !(m && m.dive) && f.state !== 'throw') g *= this.rules.grav;
        if (f.state === 'throw' && f.throwK === 'slam' && f.sf > 26 && f.sf < 40) g *= 0.2;
        f.vy = Math.max(f.vy - g, -0.62); const oy = f.y; f.y += f.vy;
        if (f.vy > 0 && !f.zip) { const c = ter.ceil(f.x, f.z, oy + f.h, f.y + f.h); if (c < Infinity) { f.y = c - f.h; f.vy = 0; } }
        else if (f.vy < 0) { const c = ter.cap(f, oy, f.y); if (c) { f.y = c.y; f.vy = -0.02; f.vx = c.nx * 0.1; f.vz = c.nz * 0.1; } }
        if (f.vy <= 0) {
          const gy = ter.ground(f.x, f.z, oy, 0.1, AIR);
          if (f.y <= gy) { f.y = gy; this.land(f, ter.gs); }
          else if (f.y < (this.stage.hang || 2) && f.state !== 'throw' && f.state !== 'trap' && f.state !== 'dash' && f.ledgeN < 4 && !(f.zip && f.zip.ride) && (f.state !== 'launch' || f.sf > 22)) {
            const l = ter.ledge(f);
            if (l && !(m && m.dive && f.mf < 60)) {
              f.set('ledge'); f.ledge = l; f.hang = f.ledgeN ? 16 : 100; f.jumps = 1; f.airSk = 0; f.airAtk = 0; f.zip = null; f.vx = f.vy = f.vz = 0;
              this.emit('ledge', { f, x: l.x, y: l.y, z: l.z });
            }
          }
        }
      }
      if (f.ground && f.state !== 'trap' && f.state !== 'throw') for (const p of this.pads) if (p.cd <= 0 && U.hyp(p.x - f.x, p.z - f.z) < p.r && f.y < ter.top(p.x, p.z) + 0.3 && (f.state === 'free' || f.state === 'dash' || f.state === 'launch' || f.state === 'hurt')) {
        if (f.state !== 'free') f.set('free'); f.vx = p.vx * T; f.vy = p.vy * T; f.vz = p.vz * T; f.ground = false; f.gs = null; f.padT = 34; f.jumps = 1 + f.mods.jumps; f.airAtk = f.airSk = 0; p.cd = 24; f.dir = SF.M.atan2(p.vx, p.vz);
        this.emit('pad', { x: p.x, y: f.y, z: p.z, f });
      }
      if (f.y < this.stage.killY && f.state !== 'dead') this.ringOut(f);
    }
    land(f, s) {
      const v = -f.vy * 60, m = f.mvd; f.ground = true; f.gs = s;
      if (s.hot) { f.ground = false; f.y += 0.05; this.lava(f, s); return; }
      if (this.fallHurt(f, v)) return;
      if (s.bounce && f.state !== 'launch') { f.ground = false; f.vy = s.bounce * T; f.jumps = 1 + f.mods.jumps; f.airAtk = f.airSk = 0; if (f.state === 'move' && m.dive) f.set('free'); this.emit('bounce', { x: f.x, y: f.y, z: f.z, s }); return; }
      f.vy = 0; f.jumps = 1 + f.mods.jumps + (f.sodaT > 0 ? 1 : 0); f.airAtk = f.airSk = f.esc = 0; f.floatT = f.def.float || 0; f.ledgeN = 0; f.padT = 0;
      if (f.state === 'launch') {
        f.spk = 0;
        const sp = U.hyp(f.vx, f.vz) * 60;
        this.emit('land', { f, x: f.x, y: f.y, z: f.z, v: 16, tumble: 1 }); if (v > 11) this.quake(f.x, f.z, 0.6, 1);
        if (v > 13 && !f.bounced) { f.bounced = 1; f.ground = false; f.vy = v * 0.36 * T; f.vx *= 0.7; f.vz *= 0.7; return; }
        if (!f.big) { f.set('free'); f.landLag = 4; f.jugT = 10; return; } // 輕輕被彈起來的，落地就能再打
        f.set('down'); f.prot = 0; f.up = 0; f.neu = 0; for (const k of KEYS) f.buf[k] = 0; f.vx *= 0.75; f.vz *= 0.75; return;
      }
      if (m) {
        if (m.landShock && !f.shocked && f.mf >= (m.dive ? m.dive[0] : 0)) {
          f.shocked = 1; f.landed = 1; const L = m.landShock; this.emit('slam', { x: f.x, y: f.y, z: f.z, r: L.r, f });
          this.hitArea(f, f.x, f.y + 0.4, f.z, L.r * f.size, Object.assign({ lvl: 2, kbg: 4, el: 'blunt' }, L), f.hs); if (L.quake) this.quake(f.x, f.z, L.r, L.quake);
          if (f.mvd === m) { f.set('free'); f.landLag = m.land || 13; } return;
        }
        if (f.mv === 'aa' || (m.landEnd && f.mf > 8) || (m.pounce && f.mf > m.pounce[0] + 3)) { f.landed = 1; f.set('free'); f.landLag = m.landEnd || m.land || 6; }
      }
      if (v > 5) this.emit('land', { f, x: f.x, y: f.y, z: f.z, v });
    }
    lava(f, s) {
      if (f.state === 'dead') return;
      const g = this.nearestGround(f.x, f.z, f.y + 1, 5), dx = g ? g.x - f.x : 0, dz = g ? g.z - f.z : 0;
      this.emit('lava', { x: f.x, y: f.y, z: f.z });
      this.hurt(f, s.hot * (f.boss ? 0.4 : 1), f.lastHitBy, { el: 'fire', lvl: 2 }); if (f.state === 'dead') return;
      f.set('free'); f.vy = 13.5 * T; f.vx = dx * 1.5 * T; f.vz = dz * 1.5 * T; f.padT = 26; f.burnT = 60; f.burnBy = f.lastHitBy; f.ground = false; this.regain(f);
    }
    wall(f, h) {
      const vn = f.vx * h.nx + f.vz * h.nz, sp = -vn * 60; if (sp < 6.5) return;
      f.vx -= 1.5 * vn * h.nx; f.vz -= 1.5 * vn * h.nz; f.vx *= 0.65; f.vz *= 0.65; f.vy = Math.max(f.vy, 5.2 * T);
      if (f.splatT && this.t - f.splatT < 20) return; f.splatT = this.t;
      const by = f.lastHitBy, d = (26 + sp * 3.2) * (by ? by.mods.splat : 1) * (f.fallT > 0 ? SF.FLIP.splat : 1);
      this.emit('splat', { x: f.x - h.nx * f.r, y: f.y + 0.8, z: f.z - h.nz * f.r, nx: h.nx, nz: h.nz, f, by }); f.hitstop = 8; if (by) by.stat.splat++;
      if (h.s.hp) this.damageSolid(h.s, 90 + sp * 5);
      this.hurt(f, d, by, { el: 'blunt', lvl: 2, splat: 1 });
    }
    // 被側向的重力甩到牆上：剛撞上去的那一下才算，貼著牆不會一直扣
    pin(f, h) {
      const g = f.gv, sp = -(g.x * h.nx + g.z * h.nz) * g.k, fresh = this.t - (f.gvW || -99) > 20; f.gvW = this.t; if (sp < 3 || !fresh || f.isInv() || (f.splatT && this.t - f.splatT < 20)) return; f.splatT = this.t;
      const by = f.fallBy, d = 13 * sp * (by ? by.mods.dmg : 1) * f.mods.def; this.emit('splat', { x: f.x - h.nx * f.r, y: f.y + 0.8, z: f.z - h.nz * f.r, nx: h.nx, nz: h.nz, f, by }); if (by) by.stat.splat++; if (h.s.hp) this.damageSolid(h.s, 60);
      f.hitstop = 6; if (!this.hurt(f, d, by, { el: 'blunt', lvl: 2, splat: 1 }) && !f.armored() && (f.state === 'free' || f.state === 'move' || f.state === 'hurt')) { f.set('hurt'); f.stunT = 18; }
    }
    // 重力圈裡中招的人，短時間內從高處落地會摔傷；回傳是否因此被擊倒
    fallHurt(f, v) {
      if (!(f.fallT > 0) || v < 10 || f.isInv() || f.peace > 0) return false; const by = f.fallBy, d = Math.min(180, (v - 9) * 16) * (by ? by.mods.dmg : 1) * f.mods.def;
      this.emit('fallhurt', { f, by, d, x: f.x, y: f.y, z: f.z }); f.fallT = Math.min(f.fallT, 20); if (this.hurt(f, d, by, { el: 'blunt', lvl: 2 })) return true; if (!f.armored() && (f.state === 'free' || f.state === 'move')) { f.set('hurt'); f.stunT = 20; f.hitstop = 5; } return false;
    }
    bodies() {
      const F = this.fighters;
      for (let i = 0; i < F.length; i++) for (let j = i + 1; j < F.length; j++) {
        const a = F[i], b = F[j]; if (!a.active() || !b.active() || a.state === 'held' || b.state === 'held') continue;
        if (Math.abs(a.y - b.y) > 1.4) continue;
        const dx = b.x - a.x, dz = b.z - a.z, d = U.hyp(dx, dz), R = a.r + b.r; if (d >= R + 0.12) continue;
        // 被打飛的人撞到別人：連鎖撞擊
        for (const [p, q] of [[a, b], [b, a]]) if (p.state === 'launch' && p.lastHitBy && q !== p.lastHitBy && p.lastHitBy.team !== q.team && !q.isInv() && q.state !== 'down' && U.hyp(p.vx, p.vz) * 60 > 7 && !(p.chained && p.chained.has(q))) {
          (p.chained = p.chained || new Set()).add(q); const by = p.lastHitBy, sp = U.hyp(p.vx, p.vz) * 60;
          this.emit('chain', { x: (a.x + b.x) / 2, y: a.y + 0.9, z: (a.z + b.z) / 2, by }); by.stat.splat++;
          this.applyHit(q, { dmg: (22 + sp * 2.4) * by.mods.splat, kb: sp * 0.72, kbg: 2, ang: 34, lvl: 2, el: 'blunt', chain: 1 }, { x: p.x - p.vx, z: p.z - p.vz }, by, by); q.chained = new Set(p.chained).add(p); p.vx *= 0.4; p.vz *= 0.4; // 記住整串撞過誰，免得兩個人互撞撞不停
        }
        if (d >= R || a.state === 'dash' || b.state === 'dash' || a.state === 'roll' || b.state === 'roll' || (a.mvd && a.mvd.ghost) || (b.mvd && b.mvd.ghost)) continue;
        const k = ((R - d) * 0.4) / (d || 1), nx = d ? dx * k : 0.05, nz = d ? dz * k : 0.05, wa = b.weight / (a.weight + b.weight);
        const A = [a.x, a.z, b.x, b.z]; a.x -= nx * wa * 1.2; a.z -= nz * wa * 1.2; b.x += nx * (1 - wa) * 1.2; b.z += nz * (1 - wa) * 1.2; // 不能把別人擠進牆裡
        if (this.ter.within(a.x, a.y, a.z, a.h)) { a.x = A[0]; a.z = A[1]; } if (this.ter.within(b.x, b.y, b.z, b.h)) { b.x = A[2]; b.z = A[3]; }
      }
    }

    /* ---------- 命中 ---------- */
    swing(f) { this.emit('swing', { f, s: { f: 0, r: 1.9, a0: -40 + this.rng() * 30, a1: 40, tilt: this.rng() * 80 - 40, y: 0.9, thrust: 1 } }); }
    hitArea(f, x, y, z, r, hit, set) {
      let n = 0; set = set || new Set();
      // 扇形判定：跟地上畫出來的光線同一個形狀
      const R = hit.R ? hit.R * f.size : 0, half = R ? (hit.arc * Math.PI) / 360 : 0, sec = (o) => {
        if (o.y + o.h < f.y - (hit.lo || 0.4) || o.y > f.y + 1.9 * f.size) return false; const dx = o.x - f.x, dz = o.z - f.z, d = U.hyp(dx, dz); if (d > R + o.r * 0.85) return false;
        return d < o.r + f.r * 0.6 || hit.arc >= 360 || Math.abs(U.wrap(SF.M.atan2(dx, dz) - f.dir)) < half + SF.M.asin(Math.min(1, (o.r * 0.85) / d));
      };
      for (const o of this.fighters) {
        if (!o.active() || (f && !f.foe(o)) || set.has(o) || !(R ? sec(o) : seg(o, x, y, z, r))) continue;
        if (o.peace > 0 || (f && f.peace > 0)) continue;
        // 掩體：範圍攻擊會被高牆擋住
        if (hit.blast && this.ter.blocked(x, y, z, o.x, o.y + 0.9, o.z)) continue;
        set.add(o); const res = this.applyHit(o, hit, hit.blast ? { x, z } : f || { x, z }, f, f); if (res) n++;
      }
      for (const s of this.ter.solids) if (s.hp > 0 && s.on && !set.has(s)) { const q = s.sdf(x, z, { d: 0, nx: 0, nz: 0 }); if (q.d < r && s.y1 > y - r && s.y0 < y + r) { set.add(s); this.damageSolid(s, hit.dmg * 1.1, f); } }
      if (f && !hit.soft) for (const p of this.props) if (p.hitable && !p.gone && p.age > 14 && !set.has(p) && U.hyp(p.x - x, p.z - z) < r + p.r && Math.abs(p.y + 0.6 - y) < r + 0.8) { set.add(p); this.hitProp(p, hit.dmg, f, hit.blast ? 9 : 5); }
      if (hit.gust && f) for (const p of this.projs) if (p.owner !== f && p.owner.team !== f.team && !p.gone && !p.ground && U.hyp(p.x - f.x, p.z - f.z) < hit.R && Math.abs(U.wrap(SF.M.atan2(p.x - f.x, p.z - f.z) - f.dir)) < 0.8) { p.owner = f; p.dirx = SF.M.sin(f.dir); p.dirz = SF.M.cos(f.dir); p.life = Math.max(p.life, 24); p.hs = new Set(); }
      if (f) for (const p of this.projs) if ((p.batable || p.kind === 'bubble') && !p.gone && !set.has(p) && (p.age > 8 || p.owner !== f)) {
        const dx = p.x - x, dy = p.y - y, dz = p.z - z; if (dx * dx + dy * dy + dz * dz > (r + p.r) * (r + p.r) || hit.blast) continue;
        set.add(p); if (p.kind === 'bubble') { if (p.owner.team !== f.team) { p.life = 0; this.emit('pop', { x: p.x, y: p.y, z: p.z, r: p.r }); } continue; }
        p.owner = f; p.dirx = SF.M.sin(f.dir); p.dirz = SF.M.cos(f.dir); p.sp = 15; p.vy = 0; p.life = Math.min(p.life, 50); p.hs = new Set(); p.seek = 0.03; if (p.boom && !p.batted) { p.boom = Object.assign({}, p.boom, { dmg: p.boom.dmg * 1.2 }); p.batted = 1; }
        f.hitstop = 4; this.emit('bat', { x: p.x, y: p.y, z: p.z, f }); f.mvHit = f.mvHit || f.mf;
      }
      if (hit.quake) { if (R && hit.arc < 200) this.quake(f.x + SF.M.sin(f.dir) * R * 0.85, f.z + SF.M.cos(f.dir) * R * 0.85, 0.7, hit.quake); else this.quake(x, z, r, hit.quake); } // 揮擊只敲裂前方，不敲自己腳下
      if (hit.dmg > 40 || hit.el === 'fire') for (const b of this.bushes) if (b.on && U.hyp(b.x - x, b.z - z) < r + 0.2 && (hit.el === 'fire' || hit.lvl >= 3)) { b.on = false; b.back = 720; this.emit('bush', { b, fire: hit.el === 'fire' }); }
      return n;
    }
    quake(x, z, r, n) { if (this.stage.crackAt) this.stage.crackAt(this, x, z, r, n); }
    blast(f, x, y, z, r, hit, fx, set) { this.emit('blast', Object.assign({ x, y, z, r, el: hit.el, lvl: hit.lvl }, fx)); return this.hitArea(f, x, y, z, r, Object.assign({ blast: 1, lvl: 3, kbg: 6 }, hit), set); }
    damageSolid(s, d, by) {
      s.hp -= d; this.emit('crackS', { s });
      if (s.hp <= 0) { s.on = false; this.emit('smash', { s, x: s.x, y: (s.y0 + s.y1) / 2, z: s.z }); if (s.drop && this.itemsOn && this.rng() < s.drop && this.items.length < 6) this.dropItem(s.x, Math.max(0, s.y0) + 1.2, s.z); s.deadAt = this.t; }
    }
    dodge(o) {
      if (o.sf > 9) return false; // 只有起步那一瞬間躲得掉
      if (o.sf <= 7 && o.perfCd <= 0) {
        o.perfCd = 100; o.empower = 150; o.dashes = Math.min(o.dashMax, o.dashes + 1); o.ult = Math.min(100, o.ult + 8); o.stat.perfect++;
        for (const q of this.foes(o)) if (U.hyp(q.x - o.x, q.z - o.z) < 9) q.wslow = 46;
        this.emit('perfect', { f: o, x: o.x, y: o.y + 0.8, z: o.z });
      }
      return true;
    }
    applyHit(v, h, src, att, credit) {
      // 倒地後先站起來反擊的人贏：還躺著的、或比較晚才起身反擊的，一定被打中
      const first = h.gu && att && src === att && !att.lg && att.mv === 'gu' && (v.state === 'down' || (v.mv === 'gu' && v.state === 'move' && !v.lg && v.mf < att.mf)) && !(v.inv > 0 || v.haltT > 0);
      if ((v.isInv() && !h.ignoreInv && !first) || v.peace > 0 || (att && att.peace > 0 && !h.zone)) return null;
      if (credit && credit !== v && credit.team === v.team) credit = v.ffBy || credit.ffBy || null; // 被煙霧騙去打隊友，功勞算放煙的人
      if (h.tap && v.state === 'launch' && v.prot) return null; // 連射打不中已經被打飛的人，不然會一直停在半空中
      if (v.state === 'dash' && this.dodge(v)) return null;
      if (v.state === 'down' && !h.haz && !first) { const c = h.lie || this.lie || 1; if (c < 1 && this.rng() >= c) { this.emit('miss', { f: v, att, x: v.x, y: v.y, z: v.z }); return null; } }
      let dmg = h.dmg, kb = h.kb + h.kbg * (1 - v.hp / v.hpMax), lvl = h.lvl || 1;
      let nx = v.x - src.x, nz = v.z - src.z, nd = U.hyp(nx, nz);
      if (att && src === att && !h.blast) { const k = 0.65; nx = (nd ? nx / nd : 0) * (1 - k) + SF.M.sin(att.dir) * k; nz = (nd ? nz / nd : 0) * (1 - k) + SF.M.cos(att.dir) * k; nd = U.hyp(nx, nz); }
      if (nd < 1e-4) { nx = SF.M.sin((att || v).dir); nz = SF.M.cos((att || v).dir); nd = 1; } nx /= nd; nz /= nd;
      let tag = '';
      if (att) {
        dmg *= att.mods.dmg; kb *= att.mods.kb;
        if (att.empower > 0 && !h.zone) { dmg *= 1.3; kb *= 1.1; att.empower = 0; lvl = Math.max(lvl, 2); tag = 'counter'; }
        if (att.amb > 0 && !h.zone) { const D = SF.DARK; att.amb = att.first = 0; const M = att.mods.dmg; dmg = Math.max(dmg, Math.min(dmg + U.clamp(dmg * D.mul, D.min * M, D.max * M), D.cap * M)); lvl = Math.max(lvl, 2); tag = 'amb'; }
        if (att.first > 0) { att.first = 0; dmg *= 1.4; lvl = Math.max(lvl, 2); tag = 'back'; }
        if (this.rules.kbOut) kb *= this.rules.kbOut(att);
        if (this.rules.dmgOut) dmg *= this.rules.dmgOut(att, v, h, src === att && !att.ground);
        if (att.def.back && !h.blast && src === att && SF.M.cos(att.dir - v.dir) > 0.45 && v.state !== 'launch') { dmg *= att.def.back; tag = tag || 'back'; }
        if (att.y > v.y + 0.9 && src === att) dmg *= 1.1;
      }
      if (src.y !== undefined ? v.y > src.y + 0.9 : v.y > 1.2) kb *= 1.18; // 站在高處更容易被打飛
      if (v.state === 'trap') { dmg *= 1.25; kb = kb * 1.25 + 3; lvl = Math.max(2, lvl); tag = 'burst'; this.emit('pop', { x: v.x, y: v.y + 0.8, z: v.z, r: 1 }); }
      const busy = v.state === 'hurt' || v.state === 'launch' || v.state === 'trap' || v.jugT > 0;
      v.jug = busy ? v.jug + (h.multi ? 0.12 : h.tap ? 0.3 : 1) : 1; v.jugT = 14;
      if (v.jug > 2) dmg *= Math.max(0.4, 1 - (v.jug - 2) * 0.085);
      dmg *= v.mods.def; if (v.domeT > 0) dmg *= 0.4;
      v.exposeT = this.rules.dark ? 100 : 60; v.cloakT = 0; if (att) att.exposeT = Math.max(att.exposeT, 50);
      if (v.charm > 0 && lvl >= 2 && !h.zone) { v.charm--; v.inv = 24; this.emit('charm', { f: v, x: v.x, y: v.y + 0.9, z: v.z }); if (att) att.hitstop = 8; v.hitstop = 8; return null; }
      // 舉盾：四面八方都擋下大部分傷害，彈一半回去
      if (v.shielding() && src && !h.haz) { const a = SF.M.atan2(src.x - v.x, src.z - v.z), as = SF.M.sin(a), ac = SF.M.cos(a); { this.emit('guard', { f: v, x: v.x + as * 0.9, y: v.y + 0.9, z: v.z + ac * 0.9, big: 1 }); v.st.block = (v.st.block || 0) + 1; v.hitstop = 5; v.vx -= as * 0.03; v.vz -= ac * 0.03; this.chip(v, dmg * 0.12, credit); if (att && !h.mirror) { if (src === att && !h.far) this.applyHit(att, { dmg: dmg * 0.5 / Math.max(0.5, v.mods.dmg), kb: 6, kbg: 2, ang: 24, lvl: 2, el: 'blunt', mirror: 1, ignoreInv: 0 }, v, v, v); else if (h.far) this.chip(att, dmg * 0.25, v); } return null; } }
      if (v.guarding()) { v.st.soak = (v.st.soak || 0) + dmg; dmg *= 0.3; this.emit('guard', { f: v, x: v.x, y: v.y + 0.9, z: v.z }); }
      const stop = h.tap ? 1 : Math.min(18, STOP[lvl] + Math.floor(dmg / 70)), arm = v.armored();
      const pt = { x: v.x - nx * v.r * 0.8, y: v.y + 0.9 * v.size, z: v.z - nz * v.r * 0.8 };
      if (att && !h.zone) {
        if (busy && att.comboT > 0 && !(this.rules.airMulti && att.mv === 'aa')) att.comboN++; else att.comboN = 1; att.comboT = 80; att.stat.combo = Math.max(att.stat.combo, att.comboN);
        if (src === att && !h.far) { att.hitstop = Math.max(att.hitstop, arm ? 4 : stop); att.mvHit = att.mvHit || att.mf || 1; }
        if (att.def.onHit) att.def.onHit(this, att, v);
        if (att.mvd && att.mvd.hit && !att.hs.has('cb')) { att.hs.add('cb'); att.mvd.hit(this, att, v); }
        if (v.def.thorns && src === att && !h.blast && SF.M.cos(att.dir - v.dir) < 0) this.chip(att, Math.min(14, dmg * v.def.thorns), v);
      }
      v.hitstop = Math.max(v.hitstop, arm ? 3 : h.haz ? stop : stop + 1);
      this.emit('hit', { x: pt.x, y: pt.y, z: pt.z, nx, nz, dmg, lvl, el: h.el, v, att, stop, arm, tag, kb, chain: h.chain, fin: !!(att && att.mvd && att.mvd.fin && src === att), guard: v.guarding() });
      if (credit && credit !== v) { v.lastHitBy = credit; v.lastHitT = 330; }
      if (h.burn) { v.burnT = h.burn; v.burnBy = credit; } if (h.slow) v.slowT = Math.max(v.slowT, h.slow);
      if (h.gu && att) att.stat.gu++;
      const dead = this.hurt(v, dmg, credit, h, 1, nx, nz, kb);
      if (dead || arm) { if (!dead && v.state === 'down') this.rise(v); return 'hit'; }
      if (v.state === 'ledge') { v.ledge = null; }
      if (h.swap && att && !v.boss && att.active() && att.state !== 'throw') { const q = [att.x, att.y, att.z]; this.emit('swap', { f: att, o: v, x0: att.x, y0: att.y, z0: att.z, x1: v.x, y1: v.y, z1: v.z }); this.warp(att, v.x, v.y + 0.05, v.z, 1); this.warp(v, q[0], q[1] + 0.05, q[2], 1); this.loose(v); v.set('launch'); v.big = 0; v.bounced = 1; v.prot = 0; v.stunT = 26; v.airStun = 26; v.vx = v.vz = 0; v.vy = 0; v.ground = false; att.inv = Math.max(att.inv, 12); att.jumps = Math.max(att.jumps, 1); return 'hit'; }
      if (h.dizzy) { if (v.dizCd <= 0 && !v.boss) { this.loose(v); v.set('hurt'); v.stunT = v.dizzyT = h.dizzy; v.dizCd = 260; v.vx = v.vz = 0; this.emit('dizzy', { f: v }); return 'hit'; } h = Object.assign({}, h, { kb: 5, ang: 20, stun: 24 }); kb = 5; }
      v.dizzyT = 0;
      if (v.grab) { v.grab.held = null; v.grab.set('free'); v.grab = null; }
      v.zip = null; v.held = null; v.padT = 0;
      if (h.trap && v.jug < 6 && !v.boss) { v.set('trap'); v.stunT = h.trap; v.vx = nx * 0.05; v.vz = nz * 0.05; v.vy = 0.03; v.ground = false; this.emit('trap', { f: v }); return 'hit'; }
      if (h.reel && att) { const d = U.hyp(att.x - v.x, att.z - v.z), k = Math.max(0, d - 1.3) / 11; v.set('hurt'); v.stunT = h.stun; v.vx = -nx * k; v.vz = -nz * k; v.vy = 0; v.reel = 11; const vx = v.vx, vz = v.vz; v.reelV = [vx, vz]; this.emit('hook', { f: att, v, t: 14 }); v.vx = vx * 1.9; v.vz = vz * 1.9; if (d > 2) { v.ground = false; v.vy = 3.4 * T; } return 'hit'; }
      if (h.pull) { const ax = src.x + (src === att ? SF.M.sin(att.dir) * 1.3 : 0), az = src.z + (src === att ? SF.M.cos(att.dir) * 1.3 : 0); v.set('hurt'); v.stunT = h.stun || 20; v.vx = (ax - v.x) * 0.11; v.vz = (az - v.z) * 0.11; return 'hit'; }
      let K = (kb / SF.M.p85(v.weight)) * T; const air = !v.ground;
      if (big0(h, K)) { if (v.carry) this.rules.drop(v, att); } const force = v.jug >= 7; if (force) { K = Math.max(K, 13 * T); v.inv = 0; }
      const an = ((air && h.ang < 25 && h.ang >= 0 && lvl < 3 ? 48 : h.ang) * Math.PI) / 180;
      const big = lvl >= 3 || K * 60 > 8.2 || force;
      if (big || air) {
        const spk = air && h.ang < 0 && !v.dummy ? 1 : 0; v.set('launch'); v.spk = spk; v.big = big; v.up = h.up && big ? 1 : 0; v.prot = big && !h.multi && !h.haz && !h.up ? 1 : 0; /* 往上挑飛的可以再追一下 */ v.chained = null; v.bounced = big ? 0 : 1; const hk = air && !big ? 0.8 : 1;
        v.vx = nx * SF.M.cos(an) * K * hk; v.vz = nz * SF.M.cos(an) * K * hk; v.vy = SF.M.sin(an) * K * (h.ang < 0 && v.ground ? -0.7 : 1); if (!big) v.vy = Math.max(v.vy, 4.6 * T);
        v.ground = false; v.gs = null; v.stunT = Math.round(big ? 90 : Math.max(18, (h.stun || 20) + 2)); v.airStun = Math.round(20 + K * 60 * 1.15); // 大擊退會一路飛到落地為止
        v.dir = SF.M.atan2(-nx, -nz);
      } else { v.set('hurt'); v.stunT = h.stun || (lvl > 1 ? 24 : 20); v.vx = nx * K; v.vz = nz * K; if (SF.M.cos(SF.M.atan2(-nx, -nz) - v.dir) > -0.3) v.dir = SF.M.atan2(-nx, -nz); }
      if (v.item && lvl >= 3 && this.rng() < 0.45) { this.items.push({ id: v.item.id, n: v.item.n, x: v.x, y: v.y + 1, z: v.z, vx: -nx * 0.05, vz: -nz * 0.05, vy: 0.14, t: 0, life: 900, lock: 40, on: false }); v.item = null; }
      return 'hit';
    }
    chip(f, d, by) { if (!f.active()) return; this.emit('chip', { f, d, x: f.x, y: f.y + 1.2, z: f.z }); this.hurt(f, d, by, { el: 'fire', lvl: 1 }); }
    // 扣血；回傳是否擊倒
    hurt(v, d, by, h, direct, nx, nz, kb) {
      if (v.link && !(h && h.linked)) { const L = v.link; if (L.solo) d *= 1.25; else for (const o of this.fighters) if (o !== v && o.link && o.link.by === L.by && o.active() && !(o.peace > 0)) { this.emit('linked', { a: v, b: o }); this.emit('chip', { f: o, d: d * 0.45, x: o.x, y: o.y + 1.2, z: o.z }); this.hurt(o, d * 0.45, L.by, { linked: 1, lvl: 1, el: 'thread' }); } }
      d = Math.max(1, d); if (v.dummy) { v.stat.taken += d; v.hp -= d; if (v.hp < 1) v.hp = v.hpMax; v.dummyT = this.t; if (by) by.stat.dmg += d; if (by) by.ult = Math.min(100, by.ult + d * 0.055 * by.mods.ult); return false; }
      const real = Math.min(v.hp, d); v.hp -= d; v.stat.taken += real; v.ult = Math.min(100, v.ult + real * 0.034 * v.mods.ult);
      if (by && by !== v) { by.stat.dmg += real; by.ult = Math.min(100, by.ult + real * 0.05 * by.mods.ult); if (by.mods.vamp && by.active()) by.hp = Math.min(by.hpMax, by.hp + real * by.mods.vamp); }
      if (v.hp > 0) return false;
      v.hp = 0; if (v.grab) { v.grab.held = null; v.grab.set('free'); v.grab = null; } v.held = null;
      const a = nx === undefined ? this.rng() * 6.28 : SF.M.atan2(nx, nz);
      v.set('dead'); v.fly = 1; v.ground = false; v.vx = SF.M.sin(a) * 0.36; v.vz = SF.M.cos(a) * 0.36 - 0.1; v.vy = 0.34; v.hitstop = 14; v.dir = a + Math.PI;
      this.koed(v, by, 'ko'); return true;
    }
    ringOut(f) {
      this.emit('ringout', { f, x: f.x, y: f.y, z: f.z }); if (f.dummy) { this.respawn(f); return; }
      if (f.grab) { f.grab.held = null; f.grab.set('launch'); f.grab.stunT = 1; f.grab = null; }
      f.set('dead'); f.fly = 0; f.hp = 0; this.koed(f, f.lastHitBy, 'fall');
    }
    koed(v, by, type) {
      if (by === v) by = null; const n = by ? (by.streakN = this.streak(by) + 1) : 0; if (by) by.streakT = this.t; v.stat.death++; if (type === 'fall') v.stat.fall++; if (by) by.stat.ko++;
      this.emit('ko', { v, by, type, n, x: v.x, y: v.y, z: v.z }); v.item = null; if (this.rules.drop) this.rules.drop(v, by); v.waiting = this.rules.onKO(v, by, type); v.respawnT = v.respawnN = this.rules.wait || 190;
      if (by) by.ult = Math.min(100, by.ult + 12);
      if (!v.waiting && v.stocks === 0) v.gone = 1;
    }
    // 連殺數：最後一次擊倒之後 15 秒內有效。自己倒下不會中斷，過了時間才重算
    streak(f) { return f.streakN && this.t - f.streakT <= SF.STREAK ? f.streakN : 0; }
    // 飛行物和落擊在暫停圈裡也要一起停，否則被停住的人一恢復就會中招
    halted(o) { for (const q of this.halts) if (U.hyp(o.x - q.x, o.z - q.z) < q.r) return true; return false; }
    superFreeze(f) {
      if (this.pauseMode < 2) {
        const who = this.pauseMode ? this.fighters.filter((o) => f.foe(o) && o.active() && !o.dummy && !o.grab && !(o.haltCd > 0) && o.state !== 'held' && o.state !== 'swirl' && o.state !== 'trap' && o.state !== 'throw' && Math.abs(o.y - f.y) < 3 && U.hyp(o.x - f.x, o.z - f.z) < HALT.r) : [];
        const n = who.length && (f.human || who.some((o) => o.human)) ? HALT.n : 0;
        if (n) { for (const o of who) { o.haltT = n; o.haltCd = HALT.cd; o.haltMe = 0; } f.haltT = n; f.haltCd = HALT.cd; f.haltMe = 1; this.halts.push({ x: f.x, z: f.z, r: HALT.r, t: n }); }
        this.emit('super', { f, n, who: n ? who : [] }); return;
      }
      let n = f.human ? 30 : 0; if (!n && this.superCd <= 0) for (const h of this.fighters) if (h.human && h.active() && U.hyp(h.x - f.x, h.z - f.z) < 10) n = 16;
      if (n) { this.freeze = n; this.freezeF = f; this.superCd = 240; }
      this.emit('super', { f, n, who: n ? this.fighters : [] });
    }
    /* ---------- 技能共用 ---------- */
    morph(f, id) { this.loose(f); for (const o of this.fighters) if (o.by === f) o.by = null; f.def = SF.fighter(id); f.rapidT = 0; const st = f.state; f.refresh(); f.cdS = 60; f.cdMax = 60; if (!f.nick) f.name = f.def.name; f.chain = 0; f.st = { gauge: 0 }; if (st !== 'dead' && st !== 'spawn' && st !== 'out') { f.set('free'); f.inv = Math.max(f.inv, 40); } this.emit('morph', { f, id, x: f.x, y: f.y, z: f.z }); }
    warp(f, x, y, z, quiet) { if (!quiet) this.emit('blink', { f, x0: f.x, y0: f.y, z0: f.z, x1: x, y1: y, z1: z }); f.x = f.px = x; f.y = f.py = y; f.z = f.pz = z; f.vx = f.vy = f.vz = 0; f.ground = false; f.gs = null; f.zip = null; f.ter = 0; this.ter.push(f, f.r, f.h); this.unstick(f, AIR); f.px = f.x; f.pz = f.z; }
    loose(v) { if (v.grab) { v.grab.held = null; v.grab.set('free'); v.grab = null; } v.held = null; v.zip = null; v.ledge = null; v.padT = 0; }
    credit(v, by) { v.lastHitBy = by; v.lastHitT = 330; }
    cloak(f, t, first) { f.cloakT = t; f.exposeT = 0; if (first) f.first = 9999; this.emit('cloak', { f, x: f.x, y: f.y + 0.9, z: f.z }); }
    heal(f, n, by) { if (!f.active() || f.hp >= f.hpMax || this.rules.noheal) return; const q = Math.min(n * (this.rules.heal || 1), f.hpMax - f.hp); f.hp += q; if (by) by.stat.heal = (by.stat.heal || 0) + q; this.emit('heal', { f, n: q, x: f.x, y: f.y + 1.5, z: f.z }); }
    ride(f, x, y, z) { f.zip = { x, y: y + 1.0, z, t: 70, sp: 0.27, ride: 1 }; f.ground = false; f.gs = null; f.y += 0.4; }
    lineUse(f) {
      for (const p of this.props) if (p.kind === 'line' && !p.gone && p.owner.team === f.team && p.age > 20) for (const [ax, ay, az, bx, by, bz] of [[p.x, p.y, p.z, p.x2, p.y2, p.z2], [p.x2, p.y2, p.z2, p.x, p.y, p.z]]) if (U.hyp(f.x - ax, f.z - az) < p.r && Math.abs(f.y - ay) < 1) { this.take(f, 'jump'); f.set('free'); this.ride(f, bx, by, bz); f.dir = SF.M.atan2(bx - ax, bz - az); this.emit('ride', { f, x: f.x, y: f.y, z: f.z }); return true; }
      return false;
    }
    prop(o) { const p = Object.assign({ age: 0, r: 0.6, h: 1, life: 600, vy: 0 }, o); p.id = this.pid = (this.pid || 0) + 1; p.life0 = p.life; p.hitable = p.kind === 'barrel' || p.kind === 'ore'; this.props.push(p); this.emit('prop', { p }); return p; }
    hitProp(p, d, f, fuse) { this.emit('prophit', { p, f }); if (p.kind === 'barrel') p.fuse = p.fuse || fuse; else { p.hp -= d; if (p.hp <= 0) { p.gone = 1; this.emit('propend', { p, broken: 1 }); if (p.onBreak) p.onBreak(f); } } }
    tickProps() {
      for (const p of this.props) {
        p.age++; const f = p.owner;
        if (p.kind === 'sbomb') this.sticky(p);
        if (p.fall && !p.to) { const g = this.ter.ground(p.x, p.z, p.y + 0.5, 0, 0); p.vy = Math.max(p.vy - G, -0.3); p.y += p.vy; if (p.y <= g) { p.y = g; p.vy = 0; p.on = 1; const s = this.ter.gs; if (s) SF.ride(p, s, 0.5); } if (p.y < -9) p.gone = 1; }
        if (--p.life <= 0) p.gone = 1;
        if (p.kind === 'barrel') {
          if (p.fuse && --p.fuse <= 0) { p.gone = 1; this.blast(f, p.x, p.y + 0.7, p.z, 2.9, { dmg: 150, kb: 12.5, kbg: 9, ang: 44, lvl: 3, el: 'fire', quake: 1 }, { kind: 'barrel', big: 1 }); this.zone({ kind: 'fire', x: p.x, z: p.z, y: p.y, r: 2.5, life: 260, dmg: 13, owner: f }); }
          else if (p.on) this.dangers.push({ x: p.x, z: p.z, r: 2.4, t: p.fuse ? 10 : 60, owner: f, soft: !p.fuse });
        } else if (p.kind === 'mine' && p.age > p.arm && p.on) for (const o of this.fighters) if (o.team !== f.team && o.active() && !o.isInv() && !(o.peace > 0) && o.state !== 'dash' && U.hyp(o.x - p.x, o.z - p.z) < p.r && Math.abs(o.y - p.y) < 0.7) {
          p.gone = 1; this.emit('minepop', { x: p.x, y: p.y, z: p.z, f: o }); this.applyHit(o, { dmg: 36, kb: 0, kbg: 0, ang: 90, lvl: 1, el: 'thread', trap: 105, zone: 1 }, { x: p.x, z: p.z }, f, f); break;
        }
        if (p.gone && !p.told) { p.told = 1; this.emit('propend', { p }); }
      }
      this.props = this.props.filter((p) => !p.gone);
      for (const s of this.ter.solids) if (s.tag === 'cwall' && s.on && this.t >= s.die) { s.on = false; s.deadAt = this.t; this.emit('wallend', { s }); }
      if (this.t % 240 === 0) this.ter.solids = this.ter.solids.filter((s) => s.tag !== 'cwall' || s.on || this.t - (s.deadAt || this.t) < 200);
    }

    // 黏性炸彈：主人倒下就失效，十五秒到了自己爆；黏在人身上會跟著走，閃避或翻滾甩得掉
    stickTo(p, o) { p.to = o; p.a = SF.M.atan2(p.x - o.x, p.z - o.z) - o.dir; p.on = 0; p.vy = 0; this.emit('stick', { p, f: o, x: o.x, y: o.y + 0.9, z: o.z }); }
    sticky(p) {
      const f = p.owner; if (f.def.id !== 'skid' || !f.active()) { p.gone = 1; return; } if (p.life <= 2) { SF.boom(this, f); return; } if (p.lock > 0) p.lock--;
      if (p.to) {
        const o = p.to; if (!o.active() || o.state === 'dash' || o.state === 'roll' || o.peace > 0) { if (o.active()) this.emit('unstick', { p, f: o, x: p.x, y: p.y, z: p.z }); p.to = null; p.lock = 45; p.vy = 0.05; return; }
        p.x = o.x + SF.M.sin(o.dir + p.a) * o.r * 0.9; p.z = o.z + SF.M.cos(o.dir + p.a) * o.r * 0.9; p.y = o.y + 0.55 * o.size; return;
      }
      if (p.on && p.lock <= 0 && p.age > p.arm) for (const o of this.fighters) if (o.team !== f.team && o.active() && !o.isInv() && !(o.peace > 0) && o.state !== 'dash' && U.hyp(o.x - p.x, o.z - p.z) < p.r + o.r * 0.7 && Math.abs(o.y - p.y) < 0.9) { this.stickTo(p, o); break; }
      if (!p.to && p.on) this.dangers.push({ x: p.x, z: p.z, r: 1.6, t: 60, owner: f, soft: 1 });
    }

    /* ---------- 飛行道具 ---------- */
    shoot(f, o) {
      const a = o.a !== undefined ? o.a : f.dir;
      const p = Object.assign({ owner: f, sp: 10, vy: 0, grav: 0, r: 0.4, life: 60, age: 0, dirx: SF.M.sin(a), dirz: SF.M.cos(a), hs: new Set(), arm: 0, seek: 0, lie: this.lie || 1 }, o);
      p.vy *= T; p.px = p.x; p.py = p.y; p.pz = p.z; p.id = this.pid = (this.pid || 0) + 1; p.life0 = p.life;
      this.projs.push(p); this.emit('shoot', { p }); f.exposeT = 50; return p;
    }
    endProj(p) { p.gone = 1; if (p.boom) this.blast(p.owner, p.x, p.y, p.z, p.boom.r, p.boom, { kind: p.kind }); if (p.onEnd) p.onEnd(this, p); this.emit('projend', { p }); }
    tickProjs() {
      for (const p of this.projs) {
        if (p.gone || (this.halts.length && !p.orbit && this.halted(p))) continue; p.age++; const f = p.owner;
        if (--p.life <= 0) { this.endProj(p); continue; }
let slow = 1; for (const q of this.fighters) if (q.wslow > 0 && q.team === f.team) { slow = 0.35; break; }
        if (p.orbit) { const o = p.orbit; o.a += o.w; const r = o.r0 + Math.min(p.age, 150) * o.dr; p.x = f.x + SF.M.cos(o.a) * r; p.z = f.z + SF.M.sin(o.a) * r; p.y = f.y + 0.85; if (!f.active()) p.life = 1; }
        else {
          if (p.ret && p.age > p.ret) { const dx = f.x - p.x, dz = f.z - p.z, d = U.hyp(dx, dz); p.sp = Math.min(19, Math.abs(p.sp) + 0.8); p.dirx = U.lerp(p.dirx, dx / d, 0.2); p.dirz = U.lerp(p.dirz, dz / d, 0.2); p.y = U.lerp(p.y, f.y + 0.85, 0.12); p.back = 1; if (d < 1 && f.active()) { p.gone = 1; f.cdS *= 0.5; this.emit('catch', { f, x: p.x, y: p.y, z: p.z }); continue; } if (!f.active()) p.life = 1; }
          else if (p.ret) p.sp = U.lerp(p.sp, 3, 0.035);
          if (p.seek && f) { let b = null, bd = 7; for (const o of this.foes(f)) { const d = U.hyp(o.x - p.x, o.z - p.z); if (d < bd && this.seen(f, o)) { bd = d; b = o; } } if (b) { const dx = (b.x - p.x) / bd, dz = (b.z - p.z) / bd; if (dx * p.dirx + dz * p.dirz > 0.3 || p.sp < 5) { p.dirx += dx * p.seek * 2; p.dirz += dz * p.seek * 2; const L = U.hyp(p.dirx, p.dirz) || 1; p.dirx /= L; p.dirz /= L; } } }
          p.x += p.dirx * p.sp * T * slow; p.z += p.dirz * p.sp * T * slow; if (p.grav) p.vy -= p.grav / 3600; p.y += p.vy * slow; if (p.kind === 'lantern' && p.y > p.py) p.vy *= 0.985;
        }
        const ter = this.ter, g = ter.ground(p.x, p.z, p.y + 0.4, 0, 0);
        if (p.ground) { const gg = ter.ground(p.x, p.z, p.y + 0.6, 0.2, 0); if (gg < -20) { p.life = Math.min(p.life, 8); } else p.y = U.lerp(p.y, gg + 0.5, 0.3); }
        else if (p.y - p.r * 0.6 < g && (p.grav || p.vy < -0.05)) { p.y = g + p.r * 0.5; if (p.stick) { p.grav = 0; p.vy = 0; p.sp = 0; } else { p.landed = 1; this.endProj(p); continue; } }
        if (!p.orbit && !p.ground) {
          const s = ter.solidAt(p.x, p.y, p.z, p.r * 0.35);
          if (s) {
            const q = s.sdf(p.x, p.z, { d: 0, nx: 0, nz: 0 });
            if (s.hp) this.damageSolid(s, p.reflected ? 10 : 26);
            if (s.reflect && !p.reflected && !p.rope) { p.reflected = 1; this.bounceP(p, q); p.owner = f; this.emit('reflect', { x: p.x, y: p.y, z: p.z }); }
            else if (p.bounce > 0) { p.bounce--; this.bounceP(p, q); if (p.kind === 'disc') p.life = Math.max(p.life, 16); p.hs.clear(); this.emit('reflect', { x: p.x, y: p.y, z: p.z, soft: 1 }); }
            else if (p.ret && p.back) { /* 回程穿牆 */ }
            else if (p.stick) { p.sp = 0; p.x += q.nx * 0.4; p.z += q.nz * 0.4; p.grav = 0; p.vy = 0; }
            else { if (p.wall) p.wall(this, p); this.endProj(p); continue; }
          }
        }
        if (p.puddle && p.age % p.trail === 0 && ter.ground(p.x, p.z, p.y + 0.5, 0) > -20) this.zone(Object.assign({ x: p.x, z: p.z, owner: f }, p.puddle));
        if (p.rehit && p.age % p.rehit === 0) p.hs.clear();
        // 引力球：把附近的敵人往球裡拉
        if (p.pullR) { for (const o of this.foes(f)) { if (o.isInv() || o.peace > 0 || o.boss || Math.abs(o.y - p.y) > 2.4) continue; const dx = p.x - o.x, dz = p.z - o.z, d = U.hyp(dx, dz); if (d > p.pullR) continue; const q0 = 1 - d / p.pullR, k = (p.pull * q0 * q0 * (0.35 + 0.65 * q0)) / o.weight /* 引力隨距離快速衰減：球心最強，外圍幾乎走得開 */ * (o.armT > 0 ? 0.3 : 1); if (d > 0.35) { const ox = o.x, oz = o.z, q = Math.min(d, k * T); o.x += (dx / d) * q; o.z += (dz / d) * q; if (this.ter.within(o.x, o.y, o.z, o.h)) { o.x = ox; o.z = oz; } } if (p.age % 24 === 0 && d < 1.8) this.chip(o, 9, f); this.credit(o, f); } this.dangers.push({ x: p.x, z: p.z, r: p.pullR * 0.8, t: 30, owner: f }); }
        if (p.hit && p.age > 1) for (const q of this.props) if (q.hitable && !q.gone && q.age > 14 && !p.hs.has(q) && U.hyp(p.x - q.x, p.z - q.z) < p.r + q.r && Math.abs(p.y - q.y - 0.6) < 1) { p.hs.add(q); this.hitProp(q, p.hit.dmg, f, 4); if (!p.pierce) { p.life = 0; this.endProj(p); break; } }
        if (p.gone || p.age < p.arm || !p.hit) continue;
        for (const o of this.foes(f)) {
          if (p.hs.has(o)) continue;
          let on;
          if (p.wide) { const dx = o.x - p.x, dz = o.z - p.z, a = dx * p.dirx + dz * p.dirz, s = Math.abs(dx * p.dirz - dz * p.dirx); on = Math.abs(a) < p.r + o.r && s < p.wide + o.r && Math.abs(o.y - p.y + 0.5) < 1.7; } else on = seg(o, p.x, p.y, p.z, p.r);
          if (!on) continue; p.hs.add(o);
          if (o.peace > 0) continue;
          if (o.shielding() && !p.ground && !p.rope) { { const q = p.owner, dx = q ? q.x - o.x : -p.dirx, dz = q ? q.z - o.z : -p.dirz, D = U.hyp(dx, dz) || 1; p.owner = o; p.dirx = dx / D; p.dirz = dz / D; p.seek = 0.03; p.hs = new Set(); p.life = Math.max(p.life, 30); this.emit('guard', { f: o, x: p.x, y: p.y, z: p.z, big: 1 }); break; } }
          if (p.boom && !p.hit.dmg) { p.life = 0; this.endProj(p); break; }
          if (o.charm > 0 && !o.isInv()) { o.charm--; o.inv = 20; p.owner = o; p.dirx *= -1; p.dirz *= -1; p.ret = 0; p.hs = new Set(); p.life = Math.max(p.life, 40); this.emit('charm', { f: o, x: o.x, y: o.y + 0.9, z: o.z }); break; }
          const res = this.applyHit(o, Object.assign({ far: 1, lie: p.lie }, p.hit), { x: p.x - p.dirx * 2, z: p.z - p.dirz * 2, y: p.y - 0.8 }, f, f);
          if (!res) continue;
          if (p.hit.swap) p.done = 1;
          if (!p.pierce) { p.life = 0; this.endProj(p); break; }
        }
      }
      for (let i = this.projs.length - 1; i >= 0; i--) if (this.projs[i].gone) this.projs.splice(i, 1);
    }
    bounceP(p, q) { const d = p.dirx * q.nx + p.dirz * q.nz; if (d < 0) { p.dirx -= 2 * d * q.nx; p.dirz -= 2 * d * q.nz; } p.x += q.nx * 0.3; p.z += q.nz * 0.3; }

    /* ---------- 預告落擊與地面區域 ---------- */
    strike(o) { const s = Object.assign({ t: 60, owner: null, lvl: 3, kbg: 7, el: 'blunt' }, o); s.t0 = s.t; s.y = Math.max(this.ter.top(s.x, s.z), -6); if (s.owner && s.y <= -6) return null; this.strikes.push(s); this.emit('tele', { s }); return s; }
    tickStrikes() {
      for (const s of this.strikes) {
        if (s.chaseT && s.t > 22 && s.chaseT.active()) { s.x = U.lerp(s.x, s.chaseT.x, 0.12); s.z = U.lerp(s.z, s.chaseT.z, 0.12); }
        if (s.follow) { s.x = s.follow.x; s.z = s.follow.z; s.y = s.follow.y1; }
        if (this.halts.length && !s.follow && this.halted(s)) continue;
        if (--s.t > 0) continue; s.gone = 1;
        if (s.y > -6) s.y = Math.max(this.ter.top(s.x, s.z), -6);
        this.emit('blast', { x: s.x, y: s.y + 0.4, z: s.z, r: s.r, el: s.el, lvl: s.lvl, kind: s.kind });
        const h = { dmg: s.dmg, kb: s.kb, kbg: s.kbg, ang: s.ang, lvl: s.lvl, el: s.el, burn: s.burn, slow: s.slow, blast: 0, haz: !s.owner, quake: s.quake, far: 1 };
        if (s.owner) this.hitArea(s.owner, s.x, s.y + 0.8, s.z, s.r, Object.assign(h, { blast: 1 }));
        else { for (const f of this.fighters) if (f.active() && Math.abs(f.y - s.y) < 2.6 && U.hyp(f.x - s.x, f.z - s.z) < s.r + f.r * 0.5) this.applyHit(f, h, s, null, f.lastHitBy); if (s.quake) this.quake(s.x, s.z, s.r * 0.6, s.quake); }
      }
      this.strikes = this.strikes.filter((s) => !s.gone);
    }
    zone(o) { const z = Object.assign({ life: 200, age: 0 }, o); z.y = this.ter.ground(z.x, z.z, (z.y === undefined ? 9 : z.y + 1), 0, 0); if (z.y < -20) return null; z.life0 = z.life; this.zones.push(z); this.emit('zone', { z }); return z; }
    tickZones() {
      for (const z of this.zones) {
        z.age++; if (z.kind === 'party' && z.life === 44 && z.owner) this.strike({ x: z.x, z: z.z, r: z.r, t: 48, kind: 'spore', owner: z.owner, dmg: 150, kb: 12, kbg: 8, ang: 60, lvl: 3, el: 'spore' });
        if (--z.life <= 0) { z.gone = 1; this.emit('zoneend', { z }); continue; }
        for (const f of this.fighters) {
          if (!f.active()) continue; if (z.kind === 'flip') { if (!SF.inFlip(z, f)) continue; } else if (f.y < z.y - 1.6 || f.y > z.y + (z.kind === 'updraft' ? 6 : 3) || U.hyp(z.x - f.x, z.z - f.z) > z.r + f.r * 0.3) continue;
          const ally = z.owner && f.team === z.owner.team;
          if (z.kind === 'flip') { if (ally || f.isInv() || f.peace > 0 || f.boss > 1 || z.ex.has(f) || f.state === 'ledge' || f.state === 'climb' || f.state === 'held' || f.state === 'dash') continue; if (!f.gv) f.gv = { x: z.g.x, y: z.g.y, z: z.g.z, n: 0, k: 0 }; f.gv.t = 16; f.fallT = SF.FLIP.fall; f.fallBy = z.owner; this.credit(f, z.owner); }
          else if (z.kind === 'heal') { if (ally) { if (z.age % 20 === 0) this.heal(f, 9.5, z.owner); } else if (z.dmg && !f.isInv() && !(f.peace > 0)) { f.slowT = Math.max(f.slowT, 6); if (z.age % 20 === 0) { this.chip(f, z.dmg * z.owner.mods.dmg, z.owner); this.credit(f, z.owner); } } }
          else if (z.kind === 'party') { f.peace = 3; f.burnT = 0; if (z.age % 15 === 0) this.heal(f, ally ? 15 : 7.5, z.owner); }
          else if (z.kind === 'dome') { if (ally) f.domeT = 3; else f.slowT = Math.max(f.slowT, 6); }
          else if (z.kind === 'updraft') { if (z.age > 6 && f.state !== 'throw' && f.state !== 'ledge' && f.state !== 'down' && !(f.mvd && f.mvd.dive)) { if (f.ground) { if (!ally || f.vy < 0.01) { f.vy = 9 * T; f.ground = false; f.gs = null; if (f.state === 'free') f.jumps = Math.max(f.jumps, 1); if (!ally && z.age % 10 === 0) this.credit(f, z.owner); } } else if (f.y < z.y + 5) f.vy = Math.min(f.vy + G * 1.9, 0.15); if (ally) { f.airSk = 0; f.airAtk = f.state === 'move' ? f.airAtk : 0; } } }
          else if (ally || f.isInv() || f.peace > 0) continue;
          else if (z.kind === 'smoke') { f.ffT = 4; f.ffBy = z.owner; f.smokeT = this.t; f.slowT = Math.max(f.slowT, 4); }
          else if (z.kind === 'tide' || z.kind === 'fire') { if (z.age % 20 === 0 && f.y < z.y + 1.2) { this.chip(f, z.dmg * z.owner.mods.dmg, z.owner); this.credit(f, z.owner); if (z.kind === 'fire') { f.burnT = 30; f.burnBy = z.owner; } else if ((f.drainT = 26), this.emit('drain', { f, by: z.owner, d: z.dmg * z.owner.mods.dmg, x: f.x, y: f.y, z: f.z }), true) f.slowT = Math.max(f.slowT, 24); } }
        }
        if (z.owner && (z.kind === 'fire' || z.kind === 'tide' || (z.kind === 'heal' && z.dmg))) this.dangers.push({ x: z.x, z: z.z, r: z.r, t: 30, owner: z.owner, soft: z.kind === 'heal' ? 1 : 0 });
      }
      this.zones = this.zones.filter((z) => !z.gone);
    }

    /* ---------- 道具 ---------- */
    dropItem(x, y, z, id) {
      const it = { id: id || this.rng.pick(this.pool), x, y, z, vx: 0, vz: 0, vy: 0, t: 0, life: 1200, lock: 10, on: false };
      it.n = SF.item(it.id).uses; this.items.push(it); this.emit('item', { it }); return it;
    }
    tickItems() {
      if (this.itemsOn && --this.itemT <= 0) {
        this.itemT = (520 + this.rng() * 300) * (this.rules.itemRate || 1); const S = this.stage.itemSpots.filter((s) => this.ter.top(s[0], s[1]) > -5 && !this.items.some((i) => U.hyp(i.x - s[0], i.z - s[1]) < 1.5));
        if (this.items.length < 3 && S.length) { const s = this.rng.pick(S); this.dropItem(s[0], this.ter.top(s[0], s[1]) + 11, s[1]); }
      }
      for (const it of this.items) {
        it.t++; it.life--; if (it.lock > 0) it.lock--;
        if (!it.on) { it.vy = Math.max(it.vy - G * 0.5, -0.16); it.x += it.vx; it.z += it.vz; const g = this.ter.ground(it.x, it.z, it.y, 0); it.y += it.vy; if (it.vy < 0 && it.y <= g + 0.35) { it.y = g + 0.35; it.on = true; it.gs = this.ter.gs; this.emit('itemland', { it }); } if (it.y < -9) it.gone = 1; }
        else { const s = it.gs; if (s && s.on) { SF.ride(it, s, 0.5); const g = this.ter.ground(it.x, it.z, it.y + 0.5, 0); if (g < it.y - 1) it.on = false; else it.y = g + 0.35; } else it.on = false; }
        if (it.life <= 0) it.gone = 1;
        if (it.lock <= 0 && !it.gone) for (const f of this.fighters) if (f.active() && f.state !== 'held' && f.state !== 'trap' && !f.dummy && f.state !== 'launch' && f.state !== 'down' && U.hyp(f.x - it.x, f.z - it.z) < 1.0 && Math.abs(f.y - it.y) < 1.5) {
          if (f.item) continue; it.gone = 1; f.stat.item++; f.item = { id: it.id, n: it.n }; this.emit('pick', { f, id: it.id, x: f.x, y: f.y + 1, z: f.z });
          break;
        }
      }
      this.items = this.items.filter((i) => !i.gone);
    }
    useItem(f) {
      const it = f.item, X = SF.itemMoves[it.id](); it.n--;
      this.start(f, X.key, X.m); this.emit('use', { f, id: it.id }); if (it.n <= 0) { f.item = null; f.lastItem = it.id; }
    }
  }

  const fw = (f, d) => ({ x: f.x + SF.M.sin(f.dir) * d, z: f.z + SF.M.cos(f.dir) * d });
  const mv = (dur, cancel, ev, o) => Object.assign({ dur, cancel, hits: [], go: [], sw: [], ev }, o);
  SF.itemMoves = {
    tuna: () => ({ key: 'tuna', m: { dur: 46, cancel: 46, fin: 1, go: [[8, 14, 5]], ev: {}, sw: [{ f: 11, r: 2.6, a0: -120, a1: 110, tilt: 10, y: 0.9, ice: 1 }], hits: [{ f0: 12, f1: 16, R: 2.5, arc: 200, dmg: 84, kb: 12.5, kbg: 9, ang: 36, lvl: 3, el: 'ice', slow: 80 }] } }),
    popcorn: () => ({ key: 'throw', m: mv(28, 20, { 11(w, f) { const o = fw(f, 0.7), t = w.nearestFoe(f, 10), d = t ? U.clamp(U.hyp(t.x - f.x, t.z - f.z), 2, 9) : 5.5; w.shoot(f, { kind: 'popcorn', x: o.x, y: f.y + 1.3, z: o.z, sp: d / 0.72, vy: 8, grav: 24, r: 0.35, life: 100, hit: { dmg: 10, kb: 1, kbg: 0, ang: 20, lvl: 1, el: 'fire' }, boom: { r: 2, dmg: 72, kb: 8, kbg: 6, ang: 55, lvl: 3, el: 'fire' }, onEnd(w, q) { const n = 4; for (let i = 0; i < n; i++) { const a = (i / n) * 6.28 + 0.4, d = 1.9 + (i % 2) * 1.2; w.strike({ x: q.x + SF.M.cos(a) * d, z: q.z + SF.M.sin(a) * d, r: 1.05, t: 16 + i * 4, kind: 'pop', owner: f, dmg: 34, kb: 6, kbg: 3, ang: 62, lvl: 2, el: 'fire' }); } } }); } }) }),
    pearl: () => ({ key: 'shoot', m: mv(16, 12, { 5(w, f) { const o = fw(f, 0.9); w.shoot(f, { kind: 'pearl', a: f.dir, x: o.x, y: f.y + 0.95, z: o.z, sp: 21, r: 0.38, life: 28, seek: 0.02, hit: { dmg: 33, kb: 4, kbg: 2, ang: 14, lvl: 1, el: 'water', stun: 20 } }); } }, { root: 1, combo: 1, line: [5, 9] }) }),
    soda: () => ({ key: 'use', m: mv(20, 14, { 11(w, f) { f.sodaT = 540; f.dashes = f.dashMax; w.emit('buff', { f, kind: 'soda', x: f.x, y: f.y + 0.9, z: f.z }); } }) }),
    charm: () => ({ key: 'use', m: mv(20, 14, { 11(w, f) { f.charm = Math.max(f.charm, 1); w.emit('buff', { f, kind: 'charm', x: f.x, y: f.y + 0.9, z: f.z }); } }) }),
    bento: () => ({ key: 'use', m: mv(40, 34, { 28(w, f) { w.heal(f, f.hpMax * 0.18); w.emit('buff', { f, kind: 'heal', x: f.x, y: f.y + 0.9, z: f.z }); } }) }),
  };
  SF.Fighter = Fighter; SF.World = World;
})();
