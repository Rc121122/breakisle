// 繪圖底層：幾何拼裝器、卡通材質、描邊、程序貼圖、後製
(function () {
  const { U } = SF, T3 = THREE, V = (SF.V = SF.V || {});
  const D2R = Math.PI / 180;
  T3.ColorManagement.enabled = false;

  /* ---------- 幾何拼裝：把很多小零件併成一個網格，減少繪製次數 ---------- */
  const cache = {}, memo = (k, f) => cache[k] || (cache[k] = f());
  const rbox = (w, h, d, r, s) => memo(`rb${w},${h},${d},${r},${s}`, () => {
    s = s || 3; const g = new T3.BoxGeometry(w, h, d, s, s, s), p = g.attributes.position, n = g.attributes.normal; r = Math.min(r, w / 2, h / 2, d / 2);
    const iw = w / 2 - r, ih = h / 2 - r, id = d / 2 - r, v = new T3.Vector3(), c = new T3.Vector3();
    // 中段頂點往角落推，圓角才會集中在邊緣
    const snap = (x, half, inner) => (Math.abs(x) >= half - 1e-4 ? x : Math.sign(x) * inner);
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i); v.set(snap(v.x, w / 2, iw), snap(v.y, h / 2, ih), snap(v.z, d / 2, id));
      c.set(U.clamp(v.x, -iw, iw), U.clamp(v.y, -ih, ih), U.clamp(v.z, -id, id)); v.sub(c); if (v.lengthSq() < 1e-9) v.fromBufferAttribute(n, i); v.normalize();
      n.setXYZ(i, v.x, v.y, v.z); p.setXYZ(i, c.x + v.x * r, c.y + v.y * r, c.z + v.z * r);
    }
    return g;
  });
  const flat = (g) => { const q = g.index ? g.toNonIndexed() : g; q.computeVertexNormals(); return q; };
  class GB {
    constructor(bones, bind) { this.p = []; this.n = []; this.o = []; this.c = []; this.g = []; this.u = []; this.b = []; this.ix = []; this.bones = bones; this.bind = bind; this.m = new T3.Matrix4(); this.st = []; }
    push(x, y, z, ry, s, rx, rz) { this.st.push(this.m.clone()); this.m.multiply(new T3.Matrix4().compose(new T3.Vector3(x, y, z), new T3.Quaternion().setFromEuler(new T3.Euler((rx || 0) * D2R, (ry || 0) * D2R, (rz || 0) * D2R)), typeof s === 'object' ? new T3.Vector3(...s) : new T3.Vector3(s || 1, s || 1, s || 1))); return this; }
    pop() { this.m = this.st.pop(); return this; }
    // o: rot 角度、c2 底部漸層色、glow 自發光、uv
    add(geo, bone, x, y, z, sx, sy, sz, col, o) {
      o = o || {}; const r = o.rot || [0, 0, 0], base = this.p.length / 3, P = geo.attributes.position, N = geo.attributes.normal, uv = geo.attributes.uv;
      const m = new T3.Matrix4().compose(new T3.Vector3(x, y, z), new T3.Quaternion().setFromEuler(new T3.Euler(r[0] * D2R, r[1] * D2R, r[2] * D2R, o.ord || 'XYZ')), new T3.Vector3(sx, sy, sz));
      let bi = 0; if (this.bones) { bi = this.bones.indexOf(bone); const q = this.bind[bone]; m.premultiply(new T3.Matrix4().makeTranslation(q[0], q[1], q[2])); } m.premultiply(this.m);
      const nm = new T3.Matrix3().getNormalMatrix(m), v = new T3.Vector3(), n = new T3.Vector3(), c1 = new T3.Color(col), c2 = o.c2 === undefined ? null : new T3.Color(o.c2);
      if (!geo.boundingBox) geo.computeBoundingBox(); const bb = geo.boundingBox, hy = bb.max.y - bb.min.y || 1;
      if (!geo.userData.sm) { const map = {}, sm = new Float32Array(P.count * 3), K = (i) => `${P.getX(i).toFixed(3)},${P.getY(i).toFixed(3)},${P.getZ(i).toFixed(3)}`; for (let i = 0; i < P.count; i++) { const k = K(i), a = map[k] || (map[k] = [0, 0, 0]); a[0] += N.getX(i); a[1] += N.getY(i); a[2] += N.getZ(i); } for (let i = 0; i < P.count; i++) { const a = map[K(i)], l = Math.hypot(a[0], a[1], a[2]) || 1; sm[i * 3] = a[0] / l; sm[i * 3 + 1] = a[1] / l; sm[i * 3 + 2] = a[2] / l; } geo.userData.sm = sm; }
      const sm = geo.userData.sm, flip = m.determinant() < 0;
      for (let i = 0; i < P.count; i++) {
        v.fromBufferAttribute(P, i); const t = (v.y - bb.min.y) / hy; v.applyMatrix4(m); this.p.push(v.x, v.y, v.z);
        n.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); this.n.push(n.x, n.y, n.z);
        n.set(sm[i * 3], sm[i * 3 + 1], sm[i * 3 + 2]).applyMatrix3(nm).normalize(); this.o.push(n.x, n.y, n.z);
        if (c2) this.c.push(U.lerp(c2.r, c1.r, t), U.lerp(c2.g, c1.g, t), U.lerp(c2.b, c1.b, t)); else this.c.push(c1.r, c1.g, c1.b);
        this.g.push(o.glow || 0); this.b.push(bi); if (o.wuv) this.u.push(v.x * o.wuv, v.z * o.wuv); else if (uv) this.u.push(uv.getX(i), uv.getY(i)); else this.u.push(0, 0);
      }
      if (this.oc) for (let i = 0; i < P.count; i++) this.oc.push(this.oi);
      const I = geo.index; const tri = (a, b, c) => (flip ? this.ix.push(base + a, base + c, base + b) : this.ix.push(base + a, base + b, base + c));
      if (I) for (let i = 0; i < I.count; i += 3) tri(I.getX(i), I.getX(i + 1), I.getX(i + 2)); else for (let i = 0; i < P.count; i += 3) tri(i, i + 1, i + 2);
      return this;
    }
    sph(b, x, y, z, rx, ry, rz, c, o) { const s = (o && o.seg) || 12; return this.add(memo('s' + s, () => new T3.SphereGeometry(1, s, Math.max(5, Math.round(s * 0.7)))), b, x, y, z, rx, ry, rz, c, o); }
    box(b, x, y, z, w, h, d, c, o) { const r = o && o.r !== undefined ? o.r : 0.05; return this.add(r ? rbox(w, h, d, r, (o && o.seg) || 3) : memo('bx', () => new T3.BoxGeometry(1, 1, 1)), b, x, y, z, r ? 1 : w, r ? 1 : h, r ? 1 : d, c, o); }
    cyl(b, x, y, z, rt, rb, h, c, o) { const s = (o && o.seg) || 12, op = !!(o && o.open); return this.add(memo(`c${(rt / Math.max(rb, 1e-3)).toFixed(3)},${s},${op}`, () => new T3.CylinderGeometry(rt / Math.max(rb, 1e-3), 1, 1, s, 1, op)), b, x, y, z, Math.max(rb, 1e-3), h, Math.max(rb, 1e-3), c, o); }
    cone(b, x, y, z, r, h, c, o) { const s = (o && o.seg) || 10; return this.add(memo('k' + s, () => new T3.ConeGeometry(1, 1, s)), b, x, y, z, r, h, r, c, o); }
    cap(b, x, y, z, r, l, c, o) { return this.add(memo(`p${(l / r).toFixed(2)}`, () => new T3.CapsuleGeometry(1, l / r, 3, 10)), b, x, y, z, r, r, r, c, o); }
    tor(b, x, y, z, R, r, c, o) { const a = (o && o.arc) || 360; return this.add(memo(`t${(r / R).toFixed(3)},${a}`, () => new T3.TorusGeometry(1, r / R, 6, 18, a * D2R)), b, x, y, z, R, R, R, c, o); }
    lathe(b, x, y, z, pts, c, o) { const s = (o && o.seg) || 18; return this.add(memo('l' + s + pts.join(), () => new T3.LatheGeometry(pts.map((p) => new T3.Vector2(p[0], p[1])), s)), b, x, y, z, 1, 1, 1, c, o); }
    // 摺紙面片：給三角形清單，雙面
    tri(b, x, y, z, list, c, o) { const g = memo('f' + list.join(), () => { const a = []; for (const t of list) { a.push(...t); a.push(t[0], t[1], t[2], t[6], t[7], t[8], t[3], t[4], t[5]); } const q = new T3.BufferGeometry(); q.setAttribute('position', new T3.Float32BufferAttribute(a, 3)); q.computeVertexNormals(); return q; }); return this.add(g, b, x, y, z, 1, 1, 1, c, o); }
    poly(b, x, y, z, w, h, d, sides, c, o) { return this.add(memo(`y${sides},${(o && o.taper) || 0}`, () => flat(new T3.CylinderGeometry((o && o.taper) || 0, 1, 1, sides))), b, x, y, z, w, h, d, c, o); }
    ico(b, x, y, z, sx, sy, sz, c, o) { const s = (o && o.jit) || 0; return this.add(memo('i' + s, () => { const g = new T3.IcosahedronGeometry(1, 1), p = g.attributes.position, r = U.rng(77 + s), m = {}; for (let i = 0; i < p.count; i++) { const k = p.getX(i).toFixed(2) + p.getY(i).toFixed(2) + p.getZ(i).toFixed(2), f = m[k] || (m[k] = 1 + (r() - 0.5) * 0.45 * (s ? 1 : 0)); p.setXYZ(i, p.getX(i) * f, p.getY(i) * f, p.getZ(i) * f); } return flat(g); }), b, x, y, z, sx, sy, sz, c, o); }
    build() {
      const g = new T3.BufferGeometry(), A = (n, a, s) => g.setAttribute(n, new T3.Float32BufferAttribute(a, s));
      A('position', this.p, 3); A('normal', this.n, 3); A('onrm', this.o, 3); A('color', this.c, 3); A('glow', this.g, 1); A('uv', this.u, 2); if (this.oc) A('occ', this.oc, 1);
      if (this.bones) { const n = this.b.length, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4); for (let i = 0; i < n; i++) { si[i * 4] = this.b[i]; sw[i * 4] = 1; } g.setAttribute('skinIndex', new T3.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new T3.BufferAttribute(sw, 4)); }
      g.setIndex(this.ix); return g;
    }
    get empty() { return !this.p.length; }
  }
  V.GB = GB;

  /* ---------- 陰影 ----------
     three 的柔邊陰影每個像素讀 17 次陰影貼圖，但位移只有半格和一格，實際只碰到 3x3 個不同的格子。
     改成 9 次各讀一次，再照原本的次數加權，算出來的影子一模一樣 */
  { const k = 'shadowmap_pars_fragment', t = T3.ShaderChunk[k], i = t.indexOf('vec2 texelSize = vec2( 1.0 ) / shadowMapSize;'), e = '( 1.0 / 17.0 );', j = t.indexOf(e);
    if (i > 0 && j > i) T3.ShaderChunk[k] = t.slice(0, i) + `vec2 tx = vec2( 1.0 ) / shadowMapSize, sp = shadowCoord.xy * shadowMapSize, sc = ( floor( sp ) + 0.5 ) * tx, sd = step( 0.5, fract( sp ) ); float sz = shadowCoord.z;
			vec3 r0 = vec3( texture2DCompare( shadowMap, sc - tx, sz ), texture2DCompare( shadowMap, sc + vec2( 0.0, - tx.y ), sz ), texture2DCompare( shadowMap, sc + vec2( tx.x, - tx.y ), sz ) );
			vec3 r1 = vec3( texture2DCompare( shadowMap, sc - vec2( tx.x, 0.0 ), sz ), texture2DCompare( shadowMap, sc, sz ), texture2DCompare( shadowMap, sc + vec2( tx.x, 0.0 ), sz ) );
			vec3 r2 = vec3( texture2DCompare( shadowMap, sc + vec2( - tx.x, tx.y ), sz ), texture2DCompare( shadowMap, sc + vec2( 0.0, tx.y ), sz ), texture2DCompare( shadowMap, sc + tx, sz ) );
			vec3 rw = vec3( 1.0 - sd.x, 2.0, sd.x );
			shadow = ( dot( r0 + r2, vec3( 1.0 ) ) + r1.x + r1.z + 2.0 * dot( r1, rw ) + dot( mix( r0, r2, sd.y ), rw ) ) * ( 1.0 / 17.0 );` + t.slice(j + e.length); }

  /* ---------- 卡通材質 ---------- */
  const ramp = new T3.DataTexture(new Uint8Array([92, 92, 92, 255, 150, 150, 150, 255, 222, 222, 222, 255, 255, 255, 255, 255]), 4, 1, T3.RGBAFormat); ramp.minFilter = ramp.magFilter = T3.NearestFilter; ramp.needsUpdate = true;
  // 角色的明暗：兩段為主，交界收得很窄，低面數也看不出稜角
  const skinRamp = (() => { const a = new Uint8Array(64 * 4); for (let i = 0; i < 64; i++) { const t = i / 63, v = 118 + 62 * U.smooth(U.sat((t - 0.3) / 0.05)) + 75 * U.smooth(U.sat((t - 0.56) / 0.05)); a.set([v, v, v, 255], i * 4); } const t = new T3.DataTexture(a, 64, 1, T3.RGBAFormat); t.minFilter = t.magFilter = T3.LinearFilter; t.needsUpdate = true; return t; })();
  const softRamp = (() => { const a = new Uint8Array(32 * 4); for (let i = 0; i < 32; i++) { const t = i / 31, v = 104 + 151 * U.smooth(U.sat((t - 0.38) / 0.36)); a.set([v, v, v, 255], i * 4); } const t = new T3.DataTexture(a, 32, 1, T3.RGBAFormat); t.minFilter = t.magFilter = T3.LinearFilter; t.needsUpdate = true; return t; })();
  const inject = (m, u, extra) => {
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + ((extra && extra.ga) || 'attribute float glow;') + ' varying float vGlow;' + ((extra && extra.vh) || '')).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + ((extra && extra.gl) || 'vGlow = glow;') + ((extra && extra.vb) || ''));
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGlow; uniform float uFlash; uniform vec3 uFlashC; uniform vec4 uRim; uniform float uTime;' + ((extra && extra.fh) || ''))
        .replace('#include <opaque_fragment>', `outgoingLight = mix(outgoingLight, diffuseColor.rgb * 1.12, vGlow);
          { float rimv = 1.0 - saturate(dot(normalize(vNormal), normalize(vViewPosition))); outgoingLight += uRim.rgb * uRim.a * smoothstep(0.62, 0.95, rimv) * (1.0 - vGlow); }
          ${(extra && extra.fb) || ''}
          outgoingLight = mix(outgoingLight, uFlashC, uFlash);\n#include <opaque_fragment>`);
    };
    m.customProgramCacheKey = () => 'toon' + ((extra && extra.key) || '');
  };
  const baseU = () => ({ uFlash: { value: 0 }, uFlashC: { value: new T3.Color(1, 1, 1) }, uRim: { value: new T3.Vector4(1, 0.95, 0.85, 0.25) }, uTime: V.time });
  V.time = { value: 0 };
  V.toon = (o) => { o = o || {}; const m = new T3.MeshToonMaterial({ vertexColors: true, gradientMap: o.soft ? softRamp : ramp, map: o.map || null, transparent: !!o.transparent, opacity: o.opacity === undefined ? 1 : o.opacity, side: o.side || T3.FrontSide }); const u = baseU(); if (o.rim) u.uRim.value.set(...o.rim); m.u = u; inject(m, u, o.extra); return m; };
  // 角色專用：貼圖上色，臉的那一塊可以換表情（uFace 往右移一格）
  V.skin = (map, rim) => { const m = new T3.MeshToonMaterial({ gradientMap: skinRamp, map }), u = baseU(); u.uFace = { value: 0 }; if (rim) u.uRim.value.set(...rim); m.u = u; inject(m, u, { key: 'skin', gl: 'vGlow = gm.x;', ga: 'attribute vec2 gm;', vh: ' uniform float uFace;', vb: ' vMapUv.x += gm.y * uFace;' }); return m; };
  V.outline = (w, col) => {
    const m = new T3.MeshBasicMaterial({ color: col === undefined ? 0x1d1426 : col, side: T3.BackSide }); m.uw = { value: w };
    m.onBeforeCompile = (s) => { s.uniforms.uW = m.uw; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 onrm; uniform float uW;').replace('#include <begin_vertex>', 'vec3 transformed = position + onrm * uW;'); };
    m.customProgramCacheKey = () => 'outl'; return m;
  };

  // 會擋住視線的高物件：平常併成一張網格。有人走到後面時，那一件超過 cut 高度的部分從網格裡拿掉（uO），改用半透明的 ghost 畫
  const TV = 'attribute float occ; varying vec2 vO; uniform vec2 uO[24];', TB = 'vec2 qO = uO[int(occ + 0.5)]; vO = vec2(qO.x, position.y - qO.y);', TF = 'if (vO.x > 0.5 && vO.y > 0.0) discard;';
  V.tall = (uO) => { const m = V.toon({ soft: 1, rim: [1, 1, 1, 0.1], extra: { key: 'tall', vh: TV, vb: TB, fh: 'varying vec2 vO;', fb: TF } }); m.u.uO = uO; return m; };
  V.tallOutline = (w, col, uO) => { const m = V.outline(w, col), c = m.onBeforeCompile; m.onBeforeCompile = (s) => { c(s); s.uniforms.uO = uO; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + TV).replace('vec3 transformed', TB + ' vec3 transformed'); s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying vec2 vO; void main() { if (vO.x > 0.5) discard; '); }; m.customProgramCacheKey = () => 'outltall'; return m; };
  V.ghost = (cut) => { const m = V.toon({ soft: 1, transparent: true, rim: [1, 1, 1, 0.1], extra: { key: 'ghost', vh: 'varying float vC; uniform float uC;', vb: 'vC = position.y - uC;', fh: 'varying float vC; uniform float uA, uLo;', fb: 'if (vC < 0.0 && uLo < 0.5) discard; diffuseColor.a = mix(1.0, uA, smoothstep(0.0, 0.3, vC));' } }); m.depthWrite = false; m.u.uC = { value: cut }; m.u.uA = { value: 1 }; m.u.uLo = { value: 0 }; return m; };

  /* ---------- 程序貼圖 ---------- */
  V.canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  // 畫好的貼圖上傳到顯示卡之後就把畫布縮掉，手機才不用留兩份；畫面資源被收回時用同一個畫法再畫一次
  const drawn = new Set(); V.redraw = () => { for (const t of drawn) t.ink(); };
  V.tex = (w, h, draw, o) => { const c = V.canvas(w, h), t = new T3.CanvasTexture(c); t.ink = () => { c.width = w; c.height = h; draw(c.getContext('2d'), w, h); t.needsUpdate = true; }; t.ink(); t.onUpdate = () => { c.width = c.height = 1; }; drawn.add(t); t.addEventListener('dispose', () => drawn.delete(t)); t.wrapS = t.wrapT = o && o.clamp ? T3.ClampToEdgeWrapping : T3.RepeatWrapping; t.anisotropy = 4; t.colorSpace = T3.NoColorSpace; return t; };

  /* ---------- 後製：放射模糊、色散、閃光、反相衝擊、暗角、輕量泛光 ---------- */
  const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  class Post {
    constructor(r) {
      this.r = r; this.cam = new T3.OrthographicCamera(-1, 1, 1, -1, 0, 1); const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); g.setAttribute('uv', new T3.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
      this.mesh = new T3.Mesh(g); this.mesh.frustumCulled = false; this.sc = new T3.Scene(); this.sc.add(this.mesh);
      const M = (f, u) => new T3.ShaderMaterial({ vertexShader: VS, fragmentShader: f, uniforms: u, depthTest: false, depthWrite: false });
      this.u = { tD: { value: null }, tB: { value: null }, c: { value: new T3.Vector2(0.5, 0.5) }, zoom: { value: 0 }, chr: { value: 0 }, flash: { value: new T3.Vector4(1, 1, 1, 0) }, imp: { value: 0 }, impC: { value: new T3.Color(0xff3b30) }, vig: { value: 0.28 }, sat: { value: 1 }, tint: { value: new T3.Vector4(0, 0, 0, 0) }, bl: { value: 0.5 }, asp: { value: 1 }, lines: { value: 0 }, t: V.time };
      this.mat = M(`varying vec2 vUv; uniform sampler2D tD, tB; uniform vec2 c; uniform float zoom, chr, imp, vig, sat, bl, asp, lines, t; uniform vec4 flash, tint; uniform vec3 impC;
        float h1(float n){ return fract(sin(n)*43758.5453); }
        void main(){
          vec2 d = vUv - c; vec3 col;
          if (zoom > 0.002) { col = vec3(0.0); float w = 0.0; for (int i = 0; i < 8; i++) { float k = float(i) / 7.0; float q = 1.0 - k * 0.55; col += texture2D(tD, c + d * (1.0 - zoom * k)).rgb * q; w += q; } col /= w; }
          else col = texture2D(tD, vUv).rgb;
          if (chr > 0.0005) { vec2 o = d * chr; col.r = mix(col.r, texture2D(tD, vUv + o).r, 0.85); col.b = mix(col.b, texture2D(tD, vUv - o).b, 0.85); }
          col += texture2D(tB, vUv).rgb * bl;
          float l = dot(col, vec3(0.299, 0.587, 0.114)); col = mix(vec3(l), col, sat);
          vec2 e = vec2(d.x * asp, d.y); float r = length(e);
          if (lines > 0.01) { float a = atan(e.y, e.x); float s = h1(floor(a * 26.0) + floor(t * 24.0) * 7.0); float m = step(0.62, s) * smoothstep(0.30 + s * 0.2, 0.85, r); col = mix(col, vec3(1.0, 0.98, 0.92), m * lines); }
          if (imp > 0.01) { float k = smoothstep(0.40, 0.46, l); vec3 two = mix(vec3(0.07, 0.04, 0.1), mix(impC, vec3(1.0, 0.97, 0.9), smoothstep(0.5, 0.56, l)), k); col = mix(col, two, imp); }
          col = mix(col, tint.rgb, tint.a * smoothstep(0.1, 0.8, r));
          col *= 1.0 - vig * smoothstep(0.35, 1.0, length(vUv - 0.5) * 1.25);
          col = mix(col, flash.rgb, flash.a);
          gl_FragColor = vec4(col, 1.0);
        }`, this.u);
      this.ub = { tD: { value: null }, px: { value: new T3.Vector2() } };
      this.bright = M(`varying vec2 vUv; uniform sampler2D tD; uniform vec2 px; void main(){ vec3 c = vec3(0.0); for (int x = -1; x <= 1; x += 2) for (int y = -1; y <= 1; y += 2) c += texture2D(tD, vUv + vec2(float(x), float(y)) * px).rgb; c *= 0.25; float m = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(0.93, 1.0, m) * smoothstep(0.16, 0.5, m - min(c.r, min(c.g, c.b))), 1.0); }`, this.ub);
      this.uc = { tD: { value: null } }; this.copy = M('varying vec2 vUv; uniform sampler2D tD; void main(){ gl_FragColor = vec4(texture2D(tD, vUv).rgb, 1.0); }', this.uc);
      this.ug = { tD: { value: null }, d: { value: new T3.Vector2() } };
      this.blur = M(`varying vec2 vUv; uniform sampler2D tD; uniform vec2 d; void main(){ vec3 c = texture2D(tD, vUv).rgb * 0.227; c += (texture2D(tD, vUv + d * 1.385).rgb + texture2D(tD, vUv - d * 1.385).rgb) * 0.316; c += (texture2D(tD, vUv + d * 3.231).rgb + texture2D(tD, vUv - d * 3.231).rgb) * 0.0703; gl_FragColor = vec4(c, 1.0); }`, this.ug);
    }
    size(w, h, ms, force) {
      if (!force && this.w === w && this.h === h && this.ms === ms) return; this.ms = ms; // 大小沒變就不要重配，手機的工具列一動就會叫一次
      for (const k of ['a', 'b', 'c']) if (this[k]) this[k].dispose(); const o = { minFilter: T3.LinearFilter, magFilter: T3.LinearFilter, generateMipmaps: false };
      this.a = new T3.WebGLRenderTarget(w, h, Object.assign({ samples: ms }, o)); const q = 4; this.b = new T3.WebGLRenderTarget(Math.max(2, (w / q) | 0), Math.max(2, (h / q) | 0), Object.assign({ depthBuffer: false }, o)); this.c = this.b.clone(); this.w = w; this.h = h; this.u.asp.value = w / h;
      // 主畫面的深度畫完就沒用了：不必縮成單一取樣再存回記憶體，手機的顯示卡省下一整趟搬運
      this.r.properties.get(this.a).__ignoreDepthValues = true;
    }
    pass(m, t) { this.mesh.material = m; this.r.setRenderTarget(t); this.r.render(this.sc, this.cam); }
    // render 自己會先清畫面。這裡不要再清一次：清完接著畫陰影，等於把空畫面白白存一趟
    // 只要畫面、不要特效：先畫到多重取樣的緩衝，再原樣貼上螢幕。這樣螢幕本身就不用再開一份多重取樣
    plain(scene, cam) { const r = this.r; r.setRenderTarget(this.a); r.render(scene, cam); const sh = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; this.uc.tD.value = this.a.texture; this.pass(this.copy, null); r.shadowMap.autoUpdate = sh; }
    render(scene, cam) {
      const r = this.r; r.setRenderTarget(this.a); r.render(scene, cam);
      const sh = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false;
      this.ub.tD.value = this.a.texture; this.ub.px.value.set(1 / this.w, 1 / this.h); this.pass(this.bright, this.b);
      this.ug.tD.value = this.b.texture; this.ug.d.value.set(1.3 / this.b.width, 0); this.pass(this.blur, this.c); this.ug.tD.value = this.c.texture; this.ug.d.value.set(0, 1.3 / this.b.height); this.pass(this.blur, this.b);
      this.u.tD.value = this.a.texture; this.u.tB.value = this.b.texture; this.pass(this.mat, null); r.shadowMap.autoUpdate = sh;
    }
  }
  V.Post = Post;
})();
