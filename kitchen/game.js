// Soufflé Emergency: the rules. Runs only on the phone that opened the kitchen; the others are told what to show. No screen, no sound and no network in here.
// A waiter carries a soufflé to the critic, and the fire runs after him. Every order that is carried out in time moves him on, every missed one throws him back.
// Control kinds: b a button (one press), s a switch (0 or 1), l a level (0 to 4), d a dial (0 to 2).
const CREW = 8, ORDER = (n, crew) => (Math.max(3, 13.5 * .915 ** (n - 1))) + .22 * Math.max(0, crew - 2), INTRO = 7, KINDS = ['freeze', 'stir', 'lid', 'slam'];

function newKitchen(send, {seed = Math.random() * 1e9} = {}) {
  let r = seed >>> 0, ids = 0; const rnd = () => (r = (r * 1664525 + 1013904223) >>> 0) / 4294967296, pick = l => l[Math.floor(rnd() * l.length)], mix = l => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
  const g = {seats: [], phase: 'lobby', n: 0, T: 0, pos: 0, fire: 0, done: 0, missed: 0, paused: '', ev: null, old: {}};
  const all = m => { for (const s of g.seats) if (s.on) send(s.id, m); }, crew = () => g.seats.filter(s => s.on && s.panel), seat = id => g.seats.find(s => s.id === id);

  /* ---- people ---- */
  g.join = (id, name) => { let s = seat(id); if (s) { s.on = true; s.name = name; } else { s = {id, name, on: true, panel: null, order: null, next: 0, did: 0, called: 0, time: 0, wrong: 0, lost: 0}; g.seats.push(s); } s.hue = g.seats.indexOf(s); if (g.phase !== 'lobby') sync(s); g.people(); };
  g.leave = id => { const s = seat(id); if (!s) return; s.on = false; s.order = null; if (g.phase === 'lobby') g.seats = g.seats.filter(q => q !== s); else for (const q of g.seats) if (q.order && s.panel?.includes(q.order.c)) { q.order = null; q.next = g.T + .3; } if (g.ev) check(); g.people(); }; // nobody is punished for a lost connection
  g.people = () => all({t: 'people', l: g.seats.map(s => ({id: s.id, name: s.name, on: s.on, hue: s.hue, waits: g.phase !== 'lobby' && !s.panel}))});
  const course = s => ({t: 'course', n: g.n, dish: g.dish, says: g.says, left: Math.max(0, g.until - g.T), panel: s.panel?.map(c => ({id: c.id, k: c.k, name: c.name, w: c.w, v: c.v}))});
  // everything one phone has to know, for example after it was away
  function sync(s) { if (g.phase === 'over') return send(s.id, g.end); send(s.id, course(s)); if (g.phase === 'play' && s.panel) { send(s.id, {t: 'play'}); race(s); if (s.order) say(s); if (g.ev) send(s.id, tell(g.ev)); } if (g.paused) send(s.id, {t: 'pause', why: g.paused}); }
  g.sync = id => { const s = seat(id); if (s) sync(s); };

  /* ---- a course ---- */
  function names(n) { const used = new Set(), twins = n > 3 && (n % 2 === 0 || n > 8) ? mix(pick(WORDS.twins)) : [], pool = k => { g.old[k] = g.old[k]?.length ? g.old[k] : mix(WORDS[k]); return g.old[k].pop(); }; // nothing comes again before the list is used up
    return k => { for (;;) { const s = k === 'l' ? pool('levels') : k === 'd' ? pool('moods') : twins.length && rnd() < .8 ? twins.pop() : rnd() < .22 ? `${pick(WORDS.adj)} ${pick(WORDS.a)} ${pick(WORDS.b)}` : pool('things'); if (!used.has(s)) { used.add(s); return s; } } }; }
  g.course = n => { g.n = n; g.phase = 'intro'; g.until = g.T + INTRO; g.ev = null; g.pos = 32; g.fire = 0; g.dish = pick(WORDS.dishes.filter(d => d !== g.dish)); const team = g.seats.filter(s => s.on), name = names(n), size = team.length; g.size = size;
    const [small, wide] = size === 1 ? [4, 2] : n < 2 ? [2, 1] : n < 3 ? [2, 2] : n < 5 ? [4, 1] : n < 8 || size > 5 ? [4, 2] : [6, 2], verbs = mix(WORDS.verbs), pairs = mix(WORDS.pairs), sets = mix(WORDS.sets), take = (l, src) => l.pop() || pick(src);
    for (const s of g.seats) { s.order = null; s.panel = null; } for (const s of team) { const k = [...mix(Array.from({length: small}, (_, i) => i % 2 ? 's' : 'b'))], w = mix(Array.from({length: wide}, (_, i) => (i + s.hue) % 2 ? 'd' : 'l')), list = []; while (k.length || w.length) if (w.length && (!k.length || rnd() < .4)) list.push(w.pop()); else list.push(k.pop(), k.pop());
      s.panel = list.map(k => ({id: ++ids, k, name: name(k), w: k === 'b' ? take(verbs, WORDS.verbs) : k === 's' ? take(pairs, WORDS.pairs) : k === 'd' ? take(sets, WORDS.sets) : null, v: k === 'b' ? 0 : k === 's' ? Math.floor(rnd() * 2) : k === 'l' ? Math.floor(rnd() * 5) : Math.floor(rnd() * 3), late: -9})); s.next = g.until + .2 + rnd() * 1.2; }
    g.need = Math.round(size * Math.min(8, 5 + .5 * n)); g.step1 = 68 / g.need; g.speed = 100 / (g.need / size * ORDER(n, size) * 1.05); const count = n < 2 ? 0 : n < 5 ? 1 : 2; g.plan = Array.from({length: count}, (_, i) => 24 + 60 * (i + .3 + rnd() * .5) / count + 8); g.messAt = g.until + 7 + rnd() * 6; for (const s of team) send(s.id, course(s)); g.people(); };
  const text = (c, v) => c.k === 'b' ? `${c.w} the ${c.name}` : c.k === 's' ? `${c.w[v]} the ${c.name}` : `Set ${c.name} to ${c.k === 'l' ? v : c.w[v]}`;
  const say = s => send(s.id, {t: 'order', id: s.order.id, text: s.order.text, left: Math.max(0, s.order.end - g.T), all: s.order.all}), race = s => { const m = {t: 'race', p: +g.pos.toFixed(1), f: +g.fire.toFixed(1)}; s ? send(s.id, m) : all(m); };
  function order(s) { const busy = new Set(g.seats.map(q => q.order?.c).filter(Boolean)), team = crew(), others = team.filter(q => q !== s), from = others.length && rnd() > .14 ? others : [s], free = l => l.flatMap(q => q.panel).filter(c => !busy.has(c) && c !== s.was); const l = free(from), c = pick(l.length ? l : free(team)); if (!c) { s.next = g.T + .5; return; }
    const top = {b: 1, s: 2, l: 5, d: 3}[c.k]; let v = 1; if (c.k !== 'b') { v = Math.floor(rnd() * (top - 1)); if (v >= c.v) v++; } const t = ORDER(g.n, team.length); s.was = c; s.order = {id: ++ids, c, v, text: text(c, v), start: g.T, end: g.T + t, all: t}; say(s); }
  const move = d => { g.pos = Math.min(100, g.pos + d * g.step1); race(); if (g.pos >= 100) won(); };
  function won() { g.phase = 'won'; g.says = pick(WORDS.critic.filter(q => q !== g.says)); all({t: 'won', says: g.says}); g.until = g.T + 1.6; for (const s of g.seats) s.order = null; }

  /* ---- a phone says something ---- */
  g.recv = (id, d) => { const s = seat(id); if (!s?.on || g.phase !== 'play' || g.paused) return; if (d.t === 'act') act(s, d); else if (d.t === 'ev' && g.ev && d.id === g.ev.id) hand(s, d.v); };
  function act(s, d) { const c = s.panel?.find(q => q.id === d.id); if (!c) return; const v = Math.floor(+d.v) || 0; if (c.k !== 'b') { if (v === c.v || v < 0 || v > {s: 1, l: 4, d: 2}[c.k]) return; c.v = v; } const q = g.seats.find(q => q.order?.c === c);
    if (q) { if (c.k !== 'b' && q.order.v !== v) return; const took = g.T - q.order.start; q.order = null; q.next = g.T + .45; c.late = g.T; g.done++; s.did++; s.time += took; q.called++; send(q.id, {t: 'good'}); if (q !== s) send(s.id, {t: 'nice', id: c.id}); move(1); }
    else if (g.T - c.late > 1.6) { s.wrong++; send(s.id, {t: 'oops', id: c.id}); move(-.2); } } // a press that comes a moment too late is no mistake

  /* ---- emergencies: everybody has to do the same thing ---- */
  const LONG = {freeze: 5.2, stir: 9, lid: 11, slam: 12}, tell = e => ({t: 'ev', id: e.id, k: e.k, left: Math.max(0, e.end - g.T), grace: Math.max(0, e.from - g.T), p: part(e)}), part = e => crew().map(s => ({id: s.id, v: +(e.v[s.id] || 0).toFixed(2)}));
  function alarm(k) { const kinds = KINDS.filter(q => q !== g.lastEv); k ||= pick(crew().length < 2 ? kinds.filter(q => q !== 'slam') : kinds); g.lastEv = k; g.ev = {id: ++ids, k, from: g.T + 1.9, end: g.T + LONG[k], v: {}, start: g.T}; all(tell(g.ev)); } g.alarm = alarm;
  function hand(s, v) { const e = g.ev; if (e.k === 'freeze') { if (g.T >= e.from) finish(false, `${s.name} moved!`); return; } if (e.k === 'slam') { if (v && g.T >= e.start + .8) { e.v[s.id] = 1; (e.at ||= {})[s.id] = g.T; } } else e.v[s.id] = Math.max(0, Math.min(1, +v || 0)); check(); }
  function check() { const e = g.ev; if (!e) return; const c = crew(); if (!c.length) return; const full = c.every(s => e.v[s.id] >= 1); if (e.k === 'lid') e.held = full ? e.held ?? g.T : null; else if (full && e.k !== 'freeze') return finish(true); e.news = true; }
  function finish(ok, why) { const e = g.ev, gone = g.T - e.start; g.ev = null; for (const s of g.seats) { if (s.order) { s.order.end += gone; s.order.start += gone; } s.next += gone; } g.messAt += gone; all({t: 'evend', ok, why}); if (ok) move(1.5); else move(-2); for (const s of crew()) if (s.order) say(s); }

  /* ---- time ---- */
  let tick = 0; g.step = dt => { if (g.paused || g.phase === 'lobby' || g.phase === 'over') return; g.T += dt;
    if (g.phase === 'intro') { if (g.T >= g.until) { g.phase = 'play'; all({t: 'play'}); race(); } return; } if (g.phase === 'won') { if (g.T >= g.until) g.course(g.n + 1); return; }
    const e = g.ev; if (e) { if (e.k === 'slam') for (const id in e.at || {}) if (g.T - e.at[id] > .9 && e.v[id]) { e.v[id] = 0; e.news = true; } if (e.news) { e.news = false; all({t: 'evp', p: part(e)}); } if (e.k === 'lid' && e.held != null && g.T - e.held > 2.2) finish(true); else if (g.T >= e.end) finish(e.k === 'freeze', 'Too slow!'); return; }
    if (!crew().length) return; g.fire += g.speed * dt;
    for (const s of crew()) { if (s.order && g.T > s.order.end + .35) { s.order.c.late = g.T; s.order = null; s.next = g.T + .7; s.lost++; g.missed++; send(s.id, {t: 'bad'}); move(-.8); } else if (!s.order && g.T >= s.next) order(s); }
    if (g.pos <= g.fire) return over(); if ((tick += dt) > .3) { tick = 0; race(); } if (g.plan.length && g.pos >= g.plan[0]) { g.plan.shift(); alarm(); return; }
    if (g.n > 1 && g.T > g.messAt) { g.messAt = g.T + Math.max(3.5, 11 - g.n) / Math.sqrt(crew().length / 3) + rnd() * 4; const s = pick(crew()), k = pick(['cat', 'grease', 'steam']), aim = g.seats.find(q => q.order && s.panel.includes(q.order.c)); send(s.id, {t: 'mess', k, id: k === 'steam' ? 0 : (aim && rnd() < .5 ? aim.order.c : pick(s.panel)).id}); } };
  function over() { g.phase = 'over'; const S = g.seats.filter(s => s.panel), by = (f, min = -1e9) => { const l = S.filter(s => f(s) > min).sort((a, b) => f(b) - f(a)); return l[0]; }, aw = []; if (S.length > 1) { const add = (title, s, why) => s && aw.push({title, name: s.name, hue: s.hue, why}); add('Busiest Tentacle', by(s => s.did, 0), s => 0); if (aw[0]) aw[0].why = `${by(s => s.did).did} orders carried out`; const f = by(s => s.did > 2 ? -s.time / s.did : -1e9, -1e8); add('Hot Hands', f, f && `${(f.time / f.did).toFixed(1)} seconds for each order`); const w = by(s => s.wrong, 1); add('Presses Everything', w, w && `${w.wrong} things nobody asked for`); const l = by(s => s.lost, 0); add('Whispers in a Burning Kitchen', l, l && l.lost === 1 ? 'one order nobody heard' : `${l.lost} orders nobody heard`); }
    g.end = {t: 'over', n: g.n, dish: g.dish, done: g.done, missed: g.missed, rank: WORDS.ranks[Math.min(WORDS.ranks.length - 1, g.n - 1)], aw}; all(g.end); }
  g.start = (n = 1) => { g.done = g.missed = 0; g.says = ''; g.seats = g.seats.filter(s => s.on); g.seats.forEach((s, i) => { s.hue = i; s.did = s.called = s.time = s.wrong = s.lost = 0; }); g.course(n); };
  g.pause = why => { if (g.paused === why || ['lobby', 'over'].includes(g.phase)) return; g.paused = why; all(why ? {t: 'pause', why} : {t: 'go'}); };
  g.toLobby = () => { g.phase = 'lobby'; g.paused = ''; g.ev = null; g.seats = g.seats.filter(s => s.on); for (const s of g.seats) s.panel = s.order = null; all({t: 'lobby'}); g.people(); };
  return g;
}
