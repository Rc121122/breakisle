// 在 node 裡載入遊戲邏輯（不含畫面）
const fs = require('fs'), path = require('path'), vm = require('vm');
module.exports = (max = 7) => { const dir = path.join(__dirname, '../src'); for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.js')).sort()) if (parseInt(f) <= max) vm.runInThisContext(fs.readFileSync(path.join(dir, f), 'utf8'), { filename: f }); return globalThis.SF; };
