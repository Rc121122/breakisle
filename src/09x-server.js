// 伺服器連線的插座：先把位置留好，還沒接上。網址是空的，所以不會連出去，遊戲裡也還沒有任何地方用到它。
// 之後要接：在 URL 填 wss:// 開頭的網址，再從 23-online.js 呼叫。這個檔案是公開的，不要放金鑰或伺服器的內部規則。
(function () {
  const N = SF.Net, S = (N.server = { URL: '' });
  S.ready = () => /^wss:\/\/[a-z0-9.-]+$/i.test(S.URL);

  // 用法：const k = S.socket('/路徑'); k.onmsg = (資料) => …; k.onclose = () => …; await k.open(); k.send(字串或 Uint8Array); k.close();
  // state：off 還沒連、wait 連線中、on 通了、end 結束。結束後要再連就開一個新的
  S.socket = (path) => {
    let w = null, no = null;
    const k = { state: 'off', onmsg() {}, onclose() {} };
    const end = () => { if (k.state === 'end') return; const was = k.state; k.state = 'end'; if (no) no(new Error('closed')); if (w) try { w.close(); } catch (e) { /* 已經關了 */ } if (was === 'on') k.onclose(); };
    k.open = () => new Promise((ok, bad) => {
      if (!S.ready()) return bad(new Error('off')); if (k.state !== 'off') return bad(new Error('used'));
      k.state = 'wait'; no = bad; w = new WebSocket(S.URL + path); w.binaryType = 'arraybuffer';
      w.onopen = () => { if (k.state !== 'wait') return; k.state = 'on'; no = null; ok(k); };
      w.onmessage = (e) => { if (k.state === 'on') k.onmsg(typeof e.data === 'string' ? e.data : new Uint8Array(e.data)); };
      w.onclose = w.onerror = end;
    });
    k.send = (d) => { if (k.state !== 'on') return false; w.send(d); return true; };
    k.close = end; return k;
  };
})();
