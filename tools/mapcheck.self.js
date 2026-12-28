// 檢查「場地檢查」本身：一次放一個已知的錯進地圖，看它有沒有用對的名義抓出來；沒放錯的地圖則不能亂報
// 用法：node tools/mapcheck.js --self
const cp = require('child_process'), path = require('path'), { boot, Scene, Check, judge } = require('./mapcheck.js');
const add = (w, o) => w.ter.solids.push(Object.assign(new (w.ter.solids[0].constructor)(o), { bx: o.x, bz: o.z }));
const T = [
  /* [說明, 地圖, 放什麼, 應該抓到的種類, 名字裡要有, 只能在動起來之後才出現] */
  ['沒放錯的地圖不能亂報', 'garden', {}, null],
  ['兩塊顏色不同的地磚一樣高、疊在一起', 'garden', { draw(g) { g.box(0, 6, 0.05, 6.5, 1.2, 0.1, 1.2, 0xff0000, { r: 0, nm: 'plantA' }); g.box(0, 6.6, 0.05, 6.5, 1.2, 0.1, 1.2, 0x0000ff, { r: 0, nm: 'plantB' }); } }, '重疊', 'plantA'],
  ['貼在地面高度的地墊（跟草地同一個平面）', 'garden', { draw(g) { g.box(0, 6, -0.05, 6.5, 1.2, 0.1, 1.2, 0xff0000, { r: 0, nm: 'plant' }); } }, '重疊', 'plant'],
  ['兩塊地面同高又重疊', 'garden', { world(w) { add(w, { kind: 'box', x: 6, z: 7, hw: 1, hd: 1, y0: -1, y1: 0.4, surf: 'stone' }); add(w, { kind: 'box', x: 7, z: 7, hw: 1, hd: 1, y0: -1, y1: 0.402, surf: 'wood' }); } }, null], // 畫地面時會自動錯開，所以不應該再報
  ['燈柱穿過樹籬', 'garden', { draw(g) { g.cyl(0, 4.8, 1.2, -1.3, 0.15, 0.15, 2.4, 0xff0000, { nm: 'plant' }); } }, '交錯', 'plant'],
  ['樹冠插進旁邊的柱子', 'garden', { draw(g) {
    g.cyl(0, 7, 1.5, 0.8, 0.5, 0.5, 3, 0xff0000, { nm: 'plantA' });
    this.tree(g, 7.2, 0, -0.1, 1, 0x00ff00, 0x008800); } }, '交錯', 'plantA'],
  ['兩個會擋人的東西佔同一個位置', 'garden', { world(w) { add(w, { kind: 'cyl', x: 9.6, z: 3.4, r: 0.6, y0: -0.3, y1: 2.6, base: 0, walk: false, look: 'pylon', tag: 'post', surf: 'none' }); } }, '交錯', 'pylon'],
  ['浮在地面上方的草', 'garden', { draw(g) { for (const d of [-0.1, 0, 0.1]) g.cone(0, 7 + d, 0.42, 7, 0.045, 0.34, 0x00ff00, { seg: 4, nm: 'plant' }); } }, '懸空', 'plant'],
  ['沒有踩到地的柱子', 'garden', { draw(g) { g.cyl(0, 7, 1.5, 7, 0.3, 0.3, 2.4, 0xff0000, { nm: 'plant' }); } }, '懸空', 'plant'],
  ['只有一角踩在平台邊上的柱子', 'garden', { draw(g) { g.cyl(0, 13.75, 0.7, 7, 0.45, 0.45, 1.4, 0xff0000, { nm: 'plant' }); } }, '懸空', 'plant'],
  ['碰撞柱子底下是空的', 'garden', { world(w) { add(w, { kind: 'cyl', x: 7, z: 7, r: 0.5, y0: 0.6, y1: 3, base: 0.9, walk: false, look: 'pylon', tag: 'post', surf: 'none' }); } }, '懸空', 'pylon'],
  ['埋進高台裡的燈', 'throne', { draw(g) { g.cyl(0, 3, 0.45, 2, 0.12, 0.12, 0.9, 0xff0000, { nm: 'plant' }); } }, '埋住', 'plant'],
  ['沉到水面下的小島', 'twin', { draw(g) { this.isle(g, -30, -6, 0, 2, 0x7ccb72, 0x9a8f86, 0x5a6a78, 4); } }, '埋住', 'isle@-30'],
  ['看不見的牆', 'garden', { world(w) { add(w, { kind: 'box', x: 7, z: 7, hw: 1, hd: 0.3, y0: -0.3, y1: 2, base: 0, walk: false, look: 'nolook', tag: 'wall', surf: 'none' }); } }, '看不到', 'nolook'],
  ['人會直接穿過去的木箱', 'garden', { draw(g) { g.box(0, 7, 0.6, 7, 1.2, 1.2, 1.2, 0xff0000, { nm: 'plant' }); } }, '穿過去', 'plant'],
  ['出生點在島外', 'garden', { world(w) { w.stage = Object.assign(Object.create(w.stage), { spawns: [[30, 0]] }); } }, '懸空', 'spawn'],
  ['道具放在樹籬裡', 'garden', { world(w) { w.stage = Object.assign(Object.create(w.stage), { itemSpots: [[4.8, -1.3]] }); } }, '交錯', 'item'],
  ['鍛台升起來才會撞到的橫樑', 'forge', { draw(g) { g.box(0, 0, 2.0, 0, 1.4, 0.3, 1.4, 0xff0000, { nm: 'plant' }); for (const k of [-1, 1]) g.box(0, k * 3.4, 1.0, 0, 0.3, 2.3, 0.3, 0xff0000, { nm: 'plant' }); g.box(0, 0, 2.1, 0, 7, 0.2, 0.3, 0xff0000, { nm: 'plant' }); } }, '交錯', 'plant', 1],
  ['電車開過來才會撞到的燈柱', 'market', { draw(g) { g.cyl(0, 5, 1.2, 0.8, 0.12, 0.12, 2.4, 0xff0000, { nm: 'plant' }); } }, '交錯', 'plant', 1],
  ['升到頂才會和天花板同高的面', 'forge', { draw(g) { g.box(0, 2.4, 2.17, 0, 1.4, 0.1, 1.4, 0x00ff00, { r: 0, nm: 'plant' }); g.box(0, 3.4, 1, 0, 0.3, 2.4, 0.3, 0xff0000, { nm: 'plant' }); } }, '重疊', 'plant', 1],
];
const run = (i) => { const SF = boot(), [, map, plant, kind, name, later] = T[i], L = new Check(new Scene(SF, map, plant)).run(), { bad } = judge(map, L), hit = bad.filter((r) => r.kind === kind && (r.a + r.b).includes(name)); return kind ? (hit.length && (!later || hit.some((r) => r.at !== '一開始')) ? '' : `沒抓到。它報的是：${bad.map((r) => `${r.kind} ${r.a} ${r.b}`).join('；') || '什麼都沒有'}`) : bad.length ? `多報了：${bad.map((r) => `${r.kind} ${r.a} ${r.b}`).join('；')}` : ''; };
module.exports = () => {
  let bad = 0, left = 4; const Q = T.map((_, i) => i).sort((a, b) => (T[b][5] || 0) - (T[a][5] || 0)), R = [];
  // 標記本身的三種錯：沒理由、數量不對、用不到
  const L = [{ kind: '懸空', a: 'x@1,1', b: '' }, { kind: '懸空', a: 'x@2,2', b: '' }], J = (F) => judge('m', JSON.parse(JSON.stringify(L)), F.map((f) => Object.assign({ map: 'm', kind: '懸空', a: 'x@*' }, f)));
  for (const [t, F, ok] of [['標記寫對就放行', [{ n: 2, why: '測試用的理由' }], (j) => !j.bad.length && !j.wrong.length], ['標記沒寫理由', [{ n: 2 }], (j) => j.wrong.length], ['標記數量不對', [{ n: 1, why: '測試用的理由' }], (j) => j.wrong.length], ['標記用不到了', [{ n: 2, why: '測試用的理由' }, { a: 'y@1,1', why: '測試用的理由' }], (j) => j.wrong.length], ['沒有標記就不放行', [], (j) => j.bad.length === 2]]) { const y = ok(J(F)); if (!y) bad++; console.log(`${y ? '✓' : '✗'} ${t}`); }
  const more = () => { const i = Q.shift(); if (i === undefined) { if (--left) return; T.forEach((t, k) => { if (R[k]) bad++; console.log(`${R[k] ? '✗' : '✓'} ${t[0]}${R[k] ? '\n     ' + R[k] : ''}`); }); console.log(bad ? `\n有 ${bad} 項沒過` : `\n合格：${T.length + 5} 項全部正確`); process.exitCode = bad ? 1 : 0; return; } cp.execFile(process.execPath, ['-e', `process.stdout.write('@@'+(require(${JSON.stringify(path.join(__dirname, 'mapcheck.self.js'))}).run(${i})))`], { maxBuffer: 1 << 26 }, (e, o, err) => { R[i] = e ? '跑不起來：' + (err || e).toString().slice(0, 400) : o.split('@@')[1]; more(); }); }; for (let k = 0; k < 4; k++) more();
};
module.exports.run = run; module.exports.T = T;
