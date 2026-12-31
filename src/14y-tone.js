// 陣營配色與色盲選項：自己、隊友、敵人三種顏色都從這裡拿。
// 「關」是原本的配色（自己綠、隊友藍、敵人紅）。色盲用的兩組都用 tools/cbcheck.js 模擬過，三種顏色在該種色覺下仍然分得開；
// 另外再加形狀：隊友是圓點和圓圈，敵人是三角形和菱形圈，不必只靠顏色。
(function () {
  SF.TONES = {
    off: { bar: [0x4fdc5e, 0x38b6ff, 0xff3b3b], ring: [0x4be37a, 0x3fc7ff, 0xff5a4e], reach: [0x8dffb0, 0x8fdcff, 0xff8a6a], eyes: ['normal'] },
    rg: { bar: [0xffe14d, 0x2f8bff, 0xd9481c], ring: [0xffe14d, 0x2f8bff, 0xe8541f], reach: [0xffee9a, 0x7ab6ff, 0xff8038], mark: 1, eyes: ['protan', 'deutan'] },
    by: { bar: [0xb4ff5a, 0x3a6cff, 0xff4a3a], ring: [0xb4ff5a, 0x3a6cff, 0xff4a3a], reach: [0xd2ff9a, 0x7f9dff, 0xff8272], mark: 1, eyes: ['tritan'] },
  };
  SF.tone = SF.TONES.off;
  SF.setTone = (k) => { const t = SF.TONES[k] || SF.TONES.off, ch = t !== SF.tone; SF.tone = t; return ch; };
  // 0 自己、1 隊友、2 敵人；沒有自己的時候（示範、觀戰）第一隊算隊友
  SF.side = (f, h) => (f === h ? 0 : (h ? f.team === h.team : f.team === 0) ? 1 : 2);
})();
