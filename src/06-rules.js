// 模式規則：十二種對戰、登天塔、訓練。全部只用 w.rng，連線時每台裝置算出來才會一樣
(function () {
  const { U } = SF;
  const lo = SF.L;
  // n 人數、teams 是否分隊、time 秒數、g 選單分組、online 能不能連線玩
  // 感染模式的數值：fp 首位感染者的力量隨同伴人數下降，a 開頭是首位滿力時，s 開頭是每少一個人類時倖存者的加成與回血
  SF.INF = { fp: [1, 0.55, 0.23, 0.08, 0], hp: 0.74, dmg: 0.84, ahp: 2.8, admg: 1.45, sd: 0.11, sf: 0.1, sh: 0.3, wait: 200 };
  // 搶禮物：有禮物和沒禮物時的 [傷害, 擊退] 倍率
  SF.GIFT = { on: [2, 1.25], off: [0.2, 0.62] };
  // 暗黑森林：從隱形狀態出手的第一下多打 mul 倍，至少多 min、最多多 max，加完不超過 cap（大招不會一下就把滿血的人打倒）；win 是出手後幾格內打中才算；show 是出手後現形幾格，附近 run 公尺內沒人又在跑的話，現形的時間減半
  SF.DARK = { mul: 2.5, min: 150, max: 300, cap: 460, win: 90, show: 100, run: 3 };
  SF.MODES = [
    { id: 'ffa', g: 0, name: lo('Free-for-all', '四人亂鬥'), sub: lo('Most knockouts in 2:30', '2 分 30 秒比擊倒數'), desc: lo('Four players, no friends. Knock others out more often than they knock you out.', '四個人各打各的，擊倒最多的人獲勝。'), n: 4, teams: false, time: 150, online: 1, color: 0xff8a3d },
    { id: 'zone', g: 0, name: lo('Star Core', '星核爭奪'), sub: lo('3 on 3, hold the middle', '3 對 3 搶佔中央'), desc: lo('Hold the wide ring to fill your bar. With both teams inside, the bigger group still gains at half speed.', '佔住大圈累積進度，先到 100% 獲勝。兩隊都在圈內時，人多的一方仍能以一半速度前進。'), n: 6, teams: true, time: 180, online: 1, color: 0x4dd6ff },
    { id: 'duel', g: 0, name: lo('Duel', '一對一決鬥'), sub: lo('Best of three rounds', '三戰兩勝'), desc: lo('No team mates, no excuses.', '沒有隊友也沒有藉口。'), n: 2, teams: false, time: 80, online: 1, color: 0xe63946 },
    { id: 'duo', g: 0, name: lo('Two on Two', '2 對 2'), sub: lo('First team to six knockouts', '先擊倒對手六次'), desc: lo('You and a partner against another pair. Pick fighters who help each other, and stay close enough to do it.', '兩人一隊，先擊倒對方六次的隊伍獲勝。選能互相幫忙的角色，也要站得夠近才幫得到。'), n: 4, teams: true, time: 150, online: 1, color: 0x2fb8a0 },
    { id: 'royale', g: 1, name: lo('Last One Standing', '大逃殺'), sub: lo('Poison ring, ore, one life', '毒圈、礦石、只有一條命'), desc: lo('Ore raises attack and health. The rocks never grow back, so grab them early or take them from others.', '挖礦石提升攻擊和體力。礦石位置固定、挖完就沒了，搶不到就打倒別人，他身上的礦石會全部掉出來。'), n: 6, teams: false, time: 0, online: 1, color: 0x9b5de5 },
    { id: 'king', g: 1, name: lo('King Hunt', '國王模式'), sub: lo('Beat the king to be the king', '打倒國王就換你當'), desc: lo('The king is far stronger. Whoever beats him takes the crown at full health. Longest reign wins.', '國王能力大幅提升，打倒他的人成為新國王並補滿體力。當國王最久的人獲勝。'), n: 5, teams: false, time: 150, online: 1, color: 0xffc933 },
    { id: 'infect', g: 1, name: lo('Outbreak', '感染模式'), sub: lo('Survive for two minutes', '撐過兩分鐘'), desc: lo('The first infected is a giant who shrugs off mobs, but shrinks as others turn. Fewer survivors means stronger survivors.', '首位感染者又大又強，被圍毆會狂暴，同伴變多後慢慢變弱。人類越少，剩下的人就越強。'), n: 6, teams: true, time: 120, online: 1, color: 0x7bd14b },
    { id: 'flag', g: 1, name: lo('Flag Run', '搶旗模式'), sub: lo('3 on 3, first to three flags', '3 對 3，先搶三面旗'), desc: lo('Carry their flag to your base. Carriers are slow, so pass it with the item button.', '把對方的旗帶回自己基地。拿旗的人走得很慢，按道具鍵可以傳給隊友。'), n: 6, teams: true, time: 180, online: 1, color: 0x3a86ff },
    { id: 'dark', g: 2, name: lo('Dark Forest', '暗黑森林'), sub: lo('Hide, ambush, run', '躲起來偷襲，打完就跑'), desc: lo('Your first hit out of hiding deals huge damage, then everyone sees you. Run clear to vanish and strike again.', '從隱形中打出的第一下傷害極高，但出手就會現形。跑遠一點很快又會消失，再偷襲一次。'), n: 4, teams: false, time: 150, online: 1, color: 0x3b4a6b },
    { id: 'gift', g: 2, name: lo('Gift Rush', '搶禮物'), sub: lo('A gift doubles your damage', '有禮物傷害加倍'), desc: lo('Catch a gift from the sky for ten seconds of double damage. Without one, your hits barely hurt.', '搶到空投的禮物，十秒內傷害加倍。沒有禮物時，打人幾乎不痛。'), n: 4, teams: false, time: 150, online: 1, color: 0xff5fa2 },
    { id: 'moon', g: 2, name: lo('Low Gravity', '失重模式'), sub: lo('Jump high, hit in the air', '跳很高，在空中打'), desc: lo('Huge jumps. Keep swinging in the air, one hit at a time. Air attacks and air skills hit 60% harder.', '跳躍大幅提升，在空中可以一次一次地出手，空中攻擊和技能傷害多六成。'), n: 4, teams: false, time: 150, online: 1, color: 0xb9a7ff },
    { id: 'spin', g: 2, name: lo('Roulette Brawl', '隨機亂鬥'), sub: lo('New fighter every 30 seconds', '每 30 秒換角色'), desc: lo('No picking. A wheel gives everyone a new fighter every 30 seconds.', '不能選角，每 30 秒轉盤幫所有人換一個新角色。'), n: 4, teams: false, time: 150, online: 1, nopick: 1, color: 0x2ec4b6 },
    { id: 'tower', g: 3, name: lo('Skyward Tower', '登天塔'), sub: lo('Eight floors, pick your upgrades', '八層挑戰，自選強化'), desc: lo('One life, all the way up.', '只有一條命往上打。'), n: 1, teams: true, time: 0, color: 0xd9a441 },
    { id: 'train', g: 3, name: lo('Training yard', '訓練場'), sub: lo('Practise combos and items', '練連段、試道具'), desc: lo('The dummy never hits back.', '木頭人不會還手。'), n: 2, teams: false, time: 0, color: 0x8d99ae },
  ];
  SF.mode = (id) => SF.MODES.find((m) => m.id === id);

  SF.makeRules = (w, o) => {
    const R = { mode: o.mode, time: (o.time === undefined ? SF.mode(o.mode).time : o.time) * 60, over: false, winner: null, intro: o.intro === undefined ? 0 : o.intro };
    const end = (winner, why) => { if (R.over) return; R.over = true; R.winner = winner; R.why = why; w.emit('end', { winner, why }); };
    R.end = end;
    const lead = () => { const s = w.fighters.slice().sort((a, b) => b.score - a.score || b.stat.dmg - a.stat.dmg); return s; };
    R.rank = lead;
    const clock = (fn) => { if (R.over || !R.time) return; R.time--; if (R.time === 1800 || R.time === 600) w.emit('clock', { s: R.time / 60 }); if (R.time > 0 && R.time <= 300 && R.time % 60 === 0) w.emit('tickdown', { s: R.time / 60 }); if (R.time <= 0) fn(); };

    // 一般計分：時間到比擊倒數，平手就延長到有人先得分
    const brawl = () => {
      R.onKO = (v, by) => { if (!R.over) { if (by) by.score++; else v.score--; } if (R.sudden && by) { const s = lead(); if (s[0].score > s[1].score) end(s[0], 'sudden'); } return true; };
      R.tick = () => clock(() => { const s = lead(); if (s[0].score === s[1].score && !R.sudden) { R.sudden = 1; R.time = 1200; w.emit('sudden', {}); } else end(s[0], 'time'); });
    };
    // 隨機找一塊站得住的地
    const spot = (r0, cx, cz, r1) => { for (let i = 0; i < 40; i++) { const a = w.rng() * 6.283, d = r0 + w.rng() * (r1 - r0), x = cx + SF.M.sin(a) * d, z = cz + SF.M.cos(a) * d, y = w.ter.top(x, z), g = w.ter.gs; if (y > -3 && y < 3 && g && !g.hot && !g.bounce && g.surf !== 'none' && [0, 1, 2, 3].every((k) => w.ter.top(x + [0.9, -0.9, 0, 0][k], z + [0, 0, 0.9, -0.9][k]) > -5)) return { x, y, z }; } return null; };
    // 地上可以撿的東西：礦石與禮物
    R.loot = []; const drop = (kind, x, y, z, o2) => { const q = Object.assign({ kind, x, y, z, vx: 0, vy: 0, vz: 0, t: 0, life: 1500 }, o2); R.loot.push(q); w.emit('loot', { q }); return q; };
    const lootTick = (take) => {
      for (const q of R.loot) {
        q.t++; if (--q.life <= 0) q.gone = 1; if (!q.on) { q.vy = Math.max(q.vy - (q.slow ? 0.0012 : 0.0094), q.slow ? -0.055 : -0.3); q.x += q.vx; q.z += q.vz; const g = w.ter.ground(q.x, q.z, q.y + 0.3, 0, 0); q.y += q.vy; if (q.vy < 0 && q.y <= g + 0.4) { q.y = g + 0.4; q.on = 1; w.emit('lootland', { q }); } if (q.y < -9) q.gone = 1; }
        else { const g = w.ter.ground(q.x, q.z, q.y + 0.5, 0); if (g < q.y - 1) q.on = 0; else { q.y = g + 0.4; if (w.ter.gs) SF.ride(q, w.ter.gs, 0); } }
        if (q.t > 24 && !q.gone) for (const f of w.fighters) if (f.active() && f.state !== 'launch' && f.state !== 'down' && f.state !== 'held' && U.hyp(f.x - q.x, f.z - q.z) < (q.kind === 'gift' ? 1.3 : 1.15) && Math.abs(f.y - q.y) < 1.7) { q.gone = 1; take(f, q); break; }
      }
      R.loot = R.loot.filter((q) => !q.gone);
    };
    const near = (f, L, max) => { let b = null, bd = max; for (const q of L) { const d = U.hyp(q.x - f.x, q.z - f.z); if (d < bd) { bd = d; b = q; } } return b; };

    if (o.mode === 'ffa') brawl();
    else if (o.mode === 'dark') { R.dark = 1; brawl(); }
    else if (o.mode === 'duo') { // 二對二：全隊一起算，摔下去也算對方的；時間到平手就下一個擊倒定勝負
      R.pt = [0, 0]; R.to = 6; R.wait = 200; const dmg = (t) => w.fighters.reduce((a, f) => a + (f.team === t ? f.stat.dmg : 0), 0);
      R.spawn = (f, re) => (re ? 0 : w.stage.spawns[(f.team ? 1 : 0) + 2 * w.fighters.filter((x) => x.i < f.i && x.team === f.team).length]);
      R.onKO = (v, by) => { if (by) by.score++; if (!R.over) { const t = 1 - v.team; R.pt[t]++; if (R.pt[t] >= R.to || R.sudden) end(t, R.sudden ? 'sudden' : 'ko'); else if (R.pt[t] === R.to - 1) w.emit('last', { t }); } return true; };
      R.tick = () => clock(() => { if (R.pt[0] === R.pt[1] && !R.sudden) { R.sudden = 1; R.time = 1200; w.emit('sudden', {}); } else end(R.pt[0] === R.pt[1] ? (dmg(0) >= dmg(1) ? 0 : 1) : R.pt[0] > R.pt[1] ? 0 : 1, 'time'); });
    }
    else if (o.mode === 'moon') { R.grav = 0.42; R.airMulti = 1; R.dmgOut = (a, v, h, air) => (air || (a && !a.ground && h.far) ? 1.6 : 0.85); brawl(); }
    else if (o.mode === 'gift') {
      const G = SF.GIFT; R.dmgOut = (a) => (a.giftT > 0 ? G.on : G.off)[0]; R.kbOut = (a) => (a.giftT > 0 ? G.on : G.off)[1]; brawl(); const t0 = R.tick; R.next = 240;
      R.tick = () => { t0(); if (R.over) return; if (--R.next <= 0) { R.next = 520 + w.rng() * 160; const D = w.stage.drops, q = D && w.rng.pick(D.filter((p) => p !== R.lastD)), s = D ? { x: q[0], y: w.ter.top(q[0], q[1]), z: q[1] } : spot(0, 0, 0, 9); R.lastD = q; if (s && R.loot.length < 2) { drop('gift', s.x, s.y + 13, s.z, { slow: 1, life: 1300 }); w.emit('warn', { text: lo('A gift is coming down', '禮物空投來了'), kind: 'gift' }); } } lootTick((f) => { f.giftT = 600; w.emit('gift', { f, x: f.x, y: f.y + 1, z: f.z }); }); };
      R.goal = (f) => { const q = f.giftT > 120 ? null : near(f, R.loot, 14); return q ? [q.x, q.z, 0.2] : null; };
    } else if (o.mode === 'spin') {
      brawl(); const t0 = R.tick; R.spin = 1800; const draw = () => { const P = U.shuffle(SF.ROSTER.map((x) => x.id), w.rng); return w.fighters.map((f) => { const k = P.findIndex((x) => x !== f.def.id); return P.splice(k, 1)[0]; }); };
      R.tick = () => { t0(); if (R.over) return; R.spin--; if (R.spin === 200) { R.wheel = draw(); w.emit('wheel', { ids: R.wheel }); } if (R.spin <= 0) { R.spin = 1800; w.fighters.forEach((f, i) => w.morph(f, R.wheel[i])); R.wheel = null; } };
    } else if (o.mode === 'royale') {
      const C = w.stage.zone; const r0 = w.stage.ring || 19, sp0 = (r0 - 11) / 3077; R.ring = { x: C.x, z: C.z, r: r0, to: 1.6 }; R.heal = 0.7; /* 只有一條命，補血打七折 */ R.dead = []; R.level = (n) => Math.min(8, Math.floor(n / 3));
      const lift = (f) => { const l = R.level(f.ore); if (l === f.lv) return; const up = l > (f.lv || 0); f.lv = l; f.extra.dmg = 1 + l * 0.055; f.extra.hp = 1.6 + l * 0.09; const h0 = f.hp, m0 = f.hpMax; f.refresh(); f.hp = Math.min(f.hpMax, up ? h0 + (f.hpMax - m0) : h0); if (up) w.emit('level', { f, l, x: f.x, y: f.y, z: f.z }); };
      // 礦石的位置寫死在場景裡，開場就全部放好，挖完不會再長。第三個數字是 1 的是富礦：比較硬，掉五顆
      R.ores = (w.stage.ores || []).map(([x, z, rich]) => { const y = w.ter.top(x, z), N = rich ? 5 : 3; return w.prop({ kind: 'ore', x, y, z, r: rich ? 0.9 : 0.7, h: rich ? 1.4 : 1.1, hp: rich ? 420 : 210, rich: rich ? 1 : 0, life: 999999, fall: 1, onBreak() { R.left--; for (let i = 0; i < N; i++) { const a = i * (6.283 / N) + w.rng(); drop('ore', this.x, this.y + 0.8, this.z, { vx: SF.M.sin(a) * 0.03, vz: SF.M.cos(a) * 0.03, vy: 0.13 }); } } }); }); R.left = R.ores.length;
      w.fighters.forEach((f) => { f.extra.hp = 1.6; f.refresh(1); });
      R.drop = (v) => { const n = Math.min(24, v.ore); for (let i = 0; i < n; i++) { const a = i * 2.4, d = 0.02 + (i % 5) * 0.012, g = w.ter.ground(v.x, v.z, v.y + 1, 0) > -20 ? v : v.safe || v; drop('ore', g.x, g.y + 1, g.z, { vx: SF.M.sin(a) * d, vz: SF.M.cos(a) * d, vy: 0.14 + (i % 3) * 0.02 }); } v.ore = 0; };
      R.onKO = (v, by) => { if (by) by.score++; R.dead.push(v); const L = w.fighters.filter((f) => f !== v && f.state !== 'dead' && f.state !== 'out'); if (L.length <= 1) end(L[0] || by || v, 'last'); return false; };
      R.rank = () => w.fighters.slice().sort((a, b) => { const x = R.dead.indexOf(a), y = R.dead.indexOf(b); return (y < 0 ? -1 : 0) - (x < 0 ? -1 : 0) || y - x || b.score - a.score; });
      R.tick = () => {
        if (R.over) return; const q = R.ring, T = w.t; if (T > 720) q.r = Math.max(q.to, q.r - (q.r > 11 ? sp0 : 0.0019)); if (T === 720) w.emit('warn', { text: lo('The poison ring is closing in', '毒圈開始縮小'), kind: 'ring' });
        if (T % 30 === 0) for (const f of w.fighters) if (f.active() && U.hyp(f.x - q.x, f.z - q.z) > q.r) { f.poison = w.t; w.chip(f, 9 + T / 900, f.lastHitBy); }
        lootTick((f, q2) => { f.ore++; w.emit('ore', { f, x: q2.x, y: q2.y, z: q2.z }); lift(f); }); for (const f of w.fighters) { if (f.ground && w.t % 10 === 0 && f.active()) f.safe = { x: f.x, y: f.y, z: f.z }; }
      };
      R.goal = (f, ai, d) => { const q = R.ring, D = U.hyp(f.x - q.x, f.z - q.z); if (D > q.r - 1.2) ai.rin = 1; else if (D < Math.max(0.6, q.r - 3.2)) ai.rin = 0; if (ai.rin) return [q.x, q.z, 0.5]; const g = near(f, R.loot, d < 3 ? 1.6 : 6); if (g) return [g.x, g.z, 0.2]; if (d > 4.5 && f.ore < 18) { const p = near(f, w.props.filter((x) => x.kind === 'ore' && U.hyp(x.x - q.x, x.z - q.z) < q.r), 12); if (p) return [p.x, p.z, f.def.gun ? 3 : 1.3, p]; } return null; };
    } else if (o.mode === 'king') {
      R.king = null; w.fighters.forEach((f) => { f.team = 1; f.reign = 0; });
      const crown = (f) => {
        const old = R.king; if (old) { old.team = 1; old.extra = {}; old.king = 0; old.refresh(); } R.king = f; f.king = 1; f.team = 0; f.extra = { dmg: 1.3, hp: 1.75, kb: 1.2, spd: 1.06, size: 1.22, weight: 1.25 }; const h = f.active(); f.refresh(1); if (!h) f.hp = f.hpMax; f.lastHitBy = null; for (const q of w.fighters) if (q !== f) q.lastHitBy = q.lastHitBy === f ? f : null; w.emit('crown', { f, old, x: f.x, y: f.y, z: f.z });
      };
      R.crown = crown; R.onKO = (v, by) => { if (by) by.score++; if (v === R.king && !R.over) { const L = w.fighters.filter((f) => f !== v && f.active()); R.heir = by && by !== v && by.active() ? by : L.sort((a, b) => U.hyp(a.x - v.x, a.z - v.z) - U.hyp(b.x - v.x, b.z - v.z) || a.i - b.i)[0] || w.fighters.find((f) => f !== v); } return true; };
      R.rank = () => w.fighters.slice().sort((a, b) => b.reign - a.reign || b.score - a.score);
      R.tick = () => { if (R.over) return; if (!R.king && w.t === 60) crown(w.rng.pick(w.fighters)); if (R.heir) { const h = R.heir; R.heir = null; crown(h); } if (R.king && R.king.active()) R.king.reign++; clock(() => { end(R.rank()[0], 'time'); }); };
    } else if (o.mode === 'infect') {
      w.fighters.forEach((f) => { f.team = 0; }); R.alive = w.fighters.length; R.wait = 130; const N = w.fighters.length;
      const sick = (f) => { f.team = 1; f.sick = 1; f.turned = w.t; f.extra = { hp: SF.INF.hp, dmg: SF.INF.dmg, spd: 1.13 }; f.refresh(1); f.item = null; w.emit('infect', { f, x: f.x, y: f.y, z: f.z }); };
      // 首位感染者：只有一個人時最強，同伴越多就慢慢退回普通感染者
      const Q = SF.INF, FP = Q.fp; let al = null, rage = 0, last = 0, lock = 0;
      const pw = () => (al ? FP[Math.min(4, N - 1 - R.alive)] : 0), power = () => { if (!al) return; const k = pw(); al.alpha = k; al.extra = { hp: Q.hp + (Q.ahp - Q.hp) * k, dmg: Q.dmg + (Q.admg - Q.dmg) * k, def: 1 - 0.15 * k, kb: 1 + 0.3 * k, spd: 1.13 + 0.07 * k, size: 1 + 0.22 * k, weight: 1 + 0.6 * k }; al.refresh(); };
      // 狂暴：被圍毆太久或一次扣太多血，就震開周圍的人並短暫防擊退
      const roar = () => {
        const k = pw(); if (rage > 0) rage--; if (k < 0.5 || !al.active()) { lock = 0; last = al.hp; return; } if (al.hp > last) last = al.hp; const st = al.state; lock = st === 'hurt' || st === 'launch' || st === 'down' || st === 'trap' ? lock + 1 : Math.max(0, lock - 0.5);
        if (rage > 0 || !(lock > 50 || last - al.hp > al.hpMax * 0.16) || /^(held|swirl|ledge)$/.test(st) || !al.ground) return;
        rage = k === 1 ? 330 : 540; lock = 0; last = al.hp; w.loose(al); al.set('free'); al.vx = al.vz = 0; al.armT = k === 1 ? 150 : 100; al.inv = Math.max(al.inv, 14); w.emit('rage', { f: al, x: al.x, y: al.y, z: al.z }); w.blast(al, al.x, al.y + 0.6, al.z, 3.6, { dmg: 46, kb: 11, kbg: 5, ang: 34, lvl: 3, el: 'blunt' }, { kind: 'quake', big: 1 });
      };
      const boost = () => { const L = w.fighters.filter((f) => !f.sick), k = N - 1 - L.length; R.alive = L.length; power(); for (const f of L) { f.extra = { dmg: 1 + k * Q.sd, def: 1 - k * Q.sf, spd: 1 + k * 0.025 }; f.refresh(); if (k > 0) w.heal(f, f.hpMax * Q.sh); } R.itemRate = 1 - k * 0.14; if (k > 0 && L.length) w.emit('stand', { n: L.length }); };
      R.onKO = (v, by) => { if (by) by.score++; if (!v.sick && !R.over) { v.fate = 1; if (by === al && al.active()) w.heal(al, al.hpMax * 0.25 * pw(), al); } R.wait = v === al && pw() === 1 ? 60 : Q.wait; return true; }; R.onSpawn = (f) => { if (f.fate) { f.fate = 0; } };
      R.rank = () => w.fighters.slice().sort((a, b) => (b.turned || 1e9) - (a.turned || 1e9) || b.score - a.score);
      R.tick = () => {
        if (R.over) return; if (w.t === 90) { al = w.rng.pick(w.fighters); R.alive = N - 1; sick(al); boost(); al.hp = al.hpMax; last = al.hp; w.emit('alpha', { f: al }); } if (al) roar();
        for (const f of w.fighters) if (f.fate) { f.fate = 0; sick(f); f.hp = 0; boost(); if (!R.alive) return end(1, 'infect'); }
        // 人越少，配給越多：定時直接送道具到手上
        if (R.alive && R.alive <= 3 && w.t % (R.alive * 240 + 120) === 0) for (const f of w.fighters) if (!f.sick && f.active() && !f.item) { f.item = { id: w.pool[w.rng.int(2)] }; f.item.n = SF.item(f.item.id).uses; w.emit('pick', { f, id: f.item.id, x: f.x, y: f.y + 1, z: f.z, gift: 1 }); }
        clock(() => end(0, 'survive'));
      };
    } else if (o.mode === 'flag') {
      const B = w.stage.bases; R.pt = [0, 0]; R.to = 3; if (w.stage.big) { R.carry = 0.76; if (o.time === undefined) R.time = 14400; } R.bases = B.map((b) => ({ x: b[0], z: b[1], r: 1.7, y: w.ter.top(b[0], b[1]) })); R.wait = 220;
      R.flags = R.bases.map((b, t) => ({ team: t, x: b.x, y: b.y, z: b.z, home: 1, by: null, vx: 0, vy: 0, vz: 0, back: 0 })); const home = (g, say) => { const b = R.bases[g.team]; g.x = b.x; g.z = b.z; g.y = b.y; g.home = 1; if (g.by) g.by.carry = null; g.by = null; g.fly = 0; g.vx = g.vy = g.vz = 0; if (say) w.emit('flagback', { g, t: g.team }); };
      R.spawn = (f, re) => { const b = R.bases[f.team], S = w.stage.spawns.slice().sort((p, q) => U.hyp(p[0] - b.x, p[1] - b.z) - U.hyp(q[0] - b.x, q[1] - b.z)); return S[(re ? w.rng.int(3) : w.fighters.filter((x) => x.i < f.i && x.team === f.team).length) % S.length]; };
      R.drop = (v) => { const g = v.carry; if (!g) return; v.carry = null; g.by = null; g.home = 0; g.back = 600; g.lock = 30; g.fly = 1; g.vx = g.vz = 0; g.vy = 0.12; g.y = v.y + 0.6; if (w.ter.ground(v.x, v.z, v.y + 1, 0) < -20) { const q = v.safe; if (q) { g.x = q.x; g.y = q.y + 0.5; g.z = q.z; } else return home(g, 1); } w.emit('flagdrop', { g, f: v, x: g.x, y: g.y, z: g.z }); };
      // 傳旗：面向的隊友優先，用弧線丟過去；沒有隊友就往前丟
      R.pass = (f) => { const g = f.carry; let b = null, bs = 1e9; for (const m of w.fighters) if (m !== f && m.team === f.team && m.active()) { const dx = m.x - f.x, dz = m.z - f.z, d = U.hyp(dx, dz); if (d > 10) continue; const s = d + Math.abs(U.wrap(SF.M.atan2(dx, dz) - f.dir)) * 3; if (s < bs) { bs = s; b = m; } } const T = 30, tx = b ? b.x + b.vx * T : f.x + SF.M.sin(f.dir) * 4.5, tz = b ? b.z + b.vz * T : f.z + SF.M.cos(f.dir) * 4.5; f.carry = null; g.by = null; g.home = 0; g.back = 600; g.lock = 10; g.from = f; g.lockF = 40; g.fly = 1; g.x = f.x; g.y = f.y + 1.2; g.z = f.z; g.vx = (tx - f.x) / T; g.vz = (tz - f.z) / T; g.vy = 0.14; w.emit('flagpass', { f, to: b, x: f.x, y: f.y + 1, z: f.z }); };
      R.onKO = (v, by) => { if (by) by.score++; return true; };
      R.tick = () => {
        if (R.over) return; for (const f of w.fighters) if (f.ground && w.t % 10 === 0 && f.active()) f.safe = { x: f.x, y: f.y, z: f.z };
        for (const g of R.flags) {
          if (g.lock > 0) g.lock--; if (g.lockF > 0) g.lockF--;
          if (g.by) { const f = g.by; if (!f.active()) { R.drop(f); continue; } g.x = f.x; g.y = f.y + 1.1; g.z = f.z; const b = R.bases[f.team]; f.stat.zone++; if (U.hyp(f.x - b.x, f.z - b.z) < b.r && f.ground) { R.pt[f.team]++; f.score += 3; w.emit('capture', { t: f.team, f, flag: 1 }); home(g); if (R.pt[f.team] >= R.to) return end(f.team, 'flag'); } continue; }
          if (g.fly) { g.vy -= 0.0094; g.x += g.vx; g.z += g.vz; g.y += g.vy; const q = w.ter.ground(g.x, g.z, g.y + 0.3, 0, 0); if (g.vy < 0 && g.y <= q) { g.y = q; g.fly = 0; g.vx = g.vz = 0; if (w.ter.gs && w.ter.gs.hot) home(g, 1); } if (g.y < -8) home(g, 1); }
          else if (!g.home) { const q = w.ter.ground(g.x, g.z, g.y + 0.5, 0); if (q < -20) g.fly = 1; else g.y = q; }
          if (!g.home && --g.back <= 0) { home(g, 1); continue; }
          if (!(g.lock > 0)) for (const f of w.fighters) if (f.active() && !f.carry && !f.dummy && (f.state === 'free' || f.state === 'dash' || f.state === 'move') && !(g.lockF > 0 && f === g.from) && U.hyp(f.x - g.x, f.z - g.z) < 1.15 && Math.abs(f.y - g.y) < 2) { if (f.team !== g.team) { g.by = f; f.carry = g; g.home = 0; g.fly = 0; w.emit('flagtake', { g, f, x: f.x, y: f.y, z: f.z }); break; } else if (!g.home) { home(g, 1); break; } }
        }
        clock(() => { if (R.pt[0] === R.pt[1] && !R.sudden) { R.sudden = 1; R.time = 1800; R.to = R.pt[0] + 1; w.emit('sudden', {}); } else end(R.pt[0] === R.pt[1] ? -1 : R.pt[0] > R.pt[1] ? 0 : 1, 'time'); });
      };
      R.goal = (f, ai, d) => {
        const mine = R.flags[f.team], his = R.flags[1 - f.team], b = R.bases[f.team], me = w.fighters.filter((x) => x.team === f.team).indexOf(f);
        if (f.carry) return [b.x, b.z, 0.1]; if (his.by && his.by !== f) { const c = his.by; return d < 3 ? null : [c.x, c.z, 2]; }
        if (mine.by && me < 2) return [mine.by.x, mine.by.z, 0.8]; if (!mine.home && !mine.by && U.hyp(f.x - mine.x, f.z - mine.z) < 7) return [mine.x, mine.z, 0.1];
        if (me === 0 || (me === 2 && w.t % 2400 < 1500) || !his.home) return d < 1.8 && !his.home ? null : [his.x, his.z, 0.1];
        // 守旗的人：敵人靠近才迎上去，追太遠就回頭，平常在自家兩個出生點之間巡邏
        const away = U.hyp(f.x - b.x, f.z - b.z); ai.eng = d < (ai.eng ? 9 : 6.5) && away < 11; if (ai.eng) return null; const S = R.post || (R.post = R.bases.map((q) => w.stage.spawns.slice().sort((p, z) => U.hyp(p[0] - q.x, p[1] - q.z) - U.hyp(z[0] - q.x, z[1] - q.z)))), p = S[f.team][((w.t / 420) | 0) % 2]; return [p[0], p[1], 0.8];
      };
    } else if (o.mode === 'zone') {
      const z = (R.zone = Object.assign({}, w.stage.zone)); R.pt = [0, 0]; R.own = -1; R.cap = 0;
      R.onKO = (v, by) => { if (by) by.score++; return true; };
      R.tick = () => {
        if (R.over) return; const n = [0, 0]; 
        for (const f of w.fighters) if (f.active() && f.state !== 'down' && f.y > z.y - 1 && f.y < z.y + 4.2 && U.hyp(f.x - z.x, f.z - z.z) < z.r) { n[f.team]++; f.stat.zone++; }
        R.n = n; const d = Math.sign(n[0] - n[1]);
        if (d) { const t = d > 0 ? 0 : 1; if (R.own !== t) { R.cap += 0.014 * Math.abs(n[0] - n[1]); if (R.cap >= 1) { R.own = t; R.cap = 0; w.emit('capture', { t }); } } else R.cap = Math.max(0, R.cap - 0.02); }
        else R.cap = Math.max(0, R.cap - 0.006);
        // 圈子變大後常常兩隊都在裡面：人多的一方仍會前進，只是速度減半
        const both = n[0] && n[1]; if (R.own >= 0 && (!both || n[R.own] > n[1 - R.own])) { const b = R.pt[R.own]; R.pt[R.own] = Math.min(100, b + (both ? 0.022 : 0.04)); if (Math.floor(b / 25) !== Math.floor(R.pt[R.own] / 25) && R.pt[R.own] < 100) w.emit('zonepct', { t: R.own, p: Math.floor(R.pt[R.own] / 25) * 25 }); if (R.pt[R.own] >= 100) end(R.own, 'zone'); }
        clock(() => { if (R.pt[0] === R.pt[1]) R.time = 60; else end(R.pt[0] > R.pt[1] ? 0 : 1, 'time'); });
      };
    } else if (o.mode === 'duel' || o.mode === 'tower') {
      R.onKO = (v, by) => { if (by) by.score++; const left = new Set(w.fighters.filter((f) => f !== v && f.state !== 'dead' && f.state !== 'out').map((f) => f.team)); if (left.size <= 1) end(left.size ? [...left][0] : -1, 'ko'); return false; };
      R.tick = () => clock(() => { const s = w.fighters.slice().sort((a, b) => b.hp / b.hpMax - a.hp / a.hpMax); end(s[0].team, 'time'); });
    } else {
      R.onKO = () => true;
      R.tick = () => { const h = w.fighters[0]; if (o.refill !== false) { h.ult = 100; if (h.cdS > 40) h.cdS -= 1; h.hp = Math.min(h.hpMax, h.hp + 2); } for (const f of w.fighters) if (f.dummy && w.t - (f.dummyT || 0) > 90 && f.hp < f.hpMax) { f.hp = f.hpMax; f.stat.taken = 0; } };
    }
    return R;
  };

  /* 登天塔的八層 */
  const FL = [
    { n: 1, ai: 0, mods: { hp: 0.8 }, note: lo('Warm-up', '暖身') }, { n: 2, ai: 0, mods: { hp: 0.5, dmg: 0.75 }, note: lo('Two on one', '以一敵二') }, { n: 1, ai: 1, mods: { dmg: 0.85, spd: 1.12, hp: 0.8 }, note: lo('Quick hands', '快手對手') }, { n: 3, ai: 0, mods: { hp: 0.42, dmg: 0.75 }, note: lo('Squad of three', '三人小隊') },
    { n: 1, ai: 2, mods: { dmg: 0.88, hp: 0.9 }, note: lo('An expert', '高手') }, { n: 2, ai: 1, mods: { hp: 0.62, dmg: 0.75 }, note: lo('Old partners', '默契雙人組') }, { n: 3, ai: 1, mods: { hp: 0.5, dmg: 0.72 }, note: lo('Surrounded', '圍攻') }, { n: 1, ai: 2, boss: 1, note: lo('The giant', '塔頂巨人') },
  ];
  SF.TOWER = FL;
  SF.towerFloor = (run) => {
    const f = FL[run.floor], r = U.rng(run.seed + run.floor * 977), ids = U.shuffle(SF.ROSTER.map((x) => x.id).filter((x) => x !== run.hero), r), ps = [{ id: run.hero, team: 0, human: true, mods: run.mods, hp: run.hp, ult: run.ult }];
    for (let i = 0; i < f.n; i++) { const m = Object.assign(SF.newMods(), f.mods || {}); if (f.boss) { m.size = 1.75; m.hp = 2.1; m.dmg = 0.95; m.spd = 0.92; m.kb = 1.1; } ps.push({ id: f.boss ? ['rumble', 'cobble', 'timber', 'dewcap'].filter((x) => x !== run.hero)[r.int(3)] : ids[i], team: 1, ai: { lv: f.ai }, mods: m, boss: f.boss, name: f.boss ? lo('The giant', '巨人') : undefined }); }
    return { mode: 'tower', stage: ((L) => L[(run.floor + run.seed) % L.length].id)(SF.fits('tower')), players: ps, seed: (run.seed + run.floor * 31) | 0, time: 0 };
  };
})();
