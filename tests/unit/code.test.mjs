import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url), P = require("../../apps/editor/studio/pixels.js"), C = require("../../apps/editor/studio/code.js"), E = require("../../apps/editor/core.js");
const w = 10, h = 3, dot = (x, color = "#FFFFFF") => { const m = new Float32Array(w * h); m[w + x] = 1; return P.paint(P.blankPx(w, h), w, h, m, { color }); };
const film = [{ ms: 50, px: dot(0) }, { ms: 80, px: dot(9) }, { ms: 50, px: dot(0) }], text = r => r.files.map(f => f.text || "").join("\n");

test("every library gets files, a way to use them and a safe name", () => {
  for (const t of Object.keys(C.TARGETS)) for (const frames of [film, film.slice(0, 1)]) for (const name of ["Logo", "9 <script>", "", "int", "Ünï"]) {
    const r = C.make(t, frames, w, h, { name }); assert.ok(r.files.length && r.use, t);
    for (const f of r.files) { assert.match(f.name, /^[a-z][a-z0-9_]*\.(h|c|py|bmp|yaml|gif|png)$/, t + f.name); assert.ok(f.text || f.bytes || f.png); assert.ok(!f.text || !/<script|undefined|NaN/.test(f.text), t); }
  }
});

test("bits are packed the way each library reads them", () => {
  assert.match(text(C.make("adafruit", film, w, h, { name: "a" })), /a_0\[\] PROGMEM = \{\n {2}0x00, 0x00, 0x80, 0x00, 0x00, 0x00\n/);
  assert.match(text(C.make("u8g2", film, w, h, { name: "a" })), /a_1\[\] PROGMEM = \{\n {2}0x00, 0x00, 0x00, 0x02, 0x00, 0x00\n/);
  assert.match(text(C.make("adafruit", film, w, h, { name: "a", invert: true })), /0xFF, 0xC0, 0x7F, 0xC0, 0xFF, 0xC0/);
});

test("frames that look the same are stored once, and keep their order and times", () => {
  const s = text(C.make("tft_espi", film, w, h, { name: "a", loops: 2 })); assert.ok(!s.includes("a_2[]")); assert.match(s, /a_order\[\] PROGMEM = \{0, 1, 0\}/); assert.match(s, /a_ms\[\] PROGMEM = \{50, 80, 50\}/); assert.match(s, /A_REPEAT 2/);
});

test("clear parts stay clear when asked, and take the background colour when not", () => {
  const one = [film[0]], keep = text(C.make("tft_espi", one, w, h, { name: "a", clear: true })), flat = text(C.make("tft_espi", one, w, h, { name: "a", back: "#FF0000" }));
  assert.match(keep, /A_CLEAR 0xF81F/); assert.ok(!flat.includes("CLEAR")); assert.ok(flat.includes("0xF800")); assert.match(text(C.make("adafruit16", one, w, h, { name: "a", clear: true })), /drawRGBBitmap\(x, y, d, m,/);
  const pink = [{ ms: 100, px: dot(0, "#FF00FF") }]; assert.match(text(C.make("lovyan", pink, w, h, { name: "a", clear: true })), /A_CLEAR 0xF81E/, "the clear colour is never one the picture uses");
});

test("e-paper code has one bitmap for each ink", () => {
  const px = P.over(P.over(P.paint(P.blankPx(w, h), w, h, new Float32Array(w * h).fill(1), { color: "#FFFFFF" }), dot(2, "#FF0000")), dot(5, "#000000")), s = text(C.make("gxepd2", [{ ms: 100, px }], w, h, { name: "a", inks: P.PALETTES.bwr[1], dither: "none" }));
  assert.ok(s.includes("GxEPD_RED") && s.includes("GxEPD_BLACK") && !s.includes("GxEPD_YELLOW"));
});

test("every board has a library that suits it", () => {
  const all = Object.fromEntries(E.BOARDS.map(b => [b.id, C.targetFor(b)])); assert.ok(Object.values(all).every(t => C.TARGETS[t]));
  for (const b of E.BOARDS) if (/paper/i.test(b.panel)) assert.equal(all[b.id], "gxepd2", b.id); assert.equal(all["generic-0-96-inch-oled"], "adafruit");
});
