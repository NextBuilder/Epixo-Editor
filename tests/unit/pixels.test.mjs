import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url), P = require("../../apps/editor/studio/pixels.js"), E = require("../../apps/editor/core.js"), fonts = require("../../apps/editor/studio/fonts.json");
const full = (w, h) => new Float32Array(w * h).fill(1), at = (px, w, x, y) => [...px.slice((y * w + x) * 4, (y * w + x) * 4 + 4)], count = m => m.reduce((a, v) => a + (v ? 1 : 0), 0);
const solid = (w, h, color) => P.paint(P.blankPx(w, h), w, h, full(w, h), { color });
const show = (m, w) => Array.from({ length: m.length / w }, (_, y) => [...m.slice(y * w, y * w + w)].map(v => (v ? "#" : ".")).join("")).join("\n");

test("a pencil line has no gaps and a brush keeps its shape", () => {
  assert.equal(show(P.stroke(new Float32Array(25), 5, 5, 0, 0, 4, 4), 5), "#....\n.#...\n..#..\n...#.\n....#");
  assert.equal(show(P.stroke(new Float32Array(25), 5, 5, 2, 2, 2, 2, { size: 3, tip: "square" }), 5), ".....\n.###.\n.###.\n.###.\n.....");
  assert.equal(count(P.stroke(new Float32Array(16), 4, 4, -5, -5, 9, 9)), 4, "a line that leaves the drawing stays safe");
});

test("shapes fill or outline exactly the pixels between two corners", () => {
  assert.equal(show(P.rectMask(6, 5, 1, 1, 4, 3), 6), "......\n.####.\n.#..#.\n.####.\n......");
  assert.equal(show(P.rectMask(6, 5, 4, 3, 1, 1, { fill: true }), 6), "......\n.####.\n.####.\n.####.\n......");
  const o = P.ellipseMask(9, 9, 0, 0, 8, 8, { fill: true }); assert.equal(o[4], 1); assert.equal(o[0], 0); assert.equal(count(o), count(P.mirrored(o, 9, 9, true, true)), "an oval is even on every side");
  const half = P.ellipseMask(9, 9, 0, 0, 8, 8, { fill: true, sweep: 180 }); assert.equal(half[4 * 9 + 7], 1); assert.equal(half[4 * 9 + 1], 0);
  assert.ok(count(P.polyMask(9, 9, [0, 8, 4, 0, 8, 8], { fill: true })) > 30);
});

test("fill stops at an edge, and can fill a colour everywhere", () => {
  let px = solid(7, 5, "#FFFFFF"); px = P.paint(px, 7, 5, P.stroke(new Float32Array(35), 7, 5, 3, 0, 3, 4), { color: "#000000" });
  assert.equal(count(P.floodMask(px, 7, 5, 0, 0)), 15); assert.equal(count(P.floodMask(px, 7, 5, 0, 0, 0, true)), 30);
});

test("painting respects opacity, a selection, patterns and the eraser", () => {
  const w = 4, h = 4, half = P.paint(solid(w, h, "#000000"), w, h, full(w, h), { color: "#FFFFFF", opacity: 50 }); assert.deepEqual(at(half, w, 0, 0), [128, 128, 128, 255]);
  const cut = P.paint(solid(w, h, "#000000"), w, h, full(w, h), { erase: true, clip: { x: 0, y: 0, w: 2, h: 4 } }); assert.equal(at(cut, w, 1, 0)[3], 0); assert.equal(at(cut, w, 2, 0)[3], 255);
  assert.equal(P.paint(P.blankPx(w, h), w, h, full(w, h), { pattern: "checker" }).filter((v, i) => i % 4 == 3 && v).length, 8);
  const fade = P.paint(P.blankPx(5, 1), 5, 1, full(5, 1), { color: "#000000", to: "#FF0000", line: [0, 0, 4, 0] }); assert.equal(fade[0], 0); assert.equal(fade[16], 255);
});

test("changes never touch the drawing they came from, so undo is safe", () => {
  const a = solid(3, 3, "#123456"), keep = [...a]; P.paint(a, 3, 3, full(3, 3), {}); P.adjust(a, { invert: true }); P.flip(a, 3, 3); P.over(a, solid(3, 3, "#FFFFFF")); P.reduce(a, 3, 3, ["#000000"]); assert.deepEqual([...a], keep);
  const d = P.fromFrames(3, 3, [{ px: a, ms: 100 }, { px: a, ms: 200 }]), shape = JSON.stringify(d); P.addFrame(d, 0, true); P.moveFrame(d, 0, 1); P.addLayer(d, 0); P.setTimes(d, 40); P.removeFrames(d, [0]); P.mergeDown(P.addLayer(d, 0), 1); assert.equal(JSON.stringify(d), shape);
});

test("frames can be added, copied, moved, reversed and played there and back", () => {
  const list = ["#000001", "#000002", "#000003"].map(c => ({ px: solid(1, 1, c), ms: 100 })), d = P.fromFrames(1, 1, list), ids = x => P.flatFrames(x).map(f => f.px[2]);
  assert.deepEqual(ids(P.addFrame(d, 0)), [1, 0, 2, 3]); assert.deepEqual(ids(P.addFrame(d, 0, true)), [1, 1, 2, 3]); assert.deepEqual(ids(P.moveFrame(d, 0, 2)), [2, 3, 1]);
  assert.deepEqual(ids(P.reverse(d)), [3, 2, 1]); assert.deepEqual(ids(P.pingPong(d)), [1, 2, 3, 2]); assert.deepEqual(ids(P.removeFrames(d, [0, 2])), [2]); assert.equal(P.removeFrames(d, [0, 1, 2]).frames.length, 1);
  assert.deepEqual(P.setTimes(d, 5, [1]).frames.map(f => f.ms), [100, 10, 100], "no frame is shorter than 10 ms");
});

test("layers stack, hide, fade and merge without changing the picture", () => {
  let d = P.fromFrames(2, 1, [{ px: solid(2, 1, "#FF0000"), ms: 100 }]); d = P.addLayer(d, 0); d.frames[0].cels[d.layers[1].id] = P.paint(P.blankPx(2, 1), 2, 1, Float32Array.from([1, 0]), { color: "#0000FF" });
  assert.deepEqual([...P.flatten(d, 0)], [0, 0, 255, 255, 255, 0, 0, 255]); d.layers[1].opacity = 50; const seen = [...P.flatten(d, 0)]; assert.deepEqual(seen.slice(0, 4), [128, 0, 128, 255]);
  const m = P.mergeDown(d, 1); assert.equal(m.layers.length, 1); assert.deepEqual([...P.flatten(m, 0)], seen); d.layers[1].hidden = true; assert.deepEqual([...P.flatten(d, 0)].slice(0, 4), [255, 0, 0, 255]);
});

test("cropping, turning and resizing keep what is inside", () => {
  let d = P.blank(4, 2); d.frames[0].cels[d.layers[0].id] = P.paint(P.blankPx(4, 2), 4, 2, Float32Array.from([1, 0, 0, 0, 0, 0, 0, 0]), { color: "#FF0000" });
  const t = P.turnDoc(d); assert.deepEqual([t.w, t.h], [2, 4]); assert.equal(at(P.flatten(t, 0), 2, 1, 0)[0], 255); assert.deepEqual([...P.flatten(P.turnDoc(t, true), 0)], [...P.flatten(d, 0)]);
  const big = P.cropDoc(d, -1, -1, 6, 4); assert.equal(at(P.flatten(big, 0), 6, 1, 1)[0], 255); assert.deepEqual(P.bounds([P.flatten(big, 0)], 6, 4), { x: 1, y: 1, w: 1, h: 1 });
  assert.equal(P.flatten(P.scaleDoc(d, 8, 4, true), 0).filter((v, i) => i % 4 == 3 && v).length, 4);
});

test("fewer colours use only the colours of the display", () => {
  const w = 16, h = 16, px = P.paint(P.blankPx(w, h), w, h, full(w, h), { color: "#000000", to: "#FFFFFF", line: [0, 0, 15, 0] });
  for (const kind of Object.keys(P.DITHERS)) for (const pal of ["mono", "e6", "grey4"]) { const ok = new Set(P.PALETTES[pal][1]), r = P.reduce(px, w, h, P.PALETTES[pal][1], kind); for (let i = 0; i < r.length; i += 4) assert.ok(ok.has(P.hex(r[i], r[i + 1], r[i + 2])), pal + kind); }
  const grey = P.reduce(solid(w, h, "#808080"), w, h, P.PALETTES.mono[1], "floyd"), white = grey.filter((v, i) => i % 4 == 0 && v).length; assert.ok(white > 100 && white < 156, "half grey is about half white");
  assert.equal(P.bestColours([px], 4).length, 4);
  for (const b of E.BOARDS) { const k = P.paletteFor(b); assert.ok(!k || P.PALETTES[k], b.id); }
});

test("a GIF comes back with the same pictures, times and repeats", () => {
  const w = 20, h = 12, colours = ["#FF0000", "#00FF00", "#0000FF"], frames = colours.map((c, i) => ({ ms: 40 * (i + 1), px: P.paint(P.blankPx(w, h), w, h, P.ellipseMask(w, h, i, i, i + 9, i + 8, { fill: true }), { color: c }) }));
  const g = P.readGIF(P.writeGIF(frames, w, h, 3)); assert.deepEqual([g.w, g.h, g.loops, g.frames.length], [w, h, 3, 3]); g.frames.forEach((f, i) => { assert.equal(f.ms, frames[i].ms); assert.deepEqual([...f.px], [...frames[i].px], "frame " + i); });
  assert.equal(P.readGIF(P.writeGIF(frames, w, h, 0)).loops, 0);
  let seed = 7; const noise = new Uint8ClampedArray(90 * 90 * 4).map((_, i) => (i % 4 == 3 ? 255 : ((seed = seed * 16807 % 2147483647) % 6) * 51)), n = P.readGIF(P.writeGIF([{ ms: 100, px: noise }], 90, 90)); assert.deepEqual([...n.frames[0].px], [...noise], "enough detail to fill the code table");
  assert.throws(() => P.readGIF(new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13])));
  const cut = P.writeGIF(frames, w, h); for (let i = 20; i < cut.length; i += 7) { try { P.readGIF(cut.slice(0, i)); } catch (e) { assert.ok(e instanceof Error); } }
});

test("numbers from a sketch become a picture again", () => {
  const n = P.readNumbers("// logo\nconst unsigned char logo [] PROGMEM = {\n0x80, 0x01, // row\n0b10000001 };"); assert.deepEqual(n[0], undefined, "too few numbers are left alone");
  const l = P.readNumbers("static const uint8_t a[] = {0x80, 0x01, 0xFF, 0x00}; const uint8_t b[] = {1,2,3,4};"); assert.equal(l.length, 2); assert.deepEqual(P.formatsFor(l[0], 8, 4), ["mono", "xbm"]);
  assert.equal(P.fromNumbers(l[0], 8, 4, "mono")[0], 255); assert.equal(P.fromNumbers(l[0], 8, 4, "xbm")[0], 0); assert.deepEqual(at(P.fromNumbers([0xF800, 0x001F, 0, 0xFFFF], 2, 2, "rgb565"), 2, 0, 0), [255, 0, 0, 255]);
  assert.deepEqual(P.readNumbers("bytearray(b'\\x00\\xffA\\n\\x10')")[0], [0, 255, 65, 10, 16]);
});

test("pixel fonts draw every letter, and a BDF font can be added", () => {
  for (const [k, f] of Object.entries(fonts)) { for (let c = 33; c < 127; c++) assert.ok(count(P.textMask(f, String.fromCharCode(c)).mask) > 0, k + String.fromCharCode(c)); const one = P.textMask(f, "Ag"), two = P.textMask(f, "Ag\nAg"); assert.equal(two.h, one.h * 2); assert.equal(count(two.mask), count(one.mask) * 2); }
  const f = P.readBDF("STARTFONT 2.1\nFONTBOUNDINGBOX 3 3 0 0\nFAMILY_NAME \"Mine\"\nFONT_ASCENT 3\nFONT_DESCENT 0\nSTARTCHAR A\nENCODING 65\nDWIDTH 4 0\nBBX 3 3 0 0\nBITMAP\n40\nA0\nE0\nENDCHAR\nENDFONT"); assert.equal(f.n, "Mine"); const m = P.textMask(f, "A"); assert.equal(show(m.mask, m.w), "...#....\n..#.#...\n..###...");
  assert.throws(() => P.readBDF("hello"));
});

test("a drawing's layers are kept safe when a project comes from someone else", () => {
  const src = E.pngURL(solid(4, 4, "#FF0000"), 4, 4), p = E.defaultProject(), w = E.mkW(p, "image", { w: 40, h: 40, image: { src } }); p.screens[0].widgets.push(w); const back = l => { w.layers = l; return E.cleanProject(JSON.parse(JSON.stringify(p))).screens[0].widgets.find(x => x.id == w.id).layers; };
  assert.deepEqual(back([{ name: "One", src, opacity: 40, hidden: true }, { name: "<b>Two", src }]), [{ name: "One", opacity: 40, hidden: true, locked: false, src }, { name: "b Two", opacity: 100, hidden: false, locked: false, src }]);
  assert.equal(back([{ name: "One", src }, { name: "Two", src: "https://evil.example/x.png" }]), undefined); assert.equal(back([{ src }, { src: src + "A".repeat(E.LAYERS_LIMIT) }]), undefined); assert.equal(back("x"), undefined);
});
