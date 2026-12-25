import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url), L = require("../../apps/editor/studio/epixo.js"), root = new URL("../../libraries/Epixo/", import.meta.url), read = f => fs.readFileSync(new URL(f, root), "utf8");
const picture = (w, h, color) => { const px = new Uint8Array(w * h * 4); for (let i = 0; i < w * h; i++) px.set(color(i % w, Math.floor(i / w)), i * 4); return px; };

test("the library carries the same converter as the editor", () => {
  assert.equal(read("extras/tools/epixo.js"), fs.readFileSync(new URL("../../apps/editor/studio/epixo.js", import.meta.url), "utf8"), "copy apps/editor/studio/epixo.js to libraries/Epixo/extras/tools");
});

test("the library has one version number", () => {
  const v = read("src/Epixo.h").match(/EPIXO_VERSION "([\d.]+)"/)[1];
  assert.match(read("library.properties"), new RegExp(`^version=${v}$`, "m")); assert.equal(JSON.parse(read("library.json")).version, v); assert.ok(read("idf_component.yml").includes(`version: "${v}"`));
});

test("a picture gets the smallest format that keeps its colours", () => {
  const kind = (w, h, color, o) => { const p = L.packPictures([picture(w, h, color)], w, h, o); return p.kind + (p.packed ? " packed" : ""); };
  assert.equal(kind(40, 40, (x, y) => [(x * 37 + y * 11) % 3 * 100, 0, 0, 255]), "Color2");
  assert.equal(kind(40, 40, (x, y) => [((x * 7 + y * 13) % 12) * 20, 0, 0, 255]), "Color4");
  assert.equal(kind(200, 40, (x, y) => [((x >> 4) + y) % 20 * 12, 0, 0, 255]), "Color8 packed");
  assert.equal(kind(64, 64, (x, y) => [x * 40 & 255, y * 4, 128, 255]), "Rgb565");
  assert.equal(kind(64, 64, (x, y) => [x * 40 & 255, y * 4, 128, x * 4]), "Rgb565Alpha");
  assert.equal(kind(16, 16, (x, y) => [0, 0, 0, (x ^ y) & 1 ? 255 : 0], { shape: true }), "Shape1");
  assert.throws(() => L.packPictures([picture(64, 64, (x, y) => [x * 40 & 255, y * 4, x * 4, 255])], 64, 64, { kind: "Color8" }));
});

test("frames that look the same are stored once", () => {
  const a = picture(8, 8, () => [255, 0, 0, 255]), b = picture(8, 8, () => [0, 0, 255, 255]), { text } = L.pictureC("Walk", [{ px: a, ms: 50 }, { px: b, ms: 90 }, { px: a, ms: 50 }], 8, 8, { loops: 2 });
  assert.match(text, /WalkFrames\[\] = \{Walk0, Walk1, Walk0\}/); assert.match(text, /WalkTimes\[\] = \{50, 90, 50\}/); assert.ok(!text.includes("Walk2[]")); assert.match(text, /epx::Film Walk = \{8, 8, epx::Pixels::Color2, false, 2, 3,/);
});

test("icons keep their shape on the grid", () => {
  const box = d => L.boxOf(L.tidy(L.pathToLoops(d, .1), 512 / 24, 0, 0));
  assert.deepEqual(box("M4 4h16v16H4z"), [85, 85, 342, 342]);
  assert.equal(L.packIcon("M4 4h16v16H4z", 24)[0], 1); assert.equal(L.packIcon("M4 4h16v16H4z", 24)[1], 4);
});
