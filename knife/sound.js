// Five Fingers: sounds and music, made on the spot. Three songs: a tavern tune written for this game, "In the Hall of the Mountain King" by Edvard Grieg (1875), or an audio file of your own.
const Sound = (() => {
  let ac = null, out = null, sfx = null, band = null, box = null, noise = null, vol = 1, off = null, next = 0;
  const hz = m => 440 * 2 ** ((m - 69) / 12);
  function build(c) { ac = c; out = c.createDynamicsCompressor(); out.threshold.value = -14; out.ratio.value = 5; sfx = c.createGain(); sfx.gain.value = 1.2; band = c.createGain(); band.gain.value = .72; box = c.createBiquadFilter(); box.type = 'lowpass'; box.frequency.value = 2800; box.connect(band); sfx.connect(out); band.connect(out); const soft = c.createWaveShaper(), cu = new Float32Array(1025); for (let i = 0; i < 1025; i++) cu[i] = Math.tanh((i / 512 - 1) * 1.7) * .95; soft.curve = cu; const m = c.createGain(); m.gain.value = vol; out.master = m; out.connect(soft).connect(m).connect(c.destination); noise = c.createBuffer(1, c.sampleRate, c.sampleRate); const x = noise.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1; }
  function env(t, a, d, v, to) { const g = ac.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); g.connect(to); return g; }
  function tone(type, slide, t, a, d, v, to = sfx) { const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(slide[0][1], t); for (const [s, f] of slide.slice(1)) o.frequency.exponentialRampToValueAtTime(f, t + s); o.connect(env(t, a, d, v, to)); o.start(t); o.stop(t + a + d + .02); }
  const flat = (type, m, t, a, d, v, to) => tone(type, [[0, hz(m)]], t, a, d, v, to);
  function hiss(kind, f0, f1, t, a, d, v, to = sfx, q = 1) { const s = ac.createBufferSource(), b = ac.createBiquadFilter(); s.buffer = noise; b.type = kind; b.Q.value = q; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + a + d); s.connect(b).connect(env(t, a, d, v, to)); s.start(t, Math.random() * .4); s.stop(t + a + d + .02); }
  const FX = {
    stab: (t, i = 0) => { tone('sine', [[0, 260 + i * 34], [.05, 120 + i * 14]], t, .001, .07, .55); hiss('bandpass', 1900, 900, t, .001, .035, .7); flat('triangle', 88 + i, t, .002, .09, .05); }, // thock into the wood
    cut: t => { tone('sine', [[0, 280], [.05, 900]], t, .002, .07, .8); hiss('highpass', 1800, 3000, t, .001, .03, .5); tone('triangle', [[0, 620], [.12, 1050], [.55, 240]], t + .1, .01, .5, .4); }, // a cork, and a slide whistle down
    ouch: t => { tone('triangle', [[0, 520], [.08, 980], [.3, 560]], t, .006, .3, .45); hiss('bandpass', 2600, 1500, t, .001, .04, .6); },
    skip: t => { for (const [q, f] of [[0, 520], [.11, 480], [.22, 760]]) { tone('square', [[0, f], [.03, f * 1.35], [.09, f * .8]], t + q, .004, .09, .16); hiss('bandpass', 1700, 1200, t + q, .002, .05, .25); } }, // a chicken
    lucky: t => { flat('triangle', 79, t, .003, .1, .22); flat('triangle', 84, t + .07, .003, .16, .22); },
    out: t => [62, 61, 60, 59].forEach((m, i) => tone('sawtooth', [[0, hz(m - 7)], [.25, hz(m - 7.4)]], t + .5 + i * .24, .02, i === 3 ? .7 : .22, .17)),
    win: t => [62, 66, 69, 74, 69, 74].forEach((m, i) => { flat('triangle', m, t + i * .11, .004, i === 5 ? .8 : .14, .4); flat('square', m + 12, t + i * .11, .004, i === 5 ? .7 : .1, .08); }),
    join: (t, i = 0) => { flat('triangle', 69 + [0, 2, 4, 7, 9, 12][i % 6], t, .003, .25, .4); }, tick: t => flat('triangle', 76, t, .002, .1, .4)
  };
  // ---- the tavern song, written for this game: a plucked guitar in E minor, two notes a beat, two parts of four bars, each twice. Three knocks close every part ----
  const TA = [64, 67, 71, 67, 76, 71, 67, 71, 74, 73, 71, 69, 71, 0, 66, 0, 62, 66, 69, 66, 74, 69, 66, 69, 71, 69, 67, 66, 64, 0, 64, 0], TB = [76, 0, 76, 74, 71, 0, 67, 71, 74, 0, 74, 73, 69, 0, 66, 69, 71, 0, 71, 69, 67, 69, 71, 73, 74, 71, 69, 66, 64, 0, 64, 0];
  const Em = [52, 59, 64, 67], D = [50, 57, 62, 66], Bm = [47, 59, 62, 66], Gj = [43, 59, 62, 67], CA = [Em, Em, Bm, Bm, D, D, Em, Em], CB = [Em, Em, D, D, Gj, Gj, D, Em];
  const pluck = (m, t, l, v) => { flat('triangle', m, t, .002, l, v, band); flat('sawtooth', m, t, .002, l * .35, v * .4, box); hiss('bandpass', 2600, 2200, t, .001, .012, v * .5, band); };
  function tavern(n, t, d, big, soft) { if (n < 0) { if (n % 2 === 0) { pluck(52, t, d * 1.6, .4); if (!soft) hiss('bandpass', 1500, 1100, t, .001, .05, .5, band, 2); } return; }
    const O = OLD[now], part = (n >> 5) % 4, B = part > 1, i = n % 32, q = O ? O.lines[(n >> 5) % O.lines.length][i] : (B ? TB : TA)[i], c = O ? O.chords[(n >> 5) % O.chords.length][i >> 2] : (B ? CB : CA)[i >> 2], e = n % 2, v = soft ? .6 : 1; if (!e) pluck(c[0] - (n % 4 ? 5 : 0) + (n % 4 && c[0] < 48 ? 12 : 0), t, Math.max(.18, d * 1.7), .42 * v); else c.slice(1).forEach((m, k) => pluck(m, t + k * Math.min(.012, d * .06), d * 1.1, .1 * v)); // bass, and a quick strum after it
    if (q) { pluck(q, t, Math.max(.16, d * 1.6), .3 * v); if (big > 1 && !soft) pluck(q + 12, t, d * 1.2, .1); if (big > 2) { flat('sawtooth', q, t, .02, d * 1.1, .05, box); flat('sawtooth', q * 1 + .06, t, .02, d * 1.1, .05, box); } if (big > 4) flat('square', q + 12, t, .006, d * .8, .045, box); } // melody, then a second guitar, a fiddle and a pipe
    if (soft) return; if (!O && i > 25 && !e) hiss('bandpass', 1300, 800, t, .001, .06, .75, band, 3); // knock, knock, knock
    if (big > 0 && !e) tone('sine', [[0, 150], [.05, 66], [.15, 44]], t, .002, .16, .5, band); if (big > 1 && n % 4 === 2) hiss('bandpass', 1700, 1300, t, .001, .08, .42, band); if (big > 2 && e) hiss('highpass', 6500, 7500, t, .001, .03, .13, band); if (big > 1 && !i) hiss('highpass', 4500, 6500, t, .002, .7, .22, band); }
  // ---- the Mountain King: two notes a beat, four bars of four beats. The lower part twice, the higher part twice, the lower part twice again ----
  const _ = 0, LOW = [59, 61, 62, 64, 66, 62, 66, _, 65, 61, 65, _, 64, 60, 64, _, 59, 61, 62, 64, 66, 62, 66, 71, 69, 66, 62, 66, 69, _, _, _], HIGH = [66, 68, 70, 71, 73, 70, 73, _, 74, 70, 74, _, 73, 70, 73, _, 66, 68, 70, 71, 73, 70, 73, _, 74, 70, 74, _, 73, _, _, _];
  // n: half beats since the melody began; d: seconds per half beat; big: 0 to 6, how many instruments; soft: the start page
  function king(n, t, d, big, soft) {
    if (n < 0) { if (n % 2 === 0) { flat('triangle', 47, t, .005, d * 1.5, .4, band); if (!soft) hiss('bandpass', 2400, 1800, t, .001, .05, .35, band); } return; }
    const part = Math.floor(n / 32) % 6, H = part === 2 || part === 3, i = n % 32, bar = i >> 3, q = (H ? HIGH : LOW)[i], lo = H ? HIGH : LOW, e = n % 2, v = soft ? .55 : 1, c = H ? [58, 61, 66] : bar === 3 ? [62, 66, 69] : bar === 1 ? i % 8 < 4 ? [61, 65] : [60, 64] : [59, 62, 66], root = H ? 42 : bar === 3 ? 50 : 47;
    if (!e) { const f = root + (n % 4 ? H ? 7 : bar === 3 ? -5 : 7 : 0) - (n % 4 && !H && bar !== 3 ? 12 : 0); flat('triangle', f, t, .005, d * 1.3, .5 * v, band); if (big) flat('sawtooth', f, t, .005, d, .14, box); }
    else for (const m of c) { flat('triangle', m, t, .003, d * .6, .07 * v, band); if (big > 1) flat('sawtooth', m, t, .004, d * .5, .035, box); }
    if (q) { const l = d * (lo[i + 1] === _ ? 1.5 : .8); flat('triangle', q, t, .003, l, .26 * v, band); if (soft) flat('sine', q + 12, t, .002, l * 1.4, .09, band); else { flat('sawtooth', q, t, .006, l * .8, .1, box); if (big > 1) flat('sawtooth', q + 12, t, .006, l * .7, .07, box); if (big > 3) { flat('square', q + 12, t, .004, l * .7, .045, box); flat('sawtooth', q - 12, t, .008, l, .09, box); } if (big > 4) flat('square', q + 24, t, .003, l * .6, .025, band); } }
    if (soft) return;
    if (big > 0 && !e) tone('sine', [[0, 150], [.05, 66], [.15, 44]], t, .002, .16, .55, band); // stamping
    if (big > 1 && e) hiss('highpass', 6500, 7500, t, .001, .03, .14, band); if (big > 2 && n % 4 === 2) hiss('bandpass', 1800, 1300, t, .001, .08, .42, band);
    if (i === 0 && big > 1) hiss('highpass', 4500, 6500, t, .002, .8, .24, band); if (big > 2 && i > 27) hiss('bandpass', 1500, 1300, t, .001, .06, .3 + (i - 28) * .1, band); if (big > 4 && bar === 3 && n % 4 === 0) for (const m of [50, 57, 62]) flat('sawtooth', m, t, .01, d * 1.6, .07, box); // brass
  }
  // ---- old songs that belong to everybody: the tune in two notes a beat, four bars a line, and a chord for every half bar ----
  const Dm = [50, 57, 62, 65], Cj = [48, 55, 60, 64], Am = [45, 57, 60, 64], E7 = [40, 56, 59, 62], Dj = [50, 57, 62, 66], A7 = [45, 57, 61, 64];
  const OLD = {
    sailor: {lines: [[69, 0, 69, 69, 69, 0, 69, 69, 69, 0, 62, 0, 65, 0, 69, 0, 67, 0, 67, 67, 67, 0, 67, 67, 67, 0, 60, 0, 64, 0, 67, 0], [69, 0, 69, 69, 69, 0, 69, 69, 69, 0, 71, 0, 72, 0, 74, 0, 72, 0, 69, 0, 67, 0, 64, 0, 62, 0, 0, 0, 62, 0, 0, 0], [69, 0, 0, 0, 69, 0, 0, 69, 69, 0, 62, 0, 65, 0, 69, 0, 67, 0, 0, 0, 67, 0, 0, 67, 67, 0, 60, 0, 64, 0, 67, 0], [69, 0, 0, 0, 69, 0, 0, 69, 69, 0, 71, 0, 72, 0, 74, 0, 72, 0, 69, 0, 67, 0, 64, 0, 62, 0, 0, 0, 62, 0, 0, 0]], chords: [[Dm, Dm, Dm, Dm, Cj, Cj, Cj, Cj], [Dm, Dm, Dm, Dm, Cj, Cj, Dm, Dm]]},
    korobeiniki: {lines: [[76, 0, 71, 72, 74, 0, 72, 71, 69, 0, 69, 72, 76, 0, 74, 72, 71, 0, 0, 72, 74, 0, 76, 0, 72, 0, 69, 0, 69, 0, 0, 0], [74, 0, 0, 77, 81, 0, 79, 77, 76, 0, 0, 72, 76, 0, 74, 72, 71, 0, 71, 72, 74, 0, 76, 0, 72, 0, 69, 0, 69, 0, 0, 0]], chords: [[E7, E7, Am, Am, E7, E7, Am, Am], [Dm, Dm, Cj, Cj, E7, E7, Am, Am]]},
    cancan: {lines: [[62, 0, 0, 0, 64, 67, 66, 64, 69, 0, 69, 0, 69, 71, 66, 67, 64, 0, 64, 0, 64, 67, 66, 64, 62, 74, 73, 71, 69, 67, 66, 64], [62, 0, 0, 0, 64, 67, 66, 64, 69, 0, 69, 0, 69, 71, 66, 67, 64, 0, 64, 0, 64, 67, 66, 64, 62, 0, 69, 0, 62, 0, 0, 0]], chords: [[Dj, A7, Dj, Dj, A7, A7, Dj, A7], [Dj, A7, Dj, Dj, A7, A7, Dj, Dj]]}
  };
  let song = 'sailor', now = 'sailor'; const LIST = ['sailor', 'korobeiniki', 'cancan', 'tavern', 'king']; const play = (...a) => now === 'king' ? king(...a) : tavern(...a);
  // the knife you can hear: a small click half a beat before, then a knock when you have to stab; a trick growls instead, a whole beat before
  function cue(kind, t, d) { if (kind === 'ready') flat('sine', 91, t, .001, .04, .3); else if (kind === 'now') { tone('square', [[0, 1050], [.03, 820]], t, .001, .05, .34); tone('sine', [[0, 420], [.05, 300]], t, .001, .08, .7); } else { const l = Math.min(.34, d * .8); tone('sawtooth', [[0, 150], [l, 96]], t, .01, l, .3, sfx); tone('square', [[0, 155], [l, 99]], t, .01, l, .16, sfx); } }
  // ---- your own song: taps are the moments of its beats, in seconds. Between two beats it is played just as fast as the game needs it, and the part from the first to the last tap is repeated ----
  const own = {buf: null, taps: []}; let src = null; const hush = () => { if (src) { try { src.stop(); } catch {} src = null; } };
  function mine(k, w, d) { const n = own.taps.length - 1, j = k % n; if (!j || !src) { try { src?.stop(w); } catch {} src = ac.createBufferSource(); src.buffer = own.buf; const v = ac.createGain(); v.gain.value = .9; src.connect(v).connect(band); src.playbackRate.value = (own.taps[j + 1] - own.taps[j]) / d; src.start(w, own.taps[j]); } src.playbackRate.setValueAtTime(Math.max(.25, Math.min(6, (own.taps[j + 1] - own.taps[j]) / d)), w); }
  // people tap a little unevenly: every tap is moved onto the line through its neighbours, and only whole bars of four beats are kept
  const even = l => { const o = l.map((_, i) => { const a = Math.max(0, i - 3), b = Math.min(l.length - 1, i + 3), n = b - a + 1, mx = (a + b) / 2, my = l.slice(a, b + 1).reduce((x, y) => x + y, 0) / n; let p = 0, q = 0; for (let k = a; k <= b; k++) { p += (k - mx) * (l[k] - my); q += (k - mx) ** 2; } return Math.max(0, my + (i - mx) * p / q); }); return o.slice(0, Math.floor((o.length - 1) / 4) * 4 + 1); };
  return {
    build, FX, play, own, even, hush, pick(k) { song = k; if (LIST.includes(k)) now = k; hush(); }, get song() { return song; }, next() { if (song === 'mix') { const l = LIST.filter(k => k !== now); now = l[Math.floor(Math.random() * l.length)]; } else if (song === 'own') now = 'tavern'; }, decode: b => ac.decodeAudioData(b), get clock() { return ac ? ac.currentTime - Math.min(.3, ac.outputLatency || 0) : 0; },
    listen() { hush(); src = ac.createBufferSource(); src.buffer = own.buf; src.connect(band); const t = ac.currentTime + .1; src.start(t); return {t, src}; },
    wake() { if (!ac) { try { build(new (window.AudioContext || window.webkitAudioContext)()); } catch { return; } ac.onstatechange = () => this.changed?.(); } if (ac.state === 'suspended') ac.resume().catch(() => {}); },
    get on() { return ac?.state === 'running'; }, volume(v) { vol = v; if (out) out.master.gain.value = v; },
    fx(k, i) { if (ac?.state === 'running') FX[k](ac.currentTime, i); },
    reset() { next = 0; off = null; hush(); }, skip(k) { next = k * 2; hush(); },
    // keeps the band exactly on the beats of the game, and allows for loudspeakers that answer late
    music(G, soft) { if (ac?.state !== 'running') { off = null; return; } const o = ac.currentTime - G.T; off = off === null || Math.abs(o - off) > .06 ? o : off + (o - off) * .05; const lag = Math.min(.2, ac.outputLatency || 0);
      for (;;) { const b = G.beat(next >> 1), t = b.t + (next & 1 ? b.d / 2 : 0); if (t > G.T + .16 + lag) break; const w = t + off - lag; if (w > ac.currentTime - .02) if (song === 'own' && own.buf && own.taps.length > 4 && !soft && next >= COUNT * 2) { if (next % 2 === 0) mine((next >> 1) - COUNT, Math.max(w, ac.currentTime), b.d); } else play(next - COUNT * 2, Math.max(w, ac.currentTime), b.d / 2, Math.floor((next - COUNT * 2) / 64) + 1 - (next < COUNT * 2 + 32), soft);
          if (!soft && w > ac.currentTime - .02 && next >= COUNT * 2 - 1) { const u = Math.max(w, ac.currentTime), k = next >> 1, a = G.beat(k + 1), trick = x => x.s % 1; if (next & 1) { if (!trick(a)) cue('ready', u, b.d); } else { if (!trick(b)) cue('now', u, b.d); if (trick(a)) cue('trick', u, b.d); } }
          next++; } }
  };
})();
