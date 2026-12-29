// Connects phones to the big screen, straight from browser to browser (WebRTC, with PeerJS).
// PeerJS's free public server only introduces the devices to each other; the button presses do not go through it
// unless the network allows no direct way. Reusable: any game can use host() and the page pad.html.
const Net = (() => {
  const PRE = 'mytools-couch-', ABC = 'BCDFGHJKLMNPQRSTVWXZ', opt = {debug: 0};
  if (location.hostname === 'localhost' && localStorage.getItem('peer.port')) Object.assign(opt, {host: 'localhost', port: +localStorage.getItem('peer.port'), path: '/', secure: false}); // for testing
  const code = () => Array.from(crypto.getRandomValues(new Uint8Array(4)), v => ABC[v % ABC.length]).join('');
  const keep = (k, v) => { try { return v === undefined ? sessionStorage.getItem(k) : sessionStorage.setItem(k, v); } catch { return null; } };

  // on: {ready(code), join(player), leave(player), message(player, data), trouble(text)}
  // A player is {pid, name, on, send(data)} and keeps its place when the phone reconnects.
  function host(on, max = 4) {
    const players = []; let peer, room = keep('couch.room') || code(), tries = 0;
    function open() {
      peer = new Peer(PRE + room, opt);
      peer.on('open', () => { tries = 0; keep('couch.room', room); on.ready(room); });
      peer.on('disconnected', () => { if (!peer.destroyed) setTimeout(() => { if (peer.disconnected && !peer.destroyed) peer.reconnect(); }, 2000); });
      peer.on('error', e => {
        if (e.type === 'unavailable-id') { peer.destroy(); if (++tries > 3) { room = code(); tries = 0; } setTimeout(open, 1200); } // after a reload the old room is freed a moment later
        else if (e.type === 'browser-incompatible') on.trouble('This browser cannot connect to phones. Try Chrome, Edge or Firefox.');
        else if (['network', 'server-error', 'socket-error', 'socket-closed'].includes(e.type)) { on.trouble('No connection to the internet. Trying again…'); if (peer.destroyed || !peer.open) { peer.destroy(); setTimeout(open, 4000); } }
      });
      peer.on('connection', c => {
        let me = null;
        c.on('data', d => {
          if (d?.t === 'hi' && !me) {
            const pid = String(d.pid).slice(0, 40), name = String(d.name || '').replace(/\s+/g, ' ').trim().slice(0, 12);
            me = players.find(p => p.pid === pid);
            if (!me) { if (players.length >= max) { const off = players.findIndex(p => !p.on); if (off < 0) { c.send({t: 'full'}); return setTimeout(() => c.close(), 500); } players.splice(off, 1); } me = {pid, send(x) { if (this.c?.open) this.c.send(x); }}; players.push(me); }
            if (me.c && me.c !== c) { const old = me.c; me.c = c; old.close(); }
            me.c = c; me.on = true; me.seen = performance.now(); me.name = name || 'Player ' + (players.indexOf(me) + 1); on.join(me);
          } else if (me && me.c === c) { me.seen = performance.now(); if (d.t !== 'pong') on.message(me, d); }
        });
        const gone = () => { if (me?.c === c && me.on) { me.on = false; on.leave(me); } }; c.on('close', gone); c.on('error', gone);
      });
    }
    setInterval(() => { const now = performance.now(); for (const p of players) if (p.on) { p.send({t: 'ping'}); if (now - p.seen > 6000) { p.on = false; try { p.c.close(); } catch {} on.leave(p); } } }, 1500);
    addEventListener('pagehide', () => peer?.destroy());
    open();
    return {players, remove(p) { const i = players.indexOf(p); if (i >= 0) { players.splice(i, 1); p.send({t: 'bye'}); setTimeout(() => p.c?.close(), 300); } }};
  }

  // on: {open(), message(data), lost(), missing(), trouble(text)}
  function pad(room, name, on) {
    let peer, c, stop = false, timer = 0, seen = 0, pid = keep('couch.pid'); if (!pid) { pid = crypto.randomUUID?.() || String(Math.random()).slice(2); keep('couch.pid', pid); }
    const again = ms => { clearTimeout(timer); if (!stop) timer = setTimeout(go, ms); };
    function go() {
      if (stop) return; try { peer?.destroy(); } catch {}
      const mine = peer = new Peer(opt); again(12000);
      mine.on('open', () => { c = mine.connect(PRE + room, {serialization: 'json', reliable: true});
        c.on('open', () => { clearTimeout(timer); seen = performance.now(); c.send({t: 'hi', pid, name}); on.open(); });
        c.on('data', d => { seen = performance.now(); if (d.t === 'ping') c.send({t: 'pong'}); else { if (d.t === 'full' || d.t === 'bye') stop = true; on.message(d); } });
        c.on('close', () => { if (mine === peer && !stop) { on.lost(); again(800); } }); });
      mine.on('error', e => { if (mine !== peer) return; if (e.type === 'peer-unavailable') { on.missing(); again(3000); } else if (e.type === 'browser-incompatible') { stop = true; on.trouble('This browser cannot connect. Try Chrome, Safari or Firefox.'); } else again(2500); });
    }
    setInterval(() => { if (!stop && c?.open && performance.now() - seen > 7000) { on.lost(); go(); } }, 1500);
    document.addEventListener('visibilitychange', () => { if (!document.hidden && !stop && !(c?.open && performance.now() - seen < 3000)) go(); });
    go(); return {send: d => { if (c?.open) c.send(d); }, end() { stop = true; clearTimeout(timer); peer?.destroy(); }};
  }
  // a button that copies the link for the phones; the code is already in it
  function copy(b, href) { const say = b.textContent = 'Copy link'; b.hidden = false; b.onclick = async () => { let ok = false; try { await navigator.clipboard.writeText(href); ok = true; } catch { const t = document.createElement('textarea'); t.value = href; t.style.cssText = 'position:fixed;opacity:0'; document.body.append(t); t.select(); try { ok = document.execCommand('copy'); } catch {} t.remove(); } b.textContent = ok ? 'Copied!' : 'Copying is blocked here'; setTimeout(() => b.textContent = say, 1800); }; }
  return {host, pad, copy};
})();
