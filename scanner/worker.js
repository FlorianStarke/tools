// Finds the paper in a photo, straightens it and cleans it up. Runs in the background, on the device.
const D = Math, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
function pixels(img, side) { // the picture, shrunk so its long side is at most `side`
  const k = Math.min(1, side / Math.max(img.width, img.height)), w = Math.max(1, Math.round(img.width * k)), h = Math.max(1, Math.round(img.height * k)), c = new OffscreenCanvas(w, h), g = c.getContext('2d', {willReadFrequently: true});
  g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, w, h); return {d: g.getImageData(0, 0, w, h).data, w, h};
}
// Edge strength and direction, from whichever of red, green and blue shows the edge best
function edges({d, w, h}, blur) {
  const mag = new Float32Array(w * h), gx = new Float32Array(w * h), gy = new Float32Array(w * h), lum = new Float32Array(w * h), t = new Float32Array(w * h);
  for (let c = 0; c < 3; c++) {
    let a = new Float32Array(w * h), b = t; for (let i = 0; i < a.length; i++) a[i] = d[i * 4 + c];
    for (let n = 0; n < blur; n++) { // small soft blur against noise and paper texture
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; b[i] = (a[x ? i - 1 : i] + 2 * a[i] + a[x < w - 1 ? i + 1 : i]) / 4; }
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; a[i] = (b[y ? i - w : i] + 2 * b[i] + b[y < h - 1 ? i + w : i]) / 4; } }
    for (let i = 0; i < a.length; i++) lum[i] += a[i] / 3;
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x,
      X = a[i - w + 1] + 2 * a[i + 1] + a[i + w + 1] - a[i - w - 1] - 2 * a[i - 1] - a[i + w - 1], Y = a[i + w - 1] + 2 * a[i + w] + a[i + w + 1] - a[i - w - 1] - 2 * a[i - w] - a[i - w + 1], m = Math.hypot(X, Y); if (m > mag[i]) { mag[i] = m; gx[i] = X; gy[i] = Y; } }
  }
  return {mag, gx, gy, lum, w, h};
}
const cross = (a, b) => { const q = a.c * b.s - a.s * b.c; return Math.abs(q) < 1e-6 ? null : [(a.r * b.s - b.r * a.s) / q, (a.c * b.r - b.c * a.r) / q]; };
function detect(img) { // -> four corners [x, y] from 0 to 1, clockwise from the top left, or null
  const px = pixels(img, 280), E = edges(px, 2), {mag, gx, gy, lum, w, h} = E, thin = new Uint8Array(w * h), v = [];
  for (let y = 2; y < h - 2; y++) for (let x = 2; x < w - 2; x++) { const i = y * w + x, m = mag[i]; if (m < 14) continue; const ux = gx[i] / m, uy = gy[i] / m, dx = Math.round(ux), dy = Math.round(uy); if (m >= mag[i + dy * w + dx] && m >= mag[i - dy * w - dx]) { thin[i] = 1; v.push(i); } }
  if (v.length < 60) return null;
  // lines: every edge point votes for the lines through it that fit its direction
  const A = 180, R = Math.ceil(Math.hypot(w, h)), acc = new Float32Array(A * (2 * R + 1)), C = [], S = []; for (let a = 0; a < A; a++) { C.push(Math.cos(a * Math.PI / A)); S.push(Math.sin(a * Math.PI / A)); }
  for (const i of v) { const x = i % w, y = (i / w) | 0, a0 = Math.round(Math.atan2(gy[i], gx[i]) * A / Math.PI), q = Math.min(mag[i], 120) + 30; for (let k = -5; k <= 5; k++) { const a = ((a0 + k) % A + A) % A; acc[a * (2 * R + 1) + Math.round(x * C[a] + y * S[a]) + R] += q; } }
  const N = 2 * R + 1, val = (a, r) => { const o = a * N + r; return acc[o] + (r ? acc[o - 1] : 0) + (r < N - 1 ? acc[o + 1] : 0); }, cand = [];
  for (let a = 0; a < A; a++) for (let r = 0; r < N; r++) if (acc[a * N + r] > 400) cand.push([val(a, r), a, r - R]);
  cand.sort((p, q) => q[0] - p[0]); const lines = [];
  for (const [, a, r] of cand) { if (lines.length >= 22) break; if (lines.some(l => { let da = Math.abs(l.a - a), rr = l.r; if (da > A / 2) { da = A - da; rr = -rr; } return da < 7 && Math.abs(rr - r) < 7; })) continue; lines.push({a, r, c: C[a], s: S[a]}); }
  const ang = (p, q) => { const d = Math.abs(p.a - q.a); return Math.min(d, A - d); }, pairs = [];
  for (let i = 0; i < lines.length; i++) for (let j = i + 1; j < lines.length; j++) if (ang(lines[i], lines[j]) < 32) pairs.push([lines[i], lines[j]]);
  // how much of a side really lies on an edge
  const side = (p, q, cx, cy) => { let on = 0, br = 0; const n = 28, len = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; let nx = -(q[1] - p[1]) / len, ny = (q[0] - p[0]) / len; if (nx * (cx - p[0]) + ny * (cy - p[1]) < 0) { nx = -nx; ny = -ny; }
    for (let k = 1; k < n; k++) { const x = p[0] + (q[0] - p[0]) * k / n, y = p[1] + (q[1] - p[1]) * k / n; let ok = 0; for (let o = -2; o <= 2 && !ok; o++) { const X = Math.round(x + nx * o), Y = Math.round(y + ny * o); if (X < 1 || Y < 1 || X >= w - 1 || Y >= h - 1) continue; const i = Y * w + X; if (thin[i] && Math.abs(gx[i] * nx + gy[i] * ny) > .85 * mag[i]) ok = 1; } on += ok;
      const X1 = Math.round(x + nx * 5), Y1 = Math.round(y + ny * 5), X0 = Math.round(x - nx * 5), Y0 = Math.round(y - ny * 5); if (X1 >= 0 && Y1 >= 0 && X1 < w && Y1 < h && X0 >= 0 && Y0 >= 0 && X0 < w && Y0 < h) br += Math.sign(lum[Y1 * w + X1] - lum[Y0 * w + X0]); }
    return [on / (n - 1), br / (n - 1)]; };
  let best = null, top = 0; const mx = w * .04, my = h * .04;
  for (let i = 0; i < pairs.length; i++) for (let j = i + 1; j < pairs.length; j++) {
    const [a, b] = pairs[i], [c, d] = pairs[j]; if (a === c || a === d || b === c || b === d || Math.min(ang(a, c), ang(a, d), ang(b, c), ang(b, d)) < 45) continue;
    const q = [cross(a, c), cross(a, d), cross(b, d), cross(b, c)]; if (q.some(p => !p || p[0] < -mx || p[1] < -my || p[0] > w + mx || p[1] > h + my)) continue;
    let area = 0, sg = 0, bad = false; for (let k = 0; k < 4; k++) { const p = q[k], n = q[(k + 1) % 4], m = q[(k + 2) % 4], z = (n[0] - p[0]) * (m[1] - n[1]) - (n[1] - p[1]) * (m[0] - n[0]); area += p[0] * n[1] - n[0] * p[1]; if (sg && Math.sign(z) !== sg) bad = true; sg = Math.sign(z); }
    area = Math.abs(area) / 2 / (w * h); if (bad || area < .1) continue;
    const cx = (q[0][0] + q[1][0] + q[2][0] + q[3][0]) / 4, cy = (q[0][1] + q[1][1] + q[2][1] + q[3][1]) / 4, s = q.map((p, k) => side(p, q[(k + 1) % 4], cx, cy)), on = s.map(x => x[0]), mean = (on[0] + on[1] + on[2] + on[3]) / 4, min = Math.min(...on); if (mean < .55 || min < .25) continue;
    const score = (mean * .6 + min * .4 + .12 * Math.min(...s.map(x => x[1]))) * Math.pow(area, .3); if (score > top) { top = score; best = q; } }
  return best && order(best.map(p => [p[0] / w, p[1] / h]));
}
function order(q) { // clockwise, starting at the top left
  const cx = q.reduce((s, p) => s + p[0], 0) / 4, cy = q.reduce((s, p) => s + p[1], 0) / 4; q = [...q].sort((a, b) => Math.atan2(a[1] - cy, a[0] - cx) - Math.atan2(b[1] - cy, b[0] - cx)); let i = 0; q.forEach((p, k) => { if (p[0] + p[1] < q[i][0] + q[i][1]) i = k; }); return [0, 1, 2, 3].map(k => q[(i + k) % 4]); }
function refine(img, q) { // the same sides, measured again in a sharper picture
  const {mag, gx, gy, w, h} = edges(pixels(img, 1100), 1), P = q.map(p => [p[0] * w, p[1] * h]), L = [], reach = Math.max(6, Math.round(Math.max(w, h) / 90));
  for (let k = 0; k < 4; k++) { const a = P[k], b = P[(k + 1) % 4], len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / len, ny = (b[0] - a[0]) / len; let pts = [];
    for (let n = 3; n < 61; n++) { const x = a[0] + (b[0] - a[0]) * n / 64, y = a[1] + (b[1] - a[1]) * n / 64; let m = 0, at = null; for (let o = -reach; o <= reach; o++) { const X = Math.round(x + nx * o), Y = Math.round(y + ny * o); if (X < 1 || Y < 1 || X >= w - 1 || Y >= h - 1) continue; const i = Y * w + X, s = Math.abs(gx[i] * nx + gy[i] * ny) * (1 - .4 * Math.abs(o) / reach); if (s > m) { m = s; at = [n / 64, (X - x) * nx + (Y - y) * ny]; } } if (at && m > 25) pts.push(at); }
    let u = 0, v = 0; for (let r = 0; r < 4 && pts.length > 11; r++) { const n = pts.length, mt = pts.reduce((s, p) => s + p[0], 0) / n, mo = r ? pts.reduce((s, p) => s + p[1], 0) / n : [...pts].sort((a, b) => a[1] - b[1])[n >> 1][1]; let xx = 0, xy = 0; for (const p of pts) { xx += (p[0] - mt) ** 2; xy += (p[0] - mt) * (p[1] - mo); } v = r ? xy / (xx || 1) : 0; u = mo - v * mt; pts = pts.filter(p => Math.abs(p[1] - u - v * p[0]) < [3.5, 2, 1.5, 1.5][r]); }
    const o0 = u, o1 = u + v, A = [a[0] + nx * o0, a[1] + ny * o0], B = [b[0] + nx * o1, b[1] + ny * o1], l = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, c = -(B[1] - A[1]) / l, s = (B[0] - A[0]) / l; L.push({c, s, r: c * A[0] + s * A[1]}); }
  const out = L.map((l, k) => cross(L[(k + 3) % 4], l)); if (out.some((p, k) => !p || Math.hypot(p[0] - P[k][0], p[1] - P[k][1]) > reach * 3)) return q; return out.map(p => [clamp(p[0] / w, 0, 1), clamp(p[1] / h, 0, 1)]);
}
function solve(M) { // Gauss, 8 unknowns
  for (let i = 0; i < 8; i++) { let p = i; for (let r = i + 1; r < 8; r++) if (Math.abs(M[r][i]) > Math.abs(M[p][i])) p = r; [M[i], M[p]] = [M[p], M[i]]; for (let r = 0; r < 8; r++) if (r !== i) { const f = M[r][i] / M[i][i]; for (let c = i; c < 9; c++) M[r][c] -= f * M[i][c]; } } return M.map((r, i) => r[8] / r[i]); }
// True shape of a sheet seen at an angle (after Zhang and He); 1:1.414 is snapped to A4
function ratio(P, W, H) {
  const [a, b, c, d] = P.map(p => [p[0] - W / 2, p[1] - H / 2, 1]), len = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]); let r = (len(a, b) + len(d, c)) / (len(a, d) + len(b, c));
  const X = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2], m1 = a, m2 = b, m3 = d, m4 = c;
  const k2 = dot(X(m1, m4), m3) / dot(X(m2, m4), m3), k3 = dot(X(m1, m4), m2) / dot(X(m3, m4), m2), n2 = m2.map((v, i) => k2 * v - m1[i]), n3 = m3.map((v, i) => k3 * v - m1[i]), z = n2[2] * n3[2], f2 = -(n2[0] * n3[0] + n2[1] * n3[1]) / z, f = Math.sqrt(f2) / Math.max(W, H);
  if (Math.abs(n2[2]) > .03 && Math.abs(n3[2]) > .03 && f > .45 && f < 3) { const t = Math.sqrt(((n2[0] ** 2 + n2[1] ** 2) / f2 + n2[2] ** 2) / ((n3[0] ** 2 + n3[1] ** 2) / f2 + n3[2] ** 2)); if (t / r > .7 && t / r < 1.43) r = t; }
  for (const s of [Math.SQRT2, 1 / Math.SQRT2]) if (Math.abs(r / s - 1) < .08) r = s; return r;
}
function warp(img, q, side) {
  const {d, w, h} = pixels(img, 4200), P = q.map(p => [p[0] * w, p[1] * h]), full = q.every(([x, y], k) => Math.abs(x - [0, 1, 1, 0][k]) + Math.abs(y - [0, 0, 1, 1][k]) < .002), r = full ? w / h : ratio(P, w, h), len = (a, b) => Math.hypot(P[a][0] - P[b][0], P[a][1] - P[b][1]);
  const native = Math.max(len(0, 1), len(1, 2), len(2, 3), len(3, 0)), long = Math.round(Math.min(side, Math.max(native, 200))), W = Math.max(1, Math.round(r >= 1 ? long : long * r)), H = Math.max(1, Math.round(r >= 1 ? long / r : long)), e = full ? 0 : .004;
  const T = [[e, e], [1 - e, e], [1 - e, 1 - e], [e, 1 - e]], U = T.map(([x, y], k) => [(k === 1 || k === 2 ? W : 0), (k > 1 ? H : 0)]);
  const M = []; U.forEach(([u, v], k) => { const [x, y] = P[k]; M.push([u, v, 1, 0, 0, 0, -u * x, -v * x, x], [0, 0, 0, u, v, 1, -u * y, -v * y, y]); }); const m = solve(M), o = new Uint8ClampedArray(W * H * 4), sx = 1 - 2 * e;
  // when shrinking a lot, average a few samples so thin writing survives
  const n = Math.min(3, Math.max(1, Math.round(native / long))), st = 1 / n;
  for (let y = 0, j = 0; y < H; y++) for (let x = 0; x < W; x++, j += 4) { let R = 0, G = 0, B = 0;
    for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) { const u = e * W + sx * (x + (a + .5) * st), v = e * H + sx * (y + (b + .5) * st), z = m[6] * u + m[7] * v + 1, X = clamp((m[0] * u + m[1] * v + m[2]) / z - .5, 0, w - 1.001), Y = clamp((m[3] * u + m[4] * v + m[5]) / z - .5, 0, h - 1.001), x0 = X | 0, y0 = Y | 0, fx = X - x0, fy = Y - y0, i = (y0 * w + x0) * 4, i2 = i + (y0 < h - 1 ? w * 4 : 0), r1 = x0 < w - 1 ? 4 : 0, A = (1 - fx) * (1 - fy), Q = fx * (1 - fy), S = (1 - fx) * fy, V = fx * fy;
      R += d[i] * A + d[i + r1] * Q + d[i2] * S + d[i2 + r1] * V; G += d[i + 1] * A + d[i + r1 + 1] * Q + d[i2 + 1] * S + d[i2 + r1 + 1] * V; B += d[i + 2] * A + d[i + r1 + 2] * Q + d[i2 + 2] * S + d[i2 + r1 + 2] * V; }
    const k = 1 / (n * n); o[j] = R * k; o[j + 1] = G * k; o[j + 2] = B * k; o[j + 3] = 255; }
  return {d: o, w: W, h: H};
}
// Works out how the bare paper is lit all over the page and divides that out: shadows go, paper turns white
function clean({d, w, h}, look) {
  const b = Math.max(8, Math.round(Math.min(w, h) / 75)), cw = Math.ceil(w / b), ch = Math.ceil(h / b), step = Math.max(1, b >> 3); let P = [];
  for (let cy = 0; cy < ch; cy++) for (let cx = 0; cx < cw; cx++) { const l = []; for (let y = cy * b; y < Math.min(h, cy * b + b); y += step) for (let x = cx * b; x < Math.min(w, cx * b + b); x += step) { const i = (y * w + x) * 4; l.push([d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11, i]); } l.sort((p, q) => q[0] - p[0]); const n = Math.max(1, l.length >> 2), s = [0, 0, 0]; for (let k = 0; k < n; k++) for (let c = 0; c < 3; c++) s[c] += d[l[k][1] + c] / n; P.push([...s, s[0] * .3 + s[1] * .59 + s[2] * .11]); }
  const at = (A, x, y) => A[clamp(y, 0, ch - 1) * cw + clamp(x, 0, cw - 1)], near = f => P.map((_, i) => f(i % cw, (i / cw) | 0));
  // coloured or very dark spots are ink or pictures, not paper: there the light is taken from the paper around them
  const paper = [...P].sort((p, q) => q[3] - p[3])[P.length >> 3], bad = P.map(p => { const c = [0, 1, 2].map(k => p[k] / paper[k]); return Math.max(...c) > 1.6 * Math.min(...c) || p[3] < paper[3] * .22; });
  if (bad.filter(Boolean).length < P.length * .8) { // grown by one block, because the rim of a picture is mixed with paper
    let todo = P.map((_, i) => i).filter(i => { const x = i % cw, y = (i / cw) | 0; for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) if (bad[clamp(y + v, 0, ch - 1) * cw + clamp(x + u, 0, cw - 1)]) return true; return false; }); const open = new Set(todo);
    while (todo.length) { const done = []; for (const i of todo) { const x = i % cw, y = (i / cw) | 0, s = [0, 0, 0, 0]; let n = 0; for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { const X = x + u, Y = y + v, j = Y * cw + X; if (X < 0 || Y < 0 || X >= cw || Y >= ch || open.has(j)) continue; n++; for (let c = 0; c < 4; c++) s[c] += P[j][c]; } if (n) done.push([i, s.map(q => q / n)]); } if (!done.length) break; for (const [i, q] of done) { P[i] = q; open.delete(i); } todo = todo.filter(i => open.has(i)); } }
  // closing: fills in writing (brightest neighbour), then steps back so shadow edges stay where they are
  const pass = (sg, r) => { for (const [ax, ay] of [[1, 0], [0, 1]]) P = near((x, y) => { let m = P[y * cw + x]; const n = Math.min(r, x, y, cw - 1 - x, ch - 1 - y); for (let v = -n; v <= n; v++) { const q = at(P, x + ax * v, y + ay * v); if (sg * q[3] > sg * m[3]) m = q; } return m; }); };
  pass(1, 3); pass(-1, 3);
  for (let k = 0; k < 1; k++) P = near((x, y) => { const s = [0, 0, 0, 0]; for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { const q = at(P, x + u, y + v); for (let c = 0; c < 4; c++) s[c] += q[c] / 9; } return s; });
  const lo = 28, hi = 236, F = new Float32Array(P.length * 3); P.forEach((p, i) => { for (let c = 0; c < 3; c++) F[i * 3 + c] = Math.max(40, p[c]); });
  for (let y = 0; y < h; y++) { const fy = clamp((y + .5) / b - .5, 0, ch - 1), y0 = fy | 0, y1 = Math.min(ch - 1, y0 + 1), ty = fy - y0;
    for (let x = 0; x < w; x++) { const fx = clamp((x + .5) / b - .5, 0, cw - 1), x0 = fx | 0, x1 = Math.min(cw - 1, x0 + 1), tx = fx - x0, i = (y * w + x) * 4, a = (y0 * cw + x0) * 3, q = (y0 * cw + x1) * 3, e = (y1 * cw + x0) * 3, f = (y1 * cw + x1) * 3, v = [0, 0, 0];
      for (let c = 0; c < 3; c++) v[c] = d[i + c] * 255 / ((F[a + c] * (1 - tx) + F[q + c] * tx) * (1 - ty) + (F[e + c] * (1 - tx) + F[f + c] * tx) * ty);
      if (look === 'colour') for (let c = 0; c < 3; c++) d[i + c] = (v[c] - lo) * 255 / (hi - lo);
      else { const g = v[0] * .3 + v[1] * .59 + v[2] * .11; d[i] = d[i + 1] = d[i + 2] = look === 'grey' ? (g - lo) * 255 / (hi - lo) : (g - 158) * 255 / 40; } } }
}
async function make(img, {quad, look, rot, side}) {
  const p = warp(img, quad, side); if (look !== 'photo') clean(p, look); let c = new OffscreenCanvas(p.w, p.h); c.getContext('2d').putImageData(new ImageData(p.d, p.w, p.h), 0, 0);
  if (rot) { const t = new OffscreenCanvas(rot % 2 ? p.h : p.w, rot % 2 ? p.w : p.h), g = t.getContext('2d'); g.translate(t.width / 2, t.height / 2); g.rotate(rot * Math.PI / 2); g.drawImage(c, -p.w / 2, -p.h / 2); c = t; }
  return {blob: await c.convertToBlob({type: 'image/jpeg', quality: .86}), w: c.width, h: c.height};
}
const api = {
  look: img => detect(img),                                             // live camera picture
  find: img => { const q = detect(img); return q && refine(img, q); },  // photo
  make
};
onmessage = async ({data: {n, fn, img, arg}}) => { try { const v = await api[fn](img, arg); postMessage({n, v}); } catch (e) { postMessage({n, e: String(e?.message || e)}); } finally { img?.close?.(); } };
