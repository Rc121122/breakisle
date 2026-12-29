// 連線的管道：用 tailcat（不用帳號的 Tailscale）找到對方並交換訊息，接著盡量升級成兩支手機直接相連
(function () {
  const { U } = SF, N = SF.Net;
  N.ON = /*ONLINE*/0; N.TCV = '/*TCV*/'; N.BASE = './tailcat/'; N.DERP = 'https://tailcat.dev/derpmap.json';
  N.ICE = [{ urls: ['stun:stun.cloudflare.com:3478', 'stun:stun.l.google.com:19302'] }];
  N.ADDR = /tc[A-Za-z0-9_-]{24,600}/;
  N.addr = (s) => { const m = N.ADDR.exec(String(s || '').replace(/\s+/g, '')); return m ? m[0] : ''; };

  /* ---------- 載入 tailcat（第一次用到才下載，之後從手機裡拿） ---------- */
  const tc = (N.tc = { p: null, pct: 0 });
  tc.load = () => tc.p || (tc.p = (async () => {
    if (!globalThis.tailcatListen) {
      await new Promise((ok, no) => { const s = document.createElement('script'); s.src = N.BASE + 'wasm_exec.js?v=' + N.TCV; s.onload = ok; s.onerror = () => no(new Error('script')); document.head.appendChild(s); });
      const r = await fetch(N.BASE + 'main.wasm.gz?v=' + N.TCV); if (!r.ok || !r.body) throw new Error('wasm ' + r.status); const all = +r.headers.get('Content-Length') || 0; let got = 0;
      const seen = r.body.pipeThrough(new TransformStream({ transform(c, k) { got += c.byteLength; tc.pct = all ? Math.min(1, got / all) : 0; k.enqueue(c); } })).pipeThrough(new DecompressionStream('gzip')), buf = await new Response(seen).arrayBuffer();
      const go = new globalThis.Go(), up = new Promise((ok) => { globalThis.onTailcatReady = ok; }), { instance } = await WebAssembly.instantiate(buf, go.importObject); go.run(instance).then(() => { tc.p = null; }); await up;
    } tc.pct = 1;
  })().catch((e) => { tc.p = null; throw e; }));

  // tailcat 給的是位元組流，自己加上長度分段；寫入排隊，忙的時候合併成一次送
  const stream = (c) => {
    const p = { direct: false, onmsg() {}, onclose() {}, dead: false }; let q = [], busy = false;
    const pump = async () => { if (busy) return; busy = true; try { while (q.length) { const L = q; q = []; const u = new Uint8Array(L.reduce((a, b) => a + b.length + 2, 0)); let i = 0; for (const b of L) { u[i++] = b.length >> 8; u[i++] = b.length & 255; u.set(b, i); i += b.length; } await c.write(u); } } catch (e) { end(); } busy = false; };
    const end = () => { if (p.dead) return; p.dead = true; try { c.close(); } catch (e) { /* 已經關了 */ } p.onclose(); };
    p.send = (u) => { if (p.dead || u.length > 65000) return; q.push(u.slice()); if (q.length > 400) return end(); pump(); }; p.close = end;
    p.read = async () => { let b = new Uint8Array(0); try { for (;;) { const r = await c.read(); if (!r) break; const m = new Uint8Array(b.length + r.length); m.set(b); m.set(r, b.length); let i = 0; while (m.length - i >= 2) { const n = (m[i] << 8) | m[i + 1]; if (m.length - i - 2 < n) break; p.onmsg(m.subarray(i + 2, i + 2 + n)); i += 2 + n; } b = m.slice(i); } } catch (e) { /* 斷線 */ } end(); }; return p;
  };
  N.stream = stream;

  /* ---------- 直連：透過已經通的 tailcat 交換連線資料 ---------- */
  N.direct = (room) => {
    const S = new Map(), P = () => globalThis.RTCPeerConnection;
    const open = (p, no) => { const o = { pc: new (P())({ iceServers: N.ICE }), no, ice: [], ok: false }; S.set(p, o); o.pc.onicecandidate = (e) => { if (e.candidate) p.ctl({ k: 'rtc', no, c: e.candidate.toJSON ? e.candidate.toJSON() : e.candidate }); }; o.pc.onconnectionstatechange = () => { if (/failed|closed/.test(o.pc.connectionState)) fail(p, o); }; o.pc.ondatachannel = (e) => wire(p, o, e.channel); return o; };
    const wire = (p, o, d) => { d.binaryType = 'arraybuffer'; const w = { direct: true, onmsg() {}, onclose() {}, send(u) { if (d.readyState === 'open' && d.bufferedAmount < 60000) d.send(u); }, close() { try { d.close(); o.pc.close(); } catch (e) { /* 略過 */ } } }; d.onopen = () => { o.ok = true; if (!p.dead) p.add(w); else w.close(); }; d.onmessage = (e) => w.onmsg(new Uint8Array(e.data)); d.onclose = () => { w.onclose(); fail(p, o); }; };
    const fail = (p, o) => { if (S.get(p) !== o) return; S.delete(p); try { o.pc.close(); } catch (e) { /* 略過 */ } if (room.host && !p.dead && o.no < 4) setTimeout(() => { if (!p.dead && !room.dead && !S.has(p)) call(p, o.no + 1); }, 4000); };
    const call = async (p, no) => { if (!P()) return; const o = open(p, no); wire(p, o, o.pc.createDataChannel('g', { ordered: false, maxRetransmits: 0 })); try { await o.pc.setLocalDescription(await o.pc.createOffer()); p.ctl({ k: 'rtc', no, d: { type: o.pc.localDescription.type, sdp: o.pc.localDescription.sdp } }); } catch (e) { fail(p, o); } setTimeout(() => { if (!o.ok) fail(p, o); }, 15000); };
    room.rtc = async (p, m) => {
      if (!P()) return; let o = S.get(p); try {
        if (m.d && m.d.type === 'offer' && !room.host) { if (o) { S.delete(p); o.pc.close(); } o = open(p, m.no); await o.pc.setRemoteDescription(m.d); o.rd = 1; await o.pc.setLocalDescription(await o.pc.createAnswer()); p.ctl({ k: 'rtc', no: m.no, d: { type: o.pc.localDescription.type, sdp: o.pc.localDescription.sdp } }); }
        else if (!o || o.no !== m.no) return; else if (m.d && m.d.type === 'answer' && room.host) { await o.pc.setRemoteDescription(m.d); o.rd = 1; } else if (m.c) { if (!o.rd) return void o.ice.push(m.c); await o.pc.addIceCandidate(m.c); }
        if (o.rd) for (const c of o.ice.splice(0)) await o.pc.addIceCandidate(c);
      } catch (e) { console.warn('rtc', e); }
    };
    return call;
  };

  /* ---------- 開房與加入 ---------- */
  // 回傳 { room, addr }；離開畫面太久再回來時用同一把鑰匙重開，邀請連結不會變
  N.create = async (hero, on, old, name) => {
    await tc.load(); const room = new N.Room(true, hero, on, name), call = N.direct(room); let srv = null, key = old || '';
    const listen = async () => { srv = await globalThis.tailcatListen({ derpMapURL: N.DERP, privateKey: key, onConnection: (c) => { if (room.dead) return c.close(); const s = stream(c), p = new N.Peer(-1); p.pid = -1; room.attach(p); p.add(s); s.read(); const pr = setInterval(() => { if (p.dead || room.dead) clearInterval(pr); else if (p.pid >= 0) { clearInterval(pr); call(p, 1); } }, 200); } }); key = room.key = srv.privateKeyJSON; room.addr = srv.addr; };
    await listen(); room.onclose = () => { try { srv.close(); } catch (e) { /* 略過 */ } };
    room.wake = async () => { if (room.dead || room.peers.length || room.waking) return; room.waking = 1; try { srv.close(); await listen(); } catch (e) { on.note('relisten'); } room.waking = 0; }; return room;
  };
  N.join = async (addr, hero, on, name) => {
    await tc.load(); const c = await globalThis.tailcatDial({ addr, derpMapURL: N.DERP }), room = new N.Room(false, hero, on, name), s = stream(c), p = new N.Peer(0); N.direct(room); p.add(s); room.attach(p); s.read(); room.addr = addr; return room;
  };
})();
