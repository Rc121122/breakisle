#!/usr/bin/env node
// 設計檔與程式的橋：從 src/ 讀出真正的數值，寫進 design/ 每個檔案的「自動」區塊，並畫出地圖俯視圖。
// node tools/design.js          重新產生（改完數值之後跑）
// node tools/design.js --check  只檢查，設計檔和程式對不上就回報並以 1 結束（GitHub 上會自動跑）
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, 'design'), CHECK = process.argv.includes('--check');
const SF = require('./load')(), zh = (l) => (SF.lang = 'zh', String(l)), en = (l) => { SF.lang = 'en'; const s = String(l); SF.lang = 'zh'; return s; }; SF.lang = 'zh';
const n1 = (v) => String(Math.round(v * 10) / 10), n2 = (v) => String(Math.round(v * 100) / 100), sec = (f) => n2(f / 60) + ' 秒', table = (h, R) => ['| ' + h.join(' | ') + ' |', '|' + h.map(() => ' --- ').join('|') + '|', ...R.map((r) => '| ' + r.join(' | ') + ' |')].join('\n');
let bad = 0, wrote = 0;
// 圖檔可能被加上來源標記（metadata），比對時略過，也不去動它
const bare = (t) => t.replace(/<metadata>[\s\S]*?<\/metadata>\s*/g, '').replace(/ xmlns:c2pa="[^"]*"/g, '').trim();
const put = (f, text) => { const p = path.join(OUT, f), old = fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : null; if (old !== null && bare(old) === bare(text)) return; if (CHECK) { console.log('對不上：design/' + f); bad++; return; } fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, text); wrote++; console.log('更新 design/' + f); };
// 只換掉標記中間的內容，人寫的部分原封不動
const fill = (f, key, body, make) => { const p = path.join(OUT, f), a = `<!-- auto:${key} -->`, b = `<!-- /auto:${key} -->`; let t = fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : make; if (!t) return; const i = t.indexOf(a), j = t.indexOf(b); if (i < 0 || j < 0) { console.log(`design/${f} 少了標記 ${a}`); bad++; return; } put(f, t.slice(0, i + a.length) + '\n' + body + '\n' + t.slice(j)); };

/* ---------- 角色 ---------- */
const MV = { a1: '普攻 1', a2: '普攻 2', a3: '普攻 3', a4: '普攻 4', a5: '普攻 5', aa: '空中普攻', gu: '起身反擊', sk: '地面技能', as: '空中技能', ul: '必殺' };
const ff = SF.MULTI.ffa;
for (const d of SF.ROSTER) {
  const P = SF.POW[d.id], F = ff[d.id] || [1, 1];
  const base = table(['項目', '數值', '程式位置'], [
    ['體力（實際）', String(Math.round(d.hp / P[1])), '`hp` 除以 `SF.POW` 承傷'], ['移動速度', d.spd + ' 公尺/秒', '`spd`'], ['體重（越大越難打飛）', String(d.weight), '`weight`'], ['跳躍初速', String(d.jump), '`jump`'],
    ['普攻段數', String(d.n), '`n`'], ['地面技能冷卻', sec(d.cdS), '`cdS`'], ['空中技能冷卻', sec(d.cdA), '`cdA`'],
    ['傷害倍率', `一般 ${P[0]}，多人再乘 ${F[0]}`, '`SF.POW`、`SF.MULTI`'], ['承傷倍率', `一般 ${P[1]}，多人再乘 ${F[1]}`, '同上']]);
  const rows = []; for (const k of Object.keys(MV)) { const m = d.m[k]; if (!m) continue; const H = m.hits || [], h = H[0]; const dmg = H.reduce((a, q) => a + (q.dmg || 0), 0), ls = m.landShock, notes = []; if (m.root) notes.push('站定'); if (m.armor) notes.push('防擊退'); if (m.inv) notes.push(`無敵 ${sec(m.inv[1])}`); if (m.shield) notes.push(`舉盾 ${sec(m.shield[1] - m.shield[0])}`); if (m.float) notes.push('滯空'); if (m.fin) notes.push('打完停頓'); if (ls) notes.push(`落地震波 ${Math.round(ls.dmg * P[0])}，半徑 ${ls.r}`); if (m.ev || m.tick) notes.push('有特殊效果，見程式'); if (m.line) notes.push(`射程 ${m.line[1]}`);
    rows.push([MV[k], h ? sec(h.f0) : m.line ? sec(m.line[0]) : '', h ? (h.R ? n1(h.R) : n1(h.x + h.r)) : '', h && h.arc ? h.arc + '°' : '', dmg ? String(Math.round(dmg * P[0])) : '', h ? n1(h.kb) : '', h ? (h.ang < 0 ? `往下 ${-h.ang}°` : h.ang + '°') : '', sec(m.dur), notes.join('、')]); }
  const mv = table(['招式', '出手', '距離', '角度範圍', '傷害', '擊退', '打飛方向', '總長', '備註'], rows);
  const make = `# ${zh(d.name)} ${en(d.name)}（\`${d.id}\`）\n\n<!-- auto:stats -->\n<!-- /auto:stats -->\n`;
  fill(`character/${d.id}.md`, 'stats', `<!-- 這一段由 tools/design.js 從 src/ 產生，手改會被蓋掉 -->\n\n### 基本數值\n\n${base}\n\n### 招式\n\n${mv}\n\n傷害已乘上一般倍率，尚未算對手的承傷。\n\n- 地面技能「${zh(d.sk[0])}」：${zh(d.sk[1])}\n- 空中技能「${zh(d.as[0])}」：${zh(d.as[1])}\n- 必殺「${zh(d.ul[0])}」：${zh(d.ul[1])}\n`, make);
}

/* ---------- 場景 ---------- */
const COL = { grass: '#8bc96a', rock: '#a7adb8', stone: '#b0a8c0', path: '#d8b57c', metal: '#8a8ca6', grate: '#6d6f86', lava: '#ff6a2c', plate: '#d99a4a', belt: '#4a4860', snow: '#e8f2f9', ice: '#a5dcf4', asphalt: '#6a6690', roof: '#c4574a', wood: '#c08e5a', awning: '#ff8f7a', tile: '#e4d5b0', gold: '#d6a94e', rune: '#6f86a8', whale: '#6f9fc0', none: '#6a5a4a', tatami: '#c2bc72', plank: '#a8794f', sandstone: '#dcb27a', sand: '#efd193', marble: '#e4deee', carpet: '#b53a4a', carnival: '#e8b0b0', tilefloor: '#c4d0cd', gravel: '#77707c', rooftop: '#7b89a8', cobble: '#b0a295', bark: '#8f6a48', treering: '#e2bd86', forest: '#54805a', carpet2: '#66508f', leaf: '#c57a3c', toy: '#cfe0c4', moon: '#aeb2c8', hull: '#c2cbdc', solar: '#3f68b8', cloudtile: '#d4c8ec' };
const TAG = { crate: '木箱', hay: '乾草捲', crystal: '水晶（反彈子彈）', pillar: '石柱', stall: '攤車', boulder: '巨石', mound: '雪丘', pipe: '煙囪', mill: '風車', rampart: '城牆', cargo: '貨櫃', barnacle: '大藤壺', tile: '冰磚', draw: '吊橋', rope: '繩橋', raft: '木筏', mv: '移動浮台', piston: '升降鍛台', deck: '高台', tram: '電車', plank: '棧道', awning: '遮雨棚', column: '石柱', planter: '花架', luggage: '行李', books: '書堆', snowman: '雪人', house: '房子', mesa: '高台', belt: '輸送帶', tramp: '彈跳床', stagebox: '小舞台', horse: '木馬', lift: '升降台', spin: '旋轉地板' };
const LOOKN = { beam: '木柱', obelisk: '方尖碑', parapet: '矮牆', banner: '旗杆', statue: '雕像', urn: '花瓶', hedge: '樹籬', fountain: '噴泉', topiary: '造型樹', fence: '欄杆', balustrade: '欄杆', bed: '花床', pot: '大花盆', glass: '玻璃牆', train: '列車', pylon: '月台柱', kiosk: '販賣亭', bench: '長椅', mesh: '圍欄', tilewall: '月台牆', barrier: '路障圍欄', bus: '公車', vent: '通風口', car: '車子', stonewall: '石牆', wagon: '貨車廂', boulder: '巨石', citywall: '城牆', mushroom: '大香菇', trunk: '大樹', log: '倒木', shelf: '書架', desk: '書桌', lighthouse: '燈塔', buoy: '浮標', block: '積木', press: '壓印機', chimney: '煙囪', balloon: '氣球柱', dome: '圓頂小屋', antenna: '天線', lamp: '星燈' };
const svg = (s, w) => {
  const nav = s.nav || [18, 14], X = nav[0] + 1, Z = nav[1] + 1, k = 18, W = X * 2 * k, H = Z * 2 * k, px = (v) => ((v + X) * k).toFixed(1), pz = (v) => ((v + Z) * k).toFixed(1), o = [];
  o.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" font-family="sans-serif" font-size="13" font-weight="700"><rect width="${W}" height="${H}" fill="#232038"/>`);
  for (const q of w.ter.solids.filter((q) => q.x > -50).sort((a, b) => a.y1 - b.y1)) { const c = COL[q.surf] || '#999', st = `fill="${c}" stroke="#1f1430" stroke-width="${q.hp ? 2.4 : 1.2}"${q.hp ? ' stroke-dasharray="4 2"' : ''}`; if (q.kind === 'cyl') o.push(`<circle cx="${px(q.x)}" cy="${pz(q.z)}" r="${(q.r * k).toFixed(1)}" ${st}/>`); else if (q.kind === 'ring') o.push(`<circle cx="${px(q.x)}" cy="${pz(q.z)}" r="${(((q.r + q.ri) / 2) * k).toFixed(1)}" fill="none" stroke="${c}" stroke-width="${((q.r - q.ri) * k).toFixed(1)}"/>`); else if (q.kind === 'hex') { const P = [0, 1, 2, 3, 4, 5].map((i) => `${px(q.x + Math.sin((i * Math.PI) / 3) * q.r * 1.1547)},${pz(q.z + Math.cos((i * Math.PI) / 3) * q.r * 1.1547)}`); o.push(`<polygon points="${P.join(' ')}" ${st}/>`); } else o.push(`<rect x="${(-q.hw * k).toFixed(1)}" y="${(-q.hd * k).toFixed(1)}" width="${(q.hw * 2 * k).toFixed(1)}" height="${(q.hd * 2 * k).toFixed(1)}" transform="translate(${px(q.x)} ${pz(q.z)}) rotate(${((-q.rot * 180) / Math.PI).toFixed(1)})" ${st}/>`); }
  for (const b of s.bushes) o.push(`<circle cx="${px(b[0])}" cy="${pz(b[1])}" r="${(b[2] * k).toFixed(1)}" fill="#2f8f4a" fill-opacity=".55"/>`);
  const z = s.zone; if (z) o.push(`<circle cx="${px(z.x)}" cy="${pz(z.z)}" r="${(z.r * k).toFixed(1)}" fill="#ffffff" fill-opacity=".14" stroke="#ffffff" stroke-width="3" stroke-dasharray="9 6"/>`);
  for (const [x, zz, r] of (s.wet || { L: [] }).L) o.push(`<circle cx="${px(x)}" cy="${pz(zz)}" r="${(r * k).toFixed(1)}" fill="${s.wet.kind === 'puddle' ? '#6fc4e0' : '#c89a5c'}" fill-opacity=".7"/>`);
  for (const [x, zz] of s.drops || []) o.push(`<circle cx="${px(x)}" cy="${pz(zz)}" r="${k}" fill="none" stroke="#ff5fa2" stroke-width="4"/>`);
  for (const [a, b, c, d] of s.links || []) o.push(`<path d="M${px(a)} ${pz(b)}L${px(c)} ${pz(d)}" stroke="#ffffff" stroke-width="2.5" stroke-dasharray="5 5"/>`);
  for (const p of w.pads) o.push(`<circle cx="${px(p.x)}" cy="${pz(p.z)}" r="${(p.r * k).toFixed(1)}" fill="#1cc7b6" stroke="#ffcf33" stroke-width="3"/>`);
  for (const [x, zz, r] of s.ores || []) { const e = r ? 10 : 7; o.push(`<rect x="${(+px(x) - e).toFixed(1)}" y="${(+pz(zz) - e).toFixed(1)}" width="${e * 2}" height="${e * 2}" transform="rotate(45 ${px(x)} ${pz(zz)})" fill="${r ? '#ffcf33' : '#b05cff'}" stroke="#1f1430" stroke-width="2"/>`); }
  s.itemSpots.forEach(([x, zz]) => o.push(`<circle cx="${px(x)}" cy="${pz(zz)}" r="5" fill="#ff8a3d" stroke="#fff" stroke-width="1.5"/>`));
  s.spawns.forEach(([x, zz], i) => o.push(`<circle cx="${px(x)}" cy="${pz(zz)}" r="9" fill="#1f1430"/><text x="${px(x)}" y="${(+pz(zz) + 4.6).toFixed(1)}" text-anchor="middle" fill="#fff">${i + 1}</text>`));
  if (!s.for || s.for.includes('flag')) s.bases.forEach(([x, zz], i) => o.push(`<circle cx="${px(x)}" cy="${pz(zz)}" r="${(1.7 * k).toFixed(1)}" fill="none" stroke="${i ? '#ff3b3b' : '#38b6ff'}" stroke-width="5"/>`));
  o.push('</svg>\n'); return o.join('\n');
};
for (const s of SF.STAGES) {
  const w = new SF.World({ stage: s.id, mode: 'train', seed: 1, players: [] }), nav = s.nav || [18, 14]; let area = 0; for (let i = -nav[0]; i <= nav[0]; i += 0.5) for (let j = -nav[1]; j <= nav[1]; j += 0.5) if (w.ter.top(i, j) > -5) area += 0.25;
  const cnt = {}; for (const q of w.ter.solids) { const nm = LOOKN[q.look] || TAG[q.tag]; if (nm) cnt[nm] = (cnt[nm] || 0) + 1; } const pt = (L) => L.map((p) => `(${n1(p[0])}, ${n1(p[1])})`).join(' '), H = [...new Set(w.ter.solids.filter((q) => q.walk && q.surf !== 'none' && !q.hot && q.x > -50).map((q) => n1(q.kind === 'ramp' ? q.yb : q.y1)))].sort((a, b) => a - b), rest = SF.MODES.filter((m) => m.g < 3 && SF.fit(m.id, s.id)).map((m) => zh(m.name));
  const base = table(['項目', '數值', '程式位置'], [
    ['適合的模式', rest.join('、'), '`for`，沒寫就是共用小場景'], ['可站面積', Math.round(area) + ' 平方公尺', '`solids()`'], ...(s.for && !s.for.includes('flag') ? [] : [['基地距離', n1(SF.U.hyp(s.bases[0][0] - s.bases[1][0], s.bases[0][1] - s.bases[1][1])) + ' 公尺', '`bases`'], ]), ['地面高度', H.join('、') + ' 公尺', '`solids()` 的 `y1`'], ...(s.for ? [] : [['星核圈', `中心 (${z2(s.zone.x)}, ${z2(s.zone.z)})，半徑 ${s.zone.r}，直徑約 ${n1((s.zone.r * 2) / 0.96)} 個角色寬`, '`zone`']]),
    ...(s.for && !s.for.includes('royale') ? [] : [['毒圈起始半徑', String(s.ring || 19), '`ring`']]), ['出生點', pt(s.spawns), '`spawns`，順序就是玩家順序'], ['道具落點', pt(s.itemSpots), '`itemSpots`'], ...(s.for && !s.for.includes('royale') ? [] : [['礦石', `${s.ores.length} 塊，其中富礦 ${s.ores.filter((o) => o[2]).length} 塊，全部挖完共 ${s.ores.reduce((a, o) => a + (o[2] ? 5 : 3), 0)} 顆`, '`ores`，第三個數字 1 是富礦']]), ...(s.drops ? [['禮物落點', pt(s.drops), '`drops`']] : []), ...(s.wet ? [[s.wet.kind === 'puddle' ? '水窪' : '舊木板', String(s.wet.L.length), '`wet`']] : []), ['彈跳台', String(w.pads.length), '`pads()`'], ['草叢', String(s.bushes.length), '`bushes`'], ['物件', Object.entries(cnt).map(([a, b]) => `${a} ${b}`).join('、') || '無', '`solids()` 的 `tag`']]);
  put(`level/map/${s.id}.svg`, svg(s, w));
  fill(`level/${s.id}.md`, 'stats', `<!-- 這一段由 tools/design.js 從 src/ 產生，手改會被蓋掉 -->\n\n![俯視圖](map/${s.id}.svg)\n\n白色虛線是星核圈，藍圈和紅圈是搶旗基地，數字是出生點，紫色和金色菱形是礦石與富礦，橘點是道具，綠圓是彈跳台，粉紅圈是禮物落點，白色虛線直線是跳得過去的缺口，虛線邊框的物件打得破。上方是北（z 為負），單位是公尺。\n\n${base}\n`, `# ${zh(s.name)} ${en(s.name)}（\`${s.id}\`）\n\n<!-- auto:stats -->\n<!-- /auto:stats -->\n`);
}
function z2(v) { return n1(v); }

/* ---------- 總表 ---------- */
fill('README.md', 'list', '### 角色\n\n' + table(['檔案', '角色', '專長', '一句話'], SF.ROSTER.map((d) => [`[${d.id}.md](character/${d.id}.md)`, `${zh(d.name)} ${en(d.name)}`, zh(d.role), zh(d.pro)])) + '\n\n### 場景\n\n' + table(['檔案', '場景', '機關', '適合'], SF.STAGES.map((s) => [`[${s.id}.md](level/${s.id}.md)`, `${zh(s.name)} ${en(s.name)}`, zh(s.sub), s.for ? s.for.map((m) => zh(SF.mode(m).name)).join('、') : '四人亂鬥、隨機亂鬥、星核爭奪'])));
if (CHECK) console.log(bad ? `有 ${bad} 處對不上，請跑 node tools/design.js 再一起提交` : '設計檔和程式一致'); else console.log(wrote ? '完成' : '沒有變動'); process.exit(bad ? 1 : 0);
