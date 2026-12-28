// 三個大場景的外觀：雙堡峽谷、沉星礦坑、鯨背港
(function () {
  const T3 = THREE, { V, U } = SF, PI = Math.PI, SV = V.StageView.prototype, { under, SURF, SIDE, speck, fill } = V.sv, E = V.ENV;
  SURF.whale = [5, (x, w, h) => { fill(x, w, h, '#5f8fb0'); speck(x, w, h, 46, ['#6d9dbd', '#5482a3'], 14, 44, 0.5, 23); speck(x, w, h, 22, ['#a9cfe0', '#8bb9d0'], 4, 12, 0.75, 24); x.strokeStyle = 'rgba(60,100,130,.35)'; x.lineWidth = 5; for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(0, (i + 0.5) * h / 4); x.lineTo(w, (i + 0.5) * h / 4); x.stroke(); } }];
  SIDE.whale = [0x5f8fb0, 0xd9e8ee];
  Object.assign(E, {
    keeps: { sun: 0xfff1cf, si: 1.95, dir: [-10, 17, 9], hs: 0xd8ecff, hg: 0x86966e, hi: 1.4, sky: { top: 0x3f86d8, mid: 0xb5dcf4, fog: 0xd6ecf5 }, ab: { a: 0x3f7f8f, b: 0x8fd0d6, c: 0xffffff, s: 0.05, sp: 1, y: -18, fog: 0xd6ecf5 }, fog: 0xd6ecf5 },
    quarry: { sun: 0xffe3c4, si: 2.0, dir: [9, 17, 8], hs: 0xd5c8ff, hg: 0x7a5a8a, hi: 1.55, sky: { top: 0x1f1748, mid: 0x7a4f9e, fog: 0x9a72b8, stars: 1 }, ab: { a: 0x3a2560, b: 0x7f58a8, c: 0xd9a3ff, s: 0.05, y: -20, fog: 0x8a64ac }, fog: 0x8a64ac },
    harbor: { sun: 0xffe6c0, si: 2.05, dir: [-9, 16, 10], hs: 0xd4f0ff, hg: 0x7aa0b8, hi: 1.35, sky: { top: 0x2f7fb8, mid: 0xffd9b0, fog: 0xffe2c2 }, ab: { a: 0xe8b890, b: 0xffe3c4, c: 0xffffff, s: 0.045, y: -19, fog: 0xffe2c2 }, fog: 0xffe2c2 },
  });
  const LAN = (g, x, y, z, c) => { g.cyl(0, x, y + 1.05, z, 0.06, 0.09, 2.1, 0x4a3f52); g.box(0, x, y + 2.2, z, 0.34, 0.4, 0.34, c || 0xffd98a, { r: 0.05, glow: 0.95 }); g.cone(0, x, y + 2.52, z, 0.32, 0.24, 0x4a3f52, { seg: 4, rot: [0, 45, 0] }); };
  const flagpole = (g, x, y, z, c, h) => { g.cyl(0, x, y + h / 2, z, 0.06, 0.08, h, 0x6b4a3a); g.sph(0, x, y + h + 0.08, z, 0.13, 0.13, 0.13, 0xffcf33); g.box(0, x + 0.55, y + h - 0.45, z, 1.05, 0.7, 0.05, c, { r: 0.02 }); g.box(0, x + 0.55, y + h - 0.45, z, 0.3, 0.72, 0.07, 0xfff3dc, { r: 0.02 }); };

  /* ---------- 雙堡峽谷 ---------- */
  SV.keeps = function (g) {
    under(g, 0, -2.8, 0, 4.5, 7, 0x8a8398, 0x4f4864, 3);
    for (const k of [-1, 1]) {
      under(g, k * 10.4, -2.2, 0, 4.2, 6, 0x8a6a58, 0x5a4570, 4 + k, 10); under(g, k * 17.9, -2.2, 0, 4.2, 7, 0x8a8398, 0x5a4570, 8 + k, 8.2);
      const c = k < 0 ? 0x8e5cf0 : 0xffa62b, c2 = k < 0 ? 0x5f3aa8 : 0xc46f10;
      // 城牆與垛口
      for (const [z, d] of [[0, 2.3], [-7.6, 0.8], [7.6, 0.8]]) { g.box(0, k * 14.1, 2.05, z, 0.86, 1.1, d * 2 - 0.12, 0xc9c1d3, { r: 0.04, c2: 0x9a92a8 }); const n = Math.max(1, Math.round(d * 1.3)); for (let i = 0; i <= n; i++) g.box(0, k * 14.1, 2.8, z - d + 0.3 + (i * (d * 2 - 0.6)) / n, 0.9, 0.42, 0.52, 0xded7e6, { r: 0.04 }); }
      for (const z of [-1.2, 1.2]) g.box(0, k * 13.62, 1.7, z, 0.06, 1.5, 0.8, c, { r: 0.02, c2 });
      // 後方高塔（在場外，不擋視線）
      under(g, k * 18.2, -2.1, -9.9, 3.9, 4.5, 0x8a8398, 0x4f4864, 12 + k, 1.9);
      g.lathe(0, k * 20.2, 1.7, -9.85, [[1.35, -4], [1.3, 0], [1.15, 3.6], [1.45, 3.9], [1.45, 4.6]], 0xd6cedf, { c2: 0x9a92a8, seg: 14 }); g.cone(0, k * 20.2, 7.3, -9.85, 1.75, 2.1, c, { c2, seg: 14 }); g.sph(0, k * 20.2, 8.45, -9.85, 0.14, 0.14, 0.14, 0xffcf33); g.box(0, k * 20.2, 4.1, -8.67, 0.5, 0.8, 0.14, 0xffd98a, { r: 0.05, glow: 0.7 });
      g.lathe(0, k * 15.5, 1.7, -9.5, [[0.95, -4], [0.92, 0], [0.8, 2.4], [1.05, 2.6], [1.05, 3.1]], 0xd6cedf, { c2: 0x9a92a8, seg: 12 }); g.cone(0, k * 15.5, 5.55, -9.5, 1.25, 1.5, c, { c2, seg: 12 });
      g.box(0, k * 17.7, 2.3, -8.85, 4.0, 1.3, 0.5, 0xc9c1d3, { r: 0.04, c2: 0x9a92a8 }); for (let i = 0; i < 4; i++) g.box(0, k * 17.7 - 1.5 + i, 3.1, -8.85, 0.5, 0.4, 0.55, 0xded7e6, { r: 0.04 });
      for (const z of [-7.0, 0, 7.0]) g.box(0, k * 21.8, 1.95, z, 0.3, 0.56, 1.4, 0xded7e6, { r: 0.04 });
      flagpole(g, k * 21.6, 1.7, 7.9, c, 2.6); flagpole(g, k * 14.1, 3.0, k * -2.0, c, 2.6);
      // 旗座地紋
      g.cyl(0, k * 19.2, 1.715, 0, 1.75, 1.75, 0.03, c2, { seg: 28 }); g.cyl(0, k * 19.2, 1.725, 0, 1.45, 1.45, 0.03, 0xded7e6, { seg: 28 }); g.tor(0, k * 19.2, 1.75, 0, 1.0, 0.05, c, { rot: [90, 0, 0] });
      // 巨石、樹
      g.ico(0, k * 9.0, 0.35, k * 3.4, 1.4, 0.98, 1.4, 0xaab0bc, { c2: 0x737a8e, jit: 4 });
      for (const [x, z, s] of [[8.4, -12.4, 0.62], [13.0, 12.4, 0.66]]) if (this.isle(g, k * x, -0.9, z, 1.5, 0x7ccb52, 0x8a6a58, 0x5a4570, (x * 3) | 0), 1) this.tree(g, k * x, -0.68, z, s, 0x6fbf4c, 0x3f8f45);
      // 繩橋：木樁與垂繩
      for (const z of [-1.25, 1.25]) { for (let i = 0; i <= 8; i++) { const t = i / 8, x = -6.5 + t * 13, y = 0.5 - Math.sin(t * PI) * 0.12; g.cyl(0, x, y / 2, k * 8.4 + z, 0.035, 0.035, y, 0x6b4a3a, { seg: 5 }); if (i < 8) g.box(0, x + 0.8, 0.47 - Math.sin((t + 0.06) * PI) * 0.12, k * 8.4 + z, 1.66, 0.06, 0.06, 0xd9b98a, { r: 0 }); } for (const x of [-6.6, 6.6]) g.cyl(0, x, 0.28, k * 8.4 + z, 0.13, 0.15, 0.6, 0x8a5a34); }
      // 吊橋柱與絞盤
      for (const z of [-1.95, 1.95]) { g.box(0, k * 4.15, 0.12, z, 0.42, 0.4, 0.42, 0xc9c1d3, { r: 0.05, c2: 0x8a8398 }); g.box(0, k * 4.15, 0.36, z, 0.54, 0.12, 0.54, c, { r: 0.04 }); g.tor(0, k * 4.38, 0.14, z, 0.11, 0.035, 0x59647c, { rot: [0, 90, 0] }); }
    }
    g.cyl(0, 0, 0.012, 0, 1.6, 1.6, 0.03, 0x7f778e, { seg: 28 }); g.cyl(0, 0, 0.02, 0, 1.25, 1.25, 0.03, 0xded7e6, { seg: 28 }); for (let i = 0; i < 6; i++) { g.push(0, 0.04, 0, i * 60, 1); g.tri(0, 0, 0, 0, [[-0.22, 0, 0.3, 0.22, 0, 0.3, 0, 0, 1.1]], i % 2 ? 0x8e5cf0 : 0xffa62b); g.pop(); }
    for (const [a, b, c, s] of [[-25, -6, -14, 2.6], [25, -4, -13, 2.8], [-9, -7, -19, 3.2], [8, -5, -18, 2.6], [-26, -8, 8, 2.4], [26, -7, 9, 2.6], [0, -9, 17, 2.4]]) { this.isle(g, a, b, c, s, 0x7ccb52, 0x8a6a58, 0x5a4570, (a * 7 + 3) | 0); this.tree(g, a, b + 0.25, c, s * 0.42, 0x5fb648, 0x3a8a3f); this.tree(g, a + s * 0.5, b + 0.25, c + 0.6, s * 0.28, 0x8fd15a, 0x56a03f); }
    this.tufts(g, 190, 14.5, [0x8bd860, 0x5da83a, 0x9be36d], 27, (a, c) => Math.abs(a) < 6.5 || Math.abs(a) > 13.6 || (Math.abs(a) > 10.3 && Math.abs(Math.abs(c) - 4.4) < 1.7));
    this.clouds([[-20, -11, 6, 3.4], [20, -12, 9, 3.6], [0, -13, -9, 3.8], [-6, -13, 13, 3], [12, -14, 15, 3.4], [-28, -9, -8, 4]], 0xffffff);
    this.dr = this.mov.filter(([s]) => s.tag === 'draw');
  };

  /* ---------- 沉星礦坑 ---------- */
  const cluster = (g, x, y, z, s, seed, c1, c2) => { const r = U.rng(seed); for (let i = 0; i < 5; i++) { const a = r() * 6.28, d = i ? 0.38 * s : 0, h = s * (i ? r.range(0.7, 1.2) : 1.7); g.cone(0, x + Math.cos(a) * d, y + h * 0.42, z + Math.sin(a) * d, 0.2 * s, h, c1, { c2, seg: 5, glow: 0.7, rot: [Math.sin(a) * 26 * (i ? 1 : 0), r() * 90, -Math.cos(a) * 26 * (i ? 1 : 0)] }); } };
  SV.quarry = function (g) {
    under(g, 0, -2.8, 0, 8.0, 9, 0x6f6688, 0x3a3058, 3); const st = this.w.ter.solids, is = st.filter((s) => s.tag === 'isle');
    is.forEach((s, i) => {
      under(g, s.x, s.y1 - 2.6, s.z, 5.0, 6, 0x7a7090, 0x40345f, 5 + i); const a = Math.atan2(s.x, s.z), o = (r, k) => [s.x + Math.sin(a) * r + Math.cos(a) * k, s.z + Math.cos(a) * r - Math.sin(a) * k];
      g.tor(0, s.x, s.y1 - 0.03, s.z, 5.17, 0.09, s.y1 > 1 ? 0xb8b1c2 : 0xd8b782, { rot: [90, 0, 0] });
      for (const [r, k, z] of [[4.8, 2.4, 0.75], [4.4, -3.0, 0.6]]) { const p = o(r, k); cluster(g, p[0], s.y1 - 0.1, p[1], z, i * 7 + r, i % 2 ? 0x8fd3ff : 0xd9a3ff, i % 2 ? 0x3f6fd8 : 0x7b2cbf); }
      const p = o(-4.3, i % 2 ? -2.6 : 2.6); LAN(g, p[0], s.y1, p[1], i % 2 ? 0xffd98a : 0xffb35c);
    });
    // 坑底的隕石紋路
    g.tor(0, 0, 0.012, 0, 4.9, 0.05, 0x7f778e, { rot: [90, 0, 0] }); for (let i = 0; i < 9; i++) { const a = i * 0.698 + 0.2; g.box(0, Math.sin(a) * 6.4, 0.012, Math.cos(a) * 6.4, 0.1, 0.02, 1.8, 0xb98cff, { r: 0, glow: 0.5, rot: [0, (a * 180) / PI + 8, 0] }); }
    // 巨石外觀
    for (const s of st) if (s.tag === 'boulder') g.ico(0, s.x, s.y1 - 1.1, s.z, s.r * 1.12, 1.15, s.r * 1.12, 0x8d84a6, { c2: 0x5a5074, jit: 4 });
    // 棧道欄杆
    for (const s of st) if (s.tag === 'plank') { const dg = (s.rot * 180) / PI; for (const k of [-1, 1]) for (let i = 0; i < 4; i++) { const l = -1.9 + i * 1.27, x = s.x + s.c * k * 1.1 + s.s * l, z = s.z - s.s * k * 1.1 + s.c * l, y = s.topAt(x, z); g.cyl(0, x, y + 0.3, z, 0.05, 0.05, 0.7, 0x6b4a3a, { seg: 5 }); } void dg; }
    // 場外：起重機、插在遠處浮島上的星星、漂浮碎石
    this.isle(g, -16.5, -1.7, -15.5, 2.2, 0x7a7090, 0x5a5074, 0x2f2650, 8); g.push(-16.5, 0, -15.5, 35, 1); g.box(0, 0, 3, 0, 0.5, 9, 0.5, 0x8a5a34, { r: 0.05 }); g.box(0, 2.6, 7.2, 0, 7, 0.4, 0.4, 0xb5753f, { r: 0.04 }); g.cyl(0, 5.6, 5.2, 0, 0.03, 0.03, 3.8, 0xd9b98a, { seg: 4 }); g.box(0, 5.6, 3.0, 0, 1.1, 0.9, 1.1, 0x59647c, { r: 0.08 }); cluster(g, 5.6, 3.4, 0, 0.6, 5, 0xd9a3ff, 0x7b2cbf); g.pop();
    this.isle(g, 0, -4, -26, 5.2, 0x5a5074, 0x5a5074, 0x2f2650, 9); for (let i = 0; i < 5; i++) { const a = (i / 5) * 2 * PI + PI / 2 + 0.25; g.push(0, 0.35, -26, 0, 1, 12, (a * 180) / PI - 90); g.cone(0, 0, 2.6, 0, 1.55, 4.0, 0xffe58a, { c2: 0xffb02e, seg: 4, glow: 0.8 }); g.pop(); } g.ico(0, 0, 0.35, -26, 2.0, 2.0, 1.5, 0xffe58a, { c2: 0xffb02e, glow: 0.8 });
    const r = U.rng(12); for (let i = 0; i < 26; i++) { const a = r() * 6.28, d = r.range(21, 34), y = r.range(-9, 1.5); if ((Math.cos(a) * d > 14 && y > -4) || U.hyp(Math.sin(a) * d, Math.cos(a) * d + 26) < 7) continue; g.ico(0, Math.sin(a) * d, y, Math.cos(a) * d, r.range(0.4, 1.5), r.range(0.4, 1.2), r.range(0.4, 1.4), 0x7a7090, { c2: 0x40345f, jit: i, nm: 'rocks' }); if (i % 3 === 0) cluster(g, Math.sin(a) * d, y + 0.5, Math.cos(a) * d, 0.8, i, 0xb98cff, 0x7b2cbf); }
    this.clouds([[-20, -14, 6, 3.4], [20, -14, 9, 3.6], [0, -15, 17, 3.4], [-24, -12, -14, 4], [22, -13, -16, 3.6]], 0xc9b3e6);
  };

  /* ---------- 鯨背港 ---------- */
  SV.harbor = function (g) {
    // 鯨魚本體：身體、頭、肚皮、鰭、尾巴
    const B = 0x5f8fb0, D = 0x3f6b8a, W = 0xe6f0f2; g.sph(0, 2, -4.2, 0, 21.5, 4.1, 7.0, B, { c2: W, seg: 40 }); g.sph(0, 20.5, -3.6, 0, 6.4, 3.2, 5.6, B, { c2: W, seg: 28 });
    for (const k of [-1, 1]) { g.sph(0, 24.3, -2.2, k * 3.75, 0.62, 0.72, 0.42, 0xffffff, { seg: 14 }); g.sph(0, 24.5, -2.15, k * 4.02, 0.36, 0.46, 0.24, 0x1f1430, { seg: 12 }); g.sph(0, 24.6, -1.95, k * 4.2, 0.1, 0.12, 0.08, 0xffffff, { glow: 1, seg: 6 }); g.push(5.5, -4.6, k * 6.2, 0, 1, k * 24, 0); g.sph(0, -1.2, 0, k * 3.4, 2.1, 0.34, 4.2, D, { c2: 0x2f5470, seg: 18 }); g.pop(); }
    g.push(-21, -3.0, 0, 0, 1, 0, -28); g.sph(0, -2.6, 0, 0, 5.2, 1.7, 2.1, B, { c2: W, seg: 22 }); g.pop(); for (const k of [-1, 1]) { g.push(-27.6, 0.4, k * 2.6, k * 32, 1, k * -10, -18); g.sph(0, 0, 0, 0, 1.7, 0.36, 3.4, D, { c2: 0x2f5470, seg: 18 }); g.pop(); }
    for (const [x, z, r] of [[0, 0, 6.3], [-6.6, 0, 5], [6.6, 0, 5]]) void [x, z, r];
    // 噴水孔
    g.cyl(0, 0, 1.012, 0, 2.3, 2.3, 0.02, 0x7fb0cc, { seg: 30 }); g.tor(0, 0, 1.03, 0, 1.0, 0.18, D, { rot: [90, 0, 0], seg: 20 }); g.cyl(0, 0, 1.03, 0, 0.92, 0.92, 0.03, 0x1f3a50, { seg: 20 }); g.tor(0, 0, 1.03, 0, 2.28, 0.05, 0x9fe3f5, { rot: [90, 0, 0], glow: 0.6 });
    // 藤壺
    const r = U.rng(5); for (let i = 0; i < 26; i++) { const a = r() * 6.28, k = r.pick([-6.6, 0, 6.6]), d = r.range(3.4, 4.8) * (k ? 1 : 1.2), x = k + Math.cos(a) * d, z = Math.sin(a) * d, y = this.w.ter.ground(x, z, 1.2, 0, 0); if (y < 0.7 || U.hyp(x, z) < 2.8) continue; g.cone(0, x, y + 0.07, z, r.range(0.1, 0.2), 0.2, 0xe9dcc3, { c2: 0xb59f86, seg: 7 }); }
    for (const s of this.w.ter.solids) if (s.tag === 'barnacle') { g.cone(0, s.x, 1.2, s.z, 1.15, 1.7, 0xe9dcc3, { c2: 0xa58f78, seg: 9 }); g.cyl(0, s.x, 1.92, s.z, 0.5, 0.62, 0.3, 0xcdb79a, { seg: 9 }); g.cyl(0, s.x, 2.06, s.z, 0.34, 0.34, 0.05, 0x5a4a52, { seg: 9 }); }
    // 碼頭：邊條、樁、燈、貨櫃
    for (const k of [-1, 1]) {
      const c = k < 0 ? 0x1cc7b6 : 0xff7a5c, c2 = k < 0 ? 0x0e7f78 : 0xb8402c; for (const z of [-8.5, 8.5]) { g.box(0, k * 17, 0.06, z, 8.4, 0.18, 0.24, 0x8f6038, { r: 0.03 }); for (const x of [13.2, 17, 20.8]) { const q = z * 1.043; g.cyl(0, k * x, -3.6, q, 0.24, 0.26, 7.4, 0x6b4a3a, { c2: 0x3f2f38 }); g.cyl(0, k * x, 0.22, q, 0.2, 0.24, 0.5, 0x4a3f52); g.sph(0, k * x, 0.5, q, 0.24, 0.12, 0.24, 0xffcf33); } }
      g.box(0, k * 21.1, 0.06, 0, 0.24, 0.18, 17, 0x8f6038, { r: 0.03 }); LAN(g, k * 20.7, 0, 8.0, 0xffe0a0); LAN(g, k * 20.7, 0, -8.0, 0xffe0a0); LAN(g, k * 8.6, 0, -12.7, 0xffe0a0);
      g.box(0, k * 15.2, 0.82, -3.4, 3.46, 1.62, 1.66, c, { r: 0.04, c2 }); for (let i = 0; i < 7; i++) for (const z of [-0.84, 0.84]) g.box(0, k * 15.2 - 1.4 + i * 0.467, 0.82, -3.4 + z, 0.14, 1.3, 0.06, c2, { r: 0.01 });
      g.cyl(0, k * 18.4, 0.015, 0, 1.75, 1.75, 0.03, c2, { seg: 28 }); g.cyl(0, k * 18.4, 0.025, 0, 1.45, 1.45, 0.03, 0xfff3dc, { seg: 28 }); g.tor(0, k * 18.4, 0.05, 0, 1.0, 0.05, c, { rot: [90, 0, 0] }); flagpole(g, k * 20.6, 0, -5.8, c, 2.8);
      // 捲起的纜繩
      for (let i = 0; i < 3; i++) g.tor(0, k * 13.4, 0.08 + i * 0.1, -7.6, 0.42 - i * 0.05, 0.07, 0xd9b98a, { rot: [90, 0, 0] });
    }
    for (const x of [-7.6, -2.6, 2.6, 7.6]) g.cyl(0, x, -3.4, -12.6, 0.22, 0.28, 6.6, 0x6b4a3a, { c2: 0x3f2f38 }); g.box(0, 0, 0.06, -13.05, 18, 0.18, 0.24, 0x8f6038, { r: 0.03 });
    // 北側魚市招牌與帆船、遠處燈塔
    const boat = (x, y, z, s, c, ry) => { g.push(x, y, z, ry, s); g.sph(0, 0, 0, 0, 2.6, 0.9, 1.1, 0xb5753f, { c2: 0x6b4a3a, seg: 16 }); g.box(0, 0, 0.42, 0, 4.2, 0.16, 1.5, 0xd99a55, { r: 0.05 }); g.cyl(0, 0, 2.6, 0, 0.09, 0.12, 4.6, 0x6b4a3a); g.tri(0, 0, 0, 0, [[0.15, 4.7, 0, 0.15, 0.9, 0, 2.3, 1.1, 0.2], [0.15, 4.7, 0, 2.3, 1.1, 0.2, 0.15, 0.9, 0], [-0.15, 4.2, 0, -1.8, 1.1, 0.2, -0.15, 0.9, 0], [-0.15, 4.2, 0, -0.15, 0.9, 0, -1.8, 1.1, 0.2]], c); g.pop(); };
    boat(-12, -2.6, -17, 1.2, 0xfff3dc, 20); boat(13, -3.4, -18, 1.3, 0xff8a6a, -15); boat(-26, -5, 8, 1.1, 0xffd98a, 60); boat(3, -6.4, 17.5, 1.0, 0x9fe3f5, 8);
    this.isle(g, 2, -6, -25, 3.6, 0x7ccb52, 0x8a7a6a, 0x5a5470, 5); g.lathe(0, 2, -5.8, -25, [[1.4, 0], [1.1, 3], [0.9, 6.6], [1.2, 6.8], [1.2, 7.1]], 0xfff3dc, { c2: 0xe6cfa5, seg: 14 }); for (const y of [-4.4, -2]) g.cyl(0, 2, y, -25, 1.2, 1.3, 0.9, 0xff5a4e, { seg: 14 }); g.cyl(0, 2, 1.8, -25, 0.7, 0.7, 1.1, 0xffe9a8, { glow: 1, seg: 12 }); g.cone(0, 2, 2.8, -25, 1.1, 1.0, 0xe2584a, { seg: 14 });
    this.sign(0, 2.6, -13.11, 4.4, 1.2, SF.T('WHALEBACK', '鯨背港'), 0x1cc7b6, 0xfff3dc); for (const x of [-1.9, 1.9]) g.cyl(0, x, 1.2, -13.2, 0.07, 0.07, 2.6, 0x6b4a3a);
    this.clouds([[-20, -12, 10, 3.8], [22, -12, 11, 3.6], [0, -12, 14, 3.8], [-30, -9, -12, 4.4], [28, -11, -12, 4], [-9, -13, -17, 3.6]], 0xfff6ea);
  };

  const up0 = SV.update; SV.update = function (dt, a, viewer) {
    up0.call(this, dt, a, viewer); const st = this.w.st, t = this.t;
    // 吊橋：收起前抖動，收起時向下轉開
    if (this.dr) for (const [s, q] of this.dr) { q.userData.k = U.damp(q.userData.k || 0, s.on ? 0 : 1, 6, dt); const k = q.userData.k, sd = Math.sign(s.x); q.visible = true; const an = k * 1.5, h = 0.34, e = s.hw - 0.25; q.rotation.z = sd * an; q.position.x = s.x + sd * (e - e * Math.cos(an) - h * Math.sin(an)); q.position.y = s.y1 - h + h * Math.cos(an) - e * Math.sin(an) + (st.drawT > 0.3 ? Math.sin(t * 60 + sd) * 0.025 : 0); /* 繞著靠岸那側的下緣轉，不會切進兩邊的地面 */ }
  };
})();
