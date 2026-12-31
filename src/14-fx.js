// 特效：單次繪製的粒子系統、刀光、衝擊環、落點預告、飛行道具與道具模型
(function () {
  const T3 = THREE, { V, U } = SF, PI = Math.PI;
  /* 粒子形狀：0 柔光 1 卡通煙 2 四角星 3 火花條 4 圈 5 紙片 6 葉片 7 爆裂星芒 8 水珠 */
  const MAX = 1100;
  class Particles {
    constructor(scene, cap) {
      this.n = cap || MAX; this.i = 0; const n = this.n, g = new T3.InstancedBufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
      const A = (k, s) => { const a = new T3.InstancedBufferAttribute(new Float32Array(n * s), s); a.setUsage(T3.DynamicDrawUsage); g.setAttribute(k, a); return a; };
      this.a = { p: A('ip', 4), c: A('ic', 4), d: A('id', 4), s: A('is', 3) }; g.instanceCount = 0; this.geo = g; this.live = [];
      const m = new T3.ShaderMaterial({ transparent: true, depthWrite: false, blending: T3.CustomBlending, blendSrc: T3.OneFactor, blendDst: T3.OneMinusSrcAlphaFactor,
        vertexShader: `attribute vec4 ip, ic, id; attribute vec3 is; varying vec2 u; varying vec4 vc; varying vec3 vs;
          void main(){ u = position.xy; vc = ic; vs = is; vec4 mv = viewMatrix * vec4(ip.xyz, 1.0); vec2 q = position.xy; float sz = ip.w;
            if (id.w > 0.01) { vec3 dv = (viewMatrix * vec4(id.xyz, 0.0)).xyz; float L = length(dv.xy) + 1e-5; vec2 ax = dv.xy / L; q = ax * q.x * (1.0 + id.w) + vec2(-ax.y, ax.x) * q.y; }
            else { float c = cos(id.x), s = sin(id.x); q = vec2(c * q.x - s * q.y, s * q.x + c * q.y) * vec2(1.0, 1.0); if (is.x > 4.5 && is.x < 6.5) q.y *= abs(cos(id.y)) * 0.9 + 0.1; }
            mv.xy += q * sz; gl_Position = projectionMatrix * mv; }`,
        fragmentShader: `varying vec2 u; varying vec4 vc; varying vec3 vs;
          void main(){ float r = length(u), a = 0.0; vec3 c = vc.rgb; float k = vs.x;
            if (k < 0.5) a = pow(max(0.0, 1.0 - r), 1.6);
            else if (k < 1.5) { a = smoothstep(1.0, 0.93, r); float sh = smoothstep(-0.1, 0.55, dot(u, normalize(vec2(0.55, -0.85)))); c = mix(c, c * 0.72, sh); }
            else if (k < 2.5) { vec2 q = abs(u); float d = pow(q.x, 0.5) + pow(q.y, 0.5); a = smoothstep(1.0, 0.86, d); }
            else if (k < 3.5) { float w = (1.0 - abs(u.x)) * 0.95; a = smoothstep(w, w * 0.55, abs(u.y)) * step(abs(u.x), 1.0); c = mix(c, vec3(1.0), 0.6 * smoothstep(w * 0.5, 0.0, abs(u.y))); }
            else if (k < 4.5) { float t = vs.z; a = smoothstep(1.0, 0.95, r) * smoothstep(t - 0.05, t, r); }
            else if (k < 5.5) a = step(max(abs(u.x), abs(u.y)), 0.75);
            else if (k < 6.5) a = step(abs(u.y), (1.0 - u.x * u.x) * 0.5);
            else if (k < 7.5) { float an = atan(u.y, u.x) + vs.z * 6.0; float s = 0.42 + 0.58 * pow(abs(sin(an * 4.0 + vs.z * 9.0)), 6.0) * (0.55 + 0.45 * sin(an * 3.0 + vs.z * 5.0)); a = smoothstep(s, s - 0.05, r); c = mix(vec3(1.0), c, smoothstep(s * 0.45, s * 0.8, r)); }
            else { a = smoothstep(1.0, 0.9, r); c = mix(c, vec3(1.0), smoothstep(0.42, 0.3, length(u - vec2(-0.3, 0.35)))); }
            a *= vc.a; if (a < 0.004) discard; gl_FragColor = vec4(c * a, a * (1.0 - vs.y)); }` });
      this.mesh = new T3.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 20; scene.add(this.mesh);
    }
    add(o) { if (this.live.length >= this.n) this.live.shift(); const p = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, g: 0, dr: 0, s: 0.2, s1: undefined, c: 0xffffff, a: 1, a1: 0, l: 0.4, t: 0, k: 0, add: 0, st: 0, rot: Math.random() * 6.28, vr: 0, e: 0, th: 0, fl: 0 }; for (const k in o) p[k] = o[k]; p.r = ((p.c >> 16) & 255) / 255; p.gg = ((p.c >> 8) & 255) / 255; p.b = (p.c & 255) / 255; if (p.s1 === undefined) p.s1 = p.s; this.live.push(p); return p; }
    update(dt) {
      const L = this.live, A = this.a; let n = 0;
      for (let i = 0; i < L.length; i++) {
        const p = L[i]; p.t += dt; if (p.t < 0) { L[n++] = p; continue; } if (p.t >= p.l) continue; const d = Math.exp(-p.dr * dt); p.vx *= d; p.vz *= d; p.vy = p.vy * d - p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.rot += p.vr * dt; L[n++] = p;
      }
      L.length = n; let j = 0;
      for (const p of L) { if (p.t < 0) continue; const u = p.t / p.l, e = p.e ? 1 - (1 - u) * (1 - u) * (1 - u) : u; A.p.setXYZW(j, p.x, p.y, p.z, U.lerp(p.s, p.s1, e)); A.c.setXYZW(j, p.r, p.gg, p.b, U.lerp(p.a, p.a1, p.fl ? U.sat((u - 0.6) / 0.4) : u * u)); if (p.st) A.d.setXYZW(j, p.vx + 1e-4, p.vy, p.vz, p.st); else A.d.setXYZW(j, p.rot, p.rot * 1.7, 0, 0); A.s.setXYZ(j, p.k, p.add, p.k === 4 ? U.lerp(p.th, 0.99, e) : p.th); j++; }
      this.geo.instanceCount = j; for (const k in A) { A[k].needsUpdate = true; A[k].clearUpdateRanges(); A[k].addUpdateRange(0, Math.max(1, j) * A[k].itemSize); }
    }
  }
  const DR = PI / 180;
  // 揮擊的光：形狀、時間都直接從真正的判定算出來，所以光碰到哪裡就是打到哪裡，光亮著就是打得中，光散掉就是打完了。
  // md：0 橫掃的弧、1 突刺的錐、2 由上往下劈（或往上撈）的直弧、3 貼著地面往外衝的震波
  const ARC = (() => { const N = 40, v = [], ix = []; for (let i = 0; i <= N; i++) for (const k of [0, 1]) v.push(i / N, k, 0); for (let i = 0; i < N; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(v, 3)); g.setIndex(ix); return g; })();
  const arcMat = () => new T3.ShaderMaterial({ transparent: true, depthWrite: false, side: T3.DoubleSide, blending: T3.CustomBlending, blendSrc: T3.OneFactor, blendDst: T3.OneMinusSrcAlphaFactor, uniforms: { a0: { value: 0 }, a1: { value: 1 }, R: { value: 2 }, md: { value: 0 }, sl: { value: 0 }, dp: { value: 0 }, full: { value: 0 }, hd: { value: 0 }, fd: { value: 0 }, sd: { value: 0 }, wd: { value: 0 }, c: { value: new T3.Color() }, c2: { value: new T3.Color(1, 1, 1) } },
    vertexShader: `uniform float a0, a1, R, md, sl, dp, full; varying vec2 u; void main(){ u = position.xy; float x = u.x, y = u.y, a = mix(a0, a1, x), r; vec3 q;
      if (md > 1.5 && md < 2.5) { r = R * mix(0.42, 1.0, y); q = vec3(sin(a) * r * sl, sin(a) * r * 0.86, cos(a) * r); }
      else { if (md < 0.5) { float e = max(full, smoothstep(0.0, 0.16, x) * smoothstep(1.0, 0.84, x)); r = R * mix(mix(0.8, 0.34, e), 1.0, y); } else if (md < 1.5) { float k = 2.0 * x - 1.0; r = R * mix(0.14, 1.0 - 0.2 * k * k, y); } else r = R * mix(0.16, 1.0, y);
        q = vec3(sin(a) * r, sl * sin(a) * r + dp * (r / R) * (r / R), cos(a) * r); }
      gl_Position = projectionMatrix * modelViewMatrix * vec4(q, 1.0); }`,
    fragmentShader: `uniform float md, hd, fd, sd, wd, full; uniform vec3 c, c2; varying vec2 u; void main(){ float a, w, x = u.x, y = u.y, f = 1.0 - fd;
      if (md < 0.5 || (md > 1.5 && md < 2.5)) { float g = hd - x, rim = smoothstep(0.5, 0.96, y), on = max(smoothstep(-0.03, 0.0, g), md < 0.5 ? 0.3 : 0.0), s = 0.78 + 0.22 * sin(y * 30.0 + sin(x * 11.0 + sd) * 2.2);
        float lead = smoothstep(0.16, 0.0, g) * smoothstep(0.0, 0.4, y) * f; a = on * ((0.26 * smoothstep(0.0, 0.3, y) + 0.74 * rim) * s * mix(1.0, md > 1.5 ? 0.3 : 0.62, clamp(g, 0.0, 1.0)) + 0.6 * lead);
        a *= f * smoothstep(fd * 0.9 - 0.15, fd * 0.9 + 0.05, y); if (full < 0.5) a *= smoothstep(fd * 1.2 - 0.3, fd * 1.2, x); w = max(smoothstep(0.8, 0.9, y), lead * 0.9); }
      else if (md < 1.5) { float k = abs(2.0 * x - 1.0), s = 0.62 + 0.38 * sin(x * 44.0 + sd + y * 3.0); a = smoothstep(hd + 0.02, hd - 0.1, y) * smoothstep(0.0, 0.2, y) * mix(s, 1.0, smoothstep(0.62, 0.9, y)) * (1.0 - 0.35 * k);
        a = max(a, smoothstep(0.34, 0.12, k) * smoothstep(hd + 0.02, hd - 0.06, y) * smoothstep(0.0, 0.12, y)); a *= f * smoothstep(fd * 1.1 - 0.3, fd * 1.1, y); w = max(smoothstep(0.3, 0.12, k), smoothstep(0.86, 0.95, y)); }
      else { float s = 0.5 + 0.5 * sin(x * (30.0 + wd * 14.0) + sd + sin(y * 9.0 + sd) * wd * 2.0), e = hd - y; a = smoothstep(-0.02, 0.0, e) * (0.3 + 0.35 * s * smoothstep(0.1, 0.5, y) + 0.7 * smoothstep(0.2, 0.03, e)) * smoothstep(0.0, 0.25, y); a *= f * smoothstep(fd - 0.25, fd, y); w = smoothstep(0.1, 0.02, e); if (full < 0.5) a *= smoothstep(0.0, 0.02, x) * smoothstep(1.0, 0.98, x); }
      a = min(a, 1.0); if (a < 0.01) discard; vec3 k = mix(c, c2, w * 0.9); gl_FragColor = vec4(k * a, a * 0.82); }` });
  const discMat = () => new T3.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, uniforms: { p: { value: 0 }, c: { value: new T3.Color(1, 0.2, 0.1) }, m: { value: 0 }, t: V.time, al: { value: 1 } }, vertexShader: 'varying vec2 u; void main(){ u = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 u; uniform float p, m, t, al; uniform vec3 c; void main(){ float r = length(u); if (r > 1.0) discard; float a = 0.0; vec3 k = c;
      if (m < 0.5) { a = 0.16 + 0.34 * step(r, p); a = max(a, smoothstep(0.9, 0.93, r)); float an = atan(u.y, u.x); a = max(a, 0.5 * step(0.8, r) * step(0.5, fract(an * 3.8197 + t * 1.5))); k = mix(c, vec3(1.0, 0.95, 0.8), 0.55 * smoothstep(0.93, 0.96, r)); }
      else if (m < 1.5) { float w = mix(0.2, 0.02, p); float R = mix(0.3, 0.98, 1.0 - pow(1.0 - p, 3.0)); a = smoothstep(R - w, R - w * 0.3, r) * smoothstep(R + 0.015, R, r) * (1.0 - p) * 0.8; k = mix(c, vec3(1.0), 0.3); }
      else if (m < 2.5) { float an = atan(u.y, u.x) + t * 0.6; a = smoothstep(0.84, 0.88, r) * (0.55 + 0.45 * step(0.35, fract(an * 1.9099))); a += 0.12; }
      else if (m > 3.5) { float q = 1.0 - r; a = 0.05 + 0.62 * q * q; float s = fract(r * 4.0 + t * 1.1); a += 0.5 * q * smoothstep(0.75, 1.0, s); a = max(a, 0.35 * smoothstep(0.95, 0.98, r)); k = mix(c, vec3(1.0), 0.35 * q); }
      else { float an = atan(u.y, u.x); float w = 0.93 + 0.05 * sin(an * 5.0 + t * 2.0) + 0.02 * sin(an * 9.0 - t * 3.0); a = smoothstep(w, w - 0.06, r) * 0.92; k = mix(c, c * 1.35, smoothstep(0.5, 0.0, length(u - vec2(-0.25, -0.3)))); k = mix(k, vec3(1.0), 0.35 * smoothstep(w - 0.16, w - 0.08, r)); }
      gl_FragColor = vec4(k, a * al); }` });

  /* ---------- 飛行道具與道具模型 ---------- */
  const PROP = {
    popcorn(b) { b.poly(0, 0, -0.1, 0, 0.26, 0.42, 0.26, 4, 0xe63946, { rot: [180, 45, 0], taper: 0.75 }); for (const k of [-1, 1]) { b.box(0, 0.09 * k, -0.1, 0.2, 0.06, 0.4, 0.05, 0xffffff, { r: 0, rot: [-8, 0, 0] }); b.box(0, 0.09 * k, -0.1, -0.2, 0.06, 0.4, 0.05, 0xffffff, { r: 0, rot: [8, 0, 0] }); } const r = U.rng(3); for (let i = 0; i < 12; i++) b.sph(0, r.range(-0.2, 0.2), 0.14 + r() * 0.18, r.range(-0.2, 0.2), 0.1, 0.09, 0.1, i % 3 ? 0xfff6d8 : 0xffd34d, { seg: 7, glow: 0.2 }); },
    pearl(b) { b.sph(0, 0, 0, 0, 0.24, 0.24, 0.24, 0x3a2018, { c2: 0x1d100c }); b.sph(0, -0.07, 0.1, 0.13, 0.07, 0.06, 0.05, 0xffffff, { glow: 1, seg: 7 }); },
    tuna(b) { b.sph(0, 0, 0, 0, 0.2, 0.24, 0.62, 0x4f8fc9, { c2: 0xd9ecf8 }); b.cone(0, 0, 0, -0.66, 0.1, 0.3, 0x4f8fc9, { rot: [90, 0, 0] }); b.tri(0, 0, 0, -0.75, [[0, 0, 0.05, 0, 0.34, -0.28, 0, 0.02, -0.12], [0, 0, 0.05, 0, -0.02, -0.12, 0, -0.34, -0.28]], 0x34699a); b.tri(0, 0, 0.2, 0.05, [[0, 0, 0.18, 0, 0.24, -0.16, 0, 0, -0.14]], 0x34699a); for (const k of [-1, 1]) { b.sph(0, 0.15 * k, 0.05, 0.42, 0.04, 0.055, 0.045, 0xffffff); b.sph(0, 0.178 * k, 0.05, 0.43, 0.02, 0.032, 0.03, 0x1d1426); b.cone(0, 0.2 * k, -0.02, 0.0, 0.05, 0.24, 0x34699a, { rot: [60, 0, 60 * k] }); } for (const [x, y, z] of [[0.08, 0.2, 0.2], [-0.1, 0.18, -0.15], [0.05, -0.2, 0.05]]) b.ico(0, x, y, z, 0.09, 0.09, 0.09, 0xc9f3ff, { glow: 0.6 }); },
    soda(b) { b.cyl(0, 0, 0, 0, 0.19, 0.19, 0.5, 0x5cc8f0, { seg: 16, c2: 0x2f8fd0 }); b.cyl(0, 0, 0.28, 0, 0.15, 0.19, 0.06, 0xd9dde8); b.cyl(0, 0, -0.27, 0, 0.19, 0.15, 0.05, 0xd9dde8); for (const [x, y, r] of [[-0.06, 0.03, 0.09], [0.05, 0.07, 0.1], [0.1, 0, 0.08], [0, -0.02, 0.09]]) b.sph(0, x, y, 0.17, r, r * 0.8, 0.04, 0xffffff, { glow: 0.5, seg: 8 }); },
    charm(b) { b.box(0, 0, 0, 0, 0.4, 0.5, 0.12, 0xe63946, { r: 0.06 }); b.box(0, 0, 0.02, 0.055, 0.24, 0.32, 0.04, 0xffd166, { r: 0.02 }); b.box(0, 0, 0.02, 0.08, 0.05, 0.24, 0.02, 0xe63946, { r: 0 }); b.box(0, 0, 0.06, 0.08, 0.16, 0.05, 0.02, 0xe63946, { r: 0 }); b.tor(0, 0, 0.33, 0, 0.08, 0.025, 0xffd166); for (const k of [-1, 1]) b.box(0, 0.06 * k, -0.36, 0, 0.04, 0.24, 0.04, 0xffd166, { r: 0.01, rot: [0, 0, 10 * k] }); },
    bento(b) { b.cyl(0, 0, 0, 0, 0.36, 0.34, 0.2, 0xc3cad6, { seg: 20, c2: 0x8a93a8 }); b.sph(0, -0.1, 0.1, 0, 0.2, 0.08, 0.26, 0xffffff); b.sph(0, 0.14, 0.12, 0.08, 0.15, 0.07, 0.13, 0x9a5228); b.sph(0, 0.12, 0.13, -0.14, 0.11, 0.05, 0.1, 0xffffff); b.sph(0, 0.12, 0.17, -0.14, 0.05, 0.04, 0.05, 0xffb703, { glow: 0.3 }); b.sph(0, -0.1, 0.18, 0.02, 0.05, 0.03, 0.05, 0xe63946); b.tor(0, 0, 0.09, 0, 0.36, 0.025, 0xe6ebf3, { rot: [90, 0, 0] }); },
    ice(b) { b.cone(0, 0, 0, 0, 0.42, 1.8, 0xb8f3ff, { rot: [180, 0, 0], glow: 0.5, seg: 6, c2: 0xeafcff }); b.cone(0, 0.3, 0.3, 0.1, 0.2, 0.9, 0x8fd3f0, { rot: [180, 0, 0], glow: 0.4, seg: 5 }); b.cone(0, -0.25, 0.3, -0.1, 0.18, 0.8, 0x8fd3f0, { rot: [180, 0, 0], glow: 0.4, seg: 5 }); },
  };
  V.PROP = PROP;
  const pg = {}; V.propGeo = (k) => pg[k] || (pg[k] = (() => { const b = new V.GB(); PROP[k](b); return b.build(); })());
  let pm, po; V.prop = (k, noLine) => { pm = pm || V.toon({ rim: [1, 1, 1, 0.35] }); po = po || V.outline(0.02); const g = V.propGeo(k), q = new T3.Group(), m = new T3.Mesh(g, pm); m.castShadow = true; q.add(m); if (!noLine) q.add(new T3.Mesh(g, po)); return q; };
  const bubbleMat = () => new T3.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: V.time, a: { value: 1 }, c: { value: new T3.Color(0x7ff0ff) } }, vertexShader: 'varying vec3 n, v; uniform float t; void main(){ vec3 p = position * (1.0 + 0.03 * sin(t * 6.0 + position.y * 5.0)); vec4 m = modelViewMatrix * vec4(p, 1.0); n = normalize(normalMatrix * normal); v = normalize(-m.xyz); gl_Position = projectionMatrix * m; }', fragmentShader: 'varying vec3 n, v; uniform float a; uniform vec3 c; void main(){ float f = 1.0 - max(0.0, dot(n, v)); float h = smoothstep(0.93, 0.97, dot(n, normalize(vec3(-0.45, 0.6, 0.65)))); vec3 k = mix(c, vec3(1.0, 0.75, 0.95), 0.4 + 0.4 * n.y); gl_FragColor = vec4(mix(k, vec3(1.0), h), a * max(h, 0.12 + 0.75 * pow(f, 2.2))); }' });

  // 招式範圍光線：貼地的扇形或直線。蓄勢時由內往外填滿，出手瞬間變亮，收招後淡掉；收尾招會用外框倒數停頓時間
  const RG = new T3.PlaneGeometry(2, 2).rotateX(-PI / 2);
  V.reach = () => { const m = new T3.Mesh(RG, new T3.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, uniforms: { k: { value: 0 }, hf: { value: 3.2 }, p: { value: 0 }, on: { value: 0 }, al: { value: 1 }, rest: { value: 0 }, sz: { value: new T3.Vector2(1, 1) }, c: { value: new T3.Color() }, t: V.time },
    vertexShader: 'varying vec2 u; uniform vec2 sz; void main(){ u = vec2(position.x, position.z) * sz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position.x * sz.x, 0.0, position.z * sz.y, 1.0); }',
    fragmentShader: `varying vec2 u; uniform float k, hf, p, on, al, rest, t; uniform vec2 sz; uniform vec3 c; void main(){ float a = 0.0, e = 0.0, f = 0.0, w = 0.055;
      if (k < 0.5) { float r = length(u), R = sz.x, an = abs(atan(u.x, u.y)); if (r > R) discard; float side = (hf - an) * r; if (hf < 3.1 && side < 0.0) discard; float ds = hf < 3.1 ? min(R - r, side) : R - r;
        e = smoothstep(w, w * 0.45, ds); float q = r / R; f = step(q, p) * (0.35 + 0.65 * q); float lines = smoothstep(0.03, 0.0, abs(q - p)) * (1.0 - on); e = max(e, lines * 0.85);
        float br = smoothstep(0.16, 0.0, abs(fract(q * 3.0) - 0.5)) * smoothstep(0.35, 0.9, sin(atan(u.x, u.y) * 7.0 + q * 9.0 + t * 7.0)); f += br * on * 0.8;
        if (rest > 0.0) { float an2 = (atan(u.x, u.y) + hf) / (2.0 * hf); e *= step(an2, rest); f = 0.0; } }
      else { float L = sz.y * 2.0, y = u.y + sz.y; float ds = min(sz.x - abs(u.x), min(y, L - y)); e = smoothstep(w, w * 0.45, ds); float q = y / L; f = step(q, p) * (0.4 + 0.6 * q) * 0.8; e = max(e, smoothstep(0.02, 0.0, abs(q - p)) * (1.0 - on) * 0.85); f += on * 0.7 * smoothstep(0.35, 0.0, abs(fract(y * 0.7 - t * 5.0 + abs(u.x) * 0.5) - 0.5)); if (rest > 0.0) { e *= step(q, rest); f = 0.0; } }
      a = e * (rest > 0.0 ? 0.4 : 0.6 + 0.4 * on) + f * mix(0.16, 0.42, on); a = min(a, 0.95) * al; gl_FragColor = vec4(mix(c, vec3(1.0), 0.25 + 0.4 * on * e), a); }` })); m.visible = false; m.renderOrder = 7; return m; };
  class FX {
    constructor(scene, o) {
      this.sc = scene; this.o = o || {}; this.p = new Particles(scene, this.o.low ? 520 : MAX); this.arcs = []; this.discs = []; this.t = 0; const S = (this.sph = new T3.SphereGeometry(1, 24, 16)); void S;
      for (let i = 0; i < 16; i++) { const m = new T3.Mesh(ARC, arcMat()); m.visible = false; m.frustumCulled = false; m.renderOrder = 18; scene.add(m); this.arcs.push({ m, on: 0, at: 0 }); } this.did = new WeakMap();
      const dg = new T3.CircleGeometry(1, 40).rotateX(-PI / 2); for (let i = 0; i < 40; i++) { const m = new T3.Mesh(dg, discMat()); m.visible = false; m.renderOrder = 6; scene.add(m); this.discs.push({ m, free: true, t: 0, l: 0 }); }
      this.ropes = []; const rg = new T3.CylinderGeometry(0.055, 0.055, 1, 6).rotateX(PI / 2).translate(0, 0, 0.5); for (let i = 0; i < 6; i++) { const m = new T3.Mesh(rg, new T3.MeshBasicMaterial({ color: 0xffd0e0 })); m.visible = false; scene.add(m); this.ropes.push({ m, t: 0 }); }
      this.bolts = []; for (let i = 0; i < 4; i++) { const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(new Float32Array(14 * 2 * 3), 3)); const ix = []; for (let k = 0; k < 13; k++) { const a = k * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(ix); const m = new T3.Mesh(g, new T3.MeshBasicMaterial({ color: 0xfffbd0, side: T3.DoubleSide, transparent: true, depthWrite: false })); m.visible = false; m.frustumCulled = false; m.renderOrder = 21; scene.add(m); this.bolts.push({ m, t: 0 }); }
      this.beams = []; for (let i = 0; i < 3; i++) { const m = new T3.Mesh(new T3.CylinderGeometry(1, 1, 24, 28, 1, true).translate(0, 12, 0), new T3.ShaderMaterial({ transparent: true, depthWrite: false, side: T3.DoubleSide, blending: T3.AdditiveBlending, uniforms: { a: { value: 1 }, c: { value: new T3.Color(0xffe9a0) }, t: V.time }, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec2 u; uniform float a, t; uniform vec3 c; void main(){ float s = 0.6 + 0.4 * sin(u.x * 60.0 + t * 9.0); gl_FragColor = vec4(c, a * s * (1.0 - u.y) * 0.9); }' })); m.visible = false; m.renderOrder = 19; scene.add(m); this.beams.push({ m, t: 0, l: 1 }); }
    }
    get rnd() { return Math.random(); }
    // —— 發射器 ——
    spray(n, o, sp, up, spread, dir) { for (let i = 0; i < n; i++) { const a = dir === undefined ? Math.random() * 6.283 : dir + (Math.random() - 0.5) * spread, s = sp * (0.45 + Math.random() * 0.75); this.p.add(Object.assign({}, o, { vx: Math.sin(a) * s, vz: Math.cos(a) * s, vy: up * (0.3 + Math.random()) + (o.vy || 0), l: (o.l || 0.4) * (0.7 + Math.random() * 0.6), s: (o.s || 0.1) * (0.7 + Math.random() * 0.6) })); } }
    smoke(x, y, z, n, c, r, sp) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, d = Math.random() * r; this.p.add({ x: x + Math.cos(a) * d, y: y + Math.random() * 0.25, z: z + Math.sin(a) * d, vx: Math.cos(a) * sp, vz: Math.sin(a) * sp, vy: 0.6 + Math.random() * 1.4, dr: 3, k: 1, c, a: 0.95, a1: 0.5, s: 0.2 + Math.random() * 0.22, s1: 0.02, l: 0.45 + Math.random() * 0.4 }); } }
    ring(x, y, z, r, c, l, al) { const d = this.disc(); if (!d) return; d.kind = 1; d.l = l || 0.4; d.t = 0; const u = d.m.material.uniforms; u.m.value = 1; u.c.value.set(c); u.al.value = al || 0.95; d.m.position.set(x, y + 0.06, z); d.m.scale.setScalar(r); d.m.rotation.set(0, 0, 0); return d; }
    disc() { const d = this.discs.find((q) => q.free); if (!d) return null; d.free = false; d.m.visible = true; d.upd = null; d.kind = 0; d.m.material.uniforms.p.value = 0; d.m.material.uniforms.al.value = 1; return d; }
    freeDisc(d) { if (d) { d.free = true; d.m.visible = false; } }
    // 揮擊的光。招式裡的揮擊一律照判定畫（strike），不是招式的（例如丟東西）才用 s 裡寫的大小
    arc(f, s, col, col2) { if (f.mvd && f.state === 'move') return this.strike(f, f.mvd, col, col2); this.blade({ f, m: null, f0: 1, f1: 4, R: s.r, a0: s.a0 * DR, a1: s.a1 * DR, md: s.thrust ? 1 : 0, y: s.y, sl: 0, dp: 0, full: 0 }, col, col2); }
    // 一招剛開始時叫一次：每個判定配一道光。之後每格由 update 看招式走到第幾格來亮、滅
    strike(f, m, col, col2) {
      const d = this.did.get(f); if (d && d.m === m && f.mf >= d.t) { d.t = f.mf; return; } this.did.set(f, { m, t: f.mf }); const T = (V.SLASH[f.def && f.def.id] || {})[f.mv] || {}, W = m.sw || [];
      // 抓人：張開的手臂前面推著一道光，抓得到的地方就是光的邊
      const g = m.grab || m.pounce; if (g) { const R = m.grab ? 0.9 + g[2] - 0.7 : 1.45; this.blade({ f, m, f0: g[0], f1: g[1], hold: 1, R, a0: -0.85, a1: 0.85, md: 0, y: 0.85, sl: 0, dp: 0, full: 0 }, col, col2); }
      // 沒有揮擊、但一瞬間作用到一整片的技能（快門、震地、縫合）：那一刻整片一起亮，亮到哪裡就作用到哪裡
      if (!m.hits.length && m.tl) for (const q of m.tl) if (!q.k && q.f1 - q.f0 < 12) { const a = q.arc && q.arc < 350 ? (q.arc / 2) * DR : PI; this.blade(Object.assign({ f, m, f0: q.f0, f1: q.f1, R: q.R, a0: -a, a1: a, md: 3, y: 0.3, sl: 0, dp: 0, full: a === PI ? 1 : 0 }, T), T.c || col, col2); }
      for (const h of m.hits) {
        const s = W.find((q) => !q.slow) || W[W.length - 1] || {}, tilt = s.tilt || 0; const c = h.el === 'fire' ? 0xff8a2c : col; let md = T.md;
        // 判定是身體撞過去的：光貼在身體前面
        if (!h.R) { const R = h.x + h.r; this.blade(Object.assign({ f, m, f0: h.f0, f1: h.f1, hold: 1, land: h.hold, R: h.x > 0.4 ? R : h.r, a0: h.x > 0.4 ? -0.95 : -PI, a1: h.x > 0.4 ? 0.95 : PI, md: 0, y: h.y, sl: 0, dp: 0, full: h.x > 0.4 ? 0 : 1 }, T), c, col2); continue; }
        const arc = Math.min(360, h.arc), half = (arc / 2) * DR, dir = s.a1 !== undefined && s.a1 < s.a0 ? -1 : 1, all = arc >= 350; if (md === undefined) md = s.thrust || arc < 50 ? 1 : Math.abs(tilt) > 55 && arc < 130 ? 2 : 0;
        // 光畫在腰的高度：從斜上方看，才會跟腳下的地面、對手的身體對得準
        // 會打到腳下的（lo）：光的外緣往下彎
        const low = (h.lo || 0.4) > 0.9 ? -(h.lo * 0.62) : 0, o = { f, m, f0: h.f0, f1: h.f1, R: h.R, y: (s.y || 0.9) * (md === 1 ? 0.75 : 0.62), dp: low, sl: 0, full: all ? 1 : 0, dir };
        if (md === 2) { const up = T.up; this.blade(Object.assign({}, o, { md: 2, a0: (up ? -52 : 118) * DR, a1: (up ? 96 : low ? -40 : -20) * DR, dp: 0, full: 0, sl: 0.34 * (tilt < 0 ? -1 : 1), pre: 2 }), c, col2); this.blade(Object.assign({}, o, { md: 3, a0: -half, a1: half, y: low ? 0.3 : 0.16, dp: low }), c, col2); }
        else this.blade(Object.assign(o, { md, a0: -half * dir, a1: half * dir, sl: md === 0 ? Math.tan(U.clamp(tilt, -32, 32) * DR) * (all ? 0.5 : -0.8) * dir : 0 }, T), c, col2);
      }
    }
    blade(o, col, col2) { const b = this.arcs.reduce((p, q) => (!q.on ? (p.on ? q : p) : p.on && q.at < p.at ? q : p)), u = b.m.material.uniforms; Object.assign(b, { m2: null, hold: 0, land: 0, pre: 1, dir: 1 }, { on: 1, at: this.t, fr: o.m ? o.f.mf - 1 : 0, fd: 0, o }); b.m.visible = false; const z = o.f.size || 1; for (const k of ['a0', 'a1', 'md', 'sl', 'full']) u[k].value = o[k]; u.R.value = o.R * z; u.dp.value = o.dp * z; u.wd.value = o.wd || 0; u.sd.value = Math.random() * 6.28; u.c.value.set(col); u.c2.value.set(col2 === undefined ? 0xffffff : col2); u.hd.value = u.fd.value = 0; return b; }
    slash(dt) {
      for (const b of this.arcs) if (b.on) {
        const o = b.o, f = o.f, m = o.m, u = b.m.material.uniforms, live = !m || (f.mvd === m && f.mf >= b.fr - 1.5), n = dt * 60; let fr;
        if (live && !b.fd) { fr = b.fr = m ? Math.min(f.mf, Math.max(f.mf - 1, b.fr + n)) : b.fr + n; if (fr < o.f0 - (o.pre || 1)) { b.m.visible = false; continue; } }
        // 被打斷：還沒打出去就不畫；打到一半就馬上收掉
        else if (!b.fd && b.fr < o.f0 - 0.5) { b.on = 0; b.m.visible = false; continue; }
        const over = o.land ? f.ground || f.landed : fr > o.f1 + 0.5; if (b.fd || !live || over) { b.fd = Math.min(1, b.fd + n / (o.md === 3 ? 7 : 6)); if (b.fd >= 1) { b.on = 0; b.m.visible = false; continue; } }
        else { const s = o.f0 - (o.pre || 1), e = o.md === 2 ? o.f0 + 0.5 : o.md === 1 || o.md === 3 ? o.f0 + 1 : o.hold ? o.f0 + 2 : Math.max(o.f0 + 1, o.f1), k = U.sat((fr - s) / (e - s)); u.hd.value = 0.02 + 1.02 * (o.md === 3 || o.md === 1 ? U.easeOut(k) : k); const p = f.vis || f, z = f.size || 1; b.m.position.set(p.x, p.y + o.y * z, p.z); b.m.rotation.y = f.dir; }
        u.fd.value = b.fd; b.m.visible = true;
      }
    }
    burst(x, y, z, s, c, l) { this.p.add({ x, y, z, k: 7, c, s: s * 0.55, s1: s, e: 1, l: l || 0.13, a: 1, a1: 0.2, th: Math.random(), rot: Math.random() * 6 }); this.p.add({ x, y, z, k: 0, c, s: s * 1.35, s1: s * 0.6, l: (l || 0.13) * 1.4, a: 0.42, a1: 0, add: 0.7 }); }
    bolt(x, y, z, h, c) { const b = this.bolts.reduce((p, q) => (q.t < p.t ? q : p)), P = b.m.geometry.attributes.position; let ox = 0, oz = 0; for (let i = 0; i < 14; i++) { const k = i / 13, w = 0.3 * (1 - k * 0.5); if (i > 0 && i < 13) { ox += (Math.random() - 0.5) * 1.1; oz += (Math.random() - 0.5) * 0.5; } const e = 1 - k; P.setXYZ(i * 2, x + ox * e - w, y + h * (1 - k), z + oz * e); P.setXYZ(i * 2 + 1, x + ox * e + w, y + h * (1 - k), z + oz * e); } P.needsUpdate = true; b.t = 0.28; b.m.visible = true; b.m.material.color.set(c || 0xfffbd0); }
    beam(x, y, z, r, c, l) { const b = this.beams.reduce((p, q) => (q.t < p.t ? q : p)); b.t = b.l = l || 0.6; b.r = r; b.m.position.set(x, y, z); b.m.material.uniforms.c.value.set(c); b.m.visible = true; }
    rope(o) { const r = this.ropes.reduce((p, q) => (q.t < p.t ? q : p)); Object.assign(r, o); r.m.visible = true; return r; }
    update(dt) {
      this.t += dt; this.p.update(dt);
      this.slash(dt);
      for (const d of this.discs) if (!d.free) { if (d.kind === 1) { d.t += dt; if (d.t >= d.l) { this.freeDisc(d); continue; } d.m.material.uniforms.p.value = d.t / d.l; } else if (d.upd && d.upd(d, dt) === false) this.freeDisc(d); }
      for (const b of this.bolts) if (b.t > 0) { b.t -= dt; b.m.material.opacity = b.t > 0.18 ? 1 : (b.t / 0.18) * (Math.random() < 0.5 ? 0.4 : 1); if (b.t <= 0) b.m.visible = false; }
      for (const b of this.beams) if (b.t > 0) { b.t -= dt; const u = Math.max(0, b.t / b.l); b.m.material.uniforms.a.value = u; b.m.scale.set(b.r * (0.25 + 0.75 * U.easeOut(1 - u)) * (0.4 + 0.6 * u), 1, b.r * (0.25 + 0.75 * U.easeOut(1 - u)) * (0.4 + 0.6 * u)); if (b.t <= 0) b.m.visible = false; }
      for (const r of this.ropes) if (r.t > 0) { r.t -= dt; const a = r.a(), b = r.b(); if (r.t <= 0 || !a || !b) { r.t = 0; r.m.visible = false; continue; } r.m.position.set(a.x, a.y, a.z); const d = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z); r.m.scale.set(1, 1, Math.max(0.01, d)); r.m.lookAt(b.x, b.y, b.z); }
    }
    bubble(r) { const m = new T3.Mesh(this.sph, bubbleMat()); m.scale.setScalar(r); m.renderOrder = 17; return m; }
  }
  // 光的樣子跟一般規則不同的招式。cast：光是發出去的（槍口、風、震波），武器本來就不會伸到那麼遠，檢查工具不挑
  V.SLASH = { rumble: { a3: { md: 0 }, a4: { md: 2, up: 1, cast: 1 }, sk: { md: 3, cast: 1 } }, inkwell: { a3: { md: 0 } }, flurry: { sk: { md: 3, wd: 1, y: 0.6, cast: 1 } }, skid: { a4: { md: 1, cast: 1 }, aa: { md: 1, cast: 1 } }, cobble: { a2: { cast: 1 } }, dewcap: { sk: { c: 0x8dffb0 } }, flick: { aa: { md: 1 }, sk: { c: 0xfff0b8, y: 0.6 }, ul: { c: 0xfff0b8, y: 0.6 } } };
  V.FX = FX;
})();
