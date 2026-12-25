/* Epixo pixels: everything the studio does to a drawing. Plain functions that need no page, tested in tests/unit/pixels.test.mjs.
   A drawing is {w, h, layers: [{id, name, hidden, locked, opacity}], frames: [{ms, cels: {layerId: pixels}}], loops}.
   Pixels are RGBA and are never changed in place, so undo only keeps the parts that differ. */
(function (root) {
const E = typeof module !== 'undefined' && module.exports ? require('../core.js') : root.EpixoCore;
const LIMITS = {side: 1024, frames: E.MAX_FRAMES, layers: 24};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), blankPx = (w, h) => new Uint8ClampedArray(w * h * 4);
const rgb = c => { const n = parseInt(String(c).replace('#', ''), 16) || 0; return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const hex = (r, g, b) => '#' + [r, g, b].map(v => Math.round(v).toString(16).padStart(2, '0')).join('').toUpperCase();

/* ---------------- drawings ---------------- */
let seq = 0;
const layerOf = (name, more) => ({id: 'l' + (++seq) + Math.random().toString(36).slice(2, 6), name, hidden: false, locked: false, opacity: 100, ...more});
function blank(w, h, n = 1, ms = 100) { return {w, h, loops: 0, layers: [layerOf('Layer 1')], frames: Array.from({length: n}, () => ({ms, cels: {}}))}; }
function fromFrames(w, h, list, loops = 0) { const d = blank(w, h, 0); d.loops = loops; d.frames = list.map(f => ({ms: f.ms || 100, cels: {[d.layers[0].id]: f.px}})); return d; }
const copy = d => ({...d, layers: d.layers.map(l => ({...l})), frames: d.frames.map(f => ({ms: f.ms, cels: {...f.cels}}))});
const cel = (d, f, id) => d.frames[f].cels[id] || blankPx(d.w, d.h);
// Lays one picture over another, the way a screen blends them.
function over(under, top, alpha = 1) {
  const out = Uint8ClampedArray.from(under);
  for (let i = 0; i < out.length; i += 4) {
    const a = top[i + 3] / 255 * alpha; if (!a) continue;
    const b = out[i + 3] / 255 * (1 - a), t = a + b;
    for (let c = 0; c < 3; c++) out[i + c] = (top[i + c] * a + out[i + c] * b) / t;
    out[i + 3] = t * 255;
  }
  return out;
}
function flatten(d, f) { let px = blankPx(d.w, d.h); for (const l of d.layers) { const c = d.frames[f].cels[l.id]; if (c && !l.hidden && l.opacity) px = over(px, c, l.opacity / 100); } return px; }
const flatFrames = d => d.frames.map((f, i) => ({ms: f.ms, px: flatten(d, i)}));
// Runs a change on every layer of every frame. The change may return a new size with its pixels.
function eachCel(d, fn, w = d.w, h = d.h) { const o = copy(d); o.w = w; o.h = h; o.frames.forEach(f => { for (const k in f.cels) f.cels[k] = fn(f.cels[k]); }); return o; }

/* ---------------- frames and layers ---------------- */
function addFrame(d, at, like) { if (d.frames.length >= LIMITS.frames) return d; const o = copy(d), f = o.frames[clamp(at, 0, o.frames.length - 1)]; o.frames.splice(at + 1, 0, {ms: f ? f.ms : 100, cels: like && f ? {...f.cels} : {}}); return o; }
function removeFrames(d, list) { const o = copy(d); o.frames = o.frames.filter((_, i) => !list.includes(i)); if (!o.frames.length) o.frames = [{ms: 100, cels: {}}]; return o; }
function moveFrame(d, from, to) { const o = copy(d), [f] = o.frames.splice(from, 1); o.frames.splice(clamp(to, 0, o.frames.length), 0, f); return o; }
function reverse(d) { const o = copy(d); o.frames.reverse(); return o; }
// Plays forwards and then backwards, without repeating the ends.
function pingPong(d) { const o = copy(d), back = o.frames.slice(1, -1).reverse().map(f => ({ms: f.ms, cels: {...f.cels}})); o.frames = [...o.frames, ...back].slice(0, LIMITS.frames); return o; }
function setTimes(d, ms, list) { const o = copy(d); o.frames.forEach((f, i) => { if (!list || list.includes(i)) f.ms = clamp(Math.round(ms), 10, 60000); }); return o; }
function addLayer(d, above, name) { if (d.layers.length >= LIMITS.layers) return d; const o = copy(d); let n = o.layers.length + 1; while (o.layers.some(l => l.name == 'Layer ' + n)) n++; o.layers.splice(above + 1, 0, layerOf(name || 'Layer ' + n)); return o; }
function copyLayer(d, i) { if (d.layers.length >= LIMITS.layers) return d; const o = copy(d), l = o.layers[i], c = layerOf(l.name + ' copy', {opacity: l.opacity}); o.layers.splice(i + 1, 0, c); o.frames.forEach(f => { if (f.cels[l.id]) f.cels[c.id] = f.cels[l.id]; }); return o; }
function removeLayer(d, i) { if (d.layers.length < 2) return d; const o = copy(d), [l] = o.layers.splice(i, 1); o.frames.forEach(f => delete f.cels[l.id]); return o; }
function moveLayer(d, from, to) { const o = copy(d), [l] = o.layers.splice(from, 1); o.layers.splice(clamp(to, 0, o.layers.length), 0, l); return o; }
function mergeDown(d, i) {
  if (i < 1) return d;
  const o = copy(d), top = o.layers[i], low = o.layers[i - 1];
  o.frames.forEach(f => { const base = f.cels[low.id] ? over(blankPx(d.w, d.h), f.cels[low.id], low.opacity / 100) : blankPx(d.w, d.h); f.cels[low.id] = f.cels[top.id] && !top.hidden ? over(base, f.cels[top.id], top.opacity / 100) : base; delete f.cels[top.id]; });
  low.opacity = 100; o.layers.splice(i, 1); return o;
}

/* ---------------- brushes and shapes ----------------
   A tool fills a mask with how much each pixel is covered (0 to 1), then paint() colours it once. */
const TIPS = {round: 'Round', square: 'Square', slash: 'Slanted'};
const PATTERNS = {solid: ['Solid', () => 1], checker: ['Checks', (x, y) => (x + y) % 2 == 0], light: ['Light', (x, y) => x % 2 == 0 && y % 2 == 0], heavy: ['Heavy', (x, y) => x % 2 || y % 2], rows: ['Rows', (x, y) => y % 2 == 0], columns: ['Columns', x => x % 2 == 0], diagonal: ['Diagonal', (x, y) => (x + y) % 4 == 0], grid: ['Grid', (x, y) => x % 4 == 0 || y % 4 == 0]};
const inTip = (tip, size, x, y) => { const c = (size - 1) / 2; return tip == 'square' ? true : tip == 'slash' ? x + y == size - 1 || (size > 3 && x + y == size) : size < 3 || Math.hypot(x - c, y - c) <= size / 2 - (size > 4 ? .1 : 0); };
function dab(mask, w, h, x, y, {size = 1, tip = 'round'} = {}) { const o = Math.floor(size / 2); for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) { const px = x - o + i, py = y - o + j; if (px >= 0 && py >= 0 && px < w && py < h && inTip(tip, size, i, j)) mask[py * w + px] = 1; } return mask; }
function stroke(mask, w, h, x0, y0, x1, y1, brush = {}) {
  if (brush.smooth) { const c = E.strokeCover([[x0 + .5, y0 + .5, x1 + .5, y1 + .5]], w, h, brush.size || 1); for (let i = 0; i < c.length; i++) if (c[i] > mask[i]) mask[i] = c[i]; return mask; }
  let x = x0, y = y0; const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy;
  for (;;) { dab(mask, w, h, x, y, brush); if (x == x1 && y == y1) return mask; const e2 = 2 * e; if (e2 >= dy) { e += dy; x += sx; } if (e2 <= dx) { e += dx; y += sy; } }
}
const box = (x0, y0, x1, y1) => [Math.min(x0, x1), Math.min(y0, y1), Math.max(x0, x1) + 1, Math.max(y0, y1) + 1];
const around = (cx, cy, rx, ry, from = 0, sweep = 360) => { const n = Math.max(12, Math.ceil(Math.max(rx, ry) * 2.5 * sweep / 360)), l = []; for (let i = 0; i <= n - (sweep >= 360 ? 1 : 0); i++) { const a = (from + sweep * i / n) * Math.PI / 180; l.push(cx + rx * Math.sin(a), cy - ry * Math.cos(a)); } return l; };
const sharp = (cov, smooth) => smooth ? cov : cov.map(v => v >= .5 ? 1 : 0);
const minus = (a, b) => a.map((v, i) => Math.max(0, v - b[i]));
function rectMask(w, h, x0, y0, x1, y1, {fill, size = 1, radius = 0, smooth} = {}) {
  const [l, t, r, b] = box(x0, y0, x1, y1), one = (l, t, r, b, rad) => {
    if (r <= l || b <= t) return new Float32Array(w * h);
    const k = Math.min(rad, (r - l) / 2, (b - t) / 2); if (k <= 0) return E.fillCover([[l, t, r, t, r, b, l, b]], w, h);
    const p = []; for (const [cx, cy, a] of [[r - k, t + k, 0], [r - k, b - k, 90], [l + k, b - k, 180], [l + k, t + k, 270]]) p.push(...around(cx, cy, k, k, a, 90));
    return E.fillCover([p], w, h);
  };
  const out = sharp(one(l, t, r, b, radius), smooth); return fill ? out : minus(out, sharp(one(l + size, t + size, r - size, b - size, radius - size), smooth));
}
function ellipseMask(w, h, x0, y0, x1, y1, {fill, size = 1, smooth, from = 0, sweep = 360} = {}) {
  const [l, t, r, b] = box(x0, y0, x1, y1), cx = (l + r) / 2, cy = (t + b) / 2, rx = (r - l) / 2, ry = (b - t) / 2, one = (a, b) => {
    if (a <= 0 || b <= 0) return new Float32Array(w * h);
    if (smooth) return E.fillCover([around(cx, cy, a, b)], w, h);
    const m = new Float32Array(w * h), y1 = Math.min(h, Math.ceil(cy + b)), x1 = Math.min(w, Math.ceil(cx + a)); for (let y = Math.max(0, Math.floor(cy - b)); y < y1; y++) for (let x = Math.max(0, Math.floor(cx - a)); x < x1; x++) { const u = (x + .5 - cx) / a, v = (y + .5 - cy) / b; if (u * u + v * v <= 1) m[y * w + x] = 1; } return m;
  };
  const out = fill ? one(rx, ry) : minus(one(rx, ry), one(rx - size, ry - size)); if (sweep >= 360) return out;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (out[i] && ((Math.atan2((x + .5 - cx) / rx, -(y + .5 - cy) / ry) * 180 / Math.PI - from) % 360 + 360) % 360 > sweep) out[i] = 0; }
  return out;
}
function polyMask(w, h, pts, {fill, size = 1, tip, smooth, open} = {}) {
  const m = fill && pts.length > 5 ? sharp(E.fillCover([pts.map(v => v + .5)], w, h), smooth) : new Float32Array(w * h), n = pts.length;
  for (let i = 0; i < (open ? n - 2 : n); i += 2) stroke(m, w, h, pts[i], pts[i + 1], pts[(i + 2) % n], pts[(i + 3) % n], {size: fill ? 1 : size, tip, smooth});
  return m;
}
// Every pixel of nearly the same colour that touches this one, or all of them when 'all' is set.
function floodMask(px, w, h, x, y, tolerance = 0, all = false) {
  const m = new Float32Array(w * h), at = (y * w + x) * 4, c = px.slice(at, at + 4), t = tolerance * 2.55;
  const same = i => { const a = px[i * 4 + 3]; return !a && !c[3] ? true : Math.max(Math.abs(px[i * 4] - c[0]), Math.abs(px[i * 4 + 1] - c[1]), Math.abs(px[i * 4 + 2] - c[2]), Math.abs(a - c[3])) <= t; };
  if (all) { for (let i = 0; i < w * h; i++) if (same(i)) m[i] = 1; return m; }
  const todo = [y * w + x]; m[todo[0]] = 1;
  while (todo.length) { const i = todo.pop(), cx = i % w; for (const j of [cx ? i - 1 : -1, cx < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < w * h && !m[j] && same(j)) { m[j] = 1; todo.push(j); } }
  return m;
}
// Draws the same mark on the other side of the middle.
function mirrored(mask, w, h, x, y) { const m = Float32Array.from(mask); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const v = mask[j * w + i]; if (!v) continue; for (const k of [x ? j * w + w - 1 - i : -1, y ? (h - 1 - j) * w + i : -1, x && y ? (h - 1 - j) * w + w - 1 - i : -1]) if (k >= 0 && m[k] < v) m[k] = v; } return m; }
function paint(px, w, h, mask, {color = '#000000', to, line, opacity = 100, erase, pattern = 'solid', clip, lockClear} = {}) {
  const out = Uint8ClampedArray.from(px), a0 = rgb(color), b0 = to ? rgb(to) : null, pat = PATTERNS[pattern][1], [lx0, ly0, lx1, ly1] = line || [0, 0, w, 0], len = (lx1 - lx0) ** 2 + (ly1 - ly0) ** 2 || 1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let m = mask[y * w + x]; if (!m || !pat(x, y) || (clip && (x < clip.x || y < clip.y || x >= clip.x + clip.w || y >= clip.y + clip.h))) continue;
    m *= opacity / 100; const i = (y * w + x) * 4;
    if (erase) { out[i + 3] *= 1 - m; if (!out[i + 3]) out[i] = out[i + 1] = out[i + 2] = 0; continue; }
    if (lockClear && !out[i + 3]) continue;
    const u = b0 ? clamp(((x - lx0) * (lx1 - lx0) + (y - ly0) * (ly1 - ly0)) / len, 0, 1) : 0, b = out[i + 3] / 255 * (1 - m), t = m + b;
    for (let c = 0; c < 3; c++) out[i + c] = ((b0 ? a0[c] + (b0[c] - a0[c]) * u : a0[c]) * m + out[i + c] * b) / t;
    if (!lockClear) out[i + 3] = t * 255;
  }
  return out;
}

/* ---------------- moving and resizing ---------------- */
function flip(px, w, h, up) { const o = blankPx(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const f = (y * w + x) * 4, t = ((up ? h - 1 - y : y) * w + (up ? x : w - 1 - x)) * 4; o.set(px.subarray(f, f + 4), t); } return o; }
function quarter(px, w, h, back) { const o = blankPx(h, w); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const f = (y * w + x) * 4, t = back ? ((w - 1 - x) * h + y) * 4 : (x * h + h - 1 - y) * 4; o.set(px.subarray(f, f + 4), t); } return o; }
function crop(px, w, h, x, y, nw, nh) { const o = blankPx(nw, nh), from = Math.max(0, x), to = Math.min(w, x + nw); if (to > from) for (let j = Math.max(0, -y); j < nh && y + j < h; j++) o.set(px.subarray(((y + j) * w + from) * 4, ((y + j) * w + to) * 4), (j * nw + from - x) * 4); return o; }
function shift(px, w, h, dx, dy, wrap) { if (!wrap) return crop(px, w, h, -dx, -dy, w, h); const o = blankPx(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const f = (y * w + x) * 4; o.set(px.subarray(f, f + 4), (((y + dy) % h + h) % h * w + ((x + dx) % w + w) % w) * 4); } return o; }
function bounds(list, w, h) { let l = w, t = h, r = -1, b = -1; for (const px of list) for (let i = 3, n = 0; i < px.length; i += 4, n++) if (px[i]) { const x = n % w, y = n / w | 0; if (x < l) l = x; if (x > r) r = x; if (y < t) t = y; if (y > b) b = y; } return r < 0 ? null : {x: l, y: t, w: r - l + 1, h: b - t + 1}; }
// Turns a picture around its middle, keeping its size.
function turn(px, w, h, deg, smooth = true) {
  const o = blankPx(w, h), a = -deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), n = smooth ? 3 : 1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let r = 0, g = 0, b = 0, t = 0;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const u = x + (i + .5) / n - w / 2, v = y + (j + .5) / n - h / 2, fx = Math.floor(u * c - v * s + w / 2), fy = Math.floor(u * s + v * c + h / 2); if (fx < 0 || fy < 0 || fx >= w || fy >= h) continue; const k = (fy * w + fx) * 4, al = px[k + 3]; r += px[k] * al; g += px[k + 1] * al; b += px[k + 2] * al; t += al; }
    if (t) { const k = (y * w + x) * 4; o[k] = r / t; o[k + 1] = g / t; o[k + 2] = b / t; o[k + 3] = t / n / n; }
  }
  return o;
}
const cropDoc = (d, x, y, w, h) => eachCel(d, px => crop(px, d.w, d.h, x, y, w, h), w, h);
const scaleDoc = (d, w, h, pixel) => eachCel(d, px => E.sizeTo(px, d.w, d.h, w, h, pixel), w, h);
const turnDoc = (d, back) => eachCel(d, px => quarter(px, d.w, d.h, back), d.h, d.w);
// Puts a piece onto a picture at a place.
function place(px, w, h, piece, pw, ph, x, y) { return over(px, crop(piece, pw, ph, -x, -y, w, h)); }

/* ---------------- colour ---------------- */
function adjust(px, {brightness = 0, contrast = 0, saturation = 0, grey, invert, clear, back} = {}) {
  const o = Uint8ClampedArray.from(px), k = Math.tan((clamp(contrast, -99, 99) / 100 + 1) * Math.PI / 4), s = grey ? 0 : 1 + saturation / 100, gone = clear && rgb(clear.color), bk = back && rgb(back);
  for (let i = 0; i < o.length; i += 4) {
    if (gone && Math.max(Math.abs(o[i] - gone[0]), Math.abs(o[i + 1] - gone[1]), Math.abs(o[i + 2] - gone[2])) <= clear.by * 2.55) { o[i] = o[i + 1] = o[i + 2] = o[i + 3] = 0; }
    if (bk) { const a = o[i + 3] / 255; for (let c = 0; c < 3; c++) o[i + c] = o[i + c] * a + bk[c] * (1 - a); o[i + 3] = 255; }
    if (!o[i + 3]) continue;
    const l = o[i] * .299 + o[i + 1] * .587 + o[i + 2] * .114;
    for (let c = 0; c < 3; c++) { let v = l + (o[i + c] - l) * s; v = (v - 128) * k + 128 + brightness * 1.28; o[i + c] = invert ? 255 - v : v; }
  }
  return o;
}
const PAPER = {black: '#000000', white: '#FFFFFF', red: '#E60012', yellow: '#FFD900', blue: '#0050E6', green: '#00A046', orange: '#FF7A00'};
const PALETTES = {
  mono: ['Black and white', ['#000000', '#FFFFFF']], grey4: ['4 greys', ['#000000', '#555555', '#AAAAAA', '#FFFFFF']], grey16: ['16 greys', Array.from({length: 16}, (_, i) => hex(i * 17, i * 17, i * 17))],
  bwr: ['Black, white, red', ['black', 'white', 'red'].map(k => PAPER[k])], bwy: ['Black, white, yellow', ['black', 'white', 'yellow'].map(k => PAPER[k])], bwry: ['4-colour e-paper', ['black', 'white', 'red', 'yellow'].map(k => PAPER[k])],
  e6: ['E6 e-paper', ['black', 'white', 'red', 'yellow', 'blue', 'green'].map(k => PAPER[k])], e7: ['7-colour e-paper', Object.values(PAPER)]
};
// The palette that suits a display, or '' when it shows every colour.
const paletteFor = b => !b || !b.look ? '' : /16/.test(b.colours) ? 'grey16' : ({'Six colours': 'e6', 'Seven colours': 'e7'})[b.colours] || (inks => inks.includes('red') && inks.includes('yellow') ? 'bwry' : inks.includes('red') ? 'bwr' : inks.includes('yellow') && b.look == 'light' ? 'bwy' : 'mono')(E.inksOf(b));
const DITHERS = {none: 'None', floyd: 'Smooth', atkinson: 'Crisp', bayer: 'Pattern'};
const SPREAD = {floyd: [[1, 0, 7 / 16], [-1, 1, 3 / 16], [0, 1, 5 / 16], [1, 1, 1 / 16]], atkinson: [[1, 0, 1 / 8], [2, 0, 1 / 8], [-1, 1, 1 / 8], [0, 1, 1 / 8], [1, 1, 1 / 8], [0, 2, 1 / 8]]};
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
// Shows a picture with only these colours. Clear pixels stay clear.
function reduce(px, w, h, colours, kind = 'floyd') {
  const pal = colours.map(c => typeof c == 'string' ? rgb(c) : c), o = blankPx(w, h), v = new Float32Array(w * h * 3), step = 255 / Math.max(1, Math.cbrt(pal.length));
  for (let i = 0, k = 0; i < px.length; i += 4, k += 3) { v[k] = px[i]; v[k + 1] = px[i + 1]; v[k + 2] = px[i + 2]; }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const n = y * w + x; if (px[n * 4 + 3] < 128) continue;
    const add = kind == 'bayer' ? (BAYER[(y & 3) * 4 + (x & 3)] / 15 - .5) * step * .9 : 0, r = clamp(v[n * 3] + add, 0, 255), g = clamp(v[n * 3 + 1] + add, 0, 255), b = clamp(v[n * 3 + 2] + add, 0, 255); let best = pal[0], far = Infinity;
    for (const c of pal) { const m = (r + c[0]) / 2, dr = r - c[0], dg = g - c[1], db = b - c[2], d = (2 + m / 256) * dr * dr + 4 * dg * dg + (2 + (255 - m) / 256) * db * db; if (d < far) { far = d; best = c; } }
    o[n * 4] = best[0]; o[n * 4 + 1] = best[1]; o[n * 4 + 2] = best[2]; o[n * 4 + 3] = 255;
    for (const [dx, dy, s] of SPREAD[kind] || []) { const nx = x + dx, ny = y + dy; if (nx < 0 || nx >= w || ny >= h) continue; const k = (ny * w + nx) * 3; v[k] += (r - best[0]) * s; v[k + 1] += (g - best[1]) * s; v[k + 2] += (b - best[2]) * s; }
  }
  return o;
}
// The best few colours for a set of pictures.
const bestColours = (list, n) => E.paletteOf(list, n).pal.filter(c => c >> 16).map(c => E.unpacked(c).slice(0, 3));
// How many different colours some pictures have, counting no further than max.
function usedIn(list, max) { const n = new Set(); for (const p of list) for (let i = 0; i < p.length; i += 4) { if (p[i + 3] > 127) n.add(p[i] << 16 | p[i + 1] << 8 | p[i + 2]); if (n.size >= max) return n.size; } return n.size; }
function usedColours(d, max = 24) { const n = new Map(); for (const f of d.frames) for (const k in f.cels) { const p = f.cels[k]; for (let i = 0; i < p.length; i += 4) if (p[i + 3] > 200) { const c = p[i] << 16 | p[i + 1] << 8 | p[i + 2]; n.set(c, (n.get(c) || 0) + 1); } } 
  // Shades too close to tell apart count as one.
  const out = []; for (const [c] of [...n].sort((a, b) => b[1] - a[1]).slice(0, 2000)) { if (out.length == max) break; if (!out.some(o => Math.abs((o >> 16) - (c >> 16)) + Math.abs((o >> 8 & 255) - (c >> 8 & 255)) + Math.abs((o & 255) - (c & 255)) < 14)) out.push(c); }
  return out.map(c => '#' + c.toString(16).padStart(6, '0').toUpperCase());
}

/* ---------------- sheets, GIF and BMP ---------------- */
const slice = (px, w, h, cols, rows, n = cols * rows) => { const fw = Math.floor(w / cols), fh = Math.floor(h / rows); return {w: fw, h: fh, frames: Array.from({length: Math.min(n, cols * rows)}, (_, i) => crop(px, w, h, i % cols * fw, Math.floor(i / cols) * fh, fw, fh))}; };
function sheet(frames, w, h, cols = 1) { const rows = Math.ceil(frames.length / cols), o = blankPx(w * cols, h * rows); frames.forEach((px, i) => { const x = i % cols * w, y = Math.floor(i / cols) * h; for (let j = 0; j < h; j++) o.set(px.subarray(j * w * 4, (j + 1) * w * 4), ((y + j) * w * cols + x) * 4); }); return {px: o, w: w * cols, h: h * rows}; }
function readGIF(b, max = LIMITS.frames) {
  if (String.fromCharCode(...b.subarray(0, 4)) != 'GIF8') throw new Error('This GIF could not be read.');
  const u16 = i => b[i] | b[i + 1] << 8, w = u16(6), h = u16(8), pal = (i, n) => b.subarray(i, i + n * 3); let i = 13, base = null, ms = 100, clear = -1, drop = 0, loops = 1;
  if (!w || !h || w * h > 16e6) throw new Error('This GIF is too large.');
  if (b[10] & 128) { const n = 2 << (b[10] & 7); base = pal(i, n); i += n * 3; }
  const frames = []; let page = blankPx(w, h), more = 0;
  const blocks = () => { const out = []; let n = 0; while (b[i]) { out.push(b.subarray(i + 1, i + 1 + b[i])); n += b[i]; i += b[i] + 1; if (i >= b.length) break; } i++; const all = new Uint8Array(n); let k = 0; for (const p of out) { all.set(p, k); k += p.length; } return all; };
  while (i < b.length && b[i] != 0x3B) {
    if (b[i] == 0x21) {
      const kind = b[i + 1]; i += 2; const d = blocks();
      if (kind == 0xF9) { drop = d[0] >> 2 & 7; clear = d[0] & 1 ? d[3] : -1; const t = (d[1] | d[2] << 8) * 10; ms = t < 20 ? 100 : t; }
      else if (kind == 0xFF && String.fromCharCode(...d.subarray(0, 11)) == 'NETSCAPE2.0') { const n = d[12] | d[13] << 8; loops = n ? n + 1 : 0; }
      continue;
    }
    if (b[i] != 0x2C) { i++; continue; }
    const x0 = u16(i + 1), y0 = u16(i + 3), fw = u16(i + 5), fh = u16(i + 7), fl = b[i + 9]; i += 10; let p = base; if (fl & 128) { const n = 2 << (fl & 7); p = pal(i, n); i += n * 3; }
    if (!p) throw new Error('This GIF has no colours.');
    const first = b[i++], pix = unLZW(blocks(), first, fw * fh), prev = drop == 3 ? Uint8ClampedArray.from(page) : null;
    const rows = fl & 64 ? [[0, 8], [4, 8], [2, 4], [1, 2]].flatMap(([s, k]) => { const r = []; for (let y = s; y < fh; y += k) r.push(y); return r; }) : null;
    for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) { const c = pix[y * fw + x], px = x0 + x, py = y0 + (rows ? rows[y] : y); if (c == clear || px >= w || py >= h) continue; page.set([p[c * 3], p[c * 3 + 1], p[c * 3 + 2], 255], (py * w + px) * 4); }
    if (frames.length < max) frames.push({px: Uint8ClampedArray.from(page), ms}); else more++;
    if (drop == 2) for (let y = y0; y < Math.min(h, y0 + fh); y++) page.fill(0, (y * w + x0) * 4, (y * w + Math.min(w, x0 + fw)) * 4); else if (prev) page = prev;
    clear = -1; drop = 0; ms = 100;
  }
  if (!frames.length) throw new Error('This GIF has no pictures.');
  return {w, h, frames, loops, more};
}
function unLZW(d, min, total) {
  const out = new Uint8Array(total), CLEAR = 1 << min, END = CLEAR + 1, prefix = new Uint16Array(4096), last = new Uint8Array(4096), pile = new Uint8Array(4097); let size = min + 1, next = END + 1, old = -1, first = 0, bits = 0, n = 0, o = 0, i = 0;
  for (let k = 0; k < CLEAR; k++) last[k] = k;
  while (o < total) {
    while (n < size) { if (i >= d.length) return out; bits |= d[i++] << n; n += 8; }
    let c = bits & (1 << size) - 1; bits >>= size; n -= size;
    if (c == CLEAR) { size = min + 1; next = END + 1; old = -1; continue; } if (c == END) break;
    if (old < 0) { out[o++] = first = last[c]; old = c; continue; }
    const now = c; let k = 0; if (c >= next) { pile[k++] = first; c = old; } while (c > END) { pile[k++] = last[c]; c = prefix[c]; } first = last[c]; pile[k++] = first;
    while (k && o < total) out[o++] = pile[--k];
    if (next < 4096) { prefix[next] = old; last[next++] = first; if (next == 1 << size && size < 12) size++; } old = now;
  }
  return out;
}
function toLZW(px, min) {
  const out = [], CLEAR = 1 << min, END = CLEAR + 1; let size = min + 1, next = END + 1, map = new Map(), bits = 0, n = 0;
  const put = c => { bits |= c << n; n += size; while (n > 7) { out.push(bits & 255); bits >>>= 8; n -= 8; } };
  put(CLEAR); let cur = px[0];
  for (let i = 1; i < px.length; i++) { const k = cur << 8 | px[i], c = map.get(k); if (c != null) { cur = c; continue; } put(cur); if (next == 4096) { put(CLEAR); size = min + 1; next = END + 1; map = new Map(); } else { if (next == 1 << size) size++; map.set(k, next++); } cur = px[i]; }
  put(cur); if (next == 1 << size && size < 12) size++; put(END); if (n) out.push(bits & 255); return out;
}
const COUNT = [256, 16, 4, 2];
// A picture as numbers into a list of at most 256 colours. The first number is clear when anything is clear.
function indexed(frames, max = 256) {
  const seen = new Map(); let clear = false;
  for (const px of frames) for (let i = 0; i < px.length; i += 4) { if (px[i + 3] < 128) clear = true; else seen.set(px[i] << 16 | px[i + 1] << 8 | px[i + 2], 1); }
  const room = max - (clear ? 1 : 0); let cols = [...seen.keys()].map(c => [c >> 16, c >> 8 & 255, c & 255]);
  if (cols.length > room) { cols = bestColours(frames, COUNT.find(n => n <= max) || 2).slice(0, room); }
  const near = new Map(cols.map((c, i) => [c[0] << 16 | c[1] << 8 | c[2], i])), find = (r, g, b) => { const k = r << 16 | g << 8 | b; let v = near.get(k); if (v == null) { let far = Infinity; cols.forEach((c, i) => { const d = (c[0] - r) ** 2 * 2 + (c[1] - g) ** 2 * 4 + (c[2] - b) ** 2 * 3; if (d < far) { far = d; v = i; } }); near.set(k, v); } return v; };
  return {clear, colours: clear ? [[0, 0, 0], ...cols] : cols, frames: frames.map(px => { const o = new Uint8Array(px.length / 4); for (let i = 0, k = 0; k < px.length; i++, k += 4) o[i] = px[k + 3] < 128 ? 0 : find(px[k], px[k + 1], px[k + 2]) + (clear ? 1 : 0); return o; })};
}
function writeGIF(frames, w, h, loops = 0) {
  const p = indexed(frames.map(f => f.px)), bitsPer = Math.max(1, Math.ceil(Math.log2(Math.max(2, p.colours.length)))), n = 1 << bitsPer, out = [], u16 = v => out.push(v & 255, v >> 8 & 255), text = s => { for (const c of s) out.push(c.charCodeAt(0)); };
  text('GIF89a'); u16(w); u16(h); out.push(0x80 | bitsPer - 1, 0, 0); for (let i = 0; i < n; i++) out.push(...(p.colours[i] || [0, 0, 0]));
  if (frames.length > 1 && loops != 1) { out.push(0x21, 0xFF, 11); text('NETSCAPE2.0'); out.push(3, 1); u16(loops ? loops - 1 : 0); out.push(0); }
  const min = Math.max(2, bitsPer);
  p.frames.forEach((px, i) => { out.push(0x21, 0xF9, 4, (p.clear ? 2 << 2 : 1 << 2) | (p.clear ? 1 : 0)); u16(Math.max(2, Math.round(frames[i].ms / 10))); out.push(0, 0, 0x2C); u16(0); u16(0); u16(w); u16(h); out.push(0, min); const d = toLZW(px, min); for (let k = 0; k < d.length; k += 255) { const part = d.slice(k, k + 255); out.push(part.length); for (const v of part) out.push(v); } out.push(0); });
  out.push(0x3B); return Uint8Array.from(out);
}
// A BMP file: 1 bit for two colours, 8 bits up to 256 colours, 24 bits otherwise. Clear pixels take the background.
function writeBMP(px, w, h, bits = 24, back = '#000000') {
  px = adjust(px, {back}); const p = bits < 24 ? indexed([px], bits == 1 ? 2 : 256) : null, row = Math.ceil(w * bits / 32) * 4, pal = p ? (bits == 1 ? 2 : 256) * 4 : 0, at = 54 + pal, b = new Uint8Array(at + row * h), d = new DataView(b.buffer);
  b[0] = 66; b[1] = 77; d.setUint32(2, b.length, true); d.setUint32(10, at, true); d.setUint32(14, 40, true); d.setInt32(18, w, true); d.setInt32(22, h, true); d.setUint16(26, 1, true); d.setUint16(28, bits, true); d.setUint32(34, row * h, true); d.setUint32(38, 2835, true); d.setUint32(42, 2835, true);
  if (p) { d.setUint32(46, pal / 4, true); p.colours.slice(0, pal / 4).forEach((c, i) => b.set([c[2], c[1], c[0], 0], 54 + i * 4)); }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = at + (h - 1 - y) * row, i = (y * w + x) * 4; if (bits == 24) b.set([px[i + 2], px[i + 1], px[i]], o + x * 3); else if (bits == 8) b[o + x] = p.frames[0][y * w + x]; else if (p.frames[0][y * w + x]) b[o + (x >> 3)] |= 128 >> (x & 7); }
  return b;
}

/* ---------------- numbers from someone's code ---------------- */
const FORMATS = {mono: 'One bit, across', xbm: 'One bit, XBM', pages: 'One bit, OLED pages', rgb565: '16-bit colour', rgb888: '24-bit colour', grey: '8-bit grey'};
function readNumbers(text) {
  const t = String(text).slice(0, 8e6).replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, ''), lists = [], num = s => (s.match(/0x[0-9a-f]+|\b[01]{8}b\b|\bB[01]{8}\b|0b[01]+|\b\d+\b/gi) || []).map(v => /^0x/i.test(v) ? parseInt(v, 16) : /^0b/i.test(v) ? parseInt(v.slice(2), 2) : /^B[01]{8}$/.test(v) ? parseInt(v.slice(1), 2) : parseInt(v, 10));
  const inner = t.match(/\{[^{}]*\}|b'(?:\\'|[^'])*'/g);
  if (inner) for (const s of inner) { const n = s[0] == 'b' ? [...s.slice(2, -1).matchAll(/\\x([0-9a-f]{2})|\\(.)|([\s\S])/gi)].map(m => m[1] ? parseInt(m[1], 16) : m[2] ? ({n: 10, r: 13, t: 9, 0: 0})[m[2]] ?? m[2].charCodeAt(0) : m[3].charCodeAt(0)) : num(s); if (n.length > 3) lists.push(n); } else { const n = num(t); if (n.length > 3) lists.push(n); }
  return lists;
}
// The ways these numbers could be a picture of this size.
function formatsFor(n, w, h) { const row = Math.ceil(w / 8), len = n.length, big = n.some(v => v > 255); return big ? (len == w * h ? ['rgb565'] : []) : [...(len == row * h ? ['mono', 'xbm'] : []), ...(len == w * Math.ceil(h / 8) ? ['pages'] : []), ...(len == w * h * 2 ? ['rgb565'] : []), ...(len == w * h * 3 ? ['rgb888'] : []), ...(len == w * h ? ['grey'] : [])]; }
function fromNumbers(n, w, h, format, {swap, invert} = {}) {
  const o = blankPx(w, h), row = Math.ceil(w / 8), big = n.length <= w * h;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x; let c;
    if (format == 'rgb565') { let v = big ? n[i] || 0 : (n[i * 2] || 0) << 8 | (n[i * 2 + 1] || 0); if (swap) v = (v & 255) << 8 | v >> 8; const r = v >> 11 & 31, g = v >> 5 & 63, b = v & 31; c = [r << 3 | r >> 2, g << 2 | g >> 4, b << 3 | b >> 2]; }
    else if (format == 'rgb888') c = swap ? [n[i * 3 + 2], n[i * 3 + 1], n[i * 3]] : [n[i * 3], n[i * 3 + 1], n[i * 3 + 2]];
    else { const v = format == 'grey' ? n[i] || 0 : (format == 'pages' ? (n[(y >> 3) * w + x] || 0) >> (y & 7) & 1 : (n[y * row + (x >> 3)] || 0) >> (format == 'xbm' != !!swap ? x & 7 : 7 - (x & 7)) & 1) * 255; c = [v, v, v]; }
    if (invert) c = c.map(v => 255 - v); o.set([...c, 255], i * 4);
  }
  return o;
}

/* ---------------- letters ---------------- */
// A BDF font as {n, high, base, g: {code: [advance, x, y, w, h, rows as hex]}}, with the letters Epixo can type.
function readBDF(text) {
  const t = String(text), one = (s, k) => { const m = new RegExp('^' + k + '\\s+(.*)$', 'm').exec(s); return m ? m[1].trim() : ''; }, box = one(t, 'FONTBOUNDINGBOX').split(/\s+/).map(Number), g = {};
  if (!/^STARTFONT/m.test(t) || box.length < 4) throw new Error('That is not a BDF font.');
  for (const c of t.split(/^STARTCHAR/m).slice(1)) {
    const code = +one(c, 'ENCODING'), b = one(c, 'BBX').split(/\s+/).map(Number), rows = (/^BITMAP\s*([\s\S]*?)^ENDCHAR/m.exec(c) || [])[1];
    if (code > 31 && code < 256 && rows != null && b.length == 4 && b[0] <= 128 && b[1] <= 128) g[code] = [parseInt(one(c, 'DWIDTH')) || b[0], b[2], b[3], b[0], b[1], rows.replace(/[^0-9a-f]/gi, '').toLowerCase()];
  }
  if (!Object.keys(g).length) throw new Error('That font has no letters Epixo can use.');
  return {n: one(t, 'FAMILY_NAME').replace(/"/g, '') || 'Pixel font', high: +one(t, 'FONT_ASCENT') + +one(t, 'FONT_DESCENT') || box[1], base: +one(t, 'FONT_ASCENT') || box[1] + box[3], g};
}
// Text as a mask. Works with pixel fonts and with Epixo's own font files.
function textMask(f, text, {space = 0, line = 0, align = 'left'} = {}) {
  const get = f.g ? c => { const g = f.g[c]; if (!g) return null; const row = Math.ceil(g[3] / 8) * 2; return {adv: g[0], x: g[1], top: f.base - g[2] - g[4], w: g[3], h: g[4], at: (x, y) => parseInt(g[5][y * row + (x >> 2)] || '0', 16) >> (3 - (x & 3)) & 1}; }
    : c => { const g = f.glyph(c); return g && {adv: Math.round(g.adv / 16), x: g.x, top: f.lineHeight - f.baseLine - g.y - g.h, w: g.w, h: g.h, at: (x, y) => { const i = y * g.w + x; return ((f.bitmap[g.at + (i >> 1)] >> (i & 1 ? 0 : 4)) & 15) / 15; }}; };
  const high = f.g ? f.high : f.lineHeight, rows = String(text).split('\n').map(s => { const l = [...s].map(c => get(c.charCodeAt(0))).filter(Boolean); return {l, w: Math.max(0, l.reduce((a, g) => a + g.adv + space, 0) - space)}; });
  const pad = 2, w = Math.max(1, ...rows.map(r => r.w)) + pad * 2, h = Math.max(1, rows.length * high + (rows.length - 1) * line), m = new Float32Array(w * h);
  rows.forEach((r, n) => { let x = pad + (align == 'center' ? (w - pad * 2 - r.w) >> 1 : align == 'right' ? w - pad * 2 - r.w : 0); for (const g of r.l) { for (let j = 0; j < g.h; j++) for (let i = 0; i < g.w; i++) { const px = x + g.x + i, py = n * (high + line) + g.top + j, v = g.at(i, j); if (v && px >= 0 && py >= 0 && px < w && py < h) m[py * w + px] = Math.max(m[py * w + px], v); } x += g.adv + space; } });
  return {w, h, mask: m};
}

const API = {LIMITS, TIPS, PATTERNS, PALETTES, DITHERS, FORMATS, rgb, hex, blankPx, blank, fromFrames, copy, cel, over, flatten, flatFrames, eachCel, addFrame, removeFrames, moveFrame, reverse, pingPong, setTimes, addLayer, copyLayer, removeLayer, moveLayer, mergeDown, dab, stroke, rectMask, ellipseMask, polyMask, floodMask, mirrored, paint, flip, quarter, crop, shift, bounds, turn, cropDoc, scaleDoc, turnDoc, place, adjust, paletteFor, reduce, bestColours, usedColours, usedIn, readBDF, textMask, slice, sheet, readGIF, writeGIF, writeBMP, indexed, readNumbers, formatsFor, fromNumbers};
if (typeof module !== 'undefined' && module.exports) module.exports = API;
root.EpixoPixels = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
