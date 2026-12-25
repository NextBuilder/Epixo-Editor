#!/usr/bin/env node
// Turns your own fonts, icons, pictures and animations into headers for the Epixo library. Needs Node 18 or newer, nothing else.
const fs = require('fs'), path = require('path'), zlib = require('zlib'), E = require('./epixo.js');
const HELP = `
node convert.js font Title.ttf                   a TrueType font, at every size
node convert.js icon bell.svg lamp.svg           icons, at every size and in every colour
node convert.js picture photo.png                a picture
node convert.js film walk-1.png walk-2.png       an animation from its frames

Options
  --name Title          the name to use in the sketch
  --out Title.h         where to save. Otherwise in the folder you are in
Fonts
  --letters basic       letter groups: ${Object.keys(E.RANGES).join(', ')}
  --also "€₹"           more letters
  --only "0-9 W%"       these letters and no others
  --from sketch.ino     only the letters in the texts of a sketch. Can be used more than once
  --grid 512            how fine the outlines are. 256 is smaller, 1024 is finer
Pictures and films
  --shape               keep only the shape, to draw in any colour
  --fine                256 levels of a shape instead of 16
  --kind Color8         choose a format: ${E.PIXELS.join(', ')}
  --ms 80               how long each frame stays
  --loops 0             how often the film plays. 0 is for ever
`;
const fail = m => { console.error(m); process.exit(1); };

function readPng(b) {
  if (b.readUInt32BE(0) != 0x89504E47) fail('Only PNG pictures can be read. Save it as a PNG first.');
  let at = 8, head, colors, clear; const parts = [];
  while (at < b.length) { const n = b.readUInt32BE(at), t = b.toString('latin1', at + 4, at + 8), d = b.subarray(at + 8, at + 8 + n); if (t == 'IHDR') head = d; else if (t == 'PLTE') colors = d; else if (t == 'tRNS') clear = d; else if (t == 'IDAT') parts.push(d); at += 12 + n; }
  const w = head.readUInt32BE(0), h = head.readUInt32BE(4), depth = head[8], type = head[9];
  if (head[12]) fail('Interlaced PNG pictures cannot be read. Save it without interlacing.');
  if (w * h > 4e6) fail('This picture is too big for a display.');
  const many = {0: 1, 2: 3, 3: 1, 4: 2, 6: 4}[type], step = Math.max(1, many * depth / 8), row = Math.ceil(w * many * depth / 8), raw = zlib.inflateSync(Buffer.concat(parts)), px = new Uint8Array(w * h * 4);
  let up = new Uint8Array(row);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (row + 1)], r = Uint8Array.from(raw.subarray(y * (row + 1) + 1, (y + 1) * (row + 1)));
    for (let i = 0; i < row; i++) { const a = i >= step ? r[i - step] : 0, u = up[i], c = i >= step ? up[i - step] : 0, p = a + u - c, pa = Math.abs(p - a), pb = Math.abs(p - u), pc = Math.abs(p - c); r[i] += [0, a, u, a + u >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? u : c][f]; }
    up = r;
    const get = i => depth == 8 ? r[i] : depth == 16 ? r[i * 2] : r[i * depth >> 3] >> 8 - depth - (i * depth & 7) & (1 << depth) - 1, full = depth < 8 ? 255 / ((1 << depth) - 1) : 1;
    // One colour can be marked as clear.
    const same = x => clear && [...Array(many)].every((_, k) => (depth == 16 ? r[(x * many + k) * 2] << 8 | r[(x * many + k) * 2 + 1] : get(x * many + k)) == (clear[k * 2] << 8 | clear[k * 2 + 1]));
    for (let x = 0; x < w; x++) { const k = (y * w + x) * 4, i = x * many; px.set(type == 3 ? [...colors.subarray(get(i) * 3, get(i) * 3 + 3), clear && get(i) < clear.length ? clear[get(i)] : 255] : type == 2 ? [get(i), get(i + 1), get(i + 2), same(x) ? 0 : 255] : type == 6 ? [get(i), get(i + 1), get(i + 2), get(i + 3)] : [get(i) * full, get(i) * full, get(i) * full, type == 4 ? get(i + 1) : same(x) ? 0 : 255], k); }
  }
  return {w, h, px};
}
// Every filled shape of a drawing as one path.
function readSvg(s) {
  const box = (s.match(/viewBox\s*=\s*["']([^"']+)/) || [])[1], size = box ? box.trim().split(/[\s,]+/).map(Number) : [0, 0, +(s.match(/<svg[^>]*\swidth\s*=\s*["']([\d.]+)/) || [])[1] || 24, 0], d = [];
  if (/<(?:g|path|rect|circle)[^>]*\stransform\s*=/.test(s)) console.error('Note: moved or turned parts are drawn where they started. Flatten the drawing first.');
  for (const [, tag, rest] of s.replace(/<defs[\s\S]*?<\/defs>/g, '').matchAll(/<(path|rect|circle|ellipse|polygon)\b([^>]*)>/g)) {
    const at = (n, or = 0) => { const m = rest.match(new RegExp('(?:^|\\s)' + n + '\\s*=\\s*["\']([^"\']*)')); return m ? m[1] : or; }, n = (k, or) => +at(k, or) || 0;
    if (at('fill') == 'none') { if (at('stroke')) console.error('Note: lines are left out. Turn them into outlines first.'); continue; }
    const round = (x, y, a, b) => `M${x - a},${y}a${a},${b},0,1,1,${2 * a},0a${a},${b},0,1,1,${-2 * a},0Z`;
    if (tag == 'path') d.push(at('d', '')); else if (tag == 'polygon') d.push('M' + at('points', '') + 'Z'); else if (tag == 'circle') d.push(round(n('cx'), n('cy'), n('r'), n('r'))); else if (tag == 'ellipse') d.push(round(n('cx'), n('cy'), n('rx'), n('ry')));
    else { const x = n('x'), y = n('y'), w = n('width'), h = n('height'), r = Math.min(n('rx', at('ry')), w / 2, h / 2); d.push(r ? `M${x + r},${y}h${w - 2 * r}a${r},${r},0,0,1,${r},${r}v${h - 2 * r}a${r},${r},0,0,1,${-r},${r}h${2 * r - w}a${r},${r},0,0,1,${-r},${-r}v${2 * r - h}a${r},${r},0,0,1,${r},${-r}Z` : `M${x},${y}h${w}v${h}h${-w}Z`); }
  }
  const k = 512 / Math.max(size[2], size[3] || 0), loops = d.flatMap(p => E.pathToLoops(p, .35 / k)).map(l => l.map(([x, y, on]) => [x - size[0], y - size[1], on]));
  if (!loops.length) fail('This drawing has no filled shapes.');
  return E.packOutline(E.tidy(loops, k, 0, 0), new E.Bytes().u8(1)).a;
}
// The letters in the texts between quotation marks.
function lettersOf(file) { return [...fs.readFileSync(file, 'utf8').replace(/\/\/.*|\/\*[\s\S]*?\*\/|#include.*/g, '').matchAll(/"((?:\\.|[^"\\\n])*)"/g)].map(m => m[1].replace(/\\u([0-9a-fA-F]{4})/g, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/\\./g, ' ')).join('') + ' .'; }
const nameOf = f => { const n = path.basename(f).replace(/\.\w+$/, '').replace(/(?:^|[^A-Za-z0-9]+)(\w)/g, (_, c) => c.toUpperCase()).replace(/[^A-Za-z0-9]/g, ''); return /^[A-Za-z]/.test(n) ? n : 'My' + n; };

const [what, ...rest] = process.argv.slice(2), files = [], o = {from: []};
for (let i = 0; i < rest.length; i++) { const a = rest[i]; if (!a.startsWith('--')) files.push(a); else if (['--shape', '--fine'].includes(a)) o[a.slice(2)] = true; else if (a == '--from') o.from.push(rest[++i]); else o[a.slice(2)] = rest[++i]; }
if (!['font', 'icon', 'picture', 'film'].includes(what) || !files.length) { console.log(HELP); process.exit(what ? 1 : 0); }
for (const f of [...files, ...o.from]) if (!fs.existsSync(f)) fail('There is no file called ' + f);
const name = o.name || nameOf(files[0]);
if (!/^[A-Za-z]\w*$/.test(name)) fail('A name starts with a letter and has only letters, digits and _.');
let text = `// Made with extras/tools/convert.js.\n#pragma once\n#include <Epixo.h>\n\n`, size = 0;
if (what == 'font') {
  const f = E.readFont(fs.readFileSync(files[0])); E.addArabic(f);
  const spans = s => s.replace(/(.)-(.)/gu, (_, a, b) => { let r = ''; for (let c = a.codePointAt(0); c <= b.codePointAt(0); c++) r += String.fromCodePoint(c); return r; });
  const p = E.packFont(f, {letters: E.letters(o.only || o.from.length ? [] : (o.letters || 'basic').split(','), (o.only ? spans(o.only) : '') + o.from.map(lettersOf).join('') + (o.also || '')), grid: +o.grid || 512});
  text += E.bytesC(name + 'Data', p.bytes) + `static const epx::Font ${name}(${name}Data);  // ${p.letters} letters\n`; size = p.bytes.length;
} else if (what == 'icon') {
  for (const f of files) { const n = files.length == 1 ? name : nameOf(f), b = readSvg(fs.readFileSync(f, 'utf8')); text += E.bytesC(n + 'Data', b) + `static const epx::Icon ${n}(${n}Data);\n`; size += b.length; }
} else {
  const all = files.map(f => readPng(fs.readFileSync(f))), {w, h} = all[0];
  if (all.some(p => p.w != w || p.h != h)) fail('The frames of a film all have the same size.');
  if (what == 'picture' && all.length > 1) fail('One picture at a time. For an animation, use: node convert.js film');
  if (o.kind && !E.PIXELS.includes(o.kind)) fail('The formats are ' + E.PIXELS.join(', '));
  const p = E.pictureC(name, all.map(f => ({px: f.px, ms: +o.ms || 80})), w, h, {shape: o.shape, fine: o.fine, kind: o.kind, loops: +o.loops || 0});
  text += p.text; size = p.size;
}
const out = o.out || name + '.h';
fs.writeFileSync(out, text);
console.log(`${out}: ${size} bytes on the chip`);
