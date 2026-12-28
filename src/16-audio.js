// 音效與配樂。聲音檔在 assets/audio（來源與授權見 assets/audio/CREDITS.txt），由專案檔案的 breakisle-audio/ 產生，切點表在 15y-cuts.js
(function () {
  const { U } = SF, A = (SF.A = { ok: false, sfx: 0.8, mus: 0.55, last: {}, n: 0, cur: '', turn: {}, heat: 0, hit: 0, log: null }), rnd = Math.random;
  const DIR = './audio/', MAP = { menu: 'entertainer', meadow: 'turca', forge: 'sym25', lake: 'canon', market: 'elise', scales: 'troll', duel: 'beet5', duo: 'turca', king: 'queen', infect: 'mountain', flag: 'tell', royale: 'dies', dark: 'toccata', gift: 'cancan', moon: 'danube' };
  const PAD = 0.12, MARK = 0.05; // 配樂頭尾各多錄 0.12 秒，循環時跳過；音效檔開頭 0.05 秒有一個尖點，用來量出解碼延遲
  A.file = (k) => DIR + SF.CUT.files[k]; A.songOf = (k) => { if (!k) return ''; if (MAP[k]) return MAP[k]; const s = SF.STAGES.find((q) => q.id === k); return s && s.for ? MAP[s.for[0]] : MAP.menu; }; A.names = () => Object.keys(SF.CUT.clips); A.songs = MAP;

  /* ---------- 讀檔 ---------- */
  const get = (k) => fetch(A.file(k)).then((r) => { if (!r.ok) throw new Error(k + ' ' + r.status); return r.arrayBuffer(); });
  // 統一降到 32 kHz 解碼：聽感幾乎一樣，手機記憶體少四分之一
  let off = null; const decode = (b) => new Promise((yes, no) => { const O = globalThis.OfflineAudioContext || globalThis.webkitOfflineAudioContext; let c = A.ctx; try { if (O) c = off || (off = new O(2, 1, 32000)); } catch (e) { c = A.ctx; } const p = c.decodeAudioData(b, yes, no); if (p && p.catch) p.catch(no); });
  A.load = () => { if (A.bank || A.busy || !globalThis.fetch) return; A.busy = 1; get('sfx').then(decode).then((b) => { const d = b.getChannelData(0), n = Math.floor(b.sampleRate * 0.2); let m = 0; for (let i = 0; i < n; i++) if (Math.abs(d[i]) > Math.abs(d[m])) m = i; A.off = m / b.sampleRate - MARK; A.bank = b; A.busy = 0; }).catch(() => { A.busy = 0; A.fail = Date.now(); }); };

  /* ---------- 接線：音效與配樂各走一路，最後共用一個限幅器，大場面也不會破音 ---------- */
  A.unlock = () => {
    if (A.ctx) { if (A.ctx.state !== 'running' && A.ctx.resume) A.ctx.resume().catch(() => {}); if (!A.bank && !A.busy && Date.now() - (A.fail || 0) > 4000) A.load(); return; }
    const C = globalThis.AudioContext || globalThis.webkitAudioContext; if (!C) return;
    try {
      const c = (A.ctx = new C()), G = (v, to) => { const g = c.createGain(); g.gain.value = v; g.connect(to); return g; }, D = (th, ra, at, re, kn, to) => { const d = c.createDynamicsCompressor(); d.threshold.value = th; d.ratio.value = ra; d.attack.value = at; d.release.value = re; d.knee.value = kn; d.connect(to); return d; };
      A.lim = D(-3, 20, 0.001, 0.09, 2, G(0.93, c.destination)); A.gs = G(1, D(-10, 3.5, 0.002, 0.11, 8, A.lim)); A.dk = G(1, A.lim); A.lp = c.createBiquadFilter(); A.lp.type = 'lowpass'; A.lp.frequency.value = 18000; A.lp.connect(A.dk); A.gm = G(1, A.lp);
      A.vol(); if (c.resume) c.resume().catch(() => {}); A.ok = true; A.load(); if (A.want) A.music(A.want);
    } catch (e) { A.ctx = null; }
  };
  A.vol = () => { if (!A.ctx) return; A.gs.gain.value = A.sfx * 1.3; A.gm.gain.value = A.mus * 1.05; if (A.mus > 0 && A.want && !A.src) { A.cur = ''; A.music(A.want); } };

  /* ---------- 音效 ---------- */
  // k 名稱、v 音量、r 變速、pan 左右；同名有好幾個版本時輪流放，不會連續重複
  A.play = (k, v, r, pan) => {
    if (A.log) A.log.push([k, v === undefined ? 1 : v, r || 1]); if (!A.ok || !A.bank || A.sfx <= 0) return; const L = SF.CUT.clips[k]; if (!L) return; const c = A.ctx, t = c.currentTime; if (A.last[k] && t - A.last[k] < 0.045) return; v = Math.min(1.3, v === undefined ? 1 : v); if (v < 0.03 || A.n > (v < 0.35 ? 14 : 24)) return; A.last[k] = t;
    const i = (A.turn[k] = L.length > 1 ? ((A.turn[k] || 0) + 1 + Math.floor(rnd() * (L.length - 1))) % L.length : 0), q = L[i], s = c.createBufferSource(), g = c.createGain(); s.buffer = A.bank; s.playbackRate.value = (r || 1) * (0.965 + rnd() * 0.07); g.gain.value = v; s.connect(g); let out = g; if (pan && c.createStereoPanner) { out = c.createStereoPanner(); out.pan.value = U.clamp(pan, -0.6, 0.6); g.connect(out); } out.connect(A.gs);
    A.n++; s.onended = () => { A.n--; s.disconnect(); g.disconnect(); if (out !== g) out.disconnect(); }; s.start(0, Math.max(0, A.off + q[0]), q[1]);
  };
  // 角色嗓音：o 挨打、u 必殺、l 笑、d 慘叫。同一個人不會一直叫
  A.voice = (f, kind, v, gap, pan) => { if (!f || !f.def) return; const t = Date.now(), k = kind + '_' + f.def.id; A.vt = A.vt || {}; if (t - (A.vt[f.def.id] || 0) < (gap === undefined ? 1100 : gap)) return; A.vt[f.def.id] = t; A.play(k, v, f.sick ? 0.78 : 1, pan); };
  A.maybe = (p) => rnd() < p;
  // 重擊瞬間把配樂壓下去，拳頭才會「進到」音樂裡面
  A.duck = (to, rel) => { if (!A.ok) return; const g = A.dk.gain, t = A.ctx.currentTime; if (A.dkT && t < A.dkT) return; A.dkT = t + 0.1; g.cancelScheduledValues(t); g.setValueAtTime(to, t); g.setTargetAtTime(1, t + 0.06, rel || 0.14); };

  /* ---------- 配樂：兩軌同時放，激烈的那一軌跟著戰況進出 ---------- */
  const stop = (o, sec) => { if (!o) return; const t = A.ctx.currentTime; o.g.gain.cancelScheduledValues(t); o.g.gain.setTargetAtTime(0, t, sec / 3); setTimeout(() => { for (const s of o.s) try { s.stop(); s.disconnect(); s.buffer = null; } catch (e) { /* 已停止 */ } o.s.length = 0; o.g.disconnect(); }, sec * 1500); };
  A.music = (k) => {
    A.want = k; const id = A.songOf(k); if (!A.ok || A.mus <= 0) { if (A.ok && A.src) { stop(A.src, 0.4); A.src = null; A.cur = ''; } return; } if (A.cur === id) return; A.cur = id; A.heat = 0; A.hit = 0; if (A.src) A.rel = Date.now() + 1100; stop(A.src, 0.7); A.src = null; if (A.cache && A.cache.id !== id) A.cache = null; if (!id) return;
    const go = (B) => { if (A.cur !== id || A.src) return; const c = A.ctx, t = c.currentTime + 0.05, T = SF.CUT.songs[id], g = c.createGain(), h = c.createGain(), o = { s: [], g, h, id }; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + 0.35); g.connect(A.gm); h.gain.value = 0; h.connect(g); B.forEach((b, i) => { const s = c.createBufferSource(); s.buffer = b; s.loop = true; s.loopStart = PAD; s.loopEnd = PAD + T; s.connect(i ? h : g); s.start(t, PAD); o.s.push(s); }); A.src = o; A.mr = A.mf = 0; };
    const now = A.cache && A.cache.id === id ? A.cache.b : null; if (now) return go(now);
    // 等上一首淡出、放掉記憶體之後才解開下一首，而且一軌一軌來。選單沒有戰況，用不到激烈的那一軌
    const need = k === 'menu' || A.lite ? ['_base'] : ['_base', '_hot'], got = need.map((q) => get(id + q)), b = []; for (const q of got) q.catch(() => {});
    (async () => { for (const q of got) { const raw = await q, w = (A.rel || 0) - Date.now(); if (w > 0) await new Promise((y) => setTimeout(y, w)); if (A.cur !== id) return; b.push(await decode(raw)); } if (A.cur !== id) return; A.cache = { id, b }; go(b); })().catch(() => { if (A.cur === id) { A.cur = ''; setTimeout(() => { if (A.want === k && !A.src) A.music(k); }, 5000); } });
  };
  A.stir = (x) => { A.hit = Math.min(1.2, A.hit + x); };
  // 戰況熱度 0 到 1：最後三十秒、有人快倒下、剛剛打得很兇、剩沒幾個人
  A.temp = (w, h) => {
    const R = w.rules, L = w.fighters.filter((f) => f.active()), low = Math.min(1, ...L.filter((f) => !h || f === h || f.team !== h.team).map((f) => f.hp / f.hpMax)); let k = A.hit * 0.5; const tot = (SF.mode(R.mode) || {}).time || 0;
    if (R.over) return 0.2; if (tot && R.time > 0) { k += 0.35 * (1 - R.time / (tot * 60)); if (R.time < 1800) k = 1; } if (h && h.hp / h.hpMax < 0.35 && h.active()) k += 0.42; else if (w.fighters.length === 2 && low < 0.35) k += 0.5;
    if (R.mode === 'duel' && SF.Game.round) k += 0.18 * (SF.Game.round.n - 1); if (R.mode === 'royale') k += L.length <= 2 ? 1 : L.length === 3 ? 0.6 : 0; if (R.mode === 'infect') k += 0.5 * (w.fighters.filter((f) => f.sick).length / w.fighters.length); if ((R.mode === 'zone' && Math.max(...R.pt) > 80) || (R.mode === 'flag' && Math.max(...R.pt) >= 2)) k += 0.45; if (R.mode === 'king' && h && R.king === h) k += 0.3; return Math.min(1, k);
  };
  A.mood = (slow, fast, heat, dt) => {
    if (!A.ok || !A.src) return; const t = A.ctx.currentTime, f = slow < 0.6 ? 650 : 18000, r = (fast ? 1.05 : 1) * (slow < 0.3 ? 0.88 : 1); if (A.mf !== f) { A.mf = f; A.lp.frequency.setTargetAtTime(f, t, slow < 0.6 ? 0.02 : 0.1); } if (A.mr !== r) { A.mr = r; for (const s of A.src.s) s.playbackRate.setTargetAtTime(r, t, slow < 0.3 ? 0.04 : 0.2); }
    dt = dt || 0.016; A.hit *= Math.exp(-dt / 3.2); const go = heat || 0; A.heat += (go - A.heat) * (1 - Math.exp(-dt / (go > A.heat ? 0.7 : 3.5))); const v = U.smooth(U.sat((A.heat - 0.12) / 0.6)); if (Math.abs(v - (A.src.v || 0)) > 0.015) { A.src.v = v; A.src.h.gain.setTargetAtTime(v, t, 0.08); }
  };
  A.hush = (sec) => { if (!A.ok) return; const g = A.dk.gain, t = A.ctx.currentTime; A.dkT = t + sec; g.cancelScheduledValues(t); g.setTargetAtTime(0.12, t, 0.08); g.setTargetAtTime(1, t + sec, 0.5); };
  A.pause = (p) => { if (A.ctx && A.ctx.suspend) (p ? A.ctx.suspend() : A.ctx.resume()).catch(() => {}); };
  // 裝到主畫面的人：趁選單沒事，把其他歌先存進手機，之後離線也有音樂
  A.stock = () => { const n = navigator.connection; if (A.stocked || !A.bank || !SF.PWA || (n && (n.saveData || /2g/.test(n.effectiveType || '')))) return; A.stocked = 1; const L = ['sfx'].concat(Object.values(MAP).flatMap((id) => [id + '_base', id + '_hot'])); (async () => { for (const k of L) { try { await (await fetch(A.file(k))).arrayBuffer(); } catch (e) { return; } await new Promise((y) => setTimeout(y, 400)); } })(); };
  if (globalThis.document && globalThis.fetch) A.load();
})();
