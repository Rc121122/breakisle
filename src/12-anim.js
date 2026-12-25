// 動作：關鍵姿勢 + 彈簧。招式片段會自動對齊該招的命中幀，所以改平衡不必重做動畫
(function () {
  const { V, U } = SF, R = Math.PI / 180, S = Math.sin, C = Math.cos;
  const MAP = { HI: 'hips', T: 'torso', H: 'head', AL: 'armL', FL: 'foreL', WL: 'handL', AR: 'armR', FR: 'foreR', WR: 'handR', LL: 'legL', SL: 'shinL', KL: 'footL', LR: 'legR', SR: 'shinR', KR: 'footR', A: 'xA', B: 'xB', C: 'xC', D: 'xD' };
  const KEYS = Object.keys(MAP), Z = [0, 0, 0];
  const mix = (...a) => Object.assign({}, ...a);
  const ST = {
    cobble: { T: [2, 0, 0], AL: [-10, 0, 22], FL: [-34, 0, 0], AR: [-46, 0, -14], FR: [-44, 0, 0], WR: [90, 0, 0], LL: [-8, 0, 8], SL: [12, 0, 0], LR: [6, 0, -8], SR: [8, 0, 0], y: 0 },
    flurry: { T: [8, -14, 0], H: [-6, 12, 0], AL: [-30, 0, 40], FL: [-60, 0, 0], AR: [-40, 0, -24], FR: [-50, 0, 0], WR: [40, 0, 0], LL: [-16, 0, 6], SL: [20, 0, 0], LR: [12, 0, -6], SR: [14, 0, 0], y: -0.02 },
    dewcap: { T: [6, 0, 0], H: [-2, 0, 0], AR: [-40, 0, -14], FR: [-40, 0, 0], WR: [30, 0, 0], AL: [-30, 0, 22], FL: [-50, 0, 0], y: 0 },
    flick: { T: [16, -10, 0], H: [-12, 10, 0], AR: [-36, 0, -10], FR: [-46, 0, 0], WR: [56, 0, 0], AL: [-54, 0, -16], FL: [-50, 0, 0], LL: [-14, 0, 5], SL: [18, 0, 0], LR: [12, 0, -5], SR: [12, 0, 0], y: -0.02 },
    inkwell: { T: [20, 18, 0], H: [-16, -16, 0], AL: [-40, 0, 46], FL: [-50, 0, 0], AR: [-40, 0, -46], FR: [-50, 0, 0], LL: [-36, 0, 12], SL: [48, 0, 0], LR: [14, 0, -12], SR: [30, 0, 0], y: -0.09, A: [0, 0, 14], B: [0, 0, -14] },
    timber: { T: [4, -10, 0], H: [0, 8, 0], AR: [-24, 0, -20], FR: [-40, 0, 0], WR: [-20, 0, 0], AL: [-30, 0, 20], FL: [-60, 0, 0], y: 0 },
    skid: { T: [2, 10, 0], H: [0, -8, 0], AL: [8, 0, 34], FL: [-10, 0, 0], AR: [-40, 0, -16], FR: [-30, 0, 0], y: 0 },
    moonpip: { T: [4, 0, 0], H: [-4, 0, 0], AL: [-26, 0, 30], FL: [-44, 0, 0], AR: [-26, 0, -30], FR: [-44, 0, 0], LL: [-8, 0, 4], SL: [12, 0, 0], LR: [-2, 0, -4], SR: [12, 0, 0], y: 0 },
    hemly: { T: [8, -20, 0], H: [-6, 18, 0], AL: [-56, 0, 6], FL: [-50, 0, 0], AR: [-14, 0, -24], FR: [-70, 0, 0], WR: [30, 0, 0], y: 0 },
    rumble: { T: [14, 0, 0], H: [-10, 0, 0], AL: [-40, 0, 46], FL: [-66, 0, 0], AR: [-40, 0, -46], FR: [-66, 0, 0], LL: [-22, 0, 14], SL: [30, 0, 0], LR: [-22, 0, -14], SR: [30, 0, 0], y: -0.05 },
  };
  const flip = (p) => { const o = {}; for (const k in p) { const v = p[k]; if (k.length === 2 && (k[1] === 'L' || k[1] === 'R') && k !== 'HI') o[k[0] + (k[1] === 'L' ? 'R' : 'L')] = [v[0], -v[1], -v[2]]; else if (Array.isArray(v)) o[k] = [v[0], -v[1], -v[2]]; else o[k] = k === 'x' ? -v : v; } return o; };
  const lunge = { LL: [-58, 0, 4], SL: [48, 0, 0], LR: [46, 0, -4], SR: [12, 0, 0], y: -0.12 };
  const back = { LL: [-10, 0, 4], SL: [24, 0, 0], LR: [-6, 0, -4], SR: [30, 0, 0], y: -0.07 };
  /* ---- 片段產生器：h 命中起、e 命中迄、d 全長 ---- */
  // 蹲在邊緣、雙手撐地：爬上來的最後一格，也是反擊的第一格
  const PERCH = { T: [52, 0, 0], H: [-34, 0, 0], AL: [-62, 0, 14], FL: [-6, 0, 0], AR: [-62, 0, -14], FR: [-6, 0, 0], LL: [-104, 0, 16], SL: [118, 0, 0], LR: [-84, 0, -16], SR: [112, 0, 0], y: -0.3 };
  const G = {
    jab(h, e, d, o) { const w = mix(back, { T: [2, -34, 0], H: [0, 24, 0], AR: [46, 0, -22], FR: [-112, 0, 0], AL: [-62, 0, 10], FL: [-70, 0, 0], z: -0.05 }), s = mix(lunge, { T: [14, 52, 0], H: [-6, -38, 0], AR: [-88, 0, 8], FR: [-2, 0, 0], AL: [34, 0, 24], FL: [-84, 0, 0], z: 0.14 }); const k = [[0, w, 1], [Math.max(1, h - 2), w], [h, s, 2], [e + 3, s], [d, null]]; return o === 'L' ? k.map((q) => [q[0], q[1] && flip(q[1]), q[2]]) : k; },
    big(h, e, d, o) { const w = mix(back, { T: [-6, -68, -6], H: [4, 52, 0], AR: [62, 0, -36], FR: [-120, 0, 0], AL: [-80, 0, 0], FL: [-30, 0, 0], z: -0.14, y: -0.14 }), s = mix(lunge, { T: [26, 66, 6], H: [-16, -50, 0], AR: [-92, 0, 14], FR: [0, 0, 0], AL: [52, 0, 34], FL: [-60, 0, 0], z: 0.24, y: -0.17 }); const k = [[0, null], [h * 0.55, w, 2], [h - 2, mix(w, { z: -0.18 })], [h, s, 2], [e + 7, s], [d, null]]; return o === 'L' ? k.map((q) => [q[0], q[1] && flip(q[1]), q[2]]) : k; },
    swing(h, e, d, o) { const w = mix(back, { T: [4, -56, 0], H: [0, 38, 0], AR: [-84, 0, -82], FR: [-28, 0, 0], AL: [-30, 0, 34], FL: [-60, 0, 0] }), s = mix(lunge, { T: [14, 50, 0], H: [-6, -34, 0], AR: [-86, 0, 44], FR: [-8, 0, 0], AL: [40, 0, 40], FL: [-40, 0, 0], z: 0.1 }), m = mix(lunge, { T: [12, 0, 0], AR: [-88, 0, -20], FR: [0, 0, 0], AL: [0, 0, 40] }); const k = [[0, w, 1], [Math.max(1, h - 2), w], [h, m, 0], [h + 2, s, 2], [e + 4, s], [d, null]]; if (o === 'B') return [[0, s, 1], [Math.max(1, h - 2), s], [h, m, 0], [h + 2, w, 2], [e + 4, w], [d, null]]; return o === 'L' ? k.map((q) => [q[0], q[1] && flip(q[1]), q[2]]) : k; },
    over(h, e, d, o) { const w = mix(back, { T: [-26, 0, 0], H: [10, 0, 0], AR: [-188, 0, -10], FR: [-40, 0, 0], AL: [-188, 0, 10], FL: [-40, 0, 0], y: 0.02, z: -0.08 }), s = mix(lunge, { T: [52, 0, 0], H: [-28, 0, 0], AR: [-62, 0, 10], FR: [-6, 0, 0], AL: [-62, 0, -10], FL: [-6, 0, 0], y: -0.2, z: 0.16 }); return [[0, null], [h * 0.6, w, 2], [h - 3, w], [h, s, 2], [e + 8, s], [d, null]]; },
    thrust(h, e, d) { const w = mix(back, { T: [20, -40, 0], H: [-10, 34, 0], AR: [30, 0, -14], FR: [-90, 0, 0], WR: [60, 0, 0], AL: [-60, 0, -30], FL: [-40, 0, 0] }), s = mix(lunge, { T: [32, 40, 0], H: [-22, -34, 0], AR: [-84, 0, 6], FR: [-6, 0, 0], WR: [60, 0, 0], AL: [-40, 0, 20], FL: [-70, 0, 0], z: 0.14 }); return [[0, w, 1], [h - 2, w], [h, s, 2], [e + 3, s], [d, null]]; },
    sweep(h, e, d, o) { const w = mix(back, { T: [18, -80, 0], H: [-8, 60, 0], AR: [-70, 0, -50], FR: [-20, 0, 0], WR: [88, 0, 0], AL: [-60, 0, -40] }), s = mix(lunge, { T: [24, 74, 0], H: [-14, -50, 0], AR: [-74, 0, 36], FR: [-6, 0, 0], WR: [82, 0, 0], AL: [-10, 0, 40], z: 0.08 }); return o === 'B' ? [[0, s, 1], [h - 2, s], [e, w, 1], [e + 5, w], [d, null]] : [[0, w, 1], [h - 2, w], [e, s, 1], [e + 5, s], [d, null]]; },
    pole(h, e, d) { const w = mix(back, { T: [-14, -20, 0], H: [6, 10, 0], AR: [-170, 0, -10], FR: [-30, 0, 0], WR: [30, 0, 0], AL: [-150, 0, -10], FL: [-60, 0, 0], y: 0.02 }), s = mix(lunge, { T: [46, 16, 0], H: [-30, 0, 0], AR: [-66, 0, 8], FR: [-4, 0, 0], WR: [92, 0, 0], AL: [-60, 0, -20], FL: [-30, 0, 0], y: -0.14, z: 0.1 }); return [[0, null], [h * 0.6, w, 2], [h - 3, w], [h, s, 2], [e + 8, s], [d, null]]; },
    spin(h, e, d, o) { const n = (o && o.n) || 1, p = mix((o && o.p) || { T: [14, 0, 0], AR: [-80, 0, -78], FR: [-4, 0, 0], AL: [-80, 0, 78], FL: [-4, 0, 0], LL: [-30, 0, 10], SL: [50, 0, 0], LR: [20, 0, -10], SR: [30, 0, 0], y: -0.08 }); return [[0, mix(p, { HI: [0, -50, 0] }), 1], [Math.max(1, h - 2), mix(p, { HI: [0, -60, 0] })], [e, mix(p, { HI: [0, 360 * n - 30, 0] }), 1], [e + 5, mix(p, { HI: [0, 360 * n, 0] })], [d, { HI: [0, 360 * n, 0] }]]; },
    ram(h, e, d, o) { const s = mix(lunge, { T: [40, 40, 0], H: [-24, -30, 0], AR: [-60, 0, 30], FR: [-100, 0, 0], AL: [50, 0, 30], FL: [-40, 0, 0], z: 0.1 }, o); return [[0, mix(back, { T: [10, -30, 0] }), 1], [h, s, 2], [e + 2, s], [d, null]]; },
    dive(h, e, d, o) { const w = mix({ T: [-20, -30, 0], AR: [-190, 0, -20], FR: [-60, 0, 0], AL: [-60, 0, 40], LL: [-70, 0, 0], SL: [90, 0, 0], LR: [-30, 0, 0], SR: [80, 0, 0], y: 0.05 }, o && o.w), s = mix({ T: [44, 20, 0], H: [-20, 0, 0], AR: [-40, 0, 0], FR: [0, 0, 0], AL: [60, 0, 40], LL: [10, 0, 0], SL: [70, 0, 0], LR: [40, 0, 0], SR: [60, 0, 0] }, o && o.s); return [[0, w, 1], [h - 2, w], [h + 1, s, 2], [200, s]]; },
    cast(h, e, d, o) { const w = mix(back, { T: [0, -40, 0], H: [0, 30, 0], AR: [20, 0, -40], FR: [-100, 0, 0], AL: [-60, 0, 10] }), s = mix(lunge, { T: [14, 40, 0], H: [-6, -30, 0], AR: [-92, 0, 6], FR: [0, 0, 0], AL: [20, 0, 40], z: 0.08 }); const k = [[0, w, 1], [h - 2, w], [h, s, 2], [h + 7, s], [d, null]]; return o === 'L' ? k.map((q) => [q[0], q[1] && flip(q[1]), q[2]]) : k; },
    two(h, e, d) { const w = mix(back, { T: [-10, 0, 0], AR: [30, 0, -30], FR: [-120, 0, 0], AL: [30, 0, 30], FL: [-120, 0, 0], z: -0.1 }), s = mix(lunge, { T: [20, 0, 0], H: [-10, 0, 0], AR: [-90, 0, 12], FR: [0, 0, 0], AL: [-90, 0, -12], FL: [0, 0, 0], z: 0.12 }); return [[0, null], [h * 0.6, w, 2], [h - 2, w], [h, s, 2], [e + 6, s], [d, null]]; },
    up(h, e, d) { const w = { T: [30, 0, 0], H: [-10, 0, 0], AR: [20, 0, -20], FR: [-40, 0, 0], AL: [20, 0, 20], FL: [-40, 0, 0], LL: [-50, 0, 8], SL: [80, 0, 0], LR: [-50, 0, -8], SR: [80, 0, 0], y: -0.2 }, s = { T: [-18, 0, 0], H: [-16, 0, 0], AR: [-176, 0, -18], FR: [0, 0, 0], AL: [-176, 0, 18], FL: [0, 0, 0], LL: [0, 0, 10], LR: [0, 0, -10], y: 0.05 }; return [[0, null], [h * 0.5, w, 2], [h - 3, w], [h + 1, s, 2], [d - 10, s], [d, null]]; },
    rise(h, e, d, o) { const s = mix({ T: [-6, 0, 0], H: [-14, 0, 0], AR: [24, 0, -28], FR: [0, 0, 0], AL: [24, 0, 28], FL: [0, 0, 0], LL: [6, 0, 4], SL: [30, 0, 0], LR: [-30, 0, -4], SR: [70, 0, 0] }, o); return [[0, { y: -0.2, T: [30, 0, 0], LL: [-50, 0, 0], SL: [90, 0, 0], LR: [-50, 0, 0], SR: [90, 0, 0] }, 1], [4, s, 2], [d - 6, s], [d, null]]; },
    head(h, e, d) { const w = mix(back, { T: [-24, 0, 0], H: [-26, 0, 0], AR: [-20, 0, -50], AL: [-20, 0, 50], A: [26, 0, 0], z: -0.1 }), s = mix(lunge, { T: [46, 0, 0], H: [18, 0, 0], AR: [50, 0, -40], AL: [50, 0, 40], z: 0.18 }); return [[0, w, 1], [h - 2, w], [h, s, 2], [e + 3, s], [d, null]]; },
    kick(h, e, d) { const s = { HI: [-72, 0, 0], T: [-10, 0, 0], H: [40, 0, 0], AR: [40, 0, -60], AL: [40, 0, 60], LL: [-16, 0, 4], SL: [0, 0, 0], LR: [-16, 0, -4], SR: [0, 0, 0], y: 0.35, z: 0.1 }; return [[0, null], [h - 5, { T: [20, 0, 0], LL: [-90, 0, 0], SL: [110, 0, 0], LR: [-90, 0, 0], SR: [110, 0, 0], y: 0.1 }, 2], [h, s, 2], [e + 6, s], [d - 6, { HI: [-60, 0, 0], y: 0.02 }], [d, null]]; },
    pounce(h, e, d) { const s = { HI: [30, 0, 0], T: [20, 0, 0], H: [-46, 0, 0], AR: [-130, 0, -14], FR: [0, 0, 0], AL: [-130, 0, 14], FL: [0, 0, 0], LL: [44, 0, 6], SL: [20, 0, 0], LR: [30, 0, -6], SR: [40, 0, 0], A: [38, 0, 0], y: 0.05 }; return [[0, { y: -0.18, T: [34, 0, 0], LL: [-60, 0, 0], SL: [100, 0, 0], LR: [-60, 0, 0], SR: [100, 0, 0], AR: [40, 0, -20], AL: [40, 0, 20] }, 1], [h - 2, { y: -0.2, T: [36, 0, 0], LL: [-60, 0, 0], SL: [100, 0, 0], LR: [-60, 0, 0], SR: [100, 0, 0], AR: [50, 0, -20], AL: [50, 0, 20] }], [h + 1, s, 2], [d - 8, s], [d, null]]; },
    upper(h, e, d) { const w = mix(back, { T: [34, -46, 0], H: [-16, 34, 0], AR: [50, 0, -24], FR: [-60, 0, 0], AL: [-70, 0, 10], FL: [-70, 0, 0], LL: [-60, 0, 6], SL: [90, 0, 0], LR: [-40, 0, -6], SR: [86, 0, 0], y: -0.24 }), s = { T: [-18, 44, 0], H: [-14, -30, 0], AR: [-172, 0, 4], FR: [-14, 0, 0], AL: [36, 0, 34], FL: [-50, 0, 0], LL: [-6, 0, 6], SL: [6, 0, 0], LR: [24, 0, -6], SR: [20, 0, 0], y: 0.1 }; return [[0, null], [h * 0.55, w, 2], [h - 2, w], [h + 1, s, 2], [e + 14, mix(s, { y: 0.02 })], [d, null]]; },
    // 起身反擊：從躺姿彈起來轉一整圈
    gup(h, e, d, o) { const p = mix({ T: [16, 0, 0], AR: [-84, 0, -74], FR: [-4, 0, 0], AL: [-84, 0, 74], FL: [-4, 0, 0], LL: [-60, 0, 26], SL: [60, 0, 0], LR: [-20, 0, -26], SR: [70, 0, 0], y: -0.16 }, o); return [[0, { HI: [-70, -80, 0], T: [30, 0, 0], H: [20, 0, 0], AL: [-40, 0, 60], AR: [-40, 0, -60], LL: [-90, 0, 10], SL: [100, 0, 0], LR: [-90, 0, -10], SR: [100, 0, 0], y: -0.28 }, 1], [h - 3, mix(p, { HI: [-10, -60, 0], y: -0.24 }), 2], [e + 1, mix(p, { HI: [0, 330, 0] }), 1], [e + 10, mix(p, { HI: [0, 360, 0] })], [d, { HI: [0, 360, 0] }]]; },
    // 翻上邊緣接反擊：從撐著邊緣的蹲姿，扭腰、掃一整圈
    vault(h, e, d, o) { const p = mix({ T: [16, 0, 0], AR: [-84, 0, -74], FR: [-4, 0, 0], AL: [-84, 0, 74], FL: [-4, 0, 0], LL: [-50, 0, 22], SL: [60, 0, 0], LR: [-16, 0, -22], SR: [50, 0, 0], y: -0.14 }, o); return [[0, PERCH, 1], [h - 4, mix(p, { HI: [0, -64, 0], T: [34, 0, 0], y: -0.24 }), 2], [e + 1, mix(p, { HI: [0, 330, 0] }), 1], [e + 10, mix(p, { HI: [0, 360, 0] })], [d, { HI: [0, 360, 0] }]]; },
    // 持槍射擊：舉槍、後座、放下
    gun(h, e, d, o) { const n = (o && o.k) || 1, a = mix({ T: [6, 34, 0], H: [-2, -30, 0], AR: [-92, 0, 14], FR: [0, 0, 0], AL: [-74, 0, -34], FL: [-36, 0, 0], LL: [-34, 0, 6], SL: [34, 0, 0], LR: [26, 0, -6], SR: [14, 0, 0], y: -0.08 }, o && o.p); return [[0, null], [Math.max(2, h * 0.5), a, 2], [h - 1, a], [h + 1, mix(a, { T: [a.T[0] - 14 * n, 26, 0], AR: [a.AR[0] - 26 * n, 0, 14], z: -0.12 * n }), 2], [h + 7, a], [d, null]]; },
    // 拉弓：左手持弓前伸，右手拉弦到臉旁，放箭後彈開
    bow(h, e, d, o) { const a = mix({ T: [4, -62, 0], H: [0, 58, 0], AL: [-90, 0, 52], FL: [0, 0, 0], AR: [-88, 0, -10], FR: [-20, 0, 0], LL: [-30, 0, 10], SL: [26, 0, 0], LR: [22, 0, -10], SR: [14, 0, 0], y: -0.08 }, o), p = mix(a, { AR: [-88, 0, -86], FR: [-128, 0, 0] }); return [[0, a, 2], [h * 0.35, a, 2], [h - 2, p], [h, p], [h + 2, mix(a, { AR: [-60, 0, -118], FR: [-20, 0, 0], z: -0.07 }), 2], [h + 9, mix(a, { AR: [-40, 0, -90] })], [d, null]]; },
    use() { const s = { T: [-8, 0, 0], H: [-20, 0, 0], AR: [-120, 0, 14], FR: [-70, 0, 0], AL: [-20, 0, 30], FL: [-60, 0, 0] }; return [[0, null], [8, s, 2], [24, s], [34, null]]; },
    // 用盾牌推出去
    shove(h, e, d) { const s = mix(lunge, { T: [16, 30, 0], H: [-6, -20, 0], AR: [-84, 0, 16], FR: [0, 0, 0], WR: [84, 0, 0], AL: [-70, 0, -20], FL: [-20, 0, 0], z: 0.24 }), w = mix(back, { T: [-6, -30, 0], AR: [-20, 0, 0], FR: [-90, 0, 0], WR: [100, 0, 0], AL: [-30, 0, 10], FL: [-90, 0, 0], z: -0.12 }); return [[0, null], [h * 0.6, w, 2], [h - 2, w], [h, s, 2], [e + 6, s], [d, null]]; },
    shoot() { const s = mix(lunge, { T: [6, 30, 0], H: [0, -26, 0], AR: [-90, 0, 10], FR: [0, 0, 0], AL: [-80, 0, -30], FL: [-30, 0, 0] }); return [[0, s, 2], [4, mix(s, { T: [-6, 30, 0], z: -0.08 }), 2], [12, s]]; },
  };
  // 專用姿勢：舉盾、快門、龍捲風、甩鐵球、放東西、打派對
  const guardP = { T: [10, 0, 0], H: [0, 0, 0], AR: [-78, 0, 34], FR: [-20, 0, 0], WR: [98, 0, 0], AL: [-76, 0, -26], FL: [-40, 0, 0], LL: [-34, 0, 10], SL: [44, 0, 0], LR: [26, 0, -10], SR: [20, 0, 0], y: -0.1 };
  const shutter = (h) => (t) => (t < h - 3 ? { T: [6, 0, 0], H: [0, 0, 0], AR: [-96, 0, 30], FR: [-70, 0, 0], WR: [-104, 0, 0], AL: [-96, 0, -30], FL: [-70, 0, 0], LL: [-20, 0, 10], SL: [26, 0, 0], LR: [14, 0, -10], SR: [14, 0, 0], y: -0.05 } : t < h + 10 ? { T: [-8, 0, 0], H: [-6, 0, 0], AR: [-104, 0, 34], FR: [-66, 0, 0], WR: [-104, 0, 0], AL: [-104, 0, -34], FL: [-66, 0, 0], y: 0.02, z: -0.05 } : null);
  const whirl = (t) => ({ HI: [0, t * 46, S(t * 0.3) * 6], T: [4, 0, 0], H: [0, 0, 0], AR: [-88, 0, -84], FR: [0, 0, 0], WR: [60, 0, 0], AL: [-88, 0, 84], FL: [0, 0, 0], LL: [-20, 0, 6], SL: [70, 0, 0], LR: [0, 0, -6], SR: [30, 0, 0], y: 0.16 });
  const hammerT = (t) => (t < 26 ? { T: [-10, -40, 0], AR: [-70, 0, -60], FR: [-10, 0, 0], AL: [-70, 0, 20], FL: [-20, 0, 0], y: -0.05 } : { T: [-16, 0, 0], H: [6, 0, 0], AR: [-92, 0, 10], FR: [0, 0, 0], WR: [80, 0, 0], AL: [-92, 0, -10], FL: [0, 0, 0], LL: [-30, 0, 14], SL: [34, 0, 0], LR: [-10, 0, -14], SR: [30, 0, 0], y: -0.08, z: -0.05 });
  const place = (h) => (t) => (t < h - 2 ? { T: [-6, 0, 0], AR: [-150, 0, -10], FR: [-20, 0, 0], AL: [-150, 0, 10], FL: [-20, 0, 0], y: 0.02 } : t < h + 12 ? { T: [48, 0, 0], H: [-24, 0, 0], AR: [-60, 0, 16], FR: [-10, 0, 0], AL: [-60, 0, -16], FL: [-10, 0, 0], LL: [-60, 0, 14], SL: [90, 0, 0], LR: [-50, 0, -14], SR: [90, 0, 0], y: -0.24 } : null);
  const magic = (h) => (t) => (t < h ? { T: [-6, 0, 0], H: [8, 0, 0], AR: [-60, 0, 30], FR: [-90, 0, 0], AL: [-60, 0, -30], FL: [-90, 0, 0], y: -0.08 } : t < h + 16 ? { T: [-14, 0, 0], H: [-18, 0, 0], AR: [-150, 0, -50], FR: [0, 0, 0], AL: [-150, 0, 50], FL: [0, 0, 0], LL: [0, 0, 12], LR: [0, 0, -12], y: 0.1 } : null);
  const glide = (t) => ({ T: [-4, 0, S(t * 0.12) * 8], H: [-10, 0, 0], AR: [-150, 0, -24], FR: [-10, 0, 0], AL: [-150, 0, 24], FL: [-10, 0, 0], LL: [-20 + S(t * 0.15) * 14, 0, 8], SL: [30, 0, 0], LR: [-10 - S(t * 0.15) * 14, 0, -8], SR: [30, 0, 0] });
  const flop = { w: { AR: [-150, 0, -40], AL: [-150, 0, 40] }, s: { HI: [60, 0, 0], T: [6, 0, 0], H: [-30, 0, 0], AR: [-90, 0, -70], AL: [-90, 0, 70], LL: [10, 0, 14], SL: [30, 0, 0], LR: [10, 0, -14], SR: [30, 0, 0], y: 0.2 } };
  const wide = { p: { T: [12, 0, 0], AR: [-84, 0, -80], FR: [0, 0, 0], WR: [70, 0, 0], AL: [-84, 0, 80], FL: [0, 0, 0], LL: [-30, 0, 10], SL: [46, 0, 0], LR: [16, 0, -10], SR: [30, 0, 0], y: -0.06 } };
  const pole360 = { AR: [-74, 0, -30], WR: [84, 0, 0], AL: [-60, 0, 10] };
  const CL = {
    cobble: { a1: ['shove'], a2: ['swing', 'L'], a3: ['spin', { p: guardP }], aa: ['dive', flop], gu: ['gup'], sk: (t) => (t < 4 ? null : guardP), as: ['dive', { w: { T: [30, 0, 0], AR: [-120, 0, 20], AL: [-120, 0, -20], LL: [-100, 0, 8], SL: [120, 0, 0], LR: [-100, 0, -8], SR: [120, 0, 0] }, s: { T: [30, 0, 0], AR: [-60, 0, 30], FR: [-90, 0, 0], AL: [-60, 0, -30], FL: [-90, 0, 0], LL: [-110, 0, 8], SL: [130, 0, 0], LR: [-110, 0, -8], SR: [130, 0, 0] } }], ul: ['over'] },
    flurry: { a1: ['swing'], a2: ['swing', 'B'], a3: ['swing'], a4: ['over'], aa: ['spin', wide], gu: ['gup'], sk: ['big'], as: ['up'], ul: whirl },
    dewcap: { a1: ['sweep'], a2: ['sweep', 'B'], a3: ['pole'], aa: ['sweep'], gu: ['gup', pole360], sk: place(12), as: glide, ul: magic(24) },
    flick: { a1: ['thrust'], a2: ['thrust'], a3: ['sweep'], a4: ['thrust'], aa: ['dive', { s: { T: [50, 0, 0], AR: [-60, 0, 0], FR: [0, 0, 0], WR: [100, 0, 0], AL: [-50, 0, 0] } }], gu: ['gup', pole360], sk: shutter(14), as: shutter(7), ul: shutter(44) },
    inkwell: { a1: ['swing'], a2: ['swing', 'L'], a3: ['big', 'L'], a4: ['two'], a5: ['spin', { n: 2, p: wide.p }], aa: ['spin', { n: 2, p: wide.p }], gu: ['gup'], sk: magic(10), as: ['cast'], ul: magic(20) },
    timber: { a1: ['sweep'], a2: ['sweep', 'B'], a3: ['pole'], aa: ['pole'], gu: ['gup', pole360], sk: ['over'], as: ['gun'], ul: hammerT },
    skid: { a1: ['gun'], a2: ['gun'], a3: ['gun'], a4: ['gun', { k: 1.3 }], aa: ['gun', { k: 1.4, p: { T: [44, 20, 0], LL: [-60, 0, 8], SL: [80, 0, 0], LR: [-30, 0, -8], SR: [70, 0, 0], y: 0 } }], gu: ['gup'], sk: place(10), as: ['rise'], ul: ['up'] },
    moonpip: { a1: magic(10), a2: ['two'], a3: ['up'], aa: ['dive', { s: { T: [30, 0, 0], AR: [-20, 0, -40], AL: [-20, 0, 40] } }], gu: ['gup'], sk: ['two'], as: ['rise', { AR: [-160, 0, -20], AL: [-160, 0, 20] }], ul: magic(26) },
    hemly: { a1: ['cast'], a2: ['cast'], a3: ['big'], aa: ['cast'], gu: ['gup'], sk: place(12), as: ['cast'], ul: magic(22) },
    rumble: { a1: ['jab', 'L'], a2: ['jab'], a3: ['swing', 'L'], a4: ['upper'], aa: ['dive'], gu: ['gup'], sk: magic(10), as: (t) => (t < 6 ? { T: [-10, 0, 0], y: 0 } : t < 26 ? { HI: [62, 0, 0], T: [10, 0, 0], H: [-52, 0, 0], AR: [40, 0, -30], FR: [-20, 0, 0], AL: [40, 0, 30], FL: [-20, 0, 0], LL: [20, 0, 8], SL: [20, 0, 0], LR: [10, 0, -8], SR: [30, 0, 0], y: 0.16 } : null), ul: (t) => (t < 13 ? { T: [-14, 0, 0], AR: [-70, 0, -90], FR: [-30, 0, 0], AL: [-70, 0, 90], FL: [-30, 0, 0], y: 0.02 } : t < 40 ? mix(lunge, { T: [26, 0, 0], H: [-14, 0, 0], AR: [-86, 0, -44], FR: [-24, 0, 0], AL: [-86, 0, 44], FL: [-24, 0, 0] }) : t < 60 ? { T: [30, 0, 0], AR: [-80, 0, 40], FR: [-50, 0, 0], AL: [-80, 0, -40], FL: [-50, 0, 0], H: [10, 0, 0] } : null) },
  };
  const ITEM = { tuna: ['swing'], throw: ['cast'], use: ['use'], shoot: ['shoot'] };
  const cc = {};
  const clipOf = (def, key, m) => {
    const id = def.id + key; if (cc[id]) return cc[id]; if (key === 'lg') { const g = CL[def.id].gu; return (cc[id] = G.vault(m.hits[0].f0, m.hits[0].f1, m.dur, g[1])); } const c = (CL[def.id] && CL[def.id][key]) || ITEM[key]; if (!c) return null; if (typeof c === 'function') return (cc[id] = c);
    const ev = m.ev ? +Object.keys(m.ev)[0] : 0, last = m.hits.length ? m.hits[m.hits.length - 1] : null, h = m.pounce ? m.pounce[0] : m.hits.length ? m.hits[0].f0 : ev || 8, e = m.pounce ? m.pounce[1] : last && !last.hold ? last.f1 : h + 3;
    return (cc[id] = G[c[0]](h, e, Math.max(m.dur, e + 6), c[1]));
  };
  const val = (p, k, st) => (p && p[k]) || (st && st[k]) || Z;
  // 取樣：缺少的關節回到站姿
  function sample(keys, t, st, out) {
    let a = keys[0], b = keys[keys.length - 1]; for (let i = 0; i < keys.length; i++) { if (keys[i][0] <= t) a = keys[i]; if (keys[i][0] >= t) { b = keys[i]; break; } }
    let u = b[0] > a[0] ? U.sat((t - a[0]) / (b[0] - a[0])) : 1; const ez = b[2]; u = ez === 2 ? U.easeOut(u) : ez === 1 ? u : U.smooth(u);
    for (const k of KEYS) { const p = val(a[1], k, st), q = val(b[1], k, st), o = out[k]; o[0] = U.lerp(p[0], q[0], u); o[1] = U.lerp(p[1], q[1], u); o[2] = U.lerp(p[2], q[2], u); }
    for (const k of ['x', 'y', 'z']) out[k] = U.lerp((a[1] && a[1][k]) || 0, (b[1] && b[1][k]) || 0, u); return out;
  }
  const blank = () => { const o = { x: 0, y: 0, z: 0 }; for (const k of KEYS) o[k] = [0, 0, 0]; return o; };
  const FALL = { T: [10, 0, 0], H: [6, 0, 0], AL: [-130, 0, 40], FL: [-20, 0, 0], AR: [-130, 0, -40], FR: [-20, 0, 0], LL: [-30, 0, 8], SL: [40, 0, 0], LR: [-6, 0, -8], SR: [30, 0, 0] };
  const JUMP = { T: [-4, 0, 0], AL: [-60, 0, 30], FL: [-50, 0, 0], AR: [30, 0, -30], FR: [-30, 0, 0], LL: [-74, 0, 4], SL: [84, 0, 0], LR: [10, 0, -4], SR: [40, 0, 0] };
  const DASH = { T: [46, 0, 0], H: [-30, 0, 0], AL: [66, 0, 20], FL: [-10, 0, 0], AR: [66, 0, -20], FR: [-10, 0, 0], LL: [-64, 0, 0], SL: [50, 0, 0], LR: [56, 0, 0], SR: [20, 0, 0], y: -0.16 };
  const HURT = [{ T: [-22, 24, 0], H: [-26, 20, 8], AL: [-20, 0, 60], FL: [-30, 0, 0], AR: [10, 0, -60], FR: [-30, 0, 0], LL: [-20, 0, 8], SL: [40, 0, 0], LR: [24, 0, -8], SR: [16, 0, 0], y: -0.06, z: -0.06 }, { T: [26, -26, 0], H: [24, -20, -8], AL: [-30, 0, 30], FL: [-70, 0, 0], AR: [-30, 0, -30], FR: [-70, 0, 0], LL: [-30, 0, 8], SL: [50, 0, 0], LR: [10, 0, -8], SR: [40, 0, 0], y: -0.1, z: -0.08 }];
  const FLY = { T: [-18, 0, 0], H: [-20, 0, 0], AL: [-100, 0, 60], FL: [-10, 0, 0], AR: [-100, 0, -60], FR: [-10, 0, 0], LL: [-50, 0, 14], SL: [30, 0, 0], LR: [-24, 0, -14], SR: [40, 0, 0] };
  const LIE = { HI: [-88, 0, 0], T: [0, 0, 0], H: [0, 20, 0], AL: [-10, 0, 70], AR: [-10, 0, -70], LL: [-10, 0, 14], SL: [16, 0, 0], LR: [0, 0, -14], y: -0.3 };
  // 掛邊：身體貼著牆，手扣在邊緣上，一腳踩牆；手臂角度和身體高度由 hold() 依手長算
  const HANG = { T: [2, 0, 0], H: [-20, 0, 0], AL: [-160, 0, 4], FL: [-4, 0, 0], AR: [-160, 0, -4], FR: [-4, 0, 0], LL: [-46, 0, 8], SL: [84, 0, 0], LR: [2, 0, -5], SR: [16, 0, 0] };
  const PUSH = { T: [40, 0, 0], H: [-34, 0, 0], AL: [-30, 0, 16], FL: [-30, 0, 0], AR: [-30, 0, -16], FR: [-30, 0, 0], LL: [-96, 0, 18], SL: [96, 0, 0], LR: [10, 0, -6], SR: [40, 0, 0] };
  const TUCK = { T: [44, 0, 0], H: [34, 0, 0], AL: [-64, 0, 12], FL: [-84, 0, 0], AR: [-64, 0, -12], FR: [-84, 0, 0], LL: [-112, 0, 6], SL: [124, 0, 0], LR: [-104, 0, -6], SR: [120, 0, 0] };
  const RUN0 = { T: [26, 0, 0], H: [-12, 0, 0], AL: [40, 0, 14], FL: [-60, 0, 0], AR: [-50, 0, -14], FR: [-60, 0, 0], LL: [-56, 0, 0], SL: [50, 0, 0], LR: [34, 0, 0], SR: [30, 0, 0] };
  const DEEP = { cobble: 0.42, dewcap: 0.36, skid: 0.36, timber: 0.34, moonpip: 0.34, hemly: 0.34, rumble: 0.36 }; // 身體有多厚：貼牆時不要埋進牆裡
  const WIN = { T: [-12, 0, 0], H: [-16, 0, 0], AR: [-172, 0, -16], FR: [-6, 0, 0], AL: [20, 0, 40], FL: [-110, 0, 0], LL: [0, 0, 10], LR: [0, 0, -10] };
  const CARRY = { T: [-14, 0, 0], AR: [-165, 0, -10], FR: [-10, 0, 0], AL: [-165, 0, 10], FL: [-10, 0, 0], LL: [-20, 0, 10], SL: [40, 0, 0], LR: [-20, 0, -10], SR: [40, 0, 0] };

  class Animator {
    constructor(model, def) { this.m = model; this.def = def; this.st = ST[def.id]; this.cur = blank(); this.tar = blank(); this.ph = Math.random() * 6; this.t = Math.random() * 9; this.sq = 0; this.sv = 0; this.ext = [0, 0, 0, 0].map(() => ({ x: 0, z: 0, vx: 0, vz: 0 })); this.blink = 2; this.pvx = this.pvz = this.pvy = 0; this.win = 0; this.hk = 0; this.first = 1; this.spinA = 0; }
    debug(clip, t) { const m = this.def.m[clip]; const o = this.tar; if (m) { const c = clipOf(this.def, clip, m); typeof c === 'function' ? this.pose(c(t) || this.st, o) : sample(c, t, this.st, o); } else this.pose(this.st, o); this.cur = o; this.apply(0); }
    pose(p, out) { for (const k of KEYS) { const q = val(p, k, this.st), o = out[k]; o[0] = q[0]; o[1] = q[1]; o[2] = q[2]; } out.x = p.x || 0; out.y = p.y === undefined ? this.st.y || 0 : p.y; out.z = p.z || 0; }
    // 掛邊時手要剛好扣住邊緣：依這個角色的手長算出手臂角度、身體要抬多高、離牆多近
    hold() {
      if (this.hd) return this.hd; const B = this.m.bones, keep = this.cur, D = DEEP[this.def.id] || 0.3, gap = 0.53, v = new THREE.Vector3(), root = B.root.parent || B.root; let best = null;
      for (let a = -172; a <= -96; a += 4) {
        const o = blank(); this.pose(HANG, o); o.y = 0; o.AL[0] = o.AR[0] = a; this.cur = o; this.apply(0); B.root.updateWorldMatrix(true, true); B.handL.getWorldPosition(v); root.worldToLocal(v); const reach = v.z + 0.05;
        best = { a, z: gap - D, y: 1.25 - v.y - 0.02 }; if (reach >= D + 0.06) break;
      }
      this.cur = keep; this.apply(0); return (this.hd = best);
    }
    kick(v) { this.sv += v; }
    // f：角色；dt：畫面秒數；fr：招式幀（含插值）；sp：水平速度
    update(f, dt, fr, sp) {
      this.t += dt; const o = this.tar, t = this.t, id = this.def.id; let k = 16; const s = f.state;
      if (s === 'move' && f.mvd) { const c = clipOf(this.def, f.lg && f.mv === 'gu' ? 'lg' : f.mv, f.mvd); k = 46; if (typeof c === 'function') { this.pose(c(fr) || this.st, o); k = 30; } else if (c) { sample(c, fr, this.st, o); k = 60; } else this.pose(this.st, o); }
      else if (s === 'dash') { this.pose(DASH, o); k = 40; if (f.dodged) o.HI[1] = 0; }
      else if (s === 'hurt') { this.pose(HURT[this.hk], o); k = 40; if (f.dizzyT > 0) { this.pose(mix(HURT[1], { AL: [-10, 0, 20], AR: [-10, 0, -20] }), o); o.HI[1] = S(t * 5) * 26; o.T[2] = S(t * 4) * 16; o.H[2] = C(t * 4) * 22; k = 14; } }
      else if (s === 'launch' || (s === 'dead' && f.fly)) { this.pose(FLY, o); this.spinA += dt * (s === 'dead' ? 16 : Math.min(12, 3 + sp * 0.8)); o.HI[0] = -((this.spinA * 57.3) % 360); k = 30; }
      else if (s === 'down') { this.pose(LIE, o); if (f.sf > 40) o.H[1] = S(t * 2.4) * 22; k = 24; }
      else if (s === 'getup') { this.pose(mix(DASH, { y: -0.24, T: [50, 0, 0] }), o); k = 14; }
      else if (s === 'roll') { // 向前團身翻一圈，再順著跑出去
        const u = U.sat(f.sf / SF.ROLL.n), q = U.sat((u - 0.72) / 0.28); this.pose(TUCK, o); for (const j of KEYS) for (let i = 0; i < 3; i++) o[j][i] = U.lerp(o[j][i], val(RUN0, j, this.st)[i], q); o.HI[0] = U.lerp(-88, 360, U.smooth(U.sat(u * 1.12))); o.y = U.lerp(-0.34, -0.08, q) + 0.78 * Math.max(0, -C(o.HI[0] * R)); /* 倒過來的時候抬高，頭才不會埋進地裡 */ k = 60;
      }
      else if (s === 'ledge') { const h = this.hold(); this.pose(HANG, o); o.AL[0] = o.AR[0] = h.a; o.y = h.y; o.z = h.z; o.T[0] += S(t * 2.4) * 1.5; o.LR[0] += S(t * 2.4) * 5; k = 26; }
      else if (s === 'climb') { // 手撐著邊緣往上推，一腳先跨上去，最後蹲在邊緣
        const h = this.hold(), u = U.sat(f.sf / SF.CLIMB), A = u < 0.5 ? mix(HANG, { AL: [h.a, 0, 6], AR: [h.a, 0, -6] }) : PUSH, B = u < 0.5 ? PUSH : PERCH, q = U.smooth(u < 0.5 ? u * 2 : u * 2 - 1); this.pose(this.st, o);
        for (const j of KEYS) for (let i = 0; i < 3; i++) o[j][i] = U.lerp(val(A, j, this.st)[i], val(B, j, this.st)[i], q); const v = U.sat(1 - u * 1.6); o.y = U.lerp(u < 0.5 ? U.lerp(h.y, -0.02, q) : -0.02, u < 0.5 ? U.lerp(h.y, -0.02, q) : -0.3, u < 0.5 ? 0 : q); o.z = h.z * v; k = 55;
      }
      else if (s === 'trap') { this.pose(FLY, o); o.HI[0] = S(t * 2.2) * 24; o.HI[2] = C(t * 1.7) * 24; o.AL[0] += S(t * 14) * 30; o.AR[0] += C(t * 14) * 30; }
      else if (s === 'swirl') { this.pose(FLY, o); this.spinA += dt * 15; o.HI[0] = 70; o.HI[2] = (this.spinA * 57.3) % 360; k = 30; }
      else if (f.zip && f.zip.ride) { this.pose(mix(HANG, { LL: [-40, 0, 8], SL: [20, 0, 0], LR: [-30, 0, -8], SR: [30, 0, 0], T: [-16, 0, 0] }), o); k = 26; }
      else if (s === 'held') { this.pose(FLY, o); if (f.held && f.held.throwK === 'slam') o.HI[0] = 180; o.LL[0] += S(t * 20) * 20; k = 26; }
      else if (s === 'throw') { this.pose(f.throwK === 'flip' ? CARRY : { T: [20, 0, 0], AR: [-84, 0, 34], FR: [-40, 0, 0], AL: [-84, 0, -34], FL: [-40, 0, 0], LL: [-30, 0, 10], SL: [50, 0, 0], LR: [-10, 0, -10], SR: [50, 0, 0] }, o); if (f.throwK === 'slam' && f.sf > 24 && f.sf < 42) o.HI[1] = (f.sf - 24) * 60; k = 26; }
      else if (s === 'spawn') { this.pose(JUMP, o); k = 20; }
      else if (this.win) { this.pose(WIN, o); o.y = Math.abs(S(t * 5)) * 0.09; o.AR[2] += S(t * 9) * 12; k = 12; }
      else if (!f.ground) { this.pose(f.vy > 0.02 ? JUMP : FALL, o); k = 14; if (f.def.float && f.floatT && f.inp && f.inp.jumpH && f.vy < 0) { o.AL[0] = -90; o.AR[0] = -90; o.AL[2] = 80; o.AR[2] = -80; o.LL[2] = 24 + S(t * 6) * 8; o.LR[2] = -24 - S(t * 6) * 8; } }
      else {
        this.pose(this.st, o); const run = U.sat(sp / 3.2);
        if (run > 0.05) {
          this.ph += dt * (4 + sp * 1.75) * (id === 'cobble' || id === 'skid' ? 1.2 : id === 'dewcap' ? 1.3 : 1); const p = this.ph, sn = S(p), A = (id === 'cobble' || id === 'dewcap' || id === 'skid' ? 34 : 54) * run;
          o.LL[0] = U.lerp(o.LL[0], -A * sn - 8, run); o.LR[0] = U.lerp(o.LR[0], A * sn - 8, run); o.SL[0] = U.lerp(o.SL[0], 20 + Math.max(0, C(p)) * 74, run); o.SR[0] = U.lerp(o.SR[0], 20 + Math.max(0, -C(p)) * 74, run);
          o.y = -0.05 + Math.abs(C(p)) * 0.08 * run;
          if (id === 'cobble' || id === 'skid') { o.HI[2] = sn * 9 * run; o.T[0] = 6; o.AL[0] -= sn * 22 * run; if (id === 'skid') o.AR[0] += sn * 14 * run; }
          else if (id === 'dewcap') { o.HI[2] = sn * 5; o.T[1] += sn * 6; o.H[2] = -sn * 6; }
          else if (id === 'inkwell') { o.T[0] = 40; o.T[1] = sn * 8; o.H[0] = -30; o.H[1] = 0; o.AL[0] = 60; o.AR[0] = 60; o.AL[2] = 30; o.AR[2] = -30; }
          else if (id === 'moonpip') { const q = Math.abs(sn); o.y = -0.05 + q * 0.26 * run; o.LL[0] = o.LR[0] = U.lerp(-40, 20, q); o.SL[0] = o.SR[0] = U.lerp(70, 20, q); o.T[0] = 14; }
          else if (id === 'flick' || id === 'hemly') { o.T[0] = U.lerp(o.T[0], 22, run); o.AL[0] += sn * 20 * run; o.AR[0] -= sn * 14 * run; }
          else { o.T[0] = U.lerp(o.T[0], 20, run); o.T[1] = U.lerp(o.T[1], sn * 14, run); o.H[1] = U.lerp(o.H[1], -sn * 10, run); o.AL[0] = U.lerp(o.AL[0], sn * 60 - 10, run); o.AR[0] = U.lerp(o.AR[0], -sn * 60 - 10, run); o.FL[0] = U.lerp(o.FL[0], -72, run); o.FR[0] = U.lerp(o.FR[0], -72, run); }
        } else {
          const b = S(t * 3.4); o.T[0] += b * 2.2; o.y += b * 0.012; o.AL[2] += b * 2.4; o.AR[2] -= b * 2.4; if (id === 'flurry') o.H[2] = S(t * 2.6) * 6; if (id === 'dewcap') { const q = Math.abs(S(t * 2.6)); o.y -= q * 0.04; o.H[0] += q * 5; } if (id === 'moonpip') o.C[0] = S(t * 2.1) * 8; if (id === 'rumble') { o.AL[0] += b * 6; o.AR[0] -= b * 6; }
        }
        if (f.rootT > 0) { o.T[2] = S(t * 18) * 8; }
      }
      if (s !== 'launch' && s !== 'dead') this.spinA = 0;
      const a = 1 - Math.exp(-k * dt), c = this.cur;
      for (const q of KEYS) for (let i = 0; i < 3; i++) { let d = o[q][i] - c[q][i]; if (q === 'HI') { d = ((d % 360) + 540) % 360 - 180; } c[q][i] += d * (this.first ? 1 : a); }
      for (const q of ['x', 'y', 'z']) c[q] += (o[q] - c[q]) * (this.first ? 1 : a); this.first = 0;
      this.apply(dt, f);
    }
    apply(dt, f) {
      const B = this.m.bones, c = this.cur;
      for (const k of KEYS) { const b = B[MAP[k]], v = c[k]; b.rotation.set(v[0] * R, v[1] * R, v[2] * R); }
      const h = B.hips, p0 = h.userData.p0; h.position.set(p0.x + c.x, p0.y + c.y, p0.z + c.z);
      if (!f) return;
      // 附件彈簧（圍巾、燈籠、尾巴、斗笠）
      const ax = (f.vx - this.pvx) * 60, az = (f.vz - this.pvz) * 60, ay = (f.vy - this.pvy) * 60; this.pvx = f.vx; this.pvz = f.vz; this.pvy = f.vy; const cs = C(f.dir), sn = S(f.dir), fw = f.vx * 60 * sn + f.vz * 60 * cs, sd = f.vx * 60 * cs - f.vz * 60 * sn, id = this.def.id, E = [B.xA, B.xB, B.xC, B.xD]; void ax; void az;
      const st = Math.min(dt, 0.04);
      for (let i = 0; i < 4; i++) {
        const e = this.ext[i], soft = (id === 'flurry' || id === 'flick') && i === 3 ? 0.8 : id === 'skid' && i === 1 ? 1 : id === 'inkwell' ? (i === 2 ? 1 : 0.8) : id === 'moonpip' && i === 2 ? 0.6 : id === 'timber' && i === 3 ? 0.35 : 0; if (!soft) continue;
        const tx = U.clamp(fw * 9 + f.vy * 60 * -4, -70, 80) * soft, tz = U.clamp(-sd * 6, -50, 50) * soft; e.vx += ((tx - e.x) * 130 - e.vx * 9 + ay * -40 * soft) * st; e.vz += ((tz - e.z) * 130 - e.vz * 9) * st; e.x = U.clamp(e.x + e.vx * st, -110, 110); e.z = U.clamp(e.z + e.vz * st, -80, 80);
        const b = E[i]; b.rotation.x += e.x * R; b.rotation.z += e.z * R; if (id === 'flurry' && i === 3) b.rotation.z += S(this.t * 3) * 0.12; if (id === 'flick' && i === 3) b.rotation.y = S(this.t * 4) * 0.3; if (id === 'inkwell' && i !== 2) b.rotation.x += S(this.t * 5 + i * 2) * 0.18;
      }
      // 環身雙月：平常慢慢繞，攻擊時跟著出手時間轉一整圈並放大半徑
      if (id === 'moonpip') { const m = f.state === 'move' && f.mvd && f.mvd.hits && f.mvd.hits[0] && f.mvd.hits[0].R ? f.mvd.hits[0] : null; const u = m ? U.sat((f.mf - m.f0 + 9) / 14) : 0, r = m ? 1 + S(Math.min(1, u) * Math.PI) * (m.R / 0.78 - 1.1) : 1; this.mr = U.lerp(this.mr || 1, r, 0.5); this.ma = (this.ma || 0) + st * (m && u > 0 && u < 1 ? 26 : 2.2); B.xA.rotation.set(0.1, this.ma, 0.08); B.xB.rotation.set(-0.1, this.ma, -0.08); B.xA.scale.setScalar(1).multiplyScalar(this.mr > 1.02 ? 1 + (this.mr - 1) * 0.9 : 1); B.xB.scale.copy(B.xA.scale); }
      if (id === 'hemly') { const w = S(this.t * 3) * 0.12, q = f.state === 'move' ? 0.5 : 0; B.xA.rotation.z += w + q; B.xB.rotation.z -= w + q; B.xA.rotation.x += C(this.t * 2.3) * 0.1; }
      // 眼睛：眨眼、受傷瞇眼
      this.blink -= dt; if (this.blink < -0.12) this.blink = 1.5 + Math.random() * 3; const hurt = f.state === 'hurt' || f.state === 'launch' || f.state === 'held' || f.state === 'dead'; B.eyes.scale.y = hurt ? 0.22 : this.blink < 0 ? 0.12 : f.state === 'down' ? 0.1 : 1;
      // 擠壓與拉伸
      this.sv += (-this.sq * 420 - this.sv * 22) * st; this.sq = U.clamp(this.sq + this.sv * st, -0.32, 0.36); const y = 1 + this.sq, x = 1 / Math.sqrt(y); B.root.scale.set(x, y, x);
    }
  }
  V.Animator = Animator;
})();
