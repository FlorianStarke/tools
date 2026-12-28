// Rotstift: pen strokes, text layout and the stored format.
// A port of core.h from the Windows version, so both draw and store notes the same way.
// Lengths are page units: every page is shown with its long side 842 units long (A4 in points).
const PAD = 3, LH = 1.3;
export {PAD, LH};
const hyp = Math.hypot, F = Math.fround;

// A shape is a filled outline: p = [x, y, …] and t = one letter per command (M, L, C, Z)
const shape = () => ({p: [], t: []});
const poly = (s, q) => { if (q.length < 6) return; for (let i = 0; i < q.length; i += 2) { s.t.push(i ? 'L' : 'M'); s.p.push(q[i], q[i + 1]); } s.t.push('Z'); };

// Ramer-Douglas-Peucker: drops outline points that change the shape by less than tol
function thin(q, tol) {
  const n = q.length / 2, keep = new Uint8Array(n), st = [[0, n - 1]]; keep[0] = keep[n - 1] = 1;
  while (st.length) {
    const [l, r] = st.pop(); if (r - l < 2) continue;
    const lx = q[l * 2], ly = q[l * 2 + 1], dx = q[r * 2] - lx, dy = q[r * 2 + 1] - ly, L = hyp(dx, dy); let best = -1, bi = l;
    for (let k = l + 1; k < r; k++) { const ex = q[k * 2] - lx, ey = q[k * 2 + 1] - ly, d = L < 1e-5 ? hyp(ex, ey) : Math.abs(ex * dy - ey * dx) / L; if (d > best) { best = d; bi = k; } }
    if (best > tol) { keep[bi] = 1; st.push([l, bi], [bi, r]); }
  }
  const o = []; for (let i = 0; i < n; i++) if (keep[i]) o.push(q[i * 2], q[i * 2 + 1]); return o;
}
// Turns pen points [[x, y, width], …] into an outline. Sharp corners split the stroke so it never folds over itself.
export function inkShape(input, smooth, live) {
  const s = shape(); let a = [];
  for (const q of input) { const l = a.at(-1); if (!l || hyp(q[0] - l[0], q[1] - l[1]) > .05) a.push([q[0], q[1], q[2]]); else l[2] = Math.max(l[2], q[2]); }
  if (!a.length) return s;
  if (a.length === 1) { const c = [], r = Math.max(a[0][2], .6) / 2; for (let k = 0; k < 14; k++) c.push(a[0][0] + r * Math.cos(k * 2 * Math.PI / 14), a[0][1] + r * Math.sin(k * 2 * Math.PI / 14)); poly(s, c); return s; }
  if (smooth && a.length > 2) {
    const b = a.map((q, i) => i && i < a.length - 1 ? [0, 1, 2].map(k => (a[i - 1][k] + 2 * q[k] + a[i + 1][k]) / 4) : q); a = [];
    for (let i = 0; i + 1 < b.length; i++) {
      a.push(b[i]); const d = hyp(b[i + 1][0] - b[i][0], b[i + 1][1] - b[i][1]), n = Math.min(10, Math.ceil(d / 1.5)); if (n < 2) continue;
      const p0 = b[i ? i - 1 : 0], p1 = b[i], p2 = b[i + 1], p3 = b[Math.min(i + 2, b.length - 1)];
      const tan = (u, v) => { let x = v[0] - u[0], y = v[1] - u[1]; const l = hyp(x, y); if (l > 1e-4) { x *= d / l; y *= d / l; } return [x, y]; }; // limited, so it cannot overshoot
      const [ax, ay] = tan(p0, p2), [bx, by] = tan(p1, p3);
      for (let k = 1; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t, h0 = 2 * t3 - 3 * t2 + 1, h1 = t3 - 2 * t2 + t, h2 = 3 * t2 - 2 * t3, h3 = t3 - t2;
        a.push([h0 * p1[0] + h1 * ax + h2 * p2[0] + h3 * bx, h0 * p1[1] + h1 * ay + h2 * p2[1] + h3 * by, p1[2] + (p2[2] - p1[2]) * t]); }
    }
    a.push(b.at(-1));
  }
  const N = a.length; let st = 0;
  while (st < N - 1) {
    let en = st + 1;
    while (en < N - 1) { const ux = a[en][0] - a[en - 1][0], uy = a[en][1] - a[en - 1][1], vx = a[en + 1][0] - a[en][0], vy = a[en + 1][1] - a[en][1]; if (ux * vx + uy * vy < .8 * hyp(ux, uy) * hyp(vx, vy)) break; en++; }
    const T = i => { const p = a[i > st ? i - 1 : i], n = a[i < en ? i + 1 : i], x = n[0] - p[0], y = n[1] - p[1], l = Math.max(hyp(x, y), 1e-6); return [x / l, y / l]; };
    let L = [], R = [];
    for (let i = st; i <= en; i++) { const [tx, ty] = T(i), r = a[i][2] / 2; L.push(a[i][0] - ty * r, a[i][1] + tx * r); R.push(a[i][0] + ty * r, a[i][1] - tx * r); }
    if (!live) { L = thin(L, .025); R = thin(R, .025); }
    const o = L, cap = (i, sg) => { let [tx, ty] = T(i); tx *= sg; ty *= sg; const r = a[i][2] / 2; for (let k = 1; k < 6; k++) { const c = Math.cos(k * Math.PI / 6), q = Math.sin(k * Math.PI / 6); o.push(a[i][0] + r * (-ty * c + tx * q), a[i][1] + r * (tx * c + ty * q)); } };
    cap(en, 1); for (let i = R.length - 2; i >= 0; i -= 2) o.push(R[i], R[i + 1]); cap(st, -1);
    poly(s, o); st = en;
  }
  return s;
}

// ---- text: laid out from font outlines, so it looks the same on screen, at every zoom and in the PDF ----
const at = n => new URL('./lib/' + n + '.json', import.meta.url), table = {}, ready = {};
let more = null;
export const loadGlyphs = async () => Object.assign(table, await (await fetch(at('glyphs'))).json());
export const loadMore = () => more ??= fetch(at('glyphs-more')).then(r => r.json()).then(j => { for (const c in j) table[c] ??= j[c]; for (const c in ready) if (!ready[c].real) delete ready[c]; });
export const needsMore = s => [...s].some(c => c >= ' ' && !table[c]);
function glyph(c) {
  if (ready[c]) return ready[c];
  const d = table[c], g = {adv: d ? d[0] / 2048 : .5, s: shape(), real: !!d};
  if (d) { let x = 0, y = 0, x0 = 0, y0 = 0;
    for (const [, k, n] of d[1].matchAll(/([MLHVQCZ])([^MLHVQCZ]*)/g)) {
      const v = (n.match(/-?[\d.]+/g) || []).map(q => q / 2048), S = g.s;
      if (k === 'Z') { S.t.push('Z'); x = x0; y = y0; }
      else if (k === 'H') for (const q of v) { x = q; S.t.push('L'); S.p.push(x, y); }
      else if (k === 'V') for (const q of v) { y = q; S.t.push('L'); S.p.push(x, y); }
      else if (k === 'Q') for (let i = 0; i < v.length; i += 4) { const [a, b, e, f] = v.slice(i, i + 4); S.t.push('C'); S.p.push(x + (a - x) * 2 / 3, y + (b - y) * 2 / 3, e + (a - e) * 2 / 3, f + (b - f) * 2 / 3, e, f); x = e; y = f; }
      else if (k === 'C') for (let i = 0; i < v.length; i += 6) { S.t.push('C'); S.p.push(...v.slice(i, i + 6)); x = v[i + 4]; y = v[i + 5]; }
      else for (let i = 0; i < v.length; i += 2) { const m = k === 'M' && !i; x = v[i]; y = v[i + 1]; if (m) { x0 = x; y0 = y; } S.t.push(m ? 'M' : 'L'); S.p.push(x, y); }
    } }
  return ready[c] = g;
}
export const advance = c => glyph(c).adv;
export function layout(s, size, width) { // lines as [from, to) into the text, without the line break itself
  const r = [], n = s.length, W = Math.max(width - 2 * PAD, size); let a = 0;
  for (;;) {
    let x = 0, i = a, sp = -1, wrapped = false;
    for (; i < n && s[i] !== '\n'; i++) {
      const ad = advance(s[i]) * size; if (s[i] === ' ') { sp = i + 1; x += ad; continue; } // spaces may hang over the edge
      if (x + ad > W && i > a) { wrapped = true; break; } x += ad; }
    if (wrapped) { const cut = sp > a ? sp : i; r.push([a, cut]); a = cut; continue; }
    r.push([a, i]); if (i >= n) return r; a = i + 1;
  }
}

// ---- notes: {type: 'ink'|'text', col, smooth, pts} or {type, col, text, x, y, w, size}; build() adds outline and bounds ----
const extent = p => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (let i = 0; i < p.length; i += 2) { a = Math.min(a, p[i]); c = Math.max(c, p[i]); b = Math.min(b, p[i + 1]); d = Math.max(d, p[i + 1]); } return [a, b, c, d]; };
export function build(a) {
  if (a.type === 'ink') { a.s = inkShape(a.pts, a.smooth); a.b = extent(a.s.p); }
  else {
    const L = a.lines = layout(a.text, a.size, a.w), s = a.s = shape(); a.h = L.length * a.size * LH + 2 * PAD;
    L.forEach(([from, to], i) => { let X = a.x + PAD; const Y = a.y + PAD + a.size * (i * LH + 1); for (let k = from; k < to; k++) { const g = glyph(a.text[k]); for (let j = 0; j < g.s.p.length; j += 2) s.p.push(X + g.s.p[j] * a.size, Y + g.s.p[j + 1] * a.size); for (const t of g.s.t) s.t.push(t); X += g.adv * a.size; } });
    a.b = [a.x, a.y, a.x + a.w, a.y + a.h]; if (s.p.length) { const e = extent(s.p); a.b = [Math.min(a.b[0], e[0]), Math.min(a.b[1], e[1]), Math.max(a.b[2], e[2]), Math.max(a.b[3], e[3])]; }
  }
  a.path = null; return a;
}
export function shifted(a, dx, dy) { return build(a.type === 'ink' ? {...a, pts: a.pts.map(p => [p[0] + dx, p[1] + dy, p[2]])} : {...a, x: a.x + dx, y: a.y + dy}); }
export function toPath(s) { const g = new Path2D(); let i = 0; const p = s.p; for (const t of s.t) if (t === 'M') { g.moveTo(p[i], p[i + 1]); i += 2; } else if (t === 'L') { g.lineTo(p[i], p[i + 1]); i += 2; } else if (t === 'C') { g.bezierCurveTo(p[i], p[i + 1], p[i + 2], p[i + 3], p[i + 4], p[i + 5]); i += 6; } else g.closePath(); return g; }
export function hit(a, x, y, r) {
  const b = a.b; if (x < b[0] - r || x > b[2] + r || y < b[1] - r || y > b[3] + r) return false;
  if (a.type === 'text') { const i = Math.max(0, Math.min(Math.floor((y - a.y - PAD) / (a.size * LH)), a.lines.length - 1)); let X = 0; for (let k = a.lines[i][0]; k < a.lines[i][1]; k++) X += advance(a.text[k]) * a.size; return x <= a.x + PAD + X + r; }
  return a.pts.some((p, i) => { const q = a.pts[i + 1] || p, dx = q[0] - p[0], dy = q[1] - p[1], l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((x - p[0]) * dx + (y - p[1]) * dy) / l)) : 0; return hyp(x - p[0] - t * dx, y - p[1] - t * dy) <= r + p[2] / 2; });
}

// ---- the form the notes have inside a PDF. m turns page units into PDF units ----
const num = v => { const s = String(+v.toFixed(2)); return s === '-0' ? '0' : s; };
const pdf = (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
const ref = c => { const v = parseInt(c.slice(1), 16); return (v >> 16) | (v & 0xff00) | (v & 255) << 16; }; // Windows keeps colours as blue-green-red
const hex = n => '#' + ((n & 255) << 16 | (n & 0xff00) | n >> 16 & 255).toString(16).padStart(6, '0');
export function pack(a, m) {
  const [ax, ay] = pdf(m, a.b[0], a.b[1]), [bx, by] = pdf(m, a.b[2], a.b[3]), rect = [Math.min(ax, bx), Math.min(ay, by), Math.max(ax, bx), Math.max(ay, by)].map(num), k = Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2])), text = a.type === 'text';
  const rgb = [1, 3, 5].map(i => num(parseInt(a.col.slice(i, i + 2), 16) / 255)), ap = [rgb.join(' ') + ' rg'], p = a.s.p; let i = 0;
  for (const t of a.s.t) { if (t === 'Z') { ap.push('h'); continue; } const o = []; for (let c = t === 'C' ? 3 : 1; c--; i += 2) { const [x, y] = pdf(m, p[i], p[i + 1]); o.push(num(x), num(y)); } ap.push(o.join(' ') + (t === 'M' ? ' m' : t === 'L' ? ' l' : ' c')); }
  ap.push('f');
  const data = ['1', text ? 1 : 0, ref(a.col), ...rect, a.smooth === false ? 0 : 1, num(a.x || 0), num(a.y || 0), num(a.w || 0), num(a.size || 14), ''].join(';') + (text ? a.text : a.pts.map(p => p.map(v => Math.round(v * 100)).join(' ') + ' ').join(''));
  const o = {text, rect: rect.map(Number), rgb: rgb.map(Number), ap: ap.join('\n'), data};
  if (text) { o.contents = a.text; o.size = num(a.size * k); } else { o.ink = a.pts.flatMap(p => pdf(m, p[0], p[1]).map(v => +num(v))); if (o.ink.length === 2) o.ink.push(...o.ink); o.width = +num(a.pts.reduce((s, p) => s + p[2], 0) / a.pts.length * k); }
  return o;
}
export function unpack(d) {
  const f = d.split(';', 12), rest = d.slice(f.join(';').length + 1), text = f[1] === '1', a = {type: text ? 'text' : 'ink', col: hex(+f[2])};
  if (text) Object.assign(a, {x: +f[8], y: +f[9], w: +f[10], size: +f[11], text: rest.replace(/\r/g, '')});
  else { const v = rest.trim().split(/\s+/).map(Number); a.smooth = f[7] === '1'; a.pts = []; for (let i = 0; i + 2 < v.length; i += 3) a.pts.push([v[i] / 100, v[i + 1] / 100, v[i + 2] / 100]); }
  return a;
}
