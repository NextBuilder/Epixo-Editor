// Builds the font and icon headers of the library. Only needed when the collection itself changes:
//   node extras/tools/build-assets.js <folder with TrueType files> [fonts|icons]
// Font files are named family-subset-weight.ttf, as in the @fontsource packages.
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '../..'), editor = path.join(root, '../../apps/editor'), E = require('./epixo.js'), C = require(path.join(editor, 'core.js'));
const [from, only] = process.argv.slice(2), out = path.join(root, 'src/epixo');
const FONTS = {
  Inter: ['inter', [300, 400, 500, 600, 700, 800]], Roboto: ['roboto', [400, 500, 700]], RobotoCondensed: ['roboto-condensed', [400, 700]], Poppins: ['poppins', [400, 500, 600, 700]], Montserrat: ['montserrat', [400, 500, 600, 700]],
  Outfit: ['outfit', [300, 400, 500, 600, 700]], Manrope: ['manrope', [400, 600, 800]], Rubik: ['rubik', [400, 500, 700]], Nunito: ['nunito', [400, 600, 700, 800]], DMSans: ['dm-sans', [400, 500, 700]], SpaceGrotesk: ['space-grotesk', [400, 500, 700]],
  PlusJakartaSans: ['plus-jakarta-sans', [400, 600, 700, 800]], Geist: ['geist', [400, 500, 600, 700]], Lexend: ['lexend', [300, 400, 600]], Figtree: ['figtree', [400, 600, 700]], Urbanist: ['urbanist', [400, 600, 700]], Sora: ['sora', [400, 600]], Barlow: ['barlow', [400, 500, 600]],
  BarlowCondensed: ['barlow-condensed', [400, 500, 600, 700]], JetBrainsMono: ['jetbrains-mono', [400, 500, 700]], SpaceMono: ['space-mono', [400, 700]], Oxanium: ['oxanium', [400, 600, 700]], Orbitron: ['orbitron', [500, 600, 700]], Exo2: ['exo-2', [400, 600, 700]],
  Rajdhani: ['rajdhani', [500, 600, 700]], ChakraPetch: ['chakra-petch', [400, 600, 700]], BebasNeue: ['bebas-neue', [400]], Teko: ['teko', [400, 500, 600]],
  Exo2Italic: ['exo-2-italic', [600]], Oswald: ['oswald', [400, 500, 700]], Fraunces: ['fraunces', [400, 600]], InstrumentSerif: ['instrument-serif', [400]]
};
// More scripts, in files of their own: [header, font file, weights, subset files, letters]
const SCRIPTS = [
  ...[['Inter', 'inter', ['Latin', 'Greek', 'Cyrillic', 'Vietnamese'], [400, 600]], ['Roboto', 'roboto', ['Latin', 'Greek', 'Cyrillic', 'Vietnamese'], [400, 700]], ['Manrope', 'manrope', ['Latin', 'Greek', 'Cyrillic', 'Vietnamese'], [400, 600]], ['Rubik', 'rubik', ['Latin', 'Cyrillic', 'Hebrew'], [400, 700]], ['JetBrainsMono', 'jetbrains-mono', ['Latin', 'Greek', 'Cyrillic'], [400]]]
    .flatMap(([n, f, s, w]) => s.map(x => [n + x, f, w, {Latin: ['latin-ext'], Greek: ['greek'], Cyrillic: ['cyrillic', 'cyrillic-ext'], Vietnamese: ['vietnamese'], Hebrew: ['hebrew']}[x], x.toLowerCase()])),
  ['NotoSansHebrew', 'noto-sans-hebrew', [400, 600], ['hebrew'], 'hebrew'], ['Cairo', 'cairo', [400, 600], ['arabic'], 'arabic'], ['NotoSansThai', 'noto-sans-thai', [400, 600], ['thai'], 'thai']
];
const WEIGHT = {300: 'Light', 400: '', 500: 'Medium', 600: 'SemiBold', 700: 'Bold', 800: 'ExtraBold'};
const head = what => `// ${what}\n// Made by extras/tools/build-assets.js. Only what a sketch uses ends up on the chip.\n#pragma once\n`;
const sizes = {};
const save = (file, text) => { fs.mkdirSync(path.dirname(path.join(out, file)), {recursive: true}); fs.writeFileSync(path.join(out, file), text); };
const put = (name, bytes, note) => { sizes[name] = bytes.length; return (note ? `// ${note}\n` : '') + E.bytesC(name + 'Data', bytes, 240) + `static const Font ${name}(${name}Data);\n`; };
const load = f => { const t = E.readFont(fs.readFileSync(path.join(from, f + '.ttf'))); E.addArabic(t); return t; };
// Two files of one font, for scripts that are split over them.
const merge = list => list.length < 2 ? list[0] : {...list[0], map: new Map(list.flatMap((t, i) => [...t.map].map(([c, g]) => [c, g + i * 65536]))), width: g => list[g >> 16].width(g & 65535), outline: g => list[g >> 16].outline(g & 65535), kern: (a, b) => a >> 16 == b >> 16 ? list[a >> 16].kern(a & 65535, b & 65535) : 0};
// A plain list of outlines, such as faces.json.
const face = f => { const codes = Object.keys(f.glyphs).map(Number); return {upm: f.upm, map: new Map(codes.map((c, i) => [c, i + 1])), width: g => f.glyphs[codes[g - 1]][0], outline: g => f.glyphs[codes[g - 1]][1].map(l => l.map(([x, y, on]) => [x, -y, on])), kern: () => 0, up: f.up, down: f.down, gap: f.gap, cap: f.cap, small: f.small}; };

if (only != 'icons') {
  for (const [name, [file, weights]] of Object.entries(FONTS)) {
    let s = head(`${name}. SIL Open Font License 1.1, see extras/licenses.`) + '#include "../font.h"\n\nnamespace epx {\nnamespace font {\n';
    for (const w of weights) { const t = load(`${file}-latin-${w}`), n = name + WEIGHT[w]; s += put(n, E.packFont(t, {letters: E.letters(['basic'])}).bytes) + put(n + 'Digits', E.packFont(t, {letters: E.letters(['digits'])}).bytes); }
    save(`fonts/${name}.h`, s + '}  // namespace font\n}  // namespace epx\n');
  }
  for (const [name, file, weights, subsets, letters] of SCRIPTS) {
    let s = head(`${name}. SIL Open Font License 1.1, see extras/licenses.`) + '#include "../font.h"\n\nnamespace epx {\nnamespace font {\n';
    for (const w of weights) s += put(name + WEIGHT[w], E.packFont(merge(subsets.map(x => `${file}-${x}-${w}`).filter(x => fs.existsSync(path.join(from, x + '.ttf'))).map(load)), {letters: E.letters([letters])}).bytes);
    save(`fonts/${name}.h`, s + '}  // namespace font\n}  // namespace epx\n');
  }
  const faces = require('./faces.json');
  let s = head('Volt and Segment, the number faces of this library. They hold digits and the signs around them.') + '#include "../font.h"\n\nnamespace epx {\nnamespace font {\n';
  for (const n in faces) { const f = face(faces[n]); s += put(n, E.packFont(f, {letters: new Set(f.map.keys()), grid: 512}).bytes); }
  save('fonts/Numbers.h', s + '}  // namespace font\n}  // namespace epx\n');
  const px = JSON.parse(fs.readFileSync(path.join(editor, 'studio/fonts.json'), 'utf8'));
  s = head('Pixel fonts for small one-colour displays, from the public domain X11 misc-fixed fonts.') + '#include "../font.h"\n\nnamespace epx {\nnamespace font {\n';
  for (const k in px) for (const full of [false, true]) {
    const f = {h: px[k].high, up: px[k].base, cap: 0, small: 0, g: {}}, keep = E.letters(full ? ['basic', 'latin', 'greek', 'cyrillic'] : ['basic']);
    for (const c in px[k].g) {
      if (!keep.has(+c)) continue;
      const [a, x, y, w, h, hex] = px[k].g[c], stride = Math.ceil(w / 8), rows = Array.from({length: h}, (_, r) => Array.from({length: w}, (_, i) => parseInt(hex.substr((r * stride + (i >> 3)) * 2, 2), 16) >> 7 - (i & 7) & 1));
      let t = 0, b = h, l = 0, r = w; while (t < b && !rows[t].some(Boolean)) t++; while (b > t && !rows[b - 1].some(Boolean)) b--; while (l < r && !rows.some(q => q[l])) l++; while (r > l && !rows.some(q => q[r - 1])) r--;
      f.g[c] = {a, x: t < b ? x + l : 0, y: t < b ? -(y + h) + t : 0, w: t < b ? r - l : 0, h: b - t, bits: rows.slice(t, b).flatMap(q => q.slice(l, r))};
    }
    f.cap = -f.g[72].y; f.small = -f.g[120].y;
    const n = 'Pixel' + k.replace('x', 'x').replace('B', 'Bold');
    s += put(n + (full ? 'More' : ''), E.packPixelFont(f), full ? 'With Greek, Cyrillic and more Latin letters.' : px[k].n.replace('×', 'by') + '.');
  }
  save('fonts/Pixel.h', s + '}  // namespace font\n}  // namespace epx\n');
}
if (only != 'fonts') {
  const index = require(path.join(editor, 'icons/index.json')), name = n => n.replace(/(^|-)(\w)/g, (_, a, b) => b.toUpperCase()).replace(/^(\d)/, 'N$1');
  for (const [style, title] of [['line', 'Line'], ['bold', 'Bold'], ['solid', 'Solid']]) {
    const paths = require(path.join(editor, `icons/${style}.json`)), space = style == 'line' ? 'icon' : 'icon' + title;
    let s = head(`${index.length} icons, ${style == 'line' ? 'drawn with thin lines' : style == 'bold' ? 'drawn with thick lines, for small sizes' : 'filled'}. Phosphor Icons, MIT License, see extras/licenses.`) + `#include "../font.h"\n\nnamespace epx {\nnamespace ${space} {\n`, total = 0;
    index.forEach(([n, kind], i) => { if (kind == 'brands') return; const b = E.packIcon(paths[i], 256); total += b.length; s += `static const uint8_t ${name(n)}Data[] EPX_ROM = {${b}};\nstatic const Icon ${name(n)}(${name(n)}Data);\n`; });
    sizes[title] = total;
    save(`icons/${title}.h`, s + `}  // namespace ${space}\n}  // namespace epx\n`);
  }
  let s = head('77 icons that were drawn to move. Part of this library.') + '#include "../font.h"\n\nnamespace epx {\nnamespace moving {\n';
  for (const k in C.MOTIONS) { const m = C.MOTIONS[k], b = E.packMotion(m[2], m[4], C.START[k] || 0), n = {check: 'Check'}[k] || k[0].toUpperCase() + k.slice(1); sizes['moving ' + n] = b.length; s += `// ${m[0]}\n` + E.bytesC(n + 'Data', b, 240) + `static const MovingIcon ${n}(${n}Data);\n`; }
  save('icons/Moving.h', s + '}  // namespace moving\n}  // namespace epx\n');
}
console.log(JSON.stringify(sizes));
