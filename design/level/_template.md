# 中文名 English Name（`id`）

## 設計意圖

一兩句話：這張地圖想讓玩家做出什麼決定？給哪些模式用？

## 動線與攻防

- 有幾條路？每條的風險和好處是什麼？
- 高處、掩體、草叢各在哪裡，誰會想要它們？

## 機關

- 多久一輪、預告多久、效果是什麼。會傷人的機關一定要先有預告。

## 目前的配置

<!-- auto:stats -->
<!-- /auto:stats -->

## 完工檢查

全部打勾才算做完。做法見 [`mapcheck.md`](mapcheck.md)。

- [ ] `node tools/mapcheck.js 地圖id` 最後一行是「合格」（重疊、交錯、懸空、會動的東西整個循環）
- [ ] 新加的標記都看過圖，也寫了理由
- [ ] `node tools/cornertest.js 地圖id`：被打進每個牆角都不會穿過去
- [ ] `node tools/floortest.js 地圖id 30`：復活不會掉下去，會動的地板站得住
- [ ] `node tools/maptest.js 地圖id`：每個地方都走得到，電腦玩家不會卡住
- [ ] 看過俯視圖和遊戲鏡頭的圖
- [ ] `node tools/design.js` 更新過表格

## 對應的程式

## 變更紀錄

## 待討論
