// Hot Soup: the rules. No drawing and no phones in here.
// World units: the street is at y = 0 and up is positive. 50 units are one metre. The waiter's x stays put; the town moves.
const MOVES = {
  jump: {label: 'Jump', color: '#ffc933', icon: 'M12 21V5M5 11l7-7 7 7'},
  duck: {label: 'Duck', color: '#ff8fb8', icon: 'M12 3v16M5 13l7 7 7-7'},
  dash: {label: 'Dash', color: '#5fd4e8', icon: 'M3 12h16M13 5l7 7-7 7M3 7h5M3 17h5'},
  scoop: {label: 'Catch', color: '#ff9552', icon: 'M4 20 14 10M12 5a5 5 0 1 1 7 7c-2 2-5 1-6 0s-3-5-1-7z'}
};
const ORDER = ['jump', 'duck', 'dash', 'scoop'];
const HALF = 34, TALL = 150, LOW = 74, GRAV = 3600, LEAP = 1300, AIR = 2 * LEAP / GRAV, DASH = .42, START = 520, FAR = 2100, MANY = 6, MOST = 6; // MANY catches earn a bowl, up to MOST bowls

// where each stage begins, in metres, and how fast it is; after the last one it keeps getting faster every 500 m
const STAGES = [[0, 520], [180, 620], [400, 720], [660, 820], [960, 920], [1300, 1015], [1680, 1105], [2100, 1190]];
const stageAt = m => { let i = STAGES.length - 1; if (m >= 2600) return i + Math.floor((m - 2100) / 500); while (m < STAGES[i][0]) i--; return i; };
const paceOf = i => i < STAGES.length ? STAGES[i][1] : Math.min(1650, 1190 + (i - STAGES.length + 1) * 70);

function newGame(seed = Math.random() * 1e9) {
  let r = seed >>> 0; const rnd = () => (r = (r * 1664525 + 1013904223) >>> 0) / 4294967296, pick = l => l[Math.floor(rnd() * l.length)];
  const g = {x: 0, y: 0, vy: 0, t: 0, soup: 3, speed: START, stage: 0, duck: false, held: false, dash: 0, dashWait: 0, scoop: 0, scoopWait: 0, got: 0, safe: 0, slow: 0, fall: 0, over: false, things: [], next: 1500, n: 0, events: [], spills: [], calm: 0, seen: {}, rush: 0, team: 0, marks: []};
  const say = (e, d) => g.events.push([e, d]);
  const NEED = {crate: 'jump', hole: 'jump', wide: 'jump', wash: 'duck', boxes: 'dash', food: 'scoop', meteor: 'jump', dragon: 'duck', fireball: 'jump'};
  // a hint is only shown the very first time a move is needed
  function put(kind, x, w, extra) { const need = NEED[kind], key = kind === 'meteor' || kind === 'dragon' ? kind : need, hint = kind !== 'wide' && !g.seen[key]; g.seen[key] = 1; g.things.push({kind, x, w, need, hint, ...extra}); return x + w; }
  const V = () => paceOf(g.stage);
  const crate = x => put('crate', x, 72, {h: 74, cabbage: rnd() < .45}), boxes = (x, base = 0, h = 340) => put('boxes', x, 96, {h, base}), wash = (x, w) => put('wash', x, w, {pat: (cloth += 3) % 8}); let cloth = Math.floor(rnd() * 8); // every cloth on the line looks different from the one before
  const hole = x => put('hole', x, Math.min(210 + V() * .12, V() * AIR * .6)), wide = x => put('wide', x, V() * AIR + 40);
  const food = (X, y = 115) => { put('food', X + FAR * 230 / (V() + 230), 70, {y, vx: 230, sort: Math.floor(rnd() * 6)}); return X; }, SKY = 225, GRASS = 58; // reaches him when he is at X; it flies straight, at one height
  // from the dragon on: a meteor that comes down right in front of him, and a dragon that sweeps along the street
  const meteor = x => put('meteor', x, 80, {h: 78, fall: 0}), dragon = x => { put('dragon', x + FAR * 260 / (V() + 260), 250, {vx: 260}); return x + 250 * V() / (V() + 260); }, wild = () => g.stage > 6;
  // harder dragons. at is the place where it meets him. 'dive': it hovers high up ahead, then comes down fast; 'chase': it comes from behind, after a short warning. The time to react gets shorter
  const swift = (x, mode) => { const at = x + V() * .2; put('dragon', at, 250, {mode, at, hint: false, up: 900, quick: Math.max(.55, .85 - (g.stage - 8) * .06)}); return at + V() * .2; };
  const fireball = x => { put('fireball', x + FAR * 330 / (V() + 330), 64, {vx: 330, h: 58, hint: false}); return x + 64; };
  const anyDragon = x => { const q = rnd(), st = g.stage; return st > 7 && q < .34 ? swift(x, 'dive') : st > 8 && q < .6 ? swift(x, 'chase') : dragon(x); };
  const ONE = {jump: x => wild() && rnd() < .45 ? meteor(x) : rnd() < .5 ? crate(x) : hole(x), duck: x => wild() && rnd() < .6 ? anyDragon(x) : wash(x, rnd() < .4 ? 130 : 240 + rnd() * V() * .35), dash: x => boxes(x), scoop: x => food(x)};
  // two or more moves at once or right after each other: [first stage, how]
  const COMBO = [
    [1, x => { const e = hole(x); food(x + V() * .3, SKY); return e; }],                                        // jump and catch in the air
    [1, x => { const e = wash(x, V() * .75); boxes(x + V() * .34, 0, 86); return e; }],                    // stay low and dash
    [1, x => { const e = wash(x, V() * .7); food(x + V() * .38, GRASS); return e; }],                             // stay low and catch
    [2, x => { crate(x - 0); return boxes(x - 12, 74, 266); }],                                            // jump, then dash in the air
    [2, x => { const e = crate(x); return wash(e + V() * .5, 240); }],                                     // jump, then straight down
    [2, x => { const e = boxes(x); food(e + V() * .75); return e + V() * .75; }],                          // dash, then catch
    [2, x => wide(x)],                                                                                     // jump and dash
    [3, x => { const e = wash(x, V() * .5); return rnd() < .5 ? crate(e + V() * .36) : hole(e + V() * .34); }], // low, then jump out of it
    [3, x => { const e = boxes(x); return wash(e + V() * .5, V() * .45); }],                               // dash, then low
    [4, x => { food(x - V() * .32); const e = crate(x); return boxes(e + V() * .95); }],                   // catch, jump, dash
    [4, x => { const e = wide(x); food(x + V() * .82, SKY); return e; }],                                       // jump, dash and catch in the air
    [5, x => { let e = wash(x, V() * .8); boxes(x + V() * .2, 0, 86); food(x + V() * .85, GRASS); return e; }],   // low, dash, catch
    [5, x => { const e = crate(x); const f = wash(e + V() * .5, V() * .4); return hole(f + V() * .38); }], // up, down, up
    [7, x => { const e = meteor(x); return meteor(e + V() * .72); }],                                      // two meteors, one after the other
    [7, x => { const e = dragon(x); return meteor(e + V() * .45); }],                                      // under the dragon, over the meteor
    [7, x => { const e = meteor(x); return dragon(e + V() * .6); }],                                       // the other way round
    [8, x => { const e = boxes(x); const f = dragon(e + V() * .55); food(f + V() * .5); return f + V() * .5; }], // dash, duck, catch
    [8, x => { const e = hole(x); const f = dragon(e + V() * .6); return meteor(f + V() * .45); }],         // up, down, up
    [9, x => { const e = meteor(x); const f = meteor(e + V() * .72); return boxes(f + V() * .62); }],       // up, up, dash
    [9, x => { crate(x); const e = boxes(x - 12, 74, 266); return dragon(e + V() * .75); }],                // jump, dash in the air, duck
    [7, x => { const e = dragon(x); return fireball(e + V() * .5); }],                                     // under the dragon, over its fireball
    [8, x => { const e = swift(x, 'dive'); return meteor(e + V() * .45); }],                               // a dive, then a meteor
    [8, x => { const e = dragon(x); return swift(e + V() * .35, 'dive'); }],                               // two dragons, one after the other
    [9, x => { const e = swift(x, 'chase'); return boxes(e + V() * .5); }],                                // one from behind, then boxes
    [9, x => { const e = fireball(x); const f = fireball(e + V() * .72); return swift(f + V() * .6, 'dive'); }], // up, up, down
    [10, x => { const e = swift(x, 'chase'); const f = fireball(e + V() * .5); return swift(f + V() * .6, 'dive'); }] // from behind, over the fire, from the front
  ];
  let bag = [], last = -1; const next = () => { if (!bag.length) { bag = ['jump', 'duck', 'dash', 'scoop']; for (let i = 3; i; i--) { const k = Math.floor(rnd() * (i + 1)); [bag[i], bag[k]] = [bag[k], bag[i]]; } } return bag.pop(); }; // every move comes up equally often
  // a passage: one thing after the other, to a steady beat, longer in every stage; the same move never twice in a row, except jumping
  function passage(x) { const n = Math.min(9, g.stage - 3), gap = Math.max(.6, .78 - (g.stage - 7) * .03); let e = x, was = ''; for (let i = 0; i < n; i++) { const m = pick(['jump', 'jump', 'duck', 'dash'].filter(k => k !== was || k === 'jump')); const X = i ? e + V() * (gap + (was === 'dash' ? .1 : 0)) : x; e = m === 'jump' ? rnd() < .55 ? meteor(X) : crate(X) : m === 'duck' ? rnd() < .6 ? anyDragon(X) : wash(X, 150) : boxes(X); was = m; } return e; }
  // a team passage: every part needs two or three moves together or hand in hand, and the next part always asks for another mix. Whoever gets through without spilling is rewarded
  const TOGETHER = [
    x => { const e = wash(x, V() * 1.35); boxes(x + V() * .35, 0, 86); food(x + V() * 1.05, GRASS); return e; },   // hold the duck, dash, catch
    x => { const e = wide(x); food(x + V() * .82, SKY); return e + V() * .35; },                                  // jump, dash, catch over the water
    x => { crate(x); return boxes(x - 12, 74, 266) + V() * .75; },                                               // jump and dash through the upper boxes
    x => { const e = wash(x, V() * .55); const f = hole(e + V() * .36); food(e + V() * .66, SKY); return f; },    // out of the duck into a jump, catch in the air
    x => { const e = boxes(x); const f = wash(e + V() * .45, V() * .6); food(e + V() * .8, GRASS); return f; }];  // dash, down, catch below
  const FIRE = [x => { const e = anyDragon(x); const f = meteor(e + V() * .5); return boxes(f + V() * .62) + V() * .45; }, x => { const e = hole(x); food(x + V() * .3, SKY); return anyDragon(e + V() * .6); }]; // with dragons
  function together(x) { const n = Math.min(8, g.stage), gap = Math.max(.66, .95 - g.stage * .03), parts = wild() ? [...TOGETHER, ...FIRE] : TOGETHER; let e = x, was = null; for (let i = 0; i < n; i++) { was = pick(parts.filter(p => p !== was)); e = was(i ? e + V() * gap : x); } g.marks.push({x, end: e + HALF + 60}); return e; }
  function spawn() {
    if (g.stage > 2 && g.n >= g.team) { g.team = g.n + 13 + Math.floor(rnd() * 5); g.rush = Math.max(g.rush, g.n + 6); g.n++; g.next = together(g.next + V() * .5) + V() * 1.35; return; }
    if (g.stage > 6 && g.n >= g.rush) { g.rush = g.n + 9 + Math.floor(rnd() * 5); g.n++; g.team = Math.max(g.team, g.n + 5); g.next = passage(g.next) + V() * 1.35; return; }
    const x = g.next, st = g.stage, c = COMBO.filter(q => q[0] <= st && q !== last); let e;
    if (g.n >= 4 && st && rnd() < Math.min(.72, .3 + st * .08)) { last = rnd() < .5 && c.some(q => q[0] >= Math.min(7, st - 1)) ? pick(c.filter(q => q[0] >= Math.min(7, st - 1))) : pick(c); e = last[1](x); } else e = ONE[next()](x);
    g.n++; g.next = e + V() * (Math.max(.82, 1.75 - st * .11) + rnd() * .4);
  }
  g.press = k => {
    if (g.over || g.fall) return false;
    if (k === 'jump' && g.y <= 0) { g.vy = LEAP; g.y = .01; g.duck = false; say('jump'); return true; }
    if (k === 'duck') { g.held = true; if (g.y > 0) g.vy = Math.min(g.vy, -1500); say('duck'); return true; }
    if (k === 'dash' && g.dashWait <= 0) { g.dash = DASH; g.dashWait = DASH + .35; g.vy = Math.max(0, g.vy * .15); say('dash'); return true; }
    if (k === 'scoop' && g.scoopWait <= 0) { g.scoop = .28; g.scoopWait = .5; say('scoop'); return true; }
    return false;
  };
  g.release = k => { if (k === 'duck') g.held = false; if (k === 'jump' && g.vy > 700) g.vy = 700; };
  function spill(o) { if (g.safe > 0) return; g.soup--; g.spills.push(o.need === 'jump' && o.kind === 'wide' ? 'jump+dash' : o.need); g.safe = 1.7; g.slow = .9; say('spill', o); if (g.soup <= 0) { g.over = true; say('over'); } }
  g.step = dt => {
    g.t += dt; if (g.over) { g.scoop = g.dash = 0; g.v = 0; if (g.y > 0) { g.vy -= GRAV * dt; g.y = Math.max(0, g.y + g.vy * dt); } return; }
    for (const k of ['dash', 'dashWait', 'scoop', 'scoopWait', 'safe', 'slow']) g[k] = Math.max(0, g[k] - dt);
    const st = stageAt(g.x / 50); if (st > g.stage) { g.stage = st; say('stage'); } g.speed += (paceOf(g.stage) - g.speed) * Math.min(1, dt * 2.5); // each stage is clearly faster than the one before
    const v = g.fall ? 0 : g.speed * (g.dash ? 1.9 : 1) * (g.slow ? .55 : 1); g.v = v; g.x += v * dt;
    if (g.fall) { g.fall -= dt; g.y -= 700 * dt; if (g.fall <= 0) { g.fall = 0; g.x = g.pit.x + g.pit.w + 60 + HALF; g.y = 160; g.vy = 0; g.safe = 1.7; g.slow = .5; } return; }
    if (g.y > 0 || g.vy > 0) { if (!g.dash) g.vy -= GRAV * dt; g.y += g.vy * dt; if (g.y <= 0) { g.y = 0; g.vy = 0; say('land'); } }
    g.duck = g.held && g.y <= 0; const top = g.y + (g.duck ? LOW : TALL);
    while (g.calm <= 0 && g.next < g.x + 3300) spawn();
    for (const m of g.marks) if (!m.on && g.x > m.x - g.speed * 1.5) { m.on = true; m.spills = g.spills.length; say('team'); } else if (m.on && g.x > m.end) { m.done = true; if (g.spills.length === m.spills) { say('perfect'); g.got += 2; if (g.soup >= MOST) g.got = Math.min(g.got, MANY - 1); else if (g.got >= MANY) { g.got -= MANY; g.soup++; say('refill'); } } }
    g.marks = g.marks.filter(m => !m.done);
    for (const o of g.things) {
      if (o.gone) { o.gone += dt; continue; }
      if (o.vx && o.x - g.x < FAR) { o.x -= o.vx * dt; if (o.kind === 'dragon' && !o.said && o.x - g.x < g.speed * 1.5) { o.said = true; say('swoop', o); } }
      if (o.kind === 'meteor' && o.fall < 1 && o.x - g.x < g.speed * 1.75) { if (!o.fall) say('whistle', o); o.fall = Math.min(1, Math.max(o.fall + .0001, 1 - ((o.x - g.x) / g.speed - .85) / .9)); if (o.fall === 1) say('boom', o); } // it always lands well before he gets there
      if (o.mode) { const left = (o.at - g.x) / g.speed, Q = o.quick; o.left = left; o.on = left < (o.mode === 'dive' ? Q + 1.2 : 1.3); if (!o.on) continue; if (!o.said && left < (o.mode === 'dive' ? Q : 1.3)) { o.said = true; say('swoop', o); }
        const S = o.half = o.mode === 'dive' ? 950 / Q : 1150, c = o.mode === 'dive' ? Math.min(left, Q) * S : -left * S; o.x = g.x + c - 125; o.up = o.mode === 'dive' ? left > Q ? 330 + (left - Q) * 480 : left > .24 ? 330 * ((left - .24) / (Q - .24)) ** 1.3 : left < -.2 ? (-left - .2) * 700 : 0 : Math.max(0, Math.abs(left) - .24) * 420;
        if (left < -.95) { o.gone = .001; o.x = o.at; continue; } if (o.up > 40) continue; }
      const a = o.x - g.x, b = a + o.w, over = a < HALF && b > -HALF;
      if (o.kind === 'food') { if (g.scoop && a < 190 && b > -20 && Math.abs(o.y - g.y - 100) < 150) { o.gone = .001; say('caught', o); if (g.soup < MOST && ++g.got >= MANY) { g.got = 0; g.soup++; say('refill'); } continue; } if (a < 20 && b > -10 && Math.abs(o.y - g.y - (g.duck ? 60 : 90)) < 80) { if (!g.safe) { o.gone = .001; spill(o); } } }
      else if (o.kind === 'crate' || o.kind === 'meteor' || o.kind === 'fireball') { if (o.fall !== undefined && o.fall < 1) continue; if (over && a < HALF - 8 && b > -HALF + 8 && g.y < o.h - 10 && !g.safe) { o.gone = .001; spill(o); } }
      else if (o.kind === 'boxes') { if (over && top > o.base + 6 && g.y < o.base + o.h - 8) { if (g.dash) { o.gone = .001; say('smash', o); } else if (!g.safe) { o.gone = .001; spill(o); } } }
      else if (o.kind === 'wash' || o.kind === 'dragon') { if (a < HALF - 8 && b > -HALF + 8 && top > 96 && !g.safe && !o.hit) { o.hit = true; spill(o); } }
      else if (g.y <= 0 && a < -12 && b > 12 && !o.hit) { // over open water
        if (g.safe) continue; o.hit = true; g.pit = o; spill(o); say('splash', o); if (!g.over) { g.fall = .55; g.held = false; } return; }
    }
    if (g.things.length && g.things[0].x + g.things[0].w < g.x - 900 && (!g.things[0].mode || g.things[0].gone)) g.things.shift(); // a dragon that comes from behind is still needed
  };
  // stops new obstacles for a moment, then carries on: used when the moves are swapped
  g.rest = s => { g.calm = s; g.marks = []; const last = g.things.reduce((m, o) => Math.max(m, o.x + o.w), g.x); g.things = g.things.filter(o => o.x < g.x + 700); g.next = Math.max(g.x + 700, Math.min(last, g.x + 700)) + g.speed * (s + .9); };
  // plays by itself: the show behind the lobby, and a proof that every course can be passed
  g.auto = () => {
    let low = false; const v = g.v || g.speed, ahead = g.things.filter(o => !o.gone && !o.hit && (o.mode || o.x + o.w - g.x > -HALF - 5));
    for (const o of ahead) { const a = o.x - g.x, b = a + o.w, T = (a - HALF) / (v + (o.kind !== 'food' && o.vx || 0)); if (o.mode) { if (o.on && Math.abs(o.left) < 151 / o.half + .1) low = true; continue; }
      if (o.kind === 'food') { if (a < 170 && a > -20) g.press('scoop'); }
      else if (o.kind === 'crate' || o.kind === 'meteor' || o.kind === 'fireball') { if (g.y <= 0 && T < .17 && T > -.05) { g.release('duck'); g.press('jump'); } }
      else if (o.kind === 'hole') { if (g.y <= 0 && a < v * .05 + 12) g.press('jump'); }
      else if (o.kind === 'wide') { if (g.y <= 0 && a < v * .04 + 12) g.press('jump'); else if (a < 40 && g.y > 150 && g.vy < 250) g.press('dash'); }
      else if (o.kind === 'boxes') { if (o.base ? g.y > o.base && T < .1 && T > -.2 : T < .1 && T > -.3) g.press('dash'); }
      else if (o.kind === 'wash' || o.kind === 'dragon') { if (T < (g.y > 0 ? .3 : .1) && b > -HALF - 10) low = true; } }
    if (g.y > 0 && ahead.some(o => (o.kind === 'hole' || o.kind === 'wide' || o.kind === 'crate' || o.kind === 'meteor') && o.x + o.w - g.x > -20 && o.x - g.x < 60)) low = false;
    if (low !== g.held) low ? g.press('duck') : g.release('duck');
  };
  return g;
}
