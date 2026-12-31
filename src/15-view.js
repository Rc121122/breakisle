// 把戰鬥世界畫出來：角色同步、鏡頭、打擊回饋（頓幀外的震動、閃光、縮放、慢動作）
(function () {
  const T3 = THREE, { V, U } = SF, PI = Math.PI;
  const EL = { blunt: [0xffd34d, 0xff8a2c], steam: [0xffb866, 0xff7a3c], fire: [0xffb02e, 0xff4a1c], slash: [0xff6b7d, 0xffffff], water: [0x6fe8ff, 0x2f9fe0], sound: [0xb98cff, 0x25f0c0], thorn: [0xb7f07a, 0xff7ab8], ice: [0xc9f6ff, 0x5cc8f0], bolt: [0xfff48a, 0x8fb0ff], wind: [0xdff6ff, 0x8fd3ff], spore: [0xffb3c6, 0xc8f7a8], flash: [0xffffff, 0xffc145], ink: [0x8f7bff, 0x1b1036], moon: [0xffe08a, 0xb9a7ff], thread: [0xff5a8a, 0x20c5b5] };
  // 自己綠、隊友藍、敵人紅，和血條同一套顏色；色盲選項會換掉（14y-tone.js）
  V.teamColor = (w, f) => SF.tone.ring[SF.side(f, w.fighters.find((q) => q.me))];

  class View {
    constructor(r, w, o) {
      this.r = r; this.w = w; this.o = o = Object.assign({ shake: 1, flash: 1, quality: 2 }, o); this.scene = new T3.Scene(); const low = o.quality < 1, e = V.ENV[w.stage.id]; this.low = low;
      this.scene.fog = new T3.Fog(e.fog, 48, 130); this.scene.background = new T3.Color(e.fog); this.hemi = new T3.HemisphereLight(e.hs, e.hg, e.hi); this.scene.add(this.hemi);
      const d = (this.sun = new T3.DirectionalLight(e.sun, e.si)); d.position.set(...e.dir); d.castShadow = o.quality > 0; const c = d.shadow.camera; c.left = -19; c.right = 19; c.top = 17; c.bottom = -17; c.near = 1; c.far = 50; const ms = o.quality > 1 ? 2048 : 1024; d.shadow.mapSize.set(ms, ms); d.shadow.bias = -0.0008; d.shadow.normalBias = 0.035; this.scene.add(d); this.scene.add(d.target);
      this.cam = new T3.PerspectiveCamera(34, 1, 0.5, 320); this.stage = new V.StageView(w, { low }); this.scene.add(this.stage.g); this.fx = new V.FX(this.scene, { low });
      this.f = w.fighters.map((f) => this.addF(f)); this.pv = new Map(); this.iv = new Map(); this.zv = new Map(); this.sv = new Map();
      // 鏡頭與衝擊狀態
      this.cp = new T3.Vector3(0, 0, 0); this.cd = 22; this.trauma = 0; this.kx = 0; this.ky = 0; this.kvx = 0; this.kvy = 0; this.fk = 0; this.fkv = 0; this.push = null; this.J = { zoom: 0, chr: 0, flash: 0, imp: 0, lines: 0, sat: 1, tint: 0 }; this.fc = new T3.Color(1, 1, 1); this.tc = new T3.Color(0x1a2a7a); this.slow = 1; this.slowT = 0; this.slowTo = 1; this.t = 0; this.cx = 0.5; this.cy = 0.5; this.texts = []; this.hero = w.fighters.find((f) => f.me) || null; this.focus = this.hero; this.shown = 0; this.ui = [];
      if (w.rules.zone) this.zoneV();
      // 暗黑森林：換成月夜
      if (w.rules.dark) { this.scene.fog.color.set(0x141c3a); this.scene.fog.near = 26; this.scene.fog.far = 70; this.scene.background.set(0x141c3a); this.hemi.color.set(0x7f95e0); this.hemi.groundColor.set(0x2a2f55); this.hemi.intensity *= 0.62; d.color.set(0x9db4ff); d.intensity *= 0.5; this.scene.traverse((q) => { const u = q.material && q.material.uniforms; if (u && u.st && u.a && u.b && u.c) { q.material = q.material.clone(); const s = q.material.uniforms; s.a.value = new T3.Color(0x070b1e); s.b.value = new T3.Color(0x101a3c); s.c.value = new T3.Color(0x1b2750); s.st.value = 1; } }); const ab = this.stage.ab, u2 = ab && ab.material && ab.material.uniforms, k = w.stage.id === 'forge' ? [0.6, 0.6, 0.6] : [0.14, 0.18, 0.36]; if (u2 && u2.a) for (const n of ['a', 'b', 'c']) u2[n].value.multiply(new T3.Color().setRGB(...k)); }
      this.camUpdate(0, 1);
    }
    addF(f) {
      const tc = V.teamColor(this.w, f), m = new V.Model(f.def.id, { xray: 1, outline: 0x1d1426 }), an = new V.Animator(m, f.def); m.omat.uw.value = 0.021; const g = m.group; g.scale.setScalar(f.size); this.scene.add(g);
      const foe = SF.tone.mark && SF.side(f, this.w.fighters.find((q) => q.me)) === 2, ring = new T3.Mesh(new T3.RingGeometry(foe ? 0.6 : 0.52, foe ? 0.76 : 0.64, foe ? 4 : 32).rotateX(-PI / 2), new T3.MeshBasicMaterial({ color: tc, transparent: true, opacity: f.me ? 0.95 : 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 })); ring.renderOrder = 7; ring.scale.setScalar(f.size); this.scene.add(ring);
      const blob = new T3.Mesh(new T3.CircleGeometry(0.5, 20).rotateX(-PI / 2), new T3.MeshBasicMaterial({ color: 0x1d1426, transparent: true, opacity: this.low ? 0.32 : 0.16, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); blob.renderOrder = 6; blob.scale.setScalar(f.size); this.scene.add(blob);
      const arrow = f.me ? new T3.Mesh(new T3.CircleGeometry(0.17, 3).rotateX(-PI / 2).rotateY(PI / 2 * -1 + PI), new T3.MeshBasicMaterial({ color: tc, depthWrite: false, transparent: true })) : null; if (arrow) { arrow.renderOrder = 7; this.scene.add(arrow); }
      f.vis = new T3.Vector3(f.x, f.y, f.z); return { f, m, an, g, ring, blob, arrow, flash: 0, fc: new T3.Color(1, 1, 1), shield: null, bub: null, sp: 0, st: 0, held: null, heldId: '', tc, dust: 0, alpha: 1 };
    }
    resize(w, h) { this.asp = w / h; this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); }
    zoneV() { const z = this.w.rules.zone, d = this.fx.disc(); d.upd = (q) => { const R = this.w.rules, u = q.m.material.uniforms; u.m.value = 2; u.c.value.set(R.own < 0 ? 0xffffff : SF.tone.ring[R.own === 0 ? 1 : 2]); q.m.position.set(z.x, z.y + 0.05, z.z); q.m.scale.setScalar(z.r); }; const b = new V.GB(); b.ico(0, 0, 0, 0, 0.34, 0.5, 0.34, 0xffffff, { glow: 0.8 }); this.core = new T3.Group(); const m = new T3.Mesh(b.build(), V.toon({ rim: [1, 1, 1, 0.6] })); this.core.add(m, new T3.Mesh(m.geometry, V.outline(0.03))); this.scene.add(this.core); }

    /* ---------- 打擊回饋 ---------- */
    near(x, z) { const h = this.focus || this.w.fighters[0]; if (!h) return 0.5; return U.sat(1.15 - U.hyp(x - h.x, z - h.z) / 13); }
    shake(a, nx, nz) { a *= this.o.shake; if (!(a >= 0)) return; this.trauma = Math.min(1, this.trauma + a * 0.9); if (nx !== undefined) { this.kvx += nx * a * 9; this.kvy += -nz * a * 6.5; } }
    // 擊倒或被擊倒的強烈震動：先往一個方向猛撞，再快速來回。鏡頭會自己收斂，不會把玩家晃出畫面
    quake(a, nx, nz, l) { a *= this.o.shake; if (!(a > 0)) return; if (this.qk && this.qk.a * (1 - this.qk.t / this.qk.l) > a) return; const d = Math.hypot(nx || 0, nz || 0) || 1; this.qk = { a, t: 0, l: l || 0.8, x: (nx || 0.7) / d, z: (nz || 0.7) / d }; }
    zoomKick(v) { this.fkv -= v * 26 * (0.4 + 0.6 * this.o.shake); }
    slowmo(s, t) { if (this.o.noslow) return; if (s < this.slowTo || this.slowT <= 0) { this.slowTo = s; this.slowT = t; this.slow0 = t; } }
    // 慢動作：連線時所有人要一起慢，所以只在真人對真人時出現
    slow2(a, b, me, s, t) { if (this.o.net && this.w.pauseMode < 2 && a && this.f[a.i].ut > this.w.t - 240 && this.w.fighters.filter((q) => q.human).length > 2) return; /* 三人以上連線時，大招命中不讓全場變慢 */ if (this.o.net ? a && b && a !== b && a.human && b.human : me) this.slowmo(s, t); }
    flash(c, a) { a *= this.o.flash; if (a > this.J.flash) { this.J.flash = a; this.fc.set(c); } }
    impact(a, c) { if (this.o.flash < 0.5) return; this.J.imp = Math.max(this.J.imp, a); if (this.post) this.post.u.impC.value.set(c); }
    screenAt(x, y, z) { const v = new T3.Vector3(x, y, z).project(this.cam); this.cx = U.clamp(v.x * 0.5 + 0.5, 0.1, 0.9); this.cy = U.clamp(v.y * 0.5 + 0.5, 0.1, 0.9); }
    text(o) { this.texts.push(Object.assign({ t: 0, l: 0.75, x: 0, y: 0, z: 0, s: 1 }, o)); if (this.texts.length > 40) this.texts.shift(); }
    hit(e) {
      const { fx } = this, L = e.lvl, me = this.hero && (e.att === this.hero || e.v === this.hero), k = me ? 1 : this.near(e.x, e.z) * 0.45, [c1, c2] = EL[e.el] || EL.blunt, d = Math.atan2(e.nx, e.nz), q = this.low ? 0.5 : 1, x = e.x, y = e.y, z = e.z;
      const v = this.f[e.v.i]; v.flash = e.arm ? 0.5 : 1; v.fc.set(e.arm ? 0xffd34d : 0xffffff); v.an.hk ^= 1; v.shx = e.nx; v.shz = e.nz; v.shs = 0.05 + L * 0.03; if (!e.arm) v.an.kick(L > 2 ? -5 : -2.4);
      fx.burst(x, y, z, 0.42 + L * 0.3 + (me ? 0.08 : 0), c1, 0.08 + L * 0.018);
      fx.spray(Math.round((5 + L * 5) * q), { x, y, z, k: 3, c: c1, st: 2.4 + L * 0.6, s: 0.05 + L * 0.016, s1: 0.005, l: 0.2 + L * 0.05, dr: 5, a1: 0.6 }, 7 + L * 4.5, 2 + L * 1.2, L > 2 ? 2.6 : 1.7, d);
      if (L >= 2) { fx.spray(Math.round(4 * L * q), { x, y, z, k: e.el === 'water' ? 8 : e.el === 'slash' ? 5 : e.el === 'thorn' ? 6 : 2, c: c2, s: 0.11, s1: 0.02, l: 0.5, g: 13, dr: 1.5, vr: 9, fl: 1 }, 5 + L, 5, 3.4, d); this.fx.p.add({ x, y, z, k: 4, c: c1, s: 0.3, s1: 1.1 + L * 0.5, e: 1, l: 0.24, a: 0.95, a1: 0, th: 0.55 }); }
      if (L >= 3) { fx.ring(e.v.x, e.v.y, e.v.z, 1.6 + L * 0.5, c1, 0.4); fx.smoke(e.v.x, e.v.y + 0.1, e.v.z, Math.round(6 * q), 0xfff4e0, 0.4, 4); if (e.el === 'steam') fx.smoke(x, y - 0.3, z, Math.round(9 * q), 0xffffff, 0.3, 6); }
      if (L >= 4) { for (let i = 0; i < 2; i++) fx.ring(e.v.x, e.v.y + i * 0.5, e.v.z, 3.4 + i * 1.4, i ? 0xffffff : c1, 0.5 + i * 0.12); fx.burst(x, y, z, 3.0, c2, 0.2); }
      // 依力道分級的鏡頭回饋
      const S = [0, 0.1, 0.2, 0.42, 0.75][L] * k; this.shake(S, e.nx, e.nz); if (k > 0.4) { this.zoomKick([0, 0.12, 0.35, 1.0, 1.9][L] * k); }
      if (me && L >= 3) { this.screenAt(x, y, z); this.J.zoom = Math.max(this.J.zoom, L > 3 ? 0.16 : 0.075); this.J.chr = Math.max(this.J.chr, L > 3 ? 0.03 : 0.014); this.J.lines = Math.max(this.J.lines, L > 3 ? 0.8 : 0.4); }
      if (L >= 3) this.slow2(e.att, e.v, me, L > 3 ? 0.16 : 0.34, L > 3 ? 0.26 : 0.09);
      if (me && L >= 4) { this.impact(1, c1); this.flash(0xffffff, 0.3); }
      if (e.tag === 'counter') { fx.ring(x, y - 0.6, z, 3, 0x7ff0ff, 0.4); this.slow2(e.att, e.v, me, 0.25, 0.16); }
      // 暗黑森林的偷襲：紫色爆光、短短慢一下；帶著禮物的人打中會噴金光
      if (e.tag === 'amb') { fx.burst(x, y, z, 1.7, 0xc9a2ff, 0.16); fx.ring(e.v.x, e.v.y, e.v.z, 2.8, 0xa48fff, 0.42); fx.spray(Math.round(14 * q), { x, y, z, k: 3, c: 0xe3d0ff, st: 4, s: 0.08, s1: 0.005, l: 0.32, dr: 5, a1: 0.6 }, 15, 5, 2.2, d); this.shake(0.3 * k, e.nx, e.nz); if (me) { this.screenAt(x, y, z); this.J.chr = Math.max(this.J.chr, 0.02); this.J.lines = Math.max(this.J.lines, 0.6); this.zoomKick(0.9); } this.slow2(e.att, e.v, me, 0.3, 0.13); }
      else if (e.att && e.att.giftT > 0) { fx.ring(x, y - 0.5, z, 1.5 + L * 0.35, 0xffe066, 0.3); fx.spray(Math.round((4 + L * 3) * q), { x, y, z, k: 2, c: 0xffe066, s: 0.15, s1: 0.02, l: 0.45, g: 9 }, 6 + L * 2, 5, 3.4, d); }
      const heroHit = e.v === this.hero; this.text({ x: e.v.x, y: e.v.y + 1.7 * e.v.size, z: e.v.z, n: Math.round(e.dmg), c: heroHit ? 1 : e.att === this.hero ? 0 : 2, s: 0.75 + L * 0.2, vx: e.nx, tag: e.arm ? SF.T('ARMOR', '不動') : e.tag ? { counter: SF.T('COUNTER', '反擊'), back: SF.T('BACKSTAB', '背刺'), amb: SF.T('AMBUSH', '偷襲'), burst: SF.T('POP', '破泡') }[e.tag] : e.chain ? SF.T('CRASH', '連撞') : '' });
      if (heroHit && this.o.onHurt) this.o.onHurt(L);
    }
    events() {
      const w = this.w, fx = this.fx, q = this.low ? 0.5 : 1, A = SF.A || { play() {}, voice() {}, duck() {}, stir() {}, maybe() { return false; } };
      for (const e of w.ev) {
        const n = e.x === undefined ? 1 : this.near(e.x, e.z), pan = e.x === undefined ? 0 : (e.x - this.cam.position.x) / 18, k0 = 0.35 + 0.65 * n, S = (name, v, r) => A.play(name, (v === undefined ? 1 : v) * k0, r, pan), VO = (f, k, v, gap) => A.voice(f, k, (v === undefined ? 1 : v) * k0, gap, pan); this.ui.push(e);
        switch (e.k) {
          case 'hit': { this.hit(e); const L = e.lvl, mine = this.hero && (e.att === this.hero || e.v === this.hero); if (L === 2 && !e.arm && A.maybe(0.06)) S('bonk', 1); else S(['', 'hit1', 'hit2', 'hit3', 'hit4'][e.tag === 'amb' ? 3 : L], 1, 1); if (e.att && e.att.def) S('w_' + e.att.def.id, L > 2 ? 0.75 : 0.9); if (e.v && A.maybe(L > 2 ? (mine ? 1 : 0.6) : 0.08)) VO(e.v, 'o', L > 2 ? 0.95 : 0.7); if (mine) A.stir(L * 0.07); if (L > 2 && mine) A.duck(L > 3 ? 0.35 : 0.6, 0.12); if (e.el === 'slash') S('cut', 0.6); else if (e.el === 'water') S('splash', 0.45); else if (e.el === 'fire') S('fire', 0.4); if (e.guard) S('clang', 0.7); break; }
          case 'swing': { const f = e.f, c = f.def.color; fx.arc(f, e.s, e.s.ice ? 0x9be7ff : e.s.fire ? 0xff7a2c : f.empower > 0 ? 0x7ff0ff : c); S(e.s.r > 2.3 ? 'swing2' : 'swing1', 0.45); break; }
          case 'move': { const f = e.f; if (e.m.rise && e.mv === 'as') { fx.smoke(f.x, f.y, f.z, 8 * q, 0xffffff, 0.4, 3); S('whoosh', 0.7); } if (e.mv === 'sk') S('skill', 0.6); if (e.mv === 'ul') { S('ult', 1); VO(f, 'u', 1, 0); if (f === this.hero || n > 0.5) { A.stir(0.6); A.duck(0.4, 0.35); } } break; }
          case 'cue': if (e.lvl === 1) { fx.p.add({ x: e.f.x, y: e.f.y + 1, z: e.f.z, k: 2, c: 0xffffff, s: 0.9, s1: 0.1, l: 0.22, vr: 9 }); } break;
          case 'super': { const f = e.f, me = f === this.hero, k = this.near(f.x, f.z); this.f[f.i].ut = w.t; if (me || e.who.includes(this.hero)) { this.J.tint = me ? 0.75 : 0.5; this.tc.set(U.mix(f.def.color, 0x120a24, 0.72)); if (me) this.push = { f, a: 0.4, t: 0, l: Math.max(e.n, 18) / 60 + 0.25 }; this.J.lines = me ? 0.55 : 0.2; } this.shake(0.18 * k); fx.ring(f.x, f.y, f.z, 3.6, f.def.color, 0.6); fx.beam(f.x, f.y, f.z, 1.1, f.def.color, 0.7); fx.spray(22 * q, { x: f.x, y: f.y + 0.3, z: f.z, k: 2, c: f.def.color2, s: 0.16, s1: 0.02, l: 0.8, dr: 2 }, 5, 8, 6.28); break; }
          case 'jump': fx.smoke(e.x, e.y + 0.05, e.z, e.big ? 10 : 4 * q, 0xfff4e0, 0.2, 2.4); this.f[e.f.i].an.kick(3.6); S('jump', 0.35); break;
          case 'djump': fx.ring(e.x, e.y, e.z, 1.1, 0xffffff, 0.3); S('jump', 0.4, 1.25); break;
          case 'land': { const h = U.sat(e.v / 24); fx.smoke(e.x, e.y + 0.05, e.z, Math.round((3 + h * 9) * q), 0xfff4e0, 0.3, 2 + h * 4); this.f[e.f.i].an.kick(-3 - h * 4); if (e.tumble || e.spawn) { fx.ring(e.x, e.y, e.z, 1.6, 0xfff4e0, 0.35); this.shake(0.12 * n); S('thud', 0.7); } else S('land', 0.3); break; }
          case 'slam': fx.ring(e.x, e.y, e.z, e.f.mvd && e.f.mvd.shock ? 0.9 : e.r, 0xffe9c0, 0.32); /* 落地震波的圈＝真正的範圍；揮擊附帶的塵土只在落點 */ fx.smoke(e.x, e.y + 0.05, e.z, Math.round(12 * q), 0xf4dfc0, e.r * 0.4, 6); fx.spray(8 * q, { x: e.x, y: e.y + 0.2, z: e.z, k: 5, c: 0xb59a7a, s: 0.1, s1: 0.05, l: 0.6, g: 18, vr: 8, fl: 1 }, 5, 7, 6.28); this.shake((e.f === this.hero ? 0.3 : 0.16) * n, 0, 1); S('slam', 0.8); break;
          case 'dash': for (let i = 0; i < 5; i++) fx.p.add({ x: e.x + (Math.random() - 0.5) * 0.7, y: e.y + 0.3 + i * 0.25, z: e.z + (Math.random() - 0.5) * 0.7, vx: Math.sin(e.dir) * -5, vz: Math.cos(e.dir) * -5, k: 3, st: 6, c: 0xffffff, s: 0.05, s1: 0.01, l: 0.22 }); fx.smoke(e.x, e.y + 0.05, e.z, 5 * q, 0xfff4e0, 0.2, 2); S('dash', 0.5); break;
          case 'perfect': { const me = e.f === this.hero; fx.ring(e.x, e.y - 0.7, e.z, 5.5, 0x7ff0ff, 0.6); fx.burst(e.x, e.y, e.z, 1.5, 0x7ff0ff, 0.2); fx.spray(14 * q, { x: e.x, y: e.y, z: e.z, k: 2, c: 0xc9f6ff, s: 0.15, s1: 0.02, l: 0.6, dr: 3 }, 6, 3, 6.28); if (me) { this.J.sat = 0.15; this.J.tint = 0.6; this.tc.set(0x1f5fd0); this.J.chr = 0.03; this.zoomKick(1.2); } if (this.o.net ? w.fighters.length === 2 && w.fighters.every((q) => q.human) : me) this.slowmo(0.3, 0.42); S('perfect', me ? 1 : 0.4); break; }
          case 'muzzle': fx.burst(e.x, e.y, e.z, e.rapid ? 0.28 : e.bow ? 0.45 : 0.6, e.bow ? 0xff8fb0 : 0xffd34d, 0.09); if (!e.bow) fx.spray(4 * q, { x: e.x, y: e.y, z: e.z, k: 1, c: 0xffe9c0, s: 0.12, s1: 0.03, l: 0.35 }, 3, 2, 1, e.f.dir); break;
          case 'drum': fx.ring(e.x, e.y, e.z, e.r * 1.05, e.i === 2 ? 0xff5a4e : 0xffd166, 0.45); fx.ring(e.x, e.y + 0.3, e.z, e.r * 0.8, 0xffffff, 0.35); this.shake((0.25 + e.i * 0.2) * n, 0, 1); this.zoomKick(0.6 * n); S('drum', 1, 1 - e.i * 0.12); break;
          case 'blast': this.blast(e, n, q); S(e.kind === 'bolt' ? 'thunder' : e.kind === 'steam' ? 'steam' : e.lvl > 2 || e.big ? 'boom' : 'pop', e.kind === 'pop' ? 0.5 : 0.9); break;
          case 'tele': this.tele(e.s); if (!e.s.owner) S('warn2', 0.25); break;
          case 'shoot': this.addP(e.p); S({ photo: 'paper', inkbomb: 'whoosh', hook: 'whoosh', needle: 'cut', flare: 'pop', grav: 'wave', pearl: 'pop' }[e.p.kind] || 'whoosh', e.p.fast ? 0.32 : 0.5, e.p.fast ? 1.25 : 1); break;
          case 'projend': { const p = e.p; if (p.kind === 'bubble') this.pop(p.x, p.y, p.z, p.r); else if (p.kind === 'pearl') fx.p.add({ x: p.x, y: p.y, z: p.z, k: 4, c: 0xb98256, s: 0.1, s1: 0.5, l: 0.2, th: 0.5 }); else if (p.kind === 'inkbomb') { fx.smoke(p.x, p.y, p.z, 16 * q, 0x4a3a80, 0.8, 7); fx.ring(p.x, p.y, p.z, 3.4, 0x6a4cff, 0.5); S('steam', 0.9, 0.8); } else if (p.kind === 'photo') fx.spray(6, { x: p.x, y: p.y, z: p.z, k: 5, c: 0xfffaf0, s: 0.09, l: 0.5, g: 3, vr: 8 }, 2, 2, 6.28); break; }
          case 'reflect': fx.burst(e.x, e.y, e.z, e.soft ? 0.5 : 0.9, 0x9beaff, 0.12); S('ting', 0.5); break;
          case 'pop': this.pop(e.x, e.y, e.z, e.r); S('pop', 0.7, 1.2); break;
          case 'trap': S('bubble', 0.8); break;
          case 'grab': fx.burst(e.x, e.y, e.z, 1.1, 0xffffff, 0.12); S('grab', 0.8); if (e.f === this.hero || e.o === this.hero) { this.zoomKick(1.1); } this.slow2(e.f, e.o, e.f === this.hero || e.o === this.hero, 0.4, 0.12); break;
          case 'hook': { const f = e.f, v = e.v, end = { x: e.x, y: e.y, z: e.z }; fx.rope({ t: 0.26, a: () => ({ x: f.vis.x, y: f.vis.y + 0.95, z: f.vis.z }), b: () => (v ? { x: v.vis.x, y: v.vis.y + 0.9, z: v.vis.z } : end) }); S('whoosh', 0.7); break; }
          case 'splat': { fx.burst(e.x, e.y, e.z, 1.5, 0xffffff, 0.16); fx.p.add({ x: e.x, y: e.y, z: e.z, k: 4, c: 0xffffff, s: 0.3, s1: 1.9, e: 1, l: 0.28, th: 0.5 }); fx.spray(10 * q, { x: e.x, y: e.y, z: e.z, k: 5, c: 0xc9b8a0, s: 0.11, l: 0.6, g: 16, vr: 9, fl: 1 }, 5, 5, 2.2, Math.atan2(e.nx, e.nz)); const me = e.by === this.hero || e.f === this.hero; if (A.maybe(0.16)) S('pipe', 0.9); this.shake((me ? 0.5 : 0.2) * n, -e.nx, -e.nz); this.text({ x: e.x, y: e.y + 1.2, z: e.z, tag: SF.T('WALL', '撞牆'), c: 0, s: 1 }); this.slow2(e.by, e.f, me, 0.35, 0.1); S('splat', 0.9); break; }
          case 'chain': fx.burst(e.x, e.y, e.z, 1.5, 0xffb02e, 0.16); this.shake(0.25 * n); S('splat', 0.8, 1.15); break;
          case 'blink': fx.spray(10 * q, { x: e.x0, y: e.y0 + 0.8, z: e.z0, k: 5, c: 0xfffaf0, s: 0.13, s1: 0.04, l: 0.6, g: 2, vr: 9, dr: 2 }, 3, 3, 6.28); this.line3(e.x0, e.y0 + 0.9, e.z0, e.x1, e.y1 + 0.9, e.z1, 0xffe08a, 0.24); S('paper', 0.9); break;
          case 'charm': { const v = this.f[e.f.i]; v.st = 0.4; fx.burst(e.x, e.y, e.z, 1.7, 0xffd166, 0.18); fx.ring(e.x, e.y - 0.8, e.z, 2.4, 0xffd166, 0.4); S('clang', 1); this.shake(0.2 * n); break; }
          case 'guard': fx.p.add({ x: e.x, y: e.y, z: e.z, k: 4, c: 0x8dffd0, s: 0.6, s1: e.big ? 1.9 : 1.4, l: 0.24, th: 0.7 }); if (e.big) { fx.burst(e.x, e.y, e.z, 1.4, 0x8dffd0, 0.14); fx.spray(8 * q, { x: e.x, y: e.y, z: e.z, k: 3, st: 3, c: 0xd8fff0, s: 0.06, s1: 0.01, l: 0.25 }, 8, 3, 6.28); this.shake(0.15 * n); S('clang', 0.9); } break;
          case 'pad': fx.ring(e.x, e.y, e.z, 1.7, 0x1cc7b6, 0.35); fx.spray(12 * q, { x: e.x, y: e.y + 0.2, z: e.z, k: 3, st: 4, c: 0x9ffcf0, s: 0.07, s1: 0.01, l: 0.4 }, 2, 12, 6.28); this.f[e.f.i].an.kick(5); S('pad', 0.8); break;
          case 'bounce': fx.ring(e.x, e.y, e.z, 1.3, 0xffffff, 0.3); S('boing', 0.8, 1.1); break;
          case 'lava': fx.spray(16 * q, { x: e.x, y: e.y + 0.2, z: e.z, k: 0, c: 0xffa02c, add: 0.7, s: 0.3, s1: 0.04, l: 0.7, g: 14 }, 3, 10, 6.28); fx.smoke(e.x, e.y + 0.3, e.z, 6 * q, 0x5a4450, 0.3, 2); S('fire', 1); break;
          case 'smash': { const s = e.s, c = { hay: 0xf0c14b, crate: 0xc98a4a, cwall: 0xc98a4b, crystal: 0xb8f3ff, pillar: 0xe6cf9a, stall: 0xd98a55 }[s.tag] || V.SMASH[s.tag]; fx.spray(Math.round(18 * q), { x: e.x, y: Math.max(e.y, s.y0 + 0.6), z: e.z, k: s.tag === 'crystal' ? 2 : 5, c, s: 0.17, s1: 0.06, l: 0.9, g: 17, vr: 9, fl: 1 }, 6, 9, 6.28); fx.smoke(e.x, s.y0 + 0.3, e.z, 8 * q, 0xfff4e0, 0.7, 4); fx.ring(e.x, s.y0, e.z, 2.2, 0xffffff, 0.35); this.shake(0.2 * n); S(s.tag === 'crystal' ? 'glass' : 'crash', 0.8); if (s.tag === 'hay' && A.maybe(0.4)) S('chicken', 0.8); break; }
          case 'crackS': { const b = this.stage.brk.get(e.s); if (b) b.shake = 0.2; break; }
          case 'crack': fx.spray(5, { x: e.x, y: 0.1, z: e.z, k: 5, c: 0xeafcff, s: 0.08, l: 0.4, g: 14, vr: 9 }, 3, 4, 6.28); S('ice', 0.4); break;
          case 'tilebreak': fx.spray(14 * q, { x: e.x, y: 0.1, z: e.z, k: 5, c: 0xb8ecff, s: 0.16, s1: 0.06, l: 0.8, g: 16, vr: 9, fl: 1 }, 5, 6, 6.28); S('glass', 0.8); this.shake(0.14 * n); break;
          case 'spout': fx.beam(e.x, e.y, e.z, e.r * 0.8, 0xbdf0ff, 0.9); fx.spray(Math.round(34 * q), { x: e.x, y: e.y + 0.3, z: e.z, k: 1, c: 0xd8f6ff, s: 0.3, s1: 0.06, l: 1.0, g: 13 }, 2.2, 14, 6.28); fx.ring(e.x, e.y, e.z, e.r * 1.3, 0x9fe3f5, 0.45); S('steam', 1); this.shake(0.3 * n); break;
          case 'tileback': fx.ring(e.x, 0, e.z, 1.6, 0xb8ecff, 0.5); break;
          case 'bush': fx.spray(16 * q, { x: e.b.x, y: 0.6, z: e.b.z, k: w.stage.id === 'forge' || w.stage.id === 'lake' ? 1 : 6, c: { meadow: 0x5fb648, scales: 0xe0b04c, market: 0x4fae7a, forge: 0xf4ece4, lake: 0xffffff, keeps: 0x5fb648, quarry: 0xb98cff, harbor: 0x3fae8a }[w.stage.id] || (V.ENV[w.stage.id].bush || [0x5fb648])[0], s: 0.16, s1: 0.04, l: 0.8, g: 6, vr: 7, dr: 1 }, 4, 5, 6.28); S('leaf', 0.5); if (w.stage.id === 'meadow' && A.maybe(0.12)) S('sheep', 0.6); break;
          case 'item': break;
          case 'itemland': fx.ring(e.it.x, e.it.y - 0.3, e.it.z, 1.4, 0xffcf33, 0.4); S('item', 0.4); break;
          case 'pick': fx.spray(10, { x: e.x, y: e.y, z: e.z, k: 2, c: 0xffe066, s: 0.13, s1: 0.02, l: 0.5, dr: 3 }, 4, 3, 6.28); S('pick', e.f === this.hero ? 0.9 : 0.3); break;
          case 'use': S('use', 0.4); break;
          case 'buff': fx.beam(e.x, e.y - 0.9, e.z, 0.8, { heal: 0x9be36d, soda: 0x9be7ff, charm: 0xffd166, armor: 0xffc814 }[e.kind], 0.6); fx.spray(14, { x: e.x, y: e.y - 0.4, z: e.z, k: 2, c: { heal: 0x9be36d, soda: 0xffffff, charm: 0xffd166, armor: 0xffe066 }[e.kind], s: 0.14, s1: 0.03, l: 0.8, dr: 2 }, 2, 5, 6.28); S('heal', 0.7); if (e.kind === 'soda' && A.maybe(0.5)) setTimeout(() => S('burp', 0.8), 380); break;
          case 'ko': { const me = e.v === this.hero || e.by === this.hero, k = me ? 1 : n * 0.5; if (e.type === 'ko') { fx.burst(e.x, e.y + 0.9, e.z, 3.6, 0xffd34d, 0.26); for (let i = 0; i < 3; i++) fx.ring(e.x, e.y + 0.1 + i * 0.3, e.z, 2.6 + i * 1.7, i % 2 ? 0xffffff : 0xff5a4e, 0.5 + i * 0.12); fx.spray(26 * q, { x: e.x, y: e.y + 0.9, z: e.z, k: 2, c: 0xffe066, s: 0.24, s1: 0.03, l: 0.9, dr: 2 }, 11, 7, 6.28); this.shake(0.8 * k); if (me) { this.screenAt(e.x, e.y + 0.9, e.z); this.impact(1, e.v === this.hero ? 0xff3b30 : 0xffcf33); this.flash(0xffffff, 0.35); this.J.zoom = 0.2; this.J.lines = 1; this.J.chr = 0.035; this.push = { x: e.x, y: e.y, z: e.z, a: 0.42, t: 0, l: 0.75 }; this.zoomKick(2.2); } this.slow2(e.v, e.by, me, 0.12, 0.62); } if (me) this.quake(e.v === this.hero ? 1.2 : 1, e.v.vx, e.v.vz, e.v === this.hero ? 1 : 0.85); this.streakFx(e); S(me ? 'ko' : 'ko2', me ? 1 : 0.6); if (e.type === 'ko') VO(e.v, 'd', me ? 0.9 : 0.5, 0); if (me) { A.stir(0.7); A.duck(0.2, 0.5); if (e.v === this.hero) A.play('dramatic', 0.85); else { const t = Date.now(); void t; if (e.n > 2) A.play('airhorn', 0.8); else if (A.maybe(0.35)) setTimeout(() => A.voice(this.hero, 'l', 0.8, 0), 500); } } break; }
          case 'ringout': { const y = -5; fx.beam(e.x, y - 6, e.z, 1.6, V.teamColor(w, e.f), 0.8); fx.ring(e.x, y, e.z, 4, 0xffffff, 0.5); fx.spray(24 * q, { x: e.x, y, z: e.z, k: 2, c: V.teamColor(w, e.f), s: 0.3, s1: 0.03, l: 1, dr: 1.5 }, 7, 16, 6.28); this.shake(0.45 * n); if (e.f === this.hero || e.f.lastHitBy === this.hero) { this.flash(0xffffff, 0.25); } this.slow2(e.f, e.f.lastHitBy, e.f === this.hero || e.f.lastHitBy === this.hero, 0.3, 0.3); const by = e.f.lastHitBy, me = e.f === this.hero; S('ringout', 0.9); if (A.maybe(0.12)) S('flush', 0.8); else VO(e.f, 'd', me || by === this.hero ? 0.95 : 0.5, 0); if (me && !by) setTimeout(() => A.play(A.maybe(0.5) ? 'rimshot' : 'banjo', 0.8), 900); break; }
          case 'respawn': fx.beam(e.x, e.y, e.z, 1.2, V.teamColor(w, e.f), 0.9); S('respawn', e.f === this.hero ? 0.7 : 0.25); break;
          case 'warn': A.play(e.kind === 'tram' ? 'bell' : 'warn', 0.7); break; case 'tram': A.play('tram', 0.8); break; case 'piston': S('slam', 0.4, 0.7); break;
          case 'capture': A.play(e.t === (this.hero ? this.hero.team : 0) ? 'good' : 'bad', 0.8); break; case 'tickdown': A.play('tick', 0.8); break; case 'end': A.play('gong', 0.9); if (this.hero && A.hush) A.hush(1.6); break;
          case 'climb': case 'ledge': S('land', 0.3); fx.smoke(e.x, e.y + 0.05, e.z, 3 * q, 0xfff4e0, 0.16, 1.4); break;
          case 'roll': fx.smoke(e.x, e.y + 0.05, e.z, 6 * q, 0xfff4e0, 0.24, 2.2); S('dash', 0.4); break;
          case 'miss': this.text({ x: e.x, y: e.y + 1.0, z: e.z, tag: SF.T('MISS', '沒打中'), c: 2, s: 1, l: 0.6, miss: 1 }); S('swing1', 0.6); if (e.att === this.hero && A.maybe(0.2)) S('vibra', 0.45); fx.smoke(e.x, e.y + 0.1, e.z, 3 * q, 0xfff4e0, 0.18, 1.6); break;
          default: this.kit(e, n, q, S);
        }
      }
      w.ev.length = 0;
    }
    line3(x0, y0, z0, x1, y1, z1, c, s, n) { const d = Math.hypot(x1 - x0, y1 - y0, z1 - z0) || 1, k = 0.05; for (let i = 0; i < (n ? 3 : 1); i++) this.fx.p.add({ x: (x0 + x1) / 2, y: (y0 + y1) / 2 + (i - (n ? 1 : 0)) * 0.3, z: (z0 + z1) / 2, vx: ((x1 - x0) / d) * k, vy: ((y1 - y0) / d) * k, vz: ((z1 - z0) / d) * k, k: 3, st: d / 2 / s - 1, c, s, s1: 0.02, l: 0.34 }); }
    pop(x, y, z, r) { this.fx.p.add({ x, y, z, k: 4, c: 0xbff6ff, s: r, s1: r * 1.7, l: 0.22, th: 0.7 }); this.fx.spray(10, { x, y, z, k: 8, c: 0x7fe0ff, s: 0.1, s1: 0.03, l: 0.45, g: 9 }, 4, 3, 6.28); }
    blast(e, n, q) {
      const fx = this.fx, { x, y, z, r } = e, K = e.kind, [c1, c2] = EL[e.el] || EL.blunt;
      if (K === 'bolt') { fx.bolt(x, y - 0.4, z, 16); fx.bolt(x, y - 0.4, z, 16, 0xa9c4ff); this.flash(0xdfe8ff, 0.22 * n); }
      if (K === 'beam') fx.beam(x, y - 0.4, z, r, 0xffe9a0, 0.8);
      if (K === 'grav') { fx.p.add({ x, y, z, k: 4, c: 0xffe08a, s: r, s1: 0.2, l: 0.2, th: 0.6 }); fx.ring(x, y - 0.4, z, r * 1.4, 0xb9a7ff, 0.5); }
      if (K === 'quake') { fx.smoke(x, y - 0.4, z, Math.round(20 * q), 0xf4dfc0, r * 0.4, r * 2.6); fx.spray(14 * q, { x, y, z, k: 5, c: 0x9aa6bd, s: 0.16, s1: 0.06, l: 0.8, g: 17, vr: 9, fl: 1 }, 6, 9, 6.28); }
      if (e.big && e.el === 'fire') { fx.smoke(x, y, z, Math.round(16 * q), 0x4a3a44, r * 0.4, r * 2.4); if (n > 0.5) this.flash(0xffb02e, 0.22); }
      if (K === 'geyser') for (let i = 0; i < 18 * q; i++) fx.p.add({ x: x + (Math.random() - 0.5) * r, y, z: z + (Math.random() - 0.5) * r, vy: 9 + Math.random() * 9, vx: (Math.random() - 0.5) * 2, vz: (Math.random() - 0.5) * 2, g: 14, k: i % 3 ? 1 : 0, add: i % 3 ? 0 : 0.7, c: i % 3 ? 0xffb35c : 0xff6a1f, s: 0.34, s1: 0.06, l: 0.9 });
      if (K === 'star') { fx.beam(x, y - 0.4, z, r * 0.7, 0xd9a3ff, 0.5); fx.spray(16 * q, { x, y, z, k: 5, c: 0xe3b8ff, s: 0.16, s1: 0.05, l: 0.7, g: 15, vr: 9, fl: 1 }, 6, 8, 6.28); }
      if (K === 'icicle') fx.spray(16 * q, { x, y, z, k: 5, c: 0xc9f6ff, s: 0.17, s1: 0.05, l: 0.7, g: 15, vr: 9, fl: 1 }, 6, 8, 6.28);
      if (K === 'pop' || K === 'popcorn') fx.spray((K === 'pop' ? 7 : 16) * q, { x, y, z, k: 1, c: 0xfff3cf, s: 0.17, s1: 0.08, l: 0.8, g: 14, fl: 1 }, 5, 8, 6.28);
      if (K === 'popcorn' || e.el === 'fire') { fx.spray(Math.round(14 * q), { x, y, z, k: 0, c: 0xff8a2c, add: 0.75, s: 0.5, s1: 0.08, l: 0.45, dr: 4 }, r * 4, 5, 6.28); fx.smoke(x, y, z, Math.round(7 * q), 0x6a4a5a, r * 0.3, r * 2); }
      fx.burst(x, y + 0.2, z, r * 1.15, c1, 0.18); fx.ring(x, y - 0.4, z, r, c1, 0.42); fx.spray(Math.round(10 * q), { x, y, z, k: 3, st: 3, c: c2, s: 0.09, s1: 0.01, l: 0.35, dr: 4 }, r * 6, 7, 6.28); this.shake((K === 'pop' ? 0.06 : 0.14 + r * 0.06) * n); if (r > 2.4) this.zoomKick(0.5 * n);
    }
    tele(s) {
      const d = this.fx.disc(); if (!d) return; const u = d.m.material.uniforms, own = s.owner, mine = own && this.hero && own.team === this.hero.team; u.m.value = 0; u.c.value.set(mine ? 0x1cc7b6 : own ? 0xff7a2c : 0xff3b30); let ice = null; if (s.kind === 'icicle' || s.kind === 'star') { ice = V.prop(s.kind === 'star' ? 'shard' : 'ice'); this.scene.add(ice); }
      d.upd = (q) => { const p = 1 - s.t / s.t0; u.p.value = p; q.m.position.set(s.x, s.y + 0.07, s.z); q.m.scale.setScalar(s.r); u.al.value = mine ? 0.6 : 0.9; if (ice) { const h = Math.max(0, s.t / Math.min(40, s.t0)); ice.position.set(s.x, s.y + 0.6 + h * 9, s.z); ice.visible = s.t < 40; } if (s.gone) { if (ice) this.scene.remove(ice); return false; } if (s.kind === 'geyser' && Math.random() < 0.3) this.fx.p.add({ x: s.x, y: s.y + 0.1, z: s.z, vy: 3, k: 1, c: 0xffe0c0, s: 0.12, s1: 0.03, l: 0.4 }); };
    }
    addP(p) {
      const g = new T3.Group(); let spin = 0; if (p.kind === 'bubble') g.add(this.fx.bubble(p.r)); else { const m = V.prop(p.kind, p.kind === 'grav'); if (p.big) m.scale.setScalar(1.35); g.add(m); spin = p.kind === 'photo' ? 20 : p.kind === 'grav' ? 5 : 0; } g.position.set(p.x, p.y, p.z); this.scene.add(g); const v = { p, g, spin, t: 0, em: 0 }; this.pv.set(p, v); if (p.pullR) { const d = this.fx.disc(); if (d) { d.m.material.uniforms.c.value.set(this.hero && p.owner.team === this.hero.team ? 0xb9a7ff : 0xff7fa8); d.m.material.uniforms.m.value = 4; /* 中間濃、外圍淡，濃淡就是吸力 */ d.upd = (q) => { if (p.gone) return false; q.m.position.set(p.x, p.y - 0.45, p.z); q.m.scale.setScalar(p.pullR * Math.min(1, p.age / 10 + 0.2)); q.m.material.uniforms.al.value = 0.85 * Math.min(1, p.life / 20); }; } }
      if (p.rope) this.fx.rope({ t: 1, a: () => (p.gone ? null : { x: p.owner.vis.x, y: p.owner.vis.y + 0.95, z: p.owner.vis.z }), b: () => g.position });
    }

    /* ---------- 每幀 ---------- */
    update(dt, a, frozen) {
      const w = this.w, fx = this.fx; this.t += dt; V.time.value = (V.time.value + dt) % 1000; this.events(); this.watch(dt); const sdt = frozen ? 0 : dt * this.slow;
      for (const v of this.f) this.fighter(v, sdt, a, dt);
      this.stage.update(sdt || dt * 0.2, a, this.focus);
      for (const [p, v] of this.pv) {
        if (p.gone) { this.scene.remove(v.g); this.pv.delete(p); continue; } v.t += sdt; const x = U.lerp(p.px, p.x, a), y = U.lerp(p.py, p.y, a), z = U.lerp(p.pz, p.z, a); v.g.position.set(x, y, z); if (v.spin) v.g.rotation.y += v.spin * sdt; else v.g.rotation.y = Math.atan2(p.dirx, p.dirz); const k = Math.min(1, v.t * 9); v.g.scale.setScalar(p.life < 8 ? Math.max(0.05, p.life / 8) : 0.3 + 0.7 * k); if (p.kind === 'popcorn' || p.kind === 'inkbomb' || p.kind === 'pearl') v.g.rotation.x = v.t * 9;
        v.em += sdt; if (v.em > 0.03) { v.em = 0; const K = p.kind; if (K === 'needle' || K === 'flare') fx.p.add({ x, y, z, vx: p.dirx * 0.4, vz: p.dirz * 0.4, k: 3, st: p.big ? 9 : 6, c: K === 'needle' ? 0xff5a8a : 0xffb02e, s: p.big ? 0.09 : 0.055, s1: 0.01, l: 0.16, a: 0.8 }); else if (K === 'photo') fx.p.add({ x, y, z, k: 2, c: 0xffffff, s: 0.14, s1: 0.02, l: 0.3 }); else if (K === 'inkbomb') fx.p.add({ x, y, z, k: 1, c: 0x4a3a80, s: 0.16, s1: 0.04, l: 0.4 }); else if (K === 'grav') for (let i = 0; i < 3; i++) { const t = Math.random() * 6.28, R = p.pullR * (0.25 + Math.random() * 0.45); fx.p.add({ x: x + Math.cos(t) * R, y: y + (Math.random() - 0.3) * 1.4, z: z + Math.sin(t) * R, vx: (-Math.cos(t) - Math.sin(t) * 0.6) * R * 2.2, vz: (-Math.sin(t) + Math.cos(t) * 0.6) * R * 2.2, k: 3, st: 4, c: i ? 0xb9a7ff : 0xffe08a, s: 0.06, s1: 0.01, l: 0.42 }); } }
      }
      for (const it of w.items) { let v = this.iv.get(it); if (!v) { const g = V.prop(it.id); g.scale.setScalar(1.35); this.scene.add(g); const d = fx.disc(); if (d) { d.upd = (q) => { if (it.gone) return false; const u = q.m.material.uniforms; u.m.value = 2; u.c.value.set(0xfff3b0); const y = w.ter.ground(it.x, it.z, it.y + 0.3, 0); if (y < -20) { q.m.visible = false; return; } q.m.visible = true; q.m.position.set(it.x, y + 0.05, it.z); q.m.scale.setScalar(0.75); }; } v = { g }; this.iv.set(it, v); } v.g.position.set(it.x, it.y + 0.25 + (it.on ? Math.sin(this.t * 3 + it.x) * 0.1 : 0), it.z); v.g.rotation.y += sdt * 2; v.g.visible = it.life > 180 || Math.floor(it.life / 8) % 2 === 0; if (!it.on && Math.random() < 0.5) fx.p.add({ x: it.x, y: it.y + 0.3, z: it.z, vy: 1, k: 2, c: 0xffe066, s: 0.13, s1: 0.02, l: 0.5 }); }
      for (const [it, v] of this.iv) if (it.gone || !w.items.includes(it)) { it.gone = 1; this.scene.remove(v.g); this.iv.delete(it); }
      this.zones(sdt); this.kitTick(sdt, a); fx.update(sdt || (frozen ? 0 : dt)); if (this.core) { const z = w.rules.zone, R = w.rules; this.core.position.set(z.x, z.y + 2.5 + Math.sin(this.t * 2) * 0.15, z.z); this.core.rotation.y += dt * 1.4; this.core.children[0].material.u.uFlashC.value.set(R.own < 0 ? 0xffffff : SF.tone.ring[R.own === 0 ? 1 : 2]); this.core.children[0].material.u.uFlash.value = 0.75; }
      for (const t of this.texts) t.t += dt; this.texts = this.texts.filter((t) => t.t < t.l);
      this.juice(dt); this.camUpdate(dt); this.stage.clear(dt, this.cam, this.f.filter((v) => v.seen && v.f.state !== 'dead' && v.f.state !== 'spawn' && (v.f === this.hero || !v.f.hidden)).map((v) => ({ x: v.f.vis.x, y: v.f.vis.y, z: v.f.vis.z, size: v.f.size })));
    }
    /* ---------- 觀戰：倒下一會兒之後，鏡頭移到還活著的隊友；沒有隊友就隨機挑一個敵人。復活時回到自己 ---------- */
    watch(dt) {
      const w = this.w, h = this.hero; if (!h || this.shot) return; const down = h.state === 'dead' || h.state === 'out'; this.ghost = down && !h.waiting && !w.rules.over;
      if (this.wipe) { const q = this.wipe; q.t += dt; if (!q.done && q.t >= 0.13) { q.done = 1; this.focus = down || q.to === h ? q.to : h; this.jump = 1; } if (q.t > 0.42) this.wipe = null; if (!q.done) return; }
      if (!down) { this.wt = 0; this.wh = 0; if (this.focus !== h) this.follow(h); return; }
      if (w.rules.over) return; this.wt = (this.wt || 0) + dt; if (this.wt < 1) return; const c = this.focus, on = (f) => f.active() && !f.dummy; if (c !== h && on(c)) { this.wh = 0; return; }
      if (c !== h && (this.wh = (this.wh || 0) + dt) < 0.8) return; const L = w.fighters.filter((f) => f !== h && on(f)), pal = L.filter((f) => f.team === h.team), foe = L.filter((f) => f.team !== h.team && (!f.hidden || this.ghost)), P = pal.length ? pal : foe; if (!P.length) return; this.wh = 0;
      // 隊友挑最近的，敵人隨機
      this.follow(pal.length ? pal.reduce((a, b) => (U.hyp(a.x - h.x, a.z - h.z) <= U.hyp(b.x - h.x, b.z - h.z) ? a : b)) : P[Math.floor(Math.random() * P.length)]);
    }
    // 近的用滑的過去，太遠就快速轉場，免得整張地圖飛過去看了頭暈
    follow(f) { const F = this.fo; if (this.wipe) return; if (F && U.hyp(f.x - F.x, f.z - F.z) > 13) this.wipe = { t: 0, to: f }; else { this.focus = f; this.gl = null; this.glide = 1; } }
    zones(dt) {
      const w = this.w;
      for (const z of w.zones) if (!this.zv.has(z)) { const v = { g: new T3.Group() }; this.zv.set(z, v); this.zoneKit(z, v); this.scene.add(v.g); }
      for (const [z, v] of this.zv) { if (z.gone) { this.scene.remove(v.g); if (v.free) v.free(); this.zv.delete(z); continue; } this.zoneTick(z, v, dt); }
    }
    fighter(v, dt, a, rdt) {
      const f = v.f, fx = this.fx, w0 = this.w, hs = f.hitstop > 0 || f.haltT > 0 || this.w.freeze > 0, x = U.lerp(f.px, f.x, a), y = U.lerp(f.py, f.y, a), z = U.lerp(f.pz, f.z, a), sp = U.hyp(f.vx, f.vz) * 60; f.vis.set(x, y, z);
      this.reachUpd(v, a, dt); const gone = f.state === 'out' || (f.state === 'dead' && (!f.fly || f.sf > 46)); let vis = !gone; const foeHid = f.hidden && this.hero && f.team !== this.hero.team && !w0.seen(this.hero, f) && !(this.ghost && f === this.focus); if (foeHid) vis = false; v.g.visible = vis; v.ring.visible = v.blob.visible = vis && f.state !== 'dead'; if (v.arrow) v.arrow.visible = v.ring.visible; v.seen = vis;
      if (foeHid && !gone && w0.rules.dark && dt > 0) this.steps(v, x, y, z, sp);
      for (const k of ['shield', 'wall', 'bub', 'held', 'crown', 'tor', 'ball', 'chain']) if (!vis && v[k]) v[k].visible = false;
      if (!vis) return;
      let ox = 0, oz = 0; if (f.hitstop > 0 && v.shs && (f.state === 'hurt' || f.state === 'launch' || f.state === 'dead')) { const k = Math.sin(this.t * 95) * v.shs * Math.min(1, f.hitstop / 6); ox = v.shx * k; oz = v.shz * k; }
      v.g.position.set(x + ox, y, z + oz); let dd = U.wrap(f.dir - f.pdir); v.g.rotation.set(0, f.pdir + dd * a, 0); const fr = f.mf + (hs ? 0 : a * (f.ts || 1)) - 1; const adt = hs ? ((f.superPose && this.w.freezeF === f) || (f.haltMe && f.haltT > 6) ? dt : dt * 0.06) : dt * (f.ts || 1); v.an.update(f, Math.max(adt, 0), Math.max(0, fr), sp); if (f.state === 'dead') v.g.scale.setScalar(f.size * Math.max(0.05, 1 - f.sf / 60)); else v.g.scale.setScalar(f.size);
      // 受擊閃白與狀態色
      const U1 = v.m.mat.u; v.flash = Math.max(0, v.flash - rdt * (hs ? 5 : 9)); let fl = Math.min(1, v.flash * 1.5) * (0.55 + 0.35 * this.o.flash), c = v.fc; const mv = f.move;
      // 狀態色：受擊＝閃白、躺地與掛邊＝持續發白、防擊退＝金黃。這三種優先於其他狀態
      const cc = v.cc || (v.cc = new T3.Color()), hit = f.state === 'hurt' || f.state === 'launch' || f.state === 'trap' || f.state === 'held' || f.state === 'swirl', low = f.state === 'down' || f.state === 'ledge' || f.state === 'getup' || f.state === 'roll' || f.state === 'climb' || f.mv === 'gu', arm = f.armored() && f.boss < 2;
      if (hit) { fl = Math.max(fl, 0.3 + 0.5 * (0.5 + 0.5 * Math.sin(this.t * 38)) * (0.6 + 0.4 * this.o.flash)); c = cc.set(0xffffff); v.gl = (v.gl || 0) + rdt; if (v.gl > 0.045) { v.gl = 0; this.glitter(x, y, z, f, 0xffffff, 1.5, 0.3); } }
      else if (low) { const safe = f.isInv(); fl = safe ? 0.62 : 0.2 + 0.2 * Math.sin(this.t * 18); c = cc.set(0xffffff); v.gl = (v.gl || 0) + rdt; if (v.gl > 0.16) { v.gl = 0; this.glitter(x, y, z, f, 0xffffff, 0.5, 0.55); } }
      else if (arm) { fl = Math.max(fl * 0.6, 0.52 + 0.16 * Math.sin(this.t * 16)); c = cc.set(0xffc814); v.gl = (v.gl || 0) + rdt; if (v.gl > 0.04) { v.gl = 0; this.glitter(x, y, z, f, 0xffd93b, 2.4, 0.42); } }
      else if (fl < 0.05) { if (f.sick) { fl = 0.3 + 0.08 * Math.sin(this.t * 6); c = cc.set(0x6fd13b); } else if (f.burnT > 0) { fl = 0.22 + 0.12 * Math.sin(this.t * 22); c = cc.set(0xff6a1f); } else if (mv && mv.cue && f.mf < (mv.hits[0] ? mv.hits[0].f0 : 20)) { fl = 0.3 + 0.25 * Math.sin(this.t * 40); c = cc.set(0xfff0b0); } else if (f.wslow > 0 || f.slowT > 8) { fl = 0.26; c = cc.set(0x5c8cff); } else if (f.inv > 0 && f.state === 'free') { fl = 0.3 * (Math.sin(this.t * 26) > 0 ? 1 : 0); c = cc.set(0xffffff); } }
      // 被縫合線牽連：全身紅色警示閃爍；只是被縫住、還沒受牽連時，淡淡泛紅
      if (v.lk > 0) v.lk -= rdt; if (f.link && f.state !== 'dead' && !arm) { if (v.lk > 0) { fl = 0.5 + 0.38 * Math.sin(this.t * 40) * (0.4 + 0.6 * this.o.flash); c = cc.set(0xff1230); } else if (!hit && !low && fl < 0.2) { fl = 0.13 + 0.09 * Math.sin(this.t * 7); c = cc.set(0xff2d55); } }
      if (f.state === 'dead') fl = Math.min(fl, 0.9);
      U1.uFlash.value = fl; U1.uFlashC.value.copy(c); const e = f.empower > 0 ? 1.1 : 0.25; U1.uRim.value.set(f.empower > 0 ? 0.5 : 1, f.empower > 0 ? 0.95 : 0.95, f.empower > 0 ? 1 : 0.85, e);
      const gy = this.w.ter.ground(f.x, f.z, f.y + 0.3, 0.15); const onG = gy > -20; v.an.gy = onG ? gy : null; v.ring.visible = v.blob.visible = onG && f.state !== 'dead'; if (v.arrow) v.arrow.visible = v.ring.visible; if (onG) { const h = U.sat((y - gy) / 6), gyy = Math.min(gy, y); v.ring.position.set(x, gyy + 0.05, z); v.blob.position.set(x, gyy + 0.04, z); v.blob.scale.setScalar(f.size * (1.15 - h * 0.6)); if (v.arrow) { v.arrow.position.set(x + Math.sin(v.g.rotation.y) * 0.86, gyy + 0.06, z + Math.cos(v.g.rotation.y) * 0.86); v.arrow.rotation.y = v.g.rotation.y; } }
      // 護符、泡泡、手上道具
      if ((f.charm > 0 || v.st > 0) && !v.shield) { v.shield = fx.bubble(1.05 * f.size); v.shield.material.uniforms.c.value.set(0xffd166); this.scene.add(v.shield); } if (v.st > 0) v.st -= dt; if (v.shield) { v.shield.visible = f.charm > 0 || v.st > 0; v.shield.position.set(x, y + 0.85 * f.size, z); v.shield.material.uniforms.a.value = 0.6; }
      const gd = f.shielding(); if (gd && !v.wall) { v.wall = fx.bubble(1.3); v.wall.material.uniforms.c.value.set(0x8dffd0); this.scene.add(v.wall); } if (v.wall) { v.wall.visible = gd; if (gd) { const k = U.easeOut(U.sat((f.mf - f.move.shield[0]) / 8)); v.wall.scale.setScalar(1.3 * f.size * k * (1 + Math.sin(this.t * 14) * 0.02)); v.wall.position.set(x, y + 0.85 * f.size, z); v.wall.material.uniforms.a.value = 0.85; } }
      if (f.state === 'trap') { if (!v.bub) { v.bub = fx.bubble(1.25 * f.size); this.scene.add(v.bub); } v.bub.visible = true; v.bub.position.set(x, y + 0.8, z); } else if (v.bub) v.bub.visible = false;
      const id = f.item ? f.item.id : ''; if (id !== v.heldId) { if (v.held) this.scene.remove(v.held); v.heldId = id; v.held = id ? V.prop(id) : null; if (v.held) this.scene.add(v.held); } if (v.held) { const k = 0.72; v.held.scale.setScalar(k); v.held.visible = v.g.visible; if (id === 'tuna') { v.m.bones.handL.getWorldPosition(v.held.position); v.held.rotation.y = v.g.rotation.y; v.held.rotation.x = -0.7; v.held.scale.setScalar(k * 1.5); } else { v.held.position.set(x - Math.sin(v.g.rotation.y) * 0.1, y + 2.35 * f.size + Math.sin(this.t * 3) * 0.06, z); v.held.rotation.y += dt * 2; } }
      if (f.mv === 'tuna' && f.state === 'move' && !v.held) { /* 最後一揮後道具消失 */ }
      this.kitFighter(v, x, y, z, dt);
      // 殘影粒子
      if (dt > 0) { v.dust += dt; if (f.state === 'launch' && sp > 6 && v.dust > 0.025) { v.dust = 0; fx.p.add({ x, y: y + 0.8, z, k: 1, c: 0xffffff, a: 0.8, s: 0.26 * f.size, s1: 0.03, l: 0.4 }); } else if (f.state === 'dead' && v.dust > 0.012) { v.dust = 0; fx.p.add({ x, y: y + 0.7, z, k: 2, c: 0xffe066, s: 0.34, s1: 0.03, l: 0.6 }); } else if (f.state === 'free' && f.ground && sp > 5 && v.dust > 0.17) { v.dust = 0; fx.p.add({ x: x - Math.sin(f.dir) * 0.3, y: y + 0.08, z: z - Math.cos(f.dir) * 0.3, vy: 0.7, k: 1, c: f.gs && f.gs.slip ? 0xe8fbff : 0xfff4e0, a: 0.8, s: 0.13, s1: 0.02, l: 0.35 }); } else if (f.sodaT > 0 && v.dust > 0.06) { v.dust = 0; fx.p.add({ x, y: y + 0.1, z, k: 1, c: 0xffffff, s: 0.2, s1: 0.02, l: 0.45 }); } else if ((f.mvd && f.mvd.cue && sp > 10) && v.dust > 0.012) { v.dust = 0; fx.p.add({ x, y: y + 0.8, z, k: 0, c: f.def.color, add: 0.6, s: 0.7, s1: 0.1, l: 0.25, a: 0.7 }); } else if (f.burnT > 0 && v.dust > 0.05) { v.dust = 0; fx.p.add({ x: x + (Math.random() - 0.5) * 0.5, y: y + 0.5 + Math.random(), z, vy: 2, k: 0, add: 0.8, c: 0xff7a1f, s: 0.26, s1: 0.04, l: 0.4 }); } else if (f.empower > 0 && v.dust > 0.06) { v.dust = 0; fx.p.add({ x: x + (Math.random() - 0.5) * 0.8, y: y + Math.random() * 1.4, z: z + (Math.random() - 0.5) * 0.6, vy: 2, k: 2, c: 0x9ff4ff, s: 0.12, s1: 0.01, l: 0.4 }); } }
    }
    // 身上的亮片
    glitter(x, y, z, f, c, up, l) { const a = Math.random() * 6.283, r = 0.35 + Math.random() * 0.45; this.fx.p.add({ x: x + Math.cos(a) * r * f.size, y: y + (0.15 + Math.random() * 1.5) * f.size * (f.state === 'down' ? 0.35 : 1), z: z + Math.sin(a) * r * f.size, vy: up * (0.4 + Math.random()), k: 2, c, a: 1, s: (0.1 + Math.random() * 0.13) * f.size, s1: 0.01, l: l * (0.7 + Math.random() * 0.6), vr: 5, th: 0 }); }
    // 招式範圍與時間的光線
    reachUpd(v, a, dt) {
      const f = v.f, m = f.move, u0 = v.reach && v.reach.material.uniforms; let e = null, ph = 0; if (!this.o.reach) { if (v.reach) v.reach.visible = false; return; }
      if (m && !(f.hidden && this.hero && f.team !== this.hero.team && !this.w.seen(this.hero, f))) { const L = SF.tele(m), fr = f.mf + a - 1; for (let i = 0; i < L.length; i++) { const q = L[i]; if (fr <= q.f1 + 1) { e = q; const s0 = i ? L[i - 1].f1 + 1 : 0; ph = fr < q.f0 ? 0 : 1; v.rp = U.sat((fr - s0) / Math.max(1, q.f0 - s0)); break; } } if (!e && L.length) { e = L[L.length - 1]; ph = 2; v.rp = U.sat((fr - e.f1) / Math.max(8, (m.fin ? m.dur : e.f1 + 9) - e.f1)); } }
      if (!e) { if (v.reach) v.reach.visible = false; return; }
      if (!v.reach) { v.reach = V.reach(); this.scene.add(v.reach); }
      const r = v.reach, u = r.material.uniforms, sz = f.size, x = U.lerp(f.px, f.x, a), z = U.lerp(f.pz, f.z, a), y = U.lerp(f.py, f.y, a), gy = this.w.ter.ground(f.x, f.z, f.y + 0.3, 0.15); void u0;
      const s = Math.sin(f.dir), c = Math.cos(f.dir), off = e.k ? e.L / 2 + 0.3 : (e.off || 0) * sz; if (ph !== 1 || !e.lock) { r.position.set(x + s * off, (gy > -20 ? Math.min(gy, y) : y) + 0.075, z + c * off); r.rotation.y = f.dir; }
      u.k.value = e.k; if (e.k) u.sz.value.set(e.w * sz, e.L / 2); else u.sz.value.set(e.R * sz, e.R * sz); u.hf.value = e.arc && e.arc < 350 ? (e.arc * PI) / 360 : 3.2; u.p.value = ph ? 1 : v.rp; u.on.value = ph === 1 ? 1 : 0; const fin = ph === 2 && m.fin; u.rest.value = fin ? Math.max(0.001, 1 - v.rp) : 0; u.al.value = ph === 2 && !fin ? 0.9 * (1 - v.rp) : 1; if (ph === 2 && !fin) u.on.value = 1 - v.rp;
      u.c.value.set(SF.tone.reach[SF.side(f, this.hero)]); r.visible = true;
    }
    juice(dt) {
      const J = this.J; const d = (k, r) => (J[k] = Math.max(0, J[k] - J[k] * r * dt - 0.02 * dt));
      d('zoom', 9); d('chr', 7); d('flash', 13); d('lines', 6); d('tint', 3.2); J.imp = Math.max(0, J.imp - dt * 9); J.sat = U.damp(J.sat, 1, 3.4, dt);
      if (this.slowT > 0) { this.slowT -= dt; const u = U.sat(this.slowT / this.slow0); this.slow = U.lerp(1, this.slowTo, U.smooth(Math.min(1, u * 2.2))); if (this.slowT <= 0) { this.slow = 1; this.slowTo = 1; } } else this.slow = 1;
      if (this.post) { const p = this.post.u; p.c.value.set(this.cx, this.cy); p.zoom.value = J.zoom; p.chr.value = J.chr; p.flash.value.set(this.fc.r, this.fc.g, this.fc.b, J.imp > 0.45 ? 0 : J.flash); p.imp.value = J.imp > 0.45 ? 1 : J.imp * 1.2; p.lines.value = J.lines; p.sat.value = J.sat; p.tint.value.set(this.tc.r, this.tc.g, this.tc.b, J.tint); }
      this.trauma = Math.max(0, this.trauma - dt * 2.1); this.kvx += (-this.kx * 520 - this.kvx * 20) * Math.min(dt, 0.03); this.kvy += (-this.ky * 520 - this.kvy * 20) * Math.min(dt, 0.03); this.kx += this.kvx * Math.min(dt, 0.03); this.ky += this.kvy * Math.min(dt, 0.03); this.fkv += (-this.fk * 300 - this.fkv * 19) * Math.min(dt, 0.03); this.fk = U.clamp(this.fk + this.fkv * Math.min(dt, 0.03), -6, 3);
    }
    camUpdate(dt, snap) {
      const w = this.w, asp = this.asp || 1.7; if (this.shot) { const s = this.shot; this.cam.position.set(s.x, s.y, s.z); this.cam.fov = s.f || 34; this.cam.lookAt(s.tx, s.ty, s.tz); this.cam.updateProjectionMatrix(); return; }
      const h = this.focus; if (this.jump) { this.jump = 0; snap = 1; }
      const port = asp < 0.8, fov = port ? 46 : 35, tv = Math.tan((fov * PI) / 360), th = tv * asp, NEAR = port ? 7 : 8.5, FAR = port ? 8.6 : 10.5;
      // 鏡頭跟著自己走：自己待在畫面中央附近，附近的人只會讓視線柔和地偏過去一點、拉遠一點
      const live = h && h.state !== 'dead', hx = h ? (live ? h.vis.x : this.lx || 0) : 0, hz = h ? (live ? h.vis.z : this.lz || 0) : 0, hy = h ? (live ? (h.state === 'spawn' ? Math.min(h.vis.y, h.spawnY + 4) : Math.max(h.vis.y, -9)) : this.ly || 0) : 0; if (live) { this.lx = hx; this.lz = hz; this.ly = Math.max(-1, hy); }
      const el0 = (port ? 55 : 49) * (PI / 180), S0 = Math.sin(el0), C0 = Math.cos(el0), dmin = (port ? 15.5 : 12) * (this.o.wide || 1), dmax = port ? 24 : 19.5;
      let sx0 = 0, sz0 = 0, sw = 0, need = dmin; const D0 = this.cd || dmin;
      for (const f of w.fighters) {
        if (f === h) continue; const v = this.f[f.i], on = f.active() && f.state !== 'spawn' && !(f.hidden && h && f.team !== h.team && !w.seen(h, f)), dx = f.vis.x - hx, dz = f.vis.z - hz, d = h ? U.hyp(dx, dz) : 0; v.cin = on && d < (v.cin ? FAR : NEAR); const g = v.cin ? 1 : 0; v.cw = snap ? g : U.clamp((v.cw || 0) + (g ? 1.6 : -1.1) * dt, 0, 1);
        if (v.cw > 0) { const k = U.smooth(v.cw), foe = !h || f.team !== h.team, m = k * (foe ? 1 : 0.45) * (h ? U.sat(1.25 - d / FAR) : 1); sx0 += dx * m; sz0 += dz * m; sw += m; const q = Math.max(Math.abs(dx) / th, (Math.abs(dz) * S0) / tv) / 0.98 + dz * C0; need = Math.max(need, U.lerp(dmin, q, k)); }
      }
      let px = 0, py = 0, pz = 0, pa = 0; if (this.push) { const p = this.push; p.t += dt; const u = p.t / p.l; if (u >= 1) this.push = null; else { pa = p.a * Math.min(1, u * 7) * (1 - U.smooth(U.sat((u - 0.55) / 0.45))); px = p.f ? p.f.x : p.x; py = p.f ? p.f.y : p.y; pz = p.f ? p.f.z : p.z; } }
      // 視線偏移：朝附近的人偏過去，但自己離中央最多就這麼遠；慢慢移動，不會跟著人群晃
      let ox = 0, oz = 0; if (sw > 0) { const k = h ? 0.4 : 1; ox = (sx0 / Math.max(1, sw)) * k; oz = (sz0 / Math.max(1, sw)) * k; } if (h) { const mx = (port ? 0.3 : 0.2) * D0 * th, mz = ((port ? 0.13 : 0.17) * D0 * tv) / S0; ox = mx * Math.tanh(ox / mx); oz = mz * Math.tanh(oz / mz); }
      const T = U.clamp(need * (h ? 0.94 : 1), dmin, dmax); if (snap || this.zt === undefined || Math.abs(T - this.zt) > this.zt * 0.07) this.zt = T; // 距離差一點點就不動，免得一直伸縮
      const ease = (r) => (snap ? 1 : 1 - Math.exp(-r * dt)), L = this.lk || (this.lk = { x: 0, z: 0, vx: 0, vz: 0 }); if (snap) { L.x = ox; L.z = oz; L.vx = L.vz = 0; } else { const W2 = 2.6, st = Math.min(dt, 0.05); for (const [a, b, t] of [['x', 'vx', ox], ['z', 'vz', oz]]) { L[b] += ((t - L[a]) * W2 * W2 - L[b] * 2 * W2) * st; L[a] += L[b] * st; } }
      this.cz1 = snap || this.cz1 === undefined ? this.zt : this.cz1 + (this.zt - this.cz1) * ease(this.zt > this.cz1 ? 2.2 : 1.1); this.cd += (this.cz1 - this.cd) * ease(3);
      const F = this.fo || (this.fo = { x: hx, y: hy, z: hz }), up = port ? 0.9 : 0.75, ty = h ? hy * 0.8 : 0, lag = ease(7.5); F.x += (hx - F.x) * lag; F.z += (hz - F.z) * lag; F.y += (ty - F.y) * ease(h && h.ground ? 5 : 2.4); if (snap) { F.x = hx; F.z = hz; F.y = ty; }
      // 換人看的時候：從原本的位置滑過去，半秒到位
      if (this.glide) { this.glide = 0; this.gl = { x: this.gx - hx, z: this.gz - hz, t: 0 }; } let gk = 0; if (this.gl && !snap) { const q = this.gl; q.t += dt; gk = 1 - U.smooth(Math.min(1, q.t / 0.55)); F.x = hx + q.x * gk; F.z = hz + q.z * gk; if (gk <= 0) this.gl = null; } this.gx = F.x; this.gz = F.z;
      const back = port ? -0.12 * this.cd * tv / S0 : 0; this.cp.set(F.x + L.x, F.y + up, F.z + L.z - back);
      const el = el0 - pa * 14 * (PI / 180), se = Math.sin(el), ce = Math.cos(el); let d = this.cd * (1 - pa * 0.45), cx = U.lerp(this.cp.x, px, pa), cy = U.lerp(this.cp.y, py + 0.6, pa), cz = U.lerp(this.cp.z, pz, pa);
      // 最後一道保證：平滑或特寫之後，玩家若快出框就把鏡頭拉回來
      if (live && !gk) for (let i = 0; i < 4; i++) { const s = h.size || 1, X = (p) => p, mg = port ? [0.86, -0.46, 0.84] : [0.86, -0.8, 0.82]; void X; const dx = hx - cx, dz = hz - cz; let lo = 9, hi = -9, dp = d; for (const q of [0, 1.8 * s]) { const dy = hy + q - cy; dp = Math.max(1, d - dy * se - dz * ce); const Y = (dy * ce - dz * se) / (dp * tv); lo = Math.min(lo, Y); hi = Math.max(hi, Y); } const nx = dx / (dp * th), ox = Math.abs(nx) > mg[0] ? nx - Math.sign(nx) * mg[0] : 0, oy = hi > mg[2] ? hi - mg[2] : lo < mg[1] ? lo - mg[1] : 0; if (!ox && !oy) break; cx += ox * dp * th; const u = oy * dp * tv; cy += u * ce * 0.6; cz -= (u * (1 - ce * ce * 0.6)) / se; if (!pa && !snap) { this.fo.x += cx - this.cp.x; this.fo.z += cz - this.cp.z; this.cp.x = cx; this.cp.z = cz; } }
      const tr = this.trauma * this.trauma * this.o.shake, t = this.t * 38; const sx = this.kx * 0.05 + tr * 0.42 * (Math.sin(t) + Math.sin(t * 1.7 + 2)) * 0.5, sy = this.ky * 0.05 + tr * 0.36 * (Math.sin(t * 1.3 + 1) + Math.sin(t * 2.1)) * 0.5;
      let qx = 0, qy = 0, qr = 0; if (this.qk) { const q = this.qk; q.t += dt; const u = q.t / q.l; if (u >= 1) this.qk = null; else { const e = q.a * (1 - u) * (1 - u), T = q.t, D = this.cd / 13; qx = e * D * (q.x * 0.95 * Math.cos(T * 58) + 0.35 * Math.sin(T * 83 + 1)); qy = e * D * (-q.z * 0.55 * Math.cos(T * 58) + 0.5 * Math.sin(T * 71)); qr = e * 0.055 * Math.sin(T * 49 + 0.6); } }
      this.cam.fov = fov + this.fk; const aim = (k) => { const X = sx + qx * k, Y = sy + qy * k; this.cam.position.set(cx + X, cy + se * d + Y, cz + ce * d); this.cam.lookAt(cx + X * 0.75, cy + Y * 0.75, cz); this.cam.rotateZ(tr * 0.03 * Math.sin(t * 0.9) + this.kx * 0.0016 + qr * k); this.cam.updateProjectionMatrix(); }; aim(1);
      // 再怎麼晃，正在看的人都要留在畫面裡
      if ((qx || qy) && live) for (let k = 0.6; k > -0.1; k -= 0.3) { this.cam.updateMatrixWorld(); let m = 0; for (const y of [0.1, 1.6 * (h.size || 1)]) { const v = this.pj || (this.pj = new T3.Vector3()); v.set(hx, hy + y, hz).project(this.cam); m = Math.max(m, Math.abs(v.x), Math.abs(v.y)); } if (m < 0.96) break; aim(Math.max(0, k)); }
      // 大場景：陰影範圍跟著鏡頭走。位置對齊陰影貼圖的格子，影子邊緣才不會閃
      if ((this.w.stage.big || (this.w.stage.nav || [0])[0] > 15) && this.sun.castShadow) { const L = this.sun, D = this.sd || (this.sd = L.position.clone()), q = this.sq || (this.sq = new T3.Quaternion().setFromRotationMatrix(new T3.Matrix4().lookAt(D, new T3.Vector3(), new T3.Vector3(0, 1, 0)))), v = new T3.Vector3(cx, 0, cz).applyQuaternion(q.clone().invert()), u = 38 / L.shadow.mapSize.x; v.x = Math.round(v.x / u) * u; v.y = Math.round(v.y / u) * u; v.applyQuaternion(q); L.target.position.copy(v); L.position.copy(v).add(D); L.target.updateMatrixWorld(); }
    }
    dispose() { for (const v of this.zv.values()) if (v.free) v.free(); if (this.zp) this.zapFree(); this.sun.dispose(); /* 連同陰影貼圖，不丟的話每打一場就多佔 8 MB */ for (const v of this.f) v.m.dispose(); for (const v of this.f) for (const k of ['ring', 'blob', 'arrow', 'reach']) if (v[k] && v[k].geometry) v[k].geometry.dispose(); this.stage.dispose(); this.scene.traverse((o) => { if (o.isMesh && o.material && o.material.dispose && !o.material.isMeshToonMaterial && !V.spare(o.material)) o.material.dispose(); }); this.fx.p.geo.dispose(); }
  }
  V.View = View; V.EL = EL;
})();
