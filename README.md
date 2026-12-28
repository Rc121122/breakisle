# Breakisle（碎島狂鬥）

An original 3D arena fighting game. It installs to a phone's home screen and plays offline. English by default, Traditional Chinese in Settings.

- Phone: drag with the left thumb to move, buttons on the right to attack, use a skill, ultimate, jump and dodge.
- Keyboard: WASD move, J attack, K skill, L ultimate, Space jump, Shift dodge, E item.
- Dodge works on the ground only, right before a hit lands. Attack while lying or hanging to strike back.
- Ten fighters with one speciality each, twelve battle modes (2 on 2 among them), a tower and a training yard. Two kinds of items per match.

## Design and development

- [`design/`](design/) holds the design docs: one file per fighter in `design/character/`, one per map in `design/level/`, plus the shared rules. Start with [`design/README.md`](design/README.md), which explains how designers, coders and AI agents work together and how each design term maps to the code.
- `src/` is the game's source, `tools/` the tests and the build script. The site files in this folder are built from them, so change `src/`, not `index.html`.
- `node tools/design.js` refreshes the number tables and map pictures in the docs. GitHub checks on every push that docs and code agree.
- To build: `npm i three@0.160 @fontsource/noto-sans-tc`, `pip install fonttools brotli`, copy `audio/` to `assets/audio/` and `icons/`, `tailcat/` to `assets/`, then `python3 tools/build.py`. The finished site lands in `dist-pwa/`; copy it over this folder.

## Put it online

This folder is the whole site. For GitHub Pages, pick the `main` branch and `/ (root)` as the source.

## Install on a phone

- iPhone: open the address in Safari, tap Share, choose Add to Home Screen.
- Android: open the address in Chrome and tap Install on phone.

## Play online

Up to four people, no account. One player opens **Play online**, makes a room and shares the invite link or QR code. The rooms are found through [Tailcat](https://github.com/tailscale/tailcat) by Tailscale, and the fight then runs over a direct link between the phones when their networks allow it. Everyone in a room can see the others' internet address. Keep the game open while a friend joins.

The files in `tailcat/` are built from Tailscale's source by `.github/workflows/tailcat.yml`.

Open source licences and sound credits are in `LICENSES.txt`, `audio/CREDITS.txt` and `tailcat/LICENSES.txt`.

---

設計檔在 [`design/`](design/)：`character` 是角色、`level` 是地圖，流程寫在 [`design/README.md`](design/README.md)。改遊戲請改 `src/`，不要直接改 `index.html`。

原創 3D 競技場格鬥遊戲，可以裝到手機主畫面，離線也能玩。預設英文，設定裡可以換成繁體中文。GitHub Pages 的來源選 `main` 分支的 `/ (root)`。iPhone 用 Safari 的「加入主畫面」安裝，Android 用 Chrome 畫面上的安裝按鈕。 「連線對戰」最多四人，不用帳號，開房間後把連結或 QR 圖傳給朋友就行。
