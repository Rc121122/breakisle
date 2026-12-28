// 模擬一場對戰並擷取畫面。node play.js stage=meadow ids=ajin,hu,... mode=ffa skip=300 n=12 every=10 on=hit3 w=1280 h=720 out=/tmp/p
const E = require('./env'); const SF = require('./load')(15); SF.FONT = 'sans-serif'; const V = SF.V, T = THREE; const a = Object.fromEntries(process.argv.slice(2).map((x) => x.split('=')));
const W = +(a.w || 1280), H = +(a.h || 720), r = E.renderer(W, H); r.outputColorSpace = T.LinearSRGBColorSpace; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.info.autoReset = false;
const ids = (a.ids || 'ajin,dengma,hu,qianzhe').split(','), mode = a.mode || 'ffa', w = new SF.World({ stage: a.stage || 'meadow', mode, seed: +(a.seed || 3), players: ids.map((id, i) => ({ id, team: SF.mode(mode).teams ? i % 2 : i, human: i === 0, ai: { lv: 2 } })) });
SF.attachAI(w); const h = w.fighters[0]; h.brain = new SF.AI(w, h, 2); const v = new V.View(r, w, { quality: +(a.q || 2) }); v.resize(W, H); if (a.q !== '0') { v.post = new V.Post(r); v.post.size(W, H, 4); } if (a.ult) h.ult = 100;
let acc = 0, fr = 0, shots = 0, armed = !a.on, left = +(a.n || 6), every = +(a.every || 1), cnt = 0; const out = a.out || '/tmp/p', imgs = [];
const step = () => { const inp = w.fighters.map((f) => (f.brain ? f.brain.think() : null)); if (a.force && h.state === 'free' && h.ground && w.t % 90 === 0) { inp[0] = Object.assign(inp[0] || { mx: 0, mz: 0 }, { [a.force]: 1 }); h.cdS = 0; h.ult = 100; } w.step(inp); };
const skip = +(a.skip || 200); while (w.t < skip) { step(); w.ev.length && v.events(); } v.camUpdate(0, 1);
let t0 = Date.now(), rn = 0; while (left > 0 && fr < 4000) {
  fr++; acc += v.slow; while (acc >= 1) { step(); acc -= 1; }
  if (!armed) for (const e of w.ev) { if ((a.on === 'hit3' && e.k === 'hit' && e.lvl === 3 && e.att === h) || (a.on === 'hit4' && e.k === 'hit' && e.lvl === 4 && (e.att === h || a.any)) || (a.on === 'hit1' && e.k === 'hit' && e.lvl === 1 && e.att === h) || (a.on === e.k && (!a.who || e.f === h || e.by === h))) { armed = true; cnt = 0; } }
  v.update(1 / 60, acc, false); if (armed && cnt++ % every === 0) { r.info.reset(); if (v.post) v.post.render(v.scene, v.cam); else { r.setRenderTarget(null); r.render(v.scene, v.cam); } rn++; imgs.push(E.grab(r, W, H)); left--; }
}
const cols = +(a.cols || 3), s = +(a.sc || 0.5), cw = Math.round(W * s), ch = Math.round(H * s), rows = Math.ceil(imgs.length / cols), C = E.C.createCanvas(cw * cols, ch * rows), x = C.getContext('2d'); imgs.forEach((im, i) => x.drawImage(im, (i % cols) * cw, Math.floor(i / cols) * ch, cw, ch)); E.save(C, out + '.png');
console.log('tick', w.t, 'frames', fr, 'shots', imgs.length, 'calls', r.info.render.calls, 'tris', r.info.render.triangles, 'ms/render', ((Date.now() - t0) / Math.max(1, rn)).toFixed(0), 'gl', r.getContext().getError());
