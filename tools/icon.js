// 產生 App 圖示。node icon.js <輸出資料夾> [預覽用動作 影格]
const E = require('./env'), path = require('path'); for (const w of [700, 900]) E.C.GlobalFonts.registerFromPath(path.join(__dirname, `../assets/sf-${w}.ttf`), 'SF Sans');
const SF = require('./load')(12), V = SF.V, T = THREE, N = 1024, r = E.renderer(64, 64); r.outputColorSpace = T.LinearSRGBColorSpace; r.setClearColor(0, 0);
const [, , out = '/tmp', clip = 'a2', fr = '8', id = 'rumble'] = process.argv;
const s = new T.Scene(); s.add(new T.HemisphereLight(0xffffff, 0x9a7ab0, 1.9)); const d = new T.DirectionalLight(0xfff0dc, 2.5); d.position.set(-3, 6, 6); s.add(d);
const m = new V.Model(id, {}), a = new V.Animator(m, SF.fighter(id)); a.debug(clip, +fr); m.group.rotation.y = +(process.argv[6] || -0.5); s.add(m.group); const c = new T.PerspectiveCamera(30, 1, 0.1, 30); const cz = +(process.argv[7] || 3.05), cy = +(process.argv[8] || 1.08); c.position.set(0.2, cy + 0.32, cz); c.lookAt(+(process.argv[9] || -0.04), cy, 0);
const rt = new T.WebGLRenderTarget(N, N, { samples: 4 }); r.setRenderTarget(rt); r.clear(); r.render(s, c); const b = new Uint8Array(N * N * 4); r.readRenderTargetPixels(rt, 0, 0, N, N, b);
const f = E.C.createCanvas(N, N), fx = f.getContext('2d'), im = fx.createImageData(N, N); for (let y = 0; y < N; y++) im.data.set(b.subarray(y * N * 4, (y + 1) * N * 4), (N - 1 - y) * N * 4); fx.putImageData(im, 0, 0);
// 底圖：放射光加一座裂開的浮島
const draw = (n, k, dy) => {
  const o = E.C.createCanvas(n, n), x = o.getContext('2d'); x.scale(n / N, n / N); const g = x.createRadialGradient(512, 470, 60, 512, 470, 760); g.addColorStop(0, '#ffd24a'); g.addColorStop(0.45, '#ff8a3c'); g.addColorStop(1, '#d92f4b'); x.fillStyle = g; x.fillRect(0, 0, N, N);
  x.save(); x.translate(512, 470); x.fillStyle = 'rgba(255,246,227,.22)'; for (let i = 0; i < 14; i++) { x.rotate((Math.PI * 2) / 14); x.beginPath(); x.moveTo(0, 0); x.lineTo(-90, -1000); x.lineTo(90, -1000); x.fill(); } x.restore();
  x.save(); x.translate(512, 512); x.scale(k, k); x.translate(-512, -512 + dy); x.lineJoin = 'round'; const P = (L, fill, lw = 20) => { x.beginPath(); L.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.closePath(); x.lineWidth = lw; x.strokeStyle = '#1f1430'; x.stroke(); x.fillStyle = fill; x.fill(); };
  P([[60, 800], [470, 815], [430, 900], [455, 1010], [330, 1080], [190, 960]], '#6b4a7d'); P([[560, 815], [964, 795], [850, 950], [700, 1090], [560, 1010], [600, 905]], '#5a3c6c');
  P([[40, 760], [150, 700], [480, 690], [455, 745], [490, 790], [470, 850], [250, 846], [70, 820]], '#7ccf4f'); P([[545, 690], [860, 700], [984, 755], [950, 818], [760, 848], [560, 850], [585, 795], [548, 745]], '#6cc044');
  x.shadowColor = '#1f1430'; x.shadowBlur = 0; for (let i = 0; i < 16; i++) { const t = (i / 16) * 6.283; x.shadowOffsetX = 0; x.drawImage(sil, Math.cos(t) * 13, Math.sin(t) * 13); } x.drawImage(f, 0, 0); x.restore(); return o;
};
const sil = E.C.createCanvas(N, N), sx = sil.getContext('2d'); sx.drawImage(f, 0, 0); sx.globalCompositeOperation = 'source-in'; sx.fillStyle = '#1f1430'; sx.fillRect(0, 0, N, N);
for (const [n, name, k, dy] of [[512, 'icon-512', 1, 0], [192, 'icon-192', 1, 0], [180, 'apple-touch-icon', 1, 0], [512, 'icon-maskable-512', 0.78, 0], [32, 'favicon-32', 1, 0]]) E.save(draw(n, k, dy), path.join(out, name + '.png')); console.log('gl', r.getContext().getError());
