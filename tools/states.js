// 三種狀態的畫面：受擊、躺下埋伏、掛邊、起身反擊、防擊退
const E = require('./env'); const SF = require('./load')(15); SF.FONT = 'sans-serif'; const V = SF.V, T = THREE, W = 960, H = 540, r = E.renderer(W, H); r.outputColorSpace = T.LinearSRGBColorSpace; r.shadowMap.enabled = true;
const ims = []; const A = process.argv[2] || 'rumble', B = process.argv[3] || 'inkwell', st = process.argv[4] || 'meadow';
const mk = (setup, inp, shots) => { const w = new SF.World({ stage: st, mode: 'train', refill: false, items: false, hazards: false, seed: 3, players: [{ id: A, team: 0, human: true }, { id: B, team: 1 }] }); const [f, o] = w.fighters; w.place(f, -5, 5); w.place(o, -3.6, 5); f.dir = 1.57; o.dir = -1.57; setup(w, f, o); const v = new V.View(r, w, { quality: 2 }); v.resize(W, H); v.post = new V.Post(r); v.post.size(W, H, 4); v.camUpdate(0, 1); const last = Math.max(...shots); for (let i = 0; i <= last; i++) { w.step([inp(w.t, 0, f), inp(w.t, 1, o)]); v.update(1 / 60, 1, false); if (shots.includes(i)) { v.post.render(v.scene, v.cam); ims.push(E.grab(r, W, H)); } } v.dispose(); };
const K = (o) => Object.assign({ mx: 0, mz: 0 }, o);
mk(() => {}, (t, i) => K(i === 0 && t % 8 === 2 ? { atk: 1 } : {}), [14, 30, 62, 84]);
mk(() => {}, (t, i) => K(i === 1 && t === 60 ? { atk: 1 } : i === 1 && t === 3 ? { dash: 1 } : {}), [30, 66, 72, 100]);
mk((w, f) => { f.cdS = 0; }, (t, i) => K(i === 0 && t === 3 ? { skl: 1 } : i === 1 && t % 8 === 1 ? { atk: 1 } : {}), [8, 16, 34, 60]);
const cw = W / 2, ch = H / 2, C = E.C.createCanvas(cw * 4, ch * 3), x = C.getContext('2d'); ims.forEach((im, i) => x.drawImage(im, (i % 4) * cw, Math.floor(i / 4) * ch, cw, ch)); E.save(C, process.argv[5] || '/tmp/st.png'); console.log('gl', r.getContext().getError());
