// 三個大場景：搶旗用的雙堡峽谷、大逃殺用的沉星礦坑、兩種都能玩的鯨背港（純邏輯，畫面在 13x-bigview.js）
// big 列出這個場景最適合的模式；ring 是大逃殺毒圈的起始半徑；nav 是電腦尋路的範圍
(function () {
  const { U } = SF, lo = SF.L, S = SF.STAGES, { cyl, box, ramp, pad } = SF.shape, PI = Math.PI;

  /* ---------- 6 雙堡峽谷（搶旗）：左右點對稱，三條路線 ---------- */
  S.push({
    id: 'keeps', name: lo('Twin Keeps', '雙堡峽谷'), sub: lo('Drawbridges drop', '吊橋會收起'), color: 0x5f8f4e, big: ['flag'], ring: 23, nav: [24, 14],
    desc: lo('Two forts, three ways across. The middle bridges drop on a timer, so watch the side ropeways.', '兩座堡壘、三條過河的路。中央吊橋會定時收起，記得留意兩側的繩橋。'),
    killY: -9, ext: 22, zone: { x: 0, z: 0, r: 4.3, y: 0 },
    bases: [[-19.2, 0], [19.2, 0]],
    spawns: [[-18.6, 4.6], [18.6, -4.6], [-18.6, -4.6], [18.6, 4.6], [-15.6, 5.8], [15.6, -5.8], [-11.2, 0.4], [11.2, -0.4], [0, 3.2]],
    itemSpots: [[0, 0], [-10, 8.6], [10, -8.6], [-10, -8.6], [10, 8.6], [0, 8.2], [0, -8.2]],
    ores: [[-17.4, 6.6], [17.4, -6.6], [-17.4, -6.6], [17.4, 6.6], [-8.4, 6.2], [8.4, -6.2], [-10.4, -9.4], [10.4, 9.4], [-2.6, -2.8], [2.6, 2.8], [-11.8, 9.2], [11.8, -9.2], [-13.0, 0], [13.0, 0]],
    solids() {
      const L = [cyl(0, 0, 4.7, 0, { surf: 'stone', ledge: true, y0: -3 })];
      for (const k of [-1, 1]) {
        L.push(box(k * 10.4, 0, 4.0, 10.4, 0, { surf: 'grass', ledge: true }));
        L.push(box(k * 17.8, 0, 4.1, 8.4, 1.7, { surf: 'stone', ledge: true, y0: -2.4, tag: 'keep' }));
        for (const z of [-4.4, 4.4]) L.push(ramp(k * 12.3, z, 1.5, 1.6, (k * PI) / 2, 0, 1.7, { surf: 'path' }));
        // 城牆：正中間擋住旗子，兩端留缺口
        L.push(box(k * 14.1, 0, 0.4, 2.3, 3.0, { surf: 'none', y0: 1.6, tag: 'rampart' }));
        for (const z of [-7.6, 7.6]) L.push(box(k * 14.1, z, 0.4, 0.8, 3.0, { surf: 'none', y0: 1.6, tag: 'rampart' }));
        // 吊橋與繩橋
        L.push(box(k * 5.5, 0, 1.15, 1.7, 0.03, { surf: 'wood', y0: -0.4, tag: 'draw', ledge: true }));
        L.push(box(0, k * 8.4, 6.7, 1.25, 0.03, { surf: 'wood', y0: -0.35, tag: 'rope', ledge: true }));
        // 掩體
        L.push(cyl(k * 9.0, k * 3.4, 1.25, 1.35, { surf: 'rock', y0: -0.4, tag: 'boulder' }));
        L.push(box(k * 8.6, k * -2.8, 0.7, 0.7, 1.35, { surf: 'none', y0: 0, hp: 120, tag: 'crate', drop: 0.35 }), box(k * 7.9, k * 9.0, 0.7, 0.7, 1.35, { surf: 'none', y0: 0, hp: 120, tag: 'crate', drop: 0.35 }));
        L.push(box(k * 16.6, k * 1.4, 0.7, 0.7, 3.05, { surf: 'none', y0: 1.7, hp: 120, tag: 'crate', drop: 0.35 }));
        L.push(cyl(k * 2.9, k * -2.6, 0.55, 2.3, { surf: 'none', y0: 0, hp: 180, tag: 'pillar' }));
      }
      return L;
    },
    pads: () => [pad(-12.6, -8.6, -17.6, -5.6, 1.7, 14.5), pad(12.6, 8.6, 17.6, 5.6, 1.7, 14.5), pad(-19.6, 7.0, -9.4, 8.0, -1.7, 14.5), pad(19.6, -7.0, 9.4, -8.0, -1.7, 14.5)],
    bushes: [[-11.6, 7.2, 1.5], [11.6, -7.2, 1.5], [-8.2, -6.4, 1.5], [8.2, 6.4, 1.5], [-20.2, -6.6, 1.3], [20.2, 6.6, 1.3]],
    init(w) { w.st.draw = w.ter.solids.filter((s) => s.tag === 'draw'); },
    update(w) {
      const T = w.t % 1620; if (T === 900) w.emit('warn', { text: lo('The drawbridges are about to drop', '中央吊橋即將收起'), kind: 'draw' });
      w.st.drawT = T >= 900 && T < 1050 ? (T - 900) / 150 : 0;
      if (T === 1050) { for (const s of w.st.draw) s.on = false; w.emit('piston', {}); }
      if (T === 1410) { for (const s of w.st.draw) s.on = true; w.emit('piston', {}); }
      if (T >= 960 && T < 1050) for (const s of w.st.draw) w.dangers.push({ x: s.x, z: s.z, r: 1.6, t: 30 });
    },
  });

  /* ---------- 7 沉星礦坑（大逃殺）：中央坑底，外圍六座礦台圍成一圈 ---------- */
  const ISL = [0, 1, 2, 3, 4, 5].map((i) => { const a = (i * PI) / 3, D = i % 2 ? 13.2 : 14.4, q = (n) => Math.round(n * 1000) / 1000; return { x: q(SF.M.sin(a) * D), z: q(SF.M.cos(a) * D), y: i % 2 ? 0 : 1.5, a }; });
  S.push({
    id: 'quarry', name: lo('Starfall Quarry', '沉星礦坑'), sub: lo('Star shards fall', '星屑墜落'), color: 0x6a5acd, big: ['royale'], ring: 22, nav: [21, 20],
    desc: lo('A crater ringed by six mining isles. The richest rocks sit in the open middle, where star shards fall.', '隕石坑外圍繞著六座礦台。最肥的礦在毫無遮蔽的中央，而那裡會落下星屑。'),
    killY: -9, ext: 20, zone: { x: 0, z: 0, r: 4.3, y: 0 },
    bases: [[-13.6, -8.6], [13.6, 8.6]],
    spawns: ISL.map((i) => [+(i.x * 1.12).toFixed(2), +(i.z * 1.12).toFixed(2)]).concat([[0, -3]]),
    itemSpots: ISL.map((i) => [+(i.x * 0.94).toFixed(2), +(i.z * 0.94).toFixed(2)]).concat([[0, 0]]),
    ores: ISL.reduce((L, i) => { const c = SF.M.cos(i.a), s = SF.M.sin(i.a), q = (n) => Math.round(n * 100) / 100; for (const k of [-1, 1]) L.push([q(i.x + s * 2.2 + c * 2.9 * k), q(i.z + c * 2.2 - s * 2.9 * k)]); return L; }, []).concat([[0, 3.2, 1], [2.8, -1.6, 1], [-2.8, -1.6, 1]]),
    solids() {
      const L = [cyl(0, 0, 8.4, 0, { surf: 'rock', ledge: true, y0: -3 })];
      ISL.forEach((p, i) => {
        L.push(cyl(p.x, p.z, 5.2, p.y, { surf: p.y ? 'stone' : 'path', ledge: true, y0: p.y - 2.8, tag: 'isle' }));
        if (p.y) L.push(ramp(SF.M.sin(p.a) * 8.0, SF.M.cos(p.a) * 8.0, 1.6, 1.8, p.a, 0, 1.5, { surf: 'plate', y0: -1.4 }));
        const n = ISL[(i + 1) % 6], up = p.y > n.y ? p : n, dn = p.y > n.y ? n : p, dx = up.x - dn.x, dz = up.z - dn.z, d = U.hyp(dx, dz), t = 0.5;
        L.push(ramp(dn.x + dx * t, dn.z + dz * t, 1.15, 2.5, SF.M.atan2(dx / d, dz / d), 0, 1.5, { surf: 'wood', tag: 'plank', y0: -0.5 }));
        // 每座礦台一組掩體
        const q = (r, s) => [p.x + SF.M.sin(p.a) * r + SF.M.cos(p.a) * s, p.z + SF.M.cos(p.a) * r - SF.M.sin(p.a) * s];
        const [bx, bz] = q(-0.6, i % 2 ? 1.7 : -1.7); L.push(i % 3 === 0 ? cyl(bx, bz, 1.2, p.y + 1.5, { surf: 'rock', y0: p.y - 0.4, tag: 'boulder' }) : box(bx, bz, 0.7, 0.7, p.y + 1.35, { surf: 'none', y0: p.y, hp: 110, tag: 'crate', drop: 0.35 }));
      });
      for (let i = 0; i < 3; i++) { const a = (i * 2 * PI) / 3 + 0.52; L.push(cyl(SF.M.sin(a) * 5.7, SF.M.cos(a) * 5.7, 0.75, 2.2, { surf: 'none', y0: 0, hp: 170, tag: 'crystal', reflect: true })); }
      return L;
    },
    pads: () => [1, 3, 5].map((i) => { const p = ISL[i], n = ISL[(i + 3) % 6]; return pad(p.x * 1.24, p.z * 1.24, p.x * 0.3, p.z * 0.3, 0, 17); }),
    bushes: ISL.map((p, i) => [p.x * (i % 2 ? 0.86 : 1.2), p.z * (i % 2 ? 0.86 : 1.2), 1.3]).filter((b, i) => i % 2 === 0),
    update(w) {
      const T = w.t % 900; if (T === 560) w.emit('warn', { text: lo('Star shards are falling', '星屑要掉下來了'), kind: 'icicle' });
      if (T >= 620 && T < 800 && T % 30 === 0) { const a = w.rng() * 6.283, d = Math.sqrt(w.rng()) * 9, x = SF.M.cos(a) * d, z = SF.M.sin(a) * d; w.strike({ x, z, r: 1.7, t: 62, kind: 'star', dmg: 95, kb: 10, ang: 62 }); }
    },
  });

  /* ---------- 8 鯨背港（搶旗、大逃殺）：港口建在一頭睡著的飛天鯨魚身上 ---------- */
  S.push({
    id: 'harbor', name: lo('Whaleback Harbor', '鯨背港'), sub: lo('The whale blows', '鯨魚噴水'), color: 0x3c86a8, big: ['flag', 'royale'], ring: 22, nav: [23, 15],
    desc: lo('A port on a sleeping sky whale. Ride the rafts, or let the blowhole throw you over the fight.', '蓋在飛天鯨魚背上的港口。可以搭木筏繞路，或讓噴水孔把你送上半空。'),
    killY: -9, ext: 21, zone: { x: 0, z: 0, r: 4.3, y: 1 },
    bases: [[-18.4, 0], [18.4, 0]],
    spawns: [[-17.6, 5.2], [17.6, 5.2], [-17.6, -5.2], [17.6, -5.2], [-14.6, 0], [14.6, 0], [-2.2, -10.4], [2.2, -10.4]],
    itemSpots: [[0, -11.6], [-18.6, 4.2], [18.6, 4.2], [-16, -6.6], [16, -6.6], [-6.4, 0], [6.4, 0]],
    ores: [[-18.8, 6.8], [18.8, 6.8], [-18.8, -6.8], [18.8, -6.8], [-13.8, 3.6], [13.8, 3.6], [-6.8, 3.0], [8.9, 2.4], [-8.9, -2.4], [6.8, -3.0], [-7.2, -11.4], [7.2, -11.4], [0, -9.6, 1], [0, 4.0, 1]],
    solids() {
      const L = [cyl(0, 0, 6.3, 1.0, { surf: 'whale', ledge: true, y0: -4, tag: 'whale' })];
      L.push(box(0, -10.6, 9.0, 2.5, 0, { surf: 'wood', ledge: true, y0: -0.8, tag: 'pier' }));
      for (const k of [-1, 1]) {
        L.push(cyl(k * 6.6, 0, 5.0, 0.8, { surf: 'whale', ledge: true, y0: -3.4, tag: 'whale' }));
        L.push(box(k * 17.0, 0, 4.2, 8.6, 0, { surf: 'wood', ledge: true, y0: -0.8, tag: 'pier' }));
        L.push(ramp(k * 11.9, 0, 1.9, 1.5, (-k * PI) / 2, 0, 0.8, { surf: 'path', y0: -0.8 }));
        L.push(box(k * 11.0, -7.4, 2.2, 1.2, 0.02, { surf: 'wood', ledge: true, y0: -0.5, tag: 'pier' }));
        L.push(ramp(k * 3.2, -6.9, 1.4, 1.7, 0, 0, 1.0, { surf: 'path', y0: -0.8 }));
        L.push(box(k * 6, 9.0, 1.9, 1.5, 0.3, { surf: 'wood', ledge: true, y0: -0.3, tag: 'raft', k }));
        // 掩體：貨櫃、貨箱、纜樁
        L.push(box(k * 15.2, -3.4, 1.7, 0.8, 1.6, { surf: 'plate', y0: 0, tag: 'cargo' }), box(k * 15.2, 3.4 + 2.6, 0.7, 0.7, 1.35, { surf: 'none', y0: 0, hp: 110, tag: 'crate', drop: 0.35 }));
        L.push(box(k * 4.6, -11.4, 0.7, 0.7, 1.35, { surf: 'none', y0: 0, hp: 110, tag: 'crate', drop: 0.35 }));
        L.push(box(k * 16.4, 0, 0.4, 1.4, 1.35, { surf: 'none', y0: 0, hp: 160, tag: 'crate', drop: 0.35 }));
        L.push(cyl(k * 6.6, k * 2.6, 0.9, 1.9, { surf: 'rock', y0: 0.4, tag: 'barnacle' }));
      }
      return L;
    },
    pads: () => [pad(-17.2, 7.6, -7.6, 1.6, 0.8, 15.5), pad(17.2, 7.6, 7.6, 1.6, 0.8, 15.5)],
    bushes: [[-19.6, -4.2, 1.3], [19.6, -4.2, 1.3], [-9.2, -1.8, 1.3], [9.2, -1.8, 1.3]],
    init(w) { w.st.rafts = w.ter.solids.filter((s) => s.tag === 'raft'); this.update(w, true); },
    update(w, first) {
      // 兩艘木筏在南側來回，靠岸時停一下
      for (const m of w.st.rafts) { const T = (w.t + (m.k > 0 ? 0 : 600)) % 1200, h = T < 600 ? T : 1200 - T, u = U.smooth(U.sat((h - 90) / 420)), x = m.k * 0 + (-10.6 + 21.2 * u), z = m.k > 0 ? 6.9 : 10.2; m.vx = first ? 0 : x - m.x; m.vz = first ? 0 : z - m.z; m.x = x; m.z = z; }
      if (first) return; const T = w.t % 840;
      if (T === 560) w.emit('warn', { text: lo('The blowhole is rumbling', '噴水孔開始震動了'), kind: 'spout' });
      w.st.spout = T >= 560 && T < 660 ? (T - 560) / 100 : 0;
      if (T === 660) { w.emit('spout', { x: 0, y: 1, z: 0, r: 2.3 }); for (const f of w.fighters) if (f.active() && f.ground && U.hyp(f.x, f.z) < 2.3 + f.r * 0.5 && (f.state === 'free' || f.state === 'dash' || f.state === 'move' || f.state === 'hurt')) { if (f.state !== 'free') f.set('free'); f.move = null; f.vy = 20 / 60; f.ground = false; f.gs = null; f.padT = 40; f.jumps = 1 + f.mods.jumps; f.airAtk = f.airSk = 0; } }
    },
  });

  // 每個模式適合的場景：大場景只推薦給它標明的模式，小場景給其他模式
  SF.fits = (mode) => { const big = S.filter((s) => s.big && s.big.includes(mode)); return big.length ? big : S.filter((s) => !s.big); };
  SF.fit = (mode, id) => SF.fits(mode).some((s) => s.id === id);
})();
