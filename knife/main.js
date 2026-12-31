// Five Fingers: seats, keys, phones, sound and the main loop.
{
const $ = i => document.getElementById(i), store = (k, v) => { try { return v === undefined ? localStorage.getItem(k) : localStorage.setItem(k, v); } catch { return null; } };
const MOST = 6, ICON = 'M12 22 8 17V9h8v8zM6 9h12M12 9V2'; let mode = 'lobby', seats = [], G, count = 0, lost = null, ended = 0, best = +store('knife.best') || 0, prev = performance.now();
const DEMO = [{a: 0, name: 'Stork'}, {a: 1, name: 'Fox'}, {a: 2, name: 'Bison'}, {a: 3, name: 'Frog'}]; let show = DEMO; const demo = () => { G = newKnife(4, {slow: true}); show = DEMO; Art.clear(); Sound.next(); Sound.reset(); };
demo();

/* ---- sound ---- */
let mute = store('soup.mute') === '1'; Sound.volume(mute ? 0 : 1); const label = () => { $('mute').setAttribute('aria-pressed', mute); $('mute').textContent = mute ? 'Sound off' : Sound.on ? 'Sound on' : 'Tap for sound'; }; Sound.changed = label; Sound.wake(); label();
$('mute').onclick = () => { if (mute || Sound.on) mute = !mute; store('soup.mute', mute ? '1' : '0'); Sound.wake(); Sound.volume(mute ? 0 : 1); label(); };
addEventListener('pointerup', () => Sound.wake()); addEventListener('keydown', () => Sound.wake());
$('full').onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.().catch(() => {});

/* ---- seats: a key, a finger on this screen or a phone ---- */
const nameOf = e => ({ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Space: 'Space', Backspace: 'Back', ShiftLeft: 'L shift', ShiftRight: 'R shift', ControlLeft: 'L ctrl', ControlRight: 'R ctrl', AltLeft: 'L alt', AltRight: 'R alt'})[e.code] || (/^Numpad/.test(e.code) ? 'Num ' + e.key : e.key.length === 1 ? e.key.toUpperCase() : e.key);
const free = () => Art.WHO.findIndex((_, i) => !seats.some(s => s.a === i)), save = () => store('knife.keys', JSON.stringify(seats.filter(s => s.kind === 'key').map(s => [s.code, s.key, s.a])));
function add(s) { if (seats.length >= MOST) return null; const a = s.a ?? free(); s = {name: Art.WHO[a][0], key: '', ...s, a}; seats.push(s); if (mode === 'lobby') Sound.fx('join', seats.length - 1); save(); lobby(); phones(); return s; }
function drop(s) { seats = seats.filter(q => q !== s); if (s.p) net.remove(s.p); save(); lobby(); phones(); }
try { for (const [code, key, a] of JSON.parse(store('knife.keys')) || []) if (typeof code === 'string' && typeof key === 'string' && Art.WHO[a] && !seats.some(s => s.a === a) && seats.length < MOST) seats.push({kind: 'key', code, key, a, name: Art.WHO[a][0]}); } catch {}
let ask = null; // null, 'new' for a new player, or the seat that wants another key
function lobby() { const B = (t, c, f, l) => { const b = document.createElement('button'); b.textContent = t; b.className = c; b.onclick = f; if (l) b.setAttribute('aria-label', l); return b; };
  $('who').replaceChildren(...Array.from({length: MOST}, (_, i) => { const li = document.createElement('li'), s = seats[i]; if (!s) { const me = ask === 'new' && i === seats.length; li.className = 'free' + (me ? ' ask' : ''); li.append(B(me ? 'Press your key…' : 'Free', '', () => want('new'), 'Add a player with a key')); return li; }
    li.className = (s.p && !s.p.on ? 'off' : 'in') + (ask === s ? ' ask' : ''); s.li = li; const d = document.createElement('div'), b = document.createElement('b'); b.textContent = s.name; const w = s.kind === 'phone' ? document.createElement('span') : B(ask === s ? 'Press a key…' : s.kind === 'key' ? s.key : 'Taps here', 'how', () => want(s), `${s.name}: choose a key`); if (s.kind === 'phone') w.textContent = 'Phone'; d.append(b, w); li.append(Art.face(s.a), d, B('×', '', () => { if (ask === s) ask = null; drop(s); }, 'Remove ' + s.name)); return li; }));
  const full = seats.length >= MOST; $('start').disabled = !seats.length; $('start').textContent = !seats.length ? 'Waiting for players' : seats.length === 1 ? 'Practise alone' : `Start with ${seats.length} players`; $('tap').disabled = $('key').disabled = full; $('hint').className = ask ? 'ask' : ''; $('hint').textContent = ask === 'new' ? 'Now press the key you want to stab with.' : ask ? `${ask.name}: now press the key you want to stab with.` : full ? 'The table is full.' : seats.length ? 'Click on a player to change the key.' : 'Every player needs their own key, or a phone.'; }
function want(w) { if (w === 'new' && seats.length >= MOST) return; ask = ask === w ? null : w; document.activeElement?.blur(); window.focus(); lobby(); }
$('key').onclick = () => want('new'); $('tap').onclick = () => { ask = null; add({kind: 'tap', key: 'Tap'}); };

/* ---- the song ---- */
const SONGS = [['mix', 'A different old song every round'], ['sailor', 'Drunken Sailor, a sea shanty'], ['korobeiniki', 'Korobeiniki, a Russian folk song'], ['cancan', 'The can-can, by Offenbach'], ['king', 'In the Hall of the Mountain King, by Grieg'], ['turca', 'Turkish March, by Mozart'], ['tell', 'William Tell, by Rossini'], ['entertainer', 'The Entertainer, by Joplin'], ['polkka', 'Ievan polkka, from Finland'], ['cucaracha', 'La Cucaracha, from Mexico'], ['auld', 'Auld Lang Syne, from Scotland'], ['tavern', 'Tavern song, written for this game'], ['own', 'Your own audio file']]; let taps = [], tapping = null, fileName = '';
const db = f => new Promise((ok, no) => { const r = indexedDB.open('knife', 1); r.onupgradeneeded = () => r.result.createObjectStore('s'); r.onerror = () => no(r.error); r.onsuccess = () => { const q = f(r.result.transaction('s', 'readwrite').objectStore('s')); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); }; });
const ready = () => !!Sound.own.buf && Sound.own.taps.length > 4, choose = k => { Sound.pick(k); store('knife.song', k); songs(); if (mode === 'lobby') demo(); };
function songs() { $('slist').replaceChildren(...SONGS.map(([k, t]) => { const l = document.createElement('label'), i = document.createElement('input'); i.type = 'radio'; i.name = 'song'; i.checked = Sound.song === k; i.onchange = () => { endTap(); choose(k); }; l.append(i, t); return l; })); $('mine').hidden = Sound.song !== 'own'; $('slist').hidden = !!tapping; $('play').hidden = !Sound.own.buf || !!tapping; $('beat').hidden = !tapping; $('slabel').hidden = !!tapping; $('slabel').firstChild.textContent = Sound.own.buf ? 'Choose another file' : 'Choose an audio file';
  $('stext').textContent = tapping ? 'Begin where the part should begin, and tap on every beat, one tap for each stab. Press Done where it should end. The game repeats this part, faster and faster.' : !Sound.own.buf ? 'The file stays on this device. It is not uploaded, and nobody else gets it.' : ready() ? `${fileName}: ready, ${Sound.own.taps.length - 1} beats. The menu keeps the tavern song.` : `${fileName}: now show the game where the beats are.`; $('sshut').textContent = 'Done'; }
async function useFile(blob, name, t) { Sound.wake(); const b = await Sound.decode(await blob.arrayBuffer()); Sound.own.buf = b; Sound.own.taps = t || []; fileName = name; }
$('file').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; if (f.size > 6e7) return $('smsg').textContent = 'This file is too big. Up to 60 MB work.'; $('smsg').textContent = 'Reading the file…'; try { await useFile(f, f.name); $('smsg').textContent = ''; db(s => s.put({blob: f, name: f.name, taps: []}, 'song')).catch(console.warn); } catch (x) { console.warn(x); $('smsg').textContent = 'This file cannot be played here. MP3, M4A, OGG and WAV usually work.'; } songs(); };
$('play').onclick = () => { Sound.wake(); taps = []; $('smsg').textContent = ''; tapping = Sound.listen(); const mineNow = tapping; tapping.src.onended = () => { if (tapping === mineNow) endTap(); }; document.activeElement?.blur(); songs(); };
function beat() { if (!tapping) return; const t = Sound.clock - tapping.t; if (t < 0 || taps.length && t - taps.at(-1) < .12) return; taps.push(t); $('smsg').textContent = `${taps.length} beats`; $('beat').classList.add('on'); setTimeout(() => $('beat').classList.remove('on'), 80); }
function endTap() { if (!tapping) return; tapping = null; Sound.hush(); if (taps.length < 9) $('smsg').textContent = 'That was too short. Tap at least nine times.'; else { Sound.own.taps = Sound.even(taps); $('smsg').textContent = ''; db(s => s.get('song')).then(o => o && db(s => s.put({...o, taps: Sound.own.taps}, 'song'))).catch(console.warn); } songs(); }
$('beat').onpointerdown = e => { e.preventDefault(); beat(); };
$('sopen').onclick = () => { ask = null; lobby(); Sound.wake(); $('sng').hidden = false; songs(); }; $('sshut').onclick = () => { if (tapping) return endTap(); $('sng').hidden = true; if (Sound.song === 'own' && !ready()) choose('mix'); };
{ const k = store('knife.song'); Sound.pick(k !== 'own' && SONGS.some(q => q[0] === k) ? k : 'mix'); if (k === 'own') db(s => s.get('song')).then(async o => { if (o?.taps?.length > 4) { await useFile(o.blob, o.name, o.taps); Sound.pick('own'); songs(); } }).catch(console.warn); }

/* ---- phones ---- */
const finger = matchMedia('(pointer:coarse)').matches, here = !!window.claude || typeof Net === 'undefined' || /claude/.test(location.hostname), fake = {players: [], remove() {}};
if (here) { $('jh').textContent = 'Preview'; $('qr').textContent = 'Phones only connect on your own website. Here, everyone can play with a key, or by tapping the screen.'; $('qr').style.cssText = 'padding:1.4em;aspect-ratio:auto;width:auto'; $('how').hidden = $('room').hidden = true; for (const a of document.querySelectorAll('#top a')) a.hidden = true; }
const seatOf = p => seats.find(s => s.p === p), playing = () => ['count', 'run', 'lost'].includes(mode);
const net = here ? fake : Net.host({
  ready(code) { const u = new URL('../couch/pad.html', location.href); u.search = ''; u.hash = code; const q = qrcode(0, 'M'); q.addData(u.href); q.make(); $('qr').innerHTML = q.createSvgTag({cellSize: 4, margin: 2, scalable: true}); $('room').textContent = code; $('url').textContent = (u.host + u.pathname).replace(/^www\./, ''); $('how').hidden = false; Net.copy($('copy'), u.href); },
  join(p) { let s = seatOf(p); if (s) { if (!/^Player \d+$/.test(p.name)) s.name = p.name; } else if (!playing()) { if (seats.length >= MOST) { const k = seats.findLast(q => !q.p || !q.p.on); if (k) drop(k); } const plain = /^Player \d+$/.test(p.name); s = add({kind: 'phone', p, ...(plain ? {} : {name: p.name})}); } if (lost === p) resume(); lobby(); phones(); },
  leave(p) { const s = seatOf(p); if (s && playing() && !G.players[seats.indexOf(s)]?.out) { lost = p; mode = 'lost'; message('Wait a moment', `${s.name} lost the connection. The game goes on as soon as they are back.`, [], [['Go on without them', without]]); } else if (!playing()) setTimeout(() => { if (!p.on && !playing()) { const q = seatOf(p); if (q) drop(q); } }, 8000); lobby(); phones(); },
  message(p, d) { const s = seatOf(p); if (d.t === 'start') { if (mode === 'lobby' || mode === 'over' && ended) begin(); else if (mode === 'lost') without(); } else if (d.t === 'd' && d.k === 'stab' && s) stab(s, .045); }, // a press needs a moment to arrive
  trouble(t) { $('qr').textContent = t; }
}, MOST);
function phones() { for (const s of seats) if (s.p?.on) { const me = {t: 'ui', name: s.name}, i = seats.indexOf(s), who = Art.WHO[s.a][0], p = playing() && G.players[i];
    if (mode === 'lobby') s.p.send({...me, title: 'You are the ' + who.toLowerCase(), text: 'Look at the big screen. Start when everyone is in.', start: 'Start'});
    else if (mode === 'over') s.p.send({...me, title: G.rank()[0].i === show.indexOf(s) && show.length > 1 ? 'You win!' : 'The round is over', text: `You stabbed ${G.players[show.indexOf(s)]?.hits ?? 0} times.`, start: 'Play again'});
    else if (mode === 'lost') s.p.send({...me, title: 'Paused', text: 'Waiting for ' + (seatOf(lost)?.name || 'a player'), start: 'Go on without them'});
    else if (!p || p.out) s.p.send({...me, title: p ? p.chicken ? 'You chickened out' : 'No fingers left' : 'You are in the next round', text: 'Watch the big screen.'});
    else s.p.send({...me, sub: `Fingers: ${G.left(p)}`, keys: [{id: 'stab', label: 'Stab', color: Art.WHO[s.a][4] === '#2d63bd' ? '#7fb2ee' : Art.WHO[s.a][4], icon: ICON}]}); }
  for (const p of net.players) if (p.on && !seatOf(p)) p.send({t: 'ui', name: p.name, title: 'You are in the next round', text: 'Watch the big screen.'}); }
function without() { const s = seatOf(lost); if (s) { const p = G.players[seats.indexOf(s)]; p.out = p.out || G.T; } lost = null; resume(); }
function resume() { lost = null; const other = seats.find(s => s.p && !s.p.on && !G.players[seats.indexOf(s)]?.out); if (other) { lost = other.p; return; } if (mode !== 'lost') return; $('msg').hidden = true; mode = 'count'; count = 3; phones(); }

/* ---- a round ---- */
function message(t, p, rank, acts) { $('msg').querySelector('.hand')?.remove(); $('mt').textContent = t; $('mp').textContent = p; $('rank').replaceChildren(...rank); $('rank').hidden = !rank.length; $('ma').replaceChildren(...acts.map(([l, f], i) => { const b = document.createElement('button'); b.textContent = l; if (!i) b.className = 'go'; b.onclick = f; return b; })); $('msg').hidden = false; }
function begin() { ask = null; endTap(); $('sng').hidden = true; for (const p of net.players) if (p.on && !seatOf(p)) add({kind: 'phone', p, name: p.name}); for (const s of [...seats]) if (s.p && !s.p.on) drop(s); if (!seats.length) return toLobby(); Sound.wake(); ended = 0; G = newKnife(seats.length); show = [...seats]; Art.clear(); Sound.next(); Sound.reset(); mode = 'run'; $('lobby').hidden = $('msg').hidden = true; document.activeElement?.blur(); phones(); }
function toLobby() { mode = 'lobby'; ended = 0; demo(); $('msg').hidden = true; $('lobby').hidden = false; lobby(); phones(); }
function stab(s, late = 0) { if (mode !== 'run') return; G.press(seats.indexOf(s), G.T + Math.min(.05, (performance.now() - prev) / 1000) - late); drain(); }
const fingersOf = f => f ? `${f} finger${f > 1 ? 's' : ''} left` : 'no fingers left';
function finish() { mode = 'over'; const R = G.rank(), w = R[0], alone = show.length === 1, tie = !alone && !G.extra && w.out && R[1].out === w.out && R[1].hits === w.hits, who = show[w.i].name; if (!alone && !tie && !G.extra) Sound.fx('win');
  setTimeout(() => { if (mode !== 'over') return; ended = 1; const sec = Math.floor((w.out || G.wonAt) - G.beat(COUNT).t), rec = alone && w.hits > best, more = G.extra ? Math.max(0, Math.floor(w.out - G.wonAt)) : 0; if (rec) { best = w.hits; store('knife.best', best); }
    message(alone ? rec ? 'New record!' : w.chicken ? 'You chickened out' : 'No fingers left' : tie ? 'A draw!' : `${who} wins!`, alone ? `${w.hits} good stabs in ${sec} seconds.` + (rec ? '' : ` Your record is ${best}.`) : tie ? '' : G.extra ? `And went on for ${more} more seconds, with ${w.hits - G.before} good stabs.` : `With ${fingersOf(G.left(w))}.`,
      alone ? [] : R.map(p => { const li = document.createElement('li'), b = document.createElement('b'), n = document.createElement('span'); b.textContent = show[p.i].name; n.textContent = `${p.hits} good stabs, ` + (p.chicken ? 'chickened out' : fingersOf(G.left(p))); li.append(Art.face(show[p.i].a), b, n); return li; }),
      [['Play again', begin], ...(w.out || alone ? [] : [[`Keep playing as ${who}`, goOn]]), ['Change players', toLobby]]); if (!alone && !tie && !w.out) $('mt').before(Art.hand(w, show[w.i].a)); phones(); }, G.extra || alone ? 1900 : 1300); }
function goOn() { if (!seats.includes(show[G.last.i])) return toLobby(); seats = [...show, ...seats.filter(s => !show.includes(s))].slice(0, Math.max(MOST, show.length)); ended = 0; G.goOn(); $('msg').hidden = true; document.activeElement?.blur(); Sound.wake(); mode = 'count'; count = 3; phones(); }
function drain() { for (const [e, p] of G.events.splice(0)) { Art.event(e, p, G, show); const live = mode !== 'lobby'; if (e === 'stab') { if (live) Sound.fx('stab', p.i); } else if (e === 'cut') { if (live) { Sound.fx(p.gone ? 'cut' : 'ouch'); const s = seats[p.i]; s?.p?.send({t: 'buzz', ms: 350}); if (s?.p) setTimeout(phones, 0); } } else if (e === 'skip') { if (live) Sound.fx('skip'); } else if (e === 'chicken') { if (live) { Sound.fx('out'); setTimeout(phones, 0); } } else if (e === 'out') { if (live) Sound.fx('out'); } else if (e === 'lucky') { if (live) Sound.fx('lucky'); } else if (e === 'over') { if (live) finish(); else demo(); } } }
$('start').onclick = begin;
addEventListener('keydown', e => { const code = e.code || 'key:' + e.key.toLowerCase(); // some tablets do not say which key it was, only what it types
  if (tapping) { if (e.key === 'Escape' || e.key === 'Tab') return; e.preventDefault(); if (!e.repeat) beat(); return; }
  if (!$('sng').hidden) return; if (e.key === 'Escape') { if (ask) { ask = null; lobby(); } else if (mode !== 'lobby') toLobby(); return; }
  if (['Tab', 'F5', 'F11', 'F12'].includes(e.key) || e.metaKey || e.key === 'Unidentified' && !e.code ) return; const s = seats.find(q => q.kind === 'key' && q.code === code); if (e.key === 'Enter' && !ask && !(s && mode === 'run')) return; if (e.repeat) { if (s) e.preventDefault(); return; }
  if (mode === 'lobby') { e.preventDefault(); const flash = () => { s.li?.classList.add('hit'); setTimeout(() => s.li?.classList.remove('hit'), 200); Sound.fx('stab', seats.indexOf(s)); };
    if (s) { if (ask && ask !== s) { $('hint').textContent = `${s.name} already has that key. Press another one.`; flash(); } else { ask = null; lobby(); flash(); } }
    else if (ask && ask !== 'new') { Object.assign(ask, {kind: 'key', code, key: nameOf(e)}); ask = null; save(); lobby(); }
    else { ask = null; add({kind: 'key', code, key: nameOf(e)}); } }
  else if (s && mode === 'run') { e.preventDefault(); stab(s); } });
$('c').addEventListener('pointerdown', e => { if (mode !== 'run') return; e.preventDefault(); const at = Art.at(seats.length, e.clientX), taps = seats.filter(s => s.kind === 'tap'); const s = seats[at]?.kind === 'tap' ? seats[at] : taps.length === 1 ? taps[0] : null; if (s) stab(s); }); // tap in front of your own animal; alone you can tap anywhere
$('c').addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'run') { mode = 'pause'; message('Paused', '', [], [['Go on', () => { $('msg').hidden = true; mode = 'count'; count = 3; }], ['Change players', toLobby]]); } prev = performance.now(); awake(); });
async function awake() { try { if (!document.hidden) await navigator.wakeLock?.request('screen'); } catch {} } awake();

function frame(now) {
  const dt = Math.max(0, Math.min(.1, (now - prev) / 1000)); prev = now; let big = '';
  if (mode === 'count') { const b = Math.ceil(count); if (b === 3 && count === 3) Sound.fx('tick'); count -= dt * 1.4; if (Math.ceil(count) !== b && count > 0) Sound.fx('tick'); big = String(Math.max(1, Math.ceil(count))); if (count <= 0) { mode = 'run'; Sound.reset(); let k = 0; while (G.beat(k).t < G.T) k++; Sound.skip(k); for (const p of G.players) if (!p.out) p.from = Math.max(p.from, G.k + 3); } }
  if (['run', 'lobby', 'over'].includes(mode)) { if (mode === 'lobby') for (let i = 0; i < 4; i++) G.auto(i, .012); G.step(dt); drain(); if (mode === 'run' && G.k >= 0 && G.k < COUNT - 1) big = String(COUNT - 1 - G.k); if (mode === 'lobby' ? $('sng').hidden || !tapping : mode === 'run') Sound.music(G, mode === 'lobby'); }
  if (mode !== 'run' && mode !== 'lobby') Sound.hush();
  Art.draw(G, dt, now / 1000, {seats: show, big, hud: mode !== 'lobby', dim: mode === 'lost' || mode === 'pause'}); requestAnimationFrame(frame);
}
lobby(); requestAnimationFrame(frame);
}
