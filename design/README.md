# 設計檔

這裡是遊戲設計的共用工作區，給設計師、工程師和 AI 助手一起用。想改角色或地圖，先改這裡的文字，再改程式；程式改了數值，這裡的表格會自動更新。

- [`character/`](character/)：每個角色一份
- [`level/`](level/)：每張地圖一份，附俯視圖；[`level/plan.md`](level/plan.md) 是每種模式的地圖規劃
- [`rules.md`](rules.md)：所有角色、地圖、模式都要遵守的規則
- [`balance.md`](balance.md)：最近一次的勝率與測法
- [`performance.md`](performance.md)：處理器和顯示卡時間的量測、每一項改動的前後數字
- [`teams.md`](teams.md)：2 對 2 的隊伍勝率分析，用條件機率看搭配和增益的效果

## 一份設計檔有兩種內容

| 區塊 | 誰維護 | 說明 |
| --- | --- | --- |
| 設計意圖、強項與代價、動線、待討論 | 人或 AI 助手手寫 | 說明「為什麼」。這是討論的依據。 |
| `<!-- auto:... -->` 標記之間 | `tools/design.js` 產生 | 從 `src/` 讀出的真正數值。手改會被蓋掉。 |

兩邊互相矛盾時，數值以自動區塊為準，方向以設計意圖為準。

## 改一個東西的流程

1. **提案**：在那個角色或地圖的「待討論」寫下問題、想達到的感覺、建議的改法。先寫感覺，再寫數字。
2. **對照規則**：看一次 [`rules.md`](rules.md) 和該檔的「不能動的地方」。
3. **改程式**：照檔案裡「對應的程式」找到位置。
4. **更新表格**：跑 `node tools/design.js`。
5. **驗證**：跑下面的測試，把前後勝率貼進提案。動到地圖的話，[場地檢查](level/mapcheck.md) 要「合格」才算完成。
6. **收尾**：把「待討論」的內容整理成一行「變更紀錄」，連同程式一起提交。

每次提交時，GitHub 會自動跑 `node tools/design.js --check` 和場地檢查。設計檔和程式對不上，或地圖有沒修完的問題，就會亮紅燈。

### 三種角色怎麼分工

| 你是 | 從哪裡開始 | 交出什麼 |
| --- | --- | --- |
| 設計師 | `character/*.md`、`level/*.md` | 設計意圖和「待討論」的提案，不需要碰程式 |
| 工程師 | 提案裡「對應的程式」 | 程式改動、更新後的表格、測試結果 |
| AI 助手 | 先讀 `rules.md` 和目標檔案，再讀對應的程式 | 小範圍的改動。不確定意圖時，把問題寫進「待討論」，不要自己改掉設計意圖 |

## 設計寫的字對應到哪段程式

| 想改的東西 | 位置 |
| --- | --- |
| 體力、速度、體重、冷卻 | `src/04-roster.js`：`hp`、`spd`、`weight`、`cdS`、`cdA` |
| 某一招的傷害、距離、出手時間 | `src/04-roster.js`：`A(開始格, 結束格, 距離, 角度, 傷害, 擊退, 仰角, 等級)`，一格是 1/60 秒 |
| 整個角色太強或太弱 | `src/05-world.js`：`SF.POW`（傷害倍率、承傷倍率）、`SF.MULTI`（多人模式再乘） |
| 模式規則、時間、感染模式數值 | `src/06-rules.js`：`SF.MODES`、`SF.INF` |
| 地形、機關、礦石、出生點 | `src/03-stages.js`（共用小場景）、`src/03x-big.js`（雙堡、礦坑、鯨背港）、`src/03y-maps.js`（其他專屬地圖） |
| 電腦對手什麼時候出招 | `src/07-ai.js`：`SK`、`UL` |
| 血條、必殺黃點、倒數條、小地圖 | `src/19-hud.js` |
| 選單與房間畫面 | `src/20-screens.js`、`src/23-online.js` |

## 常用指令

只需要 Node.js，不用安裝任何套件：

```
node tools/design.js                 # 更新設計檔的表格與俯視圖
node tools/design.js --check         # 只檢查是否一致
node tools/balance.js duel 8 2       # 決鬥：每組 8 場，電腦難度 2
node tools/balance.js royale 48 2    # 其他模式：總共 48 場
node tools/balance.js flag 24 2 keeps  # 指定場景
node tools/combo.js 60               # 連段長度是否維持 3 到 5 下
node tools/mapcheck.js [地圖]        # 場地檢查：重疊、交錯、懸空，最後要「合格」
node tools/cornertest.js [地圖]      # 被打進牆角會不會穿過去
```

`src/01` 到 `src/08` 是連線時兩支手機要算出相同結果的部分，只能用 `SF.M.sin` 這類固定算法和 `w.rng`，不能用 `Math.random`。改了這幾個檔案，兩邊都要更新到同一版才能連線。

## 清單

<!-- auto:list -->
### 角色

| 檔案 | 角色 | 專長 | 一句話 |
| --- | --- | --- | --- |
| [cobble.md](character/cobble.md) | 磊磊 Cobble | 守護 | 把攻擊彈回去，還能罩住隊友 |
| [flurry.md](character/flurry.md) | 颯颯 Flurry | 吹飛 | 最會把人吹出場外 |
| [dewcap.md](character/dewcap.md) | 菇菇 Dewcap | 治療 | 讓整隊都站得住 |
| [flick.md](character/flick.md) | 閃閃 Flick | 定格 | 一刺就到，還能讓人看不見、動不了 |
| [inkwell.md](character/inkwell.md) | 墨丸 Inkwell | 隱匿 | 看不見、手快，還能讓敵人自相殘殺 |
| [timber.md](character/timber.md) | 狸匠 Timber | 建築 | 能擋人、能墊高，還能快速穿梭 |
| [skid.md](character/skid.md) | 企隊長 Captain Skid | 爆破 | 三顆炸彈一次引爆，還能炸平一整條路 |
| [moonpip.md](character/moonpip.md) | 玥玥 Moonpip | 重力 | 把敵人聚成一堆，讓全隊一起打 |
| [hemly.md](character/hemly.md) | 絲姨 Hemly | 陷阱 | 射程最遠，打一個能痛一群 |
| [rumble.md](character/rumble.md) | 犀霸 Rumble | 突破 | 頂著攻擊前進，專抓帶頭的那個 |

### 場景

| 檔案 | 場景 | 機關 | 適合 |
| --- | --- | --- | --- |
| [meadow.md](level/meadow.md) | 雲頂牧場 Cloudtop Pasture | 沒有機關 | 四人亂鬥、隨機亂鬥、星核爭奪 |
| [forge.md](level/forge.md) | 熔心鍛造廠 Moltenheart Forge | 升降鍛錘 | 四人亂鬥、隨機亂鬥、星核爭奪 |
| [lake.md](level/lake.md) | 霜晶湖 Frostglass Lake | 會碎的冰面 | 四人亂鬥、隨機亂鬥、星核爭奪 |
| [market.md](level/market.md) | 霓虹夜市 Neon Night Market | 電車穿場 | 四人亂鬥、隨機亂鬥、星核爭奪 |
| [scales.md](level/scales.md) | 天秤遺跡 Ruins of the Scales | 人多就下沉 | 四人亂鬥、隨機亂鬥、星核爭奪 |
| [keeps.md](level/keeps.md) | 雙堡峽谷 Twin Keeps | 吊橋會收起 | 搶旗模式 |
| [quarry.md](level/quarry.md) | 沉星礦坑 Starfall Quarry | 星屑墜落 | 大逃殺 |
| [harbor.md](level/harbor.md) | 鯨背港 Whaleback Harbor | 鯨魚噴水 | 搶旗模式 |
| [dojo.md](level/dojo.md) | 望月道場 Moonview Dojo | 平坦公平 | 一對一決鬥 |
| [span.md](level/span.md) | 天空長橋 Skyline Span | 一條直線 | 一對一決鬥 |
| [pit.md](level/pit.md) | 沉沙鬥場 Sunken Ring | 外高內低 | 一對一決鬥 |
| [throne.md](level/throne.md) | 王座階梯 Crownstep Palace | 三層王座 | 國王模式 |
| [garden.md](level/garden.md) | 樹籬王庭 Royal Hedges | 四個出入口 | 國王模式 |
| [carousel.md](level/carousel.md) | 旋轉王座 Carousel Court | 地板會轉 | 國王模式 |
| [glass.md](level/glass.md) | 失控溫室 Overgrown Glasshouse | 六個房間 | 感染模式 |
| [station.md](level/station.md) | 末班車站 Last Train Station | 雙月台 | 感染模式 |
| [blocks.md](level/blocks.md) | 封鎖街區 Sealed Quarter | 屋頂與巷弄 | 感染模式 |
| [gorge.md](level/gorge.md) | 楓谷鐵道 Maplerail Gorge | 三條路線 | 搶旗模式 |
| [oldtown.md](level/oldtown.md) | 四方古城 Old Square Town | 街道與屋頂 | 大逃殺 |
| [worldroot.md](level/worldroot.md) | 巨樹之環 Worldroot Ring | 六座樹根橋 | 大逃殺 |
| [woods.md](level/woods.md) | 水窪密林 Puddle Woods | 水窪會濺水 | 暗黑森林 |
| [library.md](level/library.md) | 午夜書庫 Midnight Stacks | 地板會嘎吱響 | 暗黑森林 |
| [beacon.md](level/beacon.md) | 霧岬燈塔 Beacon Cape | 燈光會掃過 | 暗黑森林 |
| [toyshop.md](level/toyshop.md) | 玩具工廠 Toy Factory | 搭輸送帶 | 搶禮物 |
| [rooftops.md](level/rooftops.md) | 雪夜屋頂 Chimney Rooftops | 禮物落在屋頂 | 搶禮物 |
| [fair.md](level/fair.md) | 彈跳遊園 Trampoline Fair | 彈得高搶得早 | 搶禮物 |
| [mare.md](level/mare.md) | 寧靜月坑 Quiet Crater | 三座高台 | 失重模式 |
| [debris.md](level/debris.md) | 衛星殘骸 Satellite Drift | 到處是缺口 | 失重模式 |
| [terrace.md](level/terrace.md) | 星階雲台 Starstep Terrace | 兩側有升降台 | 失重模式 |
| [twin.md](level/twin.md) | 雙橋水鎮 Twin Bridges | 兩座橋，一座小島 | 2 對 2 |
| [tea.md](level/tea.md) | 楓庭茶館 Maple Teahouse | 兩條巷，一座茶台 | 2 對 2 |
| [well.md](level/well.md) | 蓮池階井 Lotus Stepwell | 外高內低 | 2 對 2 |
<!-- /auto:list -->

地圖做完或改完，照 [`level/mapcheck.md`](level/mapcheck.md) 跑場地檢查。

新增角色或地圖時，複製 [`character/_template.md`](character/_template.md) 或 [`level/_template.md`](level/_template.md)。
