// Hot Soup: sounds and music, all made on the spot. Recorded sounds replace the built-in one for that move.
const Sound = (() => {
  const own = {}; let ac = null, out = null, sfx = null, band = null, noise = null, box = null, nose = null, mouth = [], vol = 1, at = 0, step = 0, run = 0;
  const hz = m => 440 * 2 ** ((m - 69) / 12);
  function build(c) { ac = c; out = c.createDynamicsCompressor(); out.threshold.value = -14; out.ratio.value = 5; const m = c.createGain(); m.gain.value = vol; sfx = c.createGain(); sfx.gain.value = 1.3; band = c.createGain(); band.gain.value = 1.1; box = c.createBiquadFilter(); box.type = 'lowpass'; box.frequency.value = 3300; box.Q.value = .8; box.connect(band); mouth = [[560, 5], [1900, 7]].map(([f, q]) => { const m = c.createBiquadFilter(); m.type = 'bandpass'; m.frequency.value = f; m.Q.value = q; m.connect(band); return m; }); nose = c.createBiquadFilter(); nose.type = 'bandpass'; nose.frequency.value = 1150; nose.Q.value = 2.6; nose.connect(sfx); sfx.connect(out); band.connect(out); const soft = c.createWaveShaper(), cu = new Float32Array(1025); for (let i = 0; i < 1025; i++) cu[i] = Math.tanh((i / 512 - 1) * 1.7) * .95; soft.curve = cu; out.connect(soft).connect(m).connect(c.destination); /* soft limit, so nothing crackles */ out.master = m; noise = c.createBuffer(1, c.sampleRate, c.sampleRate); const x = noise.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1; }
  function env(t, a, d, v, to) { const g = ac.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); g.connect(to); return g; }
  // slide: [[seconds, Hz], …]
  function tone(type, slide, t, a, d, v, to = sfx, wob = 0) { const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(slide[0][1], t); for (const [s, f] of slide.slice(1)) o.frequency.exponentialRampToValueAtTime(f, t + s); if (wob) { const l = ac.createOscillator(), q = ac.createGain(); l.frequency.value = wob; q.gain.setValueAtTime(slide[0][1] * .25, t); q.gain.exponentialRampToValueAtTime(1, t + a + d); l.connect(q).connect(o.frequency); l.start(t); l.stop(t + a + d); } o.connect(env(t, a, d, v, to)); o.start(t); o.stop(t + a + d + .02); }
  function hiss(kind, f0, f1, t, a, d, v, to = sfx, q = 1) { const s = ac.createBufferSource(), b = ac.createBiquadFilter(); s.buffer = noise; b.type = kind; b.Q.value = q; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + a + d); s.connect(b).connect(env(t, a, d, v, to)); s.start(t, Math.random() * .4); s.stop(t + a + d + .02); }
  const FX = {
    jump: t => { for (let k = 0; k < 5; k++) tone('triangle', [[0, 150 + k * 46], [.045, 330 + k * 95], [.1, 190 + k * 56]], t + k * .075, .004, .1, .62 - k * .1); tone('square', [[0, 95], [.06, 190], [.4, 420]], t, .004, .36, .1); },   // a mattress spring: boi-oi-oing, upwards
    duck: t => { for (const [q, v] of [[0, 1], [.15, .75]]) { tone('sawtooth', [[0, 330], [.03, 410], [.13, 225]], t + q, .008, .13, 1.7 * v, nose); tone('square', [[0, 165], [.03, 205], [.13, 112]], t + q, .008, .12, .5 * v, nose); hiss('bandpass', 1500, 1000, t + q, .003, .09, .3 * v, nose); } },   // quack, quack
    dash: t => { for (let k = 0; k < 7; k++) { const f = 250 + (k % 2) * 120 + k * 22; tone('sine', [[0, f * 1.5], [.02, f]], t + k * .032, .001, .05, .8); } hiss('bandpass', 700, 6500, t + .17, .05, .25, 1.3, sfx, 2.5); tone('sawtooth', [[0, 130], [.22, 900]], t + .19, .01, .2, .13); },   // feet on the spot like bongos, then off
    scoop: t => { for (const [q, v, l] of [[1, .4, .5], [2.76, .3, .4], [5.4, .2, .28], [8.93, .12, .18]]) tone('sine', [[0, 392 * q], [l, 389 * q]], t, .001, l, v); hiss('highpass', 3500, 6000, t, .001, .03, .8); },   // a frying pan: clang
    caught: t => { const n = [0, 2, 4, 7, 9, 12, 14, 16][run++ % 8]; tone('sine', [[0, 700], [.05, 260], [.13, 900]], t + .22, .003, .13, .6); for (const m of [76, 83]) tone('triangle', [[0, hz(m + n)], [.3, hz(m + n)]], t + .3, .003, .32, .28); }, // plop into the bowl; the notes climb towards a refill
    refill: t => { run = 0; [69, 73, 76, 81, 85].forEach((m, i) => tone('triangle', [[0, hz(m)], [.4, hz(m)]], t + .3 + i * .07, .004, .4, .4)); },
    land: t => { tone('sine', [[0, 150], [.08, 55]], t, .002, .1, .5); hiss('lowpass', 900, 200, t, .002, .06, .25); },
    smash: t => { hiss('bandpass', 1500, 400, t, .002, .3, 1.5); hiss('lowpass', 2600, 250, t, .002, .4, .8); for (let i = 0; i < 4; i++) tone('square', [[0, 210 - i * 30], [.08, 70]], t + i * .05, .002, .1, .22); },
    spill: t => { tone('triangle', [[0, 520], [.4, 95]], t, .01, .42, .45, sfx, 18); for (let i = 0; i < 5; i++) tone('sine', [[0, 300 + i * 90], [.07, 620 + i * 120]], t + .1 + i * .06, .005, .07, .25); hiss('lowpass', 1800, 300, t, .005, .3, .7); },
    splash: t => { hiss('lowpass', 3000, 350, t, .01, .7, 1.4); tone('sine', [[0, 240], [.25, 60]], t, .005, .3, .6); },
    over: t => [69, 68, 67, 66].forEach((m, i) => tone('sawtooth', [[0, hz(m - 12)], [.3 + (i === 3) * .6, hz(m - 12) * (i === 3 ? .9 : .99)]], t + .35 + i * .34, .03, i === 3 ? .9 : .3, .16, sfx, i === 3 ? 6 : 0)),
    whistle: t => { tone('sine', [[0, 2300], [.9, 420]], t, .12, .8, .3); hiss('bandpass', 3200, 700, t, .3, .6, .3); },
    boom: t => { tone('sine', [[0, 150], [.1, 55], [.6, 32]], t, .002, .6, 1); hiss('lowpass', 2600, 140, t, .002, .6, 1.4); for (const q of [.12, .2, .31]) hiss('bandpass', 900, 400, t + q, .001, .07, .6); },
    swoop: t => { tone('sawtooth', [[0, 210], [.2, 330], [.8, 120]], t, .05, .75, .3, sfx, 21); hiss('bandpass', 500, 1700, t, .5, .5, .8); },
    roar: t => { tone('sawtooth', [[0, 62], [.25, 118], [1.5, 36]], t, .08, 1.5, .5, sfx, 23); tone('square', [[0, 44], [.3, 80], [1.5, 28]], t, .08, 1.4, .3, sfx, 31); hiss('lowpass', 1300, 180, t, .1, 1.5, 1.3); hiss('bandpass', 700, 260, t, .1, 1.2, .8); },
    tick: t => tone('triangle', [[0, 660], [.1, 640]], t, .002, .1, .4), go: t => { tone('triangle', [[0, 990], [.3, 990]], t, .002, .32, .45); tone('triangle', [[0, 1485], [.3, 1485]], t, .002, .3, .2); }
  };
  // ---- "Savitaipaleen polkka", the traditional Finnish tune also known as Ievan polkka, in this game's own arrangement.
  // A minor, 2/4, eight sixteenths a bar; two parts of eight bars, each played twice ----
  const R = 0, Am = [45, 57, 60, 64], G = [43, 55, 59, 62], E = [40, 56, 59, 64], C = [48, 60, 64, 67];
  const PA = [[69, R, R, 69, 69, R, 71, R], [72, R, 69, R, 69, R, 72, R], [71, R, 67, R, 67, R, 71, R], [72, 71, 69, 67, 69, R, 64, R], [69, R, R, 69, 69, R, 71, R], [72, R, 69, R, 69, R, R, R], [74, R, 76, 74, 72, R, 71, R], [69, R, R, R, 69, R, R, R]], CA = [Am, Am, G, Am, Am, Am, E, Am];
  const PB = [[76, R, R, 72, 72, R, 76, R], [74, R, 71, R, 71, R, 72, R], [74, R, 76, 74, 72, R, 71, R], [69, R, 71, R, 72, R, 74, R], [76, R, R, 72, 72, R, 76, R], [74, R, 71, R, 71, R, 72, R], [74, R, 76, 74, 72, R, 71, R], [69, R, R, R, 69, R, R, R]], CB = [C, G, E, Am, C, G, E, Am];
  const below = (m, c) => { let r = m - 12; for (const x of c) for (let y = x; y < m - 2; y += 12) if (y > r) r = y; return r; }; // the nearest chord note under the melody
  const flat = (type, f, t, a, d, v, to) => tone(type, [[0, f], [d, f]], t, a, d, v, to);
  const reed = (m, t, d, v) => { const f = hz(m); flat('sawtooth', f * 1.004, t, .008, d, v, box); flat('sawtooth', f * .996, t, .008, d, v, box); flat('square', f, t, .008, d, v * .5, box); }; // accordion
  const kick = (t, v) => tone('sine', [[0, 170], [.05, 72], [.16, 45]], t, .002, .17, v, band), clap = (t, v) => { for (const q of [0, .011, .024]) hiss('bandpass', 1500, 1250, t + q, .001, q ? .09 : .02, v, band, 1.2); };
  const hey = (t, v) => { for (const q of [196, 247, 294, 311]) for (const m of mouth) tone('sawtooth', [[0, q * .92], [.05, q * 1.06], [.24, q * .86]], t, .02, .24, v, m); hiss('highpass', 2500, 1800, t, .005, .06, v * .5, band); }; // a small crowd
  // speed: 1 at the start, 2 to 3 at the end; st: stage, each one adds something, some go up a tone; tight: only one bowl of soup left
  function bar8(n, t, d, st, tight) { if (st < 0) return menu(n, t, d); dance(n, t, d, st, tight); if (st > 6) band8(n, t, d, st); }
  // the start page: the same tune, slow and soft, like a music box over a sleepy tuba
  function menu(n, t, d) { const b = (n >> 3) % 32, s = n % 8, B = b > 15, i = b % 8, c = (B ? CB : CA)[i], T = (B ? PB : PA)[i], q = T[s]; if (s % 4 === 0) { const f = hz(c[0] + (s ? (c[0] > 43 ? -5 : 7) : 0)); flat('triangle', f, t, .02, d * 2.6, .42, band); } if (s % 4 === 2) for (const m of c.slice(1)) flat('triangle', hz(m), t, .01, d * 1.6, .085, band); if (q) { const f = hz(q + 12), l = T[s + 1] === R ? 4 : 2.2; flat('sine', f, t, .004, d * l, .22, band); flat('sine', f * 3, t, .002, d * .9, .05, band); if (B) flat('sine', hz(below(q, c) + 12), t, .004, d * l, .11, band); } if (b % 16 > 7 && s % 4 === 2) hiss('highpass', 6000, 7000, t, .004, .05, .07, band); }
  // from the dragon on it is still the same polka: a trombone, kettledrums and a trumpet join the band, and the noises of the dragons and the meteors fall on the beat
  const drum = (t, v, f = 92) => { tone('sine', [[0, f * 1.6], [.05, f], [.34, f * .8]], t, .002, .36, v, band); hiss('lowpass', 900, 160, t, .001, .07, v * .4, band); };
  const boom = (t, v) => { tone('sine', [[0, 130], [.12, 52], [.7, 30]], t, .002, .75, v, band); hiss('lowpass', 2400, 120, t, .002, .8, v * 1.1, band); for (const q of [.13, .22, .34]) hiss('bandpass', 1100 - q * 1500, 400, t + q, .001, .07, v * .5, band); }; // a hit, and stones rolling after it
  const roar = (t, l, v, k) => { tone('sawtooth', [[0, hz(k)], [l * .25, hz(k + 7)], [l, hz(k - 5)]], t, l * .15, l, v, mouth[0], 23); tone('sawtooth', [[0, hz(k - 12)], [l * .25, hz(k - 5)], [l, hz(k - 17)]], t, l * .15, l, v * .5, box, 17); hiss('bandpass', 900, 300, t, l * .2, l, v * .8, band); }; // it growls on a note of the chord
  const cues = []; // what the picture should show, and when
  function band8(n, t, d, st) {
    const b = (n >> 3) % 32, s = n % 8, B = b > 15, i = b % 8, c = (B ? CB : CA)[i], T = (B ? PB : PA)[i], up = [5, 5, 7][Math.min(2, st - 7)], q = T[s], l = d * 8;
    if (q) { const e = d * (T[s + 1] === R ? 1.7 : .9), f = hz(q - 12 + up); flat('sawtooth', f, t, .015, e, .1, box); flat('sawtooth', f * 1.006, t, .015, e, .07, box); if (st > 8) flat('square', hz(q + up), t, .008, e * .8, .06, box); if (st > 9) reed(below(q, c) + up, t, e, .04); } // trombone, trumpet, one more accordion
    if (s === 0) drum(t, .5, hz(c[0] + up)); if (s === 4) drum(t, .34, hz(c[0] + up - 5)); if (i === 7 && s > 3) drum(t, .2 + (s - 4) * .1, hz(c[0] + up)); // kettledrums, tuned to the chord
    if (st > 9 && s % 4 === 2) hiss('highpass', 5000, 7000, t, .001, .07, .22, band);
    if (!s) {
      if (i === 0) { roar(t, l * 1.6, .55, 45 + up); cues.push([t, 'roar', l * 1.6]); } else if (i === 4 && st > 7) { roar(t, l * .9, .35, 52 + up); cues.push([t, 'roar', l * .9]); }
      if (i === 2 || i === 6 && st > 8) { hiss('bandpass', 500, 2600, t, l * .4, l * .5, .5, band); cues.push([t, 'fire', l]); } // a breath of fire over one bar
      if (st > 7 ? i % (st > 10 ? 2 : 4) === 1 : i === 5) { tone('sine', [[0, hz(c[1] + 36 + up)], [l * .98, hz(c[1] + 12 + up)]], t, l * .3, l * .72, .085, band); cues.push([t, 'meteor', l]); boom(t + l, st > 8 ? .6 : .45); } // whistles down for a bar and lands exactly on the next one
    } }
  function dance(n, t, d, st, tight) {
    const b = (n >> 3) % 32, s = n % 8, B = b > 15, i = b % 8, again = b % 16 > 7, c = (B ? CB : CA)[i], T = (B ? PB : PA)[i], up = [0, 0, 2, 2, 3, 3, 5, 5, 7][Math.min(8, st)], q = T[s], last = i === 7;
    if (s % 4 === 0) { const f = hz(c[0] + up + (s ? (c[0] > 43 ? -5 : 7) : 0)); tone('triangle', [[0, f * 1.03], [.03, f], [d * 2, f]], t, .006, d * 1.7, .7, band); flat('sawtooth', f, t, .006, d * 1.3, .2, box); kick(t, .85); } // tuba and stamping feet
    if (s % 4 === 2) { for (const m of c.slice(1)) reed(m + up, t, d * .8, .055); clap(t, st ? .5 : .36); } // chord and clap after the beat
    if (st > 2 && B && s % 4 === 3) for (const m of c.slice(1)) reed(m + up, t, d * .5, .03); // gallop
    if (q) { const l = T[s + 1] === R ? 1.6 : .9, f = hz(q + up); reed(q + up, t, d * l, .115); flat('triangle', f * 2, t, .002, d * 1.1, .15, band); if (B || st > 1) reed(below(q, c) + up, t, d * l, .065); if (again && (B || st > 0)) flat('square', f * 2, t, .004, d * l * .7, .05, box); } // melody with a pluck on top, second voice, then a high pipe on the repeats
    if (st > 0) hiss('highpass', 7500, 8500, t, .001, s % 2 ? .025 : .04, s % 4 === 2 ? .16 : .08, band); // shaker
    if (last && s > 3 && (again || st > 1)) hiss('bandpass', 1900, 1500, t, .001, .06, .4 + (s - 4) * .12, band); // drum roll into the next part
    if (last && s === 6 && again) hey(t, .5); if (B && s === 0 && (i === 0 || i === 4) && st > 3) hey(t, .3);
    if (i === 0 && !s) hiss('highpass', 5000, 7000, t, .002, .5, .2, band); // cymbal
    if (tight && (s === 0 || s === 2)) tone('sine', [[0, s ? 52 : 66], [.12, 40]], t, .004, .16, .7, band); // heartbeat
  }
  let was = -9; function music(on, speed, st, tight, fresh) { if (ac?.state !== 'running' || !on) { at = 0; was = -9; return; } if (!at || at < ac.currentTime - .5) { at = ac.currentTime + .06; if (fresh) step = run = 0; } if (st < 0 && was >= 0) step = 0; if (st >= 7 && was < 7 && step % 128) step += 128 - step % 128; was = st; /* the dragon starts with a new part */ while (at < ac.currentTime + .2) { const d = beat(speed, st); bar8(step++, at, d, st, tight); at += d; } }
  // seconds per sixteenth: an easy 96 beats a minute at the start, 112 in stage 4, 153 when the dragon comes, never more than 184
  const beat = (speed, st) => 60 / (st < 0 ? 84 : Math.min(184, 96 + 38 * Math.max(0, speed - 1) ** 1.6)) / 4;
  return {
    cue() { while (cues.length > 12) cues.shift(); return ac && cues.length && cues[0][0] <= ac.currentTime ? cues.shift() : null; }, get clock() { return ac?.state === 'running' ? ac.currentTime : 0; },
    build, FX, bar8, beat, music, own,
    wake() { if (!ac) { try { build(new (window.AudioContext || window.webkitAudioContext)()); } catch { return; } ac.onstatechange = () => this.changed?.(); } if (ac.state === 'suspended') ac.resume().catch(() => {}); },
    get on() { return ac?.state === 'running'; }, volume(v) { vol = v; if (out) out.master.gain.value = v; },
    play(k) { if (ac?.state !== 'running') return; const t = ac.currentTime; if (own[k]) { const s = ac.createBufferSource(), g = ac.createGain(), b = ac.createBuffer(1, own[k].pcm.length, own[k].rate), x = b.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = own[k].pcm[i] / 32768; s.buffer = b; g.gain.value = 1.25; s.connect(g).connect(sfx); s.start(); band.gain.cancelScheduledValues(t); band.gain.setTargetAtTime(.5, t, .02); band.gain.setTargetAtTime(1.1, t + Math.min(1, b.duration), .12); } else { FX[k]?.(t); if (['jump', 'duck', 'dash', 'scoop'].includes(k)) { band.gain.cancelScheduledValues(t); band.gain.setTargetAtTime(.62, t, .015); band.gain.setTargetAtTime(1.1, t + .28, .1); } } }
  };
})();
