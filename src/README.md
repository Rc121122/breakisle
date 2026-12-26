# 碎島狂鬥 原始碼
- `src/` 依編號載入：01-07 是不依賴畫面的遊戲邏輯，10-21 是畫面、音效、輸入與選單，99 是啟動。
- 設計檔在 `design/`（角色、地圖、共同規則、平衡紀錄），流程見 `design/README.md`。改完數值跑 `node tools/design.js`，`--check` 只檢查。
- 三張大場景在 `src/03x-big.js`（邏輯）與 `src/13x-bigview.js`（外觀）；`big` 標明大場景，`SF.fits(mode)` 決定隨機場景的範圍，`nav` 是尋路範圍，`ring` 是毒圈起始半徑，`ores` 是固定礦點。
- 專屬地圖（2026-12-26 起）：每種模式只用自己的地圖，邏輯在 `src/03y-maps.js`，外觀在 `src/13y-mapview.js`，規劃在 `design/level/plan.md`。場景的 `for: ['模式']` 決定誰能用，沒寫就是亂鬥、隨機亂鬥、星核共用的小場景；`SF.fits(模式)` 列出能選的，`SF.fit(模式, 地圖)` 檢查合不合。障礙物寫 `look`，長相在 `LOOK` 對照表，高的會自動登記成可變透明。`dyn: 1` 的地板由 `dynMap` 畫。`links` 是電腦會跳過去的缺口，`wet` 是暗黑森林會洩漏行蹤的地方，`drops` 是禮物落點。測試：`tools/maptest.js [地圖|模式] 場數 難度`（走得到、卡住、勝負），`tools/tune.js 模式 圈數 場數`（調各模式的角色倍率 `SF.MULTI`）。
- 版本編號寫在 `src/VERSION`，每次給玩家更新前要加一（例如 1.5.0 改成 1.5.1）。畫面左下角顯示它和這一份檔案的短編號，`version.json` 讓舊版知道有新版。能不能連線只看戰鬥程式的指紋，不看版本編號。更新與回到房間的流程在 `src/pwa/pwa.js` 的 `P.update` 和 `src/23-online.js` 的 `O.keep`／`O.resume`，測試：`tools/updatetest.js`、`tools/duotest.js 輸出 ffa 1 ver`（或 `hostver`）。
- 倒地、翻滾、爬上邊緣的規則在 `src/05-world.js` 的 `LIE`、`ROLL`、`CLIMB`，測試：`tools/downtest.js`。大招暫停在同一個檔案的 `HALT`，測試：`tools/pausetest.js`。
- 每個方向的跑速都一樣（方向長度上限 1，在 `src/05-world.js` 的 `latch`），測試：`tools/speedtest.js`。
- 會動、會碎的地板與復活：`tools/floortest.js`（每張場景每個出生點都試，另抓穿過地板的情況）。
- 電腦玩家：`tools/jitter.js`（量原地來回抖動、頂著牆走和發呆的時間，並指出是 `src/07-ai.js` 的哪一行決定的）。改電腦行為或加會動的地形之後要跑，跳針應該低於每分鐘 0.1 秒。
- 擋住視線的高物件：在 `src/13-stageview.js` 用 `this.occ({x, z, r, y0, y1, cut}, 畫法)` 登記，有人走到後面時 `cut` 以上會變透明。看效果：`tools/spotshot.js 場景 輸出.png "x,z x,z"`。
- 數值都在 `src/04-roster.js`；多人模式的微調與電腦難度倍率在 `src/05-world.js` 開頭。
- `python3 tools/build.py` 產生單一檔案 `dist/index.html`。
- 測試：`tools/balance.js duel|ffa|zone 場數 難度`（電腦對戰統計）、`tools/boottest.js`（用成品模擬手指走完整流程）、`tools/flow.js`（截圖）。

## 戰鬥規則（第三版）
- 十個角色，每人五種招式：地面連段 `a1..aN`、空中一下 `aa`、技能 `sk`、空中技能 `as`、必殺 `ul`，加上起身反擊 `gu`。
- 出手時間：突刺 `TH`（5 格，幾乎瞬間）、輕招 `LT`（12 格，0.2 秒）、重招 `HV`（18 格，0.3 秒）。360 度揮擊會慢慢畫完一圈光。
- 地面連段用 `N()`/`S()`，收尾用 `F()`：擊退較大、讓對手倒地、自己停頓。`jc` 可以取消成跳躍追擊，`up` 是把人挑飛。
- 閃避只能在地面用，前 9 格有效，挨打時不能用。不能主動躺下；倒地 `down` 最多躺 270 格，掛邊 `ledge`，兩者都能按攻擊反擊一下。
- 擊退：`ang` 決定方向（負的往下灌），血量越低飛越遠。
- 道具六種，每場用 `SF.pickItems(seed)` 抽兩種。
- 場上物件 `w.props`（油桶、陷阱、滑索、礦石）、區域 `w.zones`（回血、派對、結界、上升氣流、煙、黑潮、火）。
- 模式寫在 `src/06-rules.js` 的 `SF.MODES` 與 `SF.Rules`，共 13 種；旗子基地在 `03-stages.js` 的 `bases`。
- 畫面專用零件（道具模型、模式圖示、技能特效）在 `src/15x-kit.js`。
- 角色外觀：`src/10x-cast.js` 是十個角色的成品（低面數網格、512 貼圖、預先算好的動作），由專案檔案裡 `breakisle-characters/` 的製作工具產生，不要手改；做新角色照那裡的 `SKILL.md`。`src/11-models.js` 讀檔，`src/12-anim.js` 只查表播放，不做即時物理。改完跑 `tools/castcheck.js`（面數、骨架、動作是否齊全、腳有沒有陷地、打中那一刻有沒有伸手）與 `tools/perf.js`（四人對戰的三角形、繪製次數、每格時間）。截圖：`tools/look.js`、`tools/film.js`、`tools/versus.js`。
- 文字：`SF.T(英, 中)` 給畫面、`SF.L(英, 中)` 給資料；預設英文，設定可換繁體中文。
- 測試：`tools/combo.js`（連段長度）、`tools/camtest.js`（玩家是否永遠在畫面內）、`tools/states.js`（狀態截圖）、`tools/skills.js`（每個角色三個技能的截圖）、`tools/tune.js`（自動調平衡，結果填 `SF.POW`、`SF.MULTI`）。

## 安裝版（PWA）
- `src/pwa/` 是安裝版才有的部分：`pwa.js`（安裝提示、更新、安卓返回鍵）、`sw.js`（離線快取）、`manifest.webmanifest`、`head.html`、`body.html`。
- `python3 tools/build.py` 會一併產生 `dist-pwa/` 與 `Breakisle-install.zip`。整個資料夾原封不動放到任何 https 網址即可安裝，子路徑也行。內容一變，快取版本會自動換新。
- 圖示：`tools/icon.js assets/icons a1 9 rumble -0.35 3.0 1.28 0`（遮罩版用 4.7 1.0）。測試：`tools/swtest.js`（離線與更新）、`PWA=web|app tools/boottest.js`。

## Online play (連線對戰)
- `src/08-net.js` lockstep core (only inputs travel, both sides compute the same fight), `09-link.js` tailcat + direct WebRTC, `22-qr.js`, `23-online.js` screens and flow.
- The fight code (01 to 08) must stay deterministic: use `SF.M.sin/cos/atan2/asin`, never `Math.sin`, `Math.random` or anything from the view. `f.human` = controlled by a person (same on every phone), `f.me` = this phone's own fighter (view only).
- `assets/tailcat/` (or `tailcat/` next to `src/`) must hold `main.wasm.gz`, `wasm_exec.js`, `LICENSES.txt` for online play to be on (`N.ON`: 1 on, -1 files missing, 0 = claude page, never allowed). `tools/github/tailcat.yml` builds them from Tailscale's official source on GitHub.
- Tests: `tools/nettest.js mode people direct seconds [warm|leave|cut|host|nodirect|away|bad]`, `tools/duotest.js out mode direct [again|leave|host|freeze]` (two full games side by side).
