// 場地檢查的放行清單：只放「看過畫面、確定是故意這樣設計」的東西，其他一律去修地圖
// 一條對一組東西：map 地圖、kind 種類、a 和 b 是檢查工具印出來的名字（結尾可以用 * 代表同一種的好幾件）、n 一共幾處（只有一處可以不寫）、why 為什麼可以這樣
// 數量對不上、沒寫理由、或已經找不到對應的東西，檢查都會不合格，所以地圖改過之後這裡也要跟著改
module.exports = [
  /* 會動的部分 */
  { map: 'lake', kind: '交錯', a: 'snow@0,0', b: 'tile@*', n: 2, why: '最外圈的冰磚本來就墊在岸邊的雪地下面，接縫才不會露空；掉下去時擦過岸邊內側，只有半秒' },
  { map: 'scales', kind: '交錯', a: 'ramp@*', b: 'tile@0,0', n: 2, why: '吊橋板的內側端插在中央台裡，兩邊傾斜時接縫才不會裂開' },
  { map: 'scales', kind: '交錯', a: 'panL@-10.4,0', b: 'ramp@-5.1,0', why: '吊橋板的外側端插在秤盤裡，秤盤升降時接縫才不會裂開' },
  { map: 'scales', kind: '交錯', a: 'panR@10.4,0', b: 'ramp@5.1,0', why: '吊橋板的外側端插在秤盤裡，秤盤升降時接縫才不會裂開' },
  { map: 'scales', kind: '交錯', a: 'part@0,0', b: 'ramp@*', n: 2, why: '中央台的金邊從吊橋板下面穿過去，板子蓋在金邊上' },
  { map: 'carousel', kind: '交錯', a: 'gold@0,0', b: 'spin', why: '轉盤的內圈刻意塞進中央台底下，轉動時才看不到縫' },
  { map: 'carousel', kind: '交錯', a: 'ramp@*', b: 'spin', n: 2, why: '兩道斜坡固定在中央台上，轉盤從斜坡底下滑過去' },
  { map: 'keeps', kind: '交錯', a: 'draw@*', b: 'stone@0,0', n: 2, why: '吊橋放下時內側壓在中央石台上，收起的頭幾格會擦過石台邊緣不到 10 公分' },

  /* 建築本來就接在一起 */
  { map: 'keeps', kind: '交錯', a: 'part@*', b: 'part@*', n: 8, why: '北側場外的城牆和垛口接進兩座高塔' },
  { map: 'oldtown', kind: '交錯', a: 'citywall@*', b: 'part@*', n: 6, why: '四個角的圓塔包住城牆的轉角' },
  { map: 'oldtown', kind: '交錯', a: 'cobble@0,0', b: 'part@*', n: 2, why: '南邊兩座矮塔的地基蓋在廣場的角上' },
  { map: 'harbor', kind: '交錯', a: 'part@2,0', b: 'part@4.3,9.3', why: '鯨魚的胸鰭長在身體上' },
  { map: 'harbor', kind: '交錯', a: 'part@20.5,0', b: 'part@24.3,*', n: 2, why: '鯨魚的眼睛嵌在頭上' },

  /* 樹樁、樹根、礁石：一半在地裡才自然 */
  { map: 'worldroot', kind: '交錯', a: 'bark@*', b: 'treering@0,0', n: 7, why: '樹樁外圍的樹皮稜，一半長在樹幹裡' },
  { map: 'worldroot', kind: '埋住', a: 'bark@*', n: 9, why: '樹樁外圍的樹皮稜，一半長在樹幹裡' },
  { map: 'worldroot', kind: '交錯', a: 'rim@0,0', b: 'root@*', n: 12, why: '六道樹根橋的根從樹樁外緣長出來' },
  { map: 'worldroot', kind: '交錯', a: 'bark@*', b: 'under@*', n: 3, why: '樹根橋底下往下垂的根，接在橋面下' },
  { map: 'worldroot', kind: '埋住', a: 'under@*', n: 3, why: '樹根橋底下往下垂的根，接在橋面下' },
  { map: 'beacon', kind: '交錯', a: 'rimrock@*', b: 'rock@0,0', n: 9, why: '島邊一圈半埋的礁石' },
  { map: 'beacon', kind: '埋住', a: 'rimrock@*', n: 4, why: '島邊一圈半埋的礁石' },

  /* 本來就飄在空中的遠景 */
  { map: 'dojo', kind: '懸空', a: 'moon@9,-30', why: '天上的月亮' },
  { map: 'quarry', kind: '懸空', a: 'rocks@*', n: 14, why: '礦坑外面漂浮的碎石' },
  { map: 'library', kind: '懸空', a: 'flybook@*', n: 7, why: '會飛的書，在場外上下飄' },
  { map: 'fair', kind: '懸空', a: 'balloon@*', n: 2, why: '遠處的熱氣球' },
  { map: 'harbor', kind: '懸空', a: 'boat@*', n: 3, why: '在雲上航行的飛船' },
  { map: 'mare', kind: '懸空', a: 'planet@*', n: 2, why: '天上的行星和它的環' },
  { map: 'mare', kind: '懸空', a: 'rocks@*', n: 15, why: '太空中漂浮的碎石' },
  { map: 'debris', kind: '懸空', a: 'wreck@*', n: 5, why: '漂在太空中的太空站殘骸' },
  { map: 'debris', kind: '懸空', a: 'rocks@*', n: 14, why: '太空中漂浮的碎石' },
  { map: 'terrace', kind: '懸空', a: 'planet@*', n: 2, why: '天上的行星和它的環' },
  { map: 'terrace', kind: '懸空', a: 'lightpipe@*', n: 2, why: '升降台走的光柱，升降台從裡面上下' },
];
