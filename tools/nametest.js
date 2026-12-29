// 玩家名稱、連殺、觀戰的檢查：用假的網路開四人房，含故意亂傳名字的人。node tools/nametest.js
const T = require('./nettest'), G = [], notes = []; let bad = 0; const ok = (n, c, x) => { if (!c) bad++; console.log(c ? 'ok  ' : 'BAD ', n, x === undefined ? '' : x); };
const mk = (i, name) => { const SF = T.ctx(i * 5000), g = { i, SF, m: null }; g.on = { change() {}, note: (k, v) => notes.push([i, k, v]), over() {}, start: (m) => (g.m = m), redo() {} }; g.room = new SF.Net.Room(i === 0, ['rumble', 'inkwell', 'flick', 'timber', 'cobble'][i], g.on, name); G.push(g); return g; };
const run = (ms) => { for (let t = 0; t < ms; t += 20) { T.advance(T.now() + 20); for (const g of G) g.room.tick(); } }, H = mk(0, '小明');
const join = (i, name) => { const g = mk(i, name), [a, b] = T.pipe({ direct: false, ms: 40, jit: 15, loss: 0.01 }), p = new H.SF.Net.Peer(-1), q = new g.SF.Net.Peer(0); p.pid = -1; H.room.attach(p); p.add(a); q.add(b); g.room.attach(q); g.q = q; run(600); return g; };
const N = H.SF.Net, see = (g) => g.room.P.map((p) => g.room.nameOf(p.pid)), all = () => G.map((g) => see(g).join(',')), same = () => new Set(all()).size === 1;
// 只收英文、中文、數字，最多十個字
for (const [a, b] of [['Player2026', 'Player2026'], ['碎島狂鬥王者', '碎島狂鬥王者'], ['一二三四五六七八九十多', '一二三四五六七八九十'], ['<img src=x>', 'imgsrcx'], ['a b\u202e\u200bc', 'abc'], ['😀😀', ''], ['ＡＢＣ１２', 'ABC12'], [null, ''], [{ x: 1 }, ''], ['x'.repeat(5000), 'x'.repeat(10)], ['__proto__', 'proto']]) ok('過濾 ' + JSON.stringify(a).slice(0, 24), N.name(a) === b, JSON.stringify(N.name(a)));
const A = join(1, '小明'), B = join(2, ''); ok('同名加入自動加數字', see(H)[1] === '小明2', see(H).join(',')); ok('沒取名用座位編號', see(H)[2] === 'P3');
const C = join(3, '<b>P3</b>'); ok('奇怪字元被拿掉', see(H)[3] === 'bP3b', see(H)[3]); ok('四支手機看到的名單一樣', same(), all()[0]);
ok('改成別人的名字：自己這邊就擋下', A.room.rename('小明') === false && A.room.rename('p3') === false); run(300); ok('名單沒變', see(H)[1] === '小明2');
ok('改名成功', A.room.rename('Boba')); run(400); ok('所有人都看到新名字', same() && see(C)[1] === 'Boba', all()[3]);
// 不守規矩的手機：直接送出超長、有符號、或重複的名字
A.q.ctl({ k: 'name', v: '小明' }); run(400); ok('房主拒絕重複的名字', see(H)[1] === 'Boba' && notes.some((n) => n[0] === 1 && n[1] === 'name')); A.q.ctl({ k: 'name', v: '!!' + '王'.repeat(300) }); run(400); ok('房主把超長的名字剪短', see(H)[1] === '王'.repeat(10) && same(), see(H)[1]); A.q.ctl({ k: 'name', v: ['x'] }); run(400); ok('不是文字就當作沒取名', see(H)[1] === 'P2' && same());
ok('兩個人同時搶同一個名字', B.room.rename('Kiwi') && C.room.rename('Kiwi')); run(500); { const L = see(H); ok('只有一個人拿到', L.filter((v) => v === 'Kiwi').length === 1 && same(), L.join(',')); } H.room.rename('Mochi'); run(300);
// 房主也可能亂傳：收到的這邊再檢查一次
{ const g = B, m = { mode: 'ffa', stage: 'meadow', seed: 1, items: 1, ep: 1, D: 4, players: [{ id: 'rumble', pid: 0, name: 'Tom' }, { id: 'flick', pid: 2, name: 'tom' }, { id: 'timber', name: '<i>x' }, { id: 'cobble' }] }, v = g.room.valid(m), L = v.players.map((p) => p.name); ok('對戰名單：重複、符號、空白都修好', new Set(L.map((s) => s.toLowerCase())).size === 4 && L.every((s) => N.nameOk(s)), L.join(',')); }
for (const g of G) if (g.i) g.room.setReady(1); run(400); H.room.set('mode', 'zone'); run(300); H.room.start(0); run(500); const L = G.map((g) => g.m && g.m.players.map((p) => p.name).join(',')); ok('開打時四支手機的名字一樣，電腦也有名字', L[0] && L.every((s) => s === L[0]) && new Set(L[0].split(',')).size === 6, L[0]);
// 連殺：十五秒內接著算，自己倒下不中斷，過了十五秒重算
{ const SF = H.SF, w = new SF.World({ stage: 'meadow', mode: 'ffa', seed: 3, players: ['rumble', 'timber', 'flick', 'cobble'].map((id, i) => ({ id, team: i, human: i === 0 })) }), [f, a, b] = w.fighters, S = (n) => { for (let i = 0; i < n; i++) { w.step([]); w.ev.length = 0; } }, kill = (v, by) => { v.inv = 0; w.hurt(v, 9999, by, {}, 0, 1, 0); const e = w.ev.find((q) => q.k === 'ko'); w.ev.length = 0; return e.n; };
  S(60); ok('第一次擊倒是 1', kill(a, f) === 1); S(300); ok('接著擊倒是 2', kill(b, f) === 2); kill(f, w.fighters[3]); S(400); ok('自己倒下後還算 3', kill(a, f) === 3); S(880); ok('十五秒內還在', w.streak(f) === 3); S(30); ok('過了十五秒歸零', w.streak(f) === 0); S(60); ok('重新從 1 算', kill(b, f) === 1); }
console.log(bad ? bad + ' 項不對' : '都正常'); process.exit(bad ? 1 : 0);
