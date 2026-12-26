// 無瀏覽器測試環境：headless WebGL2 + 2D canvas，跑的是同一份遊戲程式碼
const W = process.env.SF_MODULES || (require('fs').existsSync('/home/user/work/node_modules') ? '/home/user/work' : require('path').join(__dirname, '..')), fs = require('fs');
const C = require(W + '/node_modules/@napi-rs/canvas'), createGL = require(W + '/gl2/node_modules/gl');
globalThis.window = globalThis; globalThis.self = globalThis;
const mk = (w = 300, h = 150) => { const c = C.createCanvas(w, h); c.style = {}; c.addEventListener = () => {}; return c; };
globalThis.document = globalThis.document || { createElement: (t) => (t === 'canvas' ? mk() : { style: {} }), createElementNS: (n, t) => (t === 'canvas' ? mk() : { style: {} }), addEventListener() {}, body: { appendChild() {} } };
// 圖片直接解開，不用等：載入程式就能像在瀏覽器裡一樣用 new Image()
globalThis.Image = class { set src(u) { const i = new C.Image(); i.src = Buffer.from(u.split(',')[1], 'base64'); const c = mk(i.width, i.height); c.getContext('2d').drawImage(i, 0, 0); this.width = i.width; this.height = i.height; this.getContext = (k) => c.getContext(k); if (this.onload) this.onload(); } };
globalThis.THREE = require(W + '/node_modules/three/build/three.cjs');
const pix = (s) => { if (s && s.getContext) { const d = s.getContext('2d').getImageData(0, 0, s.width, s.height); return new Uint8Array(d.data.buffer, d.data.byteOffset, d.data.length); } return null; };
exports.gl = (w, h) => {
  const gl = createGL(w, h, { preserveDrawingBuffer: true, antialias: true, stencil: false }, { contextType: 'webgl2' }); if (!gl) throw new Error('no gl'); globalThis.WebGL2RenderingContext = gl.constructor;
  const flip = (a, w, h) => { const o = new Uint8Array(a.length), r = w * 4; for (let y = 0; y < h; y++) o.set(a.subarray(y * r, y * r + r), (h - 1 - y) * r); return o; }; let fy = false;
  const ps = gl.pixelStorei.bind(gl); gl.pixelStorei = (k, v) => { if (k === 0x9240) { fy = !!v; return ps(k, false); } return ps(k, v); };
  const wrap = (n, wi) => { const f = gl[n].bind(gl); gl[n] = (...a) => { const s = a[a.length - 1]; if (s && s.getContext) { let d = pix(s); if (fy) d = flip(d, s.width, s.height); if (n === 'texImage2D') return f(a[0], a[1], a[2], s.width, s.height, 0, a[3], a[4], d); return f(a[0], a[1], a[2], a[3], s.width, s.height, a[a.length - 3], a[a.length - 2], d); } return f(...a); }; }; wrap('texImage2D'); wrap('texSubImage2D');
  return gl;
};
exports.renderer = (w, h) => { const gl = exports.gl(w, h), cv = { width: w, height: h, style: {}, addEventListener() {}, removeEventListener() {}, getContext: () => gl }; const r = new THREE.WebGLRenderer({ canvas: cv, context: gl, antialias: true }); r.setSize(w, h, false); r._gl = gl; return r; };
exports.grab = (r, w, h) => { const gl = r.getContext ? r.getContext() : r._gl, b = new Uint8Array(w * h * 4); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, b); const c = C.createCanvas(w, h), x = c.getContext('2d'), d = x.createImageData(w, h); for (let y = 0; y < h; y++) d.data.set(b.subarray(y * w * 4, y * w * 4 + w * 4), (h - 1 - y) * w * 4); for (let i = 3; i < d.data.length; i += 4) d.data[i] = 255; x.putImageData(d, 0, 0); return c; };
exports.save = (c, p) => fs.writeFileSync(p, c.toBuffer('image/png')); exports.C = C; exports.mk = mk;
