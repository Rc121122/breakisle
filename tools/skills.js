// 技能畫面：每個角色的地面技能、空中技能、終極技能。用法：xvfb-run -a node skills.js 起 迄 輸出.png [stage]
const E = require('./env'); const SF = require('./load')(15); SF.FONT = 'sans-serif'; const V = SF.V, T = THREE, W = 800, H = 450, r = E.renderer(W, H); r.outputColorSpace = T.LinearSRGBColorSpace; r.shadowMap.enabled = true;
const ids = SF.ROSTER.map((x) => x.id).slice(+process.argv[2], +process.argv[3]), st = process.argv[5] || 'forge', ims = []; const K = (o) => Object.assign({ mx: 0, mz: 0 }, o);
const SH = { cobble: [30, 34, 40], flurry: [22, 24, 90], dewcap: [60, 60, 90], flick: [17, 14, 60], inkwell: [30, 70, 60], timber: [50, 26, 60], skid: [40, 14, 62], moonpip: [60, 14, 60], hemly: [60, 18, 40], rumble: [30, 16, 50] };
for (const id of ids) for (const [n, key] of [[0, 'sk'], [1, 'as'], [2, 'ul']]) {
  const w = new SF.World({ stage: st, mode: 'train', refill: false, items: false, hazards: false, seed: 3, players: [{ id, team: 0, human: true }, { id: 'rumble', team: 1 }, { id: 'flick', team: 1 }, { id: 'dewcap', team: 0 }] }); const [f, a, b, c] = w.fighters; w.place(f, -1.2, 4); w.place(a, 1.2, 4.2); w.place(b, 1.8, 2.6); w.place(c, -2.4, 5); f.dir = 1.57; f.ult = 100; for (const q of w.fighters) q.hp *= 0.6;
  const v = new V.View(r, w, { quality: 2 }); v.resize(W, H); v.post = new V.Post(r); v.post.size(W, H, 4); v.camUpdate(0, 1); const t0 = n === 1 ? 14 : 3, last = t0 + SH[id][n];
  for (let i = 0; i <= last; i++) { w.step([K(n === 1 && i === 3 ? { jump: 1 } : i === t0 ? { [n === 2 ? 'ult' : 'skl']: 1, mx: 1 } : {})]); v.update(1 / 60, 1, w.freeze > 0); if (w.freeze > 0) i--; } v.post.render(v.scene, v.cam); ims.push(E.grab(r, W, H)); v.dispose();
}
const cw = W * 0.72, ch = H * 0.72, C = E.C.createCanvas(cw * 3, ch * ids.length), x = C.getContext('2d'); ims.forEach((im, i) => x.drawImage(im, (i % 3) * cw, Math.floor(i / 3) * ch, cw, ch)); E.save(C, process.argv[4]); console.log('gl', r.getContext().getError());
