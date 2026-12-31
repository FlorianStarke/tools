// Five Fingers: the rules. No drawing, no sound and no phones in here.
// The knife moves by itself, the same way for everyone, and rests on a spot at every beat of the song. A player only decides when to stab.
// Every finger bears two cuts: the first one hurts, the second one takes it off. v is how far up or down in its gap the knife comes down.
// Spots 0 to 5 are the gaps around the five fingers; 0.5, 1.5 … 4.5 are the fingers themselves. A beat on a finger is a trick: do not stab.
const COUNT = 4, OPEN = .32, REST = 3, CHICKEN = 5; // beats of counting in, how far off the beat a stab may be (in beats), beats without danger after a cut, stabs you may leave out before you are a chicken
// beats a minute at beat k: quicker and quicker up to 150, then every step adds less, and in the end only a little
const EASE = 110, tempo = k => { const up = q => 84 + .5 * q + .0008 * q * q, x = k - EASE, a = .5 + .0016 * EASE, z = .15; return x < 0 ? up(k) : Math.min(330, up(EASE) + z * x + (a - z) * 60 * (1 - Math.exp(-x / 60))); };

function newKnife(n, {seed = Math.random() * 1e9, slow = false} = {}) {
  let r = seed >>> 0; const rnd = () => (r = (r * 1664525 + 1013904223) >>> 0) / 4294967296;
  const RUNS = [[0, 1, 2, 3, 4, 5, 4, 3, 2, 1], [0, 1, 0, 2, 0, 3, 0, 4, 0, 5], [5, 4, 5, 3, 5, 2, 5, 1, 5, 0], [0, 2, 1, 3, 2, 4, 3, 5, 3, 1], [0, 5, 1, 4, 2, 3, 2, 4, 1, 5]];
  const g = {T: 0, beats: [], k: -1, over: false, events: [], players: Array.from({length: n}, (_, i) => ({i, fingers: [2, 2, 2, 2, 2], skips: 0, chicken: false, done: -1, word: -9, from: COUNT, hits: 0, out: 0, stab: -9, cut: -9, why: '', lost: -1}))};
  let run = 0, at = 0, trick = 0;
  function spot(k) { if (k < COUNT) return 0; if (at >= RUNS[run].length * 3) { at = 0; run = run < 2 ? run + 1 : 1 + Math.floor(rnd() * 4); } // the easy way three times, then the classic one, then anything
    if (!slow && k > 44 && k - trick > 5 && rnd() < Math.min(.2, .06 + k * .0006)) { trick = k; return Math.floor(rnd() * 5) + .5; } return RUNS[run][at++ % RUNS[run].length]; }
  g.beat = k => { while (g.beats.length <= k) { const i = g.beats.length, d = 60 / (slow ? 80 : tempo(i)), b = g.beats[i - 1]; g.beats.push({t: b ? b.t + b.d : .8, d, s: spot(i), v: rnd() * 2 - 1}); } return g.beats[k]; };
  g.near = T => { let k = Math.max(0, g.k); while (g.beat(k + 1).t <= T) k++; const b = g.beat(k), u = (T - b.t) / b.d; return u > .5 ? [k + 1, 1 - u] : [k, Math.abs(u)]; };
  g.where = (T, q = 's') => { let k = Math.max(0, g.k); while (g.beat(k + 1).t <= T) k++; const a = g.beat(k), b = g.beat(k + 1), u = Math.max(0, Math.min(1, ((T - a.t) / a.d - OPEN) / (1 - 2 * OPEN))); return a[q] + (b[q] - a[q]) * u * u * (3 - 2 * u); };
  const left = p => p.fingers.filter(Boolean).length;
  // only the finger that is really under the knife gets hurt; where there is none any more, or the knife is still in its gap, nothing happens
  function cut(p, pos, why, k) { const f = Math.floor(pos); if (Math.abs(pos - Math.round(pos)) < .12 || !p.fingers[f]) { p.done = Math.max(p.done, k); p.word = g.T; p.why = 'Lucky!'; g.events.push(['lucky', p]); return; } p.fingers[f]--; p.lost = f; p.gone = !p.fingers[f]; p.cut = p.word = g.T; p.why = why; p.from = k + 1 + REST; g.events.push(['cut', p]); if (!left(p)) { p.out = g.T; g.events.push(['out', p]); } }
  g.left = left;
  g.press = (i, T = g.T) => { const p = g.players[i]; if (!p || p.out || g.over) return; const [k, off] = g.near(T); if (k < COUNT && off > OPEN || k < p.from) { if (k >= p.from - 1 || k < COUNT) p.stab = g.T; return; }
    const b = g.beat(k), pos = g.where(T); if (p.done >= k && off <= OPEN) return; p.stab = g.T; p.at = pos; p.atV = g.where(T, 'v');
    if (off > OPEN) return cut(p, pos, T < b.t ? 'Too early!' : 'Too late!', k); p.done = k;
    if (b.s % 1) { if (p.fingers[Math.floor(b.s)]) cut(p, b.s, 'It was a trick!', k); return; } p.hits++; g.events.push(['stab', p]); };
  g.step = dt => { if (g.over) { g.T += dt; return; } g.T += dt; while (g.beat(g.k + 1).t <= g.T) { g.k++; g.events.push(['beat', g.k]); }
    const [k] = g.near(g.T), late = g.beat(k), q = (g.T - late.t) / late.d > OPEN + .1 ? k : k - 1; // the beat that is over for good, with a little patience for slow phones
    if (q >= COUNT) for (const p of g.players) if (!p.out && p.done < q && q >= p.from) { const b = g.beat(q); p.done = q; if (!(b.s % 1)) { p.skips++; p.word = g.T; p.why = p.skips < CHICKEN ? `Chicken? ${p.skips} of ${CHICKEN}` : 'Chicken!'; g.events.push(['skip', p]); if (p.skips >= CHICKEN) { p.chicken = true; p.out = g.T; g.events.push(['chicken', p]); } } }
    const alive = g.players.filter(p => !p.out); if (n > 1 && alive.length === 1 && !g.last) { g.last = alive[0]; g.wonAt = g.T; } else if (alive.length) return; g.over = true; g.events.push(['over', null]); };
  // the winner may go on alone, from the moment where the round stopped
  g.goOn = () => { g.T = g.wonAt; g.over = false; g.extra = true; g.before = g.last.hits; g.last.word = -9; for (const p of g.players) if (p.out) { p.out -= 3; p.word -= 3; p.cut -= 3; } };
  // a player who plays by itself, for the start page; clumsy is how often it makes a mistake
  g.auto = (i, clumsy = 0) => { const p = g.players[i]; if (p.out) return; const [k, off] = g.near(g.T), b = g.beat(k); if (p.plan?.k !== k) p.plan = {k, d: rnd() * .12, no: rnd() < clumsy}; if (k >= p.from && p.done < k && !p.plan.no && !(b.s % 1) && off <= OPEN && (g.T - b.t) / b.d >= p.plan.d - .06) g.press(i); };
  g.rank = () => [...g.players].sort((a, b) => (b.out || 1e9) - (a.out || 1e9) || b.hits - a.hits);
  return g;
}
