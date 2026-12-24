// 共用數學與工具
(function () {
  const SF = (globalThis.SF = globalThis.SF || {});
  const U = (SF.U = {});
  // 自己算的三角函數：只用加減乘除與開根號，任何瀏覽器算出來每一位都一樣，連線對戰才不會越差越多
  const M = (SF.M = {}), P2A = 1.57079632673412561417, P2B = 6.07710050650619224932e-11;
  const ks = (x) => { const z = x * x; return x + x * z * (-0.16666666666666632 + z * (0.00833333333332249 + z * (-0.0001984126982985795 + z * (2.7557313707070068e-6 + z * (-2.5050760253406863e-8 + z * 1.58969099521155e-10))))); };
  const kc = (x) => { const z = x * x; return 1 - 0.5 * z + z * z * (0.0416666666666666 + z * (-0.001388888888887411 + z * (2.480158728947673e-5 + z * (-2.7557314351390663e-7 + z * (2.087572321298175e-9 + z * -1.1359647557788195e-11))))); };
  M.sin = (x) => { const n = Math.floor(x * 0.6366197723675814 + 0.5), r = x - n * P2A - n * P2B, q = n & 3; return q === 0 ? ks(r) : q === 1 ? kc(r) : q === 2 ? -ks(r) : -kc(r); };
  M.cos = (x) => { const n = Math.floor(x * 0.6366197723675814 + 0.5), r = x - n * P2A - n * P2B, q = n & 3; return q === 0 ? kc(r) : q === 1 ? -ks(r) : q === 2 ? -kc(r) : ks(r); };
  const at = (x) => { let b = 0; if (x > 2.414213562373095) { b = 1.5707963267948966; x = -1 / x; } else if (x > 0.41421356237309503) { b = 0.7853981633974483; x = (x - 1) / (x + 1); } const z = x * x; return b + x + x * z * (-0.3333333333333293 + z * (0.19999999999876483 + z * (-0.14285714272503466 + z * (0.11111110405462356 + z * (-0.09090887133436507 + z * (0.0769187620504483 + z * (-0.06661073137387531 + z * (0.058335701337905735 + z * (-0.049768779946159324 + z * (0.036531572744216916 + z * -0.016285820115365782)))))))))); };
  M.atan2 = (y, x) => { if (y === 0) return x >= 0 ? 0 : Math.PI; if (x === 0) return y > 0 ? Math.PI / 2 : -Math.PI / 2; const a = at(Math.abs(y / x)), r = x < 0 ? Math.PI - a : a; return y < 0 ? -r : r; };
  M.asin = (x) => M.atan2(x, Math.sqrt(1 - x * x));
  // x 的 0.85 次方（只給體重用），用牛頓法算 x^17 的 20 次方根
  M.p85 = (x) => { let t = 1; for (let i = 0; i < 17; i++) t *= x; let y = 1 + (x - 1) * 0.85; for (let i = 0; i < 24; i++) { let q = 1; for (let j = 0; j < 19; j++) q *= y; y = (19 * y + t / q) / 20; } return y; };
  U.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  U.sat = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  U.lerp = (a, b, t) => a + (b - a) * t;
  U.damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
  U.hyp = (x, z) => Math.sqrt(x * x + z * z);
  U.wrap = (a) => {
    a = (a + Math.PI) % (Math.PI * 2);
    return a < 0 ? a + Math.PI : a - Math.PI;
  };
  U.turn = (a, b, max) => {
    const d = U.wrap(b - a);
    return Math.abs(d) <= max ? b : a + Math.sign(d) * max;
  };
  U.smooth = (t) => t * t * (3 - 2 * t);
  U.easeOut = (t) => 1 - (1 - t) * (1 - t) * (1 - t);
  U.easeIn = (t) => t * t * t;
  U.back = (t) => 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2);
  // 可重現的亂數，讓電腦對戰測試能重跑
  U.rng = (seed) => {
    let s = seed >>> 0 || 1;
    const r = () => {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    r.range = (a, b) => a + (b - a) * r();
    r.int = (n) => Math.floor(r() * n);
    r.pick = (a) => a[Math.floor(r() * a.length)];
    return r;
  };
  U.shuffle = (a, r) => {
    a = a.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  U.hex = (c) => '#' + ('000000' + c.toString(16)).slice(-6);
  U.mix = (a, b, t) => {
    const f = (s) => Math.round(U.lerp((a >> s) & 255, (b >> s) & 255, t));
    return (f(16) << 16) | (f(8) << 8) | f(0);
  };
})();
// 語言：英文為主、繁體中文為輔。L 給資料用（畫出來那一刻才決定語言），T 給畫面程式用
SF.lang = 'en';
SF.T = (en, zh) => (SF.lang === 'zh' ? zh : en);
SF.L = (en, zh) => ({ en, zh, toString() { return SF.lang === 'zh' ? zh : en; } });
