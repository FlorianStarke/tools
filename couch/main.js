// Hot Soup: lobby, phones, sound and the main loop.
{
const $ = i => document.getElementById(i), store = (k, v) => { try { return v === undefined ? localStorage.getItem(k) : localStorage.setItem(k, v); } catch { return null; } };
const finger = matchMedia('(pointer:coarse)').matches; let mode = 'lobby', G = newGame(), roles = 0, hot = {}, count = 0, note = '', noteT = 0, best = +store('soup.best') || 0, lost = null, room = '';
$('mix').checked = store('soup.mix') === '1'; $('mix').onchange = e => { store('soup.mix', e.target.checked ? '1' : '0'); };

/* ---- sound ---- */
let mute = store('soup.mute') === '1'; Sound.volume(mute ? 0 : 1);
const label = () => { $('mute').setAttribute('aria-pressed', mute); $('mute').textContent = mute ? 'Sound off' : Sound.on ? 'Sound on' : 'Tap for sound'; }; Sound.changed = label; Sound.wake(); label();
$('mute').onclick = () => { if (mute || Sound.on) mute = !mute; store('soup.mute', mute ? '1' : '0'); Sound.wake(); Sound.volume(mute ? 0 : 1); label(); };
addEventListener('pointerup', () => Sound.wake()); addEventListener('keydown', () => Sound.wake());

/* ---- your own sounds: recorded here or on a phone; they stay with the move until the game is closed ---- */
let recK = '', recS = '';
function sounds() { $('list').replaceChildren(...ORDER.map(k => { const li = document.createElement('li'), own = Sound.own[k], B = (t, f, c) => { const b = document.createElement('button'); b.textContent = t; if (c) b.className = c; b.onclick = f; return b; }, n = document.createElement('b'); n.textContent = MOVES[k].label; n.style.setProperty('--c', MOVES[k].color); const w = document.createElement('span'); w.textContent = recK === k ? recS === 'rec' ? 'Recording…' : 'One moment…' : own ? own.by ? 'Recorded by ' + own.by : 'Your recording' : 'Normal sound';
    li.append(n, w, B(recK === k && recS === 'rec' ? 'Stop' : 'Record', () => record(k), 'rec'), B('Play', () => { Sound.wake(); setTimeout(() => Sound.play(k), 30); })); if (own) li.append(B('Reset', () => { delete Sound.own[k]; sounds(); phones(); })); return li; })); }
async function record(k) { if (recK && recK !== k) return; $('rmsg').textContent = ''; const first = !recK; recK = k; try { const r = await Rec.take(x => { recS = x; sounds(); }); if (!first) return; if (r) { Sound.own[k] = {...r, by: ''}; Sound.play(k); } } catch (e) { console.warn(e); $('rmsg').textContent = here && e?.name === 'NotAllowedError' ? 'The microphone is not allowed here. If you have just allowed it, tap Record again.' : Rec.why(e); } finally { if (first) { recK = recS = ''; sounds(); phones(); } } }
$('open').onclick = () => { $('snd').hidden = false; sounds(); }; $('shut').onclick = () => { $('snd').hidden = true; };
/* ---- keys: any key for any move, remembered in this browser; e.code is the place on the keyboard, so it works with every layout ---- */
const FIRST = {jump: ['ArrowUp', '↑'], duck: ['ArrowDown', '↓'], dash: ['ArrowRight', '→'], scoop: ['Space', 'Space']}, SPARE = {KeyW: 'jump', KeyS: 'duck', KeyD: 'dash'}; let bind = {...FIRST}, asking = '';
try { const b = JSON.parse(store('soup.keys')); if (b && ORDER.every(k => Array.isArray(b[k]) && typeof b[k][0] === 'string' && typeof b[k][1] === 'string')) bind = b; } catch {}
const nameOf = e => ({ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Space: 'Space', Enter: 'Enter', Tab: 'Tab', Backspace: 'Backspace', ShiftLeft: 'Left shift', ShiftRight: 'Right shift', ControlLeft: 'Left ctrl', ControlRight: 'Right ctrl', AltLeft: 'Left alt', AltRight: 'Right alt'})[e.code] || (/^Numpad/.test(e.code) ? 'Num ' + e.key : e.key.length === 1 ? e.key.toUpperCase() : e.key);
const moveFor = code => ORDER.find(k => bind[k][0] === code) || SPARE[code];
function keyList() { $('klist').replaceChildren(...ORDER.map(k => { const li = document.createElement('li'), n = document.createElement('b'), b = document.createElement('button'); n.textContent = MOVES[k].label; n.style.setProperty('--c', MOVES[k].color); b.textContent = asking === k ? 'Press a key…' : bind[k][1]; b.setAttribute('aria-label', `${MOVES[k].label}: ${b.textContent}. Change`); if (asking === k) b.className = 'rec'; b.onclick = () => { asking = asking === k ? '' : k; keyList(); }; li.append(n, document.createElement('span'), b); return li; })); if (!finger) $('keys').textContent = 'Without phones: ' + ORDER.map(k => `${bind[k][1]} ${MOVES[k].label.toLowerCase()}`).join(', '); }
const keepKeys = () => { store('soup.keys', JSON.stringify(bind)); keyList(); };
$('kopen').onclick = () => { $('kb').hidden = false; asking = ''; keyList(); }; $('kshut').onclick = () => { asking = ''; $('kb').hidden = true; }; $('kreset').onclick = () => { asking = ''; bind = {...FIRST}; keepKeys(); };
addEventListener('keydown', e => { if (!asking) return; e.preventDefault(); e.stopImmediatePropagation(); if (e.key === 'Escape') { asking = ''; return keyList(); } if (e.repeat || e.key === 'Dead' && !e.code) return; const other = ORDER.find(k => k !== asking && bind[k][0] === e.code); if (other) bind = {...bind, [other]: bind[asking]}; bind = {...bind, [asking]: [e.code, nameOf(e)]}; asking = ''; keepKeys(); }, true); // a key that is already taken swaps places
$('full').onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.().catch(() => {});

/* ---- who does what ---- */
const team = () => net.players.filter(p => p.on || p.late); // phones that count
const movesOf = p => { const t = team(), i = t.indexOf(p); return i < 0 ? [] : ORDER.filter((_, k) => (k + roles) % 4 % t.length === i); };
const owner = k => team().find(p => movesOf(p).includes(k))?.name;
const recsFor = p => movesOf(p).map(k => ({k, label: MOVES[k].label, color: MOVES[k].color, own: !!Sound.own[k]}));
const keysFor = p => movesOf(p).map(k => ({id: k, label: MOVES[k].label, color: MOVES[k].color, icon: MOVES[k].icon}));
function phones() { for (const p of net.players) { if (!p.on) continue; const me = {t: 'ui', name: p.name}, mv = movesOf(p).map(k => MOVES[k].label.toLowerCase()).join(' and ');
    if (mode === 'lobby') p.send({...me, title: 'You ' + mv, text: 'Look at the big screen. Start when everyone is in.', start: 'Start', rec: recsFor(p)});
    else if (mode === 'over') p.send({...me, sub: Math.floor(G.x / 50) + ' m', title: 'The soup is gone', text: `Next run, you ${mv}.`, start: 'Run again', rec: recsFor(p)});
    else if (mode === 'lost') p.send({...me, title: 'Paused', text: 'Waiting for ' + (lost?.name || 'a player'), start: 'Go on without them'});
    else p.send({...me, sub: 'Hold to stay low'.slice(0, movesOf(p).includes('duck') ? 99 : 0), keys: keysFor(p)}); } }
function lobby() { const t = team(); $('who').replaceChildren(...[0, 1, 2, 3].map(i => { const li = document.createElement('li'), p = t[i]; if (!p) { li.textContent = i ? 'Free' : 'Waiting for phones'; return li; } li.className = p.on ? 'in' : 'off'; li.textContent = p.name; const s = document.createElement('span'); for (const k of movesOf(p)) { const b = document.createElement('b'); b.style.setProperty('--c', MOVES[k].color); b.textContent = MOVES[k].label + (Sound.own[k] ? ' ♪' : ''); s.append(b); } li.append(s); return li; })); $('start').textContent = t.length || matchMedia('(pointer:coarse)').matches ? 'Start' : 'Start with the keyboard'; }

/* ---- phones ---- */
const here = !!window.claude || typeof Net === 'undefined' || /claude/.test(location.hostname), fake = {players: [], remove() {}}; // a preview page on claude.ai cannot reach phones
if (here) { $('jh').textContent = 'Preview'; $('qr').textContent = 'Phones only connect on your own website. Here you can try the game by yourself.'; $('qr').style.cssText = 'padding:1.4em;aspect-ratio:auto;width:auto'; $('who').hidden = true; $('mix').parentNode.hidden = true; $('swhy').textContent = 'Record a sound for each move, then play.'; $('how').hidden = $('room').hidden = true; for (const a of document.querySelectorAll('#top a')) a.hidden = true; }
const net = here ? fake : Net.host({
  ready(code) { room = code; const u = new URL('pad.html', location.href); u.search = ''; u.hash = code; const q = qrcode(0, 'M'); q.addData(u.href); q.make(); $('qr').innerHTML = q.createSvgTag({cellSize: 4, margin: 2, scalable: true}); $('room').textContent = code; $('url').textContent = (u.host + u.pathname).replace(/^www\./, ''); $('how').hidden = false; Net.copy($('copy'), u.href); },
  join(p) { p.late = false; if (lost === p) resume(); lobby(); phones(); if (mode === 'lobby') Sound.play('go'); },
  leave(p) { if (mode === 'run' || mode === 'count') { p.late = true; lost = p; mode = 'lost'; G.release('duck'); show('Wait a moment', '', `${p.name} lost the connection. The run goes on as soon as they are back.`, [], [['Go on without them', without]]); } else if (mode !== 'lost') { setTimeout(() => { if (!p.on && mode !== 'run') { net.remove(p); lobby(); phones(); } }, 8000); } lobby(); phones(); },
  message(p, d) {
    if (d.t === 'start') { if (mode === 'lobby' || mode === 'over') begin(); else if (mode === 'lost') without(); }
    else if (d.t === 'snd' && ['lobby', 'over'].includes(mode) && MOVES[d.k] && movesOf(p).includes(d.k)) { // a recording arrives in pieces
      const n = d.n | 0, i = d.i | 0; if (n < 1 || n > 14 || i < 0 || i >= n || typeof d.d !== 'string' || d.d.length > 12000) return; if (!i || p.parts?.k !== d.k) p.parts = {k: d.k, l: []}; p.parts.l[i] = d.d;
      if (i === n - 1 && p.parts.l.filter(Boolean).length === n) { try { const pcm = Rec.unpack(p.parts.l); if (pcm.length > 200) { Sound.own[d.k] = {pcm, rate: Math.max(8000, Math.min(48000, +d.rate || 22050)), by: p.name}; Sound.play(d.k); } } catch (e) { console.warn(e); } p.parts = null; sounds(); lobby(); phones(); } }
    else if (d.t === 'mic') p.mic = d.on ? performance.now() + 9000 : 0;
    else if (d.t === 'nosnd' && ['lobby', 'over'].includes(mode) && movesOf(p).includes(d.k)) { delete Sound.own[d.k]; sounds(); lobby(); phones(); }
    else if (mode === 'run' && MOVES[d.k] && movesOf(p).includes(d.k)) { if (d.t === 'd') press(d.k); else if (d.t === 'u') G.release(d.k); } },
  trouble(t) { $('qr').textContent = t; }
}, 4);
function without() { if (lost) { lost.late = false; if (!lost.on) net.remove(lost); } resume(); }
function resume() { lost = null; const other = net.players.find(p => p.late && !p.on); if (other) { lost = other; return; } if (mode !== 'lost') return; $('msg').hidden = true; mode = 'count'; count = 3; phones(); }
function press(k) { G.press(k); hot[k] = .18; }

/* ---- a run ---- */
function show(t, n, p, blame, acts) { $('map').hidden = true; $('mt').textContent = t; $('mn').textContent = n; $('mn').hidden = !n; $('mp').textContent = p; $('blame').replaceChildren(...blame.map(b => { const li = document.createElement('li'); li.textContent = b; return li; })); $('ma').replaceChildren(...acts.map(([l, f], i) => { const b = document.createElement('button'); b.textContent = l; if (!i) b.className = 'go'; b.onclick = f; return b; })); $('msg').hidden = false; }
/* flags where earlier runs ended: the record and the last ten, none closer than 5 m to another */
let runs = [], flags = [], passed = true; try { runs = (JSON.parse(store('soup.runs')) || []).filter(m => m > 0); } catch {}
let lastRun = 0; function plant() { lastRun = runs.at(-1) || 0; if (lastRun >= best) lastRun = 0; flags = best ? [{m: best, best: true}] : []; if (lastRun && best - lastRun >= 5) flags.push({m: lastRun, last: true}); for (const m of [...runs].reverse()) if (flags.every(f => Math.abs(f.m - m) >= 5)) flags.push({m}); passed = !best; }
function begin() { Sound.wake(); plant(); $('snd').hidden = $('kb').hidden = true; asking = ''; G = newGame(); mode = 'count'; count = 3; note = ''; hot = {}; $('lobby').hidden = $('msg').hidden = true; document.activeElement?.blur(); phones(); }
function toLobby() { mode = 'lobby'; G = newGame(); $('msg').hidden = true; $('lobby').hidden = false; lobby(); phones(); }
let ended = 0; function finish() { mode = 'over'; const old = [...runs], was = best; ended = performance.now(); const m = Math.floor(G.x / 50), rec = m > best; if (rec) { best = m; store('soup.best', best); } if (m > 4) { runs = [...runs, m].slice(-10); store('soup.runs', JSON.stringify(runs)); }
  const c = {}; for (const s of G.spills) c[s] = (c[s] || 0) + 1; const say = Object.entries(c).map(([k, n]) => { const ks = k.split('+'), who = [...new Set(ks.map(owner).filter(Boolean))]; return `${n} × missed ${ks.map(q => MOVES[q].label.toLowerCase()).join(' and ')}${who.length ? ': ' + who.join(' and ') : ''}`; });
  roles = (roles + 1) % 4; setTimeout(() => { if (mode !== 'over') return; show(rec ? 'New record!' : 'The soup is gone', m + ' m', `You reached stage ${G.stage + 1}.` + (rec ? '' : ` Your record is ${best} m.`), say, [['Run again', begin], ['Back to start', toLobby]]); Art.map($('map'), m, old, was); $('map').hidden = false; phones(); }, 1300); }
$('start').onclick = begin;
addEventListener('keydown', e => { if (e.key === 'Escape' && mode !== 'lobby') return toLobby(); const k = moveFor(e.code); if (!k || mode !== 'run') return; e.preventDefault(); if (!e.repeat) press(k); });
addEventListener('keyup', e => { const k = moveFor(e.code); if (k && mode === 'run') G.release(k); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) prev = performance.now(); });
let wake; const awake = async () => { try { wake = await navigator.wakeLock?.request('screen'); } catch {} }; awake(); document.addEventListener('visibilitychange', () => { if (!document.hidden) awake(); });

/* buttons on the screen, for trying the game on a tablet without phones */
const held = new Map(); if (finger) $('keys').textContent = 'Without phones, four buttons appear at the bottom of the screen.';
$('touch').replaceChildren(...ORDER.map(k => { const b = document.createElement('button'); b.textContent = MOVES[k].label; b.style.setProperty('--c', MOVES[k].color); b.onpointerdown = e => { e.preventDefault(); b.classList.add('on'); held.set(e.pointerId, [k, b]); if (mode === 'run') press(k); }; b.oncontextmenu = e => e.preventDefault(); return b; }));
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => { const h = held.get(e.pointerId); if (!h) return; held.delete(e.pointerId); h[1].classList.remove('on'); G.release(h[0]); });

let prev = performance.now(), rest = 0;
function frame(now) {
  const dt = Math.min(.05, (now - prev) / 1000); prev = now; for (const k in hot) hot[k] -= dt;
  if (mode === 'count') { const b = Math.ceil(count); count -= dt; if (Math.ceil(count) !== b || b === 3 && count > 2.98 - dt) Sound.play(count <= 0 ? 'go' : 'tick'); note = count > 0 ? String(Math.ceil(count)) : ''; if (count <= 0) { mode = 'run'; noteT = 0; } }
  if (mode === 'run' || mode === 'lobby' || mode === 'over') { rest += dt; while (rest >= 1 / 120) { rest -= 1 / 120; if (mode === 'lobby') { G.auto(); if (G.over) G = newGame(); } G.step(1 / 120); if (G.calm > 0) G.calm -= 1 / 120;
      for (const [e, o] of G.events.splice(0)) { Art.event(e, o, G); if (mode === 'lobby') continue; Sound.play(e); if (e === 'spill') { const n = o.kind === 'wide' ? ['jump', 'dash'] : [o.need]; for (const p of net.players) p.send({t: 'buzz', ms: movesOf(p).some(k => n.includes(k)) ? 350 : 90}); } if (e === 'over' && mode === 'run') finish();
        if (e === 'stage' && mode === 'run') { const mix = $('mix').checked && team().length > 1; note = `Stage ${G.stage + 1}: ` + (mix ? 'swap your moves!' : G.stage === 7 ? 'the dragon!' : 'faster!'); if (G.stage >= 7) Sound.play('roar'); noteT = mix ? 3 : 1.7; Sound.play('go'); if (mix) { G.rest(2.6); G.release('duck'); roles = (roles + 1) % 4; phones(); for (const p of net.players) p.send({t: 'buzz', ms: 200}); } }
        if (e === 'team' && mode === 'run' && noteT <= 0) { note = team().length > 1 ? 'All together now!' : 'Now a long one!'; noteT = 1.5; Sound.play('go'); }
        if (e === 'perfect' && mode === 'run') { note = team().length > 1 ? 'Perfect teamwork!' : 'Perfect!'; noteT = 1.4; Sound.play('refill'); }
        if (e === 'refill') { note = /^Perfect/.test(note) && noteT > 0 ? note.replace('!', ': extra bowl!') : 'Extra bowl!'; noteT = 1.6; } } } }
  if (mode === 'run' && lastRun && G.x / 50 > lastRun) { if (!noteT || noteT <= 0) { note = 'Further than last time!'; noteT = 1.3; } lastRun = 0; }
  if (mode === 'run' && !passed && G.x / 50 > best) { passed = true; note = 'New record!'; noteT = 1.5; Sound.play('refill'); }
  if (mode === 'run' && noteT > 0 && (noteT -= dt) <= 0) note = '';
  const idle = mode === 'lobby' || mode === 'over' && now - ended > 3000, quiet = !$('snd').hidden || net.players.some(p => p.on && p.mic > now); // the start page has music too, but not while somebody records
  Sound.music(mode === 'run' || idle && !quiet, G.speed / START, idle ? -1 : G.stage, !idle && G.soup === 1, idle || G.x < 300); for (let q; q = Sound.cue();) if (mode === 'run' && Sound.clock - q[0] < .3) Art.cue(q[1], q[2]); const t = team(); $('touch').hidden = !finger || t.length > 0 || !['run', 'count'].includes(mode); Art.draw(G, mode === 'lost' ? 0 : dt, now / 1000, {tuned: mode === 'run' && Sound.on, flags: mode === 'lobby' ? [] : flags, jog: mode === 'count', dim: mode === 'lost', hud: mode !== 'lobby', hot, note, team: t.length ? t.map(p => ({name: p.name, on: p.on, moves: movesOf(p)})) : finger ? [] : [{name: 'Keyboard', on: true, moves: ORDER}]}); requestAnimationFrame(frame);
}
keyList(); lobby(); requestAnimationFrame(frame);
}
