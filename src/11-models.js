// 角色模型：讀取 10x-cast.js 裡做好的成品（一張網格、一張貼圖、骨架）。造型與動作由另外的角色製作工具產生
(function () {
  const T3 = THREE, { V } = SF, C = {};
  const bytes = (s) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < u.length; i++) u[i] = b.charCodeAt(i); return u; };
  const BITS = Math.SQRT2 / 1023;
  // 四元數存成 32 位元：最大的一項不存，讀的時候算回來
  const unq = (v, o, i) => { const k = v >>> 30, a = ((v >>> 20) & 1023) * BITS - Math.SQRT1_2, b = ((v >>> 10) & 1023) * BITS - Math.SQRT1_2, c = (v & 1023) * BITS - Math.SQRT1_2, d = Math.sqrt(Math.max(0, 1 - a * a - b * b - c * c)); let n = 0; for (let j = 0; j < 4; j++) o[i + j] = j === k ? d : n === 0 ? ((n = 1), a) : n === 1 ? ((n = 2), b) : ((n = 3), c); };
  // 動作片段：存檔只留重要的格子，第一次用到時展開成每格一筆，播放時只要查表
  const clip = (c, name) => {
    if (c.clips[name] !== undefined) return c.clips[name]; const h = c.h.clips[name]; if (!h) return (c.clips[name] = null);
    let p = h[0]; const n = h[1], B = c.h.bones.length, M = c.h.mov.length, W = B * 4 + M * 3, D = new Float32Array(n * W), d = c.dv, q0 = new Float32Array(8);
    for (let b = 0; b < B; b++) { const k = d.getUint8(p), t = p + 1, v = t + k; p = v + k * 4; const o = b * 4;
      for (let i = 0; i < k; i++) { const f0 = d.getUint8(t + i), f1 = i + 1 < k ? d.getUint8(t + i + 1) : n; unq(d.getUint32(v + i * 4, true), q0, 0); if (i + 1 < k) unq(d.getUint32(v + i * 4 + 4, true), q0, 4); else for (let j = 0; j < 4; j++) q0[4 + j] = q0[j]; const s = q0[0] * q0[4] + q0[1] * q0[5] + q0[2] * q0[6] + q0[3] * q0[7] < 0 ? -1 : 1; for (let f = f0; f < f1; f++) { const u = (f - f0) / (f1 - f0); let l = 0; for (let j = 0; j < 4; j++) { const x = q0[j] * (1 - u) + q0[4 + j] * s * u; D[f * W + o + j] = x; l += x * x; } l = 1 / Math.sqrt(l || 1); for (let j = 0; j < 4; j++) D[f * W + o + j] *= l; } } }
    for (let b = 0; b < M; b++) { const k = d.getUint8(p), t = p + 1, v = t + k; p = v + k * 6; const o = B * 4 + b * 3; for (let i = 0; i < k; i++) { const f0 = d.getUint8(t + i), f1 = i + 1 < k ? d.getUint8(t + i + 1) : n, i1 = Math.min(i + 1, k - 1); for (let f = f0; f < f1; f++) { const u = (f - f0) / (f1 - f0); for (let j = 0; j < 3; j++) D[f * W + o + j] = (d.getInt16(v + i * 6 + j * 2, true) * (1 - u) + d.getInt16(v + i1 * 6 + j * 2, true) * u) / 4096; } } }
    return (c.clips[name] = { n, W, D, step: h[2], loop: h[3], len: h[3] ? n * h[2] : (n - 1) * h[2] });
  };
  const left = new Set(), wait = []; 
  V.castReady = () => { for (const f of SF.ROSTER) V.cast(f.id); return left.size ? new Promise((r) => wait.push(r)) : Promise.resolve(); }; // 十個角色都讀進來、貼圖都解開了
  const pic = (c) => { const t = (c.tex = new T3.Texture()); t.colorSpace = T3.NoColorSpace; t.anisotropy = 4; const im = new Image(), ok = () => { left.delete(c); if (!left.size) while (wait.length) wait.pop()(); }; left.add(c); im.onload = () => { t.image = im; t.needsUpdate = true; ok(); }; im.onerror = ok; im.src = c.r.t; };
  V.cast = (id) => {
    if (C[id]) return C[id]; const r = V.CAST[id], h = r.h, m = h.mesh, u = bytes(r.m), nv = m.nv, nt = m.nt, K = m.k, a = bytes(r.a), c = (C[id] = { r, h, clips: {}, dv: new DataView(a.buffer) }), g = new T3.BufferGeometry(); let p = 0;
    const take = (A, n) => { const q = new A(u.buffer, p, n); p += n * A.BYTES_PER_ELEMENT; return q; }, P = take(Int16Array, nv * 3), uv = take(Uint16Array, nv * 2), ix = take(Uint16Array, nt * 3), N = take(Int8Array, nv * 3), si = take(Uint8Array, nv * K), sw = take(Uint8Array, nv * K), fl = take(Uint8Array, nv);
    const pos = new Float32Array(nv * 3); for (let i = 0; i < pos.length; i++) pos[i] = P[i] * m.s; const pad = (s) => { const o = new Uint8Array(nv * 4); for (let i = 0; i < nv; i++) for (let j = 0; j < K; j++) o[i * 4 + j] = s[i * K + j]; return o; };
    // 描邊要沿著平均法線往外推，同一點的法線先加總
    const on = new Int8Array(nv * 4), nm = new Int8Array(nv * 4), sum = new Map(); for (let i = 0; i < nv; i++) { const k = P[i * 3] + ',' + P[i * 3 + 1] + ',' + P[i * 3 + 2]; let q = sum.get(k); if (!q) sum.set(k, (q = [0, 0, 0])); for (let j = 0; j < 3; j++) q[j] += nm[i * 4 + j] = N[i * 3 + j]; } for (let i = 0; i < nv; i++) { const q = sum.get(P[i * 3] + ',' + P[i * 3 + 1] + ',' + P[i * 3 + 2]), l = 127 / (Math.hypot(q[0], q[1], q[2]) || 1); for (let j = 0; j < 3; j++) on[i * 4 + j] = q[j] * l; }
    const gl = new Uint8Array(nv * 2); for (let i = 0; i < nv; i++) { gl[i * 2] = (fl[i] & 127) * 2; gl[i * 2 + 1] = fl[i] >> 7 ? 255 : 0; }
    const A = (n, arr, s, z) => g.setAttribute(n, new T3.BufferAttribute(arr, s, z)); A('position', pos, 3); A('normal', nm, 4, true); A('onrm', on, 4, true); A('uv', uv.slice(), 2, true); A('skinIndex', pad(si), 4); A('skinWeight', pad(sw), 4, true); A('gm', gl, 2, true); g.setIndex(new T3.BufferAttribute(ix.slice(), 1)); c.geo = g; c.p = h.p;
    // 頭有多高（離頭骨的距離）：頭像取景與王冠的位置都看它
    const H = h.bones.indexOf('head'), hy = h.p.hip + h.p.torso; let top = 0; for (let i = 0; i < nv; i++) if (si[i * K] === H && pos[i * 3 + 1] - hy > top) top = pos[i * 3 + 1] - hy; c.top = top; pic(c); return c;
  };
  const FACE = { open: 0, shut: 1, fierce: 2, hurt: 3, joy: 4 };
  class Model {
    constructor(id, o) {
      o = o || {}; const c = (this.c = V.cast(id)), h = c.h, q = o.lite; this.id = id; this.p = h.p; this.group = new T3.Group(); this.bones = {}; const list = (this.list = []);
      h.bones.forEach((n, i) => { const b = new T3.Bone(), f = h.off[i]; b.name = n; b.position.set(f[0], f[1], f[2]); this.bones[n] = b; list.push(b); if (h.par[i] >= 0) list[h.par[i]].add(b); });
      this.mat = V.skin(c.tex, o.rim); this.mesh = new T3.SkinnedMesh(c.geo, this.mat); this.mesh.add(this.bones.root); this.mesh.updateMatrixWorld(true); this.skel = new T3.Skeleton(list); this.mesh.bind(this.skel); this.mesh.frustumCulled = false; this.mesh.castShadow = !q; this.mesh.renderOrder = 3; this.group.add(this.mesh);
      this.omat = V.outline(0.02, o.outline); this.out = new T3.SkinnedMesh(c.geo, this.omat); this.out.bind(this.skel, this.mesh.bindMatrix); this.out.frustumCulled = false; this.out.renderOrder = 2; this.group.add(this.out);
      // 站在山坡後面或掛在島邊時，隔著地形也看得到原本的樣子（不塗色）。高的東西另外由場景淡掉
      if (o.xray) { this.xm = V.skin(c.tex, o.rim); Object.assign(this.xm, { blending: T3.CustomBlending, blendSrc: T3.SrcAlphaFactor, blendDst: T3.OneMinusSrcAlphaFactor, opacity: 0.78, depthFunc: T3.GreaterDepth, depthWrite: false }); for (const k of ['uFace', 'uFlash', 'uFlashC']) this.xm.u[k] = this.mat.u[k]; this.xr = new T3.SkinnedMesh(c.geo, this.xm); this.xr.bind(this.skel, this.mesh.bindMatrix); this.xr.frustumCulled = false; this.xr.renderOrder = 1; this.group.add(this.xr); }
    }
    face(n) { this.mat.u.uFace.value = FACE[n] / 5; }
    clip(n) { return clip(this.c, n); }
    dispose() { this.mat.dispose(); this.omat.dispose(); if (this.xm) this.xm.dispose(); this.skel.dispose(); }
  }
  V.Model = Model;
})();
