// 連線對戰的核心：封包、可靠訊息、輸入同步、房間。不碰畫面也不碰瀏覽器，所以能在測試裡跑
// 做法：兩邊只交換「按了什麼」，各自用同一套戰鬥程式算出一樣的結果
(function () {
  const { U } = SF, N = (SF.Net = {}), enc = new TextEncoder(), dec = new TextDecoder();
  N.VER = '/*SIMV*/dev'; N.MAX = 4;
  // 給人看的版本編號（src/VERSION）與這一份檔案的編號，建置時填入；能不能連線只看上面的 VER
  N.REL = '/*REL*/0.0.0'; N.BUILD = '/*BUILD*/dev'; N.rel = (v) => (/^\d{1,4}(\.\d{1,4}){1,2}$/.test(v) ? v : ''); // 對方傳來的編號要先檢查格式
  N.newer = (a, b) => { const p = (v) => (N.rel(v) || '0').split('.').map(Number), A = p(a), B = p(b); for (let i = 0; i < 3; i++) { const d = (A[i] || 0) - (B[i] || 0); if (d) return d; } return 0; };
  /* ---------- 玩家名稱：最多十個字，只收英文、中文、數字。別人傳來的名字也一律先過這一關 ---------- */
  N.NAMEMAX = 10; const BADCH = /[^A-Za-z0-9\u3400-\u4dbf\u4e00-\u9fff]/g;
  N.name = (v) => (typeof v === 'string' ? v.slice(0, 200).normalize('NFKC').replace(BADCH, '').slice(0, N.NAMEMAX) : '');
  N.nameOk = (v) => typeof v === 'string' && v.length > 0 && v.length <= N.NAMEMAX && N.name(v) === v;
  N.same = (a, b) => a.toLowerCase() === b.toLowerCase(); // 大小寫不同也算同名
  // 撞名就在後面加數字，直到沒有人用
  N.uniq = (v, L) => { let s = v; for (let i = 2; L.some((q) => N.same(q, s)); i++) { const t = String(i); s = v.slice(0, N.NAMEMAX - t.length) + t; } return s; };
  // 電腦玩家的名字：中英文介面看到的都一樣，連線時才對得起來
  N.BOTS = 'Mochi Boba Taro Kiwi Pixel Nugget Waffle Tofu Biscuit Comet Pickle Noodle Sprout Peanut Miso Yuzu Dango Pepper Bean Turbo Gizmo Latte Maple Rocket'.split(' ');
  // 一份席位名單：空著的名字補上電腦的名字，並保證沒有人同名
  N.fill = (L, r) => { const used = [], P = U.shuffle(N.BOTS, r || Math.random); return L.map((v) => { const s = N.uniq(v || P.find((q) => !used.some((k) => N.same(k, q)) && !L.some((k) => k && N.same(k, q))) || 'Bot', used); used.push(s); return s; }); };
  N.now = () => performance.now();
  const BIT = ['atk', 'skl', 'ult', 'jump', 'dash', 'item', 'jumpH'];
  // 一步的輸入壓成三個位元組：方向兩個、按鈕一個
  N.pack = (i) => { if (!i) return 0; let b = 0; BIT.forEach((k, n) => { if (i[k]) b |= 1 << n; }); const q = (v) => (U.clamp(Math.round((v || 0) * 127), -127, 127) + 128) & 255; return (q(i.mx) << 16) | (q(i.mz) << 8) | b; };
  N.unpack = (v) => { if (!v) return null; const o = { mx: ((v >> 16) - 128) / 127, mz: (((v >> 8) & 255) - 128) / 127 }; BIT.forEach((k, n) => { if (v & (1 << n)) o[k] = 1; }); return o; };
  const NEUT = N.pack({ mx: 0, mz: 0 });

  /* ---------- 一位對手的連線：可以同時有「直連」和「中繼」兩條路 ---------- */
  const T = { INPUT: 1, CTL: 2, ACK: 3, PING: 4, PONG: 5 };
  class Peer {
    constructor(id) { this.id = id; this.paths = []; this.seq = 0; this.out = []; this.inq = new Map(); this.want = 1; this.last = N.now(); this.born = this.last; this.onctl = this.oninput = this.onpath = () => {}; this.dead = false; }
    add(p) { p.rtt = 0; p.dev = 0; p.rx = N.now(); p.pt = 0; p.up = true; this.paths.push(p); p.onmsg = (u) => { try { this.rx(p, u); } catch (e) { console.warn('net', e); } }; p.onclose = () => { p.up = false; this.paths = this.paths.filter((q) => q !== p); this.onpath(this); }; this.ping(p); this.onpath(this); }
    // 直連優先；直連突然沒聲音就先走中繼
    best() { const t = N.now(); let b = null; for (const p of this.paths) if (p.up && (!b || (p.direct && t - p.rx < 1500))) b = p; return b; }
    get direct() { const b = this.best(); return !!(b && b.direct); }
    get rtt() { const b = this.best(); return b ? b.rtt : 0; }
    get lag() { const b = this.best(); return b ? b.rtt / 2 + b.dev : 0; }
    tx(u) { const b = this.best(); if (b) try { b.send(u); } catch (e) { /* 這條路壞了，等下一次重送 */ } return b; }
    ctl(o) { if (this.dead) return; const s = (this.seq = (this.seq + 1) & 0xffff || 1), j = enc.encode(JSON.stringify(o)), u = new Uint8Array(j.length + 3); u[0] = T.CTL; u[1] = s >> 8; u[2] = s & 255; u.set(j, 3); this.out.push({ s, u, t: N.now() }); this.tx(u); }
    ping(p) { const t = N.now(); p.pt = t; const u = new Uint8Array(5), v = new DataView(u.buffer); u[0] = T.PING; v.setUint32(1, t >>> 0); try { p.send(u); } catch (e) { /* 略過 */ } }
    tick() { const t = N.now(); for (const p of this.paths) if (t - p.pt > (p.direct ? 500 : 1000)) this.ping(p); const w = 350 + this.rtt * 1.5; for (const m of this.out) if (t - m.t > w) { m.t = t; this.tx(m.u); } }
    rx(p, u) {
      const t = N.now(); p.rx = this.last = t; if (!u.length || u.length > 60000) return; const v = new DataView(u.buffer, u.byteOffset, u.length);
      if (u[0] === T.INPUT) this.oninput(this, u);
      else if (u[0] === T.PING) { const q = u.slice(); q[0] = T.PONG; p.send(q); }
      else if (u[0] === T.PONG) { const r = (t >>> 0) - v.getUint32(1); if (r >= 0 && r < 20000) { if (!p.rtt) { p.rtt = r || 1; p.dev = r / 4; } else { p.dev = U.lerp(p.dev, Math.abs(r - p.rtt), 0.25); p.rtt = U.lerp(p.rtt, r, 0.2); } } }
      else if (u[0] === T.ACK) { const s = v.getUint16(1); this.out = this.out.filter((m) => ((m.s - s) & 0xffff) < 0x8000 && m.s !== s); }
      else if (u[0] === T.CTL) {
        const s = v.getUint16(1), d = (s - this.want) & 0xffff; if (d < 256) this.inq.set(s, u.slice(3));
        while (this.inq.has(this.want)) { const j = this.inq.get(this.want); this.inq.delete(this.want); this.want = (this.want + 1) & 0xffff || 1; let o = null; try { o = JSON.parse(dec.decode(j)); } catch (e) { /* 壞掉的訊息丟掉 */ } if (o && typeof o === 'object') this.onctl(this, o); }
        const a = (this.want - 1) & 0xffff || 0xffff; this.tx(new Uint8Array([T.ACK, a >> 8, a & 255]));
      }
    }
    close() { if (this.dead) return; this.dead = true; for (const p of this.paths.slice()) try { p.close(); } catch (e) { /* 略過 */ } this.paths = []; }
  }
  N.Peer = Peer;

  /* ---------- 一場戰鬥的輸入同步 ---------- */
  // hum：真人的席位；me：自己的席位；每一步都要湊齊所有真人的輸入才往前算
  class Sync {
    constructor(o) { this.ep = o.ep; this.hum = o.hum; this.me = o.me; this.D = o.D || 4; this.buf = {}; this.have = {}; this.drop = {}; for (const h of o.hum) { this.buf[h] = []; this.have[h] = 0; } this.t = 0; this.pk = new Map(); this.stall = 0; this.hash = new Map(); this.sent = 0; this.st = 0; }
    // 把目前的按鍵排進 D 步之後；延遲變大時多補一格，變小時少送一格
    push(inp) { const b = this.buf[this.me]; let n = 0; if (this.me in this.drop) return; while (this.have[this.me] <= this.t + this.D) { b[this.have[this.me]++] = n++ ? (N.pack(inp) & ~0x3f) | 0 : N.pack(inp); } return n > 0; }
    gone(h) { return h in this.drop && this.drop[h] <= this.t; }
    ready() { for (const h of this.hum) if (!this.gone(h) && this.have[h] <= this.t) return false; return true; }
    waiting() { return this.hum.filter((h) => !this.gone(h) && this.have[h] <= this.t); }
    margin() { let m = 99; for (const h of this.hum) if (h !== this.me && !this.gone(h)) m = Math.min(m, this.have[h] - this.t); return m === 99 ? 0 : m; }
    // 取出這一步每個席位的輸入
    take(n) { const L = new Array(n).fill(null); for (const h of this.hum) if (!this.gone(h)) { L[h] = N.unpack(this.buf[h][this.t] || NEUT); if (this.t > 600) this.buf[h][this.t - 600] = 0; } this.t++; return L; }
    leave(h, from) { if (!(h in this.drop)) this.drop[h] = from === undefined ? this.have[h] : from; }
    st4(p) { let s = this.pk.get(p); if (!s) { s = { ack: {}, sent: {}, path: null, t: 0, mg: 0 }; for (const h of this.hum) s.ack[h] = s.sent[h] = 0; this.pk.set(p, s); } return s; }
    // own：這一端負責轉交的席位
    send(p, own) {
      const s = this.st4(p), b = p.best(); if (!b) return; const now = N.now(); if (b !== s.path) { s.path = b; for (const h of this.hum) s.sent[h] = s.ack[h]; }
      const sec = []; let len = 7 + this.hum.length * 4 + 1; for (const h of own) { let f = b.direct ? s.ack[h] : s.sent[h]; f = Math.max(f, this.have[h] - 590); const c = Math.min(this.have[h] - f, b.direct ? 60 : 200); if (c > 0) { sec.push([h, f, c]); len += 5 + c * 3; } }
      if (!sec.length && now - s.t < 60) return; if (!b.direct && now - s.t < 30) return;
      const u = new Uint8Array(len); let i = 0; const w3 = (v) => { u[i++] = (v >> 16) & 255; u[i++] = (v >> 8) & 255; u[i++] = v & 255; };
      u[i++] = T.INPUT; u[i++] = this.ep; w3(this.t); u[i++] = U.clamp(this.margin(), -100, 100) + 128; u[i++] = this.hum.length; for (const h of this.hum) { u[i++] = h; w3(this.have[h]); }
      u[i++] = sec.length; for (const [h, f, c] of sec) { u[i++] = h; w3(f); u[i++] = c; for (let k = 0; k < c; k++) w3(this.buf[h][f + k] || NEUT); s.sent[h] = f + c; } s.t = now; b.send(u);
    }
    // may：這位對手有資格提供的席位
    recv(p, u, may) {
      const s = this.st4(p); let i = 2; const r3 = () => { const v = (u[i] << 16) | (u[i + 1] << 8) | u[i + 2]; i += 3; return v; }; s.rt = r3(); s.mg = U.lerp(s.mg, u[i++] - 128, 0.1); const na = u[i++]; for (let k = 0; k < na; k++) { const h = u[i++], v = r3(); if (h in s.ack && v <= this.have[h]) s.ack[h] = Math.max(s.ack[h], v); }
      const ns = u[i++]; for (let k = 0; k < ns; k++) { const h = u[i++], f = r3(), c = u[i++]; if (i + c * 3 > u.length) return; const ok = may.includes(h) && !(h in this.drop && this.drop[h] <= f) && f <= this.have[h] && f + c < this.t + 700; for (let j = 0; j < c; j++) { const v = r3(); if (ok && f + j === this.have[h] && !(h in this.drop && f + j >= this.drop[h])) { this.buf[h][f + j] = v; this.have[h]++; } } }
    }
    // 走快了就稍微放慢，走慢了就追上
    rate() { let m = 0, n = 0; for (const [, s] of this.pk) if (s.rt !== undefined) { m += s.mg; n++; } if (!n) return 1; this.mm = U.lerp(this.mm === undefined ? this.margin() : this.mm, this.margin(), 0.1); const d = (this.mm - m / n) / 2; if (d > 20) return 2.5; return 1 + U.clamp(d * 0.02, -0.08, 0.12); }
  }
  N.Sync = Sync;
  // 戰況指紋：兩邊每兩秒比一次，不一樣就代表走散了
  const f64 = new Float64Array(1), i32 = new Int32Array(f64.buffer); N.hash = (w) => { let h = 2166136261; const m = (v) => { f64[0] = +v || 0; h = Math.imul(h ^ i32[0], 16777619); h = Math.imul(h ^ i32[1], 16777619); }; m(w.t); for (const f of w.fighters) { m(f.x); m(f.y); m(f.z); m(f.vx); m(f.vy); m(f.vz); m(f.dir); m(f.hp); m(f.ult); m(f.score); m(f.sf); m(f.mf); } m(w.projs.length); m(w.items.length); m(w.zones.length); m(w.rules.time); return h >>> 0; };

  /* ---------- 房間：開房的人是主機，負責設定、轉交、判斷誰離線 ---------- */
  const MODES = SF.MODES.filter((m) => m.online).map((m) => m.id), AWAY = 8000, LOST = 10000;
  class Room {
    // on：{ change, start, over, note } 畫面端的回呼
    constructor(host, hero, on, name) { this.name = N.name(name); this.host = host; this.on = on; this.peers = []; this.cfg = { mode: 'ffa', stage: 'random', lv: 1, items: 1, side: 0 }; this.pid = host ? 0 : -1; this.P = host ? [{ pid: 0, hero, ready: 1, name: this.name }] : []; this.hero = hero; this.ready = 0; this.sync = null; this.stash = []; this.busy = false; this.ep = 0; this.D = 4; this.extra = 0; this.dt = 0; this.dead = false; }
    get me() { return this.P.find((p) => p.pid === this.pid); }
    // 房間裡看到的名字：沒取名就用座位編號
    nameOf(pid) { const p = this.P.find((q) => q.pid === pid); return (p && p.name) || `P${pid + 1}`; }
    taken(v, pid) { return this.P.some((q) => q.pid !== pid && N.same(this.nameOf(q.pid), v)); }
    // 改名：空白代表用回座位編號。跟別人同名就不改，回傳 false；最後由房主決定
    rename(v) { const nm = N.name(v), me = this.me; if (!me || this.taken(nm || `P${this.pid + 1}`, this.pid)) return false; if (this.host) { this.name = me.name = nm; this.share(); } else this.peers[0] && this.peers[0].ctl({ k: 'name', v: nm }); return true; }
    peer(pid) { return this.peers.find((p) => p.pid === pid); }
    attach(p) {
      this.peers.push(p); p.onctl = (q, o) => this.ctl(q, o); p.oninput = (q, u) => this.input(q, u); p.onpath = () => this.on.change(); if (!this.host) { p.pid = 0; p.ctl({ k: 'hi', v: N.VER, n: N.REL, hero: this.hero, name: this.name }); }
    }
    all(o, x) { for (const p of this.peers) if (p !== x && (p.pid >= 0 || !this.host)) p.ctl(o); }
    share() { if (!this.host) return; this.all({ k: 'room', P: this.P, cfg: this.cfg, busy: this.busy }); this.on.change(); }
    max() { return this.cfg.mode === 'duel' ? 2 : N.MAX; }
    set(k, v) { if (!this.host || this.busy) return; if (k === 'mode' && v === 'duel' && this.P.length > 2) return; this.cfg[k] = v; if (k === 'mode' && this.cfg.stage !== 'random' && !SF.fit(v, this.cfg.stage)) this.cfg.stage = 'random'; this.share(); }
    pick(hero) { this.hero = hero; if (this.host) { this.me.hero = hero; this.share(); } else this.tell(); }
    tell() { const p = this.peers[0]; if (p) p.ctl({ k: 'me', hero: this.hero, ready: this.ready }); if (this.me) { this.me.hero = this.hero; this.me.ready = this.ready; } this.on.change(); }
    setReady(v) { this.ready = v ? 1 : 0; if (!this.host) this.tell(); }
    canStart() { return this.host && !this.busy && this.P.length > 1 && this.P.every((p) => p.ready); }
    ctl(p, o) {
      if (this.dead) return;
      if (o.k === 'rtc') { if (this.rtc) this.rtc(p, o); return; }
      const hero = (h) => (SF.ROSTER.some((r) => r.id === h) ? h : 'rumble');
      if (this.host) {
        if (o.k === 'hi') { if (p.pid >= 0) return; const why = o.v !== N.VER ? 'ver' : this.P.length >= this.max() ? 'full' : ''; if (why) { p.ctl({ k: 'no', why, n: N.REL }); if (why === 'ver') this.on.note('ver', N.rel(o.n)); setTimeout(() => this.lose(p), 1500); return; } let i = 1; while (this.P.some((q) => q.pid === i)) i++; p.pid = i; { const def = `P${i + 1}`, nm = N.name(o.name), s = N.uniq(nm || def, this.P.map((q) => this.nameOf(q.pid))); this.P.push({ pid: i, hero: hero(o.hero), ready: 0, name: s === def ? '' : s }); } p.ctl({ k: 'yes', pid: i }); this.on.note('join', i); this.share(); return; }
        const q = this.P.find((x) => x.pid === p.pid); if (!q) return;
        if (o.k === 'me') { q.hero = hero(o.hero); q.ready = o.ready ? 1 : 0; this.share(); }
        else if (o.k === 'name') { const nm = N.name(o.v); if (this.taken(nm || `P${p.pid + 1}`, p.pid)) p.ctl({ k: 'noname' }); else if (nm !== q.name) { q.name = nm; this.share(); } }
        else if (o.k === 'bye') this.lose(p, 'bye');
        else if (o.k === 'h' && this.sync && o.e === this.sync.ep) this.check(p, o);
      } else {
        if (o.k === 'yes') { this.pid = o.pid | 0; this.on.change(); }
        else if (o.k === 'no') { this.on.over(o.why === 'full' ? 'full' : 'ver', N.rel(o.n)); this.close(); }
        else if (o.k === 'noname') this.on.note('name');
        else if (o.k === 'back') { this.on.over('back'); this.close(); }
        else if (o.k === 'room') { if (!Array.isArray(o.P) || !o.cfg) return; this.P = o.P.slice(0, N.MAX).map((x) => ({ pid: x.pid | 0, hero: hero(x.hero), ready: x.ready ? 1 : 0, rtt: +x.rtt || 0, dir: x.dir ? 1 : 0, name: N.name(x.name) })); { const used = []; for (const q of this.P) { const s = N.uniq(this.nameOf(q.pid), used); used.push(s); if (s !== `P${q.pid + 1}`) q.name = s; } } this.cfg = { mode: MODES.includes(o.cfg.mode) ? o.cfg.mode : 'ffa', stage: o.cfg.stage === 'random' || SF.STAGES.some((s) => s.id === o.cfg.stage) ? o.cfg.stage : 'random', lv: U.clamp(o.cfg.lv | 0, 0, 2), items: o.cfg.items ? 1 : 0, side: o.cfg.side ? 1 : 0 }; this.busy = !!o.busy; if (this.me) { this.hero = this.me.hero; this.name = this.me.name; } this.on.change(); }
        else if (o.k === 'go') { const m = this.valid(o.m); if (m) this.launch(m); }
        else if (o.k === 'd') { this.D = U.clamp(o.v | 0, 2, 20); if (this.sync) this.sync.D = this.D; }
        else if (o.k === 'drop') { if (this.sync && o.e === this.sync.ep) { this.sync.leave(o.i | 0, o.f | 0); this.left.add(this.own[o.i | 0]); this.on.note('left', this.own[o.i | 0]); } else this.stash.push(o); }
        else if (o.k === 'away') this.on.note('away');
        else if (o.k === 'redo') { this.on.note('redo'); this.on.redo(o.e | 0, o.s >>> 0); }
        else if (o.k === 'bye') this.lose(p, 'bye');
      }
    }
    valid(m) { if (!m || !Array.isArray(m.players) || m.players.length < 2 || m.players.length > 6 || !MODES.includes(m.mode) || !SF.fit(m.mode, m.stage)) return null; const ids = (x) => SF.ROSTER.some((r) => r.id === x); if (!m.players.every((p) => p && ids(p.id))) return null; const nm = N.fill(m.players.map((p, i) => N.name(p.name) || (p.pid >= 0 ? `P${(p.pid | 0) + 1}` : N.BOTS[i])), Math.random); return { mode: m.mode, stage: m.stage, seed: m.seed | 0, items: !!m.items, slow: m.slow ? 1 : 0, ep: m.ep & 255, D: U.clamp(m.D | 0, 2, 20), players: m.players.map((p, i) => ({ id: p.id, name: nm[i], team: p.team | 0, pid: p.pid === undefined || p.pid === null ? -1 : p.pid | 0, lv: U.clamp(p.lv | 0, 0, 2) })) }; }
    // 主機排好席位後開打
    start(slow) {
      if (!this.canStart()) return; const c = this.cfg, n = SF.mode(c.mode).n, H = this.P.slice(0, n), r = Math.random, L = new Array(n).fill(null), TM = c.mode === 'zone' || c.mode === 'flag' || c.mode === 'duo', order = TM ? (c.side ? [0, 1, 2, 3] : n === 4 ? [0, 2, 1, 3] : [0, 2, 4, 1]) : [0, 1, 2, 3, 4, 5]; H.forEach((p, i) => { L[order[i]] = { id: p.hero, pid: p.pid }; });
      const rest = U.shuffle(SF.ROSTER.map((f) => f.id).filter((x) => !H.some((p) => p.hero === x)), r); for (let i = 0; i < n; i++) { if (!L[i]) L[i] = { id: rest.pop() || 'rumble', pid: -1 }; L[i].team = TM ? i % 2 : i; L[i].lv = c.lv; }
      { const nm = N.fill(L.map((p) => (p.pid >= 0 ? this.nameOf(p.pid) : '')), r); L.forEach((p, i) => (p.name = nm[i])); }
      this.pace(1); const m = { mode: c.mode, stage: !SF.fit(c.mode, c.stage) ? ((L) => L[Math.floor(r() * L.length)].id)(SF.fits(c.mode)) : c.stage, seed: (r() * 1e9) | 0, items: !!c.items, slow: slow ? 1 : 0, players: L, ep: (this.ep + 1) & 255, D: this.D }; this.all({ k: 'go', m }); this.launch(this.valid(m)); this.share();
    }
    launch(m) { this.busy = true; this.m = m; this.ep = m.ep; this.D = m.D; this.ready = 0; for (const p of this.P) p.ready = p.pid === 0 ? 1 : 0; this.out = false; this.left = new Set(); this.on.start(m); }
    // 每個回合開始時建立新的同步
    begin(first) { if (!first) this.ep = (this.ep + 1) & 255; const m = this.m, hum = [], own = {}; m.players.forEach((p, i) => { if (p.pid >= 0) { hum.push(i); own[i] = p.pid; } }); this.own = own; const me = m.players.findIndex((p) => p.pid === this.pid); this.sync = new Sync({ ep: this.ep, hum, me, D: this.D }); this.tt = N.now(); const S = this.stash; this.stash = []; for (const x of S) if (!x.u && x.e === this.ep) { this.sync.leave(x.i | 0, x.f | 0); this.left.add(own[x.i | 0]); } for (const h of hum) if (this.left.has(own[h])) this.sync.leave(h, 0); for (const x of S) { if (x.u) { if (x.u[1] === this.ep) this.input(x.p, x.u); else if (((x.u[1] - this.ep) & 255) < 128) this.stash.push(x); } } return this.sync; }
    end() { this.sync = null; }
    // 回到房間
    lobby() { this.sync = null; this.stash = []; this.busy = false; this.share(); if (!this.host) this.tell(); }
    input(p, u) { const s = this.sync; if (u.length < 8) return; if (s && u[1] === s.ep) { const may = this.host ? s.hum.filter((h) => this.own[h] === p.pid) : s.hum.filter((h) => h !== s.me); s.recv(p, u, may); } else if ((!s && this.busy) || (s && ((u[1] - s.ep) & 255) < 4)) { this.stash.push({ p, u: u.slice() }); if (this.stash.length > 400) this.stash.shift(); } }
    flush() { const s = this.sync; if (!s) return; for (const p of this.peers) { if (this.host && p.pid < 0) continue; s.send(p, this.host ? s.hum.filter((h) => this.own[h] !== p.pid) : [s.me]); } }
    // 每走一步後記錄指紋
    stamp(w) { const s = this.sync; if (!s || w.t % 120) return; const h = N.hash(w); s.hash.set(w.t, h); if (s.hash.size > 12) s.hash.delete(s.hash.keys().next().value); if (!this.host) this.all({ k: 'h', e: s.ep, f: w.t, h }); else if (s.late) { const L = s.late; s.late = []; for (const x of L) this.check(x[0], x[1]); } }
    check(p, o) { const s = this.sync, h = s.hash.get(o.f); if (h === undefined) { if (o.f > s.t) (s.late = s.late || []).push([p, o]); return; } if (h !== o.h && !s.bad) { s.bad = 1; this.on.note('desync'); const sd = (Math.random() * 1e9) >>> 0, e = (this.ep + 1) & 255; this.all({ k: 'redo', e, s: sd }); this.on.redo(e, sd); } }
    // 依照最慢的那條線決定按鍵要排多後面，大家用同一個數字才公平
    pace(now) { if (!this.host) return; const L = this.peers.filter((p) => p.pid >= 0 && !p.dead).map((p) => p.lag + (p.direct ? 0 : 18)).sort((a, b) => b - a); if (!L.length) return; const v = U.clamp(Math.ceil((L[0] + (L[1] || 0) * (L.length > 1 ? 1 : 0)) / 16.7) + 2 + this.extra, 3, 16); if (now || v > this.D) this.D = v; else if (v < this.D - 1) this.D--; else return; if (this.sync) this.sync.D = this.D; if (!now) this.all({ k: 'd', v: this.D }); }
    tick() {
      if (this.dead) return; const t = N.now(); for (const p of this.peers.slice()) { p.tick(); if (t - p.last > LOST || (!p.paths.length && t - p.last > 3000 && t - p.born > 3000)) this.lose(p, 'lost'); }
      if (this.host && t - this.dt > 2000) { this.dt = t; if (this.sync) { if (this.jam > 2) { this.extra = Math.min(5, this.extra + 1); this.calm = t; } else if (this.extra && t - (this.calm || 0) > 20000) { this.extra--; this.calm = t; } this.jam = 0; this.pace(); } else { let c = 0; for (const q of this.P) { const p = this.peer(q.pid); if (p) { const r = Math.round(p.rtt), d = p.direct ? 1 : 0; if (r !== q.rtt || d !== q.dir) { q.rtt = r; q.dir = d; c = 1; } } } if (c) this.share(); } }
      const s = this.sync; if (s) { if (s.ready() || s.t !== s.lt) { s.lt = s.t; this.tt = t; } else if (t - this.tt > 70 && this.jt !== s.t) { this.jt = s.t; this.jam = (this.jam || 0) + 1; } else if (t - this.tt > AWAY) { const W = s.waiting().map((h) => this.own[h]); if (this.host || W.includes(0) || t - this.tt > AWAY * 1.7) { this.tt = t; W.forEach((q) => this.away(q)); } } }
    }
    get stalled() { return this.sync && !this.sync.ready() ? N.now() - this.tt : 0; }
    away(pid) { if (pid === this.pid) return; if (this.host) { const p = this.peer(pid); if (p) p.ctl({ k: 'away' }); this.dropPid(pid); } else this.solo(); }
    dropPid(pid) { this.left.add(pid); const s = this.sync; if (!s) return; for (const h of s.hum) if (this.own[h] === pid && !(h in s.drop)) { s.leave(h); if (this.host) this.all({ k: 'drop', e: s.ep, i: h, f: s.drop[h] }, this.peer(pid)); this.on.note('left', pid); } }
    // 主機不見了：剩下的人改由電腦接手，自己把這場打完
    solo() { const s = this.sync; this.out = true; if (s) for (const h of s.hum) if (h !== s.me) { this.left.add(this.own[h]); s.leave(h); } this.on.note('host'); for (const p of this.peers) p.close(); this.peers = []; }
    lose(p, why) { if (!this.peers.includes(p)) return; this.peers = this.peers.filter((q) => q !== p); p.close(); if (this.host) { if (p.pid >= 0) { if (this.sync || this.busy) this.dropPid(p.pid); else this.on.note('left', p.pid); this.P = this.P.filter((q) => q.pid !== p.pid); if (this.cfg.mode === 'duel' && this.P.length > 2) this.cfg.mode = 'ffa'; this.share(); } } else if (this.sync) this.solo(); else { this.on.over(why === 'bye' ? 'closed' : 'lost'); this.close(); } }
    close() { if (this.dead) return; this.dead = true; for (const p of this.peers) { p.ctl({ k: 'bye' }); setTimeout(() => p.close(), 400); } this.sync = null; if (this.onclose) this.onclose(); }
  }
  N.Room = Room;
})();
