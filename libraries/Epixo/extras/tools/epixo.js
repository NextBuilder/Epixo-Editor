// Turns fonts, icons, moving icons and pictures into the formats of the Epixo display library.
// Runs in the browser and in Node. The formats are described in libraries/Epixo/docs/formats.md.
(function (root) {
'use strict';

/* ---------------- packing ---------------- */
class Bytes {
  constructor() { this.a = []; }
  u8(v) { this.a.push(v & 255); return this; }
  u16(v) { return this.u8(v).u8(v >> 8); }
  u24(v) { return this.u16(v).u8(v >> 16); }
  // Small numbers take one byte and bigger ones two or three.
  num(v) { while (v > 127) { this.u8(v & 127 | 128); v = Math.floor(v / 128); } return this.u8(v); }
  int(v) { return this.num(v < 0 ? -v * 2 - 1 : v * 2); }
  add(b) { for (const v of b.a || b) this.a.push(v); return this; }
  get length() { return this.a.length; }
}
// An outline is a list of loops, each a list of [x, y, on]. Points that are not 'on' pull the curve towards them.
function packOutline(loops, out) {
  let x = 0, y = 0;
  for (const l of loops) {
    out.num(l.length);
    for (const [px, py, on] of l) { const dx = px - x, dy = py - y; out.num((dx < 0 ? -dx * 2 - 1 : dx * 2) * 2 + (on ? 1 : 0)); out.int(dy); x = px; y = py; }
  }
  return out.num(0);
}
// Rounds the points and drops the ones that no longer do anything.
function tidy(loops, k, dx, dy, flip) {
  const res = [];
  for (const l of loops) {
    let q = l.map(([x, y, on]) => [Math.round(x * k + dx), Math.round((flip ? -y : y) * k + dy), on]);
    q = q.filter((p, i) => { const n = q[(i + 1) % q.length]; return !(p[0] == n[0] && p[1] == n[1] && p[2] == n[2]) || q.length < 3; });
    q = q.filter((p, i) => { const a = q[(i + q.length - 1) % q.length], b = q[(i + 1) % q.length]; return !(p[2] && a[2] && b[2] && (b[0] - a[0]) * (p[1] - a[1]) == (b[1] - a[1]) * (p[0] - a[0]) && (p[0] - a[0]) * (p[0] - b[0]) <= 0 && (p[1] - a[1]) * (p[1] - b[1]) <= 0); });
    if (q.length < 3 && !(q.length == 2 && !(q[0][2] && q[1][2]))) continue;
    const s = q.findIndex(p => p[2]); if (s > 0) q = [...q.slice(s), ...q.slice(0, s)];
    if (s < 0) q.unshift([Math.round((q[0][0] + q[q.length - 1][0]) / 2), Math.round((q[0][1] + q[q.length - 1][1]) / 2), 1]);
    res.push(q);
  }
  return res;
}
function boxOf(loops) { let l = Infinity, t = Infinity, r = -Infinity, b = -Infinity; for (const p of loops.flat()) { l = Math.min(l, p[0]); r = Math.max(r, p[0]); t = Math.min(t, p[1]); b = Math.max(b, p[1]); } return l > r ? [0, 0, 0, 0] : [l, t, r - l, b - t]; }

/* ---------------- TrueType fonts ---------------- */
// Reads the outlines, widths, kerning and joined Arabic forms of a TrueType (.ttf) file.
function readFont(buffer) {
  const d = new DataView(buffer.buffer ? buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength) : buffer), u8 = o => d.getUint8(o), u16 = o => d.getUint16(o), i16 = o => d.getInt16(o), u32 = o => d.getUint32(o);
  const magic = u32(0);
  if (magic == 0x774F4646 || magic == 0x774F4632) throw new Error('This is a web font. Use the .ttf file of the font.');
  let at = 0; if (magic == 0x74746366) at = u32(12); else if (magic != 0x00010000 && magic != 0x74727565 && magic != 0x4F54544F) throw new Error('This is not a font file.');
  const T = {}; for (let i = 0; i < u16(at + 4); i++) { const o = at + 12 + 16 * i; T[String.fromCharCode(u8(o), u8(o + 1), u8(o + 2), u8(o + 3))] = u32(o + 8); }
  if (!T.glyf) throw new Error('This font has PostScript outlines (.otf). Use the TrueType (.ttf) version.');
  for (const t of ['head', 'hhea', 'hmtx', 'maxp', 'loca', 'cmap']) if (!T[t]) throw new Error('This font file is not complete.');
  const upm = u16(T.head + 18), long = i16(T.head + 50), count = u16(T.maxp + 4), wide = u16(T.hhea + 34), map = new Map();
  let best = 0, score = -1;
  for (let i = 0; i < u16(T.cmap + 2); i++) { const p = u16(T.cmap + 4 + 8 * i), e = u16(T.cmap + 6 + 8 * i), o = T.cmap + u32(T.cmap + 8 + 8 * i), f = u16(o), s = f == 12 ? 3 : f == 4 && (p == 0 || (p == 3 && e == 1)) ? 2 : f == 4 ? 1 : -1; if (s > score) { score = s; best = o; } }
  if (score == 3) for (let i = 0; i < u32(best + 12); i++) { const o = best + 16 + 12 * i, a = u32(o), b = Math.min(u32(o + 4), a + 70000), g = u32(o + 8); for (let c = a; c <= b; c++) map.set(c, g + c - a); }
  else if (score > 0) { const n = u16(best + 6) / 2; for (let i = 0; i < n; i++) { const b = u16(best + 14 + 2 * i), a = u16(best + 16 + 2 * n + 2 * i), dl = u16(best + 16 + 4 * n + 2 * i), ro = best + 16 + 6 * n + 2 * i, r = u16(ro); for (let c = a; c <= b && c < 65535; c++) { let g = r ? u16(ro + r + 2 * (c - a)) : c; if (g || !r) g = g + dl & 65535; if (g) map.set(c, g); } } }
  const width = g => u16(T.hmtx + 4 * Math.min(g, wide - 1));
  const outline = (g, deep) => {
    if (g >= count || deep > 5) return [];
    const o0 = long ? u32(T.loca + 4 * g) : 2 * u16(T.loca + 2 * g), o1 = long ? u32(T.loca + 4 * g + 4) : 2 * u16(T.loca + 2 * g + 2); if (o1 <= o0) return [];
    let p = T.glyf + o0; const n = i16(p); p += 10;
    if (n < 0) {
      const out = []; let fl;
      do {
        fl = u16(p); const sub = u16(p + 2); p += 4; let dx = 0, dy = 0; if (fl & 1) { dx = i16(p); dy = i16(p + 2); p += 4; } else { dx = d.getInt8(p); dy = d.getInt8(p + 1); p += 2; } if (!(fl & 2)) dx = dy = 0;
        let a = 1, b = 0, c = 0, e = 1; const f = () => { const v = i16(p) / 16384; p += 2; return v; }; if (fl & 8) a = e = f(); else if (fl & 64) { a = f(); e = f(); } else if (fl & 128) { a = f(); b = f(); c = f(); e = f(); }
        for (const l of outline(sub, (deep || 0) + 1)) out.push(l.map(([x, y, on]) => [a * x + c * y + dx, b * x + e * y + dy, on]));
      } while (fl & 32);
      return out;
    }
    const ends = []; for (let i = 0; i < n; i++) { ends.push(u16(p)); p += 2; } p += 2 + u16(p);
    const total = n ? ends[n - 1] + 1 : 0, fs = []; while (fs.length < total) { const f = u8(p++); fs.push(f); if (f & 8) for (let r = u8(p++); r > 0; r--) fs.push(f); }
    const read = (s, same) => { let v = 0; return fs.map(f => { if (f & s) { const q = u8(p++); v += f & same ? q : -q; } else if (!(f & same)) { v += i16(p); p += 2; } return v; }); }, xs = read(2, 16), ys = read(4, 32), out = []; let s = 0;
    for (const e of ends) { const l = []; for (let i = s; i <= e; i++) l.push([xs[i], ys[i], fs[i] & 1]); s = e + 1; if (l.length > 1) out.push(l); }
    return out;
  };
  // Lists of glyphs and their classes, as layout tables store them.
  const cover = o => { const m = new Map(); if (u16(o) == 1) for (let i = 0; i < u16(o + 2); i++) m.set(u16(o + 4 + 2 * i), i); else for (let i = 0; i < u16(o + 2); i++) { const q = o + 4 + 6 * i, a = u16(q), k = u16(q + 4); for (let g = a; g <= u16(q + 2); g++) m.set(g, k + g - a); } return m; };
  const classes = o => { const m = new Map(); if (u16(o) == 1) for (let i = 0; i < u16(o + 4); i++) m.set(u16(o + 2) + i, u16(o + 6 + 2 * i)); else for (let i = 0; i < u16(o + 2); i++) { const q = o + 4 + 6 * i; for (let g = u16(q); g <= u16(q + 2); g++) m.set(g, u16(q + 4)); } return m; };
  const lookups = (t, tag) => { if (!T[t]) return []; const b = T[t], fo = b + u16(b + 6), lo = b + u16(b + 8), ids = new Set(); for (let i = 0; i < u16(fo); i++) { const q = fo + 2 + 6 * i; if (String.fromCharCode(u8(q), u8(q + 1), u8(q + 2), u8(q + 3)) == tag) { const f = fo + u16(q + 4); for (let j = 0; j < u16(f + 2); j++) ids.add(u16(f + 4 + 2 * j)); } } return [...ids].sort((a, b) => a - b).map(i => { const l = lo + u16(lo + 2 + 2 * i); let type = u16(l); const subs = []; for (let j = 0; j < u16(l + 4); j++) { let s = l + u16(l + 6 + 2 * j); if (type == (t == 'GPOS' ? 9 : 7)) { subs.push([u16(s + 2), s + u32(s + 4)]); } else subs.push([type, s]); } return subs; }); };
  const bits = v => { let n = 0; for (; v; v >>= 1) n += v & 1; return n; }, pairs = [];
  for (const l of lookups('GPOS', 'kern')) { const tests = []; for (const [type, s] of l) { if (type != 2) continue; const f = u16(s), cov = cover(s + u16(s + 2)), v1 = u16(s + 4), v2 = u16(s + 6), n1 = bits(v1), n2 = bits(v2), xa = v1 & 4 ? 2 * bits(v1 & 3) : -1; if (xa < 0) continue;
    if (f == 1) { const sets = new Map(); for (const [g, i] of cov) { const p = s + u16(s + 10 + 2 * i), m = new Map(), z = 2 + 2 * (n1 + n2); for (let j = 0; j < u16(p); j++) m.set(u16(p + 2 + z * j), i16(p + 4 + z * j + xa)); sets.set(g, m); } tests.push((a, b) => sets.has(a) ? sets.get(a).get(b) : undefined); }
    else { const c1 = classes(s + u16(s + 8)), c2 = classes(s + u16(s + 10)), n = u16(s + 14), z = 2 * (n1 + n2); tests.push((a, b) => cov.has(a) ? i16(s + 16 + z * ((c1.get(a) || 0) * n + (c2.get(b) || 0)) + xa) : undefined); } } pairs.push((a, b) => { for (const t of tests) { const v = t(a, b); if (v !== undefined) return v; } return 0; }); }
  if (!pairs.length && T.kern && u16(T.kern + 2) && u16(T.kern + 8) >> 8 == 0) { const m = new Map(), n = u16(T.kern + 10); for (let i = 0; i < n; i++) { const o = T.kern + 18 + 6 * i; m.set(u16(o) * 65536 + u16(o + 2), i16(o + 4)); } pairs.push((a, b) => m.get(a * 65536 + b) || 0); }
  const swaps = {}; for (const tag of ['init', 'medi', 'fina', 'tnum']) { const m = swaps[tag] = new Map(); for (const l of lookups('GSUB', tag)) for (const [type, s] of l) { if (type != 1) continue; const cov = cover(s + u16(s + 2)); for (const [g, i] of cov) if (!m.has(g)) m.set(g, u16(s) == 1 ? g + i16(s + 4) & 65535 : u16(s + 6 + 2 * i)); } }
  const ligs = new Map(); for (const tag of ['rlig', 'liga', 'ccmp']) for (const l of lookups('GSUB', tag)) for (const [type, s] of l) { if (type != 4) continue; for (const [g, i] of cover(s + u16(s + 2))) { const o = s + u16(s + 6 + 2 * i); for (let j = 0; j < u16(o); j++) { const q = o + u16(o + 2 + 2 * j); if (u16(q + 2) == 2 && !ligs.has(g + ',' + u16(q + 4))) ligs.set(g + ',' + u16(q + 4), u16(q)); } } }
  // Numbers on a screen change all the time, so every digit takes the same room when the font has such digits.
  for (let c = 48; c < 58; c++) { const g = map.get(c); if (swaps.tnum.has(g)) map.set(c, swaps.tnum.get(g)); }
  let cap = 0, small = 0; if (T['OS/2'] && u16(T['OS/2']) >= 2) { small = i16(T['OS/2'] + 86); cap = i16(T['OS/2'] + 88); }
  const tall = c => { const g = map.get(c); return g ? Math.max(0, ...outline(g).flat().map(p => p[1])) : 0; };
  return {upm, map, width, outline, kern: (a, b) => pairs.reduce((s, f) => s + f(a, b), 0), swaps, ligs, up: i16(T.hhea + 4), down: -i16(T.hhea + 6), gap: i16(T.hhea + 8), cap: cap || tall(72), small: small || tall(120)};
}

// The joined forms of Arabic letters: letter, first joined form (alone, end, start, middle), and how many forms it has.
const ARABIC = [[0x621, 0xFE80, 1], [0x622, 0xFE81, 2], [0x623, 0xFE83, 2], [0x624, 0xFE85, 2], [0x625, 0xFE87, 2], [0x626, 0xFE89, 4], [0x627, 0xFE8D, 2], [0x628, 0xFE8F, 4], [0x629, 0xFE93, 2], [0x62A, 0xFE95, 4], [0x62B, 0xFE99, 4], [0x62C, 0xFE9D, 4], [0x62D, 0xFEA1, 4], [0x62E, 0xFEA5, 4], [0x62F, 0xFEA9, 2], [0x630, 0xFEAB, 2], [0x631, 0xFEAD, 2], [0x632, 0xFEAF, 2], [0x633, 0xFEB1, 4], [0x634, 0xFEB5, 4], [0x635, 0xFEB9, 4], [0x636, 0xFEBD, 4], [0x637, 0xFEC1, 4], [0x638, 0xFEC5, 4], [0x639, 0xFEC9, 4], [0x63A, 0xFECD, 4], [0x641, 0xFED1, 4], [0x642, 0xFED5, 4], [0x643, 0xFED9, 4], [0x644, 0xFEDD, 4], [0x645, 0xFEE1, 4], [0x646, 0xFEE5, 4], [0x647, 0xFEE9, 4], [0x648, 0xFEED, 2], [0x649, 0xFEEF, 2], [0x64A, 0xFEF1, 4], [0x67E, 0xFB56, 4], [0x686, 0xFB7A, 4], [0x698, 0xFB8A, 2], [0x6A9, 0xFB8E, 4], [0x6AF, 0xFB92, 4], [0x6CC, 0xFBFC, 4]];
function addArabic(font) {
  const {map, swaps, ligs} = font, form = (g, i) => i == 0 ? g : (swaps[['', 'fina', 'init', 'medi'][i]].get(g) || g);
  for (const [c, f, n] of ARABIC) { const g = map.get(c); if (g) for (let i = 0; i < n; i++) if (!map.has(f + i)) map.set(f + i, form(g, i)); }
  const lam = map.get(0x644); [[0x622, 0xFEF5], [0x623, 0xFEF7], [0x625, 0xFEF9], [0x627, 0xFEFB]].forEach(([c, to]) => { const g = map.get(c); if (!lam || !g) return; [['init', 'init'], ['medi', 'medi']].forEach(([a], i) => { const l = form(lam, i ? 3 : 2), e = form(g, 1), q = ligs.get(l + ',' + e) || ligs.get(l + ',' + g); if (q && !map.has(to + i)) map.set(to + i, q); }); });
}

// The letters a font can hold, by name.
const RANGES = {
  basic: [[32, 126], [160, 255], [0x131, 0x131], [0x152, 0x153], [0x2013, 0x2014], [0x2018, 0x201A], [0x201C, 0x201E], [0x2020, 0x2022], [0x2026, 0x2026], [0x2030, 0x2030], [0x2039, 0x203A], [0x20AC, 0x20AC], [0x20B9, 0x20B9], [0x2122, 0x2122], [0x2190, 0x2193], [0x2212, 0x2212]],
  latin: [[0x100, 0x17F], [0x18F, 0x18F], [0x192, 0x192], [0x1CD, 0x1DC], [0x218, 0x21B], [0x259, 0x259], [0x2C6, 0x2C7], [0x2D8, 0x2DD], [0x1E9E, 0x1E9E], [0x20A6, 0x20BF]],
  greek: [[0x370, 0x3FF]], cyrillic: [[0x400, 0x45F], [0x490, 0x4FF], [0x20B4, 0x20B4], [0x2116, 0x2116]],
  vietnamese: [[0x102, 0x103], [0x110, 0x111], [0x128, 0x129], [0x168, 0x169], [0x1A0, 0x1A1], [0x1AF, 0x1B0], [0x1EA0, 0x1EF9], [0x20AB, 0x20AB]],
  hebrew: [[0x5D0, 0x5EA], [0x20AA, 0x20AA]], arabic: [[0x60C, 0x60C], [0x61B, 0x61B], [0x61F, 0x61F], [0x621, 0x63A], [0x640, 0x64A], [0x660, 0x66D], [0x67E, 0x67E], [0x686, 0x686], [0x698, 0x698], [0x6A9, 0x6A9], [0x6AF, 0x6AF], [0x6CC, 0x6CC], [0x6F0, 0x6F9], [0xFB56, 0xFB59], [0xFB7A, 0xFB7D], [0xFB8A, 0xFB95], [0xFBFC, 0xFBFF], [0xFE80, 0xFEFC]],
  thai: [[0xE01, 0xE3A], [0xE3F, 0xE5B]], digits: [[32, 32], [37, 37], [43, 58], [176, 176]], symbols: [[0x2190, 0x21FF], [0x2200, 0x22FF], [0x25A0, 0x25FF]]
};
function letters(names, extra) { const s = new Set(); for (const n of names || []) for (const [a, b] of RANGES[n] || []) for (let c = a; c <= b; c++) s.add(c); for (const c of extra || '') s.add(c.codePointAt(0)); return s; }

// Packs a font. o.letters is a set of code points, o.grid how fine the outlines are.
function packFont(font, o) {
  const grid = o.grid || 512, k = grid / font.upm, codes = [...o.letters].filter(c => font.map.has(c) && font.map.get(c)).sort((a, b) => a - b);
  if (!codes.length) throw new Error('The font has none of these letters.');
  const G = codes.map(c => font.map.get(c)), n = codes.length, data = new Bytes(), at = [];
  for (const g of G) { const loops = tidy(font.outline(g), k, 0, 0, true); at.push(loops.length ? data.length : -1); if (loops.length) { const b = boxOf(loops); data.int(b[0]).int(b[1]).num(b[2]).num(b[3]); packOutline(loops, data); } }
  // Letters that kern alike share a class, so a table of a few hundred bytes covers every pair.
  const step = Math.max(1, Math.round(grid / 256)), table = G.map(a => G.map(b => Math.max(-127, Math.min(127, Math.round(font.kern(a, b) * k / step))))), group = rows => { const ids = new Map([[rows[0].map(() => 0).join(), 0]]), of = rows.map(r => { const q = r.join(); if (!ids.has(q)) ids.set(q, ids.size); return ids.get(q); }); return [ids.size, of]; };
  let kern = null; const [L, lc] = group(table), [Q, rc] = group(G.map((_, j) => table.map(r => r[j])));
  if (L > 1 && L < 256 && Q < 256 && !o.plain) { kern = new Bytes().u8(L).u8(Q).u8(step).add(lc).add(rc); const m = Array.from({length: L}, () => new Array(Q).fill(0)); table.forEach((r, i) => r.forEach((v, j) => { m[lc[i]][rc[j]] = v; })); for (const r of m) for (const v of r) kern.u8(v); }
  const runs = []; codes.forEach((c, i) => { const r = runs[runs.length - 1]; if (r && c == r[0] + r[1]) r[1]++; else runs.push([c, 1, i]); });
  const s = v => Math.round(v * k), out = new Bytes().u8(1).u8(0).u16(grid).u16(s(font.up)).u16(s(font.down)).u16(s(font.gap)).u16(s(font.cap)).u16(s(font.small)).u16(n).u16(runs.length);
  const head = 21 + 7 * runs.length + 5 * n, where = kern ? head : 0; out.u24(where);
  for (const [c, m, i] of runs) out.u24(c).u16(m).u16(i);
  const start = head + (kern ? kern.length : 0); G.forEach((g, i) => out.u16(s(font.width(g))).u24(at[i] < 0 ? 0 : start + at[i]));
  if (kern) out.add(kern);
  out.add(data);
  return {bytes: out.a, letters: n, kerning: kern ? kern.length : 0};
}

// Pixel fonts, from {h, up, line, g: {code: [w, x, y, advance, rows...]}}.
function packPixelFont(f) {
  const codes = Object.keys(f.g).map(Number).sort((a, b) => a - b), runs = [], data = new Bytes(), at = [], out = new Bytes();
  codes.forEach((c, i) => { const r = runs[runs.length - 1]; if (r && c == r[0] + r[1]) r[1]++; else runs.push([c, 1, i]); const q = f.g[c]; at.push(data.length); data.u8(q.w).u8(q.h).u8(q.x).u8(q.y); let v = 0, n = 0; for (const b of q.bits) { v = v << 1 | b; if (++n == 8) { data.u8(v); v = n = 0; } } if (n) data.u8(v << 8 - n); });
  out.u8(2).u8(0).u16(f.h).u16(f.up).u16(f.h - f.up).u16(0).u16(f.cap).u16(f.small || f.cap).u16(codes.length).u16(runs.length).u24(0);
  for (const [c, m, i] of runs) out.u24(c).u16(m).u16(i);
  const start = out.length + 5 * codes.length; codes.forEach((c, i) => out.u16(f.g[c].a).u24(start + at[i]));
  return out.add(data).a;
}

/* ---------------- icons ---------------- */
// SVG path data to loops of [x, y, on], with every curve as pieces of quadratic ones within 'fine' units.
function pathToLoops(d, fine) {
  const t = String(d).match(/[MmLlHhVvCcSsQqTtAaZz]|[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/g) || [], out = [];
  let i = 0, c = '', x = 0, y = 0, sx = 0, sy = 0, px = 0, py = 0, last = '', L = null;
  const open = () => { if (!L) { L = [[x, y, 1]]; out.push(L); } }, isNum = () => i < t.length && !/[A-Za-z]/.test(t[i]), num = () => isNum() ? +t[i++] : NaN;
  const cubic = (x1, y1, x2, y2, x3, y3) => {
    open(); const e = Math.hypot(x3 - 3 * x2 + 3 * x1 - x, y3 - 3 * y2 + 3 * y1 - y) * Math.sqrt(3) / 36, n = Math.max(1, Math.ceil(Math.cbrt(e / fine))), at = (a, b, c2, d2, u) => { const v = 1 - u; return v * v * v * a + 3 * v * v * u * b + 3 * v * u * u * c2 + u * u * u * d2; }, dv = (a, b, c2, d2, u) => { const v = 1 - u; return 3 * (v * v * (b - a) + 2 * v * u * (c2 - b) + u * u * (d2 - c2)); };
    for (let q = 0; q < n; q++) { const u = q / n, w = (q + 1) / n, ax = at(x, x1, x2, x3, u), ay = at(y, y1, y2, y3, u), bx = at(x, x1, x2, x3, w), by = at(y, y1, y2, y3, w), h = 1 / n / 4; L.push([(ax + bx) / 2 + h * (dv(x, x1, x2, x3, u) - dv(x, x1, x2, x3, w)), (ay + by) / 2 + h * (dv(y, y1, y2, y3, u) - dv(y, y1, y2, y3, w)), 0], [bx, by, 1]); }
    x = x3; y = y3; px = x2; py = y2;
  };
  const flag = () => { if (!isNum()) return 0; const s = t[i]; if (s.length > 1 && /^[01]/.test(s)) { t[i] = s.slice(1); return +s[0]; } i++; return +s; };
  const arc = (rx, ry, rot, big, sweep, x2, y2) => {
    open(); rx = Math.abs(rx); ry = Math.abs(ry); if (!rx || !ry || (x == x2 && y == y2)) { L.push([x2, y2, 1]); x = x2; y = y2; return; }
    const f = rot * Math.PI / 180, cf = Math.cos(f), sf = Math.sin(f), dx = (x - x2) / 2, dy = (y - y2) / 2, xp = cf * dx + sf * dy, yp = -sf * dx + cf * dy, lam = xp * xp / (rx * rx) + yp * yp / (ry * ry); if (lam > 1) { rx *= Math.sqrt(lam); ry *= Math.sqrt(lam); }
    const q = Math.sqrt(Math.max(0, (rx * rx * ry * ry - rx * rx * yp * yp - ry * ry * xp * xp) / (rx * rx * yp * yp + ry * ry * xp * xp))) * (big == sweep ? -1 : 1), cxp = q * rx * yp / ry, cyp = -q * ry * xp / rx, cx = cf * cxp - sf * cyp + (x + x2) / 2, cy = sf * cxp + cf * cyp + (y + y2) / 2;
    const a = Math.atan2((yp - cyp) / ry, (xp - cxp) / rx); let s = Math.atan2((-yp - cyp) / ry, (-xp - cxp) / rx) - a; if (sweep && s < 0) s += 2 * Math.PI; else if (!sweep && s > 0) s -= 2 * Math.PI;
    const n = Math.max(1, Math.ceil(Math.abs(s) / (Math.max(rx, ry) > 60 * fine ? .55 : .8))), h = s / n, m = 1 / Math.cos(h / 2), pt = (r, u) => [cx + r * (cf * rx * Math.cos(u) - sf * ry * Math.sin(u)), cy + r * (sf * rx * Math.cos(u) + cf * ry * Math.sin(u))];
    for (let k = 0; k < n; k++) L.push([...pt(m, a + h * (k + .5)), 0], [...(k == n - 1 ? [x2, y2] : pt(1, a + h * (k + 1))), 1]); x = x2; y = y2;
  };
  while (i < t.length) {
    if (/[A-Za-z]/.test(t[i])) c = t[i++]; else if (!c || /[Zz]/.test(c)) break;
    const rel = c >= 'a', C = c.toUpperCase(), ox = rel ? x : 0, oy = rel ? y : 0;
    if (C == 'Z') { x = sx; y = sy; L = null; last = C; continue; }
    if (C == 'M') { x = ox + num(); y = oy + num(); sx = x; sy = y; L = null; open(); c = rel ? 'l' : 'L'; } else if (C == 'L') { open(); x = ox + num(); y = oy + num(); L.push([x, y, 1]); } else if (C == 'H') { open(); x = ox + num(); L.push([x, y, 1]); } else if (C == 'V') { open(); y = oy + num(); L.push([x, y, 1]); }
    else if (C == 'C') cubic(ox + num(), oy + num(), ox + num(), oy + num(), ox + num(), oy + num());
    else if (C == 'S') { const a = last == 'C' || last == 'S' ? [2 * x - px, 2 * y - py] : [x, y]; cubic(a[0], a[1], ox + num(), oy + num(), ox + num(), oy + num()); }
    else if (C == 'Q' || C == 'T') { const qx = C == 'Q' ? ox + num() : last == 'Q' || last == 'T' ? 2 * x - px : x, qy = C == 'Q' ? oy + num() : last == 'Q' || last == 'T' ? 2 * y - py : y; open(); x = ox + num(); y = oy + num(); L.push([qx, qy, 0], [x, y, 1]); px = qx; py = qy; }
    else if (C == 'A') { const rx = num(), ry = num(), rot = num(), big = flag(), sweep = flag(); arc(rx, ry, rot, big, sweep, ox + num(), oy + num()); }
    last = C; if (!isFinite(x) || !isFinite(y)) break;
  }
  for (const l of out) if (l.length > 2 && l[0][0] == l[l.length - 1][0] && l[0][1] == l[l.length - 1][1] && l[l.length - 1][2]) l.pop();
  return out.filter(l => l.length > 1 && l.flat().every(isFinite));
}
// Icons sit on a grid of 512. 'size' is the width of the drawing the path was made for.
function packIcon(d, size) { const k = 512 / (size || 256), loops = tidy(pathToLoops(d, .35 / k), k, 0, 0); return packOutline(loops, new Bytes().u8(1)).a; }

/* ---------------- moving icons ---------------- */
// A moving icon becomes a short film of shapes instead of pictures: every number that changes keeps 33 samples, and the
// player blends between them, so it stays smooth and sharp at any speed and size.
const SAMPLES = 33, OPS = {line: 0, fill: 1, arc: 2, disc: 3, box: 4, boxLine: 5, inside: 6, clear: 7, clearLine: 8};
function circleLoops(x, y, r) { return pathToLoops(`M${x - r},${y}A${r},${r},0,1,1,${x + r},${y}A${r},${r},0,1,1,${x - r},${y}Z`, .3); }
function recordMotion(draw) {
  const takes = [];
  for (let q = 0; q < SAMPLES; q++) {
    const calls = [], t = Math.min(q / (SAMPLES - 1), .99999), al = a => a == null ? 1 : Math.max(0, Math.min(1, a));
    const put = (op, o) => calls.push({op, c: 0, w: 12, a: 1, closed: false, m: [1, 0, 0, 1, 0, 0], v: [], loops: null, ...o});
    const pts = l => [l.reduce((s, v, i) => { if (i % 2) s[s.length - 1][1] = v; else s.push([v, 0, 1]); return s; }, [])], loops = d => typeof d == 'string' ? pathToLoops(d, .3) : pts(d), id = m => m || [1, 0, 0, 1, 0, 0];
    const line = (l, i, a, w, closed) => l.cut ? put('line', {loops: pts(l.cut[0]), c: i || 0, a: al(a), w: w || 12, v: [l.cut[2], l.cut[1]]}) : put('line', {loops: pts(l), c: i || 0, a: al(a), w: w || 12, closed: !!closed});
    const p = {
      s: line, f: (l, i, a) => put('fill', {loops: pts(l), c: i || 0, a: al(a)}), a: (x, y, r, a0, a1, i, a, w) => put('arc', {v: [x, y, r, a0, a1], c: i || 0, a: al(a), w: w || 12}), o: (x, y, r, i, a, w) => put('arc', {v: [x, y, r, 0, 360], c: i || 0, a: al(a), w: w || 12}),
      c: (x, y, r, i, a) => put('disc', {v: [x, y, Math.max(0, r)], c: i || 0, a: r > 0 ? al(a) : 0}), r: (x, y, w, h, r, i, a) => put('boxLine', {v: [x, y, w, h, r], c: i || 0, a: al(a)}), b: (x, y, w, h, r, i, a) => put('box', {v: [x, y, w, h, r], c: i || 0, a: al(a)}),
      path: (d, m, i, a, w) => w ? put('line', {loops: loops(d), m: id(m), c: i || 0, a: al(a), w, closed: /Z$/.test(d)}) : put('fill', {loops: loops(d), m: id(m), c: i || 0, a: al(a)}),
      tone: d => typeof d == 'string' ? put('fill', {loops: loops(d), a: .075}) : put('box', {v: d, a: .075}), body: (d, m, i, a) => { put('fill', {loops: loops(d), m: id(m), c: i || 0, a: .075 * al(a)}); put('line', {loops: loops(d), m: id(m), c: i || 0, a: al(a), closed: true}); },
      inside: (d, m, l, i, a) => put('inside', {loops: loops(d), m: id(m), other: pts(l), c: i || 0, a: al(a)}), gap: (d, m, a) => { put('clear', {loops: loops(d), m: id(m), a: al(a)}); put('clearLine', {loops: loops(d), m: id(m), a: al(a), w: 34, closed: true}); },
      gapC: (x, y, r) => put('clear', {loops: circleLoops(0, 0, 100), m: [r / 100, 0, 0, r / 100, x, y]}), gapB: (x, y, w, h, r) => put('clear', {v: [x, y, w, h, r]}), fillGap: (d, m) => put('clear', {loops: loops(d), m: id(m)})
    };
    draw(p, t); takes.push(calls);
  }
  const shape = l => l ? l.map(q => q.map(p => p[2]).join('')).join('/') : '', sign = c => [c.op, c.c, c.w, c.closed, c.v.length, shape(c.loops), shape(c.other)].join('|');
  // The drawing may have different parts at different moments. Line the parts up into one list.
  let list = [];
  for (const calls of takes) {
    const s = calls.map(sign), n = list.length, m = s.length, T = Array.from({length: n + 1}, () => new Array(m + 1).fill(0));
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) T[i][j] = list[i] == s[j] ? T[i + 1][j + 1] + 1 : Math.max(T[i + 1][j], T[i][j + 1]);
    const out = []; let i = 0, j = 0; while (i < n || j < m) { if (i < n && j < m && list[i] == s[j]) { out.push(s[j]); i++; j++; } else if (j >= m || (i < n && T[i + 1][j] >= T[i][j + 1])) out.push(list[i++]); else out.push(s[j++]); } list = out;
  }
  return list.map((s, k) => ({s, k, at: []})).map((o, k, all) => { o.at = takes.map(calls => { let i = 0; const got = []; for (const c of calls) { while (i < list.length && list[i] != sign(c)) i++; got[i++] = c; } return got[k] || null; }); return o; }).map(o => { const seen = o.at.map((c, i) => c && i).filter(i => i !== null && i !== undefined && o.at[i]); return o.at.map((c, i) => c || {...o.at[seen.reduce((b, q) => Math.abs(q - i) < Math.abs(b - i) ? q : b, seen[0])], a: 0}); });
}
// The transform that takes one set of points to another, or null when they do not move together.
function sameMove(a, b, near) {
  const n = a.length; if (n < 2) return null; let sx = 0, sy = 0, tx = 0, ty = 0; a.forEach((p, i) => { sx += p[0]; sy += p[1]; tx += b[i][0]; ty += b[i][1]; }); sx /= n; sy /= n; tx /= n; ty /= n;
  let u = 0, v = 0, w = 0; a.forEach((p, i) => { const x = p[0] - sx, y = p[1] - sy, X = b[i][0] - tx, Y = b[i][1] - ty; u += x * X + y * Y; v += x * Y - y * X; w += x * x + y * y; }); if (!w) return null; const c = u / w, s = v / w, m = [c, s, -s, c, tx - c * sx + s * sy, ty - s * sx - c * sy];
  return a.every((p, i) => Math.hypot(m[0] * p[0] + m[2] * p[1] + m[4] - b[i][0], m[1] * p[0] + m[3] * p[1] + m[5] - b[i][1]) < near) ? m : null;
}
function packMotion(draw, seconds, start) {
  const parts = recordMotion(draw), out = new Bytes().u8(1).u16(Math.round(seconds * 1000)).u8(Math.round((start || 0) * 255)); let last = '';
  // A number that never changes takes a byte or two. Others keep the step from sample to sample, and a jump is marked so it is not smoothed.
  const track = (vals, k) => { const q = vals.map(v => Math.round(v * k)); if (q.every(v => v == q[0])) return new Bytes().int(q[0] * 2); const b = new Bytes().int(q[0] * 2 + 1), step = i => i > 0 && i < q.length ? Math.abs(q[i] - q[i - 1]) : 0; for (let i = 1; i < q.length; i++) { const d = q[i] - q[i - 1]; b.num((d < 0 ? -d * 2 - 1 : d * 2) * 2 + (step(i) > Math.max(64, 4 * step(i - 1), 4 * step(i + 1)) ? 1 : 0)); } return b; };
  out.u8(parts.length);
  for (const at of parts) {
    const c = at[0], flat = l => l.flatMap(q => q), moves = at.map(x => x.m), change = x => x.some(v => JSON.stringify(v) != JSON.stringify(x[0]));
    let loops = c.loops, still = !loops || !change(at.map(x => x.loops)), mats = moves, live = null;
    if (loops && !still) { const f = at.map(x => sameMove(flat(c.loops), flat(x.loops), .35)); if (f.every(Boolean) && !change(moves)) { const m0 = moves[0]; mats = f.map(q => [m0[0] * q[0] + m0[2] * q[1], m0[1] * q[0] + m0[3] * q[1], m0[0] * q[2] + m0[2] * q[3], m0[1] * q[2] + m0[3] * q[3], m0[0] * q[4] + m0[2] * q[5] + m0[4], m0[1] * q[4] + m0[3] * q[5] + m0[5]]); still = true; } else live = at.map(x => x.loops.map(l => l.map(p => [x.m[0] * p[0] + x.m[2] * p[1] + x.m[4], x.m[1] * p[0] + x.m[3] * p[1] + x.m[5], p[2]]))); }
    if (loops && still && !change(mats)) { const m = mats[0]; loops = loops.map(l => l.map(p => [m[0] * p[0] + m[2] * p[1] + m[4], m[1] * p[0] + m[3] * p[1] + m[5], p[2]])); mats = null; } if (live || !loops) mats = null;
    let mat = null; if (mats) { mat = new Bytes(); for (let i = 0; i < 6; i++) mat.add(track(mats.map(m => m[i]), i < 4 ? 1024 : 16)); }
    const same = mat && mat.a.join() == last, kind = !loops ? 0 : live ? 2 : 1;
    out.u8(OPS[c.op] | c.c << 4 | (c.closed ? 32 : 0)).u8(kind | (mat ? same ? 8 : 4 : 0) | (c.v.length ? 16 : 0) | (c.other ? 32 : 0)).u8(c.w).add(track(at.map(x => x.a), 255));
    if (mat && !same) { out.add(mat); last = mat.a.join(); }
    if (c.v.length) { out.u8(c.v.length); c.v.forEach((_, i) => out.add(track(at.map(x => x.v[i]), c.op == 'line' ? 255 : 16))); }
    const lists = (ls, all) => { out.u8(ls.length); ls.forEach((l, i) => { out.num(l.length); l.forEach((p, j) => { out.u8(p[2]); out.add(track(all.map(x => x[i][j][0]), 16)); out.add(track(all.map(x => x[i][j][1]), 16)); }); }); };
    if (kind == 1) { const k = tidy(loops, 16, 0, 0); if (c.op == 'line' && !c.closed) packOutline(loops.map(l => l.map(p => [Math.round(p[0] * 16), Math.round(p[1] * 16), p[2]])), out); else packOutline(k, out); }
    if (kind == 2) lists(c.loops, live);
    if (c.other) lists(c.other, at.map(x => x.other));
  }
  return out.a;
}

/* ---------------- pictures ---------------- */
const PIXELS = ['Rgb565', 'Rgb565Alpha', 'Shape8', 'Shape4', 'Shape1', 'Color8', 'Color4', 'Color2'];
// Every row on its own: up to 128 different pixels, or one pixel up to 129 times.
function packRows(v, w, h, size) {
  const rows = [], put = (b, x) => size == 2 ? b.u16(x) : b.u8(x);
  for (let y = 0; y < h; y++) {
    const r = v.subarray(y * w, y * w + w), b = new Bytes(); let x = 0, from = 0;
    const flush = to => { while (from < to) { const n = Math.min(128, to - from); b.u8(n - 1); for (let i = 0; i < n; i++) put(b, r[from + i]); from += n; } };
    while (x < w) { let n = 1; while (x + n < w && n < 129 && r[x + n] == r[x]) n++; if (n > 2 || n == 2 && x == from) { flush(x); b.u8(n + 126); put(b, r[x]); from = x + n; } x += n; }
    flush(w); rows.push(b);
  }
  const out = new Bytes(); let at = 3 * h; for (const r of rows) { out.u24(at); at += r.length; } for (const r of rows) out.add(r);
  return out.a;
}
function packBits(v, w, h, bits) { const row = Math.ceil(w * bits / 8), out = new Uint8Array(row * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) out[y * row + (x * bits >> 3)] |= v[y * w + x] << 8 - bits - (x * bits & 7); return out; }
// Pictures of one size, each as red, green, blue and opacity for every pixel. Finds the smallest format that keeps every colour
// the display can show. With o.shape only the opacity counts, and the colour is chosen in the sketch.
function packPictures(all, w, h, o = {}) {
  const n = w * h, len = l => l.reduce((s, f) => s + f.length, 0), tries = [];
  const add = (kind, packed, frames, palette) => tries.push({kind: PIXELS[kind], packed, frames, palette: palette || null, size: len(frames) + (palette ? palette.length : 0)});
  if (o.shape) {
    const levels = all.map(p => Uint8Array.from({length: n}, (_, i) => p[i * 4 + 3]));
    if (levels.every(l => l.every(v => v == 0 || v == 255))) { const one = levels.map(l => l.map(v => v ? 1 : 0)); add(4, false, one.map(l => packBits(l, w, h, 1))); add(2, true, levels.map(l => packRows(l, w, h, 1))); }
    else if (o.fine) { add(2, false, levels); add(2, true, levels.map(l => packRows(l, w, h, 1))); }
    else { const few = levels.map(l => l.map(v => Math.round(v / 17))); add(3, false, few.map(l => packBits(l, w, h, 4))); add(2, true, few.map(l => packRows(l.map(v => v * 17), w, h, 1))); }
  } else {
    const colors = new Map(), of = all.map(p => { const r = new Uint32Array(n); for (let i = 0; i < n; i++) { const k = i * 4, a = p[k + 3]; r[i] = a ? ((p[k] & 248) << 8 | (p[k + 1] & 252) << 3 | p[k + 2] >> 3) | a << 16 : 0; if (!colors.has(r[i])) colors.set(r[i], colors.size); } return r; });
    const solid = [...colors.keys()].every(c => c >> 16 == 255);
    if (colors.size <= 256) {
      const palette = new Bytes(); for (const c of colors.keys()) palette.u16(c & 65535).u8(c >> 16);
      const index = of.map(r => Uint8Array.from(r, c => colors.get(c)));
      add(5, false, index, palette.a); add(5, true, index.map(l => packRows(l, w, h, 1)), palette.a);
      if (colors.size <= 16) add(6, false, index.map(l => packBits(l, w, h, 4)), palette.a);
      if (colors.size <= 4) add(7, false, index.map(l => packBits(l, w, h, 2)), palette.a);
    }
    if (solid) { const v = of.map(r => Uint16Array.from(r, c => c & 65535)); add(0, true, v.map(l => packRows(l, w, h, 2))); add(0, false, v.map(l => new Uint8Array(new Uint16Array(l).buffer))); }
    else if (colors.size > 256) add(1, false, of.map(r => { const b = new Uint8Array(n * 3); r.forEach((c, i) => { b[i * 2] = c; b[i * 2 + 1] = c >> 8; b[n * 2 + i] = c >> 16; }); return b; }));
  }
  const fit = o.kind ? tries.filter(t => t.kind == o.kind && (o.packed == null || t.packed == o.packed)) : tries;
  if (!fit.length) throw new Error('This picture does not fit that format.');
  // Packed rows take a little longer to draw, so they have to be worth it.
  return fit.reduce((a, b) => b.size * (b.packed && !a.packed ? 1.25 : 1) < a.size * (a.packed && !b.packed ? 1.25 : 1) ? b : a);
}
// One picture becomes an Image, and more become a Film. frames: [{px, ms}].
function pictureC(name, frames, w, h, o = {}) {
  const seen = new Map(), kept = [], order = frames.map(f => { const k = f.px.join(); if (!seen.has(k)) { seen.set(k, kept.length); kept.push(f.px); } return seen.get(k); }), p = packPictures(kept, w, h, o), many = frames.length > 1;
  let s = p.palette ? bytesC(name + 'Colors', p.palette) : '';
  p.frames.forEach((f, i) => { s += bytesC(name + (many ? i : 'Data'), f); });
  const kind = 'epx::Pixels::' + p.kind + ', ' + p.packed, colors = p.palette ? name + 'Colors' : 'nullptr';
  if (many) s += `static const uint8_t* const ${name}Frames[] = {${order.map(i => name + i).join(', ')}};\nstatic const uint16_t ${name}Times[] = {${frames.map(f => Math.max(1, Math.min(65535, Math.round(f.ms)))).join(', ')}};\nstatic const epx::Film ${name} = {${w}, ${h}, ${kind}, ${Math.min(255, o.loops || 0)}, ${frames.length}, ${name}Frames, ${name}Times, ${colors}};\n`;
  else s += `static const epx::Image ${name} = {${w}, ${h}, ${kind}, ${name}Data, ${colors}};\n`;
  return {text: s, size: p.size, kind: p.kind};
}

/* ---------------- C++ ---------------- */
function bytesC(name, a, wide) { let s = `static const uint8_t ${name}[] EPX_ROM = {`, l = ''; for (const v of a) { const t = v + ','; if (l.length + t.length > (wide || 150)) { s += '\n' + l; l = ''; } l += t; } return s + '\n' + l.replace(/,$/, '') + '};\n'; }

const API = {Bytes, readFont, addArabic, ARABIC, RANGES, letters, packFont, packPixelFont, pathToLoops, packIcon, packMotion, packOutline, packRows, packPictures, pictureC, PIXELS, tidy, boxOf, bytesC};
if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.EpixoLib = API;
})(typeof self !== 'undefined' ? self : this);
