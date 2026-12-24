// 五個場景的地形與機關（純邏輯，畫面在 13-stageview.js）
(function () {
  const { U, Solid } = SF;
  const cyl = (x, z, r, y1, o) => Object.assign({ kind: 'cyl', x, z, r, y1, y0: y1 - 2.4 }, o);
  const box = (x, z, hw, hd, y1, o) => Object.assign({ kind: 'box', x, z, hw, hd, y1, y0: y1 - 2.4 }, o);
  // 斜坡：沿 rot 方向（sin,cos）往上
  const ramp = (x, z, hw, hd, rot, ya, yb, o) => Object.assign({ kind: 'ramp', x, z, hw, hd, rot, ya, yb, y0: Math.min(ya, yb) - 1.4, surf: 'stone' }, o);
  // 彈跳台：給目標點與初速，反推水平速度
  const pad = (x, z, tx, tz, ty, vy) => {
    const g = SF.GRAV, T = (vy + Math.sqrt(Math.max(1, vy * vy - 2 * g * ty))) / g;
    return { x, z, r: 0.95, vx: (tx - x) / T, vy, vz: (tz - z) / T, cd: 0 };
  };
  SF.GRAV = 34; SF.shape = { cyl, box, ramp, pad };

  const lo = SF.L, S = (SF.STAGES = []);

  /* ---------- 1 雲頂牧場 ---------- */
  S.push({
    id: 'meadow', name: lo('Cloudtop Pasture', '雲頂牧場'), sub: lo('Windmill gusts', '風車陣風'), color: 0x6cc644,
    desc: lo('The hill is easy to hold until the gale sweeps the highest fighter off. Hide behind hay or boulders.', '中央山丘易守，但強風一來，站得高的人最先被吹走。躲到乾草捲或巨石後面可以避風。'),
    killY: -9, ext: 15, zone: { x: 0, z: 5.2, r: 4.3, y: 0 },
    ores: [[-12.7, 1.2], [-8.2, 6.6], [12.7, -1.2], [9.2, -7.6], [-3.6, 8.2], [4.2, 7.6], [-4.6, -5.0], [5.2, -8.2], [2.6, -1.2, 1], [-2.6, -4.2, 1]],
    bases: [[-10.6, 2.0], [10.6, -2.0]], spawns: [[-9, 4], [9, -4], [-7, -5], [5.4, -5.6], [-10.6, 0.6], [10.6, -0.6], [0, 8.6]],
    itemSpots: [[0, 6.5], [-10.5, 1], [10.5, -1], [-3, -7.5], [4.5, 6.5]],
    solids() {
      const L = [
        cyl(0, 0, 11, 0, { surf: 'grass', ledge: true }), cyl(-9.5, 3, 5.6, 0, { surf: 'grass', ledge: true }), cyl(9.5, -3, 5.6, 0, { surf: 'grass', ledge: true }),
        cyl(0, -2.6, 3.9, 1.6, { surf: 'grass', y0: -0.4, tag: 'hill' }),
        cyl(0, -3.4, 1.35, 8, { surf: 'none', y0: 0, tag: 'mill', walk: false }),
        cyl(-11.6, 5.4, 1.9, 1.5, { surf: 'rock', y0: -0.4, tag: 'boulder' }), cyl(11.6, -5.4, 1.9, 1.5, { surf: 'rock', y0: -0.4, tag: 'boulder' }),
      ];
      for (const a of [-1.05, 1.05]) L.push(ramp(SF.M.sin(a) * 5.3, -2.6 + SF.M.cos(a) * 5.3, 1.35, 2.3, a + Math.PI, 0, 1.6, { surf: 'path' }));
      for (const [x, z] of [[-5.5, 5.2], [6.2, 2.2], [-7.2, -1.6], [6.6, -6.6]]) L.push(cyl(x, z, 0.85, 1.35, { surf: 'none', y0: 0, hp: 130, tag: 'hay' }));
      return L;
    },
    pads: () => [pad(-4.6, -7.6, 1.6, -0.6, 1.6, 15), pad(9.6, 0.4, 1.4, -1.4, 1.6, 15)],
    bushes: [[-9.6, 1.2, 1.7], [9.2, -2.6, 1.7], [1.8, 8.3, 1.5], [-2.2, -9.0, 1.4]],
    update(w) {
      const T = w.t % 1200, st = w.st;
      if (T === 700) { st.wind = w.rng() < 0.5 ? 1 : -1; w.emit('warn', { text: st.wind > 0 ? lo('Gale coming from the left', '強風要從左邊吹來了') : lo('Gale coming from the right', '強風要從右邊吹來了'), kind: 'wind', dir: st.wind }); }
      st.windT = T >= 820 && T < 1040 ? 1 : 0;
      if (T === 820) w.emit('wind', { dir: st.wind });
      if (st.windT) for (const f of w.fighters) {
        if (!f.active() || f.state === 'ledge') continue;
        if (w.ter.blocked(f.x, f.y + 0.6, f.z, f.x - st.wind * 2.6, f.y + 0.6, f.z)) continue;
        f.pushx += st.wind * (f.y > 1 ? 3.6 : 2.3) * (f.ground ? 1 : 1.25) / f.weight;
      }
    },
  });

  /* ---------- 2 熔心鍛造廠 ---------- */
  S.push({
    id: 'forge', name: lo('Moltenheart Forge', '熔心鍛造廠'), sub: lo('Rising anvil', '升降鍛錘'), color: 0xe2582e,
    desc: lo('The middle anvil rises and falls. Rule the room up high, get squeezed down low. Stay out of the lava.', '中央鍛台會升降。升起時居高臨下，降下時兩側的人都能包夾。別踩進岩漿溝。'),
    killY: -9, ext: 14, zone: { x: 0, z: 0, r: 4.3, y: 0 },
    ores: [[-11.6, 3.6], [11.6, 3.6], [-11.4, -7.6], [11.4, -7.6], [-8.0, -1.8], [8.0, -1.8], [-2.6, 7.6], [2.6, 7.6], [0, -7.8, 1], [0, 4.4, 1]],
    bases: [[-9.7, 3.6], [9.7, 3.6]], spawns: [[-9.5, 2], [9.5, 2], [-3, -5], [3, 5], [-9.5, -3], [9.5, -3]],
    itemSpots: [[-10.5, 6.6], [10.5, 6.6], [0, -5.5], [0, 7.5]],
    solids() {
      const L = [
        box(0, 0, 4.6, 9.6, 0, { surf: 'metal', ledge: true }),
        box(-9.7, 0, 3.3, 9.6, 0, { surf: 'metal', ledge: true }), box(9.7, 0, 3.3, 9.6, 0, { surf: 'metal', ledge: true }),
        box(-5.5, 0, 1.0, 2.1, 0, { surf: 'grate' }), box(5.5, 0, 1.0, 2.1, 0, { surf: 'grate' }),
        box(-5.5, 0, 0.95, 9.6, -0.55, { surf: 'lava', hot: 95, wall: false }), box(5.5, 0, 0.95, 9.6, -0.55, { surf: 'lava', hot: 95, wall: false }),
        box(0, 0, 2.2, 2.2, 0.02, { surf: 'plate', y0: -2.4, tag: 'piston' }),
        box(-10.4, -7.2, 2.4, 2.2, 1.7, { surf: 'plate', y0: -0.2, tag: 'deck' }), box(10.4, -7.2, 2.4, 2.2, 1.7, { surf: 'plate', y0: -0.2, tag: 'deck' }),
        ramp(-10.4, -3.0, 1.3, 2.2, Math.PI, 0, 1.7, { surf: 'grate' }), ramp(10.4, -3.0, 1.3, 2.2, Math.PI, 0, 1.7, { surf: 'grate' }),
        box(-9.7, 6.6, 3.2, 1.3, 0.08, { surf: 'belt', y0: -0.2, conv: { x: -2.9, z: 0 }, wall: false }), box(9.7, 6.6, 3.2, 1.3, 0.08, { surf: 'belt', y0: -0.2, conv: { x: 2.9, z: 0 }, wall: false }),
        cyl(-3.4, -7.8, 0.9, 5, { surf: 'none', y0: 0, tag: 'pipe', walk: false }), cyl(3.4, -7.8, 0.9, 5, { surf: 'none', y0: 0, tag: 'pipe', walk: false }),
      ];
      for (const [x, z] of [[-7.8, 2.8], [7.8, 2.8], [-3.2, 4.6], [3.2, -4.2]]) L.push(box(x, z, 0.7, 0.7, 1.35, { surf: 'none', y0: 0, hp: 110, tag: 'crate', drop: 0.35 }));
      return L;
    },
    pads: () => [pad(0, 8.2, 0, 0, 2.2, 16.5)],
    bushes: [[-3.0, 1.0, 0], [-11.4, 1.4, 1.5], [11.4, 1.4, 1.5]].filter((b) => b[2]),
    init(w) { w.st.piston = w.ter.solids.find((s) => s.tag === 'piston'); },
    update(w) {
      const p = w.st.piston, T = w.t % 900;
      const k = T < 420 ? 0 : T < 480 ? (T - 420) / 60 : T < 840 ? 1 : 1 - (T - 840) / 60;
      if (T === 380) w.emit('warn', { text: lo('The middle anvil is about to rise', '中央鍛台即將升起'), kind: 'piston' });
      if (T === 420 || T === 840) w.emit('piston', {});
      const y = 0.02 + 2.2 * U.smooth(k);
      p.vy = y - p.y1; p.y1 = y; p.y0 = y - 2.42;
      if (w.t % 420 === 200) {
        const V = [[-9.7, 0.2], [9.7, 0.2], [0, 5.6], [0, -5.6], [-8.4, -2.4], [8.4, 4.4]];
        for (const v of U.shuffle(V, w.rng).slice(0, 2)) w.strike({ x: v[0], z: v[1], r: 1.7, t: 66, kind: 'geyser', dmg: 100, kb: 11, ang: 78, burn: 60 });
      }
    },
  });

  /* ---------- 3 霜晶湖 ---------- */
  S.push({
    id: 'lake', name: lo('Frostglass Lake', '霜晶湖'), sub: lo('Breaking ice', '會碎的冰面'), color: 0x57b9e8,
    desc: lo('Heavy blows crack the ice, with nothing underneath. The shore is steady. Crystals bounce shots back.', '重擊和落地重砸會敲裂冰磚，碎掉就是深淵。冰上滑、岸邊穩。水晶會把飛行道具彈回去。'),
    killY: -8, ext: 15, zone: { x: 0, z: 0, r: 4.3, y: 0 },
    ores: [[-12, 2.6], [12, -2.6], [-9.6, 7.4], [9.6, -7.4], [-10.6, -5.6], [10.6, 5.6], [5.4, 10.6], [-5.4, -10.8], [0, 4.4, 1], [0, -4.4, 1]],
    bases: [[-11.0, 2.0], [11.0, -2.0]], spawns: [[-11.3, 0], [11.3, 0], [-7, 8.6], [7, 8.6], [-7.6, -8.2], [7.6, -8.2]],
    itemSpots: [[0, 0], [-4, 3], [4, -3], [0, 11], [0, -11]],
    solids() {
      const L = [{ kind: 'ring', x: 0, z: 0, r: 13.6, ri: 8.1, y0: -2.4, y1: 0.12, surf: 'snow', ledge: true }];
      const a = 1.5, dz = a * 1.732;
      for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) {
        const x = i * 2 * a + (j & 1 ? a : 0), z = j * dz;
        if (U.hyp(x, z) < 9.2) L.push({ kind: 'hex', x, z, r: a + 0.03, y0: -0.7, y1: 0, surf: 'ice', slip: 1, tag: 'tile', wall: false, crack: 0, back: 0 });
      }
      L.push(cyl(-10.6, -5.6, 2.2, 1.7, { surf: 'snow', y0: -0.4, tag: 'mound' }), cyl(10.6, 5.6, 2.2, 1.7, { surf: 'snow', y0: -0.4, tag: 'mound' }));
      for (const [x, z] of [[-10.2, 4.8], [10.4, -4.6], [2.6, 10.6], [-2.6, -10.8]]) L.push(cyl(x, z, 0.75, 2.2, { surf: 'none', y0: 0, hp: 170, tag: 'crystal', reflect: true }));
      return L;
    },
    pads: () => [pad(-11, 1.6, -10.6, -5.2, 1.7, 14), pad(11, -1.6, 10.6, 5.2, 1.7, 14)],
    bushes: [[-5.8, 9.4, 1.6], [6.0, -9.6, 1.6]],
    crackAt(w, x, z, r, n) {
      for (const s of w.ter.solids) if (s.tag === 'tile' && s.on && U.hyp(s.x - x, s.z - z) < r + 0.6) {
        s.crack += n; w.emit('crack', { x: s.x, z: s.z, s });
        if (s.crack >= 3) { s.on = false; s.back = 560; w.emit('tilebreak', { x: s.x, z: s.z, s }); }
      }
    },
    update(w) {
      for (const s of w.ter.solids) if (s.tag === 'tile') {
        if (!s.on && --s.back <= 0) { s.on = true; s.crack = 0; w.emit('tileback', { x: s.x, z: s.z, s }); }
        else if (s.on && s.crack > 0 && w.t % 420 === 0) s.crack--;
      }
      if (w.t % 520 === 300) for (let i = 0; i < 2; i++) {
        const a = w.rng() * 6.28, d = w.rng() * 7;
        w.strike({ x: SF.M.cos(a) * d, z: SF.M.sin(a) * d, r: 1.6, t: 70, kind: 'icicle', dmg: 90, kb: 9, ang: 60, slow: 80, quake: 2 });
      }
    },
  });

  /* ---------- 4 霓虹夜市 ---------- */
  S.push({
    id: 'market', name: lo('Neon Night Market', '霓虹夜市'), sub: lo('Tram crossing', '電車穿場'), color: 0xc13d8f,
    desc: lo('Roofs, street and riverbank. When the bell rings, leave the tracks or hop on the tram roof.', '屋頂、街道、河堤三層高低差。聽到鈴聲就離開軌道，或跳上車頂搭一段順風車。'),
    killY: -10, ext: 16, zone: { x: 0, z: 1.2, r: 4.3, y: 0 },
    ores: [[-14, -2.6], [14, -2.6], [-13.2, -9.2], [13.2, -9.2], [-6.4, 9.6], [6.4, 9.6], [-6.8, -7.4], [6.8, -9.8], [0, 4.4, 1], [0, -8.0, 1]],
    bases: [[-12.6, 3.0], [12.6, 3.0]], spawns: [[-12.4, 3.3], [12.4, 3.3], [-5, -9], [4, -9], [-5, 8.6], [5, 8.6]],
    itemSpots: [[0, -9], [0, 8.6], [0, 3.9], [-13, -7]],
    solids() {
      const L = [
        box(0, 0, 15, 5.5, 0, { surf: 'asphalt', ledge: true }),
        box(0, -8.6, 9, 3.1, 2.4, { surf: 'roof', y0: -2.4, ledge: true, tag: 'roof' }),
        box(-12, -8, 3.05, 2.6, 0, { surf: 'asphalt', ledge: true }), box(12, -8, 3.05, 2.6, 0, { surf: 'asphalt', ledge: true }),
        ramp(-11.4, -8, 1.5, 2.5, Math.PI / 2, 0, 2.4, { surf: 'wood' }),
        box(0, 8.4, 10, 2.9, -1.4, { surf: 'wood', ledge: true, y0: -3.4 }),
        ramp(-7.2, 6.9, 1.4, 1.7, Math.PI, -1.4, 0, { surf: 'stone', y0: -2.4 }), ramp(7.2, 6.9, 1.4, 1.7, Math.PI, -1.4, 0, { surf: 'stone', y0: -2.4 }),
        box(-4.6, -4.7, 1.5, 0.95, 1.25, { surf: 'awning', y0: 1.1, oneWay: true, bounce: 13.5, tag: 'awning' }), box(4.6, -4.7, 1.5, 0.95, 1.25, { surf: 'awning', y0: 1.1, oneWay: true, bounce: 13.5, tag: 'awning' }),
        box(-60, 0, 2.7, 1.15, 2.1, { surf: 'none', y0: 0.1, tag: 'tram', on: false }),
      ];
      for (const [x, z] of [[-9.2, 3.9], [9.2, 3.9], [-9.4, -3.7], [9.4, -3.7]]) L.push(box(x, z, 1.15, 0.75, 1.5, { surf: 'none', y0: 0, hp: 150, tag: 'stall', drop: 1 }));
      return L;
    },
    pads: () => [pad(12.4, -8, 6, -8.6, 2.4, 15.5)],
    bushes: [[-13.2, -0.2, 0], [-3.4, 9.6, 1.5], [3.4, 9.6, 1.5], [0, -10.6, 1.4]].filter((b) => b[2]),
    init(w) { w.st.tram = w.ter.solids.find((s) => s.tag === 'tram'); w.st.tramDir = 1; },
    update(w) {
      const s = w.st.tram, T = w.t % 1080;
      if (T === 480) { w.st.tramDir = w.rng() < 0.5 ? 1 : -1; w.emit('warn', { text: lo('Tram coming in, leave the tracks', '電車進站，離開軌道'), kind: 'tram', dir: w.st.tramDir }); }
      w.st.tramWarn = T >= 480 && T < 640;
      if (T === 640) { s.on = true; s.x = -30 * w.st.tramDir; w.emit('tram', {}); }
      if (s.on) {
        s.vx = 0.2 * w.st.tramDir; s.x += s.vx;
        if (Math.abs(s.x) > 31) { s.on = false; s.vx = 0; }
        for (const f of w.fighters) {
          if (!f.active() || f.y > 1.6 || f.y < -0.6 || Math.abs(f.z) > 1.15 + f.r || Math.abs(f.x - s.x) > 2.7 + f.r + 0.25 || f.inv > 0) continue;
          w.applyHit(f, { dmg: 150, kb: 15, kbg: 8, ang: 42, lvl: 3, el: 'blunt', haz: true }, { x: s.x - w.st.tramDir * 3, z: f.z * 0.2 }, f.lastHitBy, f.lastHitBy);
          f.inv = Math.max(f.inv, 40);
        }
        for (const q of w.ter.solids) if (q.hp > 0 && q.on && Math.abs(q.z) < 1.9 && Math.abs(q.x - s.x) < 3) w.damageSolid(q, 999);
      }
      if (w.st.tramWarn || s.on) w.dangers.push({ x: U.clamp(s.on ? s.x + w.st.tramDir * 5 : 0, -14, 14), z: 0, r: 1.9, lane: true, t: 20 });
    },
  });

  /* ---------- 5 天秤遺跡 ---------- */
  S.push({
    id: 'scales', name: lo('Ruins of the Scales', '天秤遺跡'), sub: lo('Weight sinks them', '人多就下沉'), color: 0xd9a441,
    desc: lo('Both pans sink under weight. Hold the high side too long and a pillar of light comes down.', '兩側秤盤隨站上去的重量升降。佔到高處的一方，遲早會引來審判光柱。'),
    killY: -10, ext: 16, zone: { x: 0, z: 0, r: 4.3, y: 0 },
    ores: [[-12.4, 2.4], [-7.6, -2.6], [12.4, -2.4], [7.6, 2.6], [-2.8, -8.0], [2.8, -8.0], [-3.2, 9.2], [3.2, 9.2], [0, 2.8, 1], [0, -2.8, 1]],
    bases: [[-11.6, 0], [11.6, 0]], spawns: [[-10, 1.5], [10, -1.5], [0, -8.4], [0, 8], [-10, -2.4], [10, 2.4]],
    itemSpots: [[-10.4, 0], [10.4, 0], [0, -8.6], [0, 8.2], [0, 0]],
    solids() {
      return [
        cyl(0, 0, 4.4, 0, { surf: 'tile', ledge: true, y0: -3 }),
        cyl(-10.4, 0, 4.7, 0, { surf: 'gold', ledge: true, y0: -1, tag: 'panL' }), cyl(10.4, 0, 4.7, 0, { surf: 'gold', ledge: true, y0: -1, tag: 'panR' }),
        ramp(-5.1, 0, 1.7, 1.7, -Math.PI / 2, 0, 0, { surf: 'path', tag: 'brL', y0: -0.5, wall: false }), ramp(5.1, 0, 1.7, 1.7, Math.PI / 2, 0, 0, { surf: 'path', tag: 'brR', y0: -0.5, wall: false }),
        box(0, -8.6, 4.2, 2.3, 1.2, { surf: 'tile', ledge: true, y0: -2 }), ramp(0, -5.2, 1.6, 1.5, Math.PI, 0, 1.2, { surf: 'path' }),
        box(0, 8.2, 4.2, 2.2, -0.8, { surf: 'tile', ledge: true, y0: -3 }), ramp(0, 5.1, 1.6, 1.4, Math.PI, -0.8, 0, { surf: 'path', y0: -2 }),
        box(0, 0, 1.5, 1.5, 0.3, { surf: 'rune', ledge: true, y0: -0.2, tag: 'mv', ph: 0.785 }), box(0, 0, 1.5, 1.5, 0.3, { surf: 'rune', ledge: true, y0: -0.2, tag: 'mv', ph: 3.927 }),
        cyl(-3.2, -9.6, 0.6, 4, { surf: 'none', y0: 1.2, hp: 220, tag: 'pillar' }), cyl(3.2, -9.6, 0.6, 4, { surf: 'none', y0: 1.2, hp: 220, tag: 'pillar' }),
        cyl(-3.0, 1.6, 0.55, 2.3, { surf: 'none', y0: 0, hp: 180, tag: 'pillar' }), cyl(3.0, -1.6, 0.55, 2.3, { surf: 'none', y0: 0, hp: 180, tag: 'pillar' }),
      ];
    },
    pads: () => [pad(-3.4, 8.2, -9.6, 2, 0.4, 15.5), pad(3.4, 8.2, 9.6, 2, 0.4, 15.5)],
    bushes: [[-12.8, -1.6, 1.4], [12.8, 1.6, 1.4]],
    init(w) {
      const g = (t) => w.ter.solids.find((s) => s.tag === t);
      Object.assign(w.st, { L: g('panL'), R: g('panR'), bL: g('brL'), bR: g('brR'), mv: w.ter.solids.filter((s) => s.tag === 'mv'), tilt: 0 });
      this.update(w, true);
    },
    update(w, first) {
      const st = w.st; let d = 0;
      if (!first) for (const f of w.fighters) if (f.active() && f.ground && f.gs) d += f.gs === st.L ? f.weight : f.gs === st.R ? -f.weight : 0;
      st.tilt = first ? 0 : st.tilt + U.clamp(U.clamp(d * 1.05, -1.8, 1.8) - st.tilt, -0.022, 0.022);
      const set = (s, y) => { s.vy = y - s.y1; s.y1 = y; s.y0 = y - 1; };
      set(st.L, -st.tilt); set(st.R, st.tilt);
      st.bL.yb = st.L.y1; st.bL.y1 = Math.max(0, st.L.y1); st.bR.yb = st.R.y1; st.bR.y1 = Math.max(0, st.R.y1);
      for (const m of st.mv) {
        const a = m.ph + SF.M.sin(w.t * 0.006) * 0.62, x = SF.M.cos(a) * 8.1, z = SF.M.sin(a) * 7.0;
        m.vx = first ? 0 : x - m.x; m.vz = first ? 0 : z - m.z; m.x = x; m.z = z;
      }
      if (!first && w.t % 840 === 500 && Math.abs(st.tilt) > 0.5) {
        const p = st.tilt > 0 ? st.R : st.L;
        w.emit('warn', { text: lo('The light is aiming at the higher pan', '審判之光鎖定高處秤盤'), kind: 'beam' });
        w.strike({ x: p.x, z: p.z, r: 3.1, t: 110, kind: 'beam', dmg: 150, kb: 12, ang: 70, follow: p });
      }
    },
  });
  SF.stage = (id) => S.find((s) => s.id === id) || S[0];
})();
