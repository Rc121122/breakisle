# 碎島狂鬥 原始碼
- `src/` 依編號載入：01-07 是不依賴畫面的遊戲邏輯，10-21 是畫面、音效、輸入與選單，99 是啟動。
- 設計檔在 `design/`（角色、地圖、共同規則、平衡紀錄），流程見 `design/README.md`。改完數值跑 `node tools/design.js`，`--check` 只檢查。
- 三張大場景在 `src/03x-big.js`（邏輯）與 `src/13x-bigview.js`（外觀）；`big` 標明大場景，`SF.fits(mode)` 決定隨機場景的範圍，`nav` 是尋路範圍，`ring` 是毒圈起始半徑，`ores` 是固定礦點。
- 專屬地圖（2026-12-26 起）：每種模式只用自己的地圖，邏輯在 `src/03y-maps.js`，外觀在 `src/13y-mapview.js`，規劃在 `design/level/plan.md`。場景的 `for: ['模式']` 決定誰能用，沒寫就是亂鬥、隨機亂鬥、星核共用的小場景；`SF.fits(模式)` 列出能選的，`SF.fit(模式, 地圖)` 檢查合不合。障礙物寫 `look`，長相在 `LOOK` 對照表，高的會自動登記成可變透明。`dyn: 1` 的地板由 `dynMap` 畫。`links` 是電腦會跳過去的缺口，`wet` 是暗黑森林會洩漏行蹤的地方，`drops` 是禮物落點。測試：`tools/maptest.js [地圖|模式] 場數 難度`（走得到、卡住、勝負），`tools/tune.js 模式 圈數 場數`（調各模式的角色倍率 `SF.MULTI`）。
- 版本編號寫在 `src/VERSION`，每次給玩家更新前要加一（例如 1.5.0 改成 1.5.1）。畫面左下角顯示它和這一份檔案的短編號，`version.json` 讓舊版知道有新版。能不能連線只看戰鬥程式的指紋，不看版本編號。更新與回到房間的流程在 `src/pwa/pwa.js` 的 `P.update` 和 `src/23-online.js` 的 `O.keep`／`O.resume`，測試：`tools/updatetest.js`、`tools/duotest.js 輸出 ffa 1 ver`（或 `hostver`）。
- 倒地、翻滾、爬上邊緣的規則在 `src/05-world.js` 的 `LIE`、`ROLL`、`CLIMB`，測試：`tools/downtest.js`。大招暫停在同一個檔案的 `HALT`，測試：`tools/pausetest.js`。
- 每個方向的跑速都一樣（方向長度上限 1，在 `src/05-world.js` 的 `latch`），測試：`tools/speedtest.js`。
- 1.10（2026-12-28）：技能冷卻全部 5 秒內；企隊長的黏性炸彈是道具 `sbomb`（`SF.stick` 放、`SF.boom` 炸，`def.bombs`、`def.cdB`，誰按下去是放還是炸由 `def.pick` 決定）；絲姨連射是 `f.rapidT` 加上招式 `ar`，連射的命中帶 `tap`（硬直短、不能追打已經被打飛的人）；黑潮扣血發出 `drain` 事件，畫面在 `15x-kit.js` 與 `19-hud.js`。測試：`tools/newskills.js`。
- 2 對 2（`duo`）：規則在 `06-rules.js`，三張地圖 `twin`、`tea`、`well`。隊伍勝率分析用 `tools/teamstat.js 組合場數 每種增益場數 輸出.json`，結果整理在 `design/teams.md`。
- 地形物件（`Solid`）的欄位要在建構時一次寫齊：引擎才會用快的方式查，戰鬥計算快約兩倍半。新增欄位時記得補進建構子。
- 會動、會碎的地板與復活：`tools/floortest.js`（每張場景每個出生點都試，另抓穿過地板的情況）。
- 場地檢查（2026-12-28 起，做完或改完地圖一定要過）：`tools/mapcheck.js`，說明在 `design/level/mapcheck.md`，刻意的設計標在 `tools/mapcheck.flags.js`，工具本身的測試是 `--self`。畫面檔裡的 `V.mark` 和 `{ nm: '名字' }` 是給它認東西用的，不影響遊戲。
- 牆角：`tools/cornertest.js`（把人用各種力道打進每張地圖的每個牆角，抓陷進牆裡和穿過地板）。碰撞在 `src/02-physics.js` 的 `push` 和 `src/05-world.js` 的 `unstick`。
- 1.10.3（2026-12-29）：玥玥的重力圈是地面區域 `flip`（規則 `SF.FLIP`、畫面在 `15x-kit.js` 的 `zoneKit`，用完要 `free`），引力球的吸力是子彈的 `pull`、`pullR`；犀霸場外扭打 `SF.DROP`；狸匠的鏈條 `SF.CHAIN`；失重模式空中連續出手 `SF.AIRGAP`、`rules.airMulti`。測試：`tools/ulttest.js`、`tools/ledgeult.js`。
- 1.10.4（2026-12-29）：連殺在 `w.streak(f)`、`SF.STREAK`（擊倒事件 `ko` 帶 `n`）；觀戰和震動在 `15-view.js` 的 `watch`、`follow`、`quake`；紅線閃光 `zap` 和連殺火焰 `streakFx` 在 `15x-kit.js`；得分條、擊殺榜、廣播在 `19-hud.js`；名字的檢查在 `08-net.js` 的 `N.name`、`N.uniq`，改名視窗是 `O.askName`。測試：`tools/nametest.js`（名字）、`xvfb-run -a node tools/watchtest.js`（每種模式的觀戰、復活、震動時人有沒有離開畫面）。
- 1.10.7（2026-12-30）：陣營配色集中在 `14y-tone.js`（`SF.tone`，畫面要用自己、隊友、敵人的顏色一律從這裡拿）；設定分三頁（`S.set`），觸控按鈕編輯是 `S.pad`，位置由 `HUD.spot` 算，存在 `g.set.pad`；攻擊範圍的開關是 `g.set.reach`。揮擊的光和動作要跟真正的判定一樣遠、一樣久：改了招式數字或角色後跑 `xvfb-run -a node tools/swingcheck.js`。測試：`tools/cbcheck.js`（色覺模擬）、`xvfb-run -a node tools/padtest.js`（搖桿、按鈕、存檔、配色）。
- 1.10.8（2026-12-31）：只改文字。標題的島數用 `SF.STAGES.length` 算；登天塔過關畫面寫的回復量要跟 `g.finish` 一樣（五成）；`src/index.html` 和安裝說明檔的模式數、地圖數是手寫的，加模式或地圖時要一起改。
- 1.10.5（2026-12-30）：效能。數字、測法和沒留下的改動在 `design/performance.md`，量測工具在 `tools/bench/`。`src/15z-ready.js` 在倒數時把著色器、動作、小地圖準備好；打到一半才會出現的新材質要加進它的 `samples()`，不然會卡一下。不動的介面零件用 `G.keep(key, …)` 畫一次再貼，key 要包含所有會影響外觀的東西。
- 1.10.9（2026-12-31）：拿掉 1.10.6 到 1.10.8 的新光影（`V.LK`、`g.look`、`sway`、`MAT` 都不在了，紀錄在 `design/performance.md`），畫面回到 1.10.5 的樣子。十個角色換成新的走、跑、煞車、受擊、倒地和起身動作，播放和銜接在 `12-anim.js`，倒地時背要貼地靠 `15-view.js` 給的 `v.an.gy`。改了動作後跑 `tools/motioncheck.js`、`tools/snapcheck.js`、`tools/jumpcheck.js`、`tools/chaincheck.js`。
- 1.10.11（2026-12-31）：修好被打飛後二段跳不見的問題。四個原因：落地硬直留到被打飛之後（能動了還要再等十幾格，按的跳過期）；失控時先按的跳在恢復的瞬間自動用掉二段跳；被往下打的自救用掉二段跳；在空中被拉走、暈住或困住之後沒有補回二段跳。現在恢復行動都走 `05-world.js` 的 `regain`，跳鍵的亮暗看 `canJump`。測試：`tools/jumptest.js`
- 1.10.10（2026-12-31）：搶禮物和暗黑森林的賭注變大。數值在 `06-rules.js` 的 `SF.GIFT`、`SF.DARK`，偷襲的狀態是 `f.amb`（`05-world.js`），電腦的打完就跑和避開帶禮物的人在 `07-ai.js` 的 `slip`。畫面：`tag: 'amb'`（`15-view.js`）、對手頭上的 x2（`15x-kit.js`）。測試：`node tools/stakes.js`。
- 電腦玩家：`tools/jitter.js`（量原地來回抖動、頂著牆走和發呆的時間，並指出是 `src/07-ai.js` 的哪一行決定的）。改電腦行為或加會動的地形之後要跑，跳針應該低於每分鐘 0.1 秒。
- 記憶體（2026-12-27，v1.9.1）：手機記憶體不夠會把畫面資源收走。`node --expose-gc tools/memtest.js`（需要 `xvfb-run -a`）連打好幾場，每場結算的總量不能一直往上；`tools/soundmem.js` 量換歌時的聲音；`tools/losttest.js` 把資源收走再還回來，前後畫面要一樣。
- 新的東西丟掉時要記得：燈光的陰影貼圖（`light.dispose()`）、自己開的貼圖和緩衝。貼圖一律用 `V.tex(寬, 高, 畫法)`，資源收走後才能重畫。畫面一律經過 `g.post`，螢幕那層沒有多重取樣。
- 省電模式會鎖在每秒 30 格：`g.rate` 量出更新率，`g.perf` 不會因此降畫質。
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
- 模式寫在 `src/06-rules.js` 的 `SF.MODES` 與 `SF.Rules`，共 14 種；旗子基地在 `03-stages.js` 的 `bases`。
- 畫面專用零件（道具模型、模式圖示、技能特效）在 `src/15x-kit.js`。
- 角色外觀：`src/10x-cast.js` 是十個角色的成品（低面數網格、512 貼圖、預先算好的動作），由專案檔案裡 `breakisle-characters/` 的製作工具產生，不要手改；做新角色照那裡的 `SKILL.md`。`src/11-models.js` 讀檔，`src/12-anim.js` 只查表播放，不做即時物理。改完跑 `tools/castcheck.js`（面數、骨架、動作是否齊全、腳有沒有陷地、打中那一刻有沒有伸手）與 `tools/perf.js`（四人對戰的三角形、繪製次數、每格時間）。截圖：`tools/look.js`、`tools/film.js`、`tools/versus.js`。
- 文字：`SF.T(英, 中)` 給畫面、`SF.L(英, 中)` 給資料；預設英文，設定可換繁體中文。
- 測試：`tools/combo.js`（連段長度）、`tools/camtest.js`（玩家是否永遠在畫面內）、`tools/states.js`（狀態截圖）、`tools/skills.js`（每個角色三個技能的截圖）、`tools/tune.js`（自動調平衡，結果填 `SF.POW`、`SF.MULTI`）。

## 安裝版（PWA）
- `src/pwa/` 是安裝版才有的部分：`pwa.js`（安裝提示、更新、安卓返回鍵）、`sw.js`（離線快取）、`manifest.webmanifest`、`head.html`、`body.html`。
- `python3 tools/build.py` 會一併產生 `dist-pwa/` 與 `Breakisle-install.zip`。整個資料夾原封不動放到任何 https 網址即可安裝，子路徑也行。內容一變，快取版本會自動換新。
- 圖示：`tools/icon.js assets/icons a1 9 rumble -0.35 3.0 1.28 0`（遮罩版用 4.7 1.0）。測試：`tools/swtest.js`（離線與更新）、`PWA=web|app tools/boottest.js`。

## 聲音（1.9.0 起）
- `src/16-audio.js` 播放；`src/15y-cuts.js` 是切點表，由專案檔案的 `breakisle-audio/pack.py` 產生，不要手改；成品在 `assets/audio/`，檔名帶內容雜湊。來源與授權在 `assets/audio/CREDITS.txt`，新增聲音前先確認授權能公開散布、能商用，並補進去。Oculus Audio Pack 01 是 CC BY 4.0，設定畫面底下和 `LICENSES.txt` 的署名不能拿掉。
- 每首配樂有平時與激烈兩軌，一起放，激烈的那軌跟著戰況進出（`A.temp` 算熱度）。重擊、必殺、擊倒會把配樂壓低一下（`A.duck`）。模式或場景配哪首歌寫在 `MAP`。
- 好笑的聲音只在畫面端用 `A.maybe(機率)` 決定，不進戰鬥程式，所以不影響連線。
- 離線：打擊音效跟遊戲一起裝好；配樂聽過就留著，裝到主畫面或贏過一場的人會在選單時慢慢全部存好（全部約 12 MB）。
- 測試：`tools/audiocheck.js 模式,模式 秒數 [時間表.json]`（缺檔、同時幾聲、好笑的聲音多久一次），時間表可交給 `breakisle-audio/kit/mixcheck.py` 混成聲音量音量。

## Online play (連線對戰)
- `src/08-net.js` lockstep core (only inputs travel, both sides compute the same fight), `09-link.js` tailcat + direct WebRTC, `22-qr.js`, `23-online.js` screens and flow.
- `src/09x-server.js` is a placeholder socket for a future match server (`SF.Net.server`). It has no address and nothing calls it, so it never connects. This file is public: no keys or server rules in it.
- The fight code (01 to 08) must stay deterministic: use `SF.M.sin/cos/atan2/asin`, never `Math.sin`, `Math.random` or anything from the view. `f.human` = controlled by a person (same on every phone), `f.me` = this phone's own fighter (view only).
- `assets/tailcat/` (or `tailcat/` next to `src/`) must hold `main.wasm.gz`, `wasm_exec.js`, `LICENSES.txt` for online play to be on (`N.ON`: 1 on, -1 files missing, 0 = claude page, never allowed). `tools/github/tailcat.yml` builds them from Tailscale's official source on GitHub.
- Tests: `tools/nettest.js mode people direct seconds [warm|leave|cut|host|nodirect|away|bad]`, `tools/duotest.js out mode direct [again|leave|host|freeze]` (two full games side by side).
