// 各模式的專屬地圖（純邏輯，外觀在 13y-mapview.js，規劃在 design/level/plan.md）
// for 列出這張地圖給哪些模式用；沒寫 for 的小場景由亂鬥、隨機亂鬥、星核爭奪共用
// nav 是電腦尋路的範圍；links 是電腦會跳過去的缺口 [x1, z1, x2, z2]；wet 是暗黑森林裡跑過會露出行蹤的地方；drops 是禮物會落下的位置
(function () {
  const { U } = SF, lo = SF.L, S = SF.STAGES, { cyl, box, ramp, pad } = SF.shape, PI = Math.PI, sin = SF.M.sin, cos = SF.M.cos, r2 = (n) => Math.round(n * 100) / 100;
  // 牆與柱：不能站上去。look 決定長相；vh 是看得到的高度，比碰撞高度矮的是護欄，用來擋住被打飛的人
  const wall = (x, z, hw, hd, y0, h, look, o) => box(x, z, hw, hd, y0 + h, Object.assign({ y0: y0 - 0.3, surf: 'none', walk: false, tag: 'wall', look, base: y0 }, o));
  const post = (x, z, r, y0, h, look, o) => cyl(x, z, r, y0 + h, Object.assign({ y0: y0 - 0.3, surf: 'none', walk: false, tag: 'post', look, base: y0 }, o));
  const rail = (x, z, hw, hd, y0, look, o) => wall(x, z, hw, hd, y0, 3.4, look, Object.assign({ vh: 0.9, tag: 'rail' }, o));
  // 可以站上去的矮障礙
  const low = (x, z, hw, hd, y0, h, look, o) => box(x, z, hw, hd, y0 + h, Object.assign({ y0: y0 - 0.2, surf: 'none', tag: 'low', look, base: y0 }, o));
  const rock = (x, z, r, y0, h, look, o) => cyl(x, z, r, y0 + h, Object.assign({ y0: y0 - 0.4, surf: 'none', tag: 'low', look, base: y0 }, o));
  const crate = (x, z, y0, o) => box(x, z, 0.7, 0.7, y0 + 1.35, Object.assign({ surf: 'none', y0, hp: 120, tag: 'crate', drop: 0.35 }, o));
  const brk = (tag, x, z, hw, hd, y0, h, hp, o) => box(x, z, hw, hd, y0 + h, Object.assign({ surf: 'none', y0, hp, tag, drop: 0.2, walk: false }, o));
  const K = [-1, 1], four = (x, z) => [[-x, z], [x, -z], [-x, -z], [x, z]], polar = (r, a) => [r2(sin(a) * r), r2(cos(a) * r)], ring = (n, r, a0) => Array.from({ length: n }, (_, i) => polar(r, (a0 || 0) + (i * 2 * PI) / n));
  const add = (o) => S.push(Object.assign({ killY: -9, ext: 16, bushes: [], itemSpots: [], pads: () => [], update() {} }, o));

  /* ==================== 一對一決鬥：左右對稱、沒有機關、沒有草叢，只比功夫 ==================== */
  add({
    id: 'dojo', for: ['duel'], name: lo('Moonview Dojo', '望月道場'), sub: lo('Flat and fair', '平坦公平'), color: 0x7aa35a, nav: [11, 9],
    desc: lo('A flat mat with a narrow step around it. Four posts catch you, everything between them is open air.', '一塊平坦的榻榻米，外面一圈矮緣廊。四根柱子能接住你，柱子之間就是懸空。'),
    spawns: [[-4.2, 0], [4.2, 0], [0, -3.6], [0, 3.6]], itemSpots: [[0, 0], [0, 4], [0, -4]],
    solids() { const L = [box(0, 0, 7.4, 5.4, 0, { surf: 'tatami', y0: -1.4 }), box(0, 0, 9.2, 7.0, -0.35, { surf: 'plank', ledge: true, y0: -1.6 })]; for (const [x, z] of four(6.2, 4.4)) L.push(post(x, z, 0.4, 0, 3.0, 'beam')); return L; },
  });
  add({
    id: 'span', for: ['duel'], name: lo('Skyline Span', '天空長橋'), sub: lo('One long line', '一條直線'), color: 0x5aa8c8, nav: [16, 6],
    desc: lo('A long bridge with an arch in the middle. Push along it and you have room, push sideways and it is over.', '一座中間拱起的長橋。往前後推還有退路，往兩側推就直接出局。'),
    spawns: [[-9.6, 0], [9.6, 0], [-11.6, 1.4], [11.6, -1.4]], itemSpots: [[0, 0], [-7, 0], [7, 0]],
    solids() { const L = [box(0, 0, 2.7, 2.7, 1.1, { surf: 'stone', ledge: true, y0: -0.9 })]; for (const k of K) L.push(cyl(k * 11.2, 0, 3.9, 0, { surf: 'stone', ledge: true, y0: -2 }), box(k * 7.2, 0, 1.6, 2.7, 0, { surf: 'stone', ledge: true, y0: -0.9 }), ramp(k * 4.2, 0, 2.7, 1.55, (-k * PI) / 2, 0, 1.1, { surf: 'path', y0: -0.9 }), post(k * 14.2, 0, 0.5, 0, 2.6, 'obelisk'), wall(k * 7.2, -2.48, 1.5, 0.22, 0, 1.0, 'parapet'), wall(k * 7.2, 2.48, 1.5, 0.22, 0, 1.0, 'parapet')); return L; },
  });
  add({
    id: 'pit', for: ['duel'], name: lo('Sunken Ring', '沉沙鬥場'), sub: lo('High rim, safe pit', '外高內低'), color: 0xd9a05a, nav: [11, 10],
    desc: lo('Nobody falls out of the pit, but whoever stands on the rim hits first. Take the rim, or drag them down.', '坑底不會出界，但站在外圈的人先出手。搶下外圈，或把對手拖下來。'),
    spawns: [[-6.6, 0], [6.6, 0], [0, -2.4], [0, 2.4]], itemSpots: [[0, 0], [0, 6.6], [0, -6.6]],
    solids() { const L = [{ kind: 'ring', x: 0, z: 0, r: 8.6, ri: 4.8, y0: -3, y1: 0, surf: 'sandstone', ledge: true }, cyl(0, 0, 5.0, -1.3, { surf: 'sand', y0: -3.4 })]; for (const k of K) L.push(ramp(k * 3.7, 0, 1.4, 1.6, (k * PI) / 2, -1.3, 0, { surf: 'sandstone', y0: -2 }), crate(0, k * 6.8, 0)); for (const [x, z] of four(5.4, 5.4)) L.push(post(x, z, 0.45, 0, 2.8, 'banner')); return L; },
  });

  /* ==================== 國王模式：中央好守但至少四條路能上，外圈是完整的環，國王隨時會被夾擊 ==================== */
  add({
    id: 'throne', for: ['king'], name: lo('Crownstep Palace', '王座階梯'), sub: lo('Three tiers', '三層王座'), color: 0xd8b14a, nav: [14, 12],
    desc: lo('The throne sees everything, and everyone sees the throne. Four stairs and two springs lead up.', '王座看得到所有人，所有人也看得到王座。四道階梯加兩個彈跳台都能攻上去。'),
    spawns: [[-10.4, 7.4], [10.4, 7.4], [-10.4, -7.6], [10.4, -7.6], [0, 8.8], [0, -8.9]], itemSpots: [[-10.8, 0], [10.8, 0], [0, 8.8], [-6, -8.6], [6, -8.6]], bushes: [[-11.6, 3.6, 1.2], [11.6, 3.6, 1.2]],
    solids() {
      const L = [box(0, 0, 13, 10.4, 0, { surf: 'marble', ledge: true }), box(0, -0.8, 6.6, 5.0, 1.1, { surf: 'carpet', y0: -0.4 }), cyl(0, -1.6, 2.7, 2.2, { surf: 'gold', y0: 0.6 }), ramp(0, 5.8, 2.0, 1.65, PI, 0, 1.1, { surf: 'marble' }), ramp(0, -7.4, 1.8, 1.65, 0, 0, 1.1, { surf: 'marble' }), ramp(0, 2.0, 1.4, 1.1, PI, 1.1, 2.2, { surf: 'carpet', y0: 0.6 })];
      for (const k of K) L.push(ramp(k * 8.2, -0.8, 1.8, 1.65, (-k * PI) / 2, 0, 1.1, { surf: 'marble' }), post(k * 11.4, -8.8, 0.8, 0, 2.6, 'statue'), post(k * 11.4, 8.6, 0.6, 0, 1.6, 'urn'), box(k * 5.6, 3.2, 0.5, 0.5, 2.9, { surf: 'none', y0: 1.1, hp: 170, tag: 'column' }), box(k * 5.6, -4.8, 0.5, 0.5, 2.9, { surf: 'none', y0: 1.1, hp: 170, tag: 'column' }), crate(k * 9.6, 5.0, 0), rail(k * 8.6, -10.2, 4.0, 0.2, 0, 'balustrade'), rail(k * 12.8, -6.6, 0.2, 3.6, 0, 'balustrade'), rail(k * 9.4, 10.2, 3.2, 0.2, 0, 'balustrade'), rail(k * 12.8, 7.6, 0.2, 2.6, 0, 'balustrade'));
      return L;
    },
    pads: () => [pad(-9.4, -4.9, -1.4, -2.0, 2.2, 16.5), pad(9.4, -4.9, 1.4, -2.0, 2.2, 16.5)],
  });
  add({
    id: 'garden', for: ['king'], name: lo('Royal Hedges', '樹籬王庭'), sub: lo('Four gates', '四個出入口'), color: 0x58a860, nav: [14, 12],
    desc: lo('A court inside a pinwheel of hedges. The king can hold it, but four gates mean four backs to watch.', '樹籬圍成風車形的中庭。國王守得住，但四個入口代表四個方向都要顧。'),
    spawns: [[-11.4, 8], [11.4, -8], [-11.4, -8], [11.4, 8], [0, 8.4], [0, -8.4]], itemSpots: [[0, 7.6], [0, -7.6], [-8.4, 0], [8.4, 0], [0, 0]], bushes: [[-12, 4.6, 1.3], [12, -4.6, 1.3], [-4.8, -8.8, 1.3], [4.8, 8.8, 1.3]],
    solids() {
      const L = [box(0, 0, 13.4, 10.4, 0, { surf: 'grass', ledge: true }), cyl(0, 0, 2.4, 0.4, { surf: 'gold', y0: -0.4 })], h = 1.7;
      L.push(wall(-1.3, -4.8, 3.5, 0.45, 0, h, 'hedge'), wall(1.3, 4.8, 3.5, 0.45, 0, h, 'hedge'), wall(4.8, -1.3, 0.45, 3.05, 0, h, 'hedge'), wall(-4.8, 1.3, 0.45, 3.05, 0, h, 'hedge'));
      for (const k of K) L.push(wall(k * 9.6, k * 3.4, 0.45, 2.0, 0, h, 'hedge'), wall(k * 8.6, k * -7.2, 2.0, 0.45, 0, h, 'hedge'), rock(k * 9.0, k * -2.6, 1.2, 0, 0.9, 'fountain'), brk('planter', k * 3.4, k * -4.8, 1.0, 0.4, 0, 1.1, 150), post(k * 12.2, k * 9.2, 0.6, 0, 1.6, 'topiary'), post(k * 12.2, k * -9.2, 0.6, 0, 1.6, 'topiary'), rail(k * 7.4, 10.2, 3.8, 0.2, 0, 'fence'), rail(k * 7.4, -10.2, 3.8, 0.2, 0, 'fence'), rail(k * 13.2, 0, 0.2, 5.0, 0, 'fence'));
      return L;
    },
    pads: () => [pad(-11.8, 0.4, -1.4, 0.4, 0.4, 14.5), pad(11.8, -0.4, 1.4, -0.4, 0.4, 14.5)],
  });
  add({
    id: 'carousel', for: ['king'], name: lo('Carousel Court', '旋轉王座'), sub: lo('The floor turns', '地板會轉'), color: 0xe07ab0, nav: [13, 13], always: true,
    desc: lo('The ring carries everyone around the throne, so the attack never comes from the same side twice.', '外圈地板帶著大家繞著王座轉，攻擊的方向一直在變。'),
    spawns: ring(6, 11.2, 0.3), itemSpots: ring(5, 11.0, 0.9), OM: 0.0042,
    solids() {
      const L = [cyl(0, 0, 4.0, 0.9, { surf: 'gold', y0: -2.4 }), { kind: 'ring', x: 0, z: 0, r: 9.8, ri: 3.9, y0: -1.2, y1: 0, surf: 'carnival', om: 0.0042, tag: 'spin', dyn: 1 }, { kind: 'ring', x: 0, z: 0, r: 12.6, ri: 9.7, y0: -2.2, y1: 0.12, surf: 'plank', ledge: true }];
      for (const k of K) L.push(ramp(0, k * 5.0, 1.2, 1.3, k > 0 ? PI : 0, 0, 0.9, { surf: 'carpet', y0: -0.4 }));
      for (let i = 0; i < 6; i++) { const [x, z] = polar(7.0, (i * PI) / 3); L.push(post(x, z, 0.55, 0, 1.7, 'horse', { tag: 'horse', dyn: 1, i })); }
      return L;
    },
    init(w) { w.st.horse = w.ter.solids.filter((s) => s.tag === 'horse'); this.update(w, true); },
    update(w, first) { for (const h of w.st.horse) { const a = (h.i * PI) / 3 + this.OM * w.t, x = sin(a) * 7.0, z = cos(a) * 7.0; h.vx = first ? 0 : x - h.x; h.vz = first ? 0 : z - h.z; h.x = x; h.z = z; } },
  });

  /* ==================== 感染模式：四周有護欄不會亂摔，每個房間至少兩個出口，路障打得破 ==================== */
  add({
    id: 'glass', for: ['infect'], name: lo('Overgrown Glasshouse', '失控溫室'), sub: lo('Six rooms', '六個房間'), color: 0x7ccf8a, nav: [15, 12],
    desc: lo('Six glass rooms, seven doors. Three are blocked by planters, and planters do not last.', '六間玻璃房、七扇門。其中三扇被花架擋住，但花架撐不了多久。'),
    spawns: [[-9.4, -5], [9.4, 5], [0, -6.8], [0, 6.8], [-9.4, 5], [9.4, -5]], itemSpots: [[-11.8, -8], [11.8, 8], [-11.8, 8], [11.8, -8], [0, -8.6], [0, 8.6]], bushes: [[-12.4, 2.4, 1.2], [12.4, -2.4, 1.2]],
    solids() {
      const h = 2.0, L = [box(0, 0, 14.4, 10.6, 0, { surf: 'tilefloor', y0: -1.6 }), rail(0, -10.4, 14.4, 0.25, 0, 'glass', { vh: 2.2 }), rail(0, 10.4, 14.4, 0.25, 0, 'glass'), rail(-14.2, 0, 0.25, 10.4, 0, 'glass', { vh: 1.6 }), rail(14.2, 0, 0.25, 10.4, 0, 'glass', { vh: 1.6 })];
      for (const k of K) {
        L.push(wall(k * 4.7, k * 8.5, 0.18, 1.8, 0, h, 'glass'), wall(k * 4.7, k * 2.05, 0.18, 2.05, 0, h, 'glass'), wall(k * 4.7, k * -1.5, 0.18, 1.5, 0, h, 'glass'), wall(k * 4.7, k * -7.95, 0.18, 2.35, 0, h, 'glass'));
        L.push(wall(k * 3.1, 0, 1.45, 0.18, 0, h, 'glass'), wall(k * 6.35, 0, 1.55, 0.18, 0, h, 'glass'), wall(k * 12.5, 0, 1.6, 0.18, 0, h, 'glass'));
        L.push(brk('planter', k * 4.7, k * 5.4, 0.4, 1.2, 0, 1.2, 190), low(k * 9.4, k * 7.6, 2.0, 0.6, 0, 0.8, 'bed'), low(k * 9.2, k * -8.0, 1.6, 0.6, 0, 0.8, 'bed'), rock(k * 1.6, k * -4.2, 0.8, 0, 0.8, 'pot'));
      }
      L.push(brk('planter', 0, 0, 1.5, 0.4, 0, 1.2, 190)); return L;
    },
  });
  add({
    id: 'station', for: ['infect'], name: lo('Last Train Station', '末班車站'), sub: lo('Two platforms', '雙月台'), color: 0x4f7fb0, nav: [16, 12],
    desc: lo('Two platforms with parked trains between them. Three gaps let you cross, so never run to a dead end.', '兩座月台中間停著列車，有三個缺口可以穿過去。隨時記得下一個出口在哪裡。'),
    spawns: [[-7.1, -7.8], [7.1, 7.8], [-9.6, 7.2], [9.6, -7.2], [0, -7.6], [0, 7.6]], itemSpots: [[0, 0], [-13.4, 0], [13.4, 0], [-6, -8.8], [6, 8.8]],
    solids() {
      const L = [box(0, 0, 15.4, 3.4, 0, { surf: 'gravel', y0: -1.6 }), box(0, -6.9, 15.4, 3.6, 1.0, { surf: 'tilefloor', y0: -1.6 }), box(0, 6.9, 15.4, 3.6, 1.0, { surf: 'tilefloor', y0: -1.6 })];
      L.push(rail(0, -10.4, 15.4, 0.25, 1.0, 'tilewall', { vh: 2.4 }), rail(0, 10.4, 15.4, 0.25, 1.0, 'mesh'), rail(-15.2, 0, 0.25, 10.4, 0, 'mesh', { vh: 1.8 }), rail(15.2, 0, 0.25, 10.4, 0, 'mesh', { vh: 1.8 }));
      for (const k of K) {
        L.push(wall(k * 6.9, 0, 4.4, 1.35, 0, 2.5, 'train', { k })); for (const j of K) L.push(ramp(k * 13.4, j * 2.4, 1.2, 1.5, j > 0 ? 0 : PI, 0, 1.0, { surf: 'plate', y0: -0.4 }));
        L.push(post(k * 5.6, -6.2, 0.45, 1.0, 2.8, 'pylon'), post(k * 5.6, 6.2, 0.45, 1.0, 2.8, 'pylon'), wall(k * 9.6, k * 8.0, 1.5, 0.6, 1.0, 1.9, 'kiosk', { k }), low(k * 9.6, k * -8.8, 1.8, 0.4, 1.0, 0.55, 'bench'), brk('luggage', k * 1.4, 2.3 * k, 0.9, 0.6, 0, 1.2, 150), brk('luggage', k * 12.2, k * 6.6, 0.6, 1.4, 1.0, 1.2, 170));
      }
      return L;
    },
  });
  add({
    id: 'blocks', for: ['infect'], name: lo('Sealed Quarter', '封鎖街區'), sub: lo('Roofs and alleys', '屋頂與巷弄'), color: 0x8a6fb0, nav: [17, 13],
    desc: lo('Four roofs to hold and a street loop around each one. High ground buys time, never safety.', '四座屋頂可以守，每一座都有街道繞一圈。佔高處能爭取時間，但沒有絕對安全。'),
    spawns: [[-9, 6.4], [9, -6.4], [-9, -6.4], [9, 6.4], [-3.8, 0], [3.8, 0]], itemSpots: [[0, 7], [0, -7], [-14.6, 0], [14.6, 0], [-10.6, 7.6], [10.6, -7.6]],
    solids() {
      const L = [box(0, 0, 16.2, 12.2, 0, { surf: 'asphalt', y0: -1.6 }), rail(0, -12, 16.2, 0.25, 0, 'barrier', { vh: 1.8 }), rail(0, 12, 16.2, 0.25, 0, 'barrier'), rail(-16, 0, 0.25, 12, 0, 'barrier', { vh: 1.4 }), rail(16, 0, 0.25, 12, 0, 'barrier', { vh: 1.4 }), wall(0, 0, 2.5, 0.95, 0, 2.0, 'bus')];
      for (const k of K) for (const j of K) { L.push(box(k * 9, j * 6.4, 4.0, 3.0, 1.7, { surf: 'rooftop', y0: -0.4, tag: 'house', k, j }), ramp(k * 3.2, j * 7.6, 1.1, 1.9, (k * PI) / 2, 0, 1.7, { surf: 'plate' }), low(k * 11.4, j * 5.0, 0.7, 0.6, 1.7, 0.8, 'vent')); }
      for (const k of K) L.push(low(k * 7.6, k * 1.5, 1.4, 0.75, 0, 0.9, 'car', { k }), crate(k * 5.6, k * -1.9, 0), crate(k * 14.4, k * 4.4, 0), brk('luggage', k * 6.2, k * 6.4, 0.4, 1.0, 1.7, 1.1, 160));
      return L;
    },
  });

  /* ==================== 搶旗：楓谷鐵道，左右鏡像的長條谷地，三條特性不同的路 ==================== */
  add({
    id: 'gorge', for: ['flag'], big: true, name: lo('Maplerail Gorge', '楓谷鐵道'), sub: lo('Three roads', '三條路線'), color: 0xd9702e, ring: 23, nav: [27, 12], ext: 24,
    desc: lo('High ridge, open rails, hidden trail. The ridge is quick but bare, the trail is long but nobody sees you.', '高處的山脊、開闊的鐵道、隱密的溪谷。山脊快但沒掩護，溪谷遠但沒人看得到你。'),
    zone: { x: 0, z: 0, r: 4.3, y: 0 }, bases: [[-22.4, 0], [22.4, 0]],
    spawns: [[-23.4, 4.6], [23.4, 4.6], [-23.4, -4.6], [23.4, -4.6], [-20.0, 6.8], [20.0, 6.8], [-20.0, -6.8], [20.0, -6.8]],
    itemSpots: [[0, -8.6], [0, 8.4], [0, 1.9], [-11, 1.8], [11, 1.8], [-8, -8.6], [8, -8.6]], ores: [],
    solids() {
      const L = [box(0, 0, 16.6, 3.4, 0, { surf: 'gravel', ledge: true }), box(0, -8.6, 9.6, 2.1, 1.5, { surf: 'rock', ledge: true, y0: -1.6 }), box(0, 8.4, 12.2, 2.3, -1.2, { surf: 'leaf', ledge: true, y0: -3 }), ramp(0, 4.65, 1.6, 1.5, PI, -1.2, 0, { surf: 'path', y0: -2.2 })];
      for (const k of K) {
        L.push(box(k * 20.8, 0, 4.6, 9.8, 0, { surf: 'grass', ledge: true }));
        // 山脊：兩端用坡道接回基地，中間各有一條坡道通到鐵道
        L.push(ramp(k * 11.6, -8.6, 2.1, 2.2, (-k * PI) / 2, 0, 1.5, { surf: 'path' }), box(k * 15.0, -8.6, 1.5, 2.1, 0, { surf: 'grass', ledge: true }), ramp(k * 5.4, -4.85, 1.4, 1.75, PI, 0, 1.5, { surf: 'path' }));
        // 溪谷：兩端的坡道
        L.push(ramp(k * 14.2, 8.4, 2.3, 2.2, (k * PI) / 2, -1.2, 0, { surf: 'path', y0: -2.6 }));
        // 旗子前面的石牆：直線打不到旗，拿旗的人要從兩側繞出來
        L.push(wall(k * 18.8, 0, 0.45, 2.3, 0, 1.5, 'stonewall'), wall(k * 16.9, -5.2, 0.4, 1.0, 0, 1.5, 'stonewall'), wall(k * 16.9, 5.2, 0.4, 1.0, 0, 1.5, 'stonewall'));
        // 鐵道上的掩體
        L.push(low(k * 8.2, -1.5, 2.1, 0.85, 0, 1.3, 'wagon', { k }), crate(k * 3.2, 2.2, 0), crate(k * 12.6, 1.4, 0), crate(k * 3.4, -9.8, 1.5), rock(k * 7.4, 9.4, 0.9, -1.2, 1.2, 'boulder'));
      }
      L.push(crate(0, -1.9, 0)); return L;
    },
    pads: () => [pad(-18.0, -7.4, -8.2, -8.6, 1.5, 15.5), pad(18.0, -7.4, 8.2, -8.6, 1.5, 15.5), pad(-11.0, 9.2, -19.6, 7.6, 1.2, 15.5), pad(11.0, 9.2, 19.6, 7.6, 1.2, 15.5)],
    bushes: [[-4.4, 9.4, 1.4], [4.4, 9.4, 1.4], [-10.2, 7.4, 1.3], [10.2, 7.4, 1.3], [-24, 7.6, 1.3], [24, 7.6, 1.3]],
  });

  /* ==================== 大逃殺：一張方形、一張圓形，加上原本的沉星礦坑 ==================== */
  add({
    id: 'oldtown', for: ['royale'], big: true, name: lo('Old Square Town', '四方古城'), sub: lo('Streets and roofs', '街道與屋頂'), color: 0xb98a5a, ring: 24.5, nav: [21, 20], ext: 20,
    desc: lo('A square walled town of nine blocks. Roofs see further, alleys hide more, and the plaza is where it ends.', '方形的城，九宮格街區。屋頂看得遠，巷子藏得住，最後大家都會在廣場碰面。'),
    zone: { x: 0, z: 0, r: 4.3, y: 0 }, bases: [[-15, 0], [15, 0]],
    spawns: [[-16.9, -6.4], [16.9, 6.4], [0, -16.6], [0, 16.6], [-16.9, 6.4], [16.9, -6.4]],
    itemSpots: [[-6.2, -6.2], [6.2, 6.2], [-6.2, 6.2], [6.2, -6.2], [0, 7.4], [0, -7.4], [0, 0]],
    ores: [[-17.4, -15.8], [17.4, 15.8], [-17.4, 15.8], [17.4, -15.8], [-6.4, -16.4], [6.4, 16.4], [6.4, -16.4], [-6.4, 16.4], [-17.6, 0], [17.6, 0], [-7.4, 0], [7.4, 0], [0, -4.4, 1], [-3.8, 2.4, 1], [3.8, 2.4, 1]],
    solids() {
      const L = [box(0, 0, 19.4, 18.4, 0, { surf: 'cobble', ledge: true, y0: -2 })];
      for (const k of K) {
        for (const j of K) {
          L.push(box(k * 12.2, j * 11.4, 3.4, 3.1, 1.7, { surf: 'roof', y0: -0.3, tag: 'house', k, j }), ramp(k * 12.2, j * 6.6, 1.2, 1.75, j > 0 ? 0 : PI, 0, 1.7, { surf: 'wood' }));
          L.push(wall(k * 19.1, j * 13.4, 0.35, 4.6, 0, 1.9, 'citywall'), wall(k * 13.9, j * 18.1, 5.0, 0.35, 0, 1.9, 'citywall', j > 0 ? { vh: 0.9 } : {}), crate(k * 7.2, j * 9.4, 0), box(k * 5.0, j * 4.4, 1.15, 0.75, 1.5, { surf: 'none', y0: 0, hp: 150, tag: 'stall', drop: 1 }));
        }
        L.push(box(0, k * 12.0, 3.2, 2.4, 1.7, { surf: 'roof', y0: -0.3, tag: 'house', k: 0, j: k }), box(k * 12.8, 0, 2.4, 2.8, 1.7, { surf: 'roof', y0: -0.3, tag: 'house', k, j: 0 }), ramp(k * 4.9, k * 12.0, 1.2, 1.75, (-k * PI) / 2, 0, 1.7, { surf: 'wood' }));
      }
      return L;
    },
    pads: () => [pad(-8.4, 13.6, -12.2, 10.6, 1.7, 14.5), pad(8.4, -13.6, 12.2, -10.6, 1.7, 14.5)],
    bushes: [[-8.2, -6.2, 1.3], [8.2, 6.2, 1.3], [-17.4, 10.6, 1.3], [17.4, -10.6, 1.3]],
  });
  add({
    id: 'worldroot', for: ['royale'], big: true, name: lo('Worldroot Ring', '巨樹之環'), sub: lo('Six root bridges', '六座樹根橋'), color: 0x5f9f5a, ring: 23, nav: [21, 21], ext: 21,
    desc: lo('A round meadow circles the stump of a giant tree. You may run the rim forever, but the poison only leaves the stump.', '草原繞著巨樹的樹樁。外圈可以一直跑，但毒圈最後只會留下樹樁。'),
    zone: { x: 0, z: 0, r: 4.3, y: 1.2 }, bases: [[-16, 0], [16, 0]],
    spawns: ring(6, 16.4, PI / 6), itemSpots: ring(6, 11.4, 0).concat([[0, 0]]),
    ores: ring(6, 17.6, 0.28).concat(ring(6, 15.0, 0.8), ring(3, 7.2, 0).map((p) => [p[0], p[1], 1])),
    solids() {
      const L = [{ kind: 'ring', x: 0, z: 0, r: 19.4, ri: 13.4, y0: -2.4, y1: 0, surf: 'grass', ledge: true }, cyl(0, 0, 9.6, 0, { surf: 'bark', ledge: true, y0: -3 }), cyl(0, 0, 4.2, 1.2, { surf: 'treering', y0: -0.4 })];
      for (let i = 0; i < 6; i++) { const a = (i * PI) / 3, [x, z] = polar(11.5, a); L.push(box(x, z, i % 2 ? 0.95 : 1.5, 2.5, 0.03, { rot: a, surf: 'bark', ledge: true, y0: -0.7 })); const [bx, bz] = polar(16.6, a + 0.02); if (i % 2) L.push(rock(bx, bz, 1.1, 0, 1.4, 'mushroom')); else L.push(cyl(bx, bz, 2.2, 1.0, { surf: 'grass', y0: -0.4, tag: 'mound' })); }
      for (let i = 0; i < 3; i++) { const a = (i * 2 * PI) / 3 + PI, [x, z] = polar(5.4, a); L.push(ramp(x, z, 1.3, 1.5, a + PI, 0, 1.2, { surf: 'path' })); const [cx, cz] = polar(8.0, a + 0.62); L.push(crate(cx, cz, 0)); }
      return L;
    },
    pads: () => ring(3, 18.0, PI / 3).map(([x, z]) => pad(x, z, x * 0.36, z * 0.36, 0, 17)),
    bushes: ring(3, 14.6, 0.5).concat(ring(3, 18.0, 1.6)).map((p) => [p[0], p[1], 1.3]),
  });

  /* ==================== 暗黑森林：很多遮蔽、很多岔路，跑過水窪、地板或光束就會露出行蹤 ==================== */
  add({
    id: 'woods', for: ['dark'], name: lo('Puddle Woods', '水窪密林'), sub: lo('Puddles splash', '水窪會濺水'), color: 0x3f6f5a, nav: [15, 12],
    desc: lo('Run through a puddle and the splash shows you to everyone. Walk softly, or go the long way around.', '跑過水窪會濺起水花，所有人都看得到你。放慢腳步，或繞遠路。'),
    spawns: [[-11, 6.6], [11, -6.6], [-11, -6.6], [11, 6.6], [0, -8.6], [0, 8.6]], itemSpots: [[0, 0], [-7.4, 0], [7.4, 0], [0, -5.6], [0, 5.6]],
    wet: { kind: 'puddle', L: [[-4.0, 0, 1.7], [4.0, 0, 1.7], [0, 3.4, 1.5], [0, -3.4, 1.5], [-8.6, -5.0, 1.5], [8.6, 5.0, 1.5], [-8.8, 4.4, 1.3], [8.8, -4.4, 1.3]] },
    solids() {
      const L = [box(0, 0, 14.2, 10.8, 0, { surf: 'forest', ledge: true })];
      for (const k of K) { for (const [x, z, r] of [[2.2, 1.6, 0.6], [2.0, -5.6, 0.7], [6.2, 2.6, 0.75], [6.0, -2.2, 0.55], [10.6, 1.2, 0.7], [11.8, -9.0, 0.6], [5.2, 8.4, 0.6], [12.4, 4.0, 0.55]]) L.push(post(k * x, k * z, r, 0, 3.4, 'trunk')); L.push(low(k * 8.2, k * -7.6, 1.7, 0.45, 0, 0.75, 'log'), low(k * 3.4, k * 6.4, 0.45, 1.3, 0, 0.75, 'log'), rock(k * 9.6, k * 8.4, 1.1, 0, 1.2, 'boulder')); }
      return L;
    },
  });
  add({
    id: 'library', for: ['dark'], name: lo('Midnight Stacks', '午夜書庫'), sub: lo('Floorboards creak', '地板會嘎吱響'), color: 0x6b4a7a, nav: [14, 11],
    desc: lo('Ten shelves and a dozen corners. The worn boards creak when you run, and a creak gives you away.', '十座書架、到處是轉角。磨舊的地板一跑就嘎吱作響，一響就會露出行蹤。'),
    spawns: [[-11.2, 0], [11.2, 0], [-2.4, -8.4], [2.4, 8.4], [-6.8, 8.4], [6.8, -8.4]], itemSpots: [[0, 0], [-11.4, -7.6], [11.4, 7.6], [2.3, -4], [-2.3, 4]],
    wet: { kind: 'board', L: [[-6.8, 0, 1.5], [6.8, 0, 1.5], [-2.3, -1.2, 1.3], [2.3, 1.2, 1.3], [-11.2, 4.6, 1.3], [11.2, -4.6, 1.3], [0, -8.2, 1.3], [0, 8.2, 1.3]] },
    solids() {
      const L = [box(0, 0, 13.2, 9.8, 0, { surf: 'carpet2', ledge: true, y0: -1.4 })], h = 2.3;
      for (const k of K) L.push(wall(k * 9.0, k * -4.6, 0.45, 2.6, 0, h, 'shelf'), wall(k * 9.0, k * 4.2, 0.45, 2.2, 0, h, 'shelf'), wall(k * 4.5, k * -5.4, 0.45, 1.9, 0, h, 'shelf'), wall(k * 4.5, k * 3.6, 0.45, 2.6, 0, h, 'shelf'), wall(0, k * 4.8, 0.45, 1.7, 0, h, 'shelf'), brk('books', k * 4.5, k * -1.4, 0.45, 1.0, 0, 1.1, 130), low(k * 11.4, k * -8.4, 1.0, 0.7, 0, 0.8, 'desk'), low(k * 6.8, k * 5.2, 0.8, 0.8, 0, 0.8, 'desk'));
      return L;
    },
  });
  add({
    id: 'beacon', for: ['dark'], name: lo('Beacon Cape', '霧岬燈塔'), sub: lo('The light sweeps', '燈光會掃過'), color: 0x3f6f9a, nav: [14, 14], always: true,
    desc: lo('The beam circles the cape and shows whoever it touches. Move behind the light, or hide in the shadow of a rock.', '燈塔的光繞著海岬轉，照到誰就讓誰現形。跟在光後面走，或躲進岩石的影子裡。'),
    spawns: ring(6, 9.8, 0.52), itemSpots: ring(5, 7.4, 0.2), BEAM: { om: 0.0095, w: 0.17, r: 13 },
    solids() {
      const L = [cyl(0, 0, 12.8, 0, { surf: 'rock', ledge: true }), cyl(0, 0, 3.0, 0.4, { surf: 'stone', y0: -0.4 }), post(0, 0, 1.4, 0.4, 7.1, 'lighthouse')];
      [[6.2, 0.2, 1.1], [5.6, 1.7, 1.0], [6.4, 3.3, 1.15], [5.6, 4.8, 1.0], [9.6, 1.0, 1.0], [9.8, 2.5, 0.9], [9.6, 4.1, 1.0], [9.8, 5.6, 0.9]].forEach(([r, a, s], i) => { const [x, z] = polar(r, a); L.push(rock(x, z, s, 0, 1.5, i % 3 === 2 ? 'buoy' : 'boulder', { rot: a })); });
      return L;
    },
    bushes: ring(3, 11.4, 2.0).map((p) => [p[0], p[1], 1.2]),
    init(w) { w.st.beam = 0; },
    update(w) {
      const B = this.BEAM, a = (w.st.beam = U.wrap(B.om * w.t));
      for (const f of w.fighters) if (f.active() && f.y < 3) { const d = U.hyp(f.x, f.z); if (d > 1.6 && d < B.r && Math.abs(U.wrap(SF.M.atan2(f.x, f.z) - a)) < B.w + 0.3 / d && !w.ter.blocked((f.x / d) * 1.7, f.y + 0.9, (f.z / d) * 1.7, f.x, f.y + 0.9, f.z)) { if (f.exposeT < 20 && w.rules.dark) w.emit('spotted', { f, x: f.x, y: f.y + 1, z: f.z }); f.exposeT = Math.max(f.exposeT, 50); } }
    },
  });

  /* ==================== 搶禮物：落點固定而且看得到，搶到的人有路可以逃 ==================== */
  add({
    id: 'toyshop', for: ['gift'], name: lo('Toy Factory', '玩具工廠'), sub: lo('Ride the belts', '搭輸送帶'), color: 0xe8564a, nav: [14, 11],
    desc: lo('The belts run in a loop. Ride them to reach a gift first, or to get away with it.', '輸送帶繞成一圈。順著跑能搶先拿到禮物，也能帶著禮物逃走。'),
    spawns: [[-11, 7.6], [11, -7.6], [-11, -7.6], [11, 7.6], [0, 8.8], [0, -8.8]], itemSpots: [[-11.4, 0], [11.4, 0], [0, -8.8], [0, 8.8]], drops: [[0, 0], [-5.4, -3.4], [5.4, 3.4], [-5.4, 3.4], [5.4, -3.4]],
    solids() {
      const L = [box(0, 0, 13, 10, 0, { surf: 'toy', ledge: true }), cyl(0, 0, 2.7, 0.9, { surf: 'plate', y0: -0.3 })], v = 2.9, B = (x, z, hw, hd, cx, cz) => box(x, z, hw, hd, 0.07, { surf: cz ? 'belt' : 'belt', y0: -0.2, conv: { x: cx * v, z: cz * v }, wall: false, tag: 'belt', cz });
      L.push(B(0, -6.8, 7.0, 1.25, 1, 0), B(8.3, 0, 1.25, 8.05, 0, 1), B(0, 6.8, 7.0, 1.25, -1, 0), B(-8.3, 0, 1.25, 8.05, 0, -1));
      for (const k of K) L.push(ramp(k * 3.5, 0, 1.1, 1.3, (-k * PI) / 2, 0, 0.9, { surf: 'toy' }), low(k * 11.6, k * 4.4, 0.8, 0.8, 0, 1.2, 'block', { k }), low(k * 11.6, k * -4.4, 0.8, 0.8, 0, 1.2, 'block', { k: k * 2 }), low(k * 4.6, k * 9.0, 0.7, 0.6, 0, 1.0, 'block', { k: k * 3 }), post(k * 2.6, k * -4.2, 0.5, 0, 2.4, 'press'));
      return L;
    },
  });
  add({
    id: 'rooftops', for: ['gift'], name: lo('Chimney Rooftops', '雪夜屋頂'), sub: lo('Gifts land on roofs', '禮物落在屋頂'), color: 0x5a7fc0, nav: [14, 11],
    desc: lo('Four snowy roofs, joined by walkways. Every gift lands beside a chimney, so watch where the others turn.', '四座積雪的屋頂用走道連在一起。禮物都落在煙囪旁，注意別人往哪裡轉身。'),
    spawns: [[-10.2, 6.6], [10.2, -6.6], [-10.2, -6.6], [10.2, 6.6], [0, 5.8], [0, -5.8]], itemSpots: [[0, 5.8], [0, -5.8], [-8.8, 0], [8.8, 0]], drops: [[0, 0], [-7.2, -5.0], [7.2, 5.0], [-7.2, 5.0], [7.2, -5.0]],
    solids() {
      const L = [cyl(0, 0, 3.3, 0, { surf: 'snow', ledge: true, y0: -3 })];
      for (const k of K) {
        for (const j of K) L.push(box(k * 8.8, j * 5.8, 4.0, 3.1, 1.2, { surf: 'snow', ledge: true, y0: -3, tag: 'house', k, j }), post(k * 10.8, j * 5.2, 0.55, 1.2, 1.7, 'chimney'));
        L.push(box(0, k * 5.8, 4.9, 1.3, 1.2, { surf: 'plank', ledge: true, y0: 0.8 }), box(k * 8.8, 0, 1.3, 2.8, 1.2, { surf: 'plank', ledge: true, y0: 0.8 }), ramp(0, k * 3.5, 1.3, 1.35, k > 0 ? 0 : PI, 0, 1.2, { surf: 'snow', y0: -0.6 }), brk('snowman', k * 6.2, k * -7.6, 0.6, 0.6, 1.2, 1.3, 120), brk('snowman', k * 6.2, k * 7.6, 0.6, 0.6, 1.2, 1.3, 120));
      }
      return L;
    },
    pads: () => [pad(-1.9, 0, -8.4, 0, 1.2, 14.5), pad(1.9, 0, 8.4, 0, 1.2, 14.5)],
  });
  add({
    id: 'fair', for: ['gift'], name: lo('Trampoline Fair', '彈跳遊園'), sub: lo('Bounce to win', '彈得高搶得早'), color: 0xffa040, nav: [13, 13],
    desc: lo('Trampolines sit beside every landing spot. Catch the gift in the air, before it touches the ground.', '每個落點旁邊都有彈跳床。跳上去就能在半空中先接到禮物。'),
    spawns: ring(6, 10.0, 0.26), itemSpots: ring(4, 9.8, 0.8), drops: [[0, 0]].concat(ring(4, 6.0, PI / 4)),
    solids() {
      const L = [cyl(0, 0, 11.8, 0, { surf: 'carnival', ledge: true })];
      for (const [x, z] of ring(4, 3.6, 0).concat(ring(4, 9.0, PI / 4))) L.push(cyl(x, z, 1.15, 0.4, { surf: 'none', y0: 0, bounce: 15.5, wall: false, oneWay: true, tag: 'tramp', look: 'tramp', base: 0 }));
      for (const [x, z] of ring(4, 8.6, 0)) L.push(cyl(x, z, 1.9, 1.5, { surf: 'plank', y0: -0.2, tag: 'stagebox' })); for (const [x, z] of ring(4, 11.0, PI / 4 + 0.36)) L.push(post(x, z, 0.4, 0, 2.6, 'balloon')); return L;
    },
  });

  /* ==================== 失重模式：高低差大、缺口寬，要靠跳躍連接；高的東西都放在北側，不擋視線 ==================== */
  add({
    id: 'mare', for: ['moon'], name: lo('Quiet Crater', '寧靜月坑'), sub: lo('Three mesas', '三座高台'), color: 0x9aa4c8, nav: [15, 12], killY: -11, hang: 6,
    desc: lo('Wide ground to land on and three mesas to dive from. Own the sky, but mind where you come down.', '地面寬、好落地，還有三座高台可以往下撲。搶到制空權，也要想好落點。'),
    spawns: [[-9, 4], [9, 4], [-6.4, -5.4], [6.4, -5.4], [0, 8], [0, -1]], itemSpots: [[0, 1.6], [-6.4, -5.4], [6.4, -5.4], [0, -8.4], [0, 8.4]],
    solids() {
      const L = [cyl(0, 1.2, 10.4, 0, { surf: 'moon', ledge: true }), cyl(0, -8.4, 2.6, 4.4, { surf: 'moon', ledge: true, y0: -2, tag: 'mesa' })];
      for (const k of K) L.push(cyl(k * 9.6, 4.0, 4.4, 0, { surf: 'moon', ledge: true }), cyl(k * 6.4, -5.4, 3.0, 2.6, { surf: 'moon', ledge: true, y0: -2, tag: 'mesa' }), rock(k * 4.4, 5.6, 1.5, 0, 1.2, 'dome'), rock(k * 11.2, 6.2, 0.9, 0, 0.9, 'boulder'));
      return L;
    },
    links: [[-4.2, -4.0, -2.4, -7.4], [4.2, -4.0, 2.4, -7.4]],
  });
  add({
    id: 'debris', for: ['moon'], name: lo('Satellite Drift', '衛星殘骸'), sub: lo('Mind the gaps', '到處是缺口'), color: 0x5a6fa8, nav: [17, 13], killY: -13, hang: 6,
    desc: lo('Nine pieces of a broken satellite, close enough to jump and far enough to miss.', '九塊衛星殘骸，近到跳得過去，也遠到會失手。'),
    spawns: [[-7.8, 0], [7.8, 0], [-5.0, -7.2], [5.0, -7.2], [-5.8, 7.2], [5.8, 7.2]], itemSpots: [[0, 0], [-13.4, 2.6], [13.4, 2.6], [-5, -7.4], [5, -7.4]],
    solids() {
      const L = [cyl(0, 0, 3.6, 0.6, { surf: 'hull', ledge: true, y0: -1 })];
      for (const k of K) L.push(box(k * 7.8, 0, 2.5, 2.2, 1.6, { surf: 'hull', ledge: true, y0: 0.6 }), cyl(k * 5.0, -7.3, 2.6, 3.0, { surf: 'hull', ledge: true, y0: 2 }), box(k * 5.8, 7.2, 3.0, 1.9, -0.4, { surf: 'solar', ledge: true, y0: -0.8 }), cyl(k * 13.4, 2.8, 2.4, 0.4, { surf: 'hull', ledge: true, y0: -0.8 }), post(k * 5.0, -9.2, 0.4, 3.0, 2.2, 'antenna'), crate(k * 13.4, 4.2, 0.4));
      return L;
    },
    links: [-1, 1].reduce((L, k) => L.concat([[k * 3.0, 0, k * 5.9, 0], [k * 1.6, -2.8, k * 4.0, -5.4], [k * 1.9, 2.8, k * 3.6, 5.8], [k * 7.2, -1.7, k * 5.6, -5.4], [k * 9.8, 0.9, k * 11.6, 2.0], [k * 8.4, 6.2, k * 12.2, 4.3], [k * 7.2, 1.7, k * 6.6, 5.8]]), [[-2.9, -7.3, 2.9, -7.3], [-3.3, 7.2, 3.3, 7.2]]),
  });
  add({
    id: 'terrace', for: ['moon'], name: lo('Starstep Terrace', '星階雲台'), sub: lo('Lifts on both sides', '兩側有升降台'), color: 0xb08ad8, nav: [14, 13], killY: -11, hang: 8,
    desc: lo('Four steps climb toward the stars. Lifts save a jump, but everyone can see you coming.', '四層雲階往星空爬升。搭升降台省一次跳躍，但所有人都看得到你要上來。'),
    spawns: [[-7, 8.2], [7, 8.2], [-5.4, 3.0], [5.4, 3.0], [-3.4, -2.6], [3.4, -2.6]], itemSpots: [[0, 8.2], [0, 3], [0, -2.6], [0, -7.8]],
    solids() {
      const L = [box(0, 7.6, 11.6, 3.1, 0, { surf: 'cloudtile', ledge: true }), box(0, 2.6, 9.2, 2.3, 1.5, { surf: 'cloudtile', ledge: true, y0: -0.6 }), box(0, -2.4, 6.8, 2.7, 3.2, { surf: 'cloudtile', ledge: true, y0: 1 }), box(0, -8.0, 4.4, 2.0, 5.0, { surf: 'cloudtile', ledge: true, y0: 2.8 })];
      for (const k of K) L.push(cyl(k * 10.2, -3.4, 1.8, 1.0, { surf: 'rune', ledge: true, y0: 0.4, tag: 'lift', dyn: 1, k }), crate(k * 3.2, 2.2, 1.5), post(k * 9.6, 9.6, 0.45, 0, 2.0, 'lamp'), post(k * 3.4, -8.8, 0.45, 5.0, 2.0, 'lamp'));
      return L;
    },
    init(w) { w.st.lift = w.ter.solids.filter((s) => s.tag === 'lift'); this.update(w, true); },
    update(w, first) { for (const s of w.st.lift) { const u = 0.5 - 0.5 * cos(w.t * 0.0085 + (s.k > 0 ? PI : 0)), y = 0.6 + 4.2 * u; s.vy = first ? 0 : y - s.y1; s.y1 = y; s.y0 = y - 0.6; } }, always: true,
    links: [[-3, -4, -3, -7], [3, -4, 3, -7], [0, -4, 0, -7], [-9, -3, -6, -2], [9, -3, 6, -2]],
  });

  /* ==================== 2 對 2：左右對稱，兩條路加一個中央，每條路都看得到、也走得到另一條，隊友隨時能會合或包夾 ==================== */
  add({
    id: 'twin', for: ['duo'], name: lo('Twin Bridges', '雙橋水鎮'), sub: lo('Two bridges, one islet', '兩座橋，一座小島'), color: 0x3fa8b8, nav: [14, 9],
    desc: lo('Cross together and hold one bridge, or split and pinch. The islet joins both, but there is nothing to hold on to.', '兩人走同一座橋穩穩推，或分開包夾。中間的小島能換邊，但四面都是水。'),
    spawns: [[-10.8, -2.4], [10.8, 2.4], [-10.8, 2.4], [10.8, -2.4]], itemSpots: [[0, 0], [0, 4.6], [0, -4.6], [-11.2, 0], [11.2, 0]], bushes: [[-11.4, -5.4, 1.2], [11.4, 5.4, 1.2]],
    solids() {
      const L = [cyl(0, 0, 2.2, 0.5, { surf: 'grass', ledge: true, y0: -1.8 })];
      for (const k of K) L.push(box(k * 9.2, 0, 3.5, 7.0, 0, { surf: 'cobble', ledge: true }), box(0, k * 4.6, 5.8, 1.5, 0, { surf: 'plank', ledge: true, y0: -0.6 }), wall(k * 8.8, 0, 0.4, 1.7, 0, 1.6, 'stonewall'), crate(k * 7.0, k * 6.2, 0), rock(k * 6.8, k * -2.2, 0.7, 0, 0.8, 'pot'), post(k * 12.0, k * -6.2, 0.5, 0, 1.6, 'topiary'));
      return L;
    },
    pads: () => [pad(-6.7, 0, -0.5, 0, 0.5, 12.5), pad(6.7, 0, 0.5, 0, 0.5, 12.5)],
    links: [[-1.6, -1.0, -1.6, -3.6], [1.6, 1.0, 1.6, 3.6], [1.6, -1.0, 1.6, -3.6], [-1.6, 1.0, -1.6, 3.6]],
  });
  add({
    id: 'tea', for: ['duo'], name: lo('Maple Teahouse', '楓庭茶館'), sub: lo('Two lanes, one stage', '兩條巷，一座茶台'), color: 0xd9803a, nav: [14, 10],
    desc: lo('Hedges cut the court into two lanes. The tea stage in the middle sees both, so whoever holds it can help either side.', '樹籬把庭院分成兩條巷子。中央茶台看得到兩邊，站在上面的人隨時能支援隊友。'),
    spawns: [[-10.8, -2.4], [10.8, 2.4], [-10.8, 2.4], [10.8, -2.4]], itemSpots: [[0, 0], [0, 6.8], [0, -6.8], [-6.9, 0], [6.9, 0]], bushes: [[-11.8, 7.2, 1.2], [11.8, -7.2, 1.2]],
    solids() {
      const L = [box(0, 0, 13.0, 8.8, 0, { surf: 'leaf', ledge: true }), box(0, 0, 2.9, 2.3, 0.9, { surf: 'tatami', y0: -0.4 }), rail(0, -8.6, 7.6, 0.2, 0, 'fence')];
      for (const k of K) {
        L.push(ramp(k * 4.0, 0, 1.3, 1.25, (-k * PI) / 2, 0, 0.9, { surf: 'plank' }), box(k * 11.0, 0, 1.8, 4.6, 0.9, { surf: 'plank', y0: -0.4 }), ramp(k * 8.1, k * 3.0, 1.2, 1.2, (k * PI) / 2, 0, 0.9, { surf: 'plank' }));
        for (const j of K) L.push(post(k * 2.5, j * 1.9, 0.28, 0.9, 2.5, 'beam'), wall(k * 5.4, j * 3.4, 1.5, 0.42, 0, 1.5, 'hedge'));
        L.push(brk('planter', k * 1.9, k * 5.6, 1.1, 0.4, 0, 1.1, 150), crate(k * 8.6, k * -6.6, 0), rail(k * 8.2, 8.6, 3.4, 0.2, 0, 'fence'), rail(k * 12.6, 0, 0.2, 4.6, 0.9, 'fence'));
      }
      return L;
    },
  });
  add({
    id: 'well', for: ['duo'], name: lo('Lotus Stepwell', '蓮池階井'), sub: lo('High rim, low pool', '外高內低'), color: 0xb87ac8, nav: [13, 10],
    desc: lo('Two steps down to the pool, two steps back up. One partner holds the rim, the other fights below.', '往下兩階是蓮池，往上兩階是外圈。一個人守高處，一個人在下面打。'),
    spawns: [[-9.9, -1.6], [9.9, -1.6], [-9.8, 6.4], [9.8, 6.4]], itemSpots: [[0, 2.7], [0, -2.7], [0, -7.6], [0, 6.9]],
    solids() {
      const L = [box(0, 0, 6.0, 4.2, 0, { surf: 'marble', y0: -2.4 }), box(0, -5.1, 8.4, 1.3, 1.0, { surf: 'sandstone', y0: -2.4 }), box(0, 6.2, 11.4, 2.4, 1.0, { surf: 'sandstone', ledge: true, y0: -2.4 }), box(0, -7.7, 11.4, 1.3, 2.0, { surf: 'sandstone', ledge: true, y0: -2.4 }), rock(0, 0, 1.2, 0, 0.8, 'fountain'), rail(0, -8.8, 6.0, 0.2, 2.0, 'balustrade')];
      for (const k of K) L.push(box(k * 6.8, 0, 1.6, 3.8, 1.0, { surf: 'sandstone', y0: -2.4 }), box(k * 9.9, -2.6, 1.5, 6.4, 2.0, { surf: 'sandstone', ledge: true, y0: -2.4 }), ramp(k * 4.0, 0, 1.4, 1.3, (k * PI) / 2, 0, 1.0, { surf: 'marble' }), ramp(k * 7.3, -5.1, 1.1, 1.2, (k * PI) / 2, 1.0, 2.0, { surf: 'marble' }), ramp(k * 9.9, 4.9, 1.1, 1.2, PI, 1.0, 2.0, { surf: 'marble' }), post(k * 10.6, -8.0, 0.55, 2.0, 1.6, 'urn'), brk('column', k * 3.4, 6.4, 0.5, 0.5, 1.0, 1.7, 160), crate(k * 10.4, 7.6, 1.0));
      return L;
    },
  });

  // 每個模式能用的地圖：有專屬地圖就只用專屬的，沒有的模式共用沒寫 for 的小場景
  SF.fits = (mode) => { const own = S.filter((s) => s.for && s.for.includes(mode)); return own.length ? own : S.filter((s) => !s.for); };
  SF.fit = (mode, id) => SF.fits(mode).some((s) => s.id === id);
})();
