// 十名原創角色：每人只有五種招式（地面普攻連段、空中普攻、地面技能、空中技能、終極技能）。時間單位是 1/60 秒
(function () {
  const { U, L } = SF;
  // 出手時間：直線突刺幾乎瞬間、輕擊 0.2 秒、重擊與整圈揮擊 0.3 秒
  const TH = 5, LT = 12, HV = 18;
  // 扇形打擊框：起訖幀、距離、角度、傷害、擊退、仰角（負的是往下灌）、等級。地上畫的光線就是這個範圍
  const A = (f0, f1, R, arc, dmg, kb, ang, lvl, o) => Object.assign({ f0, f1, R, arc, dmg, kb, kbg: lvl > 1 ? kb * 0.7 : 0.6, ang, lvl, el: 'blunt' }, o);
  const H = (f0, f1, x, y, r, dmg, kb, kbg, ang, lvl, o) => Object.assign({ f0, f1, x, y, r, dmg, kb, kbg, ang, lvl, el: 'blunt' }, o);
  const W = (f, r, a0, a1, tilt, y, o) => Object.assign({ f, r, a0, a1, tilt, y }, o);
  const M = (dur, hits, o) => Object.assign({ dur, hits: hits || [], cancel: dur, go: [], sw: [] }, o);
  // 刀光：突刺是一道直線；整圈揮擊的光會真的繞一圈，跟著出手時間走
  const blade = (h, tilt, dir) => (h.arc < 50 ? [W(h.f0 - 1, h.R * 0.94, -10, 10, tilt || 0, 0.95, { thrust: 1, el: h.el })] : h.arc >= 360 ? [W(h.f0 - 8, h.R, -170 * dir, 10 * dir, tilt || 0, 0.9, { el: h.el, slow: 1 }), W(h.f0 - 1, h.R, 0, 190 * dir, tilt || 0, 0.9, { el: h.el, slow: 1 })] : [W(h.f0 - 1, h.R, -Math.min(178, h.arc / 2 + 12) * dir, Math.min(178, h.arc / 2 + 12) * dir, tilt || 0, 0.95, { el: h.el })]);
  // 連段中的一擊
  const N = (h, step, tilt, dir, o) => { const c = h.f1 + 6; return M(c + 10, [h], Object.assign({ cancel: c, combo: 1, go: step ? [[Math.max(1, h.f0 - 5), h.f0, step]] : [], sw: blade(h, tilt, dir || 1) }, o)); };
  // 收尾：打完一定停頓。up 是往上挑飛，打中後可以跳起來追一下
  const F = (h, rest, step, tilt, dir, o) => { const d = h.f1 + rest; return Object.assign(N(h, step, tilt, dir, o), { fin: 1, dur: d, cancel: d }); };
  const S = (at, line, fire, o) => M(at + 20, [], Object.assign({ cancel: at + 11, combo: 1, root: 1, line: [at, line], ev: { [at]: fire } }, o));
  // 起身反擊：等同普攻最後一下，只有一擊，把人推開後自己停一瞬
  const GU = (R, el, o) => M(52, [A(11, 15, R, 360, 60, 10.5, 32, 3, { el, gu: 1 })], Object.assign({ fin: 1, inv: [0, 18], sw: [W(5, R, -170, 10, 6, 0.7, { el, slow: 1 }), W(11, R, 0, 190, 6, 0.7, { el, slow: 1 })], shock: 11 }, o));
  const fwd = (f, d) => [f.x + SF.M.sin(f.dir) * d, f.z + SF.M.cos(f.dir) * d];
  const R = (SF.ROSTER = []);

  /* ===== 1 磊磊：守護。只管擋，不管追 ===== */
  R.push({
    id: 'cobble', name: L('Cobble', '磊磊'), title: L('Stone gate guardian', '石砌守門獸'), role: L('Guardian', '守護'), wpn: L('Gate shield', '大門盾'), color: 0x8d9bb5, color2: 0x57d9a3, diff: 1,
    hp: 1290, spd: 4.42, weight: 1.42, jump: 11.0, range: 2.1, ultRange: 3.8, sklRange: 3, n: 3,
    bio: L('The gate fell down long ago. Nobody told him, so he still guards it.', '城門早就倒了，沒人告訴他，所以他還在守。'),
    pro: L('Turns attacks back and shelters the team', '把攻擊彈回去，還能罩住隊友'), con: L('Slowest of all, and rooted while the shield is up', '全場最慢，舉盾時一步都不能動'),
    tip: L('Raise it when they commit. Watch the timer over his head', '等對方出手再舉盾，頭上的倒數條就是剩餘時間'),
    sk: [L('Mirror shield', '反射盾'), L('Blocks every side for 1.5 seconds and throws half the damage back.', '一秒半內擋住四面八方，並反彈一半傷害')], as: [L('Paperweight', '千斤墜'), L('Drops like a boulder. Nothing can stop the fall.', '像巨石一樣落下，誰都攔不住')], ul: [L('Shelter dome', '守護結界'), L('Pushes foes out. For 4.5 seconds allies inside take 60% less damage and stay put.', '把敵人推出去，四秒半內圈裡的隊友少受六成傷害且不會被擊退')],
    cdS: 300, cdA: 260,
    m: {
      a1: N(A(HV - 3, 18, 2.25, 90, 62, 3.4, 8, 2), 4, 0, 1), a2: N(A(HV - 3, 18, 2.3, 160, 66, 3.6, 8, 2), 3, -8, -1),
      a3: F(A(HV + 3, 26, 2.7, 360, 102, 12, 30, 3, { quake: 1 }), 42, 2, 6, 1, { shock: 24 }),
      aa: M(44, [H(12, 44, 0.2, 0.1, 1.25, 84, 11, 7, -65, 3, { hold: 1 })], { dive: [12, -19], landShock: { r: 2.0, dmg: 38, kb: 7, ang: 48, quake: 1 }, land: 22 }),
      gu: GU(2.6, 'blunt', { dur: 58, cancel: 58 }),
      sk: M(112, [], { cancel: 100, root: 1, shield: [6, 96], cue: 1 }),
      as: M(80, [], { cancel: 76, rise: [2, 9], armor: [2, 80], dive: [18, -27], landShock: { r: 2.9, dmg: 92, kb: 10, kbg: 7, ang: 70, lvl: 3, quake: 2 }, recover: 1, land: 24, tl: [{ k: 0, f0: 18, f1: 66, R: 2.9 }] }),
      ul: M(56, [], { cancel: 50, armor: [0, 56], cue: 2, root: 1, tl: [{ k: 0, f0: 24, f1: 28, R: 3.3 }], ev: { 24(w, f) { w.blast(f, f.x, f.y + 0.6, f.z, 3.3, { dmg: 120, kb: 13, kbg: 8, ang: 34, lvl: 3, el: 'blunt' }, { kind: 'quake', big: 1 }); w.zone({ kind: 'dome', x: f.x, z: f.z, y: f.y, r: 3.3, life: 270, owner: f }); } } }),
    },
  });

  /* ===== 2 颯颯：吹飛。傷害很低，但能把人吹出場外 ===== */
  R.push({
    id: 'flurry', name: L('Flurry', '颯颯'), title: L('Flying squirrel dancer', '飛鼠舞者'), role: L('Pusher', '吹飛'), wpn: L('Feather fan', '大羽扇'), color: 0x4fc3f7, color2: 0xff8a65, diff: 2,
    hp: 980, spd: 5.46, weight: 0.86, jump: 12.4, float: 70, range: 1.9, ultRange: 4.5, sklRange: 4.4, n: 4,
    bio: L('She only wanted to cool her tea. The roof has not been seen since.', '她只是想把茶搧涼，屋頂從此下落不明。'),
    pro: L('Best at sending foes off the edge', '最會把人吹出場外'), con: L('Weak hits, and she flies easily too', '傷害低，自己也很容易被打飛'),
    tip: L('Do not chase health, chase the edge', '別急著扣血，把人往邊緣趕'),
    sk: [L('Great gust', '一扇狂風'), L('A huge wind that shoves everyone in front, shots too.', '正面一大片狂風，連飛行道具都吹走')], as: [L('Updraft', '上升氣流'), L('Rides up and leaves a wind column anyone can use.', '乘風上升，並留下一道誰都能搭的氣流')], ul: [L('Tornado', '化身龍捲風'), L('Turns into a tornado you steer. It sweeps foes up.', '變成可以操控的龍捲風，把人捲上天')],
    cdS: 280, cdA: 250,
    m: {
      a1: N(A(LT, 14, 2.1, 130, 37, 2.8, 8, 1, { el: 'wind' }), 3, 12, 1), a2: N(A(LT, 14, 2.1, 130, 37, 2.8, 8, 1, { el: 'wind' }), 3, -12, -1), a3: N(A(LT, 15, 2.2, 150, 41, 3, 8, 1, { el: 'wind' }), 3, 34, 1),
      a4: F(A(HV, 22, 2.7, 110, 58, 14.6, 32, 3, { el: 'wind' }), 34, 1.5, 0, -1),
      aa: M(34, [A(LT, 16, 2.2, 360, 48, 10.5, 40, 2, { el: 'wind', lo: 1.4 })], { float: 1, sw: [W(5, 2.2, -170, 10, 8, 0.8, { slow: 1 }), W(12, 2.2, 0, 190, 8, 0.8, { slow: 1 })], land: 10 }),
      gu: GU(2.5, 'wind'),
      sk: M(40, [A(HV, 24, 5.2, 80, 22, 15, 30, 3, { el: 'wind', gust: 1, soft: 1 })], { cancel: 34, root: 1, sw: [W(17, 3.0, -50, 50, 0, 0.9), W(20, 4.6, -45, 45, 0, 0.7)] }),
      as: M(30, [], { cancel: 22, rise: [4, 13], recover: 1, ev: { 4(w, f) { w.zone({ kind: 'updraft', x: f.x, z: f.z, y: f.y, r: 1.5, life: 300, owner: f }); } } }),
      ul: M(262, [], { cancel: 258, armor: [0, 262], cue: 2, tick(w, f, fr) { SF.tornado(w, f, fr); }, tl: [{ k: 0, f0: 16, f1: 244, R: 2.0 }] }),
    },
  });
  // 龍捲風：自己操控方向，碰到的人會被捲起來繞圈，再甩出去
  SF.tornado = (w, f, fr) => {
    if (fr < 16) { f.vx *= 0.8; f.vz *= 0.8; if (fr === 1) f.st.sw = []; return; } const S = f.st.sw || (f.st.sw = []);
    const i = f.inp, sp = 6.4 / 60; f.vx += (i.mx * sp - f.vx) * 0.09; f.vz += (i.mz * sp - f.vz) * 0.09; f.dir += 0.3;
    if (f.ground && w.ter.ground(f.x + f.vx * 6, f.z + f.vz * 6, f.y + 0.4, 0) < -20) { f.vx *= 0.2; f.vz *= 0.2; } // 龍捲風自己不會走出場外
    if (fr < 236) for (const o of w.foes(f)) if (!o.isInv() && !o.boss && !o.peace && Math.abs(o.y - f.y) < 2.6 && U.hyp(o.x - f.x, o.z - f.z) < 2.0 && !(o.swT > w.t)) { if (o.state === 'dash' && w.dodge(o)) continue; w.loose(o); o.set('swirl'); o.by = f; S.push({ o, t: 0, a: SF.M.atan2(o.x - f.x, o.z - f.z) }); w.credit(o, f); w.emit('trap', { f: o, wind: 1 }); }
    for (const q of S) {
      const o = q.o; if (o.state !== 'swirl' || o.by !== f) { q.x = 1; continue; } q.t++; q.a += 0.21;
      o.x = f.x + SF.M.sin(q.a) * 1.35; o.z = f.z + SF.M.cos(q.a) * 1.35; o.y += (f.y + 0.7 + Math.min(1.9, q.t * 0.04) - o.y) * 0.2; o.dir += 0.3; o.vx = o.vz = o.vy = 0; o.ground = false; w.near(o, f);
      if (q.t % 12 === 0) { w.emit('chip', { f: o, d: 13, x: o.x, y: o.y + 1.2, z: o.z }); if (w.hurt(o, 13 * f.mods.dmg * o.mods.def, f, { el: 'wind', lvl: 1 })) { q.x = 1; continue; } }
      if (q.t > 74 || fr > 238) { q.x = 1; o.set('free'); o.swT = w.t + 70; w.applyHit(o, { dmg: 58, kb: 14, kbg: 9, ang: 46, lvl: 3, el: 'wind', ignoreInv: 1 }, f, f, f); }
    }
    f.st.sw = S.filter((q) => !q.x);
  };

  /* ===== 3 菇菇：治療。保全隊伍，自己幾乎打不倒人 ===== */
  R.push({
    id: 'dewcap', name: L('Dewcap', '菇菇'), title: L('Mushroom gardener', '蘑菇園丁'), role: L('Healer', '治療'), wpn: L('Garden hoe', '小鋤頭'), color: 0xff6f91, color2: 0xfff1d6, diff: 1,
    hp: 1080, spd: 4.89, weight: 1.0, jump: 11.4, float: 0, range: 2.2, ultRange: 6, sklRange: 4, n: 3,
    bio: L('Talks to every sprout, and scolds every bruise until it goes away.', '跟每棵小苗聊天，把每塊瘀青罵到消失。'),
    pro: L('Keeps the whole team standing', '讓整隊都站得住'), con: L('Weak blows once foes step out of the ring', '對手離開蘑菇圈，她就打不痛人'),
    tip: L('Plant the ring first, then fight inside it', '先種好蘑菇圈，再站在圈裡打'),
    sk: [L('Spore ring', '孢子蘑菇圈'), L('For 4.5 seconds: heals your team inside, stings and slows foes.', '持續四秒半，圈內隊友回血，敵人被孢子刺痛又變慢')], as: [L('Spore parachute', '孢子降落傘'), L('Drifts slowly. Spores heal allies below and slow foes.', '慢慢飄下，孢子幫下方隊友回血，並讓敵人變慢')], ul: [L('Garden party', '花園派對'), L('No attacks inside, allies heal fast. It ends with a giant burst.', '圈裡誰都不能攻擊，隊友大量回血，散場時炸開把敵人轟飛')],
    cdS: 300, cdA: 270,
    m: {
      a1: N(A(LT, 14, 2.3, 100, 45, 2.4, 8, 1), 2.5, 16, 1), a2: N(A(LT, 14, 2.3, 100, 45, 2.4, 8, 1), 2.5, -16, -1),
      a3: F(A(HV, 21, 2.5, 75, 92, 11, 30, 3), 32, 2.5, 78, 1),
      aa: M(36, [A(LT, 16, 2.2, 200, 66, 9, 32, 2, { lo: 1.4 })], { sw: [W(11, 2.2, -110, 90, 40, 0.7)], land: 13 }),
      gu: GU(2.6, 'spore'),
      sk: M(30, [], { cancel: 24, root: 1, tl: [{ k: 0, f0: 12, f1: 14, R: 3.4 }], ev: { 12(w, f) { for (const q of w.zones) if (q.kind === 'heal' && q.owner === f) q.life = 1; w.zone({ kind: 'heal', x: f.x, z: f.z, y: f.y, r: 3.4, life: 270, dmg: 11, owner: f }); } } }),
      as: M(104, [], { cancel: 24, rise: [2, 9.5], float: 1, glide: 1, recover: 1, land: 6, landEnd: 6, tl: [{ k: 0, f0: 8, f1: 100, R: 2.6 }], tick(w, f, fr) {
        if (fr < 8 || fr % 10) return; w.emit('spore', { x: f.x, y: f.y, z: f.z });
        for (const o of w.fighters) if (o.active() && o.y < f.y + 1.6 && U.hyp(o.x - f.x, o.z - f.z) < 2.6) { if (o.team === f.team) w.heal(o, 11, f); else if (!o.isInv() && !o.peace) { o.slowT = Math.max(o.slowT, 50); w.chip(o, 11 * f.mods.dmg, f); } }
      } }),
      ul: M(60, [], { cancel: 56, inv: [0, 30], cue: 2, root: 1, tl: [{ k: 0, f0: 24, f1: 28, R: 5.2 }], ev: { 24(w, f) { w.zone({ kind: 'party', x: f.x, z: f.z, y: f.y, r: 5.2, life: 390, owner: f }); } } }),
    },
  });

  /* ===== 4 閃閃：定格。讓對手看不到、動不了，但技能傷害很低 ===== */
  R.push({
    id: 'flick', name: L('Flick', '閃閃'), title: L('Fox on assignment', '狐狸攝影記者'), role: L('Stunner', '定格'), wpn: L('Steel tripod', '鋼製三腳架'), color: 0xff9f1c, color2: 0x2d3047, diff: 2,
    hp: 920, spd: 5.18, weight: 0.92, jump: 11.8, range: 2.7, ultRange: 6, sklRange: 5, n: 4,
    bio: L('Has never missed a shot. Has never asked permission either.', '從來沒有漏拍，也從來沒有先問過。'),
    pro: L('Pokes instantly, blinds and freezes foes', '一刺就到，還能讓人看不見、動不了'), con: L('Skills barely hurt, long rests between them', '技能幾乎不痛，間隔又長'),
    tip: L('Flash first, then walk behind them', '先閃瞎對手，再繞到背後'),
    sk: [L('Flash', '閃光燈'), L('Whites out the whole screen of anyone facing it.', '照到的對手整個畫面一片白')], as: [L('Photo swap', '交換場景'), L('Trade places with whoever the photo hits.', '照片打中誰，就跟誰交換位置')], ul: [L('Group photo', '大合照'), L('Say cheese. Everyone in the frame is dizzy for two seconds.', '笑一個，鏡頭裡的人全部暈眩兩秒')],
    cdS: 300, cdA: 270,
    m: {
      a1: N(A(TH, 7, 2.75, 24, 29, 2.2, 8, 1), 2, 0, 1, { cancel: 19, dur: 28 }), a2: N(A(TH, 7, 2.85, 24, 29, 2.2, 8, 1), 2, 0, 1, { cancel: 18, dur: 27 }), a3: N(A(LT, 15, 2.6, 170, 42, 2.6, 8, 1), 1.5, 0, 1),
      a4: F(A(HV, 21, 3.15, 40, 78, 11, 26, 3), 32, 2.5, 0, 1),
      aa: M(34, [A(TH + 2, 10, 2.7, 60, 60, 10.5, -55, 3, { lo: 2.2 })], { sw: [W(6, 2.7, -12, 12, 60, 0.5, { thrust: 1 })], land: 14 }),
      gu: GU(2.7, 'blunt'),
      sk: M(34, [], { cancel: 28, root: 1, tl: [{ k: 0, f0: 14, f1: 18, R: 5.4, arc: 100 }], ev: { 14(w, f) { SF.snap(w, f, 5.4, 100, 0); } } }),
      as: M(28, [], { cancel: 22, float: 1, recover: 1, line: [7, 8], ev: { 7(w, f) { const [x, z] = fwd(f, 0.7); w.shoot(f, { kind: 'photo', x, y: f.y + 0.95, z, sp: 21, r: 0.62, life: 21, seek: 0.03, hit: { dmg: 40, kb: 0, kbg: 0, ang: 0, lvl: 1, el: 'flash', swap: 1 }, onEnd(w, p) { if (p.life <= 0 && f.active() && !p.done && w.ter.ground(f.x, f.z, f.y + 0.5, 0) < -20) { const g = w.ter.ground(p.x, p.z, p.y + 0.6, 0); if (g > -20) w.warp(f, p.x, g + 0.3, p.z); } } }); } } }),
      ul: M(84, [], { cancel: 78, armor: [0, 60], cue: 2, root: 1, tl: [{ k: 0, f0: 44, f1: 50, R: 8, arc: 130 }], ev: { 44(w, f) { SF.snap(w, f, 8, 130, 1); } } }),
    },
  });
  // 按快門：小張讓人看不見，大合照讓鏡頭裡的人暈眩
  SF.snap = (w, f, r, arc, big) => {
    w.emit('flash', { f, x: f.x, y: f.y + 1, z: f.z, r, arc, big });
    for (const o of w.foes(f)) { const dx = o.x - f.x, dz = o.z - f.z, d = U.hyp(dx, dz); if (d > r || o.isInv() || o.peace || Math.abs(o.y - f.y) > 4 || (d > 1 && Math.abs(U.wrap(SF.M.atan2(dx, dz) - f.dir)) > (arc * Math.PI) / 360) || w.ter.blocked(f.x, f.y + 1, f.z, o.x, o.y + 1, o.z)) continue; if (o.state === 'dash' && w.dodge(o)) continue;
      if (big) w.applyHit(o, { dmg: 120, kb: 0, kbg: 0, ang: 0, lvl: 2, el: 'flash', dizzy: 120 }, f, f, f); else { if (w.applyHit(o, { dmg: 26, kb: 2, kbg: 0, ang: 10, lvl: 1, el: 'flash' }, f, f, f)) o.blindT = 110; } }
  };

  /* ===== 5 墨丸：隱匿。偷襲很痛，被抓到就完了 ===== */
  R.push({
    id: 'inkwell', name: L('Inkwell', '墨丸'), title: L('Octopus sneak', '章魚怪盜'), role: L('Assassin', '隱匿'), wpn: L('Eight arms', '八隻腕足'), color: 0x6a4cff, color2: 0x1b1036, diff: 3,
    hp: 870, spd: 5.79, weight: 0.9, jump: 12.2, range: 1.8, ultRange: 7, sklRange: 5, n: 5,
    bio: L('Three hearts, nine brains, and not one good intention.', '三顆心、九個腦，沒有一個安好心。'),
    pro: L('Unseen, quick, turns foes on each other', '看不見、手快，還能讓敵人自相殘殺'), con: L('Least health, no way to stop a charge', '體力最少，擋不住別人硬衝'),
    tip: L('Vanish, wait for a miss, then strike', '先消失，等對手揮空再出手'),
    sk: [L('Camouflage', '保護色'), L('Invisible for three seconds. Your first hit does 40% more.', '隱形三秒，現身的第一擊多四成傷害')], as: [L('Ink smoke', '墨煙彈'), L('Foes inside cannot see, and they can hurt their own team.', '煙裡的敵人看不清楚，還會打傷自己的隊友')], ul: [L('Black tide', '黑潮'), L('Hides your whole team. Foes in the ink lose health fast until they get out.', '讓全隊隱形，墨水裡的敵人會快速失血，直到逃出去')],
    cdS: 300, cdA: 300,
    m: {
      a1: N(A(LT - 2, 12, 1.85, 110, 30, 1.8, 8, 1, { el: 'ink' }), 3.5, 24, 1, { cancel: 15 }), a2: N(A(LT - 2, 12, 1.85, 110, 30, 1.8, 8, 1, { el: 'ink' }), 3.5, -24, -1, { cancel: 15 }), a3: N(A(LT - 2, 12, 1.95, 110, 31, 1.8, 8, 1, { el: 'ink' }), 3.5, 62, 1, { cancel: 15 }),
      a4: N(A(TH, 7, 2.3, 34, 31, 1.8, 8, 1, { el: 'ink' }), 5, 0, 1, { cancel: 13 }),
      a5: F(A(HV, 21, 2.25, 360, 76, 11, 34, 3, { el: 'ink' }), 28, 3, 10, 1),
      aa: M(30, [A(LT, 15, 2.1, 360, 62, 10, 58, 2, { el: 'ink', lo: 1.2 })], { sw: [W(5, 2.1, -170, 10, 20, 0.8, { slow: 1 }), W(12, 2.1, 0, 190, 20, 0.8, { slow: 1 })], land: 10 }),
      gu: GU(2.3, 'ink', { dur: 46, cancel: 46 }),
      sk: M(24, [], { cancel: 16, ev: { 12(w, f) { w.cloak(f, 180, 1); } } }),
      as: M(32, [], { cancel: 26, rise: [2, 8], recover: 1, line: [12, 5], ev: { 12(w, f) { const [x, z] = fwd(f, 0.7), t = w.nearestFoe(f, 9), d = t ? U.clamp(U.hyp(t.x - f.x, t.z - f.z), 1, 7) : 3; w.shoot(f, { kind: 'inkbomb', x, y: f.y + 0.9, z, sp: d / 0.6, vy: 2, grav: 24, r: 0.35, life: 80, onEnd(w, p) { w.zone({ kind: 'smoke', x: p.x, z: p.z, y: p.y, r: 3.6, life: 300, owner: f }); } }); } } }),
      ul: M(48, [], { cancel: 42, inv: [0, 26], cue: 2, root: 1, tl: [{ k: 0, f0: 20, f1: 24, R: 6 }], ev: { 20(w, f) { w.emit('ink', { x: f.x, y: f.y, z: f.z, r: 6 }); for (const o of w.fighters) if (o.team === f.team && o.active()) w.cloak(o, 380, 1); w.zone({ kind: 'tide', x: f.x, z: f.z, y: f.y, r: 6, life: 330, dmg: 25, owner: f }); } } }),
    },
  });

  /* ===== 6 狸匠：建築。改變地形，但要先花時間佈置 ===== */
  R.push({
    id: 'timber', name: L('Timber', '狸匠'), title: L('Beaver foreman', '河狸工頭'), role: L('Builder', '建築'), wpn: L('Big mallet', '大木槌'), color: 0xc98a4b, color2: 0xffd23f, diff: 2,
    hp: 1170, spd: 4.8, weight: 1.14, jump: 11.4, range: 2.2, ultRange: 3.6, sklRange: 4, n: 3,
    bio: L('Builds first, asks for the plans later.', '先蓋再說，圖紙之後再補。'),
    pro: L('Walls, lifts and a fast way across', '能擋人、能墊高，還能快速穿梭'), con: L('Slow swings, weak without his walls', '揮槌很慢，沒有牆就吃虧'),
    tip: L('Wall behind them, then hammer them into it', '先在對手背後立牆，再一槌敲上去'),
    sk: [L('Quick wall', '速成牆'), L('Raises a wall ahead. Stand still to be lifted up instead.', '往前立起一道牆，站著不動就把自己頂高')], as: [L('Zipline', '滑索'), L('Fires a cable and rides it. Your team can jump on too.', '射出滑索立刻滑過去，隊友在兩端按跳也能搭')], ul: [L('Wrecking ball', '拆除大鐵球'), L('Swings a giant ball for three seconds. The chain shoves foes out into it.', '甩動大鐵球三秒，靠太近的人會被鏈條推出去，再被鐵球掃到')],
    cdS: 270, cdA: 280,
    m: {
      a1: N(A(LT, 14, 2.25, 120, 54, 3, 8, 2), 3, 14, 1), a2: N(A(LT, 14, 2.25, 120, 56, 3, 8, 2), 3, -14, -1),
      a3: F(A(HV + 3, 25, 2.4, 60, 98, 13, 26, 3, { quake: 1 }), 36, 3, 80, 1, { shock: 21 }),
      aa: M(40, [A(LT + 2, 18, 2.2, 90, 80, 12, -64, 3, { lo: 2.0 })], { sw: [W(13, 2.2, -90, 70, 78, 0.7)], land: 17 }),
      gu: GU(2.6, 'blunt'),
      sk: M(32, [], { cancel: 24, root: 1, ev: { 12(w, f) { SF.wall(w, f); } } }),
      as: M(30, [], { cancel: 24, float: 1, recover: 1, line: [7, 10], ev: { 7(w, f) { SF.cable(w, f); } } }),
      ul: M(212, [], { cancel: 206, armor: [0, 212], cue: 2, tl: [{ k: 0, f0: 26, f1: 200, R: 3.7 }], tick(w, f, fr) { SF.ball(w, f, fr); } }),
    },
  });
  SF.ball = (w, f, fr) => {
    const i = f.inp, sp = fr < 26 || fr > 200 ? 0 : 2.6 / 60; f.vx += (i.mx * sp - f.vx) * 0.12; f.vz += (i.mz * sp - f.vz) * 0.12; f.dir += fr > 20 && fr < 202 ? 0.155 : 0; if (fr < 26 || fr > 200) return;
    if (f.ground && w.ter.ground(f.x + f.vx * 8, f.z + f.vz * 8, f.y + 0.4, 0) < -20) f.vx = f.vz = 0;
    if ((fr - 26) % 40 === 0) f.hs = new Set(); const BD = 2.7, x = f.x + SF.M.sin(f.dir) * 2.7, z = f.z + SF.M.cos(f.dir) * 2.7; f.st.ball = { x, y: f.y + 0.9, z };
    w.hitArea(f, x, f.y + 0.9, z, 1.05, { dmg: 92, kb: 13, kbg: 9, ang: 34, lvl: 3, el: 'blunt', far: 1 }, f.hs);
    // 鏈條：掃到站在裡面的人，只有一點點傷害，但會把人往外推到鐵球繞行的那一圈，下一圈就會被球掃到
    for (const o of w.foes(f)) {
      const dx = o.x - f.x, dz = o.z - f.z, d = U.hyp(dx, dz); if (d > 2.05 || Math.abs(o.y - f.y) > 1.6 || f.hs.has(o) || o.isInv() || o.peace > 0 || w.t - (o.chT || -99) < 36) continue;
      if (d > 0.6 && Math.abs(U.wrap(SF.M.atan2(dx, dz) - f.dir)) > SF.M.asin(Math.min(1, (o.r + 0.2) / d))) continue; o.chT = w.t;
      if (w.applyHit(o, SF.CHAIN, f, f, f) !== 'hit' || (o.state !== 'hurt' && o.state !== 'launch')) continue; const nx = d > 0.05 ? dx / d : SF.M.sin(f.dir), nz = d > 0.05 ? dz / d : SF.M.cos(f.dir), k = Math.max(0.2, BD - 0.15 - d) / (o.state === 'hurt' ? 6.1 : 17); o.vx = nx * k; o.vz = nz * k;
    }
  };
  SF.CHAIN = { dmg: 9, kb: 2, kbg: 0, ang: 10, lvl: 1, el: 'blunt', stun: 30, far: 1, multi: 1 };
  // 立牆：有推搖桿就立在前面，站著不動就從腳下頂起來
  SF.wall = (w, f) => {
    const up = f.brain ? !!f.brain.lift : U.hyp(f.inp.mx, f.inp.mz) < 0.3, [x, z] = up ? [f.x, f.z] : fwd(f, 1.9), g = w.ter.ground(x, z, f.y + 0.6, 0); if (g < -20) { f.cdS *= 0.35; return; }
    const o = { kind: 'box', x, z, hw: up ? 1.1 : 1.75, hd: up ? 1.1 : 0.5, rot: f.dir, y0: g - 0.3, y1: g + 1.95, surf: 'none', hp: 240, tag: 'cwall', own: f, die: w.t + 300 };
    for (const q of w.ter.solids) if (q.tag === 'cwall' && q.own === f && q.on) q.die = Math.min(q.die, w.t + 1);
    const c = SF.M.cos(f.dir), s = SF.M.sin(f.dir);
    for (const v of w.fighters) {
      if (!v.active() || (v.isInv() && v !== f)) continue; const dx = v.x - x, dz = v.z - z; if (Math.abs(dx * c - dz * s) > o.hw + 0.35 || Math.abs(dx * s + dz * c) > o.hd + 0.45 || Math.abs(v.y - g) > 1.4) continue;
      v.y = o.y1 + 0.05; if (v === f) { f.set('free'); f.vy = 9 / 60; f.ground = false; f.jumps = 1; } else if (v.team !== f.team) w.applyHit(v, { dmg: 44, kb: 12, kbg: 4, ang: 80, lvl: 2, el: 'blunt', up: 1 }, { x: f.x, z: f.z }, f, f); else { v.vy = 8 / 60; v.ground = false; }
    }
    const q = w.ter.add(o); w.emit('wallup', { s: q, x, y: g, z });
  };
  // 滑索：往前找最遠的落腳處，拉一條線並立刻滑過去
  SF.cable = (w, f) => {
    let e = null; const s = SF.M.sin(f.dir), c = SF.M.cos(f.dir), g0 = w.ter.ground(f.x, f.z, f.y + 0.5, 0);
    for (let d = 10; d >= 4 && !e; d -= 0.5) { const x = f.x + s * d, z = f.z + c * d, g = w.ter.ground(x, z, f.y + 3.5, -0.3, 0); if (g > -5 && !(w.ter.gs && w.ter.gs.hot)) e = { x, y: g, z }; }
    if (!e && g0 < -20) e = w.nearestGround(f.x, f.z, f.y, 12); if (!e) { f.cdS *= 0.35; return; }
    if (g0 > -20) { for (const p of w.props) if (p.kind === 'line' && p.owner === f) p.life = 1; w.prop({ kind: 'line', owner: f, x: f.x, y: g0, z: f.z, x2: e.x, y2: e.y, z2: e.z, r: 1.1, h: 2, life: 660 }); }
    w.emit('hook', { f, x: e.x, y: e.y + 1, z: e.z, t: 16 }); w.ride(f, e.x, e.y, e.z);
  };

  /* ===== 7 企隊長：爆破。遠遠丟炸彈，站定才能開火 ===== */
  R.push({
    id: 'skid', name: L('Captain Skid', '企隊長'), title: L('Grounded penguin pilot', '停飛的企鵝機長'), role: L('Bomber', '爆破'), wpn: L('Flare gun', '信號槍'), color: 0x2b59c3, color2: 0xffc145, diff: 2,
    hp: 880, spd: 4.8, weight: 0.96, jump: 11.6, range: 4.9, ultRange: 9, sklRange: 3, n: 4, gun: 1,
    bio: L('Penguins cannot fly. His plane was told the same thing.', '大家都說企鵝不會飛，他的飛機也這樣聽說。'),
    pro: L('Sets up to three bombs off at once and clears a whole lane', '三顆炸彈一次引爆，還能炸平一整條路'), con: L('Must stand still to shoot, slow to escape', '射擊要站定，逃跑又慢'),
    tip: L('Stick bombs where they will walk, then jump and press skill', '把炸彈黏在對手會走的地方，跳起來按技能引爆'),
    sk: [L('Sticky bombs', '黏性炸彈'), L('Place up to three. They stick to foes who touch them. Press again after the third, or jump and press, to blow them all up.', '最多放三顆，敵人碰到就會被黏住。放滿後再按一次，或提前跳起來按，就會全部引爆')], as: [L('Bomb hop', '炸彈跳'), L('With no bombs out, drops one and rides the blast upward.', '場上沒有黏性炸彈時，往下丟炸彈，借爆風飛高')], ul: [L('Air raid', '呼叫轟炸機'), L('Nine big bombs race down the line you face, almost at once.', '九顆大炸彈沿著你面對的方向，一路快速炸過去')],
    cdS: 30, cdA: 270, cdB: 420, bombs: 3,
    m: {
      a1: S(7, 5.3, (w, f) => flare(w, f, 25), { kick: 1 }), a2: S(7, 5.3, (w, f) => flare(w, f, 25), { kick: 1 }), a3: S(7, 5.3, (w, f) => flare(w, f, 27), { kick: 1 }),
      a4: F(A(HV, 21, 3.0, 60, 66, 11, 28, 3, { el: 'fire' }), 36, 0, 0, 1, { sw: [W(17, 3.2, -26, 26, 0, 0.95, { thrust: 1 }), W(18, 2.5, -40, 40, 0, 0.95)], go: [[18, 22, -4]], root: 1 }),
      aa: M(34, [A(LT, 15, 2.6, 80, 62, 10, -48, 3, { el: 'fire', lo: 2.0 })], { hop: [12, 4], sw: [W(11, 2.6, -26, 26, 40, 0.5, { thrust: 1 })], land: 13 }),
      gu: GU(2.5, 'fire'),
      sk: M(20, [], { cancel: 13, ev: { 6(w, f) { SF.stick(w, f); } } }),
      bm: M(24, [], { cancel: 16, float: 1, recover: 1, cue: 1, ev: { 4(w, f) { if (!f.ground && w.ter.ground(f.x, f.z, f.y + 0.5, 0) < -20) { f.vy = 13 / 60; w.emit('blast', { x: f.x, y: f.y, z: f.z, r: 1.4, el: 'fire', lvl: 2, kind: 'bomb' }); } SF.boom(w, f); } } }),
      as: M(34, [], { cancel: 26, rise: [5, 13], recover: 1, tl: [{ k: 0, f0: 5, f1: 12, R: 2.2 }], ev: { 5(w, f) { w.blast(f, f.x, f.y + 0.2, f.z, 2.2, { dmg: 64, kb: 9.5, kbg: 6, ang: 40, lvl: 3, el: 'fire', quake: 1 }, { kind: 'bomb' }); } } }),
      ul: M(70, [], { cancel: 64, armor: [0, 60], cue: 2, root: 1, tl: [{ k: 1, f0: 16, f1: 50, L: 13.8, w: 2.2 }], ev: { 16(w, f) { const s = SF.M.sin(f.dir), c = SF.M.cos(f.dir); w.emit('plane', { x: f.x, y: f.y, z: f.z, s, c, L: 13.8 }); for (let i = 0; i < 9; i++) w.strike({ x: f.x + s * (2 + i * 1.35), z: f.z + c * (2 + i * 1.35), r: 2.2, t: 24 + i * 6, kind: 'bomb', owner: f, dmg: 125, kb: 11, kbg: 7, ang: 58, lvl: 3, el: 'fire' }); } } }),
    },
  });
  // 黏性炸彈：放在前面，伸手可及的敵人直接黏在身上；之後誰碰到就黏誰，閃避或翻滾可以甩掉。引爆時同一瞬間全部爆炸
  SF.bombs = (w, f) => w.props.filter((p) => p.kind === 'sbomb' && p.owner === f && !p.gone);
  SF.stick = (w, f) => {
    if (SF.bombs(w, f).length >= f.def.bombs) return; const [x, z] = fwd(f, 0.95), g = w.ter.ground(x, z, f.y + 0.6, 0) > -20, p = w.prop({ kind: 'sbomb', owner: f, x: g ? x : f.x, y: f.y + 0.3, z: g ? z : f.z, r: 0.5, h: 0.6, life: 900, fall: 1, arm: 12, lock: 0, to: null, a: 0 });
    for (const o of w.foes(f)) { const dx = o.x - f.x, dz = o.z - f.z, d = U.hyp(dx, dz); if (d < 1.7 && !o.isInv() && !(o.peace > 0) && o.state !== 'dash' && Math.abs(o.y - f.y) < 1.2 && (d < 0.7 || Math.abs(U.wrap(SF.M.atan2(dx, dz) - f.dir)) < 0.9)) { w.stickTo(p, o); break; } }
  };
  SF.boom = (w, f) => { const L = SF.bombs(w, f); for (const p of L) { p.gone = 1; w.blast(f, p.x, p.y + 0.5, p.z, 2.3, { dmg: 80, kb: 11, kbg: 7.5, ang: 52, lvl: 3, el: 'fire', quake: 1 }, { kind: 'sbomb', big: 1 }); } if (L.length) { f.cdS = f.cdMax = f.def.cdB * f.mods.cd; w.emit('boomall', { f, n: L.length, x: f.x, y: f.y, z: f.z }); } };
  // 技能鍵現在會做什麼：還能放就放；放滿了、或人在空中，就引爆；場上沒炸彈時，空中是炸彈跳
  R[R.length - 1].pick = (w, f) => {
    const n = SF.bombs(w, f).length, out = !f.ground && w.ter.ground(f.x, f.z, f.y + 0.5, 0) < -20;
    if (n && !f.ground) return { key: 'bm', cd: f.def.cdB, free: 1 }; if (n >= f.def.bombs) return { key: 'bm', cd: f.def.cdB };
    if (f.ground) return { key: 'sk', cd: f.def.cdS }; return out && f.cdS > 0 && !f.airSk ? { key: 'as', cd: f.cdS, free: 1 } : null; // 掉出場外時，炸彈跳不受引爆後的長冷卻限制，每次離地一次
  };
  function flare(w, f, dmg) { const [x, z] = fwd(f, 0.9); w.shoot(f, { kind: 'flare', x, y: f.y + 0.95, z, sp: 24, r: 0.34, life: 12, seek: 0.015, hit: { dmg, kb: 1.8, kbg: 0.4, ang: 8, lvl: 1, el: 'fire', stun: f.mvd.stun || 27 } }); w.emit('muzzle', { f, x, y: f.y + 0.95, z }); }

  /* ===== 8 玥玥：重力。聚人、亂飛，自己很慢熱 ===== */
  R.push({
    id: 'moonpip', name: L('Moonpip', '玥玥'), title: L('Runaway moon rabbit', '蹺班的月兔'), role: L('Gravity', '重力'), wpn: L('Orbiting moons', '環身雙月'), color: 0xb9a7ff, color2: 0xffe08a, diff: 3,
    hp: 980, spd: 5.08, weight: 0.92, jump: 14.0, float: 50, range: 2.05, ultRange: 7, sklRange: 6, n: 3,
    bio: L('Left the moon for one weekend, and the tides have been late ever since.', '只是請了個週末假，潮水從此天天遲到。'),
    pro: L('Pulls crowds together for the whole team', '把敵人聚成一堆，讓全隊一起打'), con: L('Every attack is a slow full circle', '每一招都要繞一圈，出手慢'),
    tip: L('Roll the ball in, then jump in after it', '先滾出引力球，再跟著跳進去'),
    sk: [L('Gravity ball', '引力球'), L('A slow ball. The pull is strong near the middle and fades fast further out.', '滾得很慢，靠近球心吸力很強，越外圍越弱')], as: [L('Moon step', '月步'), L('Blinks ahead and floats. Your next jump is free.', '瞬間移動到前方並飄浮，還能再跳一次')], ul: [L('Upside down', '天翻地覆'), L('Turns gravity in a wide circle. Foes inside fall that way, and landings and walls hurt.', '圓圈裡的重力轉向，敵人會往那邊掉，摔落和撞牆都會受傷')],
    cdS: 300, cdA: 230,
    m: {
      // 普攻的距離和速度都是別人的 85% 左右：圈小一點，轉得也慢一點
      a1: N(A(15, 19, 2.08, 360, 46, 2.6, 8, 1, { el: 'moon' }), 2.5, 8, 1, { cancel: 26, dur: 38, pace: 0.86 }), a2: N(A(15, 19, 2.08, 360, 46, 2.6, 8, 1, { el: 'moon' }), 2.5, -8, -1, { cancel: 26, dur: 38, pace: 0.86 }),
      a3: F(A(21, 26, 2.13, 360, 74, 13, 82, 3, { el: 'moon', up: 1 }), 38, 2, 0, 1, { jc: 1, shock: 21, pace: 0.86 }),
      aa: M(45, [A(14, 19, 1.95, 360, 66, 11.5, -60, 3, { el: 'moon', lo: 1.8 })], { sw: [W(6, 1.95, -170, 10, 0, 0.5, { slow: 1 }), W(14, 1.95, 0, 190, 0, 0.5, { slow: 1 })], land: 15, pace: 0.86 }),
      gu: GU(2.6, 'moon'),
      sk: M(38, [], { cancel: 30, root: 1, line: [16, 4.8, 1.6], ev: { 16(w, f) { const [x, z] = fwd(f, 1.2); w.shoot(f, { kind: 'grav', x, y: f.y + 1.0, z, sp: 2.4, r: 0.8, life: 120, pierce: 1, ground: 1, pullR: 5.2, pull: 8.4, onEnd(w, p) { w.blast(f, p.x, p.y, p.z, 2.4, { dmg: 72, kb: 9.5, kbg: 5, ang: 70, lvl: 3, el: 'moon' }, { kind: 'grav' }); } }); } } }),
      as: M(26, [], { cancel: 16, float: 1, recover: 1, inv: [3, 9], ev: { 6(w, f) { let d = 4.6; if (w.ter.ground(f.x, f.z, f.y + 0.5, 0) < -20) d = 5.4; const k = w.ter.blocked(f.x, f.y + 0.9, f.z, f.x + SF.M.sin(f.dir) * d, f.y + 0.9, f.z + SF.M.cos(f.dir) * d); if (k) d = 1.6; const [x, z] = fwd(f, d); w.warp(f, x, f.y + 0.7, z); f.vy = 5 / 60; f.jumps = 1; f.airAtk = 0; } } }),
      ul: M(58, [], { cancel: 52, inv: [0, 28], cue: 2, root: 1, tl: [{ k: 0, f0: 26, f1: 30, R: 7.5 }], ev: { 26(w, f) { SF.flip(w, f, 7.5, 120); } } }),
    },
  });
  // 天翻地覆：一個圓柱形的重力圈，圈裡的重力全部轉向同一個隨機方向（三次有一次往上）。開招瞬間閃掉的人，這一圈都不受影響
  SF.flip = (w, f, r, t) => {
    const k = w.rng.int(6), a = w.rng() * 6.283, g = k < 2 ? { x: 0, y: 1, z: 0 } : { x: SF.M.sin(a), y: 0, z: SF.M.cos(a) }, ex = new Set();
    w.emit('flip', { f, x: f.x, y: f.y, z: f.z, r, g });
    for (const o of w.foes(f)) { if (!SF.inFlip({ x: f.x, y: f.y, z: f.z, r }, o) || o.isInv() || o.peace) continue; if (o.state === 'dash' && w.dodge(o)) { ex.add(o); continue; } w.applyHit(o, { dmg: 120, kb: 3, kbg: 0, ang: 60, lvl: 2, el: 'moon' }, f, f, f); }
    w.zone({ kind: 'flip', x: f.x, z: f.z, y: f.y, r, h: SF.FLIP.h, life: t, owner: f, g, ex });
  };
  // 重力圈的規則：h 圓柱的高度（往下多算 1 公尺）、push 側向重力（公尺/秒）、fall 離開後還會摔傷多久、撞牆加成
  SF.FLIP = { h: 5, push: 6.6, fall: 90, splat: 1.6 };
  SF.inFlip = (z, o) => o.y > z.y - 1 && o.y < z.y + SF.FLIP.h && U.hyp(o.x - z.x, o.z - z.z) <= z.r;

  /* ===== 9 絲姨：陷阱。讓對手一步都不敢亂踩，但被貼身就慌 ===== */
  R.push({
    id: 'hemly', name: L('Hemly', '絲姨'), title: L('Spider seamstress', '蜘蛛裁縫'), role: L('Trapper', '陷阱'), wpn: L('Needle and thread', '飛針與線'), color: 0xd6336c, color2: 0x20c5b5, diff: 3,
    hp: 860, spd: 4.84, weight: 0.9, jump: 11.8, range: 5.6, ultRange: 8, sklRange: 5, n: 3, gun: 1,
    bio: L('Eight hands, no waiting list. She will take you in at the waist.', '八隻手，不用排隊，連你的腰都能順便收一收。'),
    pro: L('Longest reach, one hit can hurt a crowd', '射程最遠，打一個能痛一群'), con: L('Every needle needs a stop, poor up close', '每一針都要站定，近身很弱'),
    tip: L('Sew them together, then hit the easy one', '先把人縫在一起，再挑好打的那個打'),
    sk: [L('Balloon trap', '氣球陷阱'), L('Hidden on the floor. Whoever steps on it floats up helpless.', '藏在地上，踩到的人會無助地飄起來')], as: [L('Thread pull', '穿針引線'), L('Hooks a foe and reels them in, or pulls you to safety.', '勾住敵人拉過來，在場外則把自己拉回去')], ul: [L('Red stitches', '紅線縫合'), L('Ties foes together, so hurting one hurts them all. For eight seconds she fires needles like a machine gun.', '把敵人縫在一起，打一個其他人也痛；八秒內飛針像機關槍一樣連射')],
    cdS: 210, cdA: 270,
    m: {
      a1: S(LT, 6.4, (w, f) => needle(w, f, 38, 0), { draw: 1 }), a2: S(LT, 6.4, (w, f) => needle(w, f, 38, 0), { draw: 1 }), a3: S(HV + 4, 7.9, (w, f) => needle(w, f, 72, 1), { draw: 1, fin: 1, dur: 62, cancel: 62 }),
      ar: M(24, [], { cancel: 20, combo: 1, root: 1, draw: 1, line: [4, 6.4], ev: { 4: (w, f) => needle(w, f, 17, 0, 1), 9: (w, f) => needle(w, f, 17, 0, -1), 14: (w, f) => needle(w, f, 17, 0, 1), 19: (w, f) => { f.rapidN = (f.rapidN + 1) % 3; needle(w, f, f.rapidN ? 17 : 40, 0, f.rapidN ? -1 : -2); } } }),
      aa: M(34, [], { root: 1, line: [12, 4], land: 13, ev: { 12(w, f) { const [x, z] = fwd(f, 0.8); w.shoot(f, { kind: 'needle', x, y: f.y + 0.7, z, sp: 17, vy: -9, r: 0.45, life: 26, hit: { dmg: 58, kb: 9, kbg: 5, ang: -40, lvl: 2, el: 'thread' } }); } } }),
      gu: GU(2.4, 'thread', { dur: 48, cancel: 48 }),
      sk: M(28, [], { cancel: 20, root: 1, ev: { 12(w, f) { const mine = w.props.filter((p) => p.kind === 'mine' && p.owner === f); if (mine.length > 1) mine[0].life = 1; const [x, z] = fwd(f, 1.1), g = w.ter.ground(x, z, f.y + 0.6, 0) > -20; w.prop({ kind: 'mine', owner: f, x: g ? x : f.x, y: f.y, z: g ? z : f.z, r: 0.95, h: 0.4, life: 1080, arm: 30, fall: 1 }); } } }),
      as: M(36, [], { cancel: 30, float: 1, recover: 1, line: [8, 5.7], ev: { 8(w, f) { hook(w, f); } } }),
      ul: M(52, [], { cancel: 48, inv: [0, 26], cue: 2, root: 1, tl: [{ k: 0, f0: 22, f1: 26, R: 8.2 }], ev: { 22(w, f) { f.rapidT = 480; f.rapidN = 0; SF.thread(w, f, 8.2, 480); } } }),
    },
  });
  SF.thread = (w, f, r, t) => { const Q = w.foes(f).filter((o) => U.hyp(o.x - f.x, o.z - f.z) < r && !o.isInv() && !o.peace); for (const o of Q) { w.applyHit(o, { dmg: 60, kb: 4, kbg: 1, ang: 20, lvl: 2, el: 'thread' }, f, f, f); o.link = { by: f, t, solo: Q.length < 2 }; } w.emit('thread', { f, L: Q, r, x: f.x, y: f.y, z: f.z }); };
  // side 是連射：左右兩手輪流，針比較輕、硬直短；每三輪的最後一針（-2）把人打倒，讓對方有機會翻滾離開
  function needle(w, f, dmg, big, side) {
    const end = side === -2; if (end) side = -1; let [x, z] = fwd(f, 0.9); if (side) { x += SF.M.cos(f.dir) * 0.24 * side; z -= SF.M.sin(f.dir) * 0.24 * side; }
    w.shoot(f, { kind: 'needle', x, y: f.y + 0.95, z, sp: big ? 30 : 25, r: big ? 0.5 : 0.36, life: big ? 14 : 13, big, fast: side ? 1 : 0, pierce: big, seek: side ? 0.02 : 0.012, hit: end ? { dmg, kb: 10.6, kbg: 6, ang: 28, lvl: 3, el: 'thread' } : side ? { dmg, kb: 1.4, kbg: 0.3, ang: 8, lvl: 1, el: 'thread', stun: 15, tap: 1 } : big ? { dmg, kb: 10.6, kbg: 7, ang: 26, lvl: 3, el: 'thread' } : { dmg, kb: 2.2, kbg: 0.5, ang: 8, lvl: 1, el: 'thread', stun: f.mvd.stun || 34 } });
    w.emit('muzzle', { f, x, y: f.y + 0.95, z, bow: 1, rapid: side ? 1 : 0 });
  }
  function hook(w, f) {
    // 在場外時改勾最近的平台
    if (w.ter.ground(f.x, f.z, f.y + 0.5, 0) < -50) { const g = w.nearestGround(f.x, f.z, f.y, 9.5); if (g) { w.emit('hook', { f, x: g.x, y: g.y, z: g.z, t: 14 }); f.zip = { x: g.x, y: g.y + 0.3, z: g.z, t: 20 }; return; } }
    const [x, z] = fwd(f, 0.7); w.shoot(f, { kind: 'hook', x, y: f.y + 0.8, z, sp: 23, r: 0.6, life: 14, rope: 1, hit: { dmg: 42, kb: 0, kbg: 0, ang: 0, lvl: 2, el: 'thread', reel: 1, stun: 34 }, wall(w, p) { const o = p.owner; w.emit('hook', { f: o, x: p.x, y: p.y, z: p.z, t: 12 }); o.zip = { x: p.x, y: o.y + 0.4, z: p.z, t: 14 }; } });
  }

  /* ===== 10 犀霸：突破。頂著攻擊往前走，但完全沒有遠程 ===== */
  R.push({
    id: 'rumble', name: L('Rumble', '犀霸'), title: L('Rhino wrestling champ', '犀牛摔角王'), role: L('Breaker', '突破'), wpn: L('Horn and fists', '鐵角與雙拳'), color: 0xe4572e, color2: 0x4b5563, diff: 1,
    hp: 1190, spd: 4.75, weight: 1.24, jump: 11.4, range: 1.8, ultRange: 2.8, sklRange: 3.4, n: 4,
    bio: L('Undefeated in eleven leagues. The doors in his house are all rhino shaped.', '十一個聯盟的不敗王者，他家每扇門都是犀牛形狀。'),
    pro: L('Walks through hits and grabs the leader', '頂著攻擊前進，專抓帶頭的那個'), con: L('Short arms, nothing to use from range', '手很短，遠距離完全沒辦法'),
    tip: L('Combo ends in a launch: jump and punch them down', '連段最後把人頂飛，跳起來再往下灌'),
    sk: [L('Iron hide', '鐵皮霸體'), L('Three seconds without knockback. Damage still counts.', '三秒內不會被擊退，傷害照吃')], as: [L('Horn charge', '飛空衝角'), L('Charges straight through the air, horn first.', '在空中筆直衝出去，用角頂飛人')], ul: [L('Sky piledriver', '沖天倒栽摔'), L('Grabs one foe, jumps sky high and plants them.', '抓住一個人跳上天，再倒插進地板')],
    cdS: 300, cdA: 270,
    m: {
      a1: N(A(LT, 14, 1.85, 80, 42, 2.6, 8, 1), 3.5, 0, 1), a2: N(A(LT, 14, 1.85, 80, 42, 2.6, 8, 1), 3.5, 0, -1), a3: N(A(LT, 15, 1.95, 110, 50, 2.8, 8, 1), 3.5, 60, 1),
      a4: F(A(HV, 21, 2.0, 80, 82, 13.6, 82, 3, { up: 1 }), 30, 4, 78, 1, { jc: 1 }),
      aa: M(36, [A(10, 14, 2.0, 120, 78, 12, -62, 3, { lo: 1.6 })], { sw: [W(9, 2.0, -100, 50, 70, 0.8)], land: 14 }),
      gu: GU(2.5, 'blunt'),
      sk: M(30, [A(LT, 14, 2.4, 360, 26, 6, 34, 2)], { cancel: 24, root: 1, sw: [], shock: 12, ev: { 12(w, f) { f.armT = Math.round(180 * f.mods.arm); w.emit('buff', { f, kind: 'armor', x: f.x, y: f.y + 0.9, z: f.z }); } } }),
      as: M(38, [H(7, 24, 0.7, 0.85, 0.85, 82, 12, 8, 30, 3)], { cancel: 32, float: 1, armor: [4, 26], go: [[7, 22, 13.5]], recover: 1, line: [7, 4.6, 0.8] }),
      ul: M(130, [], { cancel: 122, armor: [0, 118], cue: 2, go: [[14, 36, 11.5]], grab: [14, 38, 1.7], whiff: 62, tl: [{ k: 1, f0: 14, f1: 38, L: 5, w: 1 }] }),
    },
  });

  // 招式 → 地上光線：k 0 扇形或圓、1 直線；f0 出招、f1 結束
  SF.tele = (m) => {
    if (m.tl) return m.tl; const o = [];
    if (m.line) o.push({ k: 1, f0: m.line[0], f1: m.line[0] + (m.hits.length ? 11 : 5), L: m.line[1], w: m.line[2] || 0.42 });
    else if (m.grab) o.push({ k: 1, f0: m.grab[0], f1: m.grab[1], L: 5, w: 1 });
    else for (const h of m.hits) o.push(h.R ? { k: 0, f0: h.f0, f1: h.f1, R: h.R, arc: h.arc } : { k: 0, f0: h.f0, f1: h.hold ? m.dur : h.f1, R: m.landShock ? m.landShock.r : h.r + 0.2, off: m.landShock ? 0 : h.x });
    if (m.shield) o.push({ k: 0, f0: m.shield[0], f1: m.shield[1], R: 1.6, arc: 170 });
    return (m.tl = o);
  };
  SF.fighter = (id) => R.find((r) => r.id === id) || R[0];
  // 連段銜接：被打中後的硬直自動對齊下一擊，連得上，但收尾之後一定斷
  for (const r of R) for (let i = 1; i < r.n; i++) { const m = r.m['a' + i], q = r.m['a' + (i + 1)], h = m.hits[0], at = q.hits[0] ? q.hits[0].f0 : +Object.keys(q.ev)[0]; if (h) h.stun = m.cancel - h.f0 + at + 5; else { m.stun = m.cancel - m.line[0] + at + 2; } }

  /* ===== 六種道具，每一場只會出現其中兩種：一種攻擊、一種輔助 ===== */
  SF.ITEMS = [
    { id: 'tuna', kind: 0, name: L('Frozen tuna', '冷凍鮪魚'), uses: 3, color: 0x7fb7e6, desc: L('Three big swings that slow whoever they hit.', '揮三下，打到的人會變慢') },
    { id: 'popcorn', kind: 0, name: L('Popcorn bomb', '爆米花彈'), uses: 1, color: 0xffd34d, desc: L('Throw it for one big pop and a few small ones.', '丟出去先爆一大下，再爆幾小下') },
    { id: 'pearl', kind: 0, name: L('Boba blaster', '珍奶砲'), uses: 6, color: 0xb98256, desc: L('Six quick shots. Stand still to fire.', '六顆珍珠，站定才能發射') },
    { id: 'soda', kind: 1, name: L('Cloud soda', '雲朵汽水'), uses: 1, color: 0x9be7ff, desc: L('Run faster for a while.', '一段時間跑得更快') },
    { id: 'charm', kind: 1, name: L('Lucky charm', '平安符'), uses: 1, color: 0xe63946, desc: L('Blocks one heavy hit.', '擋下一次重擊') },
    { id: 'bento', kind: 1, name: L('Tin lunchbox', '鐵盒便當'), uses: 1, color: 0xf3a35c, desc: L('Heals 18%. Do not get hit while eating.', '回復一成八的體力，吃的時候別被打') },
  ];
  SF.item = (id) => SF.ITEMS.find((i) => i.id === id);
  // 用種子決定這一場的兩種道具
  SF.pickItems = (seed) => { const r = U.rng((seed ^ 0x5bd1e995) >>> 0), a = SF.ITEMS.filter((i) => i.kind === 0), b = SF.ITEMS.filter((i) => i.kind === 1); return [r.pick(a).id, r.pick(b).id]; };

  /* ===== 登天塔的強化 ===== */
  SF.PERKS = [
    { id: 'pow', name: L('Heavy hands', '拳拳到肉'), desc: L('Deal 15% more damage', '造成的傷害提高 15%'), ap: (m) => (m.dmg *= 1.15) },
    { id: 'hp', name: L('Iron stomach', '鐵胃'), desc: L('22% more health', '體力上限提高 22%'), ap: (m) => (m.hp *= 1.22) },
    { id: 'spd', name: L('Quick feet', '飛毛腿'), desc: L('Move 12% faster', '移動速度提高 12%'), ap: (m) => (m.spd *= 1.12) },
    { id: 'cd', name: L('Impatient', '急性子'), desc: L('Skills return 22% sooner', '技能冷卻縮短 22%'), ap: (m) => (m.cd *= 0.78) },
    { id: 'kb', name: L('Home run', '全壘打'), desc: L('22% more knockback', '擊退力道提高 22%'), ap: (m) => (m.kb *= 1.22) },
    { id: 'vamp', name: L('Hearty meal', '吃飽再打'), desc: L('Heal 7% of the damage you deal', '造成傷害的 7% 回成體力'), ap: (m) => (m.vamp += 0.07) },
    { id: 'jump', name: L('Cloud step', '踩雲'), desc: L('One more jump in midair', '空中可以再多跳一次'), ap: (m) => (m.jumps += 1) },
    { id: 'dash', name: L('Slick soles', '滑步'), desc: L('One more dodge, and they return faster', '閃避多一格，恢復也更快'), ap: (m) => { m.dashes += 1; m.dashCd *= 0.8; } },
    { id: 'splat', name: L('Human bowling', '連鎖保齡球'), desc: L('Double damage from walls and collisions', '撞牆與撞人的傷害變成兩倍'), ap: (m) => (m.splat *= 2) },
    { id: 'arm', name: L('Golden stance', '金身'), desc: L('Anti-knockback lasts 60% longer', '防擊退的時間延長 60%'), ap: (m) => (m.arm *= 1.6) },
    { id: 'ult', name: L('Hot blood', '熱血'), desc: L('Ultimate fills 35% faster', '必殺能量累積快 35%'), ap: (m) => (m.ult *= 1.35) },
    { id: 'charm', name: L('Pocket charm', '隨身護符'), desc: L('Start each floor with a lucky charm', '每一層開始時帶著平安符'), ap: (m) => (m.charm += 1) },
  ];
})();
