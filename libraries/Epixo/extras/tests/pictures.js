// Writes pictures in every format, with the colours they should have on the display, for pictures.cpp.
const E = require(process.argv[2]);
let seed = 7;
const next = n => { seed = (seed * 48271) % 2147483647; return seed % n; }, five = v => (v & 248 | v >> 5), six = v => (v & 252 | v >> 6);
const make = (w, h, colors, runs, alpha) => { const list = colors ? Array.from({length: colors}, () => [next(256), next(256), next(256), alpha ? next(256) : 255]) : null, p = new Uint8Array(w * h * 4); let c, left = 0; for (let i = 0; i < w * h; i++) { if (!left--) { c = list ? list[next(list.length)] : [next(256), next(256), next(256), alpha ? next(256) : 255]; left = runs ? next(runs) : 0; } p.set(c, i * 4); } return p; };
let out = '#include <Epixo.h>\n', table = '';
const add = (name, px, w, h, o) => {
  const c = E.pictureC(name, [{px, ms: 1}], w, h, o);
  if (o.kind && c.kind != o.kind) throw new Error(name);
  out += c.text + `static const uint32_t ${name}Want[] = {${Array.from({length: w * h}, (_, i) => { const [r, g, b, a] = px.subarray(i * 4, i * 4 + 4); return o.shape ? (o.fine || a == 0 || a == 255 ? a : Math.round(a / 17) * 17) * 65536 : a ? a * 65536 + ((r & 248) << 8 | (g & 252) << 3 | b >> 3) : 0; })}};\n`;
  table += `  {"${name}", &${name}, ${name}Want, ${!!o.shape}},\n`;
};
for (const [w, h] of [[37, 11], [300, 5], [1, 9], [8, 8]]) {
  const n = `s${w}x${h}`;
  add(n + 'Rgb', make(w, h, 0, 0), w, h, {kind: 'Rgb565', packed: false});
  add(n + 'RgbPacked', make(w, h, 0, 300), w, h, {kind: 'Rgb565', packed: true});
  if (w * h > 256) add(n + 'Alpha', make(w, h, 0, 0, true), w, h, {kind: 'Rgb565Alpha'});
  for (const [k, c] of [['Color8', 200], ['Color4', 16], ['Color2', 4]]) add(n + k, make(w, h, c, 3, true), w, h, {kind: k, packed: false});
  add(n + 'Color8Packed', make(w, h, 20, 200, true), w, h, {kind: 'Color8', packed: true});
  add(n + 'Shape8', make(w, h, 0, 2, true), w, h, {shape: true, fine: true, kind: 'Shape8', packed: false});
  add(n + 'Shape8Packed', make(w, h, 0, 200, true), w, h, {shape: true, fine: true, kind: 'Shape8', packed: true});
  add(n + 'Shape4', make(w, h, 0, 2, true), w, h, {shape: true, kind: 'Shape4'});
  const one = make(w, h, 0, 6, true); for (let i = 3; i < one.length; i += 4) one[i] = one[i] & 1 ? 255 : 0;
  add(n + 'Shape1', one, w, h, {shape: true, kind: 'Shape1'});
}
// The same picture packed and not, to draw at an angle.
const pairs = [];
for (const [kind, colors, shape] of [['Rgb565', 0, false], ['Color8', 40, false], ['Shape8', 0, true]]) { const px = make(90, 50, colors, 12, kind != 'Rgb565'); for (const packed of [true, false]) out += E.pictureC(kind + (packed ? 'Small' : 'Plain'), [{px, ms: 1}], 90, 50, {kind, packed, shape, fine: true}).text; pairs.push(`{&${kind}Small, &${kind}Plain}`); }
out += `static const epx::Image* const PAIRS[][2] = {${pairs.join(', ')}};\n`;
console.log(out + `struct Case { const char* name; const epx::Image* image; const uint32_t* want; bool shape; };\nstatic const Case CASES[] = {\n${table}};`);
