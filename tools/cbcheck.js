// 色盲配色檢查：用色覺模擬矩陣（Machado 2009，完全缺失）算出三種陣營色在各種色盲眼中的差距
// 用法：node tools/cbcheck.js；距離用 OKLab（×100），10 以上一眼分得出來
const M = { normal: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], protan: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]], deutan: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]], tritan: [[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.3039]] };
const lin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), rgb = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255].map((v) => lin(v / 255));
const see = (h, k) => M[k].map((r) => Math.min(1, Math.max(0, r[0] * rgb(h)[0] + r[1] * rgb(h)[1] + r[2] * rgb(h)[2])));
const lab = ([r, g, b]) => { const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b); return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s]; };
const dist = (a, b, k) => { const p = lab(see(a, k)), q = lab(see(b, k)); return 100 * Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); };
module.exports = { M, dist, see, lab };
if (require.main === module) {
  const P = process.env.CAND ? JSON.parse(process.env.CAND) : (globalThis.SF = {}, eval(require('fs').readFileSync(require('path').join(__dirname, '../src/14y-tone.js'), 'utf8')), SF.TONES); let bad = 0;
  for (const [n, c, ks] of Object.entries(P).map(([n, p]) => [n, p.bar, p.eyes])) for (const k of Object.keys(M)) { const [a, b, d] = [dist(c[0], c[1], k), dist(c[0], c[2], k), dist(c[1], c[2], k)], need = ks.includes(k); const ok = Math.min(a, b, d) >= 15; if (need && !ok) bad++; console.log(need ? (ok ? 'ok  ' : 'BAD ') : '    ', n.padEnd(5), k.padEnd(7), '自己和隊友', a.toFixed(0), '自己和敵人', b.toFixed(0), '隊友和敵人', d.toFixed(0)); }
  console.log(bad ? `${bad} 項不夠清楚` : '都分得出來'); process.exit(bad ? 1 : 0);
}
