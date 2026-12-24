// 更新按鈕的測試：假的網站、離線快取與 service worker，走一遍 pwa.js 的「檢查並更新」
// 用法：node tools/updatetest.js
const fs = require('fs'), path = require('path'), vm = require('vm'), src = fs.readFileSync(path.join(__dirname, '../src/pwa/pwa.js'), 'utf8');
const run = async (name, o, want) => {
  const log = [], el = () => ({ hidden: true, addEventListener() {}, focus() {} }), store = new Map(o.caches.map((k) => [k, 1])), swL = {}; let going = 0;
  const worker = { state: 'installed', addEventListener() {}, postMessage: (m) => { log.push('switch'); setTimeout(() => (swL.controllerchange || []).forEach((f) => f()), 5); void m; } };
  const regL = {}, reg = { waiting: null, installing: null, addEventListener: (n, f) => (regL[n] = f), update: async () => { log.push('look'); if (o.sw) { reg.installing = Object.assign({}, worker, { state: 'installing', addEventListener(n, f) { this.f = f; } }); regL.updatefound(); const w = reg.installing; setTimeout(() => { w.state = 'installed'; reg.waiting = w; reg.installing = null; w.f(); }, 30); } }, unregister: async () => { log.push('unregister'); } };
  const c = { console: { warn() {} }, SF: { Game: { state: 'set' }, I: { hit: {} }, Net: { BUILD: 'aaa' }, Online: { keep: async () => log.push('keep') } }, navigator: { userAgent: 'iPhone', maxTouchPoints: 5, serviceWorker: o.nosw ? undefined : { controller: {}, addEventListener: (n, f) => (swL[n] = swL[n] || []).push(f), register: async () => reg, ready: Promise.resolve() } }, document: { getElementById: el, addEventListener() {} }, matchMedia: () => ({ matches: false }), addEventListener() {}, setInterval() {}, setTimeout, clearTimeout, AbortController, history: {}, location: { reload: () => { if (!going++) log.push('reload'); } },
    caches: { keys: async () => [...store.keys()], delete: async (k) => store.delete(k) }, fetch: async (u, q) => { if (o.off || (o.half && !/version/.test(u))) throw new Error('offline'); if (/version/.test(u)) return { ok: true, json: async () => ({ n: '1.6.0', build: o.build }) }; log.push('get ' + u + ' ' + q.cache); return { ok: true, arrayBuffer: async () => 0 }; } };
  c.globalThis = c; vm.runInNewContext(src, c); await new Promise((r) => setTimeout(r, 5)); const r = await c.SF.PWA.update(o.force); await new Promise((q) => setTimeout(q, 60)); const got = `${r} | ${log.join(', ')} | ${[...store.keys()].join(' ')}`, ok = want.every((w) => (w[0] === '!' ? !got.includes(w.slice(1)) : got.includes(w))); console.log(ok ? 'ok  ' : 'FAIL', name, '→', got); if (!ok) process.exitCode = 1;
};
(async () => {
  const C = ['breakisle-old', 'breakisle-tailcat-1', 'other-app'];
  await run('有新版，離線檔案準備好就換', { build: 'bbb', sw: 1, caches: C }, ['load', 'keep, switch, reload', '!unregister', 'breakisle-old']);
  await run('有新版，但離線快取沒動靜', { build: 'bbb', caches: C }, ['load', 'keep', 'unregister', 'reload', '!breakisle-old', 'breakisle-tailcat-1', 'other-app']);
  await run('沒有離線快取的瀏覽器', { build: 'bbb', nosw: 1, caches: [] }, ['load', 'keep', 'reload']);
  await run('已經是最新', { build: 'aaa', caches: C }, ['latest', '!reload', '!keep', 'breakisle-old']);
  await run('最新但要重新下載', { build: 'aaa', force: 1, caches: C }, ['load', 'keep', 'reload', '!breakisle-old']);
  await run('沒有網路', { build: 'bbb', off: 1, caches: C }, ['off', '!reload', '!keep', 'breakisle-old']);
  await run('下載到一半斷線', { build: 'bbb', half: 1, caches: C }, ['off', '!reload', '!keep', 'breakisle-old']);
  process.exit();
})();
