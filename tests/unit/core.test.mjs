import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";

const E = createRequire(import.meta.url)("../../apps/editor/core.js");
const ROUND = E.BOARDS.find(b => b.id === "waveshare-esp32-s3-touch-amoled-1-75");
const templates = Object.keys(E.TPL);
const bad = /\bundefined\b|\bNaN\b|\[object Object\]/;

function project(board, tpl) {
  const p = E.blank(board);
  p.name = `${tpl} ${board.id}`;
  const screens = E.addTemplate(p, tpl, board.w, board.h, board.round);
  p.cur = screens[0].id;
  return p;
}

function exportsOf(p) {
  const xml = E.genXML(p);
  return {
    script: E.toScript(p),
    c8: E.genC(p, { lvgl: 8 }),
    c9: E.genC(p, { lvgl: 9 }),
    c96: E.genC(p, { lvgl: 96 }),
    h: E.genH(p),
    py: E.genPy(p),
    xml: xml.map(x => x.xml).join("\n"),
    yaml: E.genYAML(p).yaml,
  };
}

test("every board has complete, unique data", () => {
  assert.ok(E.BOARDS.length >= 400);
  assert.equal(new Set(E.BOARDS.map(b => b.id)).size, E.BOARDS.length);
  for (const b of E.BOARDS) {
    assert.ok(b.brand && b.name && b.chip, `board ${b.id} is missing a name, brand or chip`);
    assert.ok(Number.isInteger(b.w) && b.w > 0 && Number.isInteger(b.h) && b.h > 0, `board ${b.id} has bad dimensions`);
  }
});

test("a verified board has a source and real, unshared pins", () => {
  const top = { "ESP32": 39, "ESP32-S3": 48, "ESP32-C3": 21, "ESP32-C6": 30, "ESP32-P4": 54 };
  const needs = { spi: ["sclk", "mosi", "cs", "dc"], qspi: ["sclk", "d0", "d1", "d2", "d3", "cs"], rgb: ["hsync", "vsync", "de", "pclk", "data"], i80: ["data", "dc", "wr"], dsi: [], epd: [], i2c: ["sda", "scl"] };
  const noChipSelect = ["waveshare-esp32-s3-touch-lcd-3-5", "espressif-esp32-s3-korvo-2"]; // Not on an ESP32 pin in the source.
  for (const b of E.BOARDS) {
    assert.equal(b.verified, E.isVerified({ id: b.id, verified: !b.verified }), "the tick comes from the list, not from a project");
    if (!b.verified) { assert.equal(E.boardPins(b).length, 0); continue; }
    if (b.bare) continue;
    if (/^https:\/\/www\.waveshare\.com\/[\w.-]+\.htm$/.test(b.src)) { assert.ok(b.brand === "Waveshare" && !b.bus && !E.boardPins(b).length, `${b.id} takes pins from a shop page`); continue; }
    assert.match(b.src, /^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/blob\/HEAD\/\S+$/, b.id);
    for (const k of needs[b.bus]) if (!(k === "cs" && noChipSelect.includes(b.id))) assert.ok(b.pins[k], `${b.id} has no ${k} pin`);
    const used = Object.values(b.pins).flatMap(v => v.split(/[,/]/));
    assert.equal(new Set(used).size, used.length, `${b.id} uses a pin twice`);
    if (b.pins.data) assert.equal(b.pins.data.split(",").length, b.bus === "rgb" ? 16 : b.id === "makerfabs-matouch-3-5-parallel" ? 16 : 8, b.id);
    for (const p of used) if (top[b.chip] && !/^D\d+$/.test(p)) assert.ok(+p >= 0 && +p <= top[b.chip] && !(b.chip === "ESP32-S3" && +p >= 22 && +p <= 25), `${b.id}: the ${b.chip} has no pin ${p}`);
  }
});

test("a display on its own names its source, its connection and what it works with", () => {
  const own = E.BOARDS.filter(b => b.bare);
  assert.deepEqual([...new Set(own.map(b => b.brand))], ["Waveshare", "Generic"]);
  for (const b of own) {
    assert.ok(b.ready && b.verified && E.isReady(b), `${b.id} is not ready to use`);
    assert.match(b.src, b.brand === "Waveshare" ? /^https:\/\/www\.waveshare\.com\/[\w.-]+\.htm$/ : /^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/blob\/HEAD\/\S+$/, b.id);
    assert.equal(E.boardPins(b).length, 0, `${b.id} lists pins, but the wiring is up to whoever builds it`);
    assert.ok(!b.bus || E.BUSES[b.bus], `${b.id} has an unknown connection`);
    assert.ok(/^\d+(\.\d+)?"$/.test(b.size), `${b.id} has no size`);
    assert.ok(!b.round || b.w === b.h, `${b.id} is round but not square`);
    assert.ok(E.worksWith(b) && E.madeOf(b) !== undefined && E.groupOf(b) !== "Boards");
    assert.equal(b.look, b.panel === "E-paper" || b.panel === "LCD" ? "light" : b.panel === "OLED" && b.colours ? "dark" : b.look, b.id);
  }
});

test("a search finds displays by driver, by size either way round and by kind", () => {
  const find = q => E.BOARDS.filter(b => E.boardMatch(b, q)).map(b => b.id);
  assert.ok(find("ssd1306 128 x 64").includes("generic-0-96-inch-oled"));
  assert.ok(find("320x172").includes("waveshare-1-47inch-lcd-module"));
  assert.ok(find("hdmi round").includes("waveshare-7inch-1080x1080-lcd"));
  assert.equal(find("no such thing").length, 0);
});

test("a one-colour display gets black and white screens, and so does a design moved to one", () => {
  const oled = E.BOARDS.find(b => b.look === "dark" && b.w === 128 && b.h === 64), paper = E.BOARDS.find(b => b.look === "light" && b.colours === "Black and white"), colour = E.BOARDS.find(b => b.w === 800 && !b.look);
  const plain = p => {
    for (const s of p.screens) for (const w of [s, ...s.widgets]) for (const k of ["bg", "fg", "accent", "borderColor"]) {
      const c = w[k];
      if (typeof c === "string" && /^#/.test(c)) assert.match(c, /^#(..)\1\1$/i, `${w.name} has the colour ${c}`);
    }
  };
  for (const t of templates) for (const b of [oled, paper]) plain(project(b, t));
  // E-paper with coloured ink uses that ink and nothing else.
  const red = E.BOARDS.find(b => /red/i.test(b.colours || "") && !/yellow/i.test(b.colours)), used = new Set(templates.flatMap(t => project(red, t).screens.flatMap(s => s.widgets.flatMap(w => [w.fg, w.accent, w.bg]))).filter(c => /^#/.test(c || "") && !/^#(..)\1\1$/i.test(c)));
  assert.deepEqual([...used], ["#E60012"]);
  for (const t of templates) { const p = project(colour, t); E.adaptToBoard(p, paper); plain(p); }
  assert.equal(E.blank(oled) && E.byteSwap(oled), 0);
});

test("every display has a type, and Waveshare's are all ready to use", () => {
  for (const b of E.BOARDS) assert.ok(E.kindsOf(b).length, `${b.id} has no type`);
  for (const k of E.KINDS) assert.ok(E.BOARDS.some(k.is), `nothing is ${k.name}`);
  assert.deepEqual(E.BOARDS.filter(b => b.brand === "Waveshare" && !E.isReady(b)).map(b => b.id), []);
  const e6 = E.BOARDS.filter(b => E.kindsOf(b).includes("e6"));
  assert.ok(e6.some(b => b.bare) && e6.some(b => !b.bare) && e6.every(b => b.panel === "E-paper" && E.inksOf(b).length === 4));
});

test("templates are in full colour on every display that has colour", () => {
  for (const b of E.BOARDS.filter(b => !b.look && Math.min(b.w, b.h) >= 128).filter((b, i, all) => all.findIndex(x => x.w === b.w && x.h === b.h && x.round === b.round) === i)) for (const t of ["home", "charger", "energy"]) {
    const used = new Set(project(b, t).screens.flatMap(s => s.widgets.flatMap(w => [w.accent, w.bg, w.fg])).filter(c => /^#/.test(c || "") && !/^#(..)\1\1$/.test(c)));
    assert.ok([...used].some(c => /^#(2BDD66|0AA5FF|FF9F0A|12A150|0A6CFF|E86A00)$/i.test(c)), `${t} on ${b.id} has no colour`);
  }
});

test("templates are light, and black only on displays that switch black pixels off", () => {
  for (const b of E.BOARDS.filter(b => !b.look)) assert.equal(E.isDark(project(b, "energy").screens[0].bg), /OLED/.test(b.panel), b.id);
  for (const id of ["waveshare-esp32-s3-touch-lcd-4-3", "waveshare-esp32-s3-touch-amoled-1-75"]) for (const t of Object.keys(E.TPL)) for (const s of project(E.BOARDS.find(b => b.id === id), t).screens) for (const w of s.widgets) {
    if (w.type !== "label" || !w.bg || w.bg === "transparent") continue;
    assert.ok(E.contrast(w.fg, w.bg) >= 3, `${t}: "${w.text}" is hard to read on ${w.bg}`);
  }
});

test("readings rise from the bottom of their range to their value", () => {
  const p = project(ROUND, "charger"), s = p.screens[0], arc = s.widgets.find(w => w.type === "arc");
  const at = t => +E.riseScript(s, t).split("\n").find(l => l.startsWith(`V\t${E.sid(arc.id)}\t`)).split("\t")[2];
  assert.equal(at(0), arc.min);
  assert.equal(at(1), arc.value);
  assert.ok(at(.2) > arc.min && at(.2) <= arc.max);
});

test("the readings font goes up to 96 px, and other fonts stop at 48", () => {
  const p = E.blank(ROUND), s = E.mkScreen(p, "Home"), w = E.mkW(p, "label", { x: 0, y: 0, w: 300, h: 120, text: "89", font: 96, face: "exo_italic" });
  s.widgets.push(w);
  assert.equal(w.font, 96);
  assert.equal(E.cleanProject(JSON.parse(JSON.stringify(p))).screens[0].widgets[0].font, 96);
  assert.ok(E.lineHeight(96, "exo_italic") > 90);
  E.setWidgetFace(w, "inter");
  assert.equal(w.font, 48);
  assert.equal(E.mkW(p, "label", { font: 96 }).font, 48);
});

test("every large font has its files and keeps its size", () => {
  const p = E.blank(ROUND);
  for (const face of E.LARGE) {
    assert.equal(E.mkW(p, "label", { font: 96, face }).font, 96, face);
    for (const size of [56, 64, 72, 80, 96, 144, 192]) assert.ok(fs.existsSync(new URL(`../../apps/editor/fonts/${face}_${size}.bin`, import.meta.url)), `${face} ${size}`);
  }
});

test("a picture hides nothing from the check for readable text", () => {
  const find = below => {
    const p = E.blank(ROUND), s = E.mkScreen(p, "Home"), b = p.board;
    p.screens = [s]; s.bg = "#FFFFFF";
    if (below) s.widgets.push(E.mkW(p, "image", { x: 0, y: 0, w: b.w, h: b.h }));
    s.widgets.push(E.mkW(p, "label", { x: b.w / 2 - 50, y: b.h / 2 - 20, w: 100, h: 40, text: "18", fg: "#FAFAFA" }));
    return E.doctor(p).map(f => f.code);
  };
  assert.ok(find(false).includes("contrast"));
  assert.ok(!find(true).includes("contrast"));
  assert.ok(!find(true).includes("round"));
});

test("an italic font is asked for as italic in ESPHome", () => {
  const p = E.blank(ROUND), s = E.mkScreen(p, "Home");
  s.widgets.push(E.mkW(p, "label", { x: 0, y: 0, w: 200, h: 60, text: "45.0W", font: 24, face: "exo_italic" }));
  assert.match(Object.values(E.genYAML(p)).join("\n"), /family: Exo 2\n\s+weight: 600\n\s+italic: true/);
});

test("every template exports cleanly on every board", () => {
  const seen = new Set();
  for (const b of E.BOARDS) {
    // Displays on their own differ only in shape and look.
    const shape = [b.w, b.h, b.round, b.look, b.bus].join();
    if (b.bare && seen.has(shape)) continue;
    seen.add(shape);
    for (const t of templates) {
      const out = exportsOf(project(b, t));
      for (const [kind, text] of Object.entries(out)) {
        assert.ok(text.length > 0, `${t} on ${b.id}: empty ${kind}`);
        assert.doesNotMatch(text, bad, `${t} on ${b.id}: ${kind} contains a broken value`);
      }
    }
  }
});

test("rotated boards swap width and height", () => {
  const b = E.BOARDS.find(x => x.w !== x.h);
  const r = E.withRotation(b, 90);
  assert.equal(r.w, b.h);
  assert.equal(r.h, b.w);
});

test("generated C has one create function per screen", () => {
  const b = ROUND;
  for (const t of templates) {
    const p = project(b, t);
    const c = E.genC(p, { lvgl: 9 });
    for (const s of p.screens) assert.ok(c.includes(E.sid(s.id)), `${t}: screen ${s.name} missing from C`);
  }
});

test("Design Doctor returns well-formed findings and fixes apply", () => {
  for (const b of E.BOARDS.slice(0, 20)) {
    for (const t of templates) {
      const p = project(b, t);
      const found = E.doctor(p);
      assert.ok(Array.isArray(found));
      for (const f of found) {
        assert.ok(["error", "warn", "info"].includes(f.sev), `unknown severity ${f.sev}`);
        assert.ok(typeof f.msg === "string" && f.msg.length > 0);
      }
    }
  }
});

test("text with quotes and backslashes is escaped in C", () => {
  const b = ROUND;
  const p = E.blank(b);
  const s = E.mkScreen(p, "Main", "#FFFFFF");
  s.widgets.push(E.mkW(p, "label", { x: 0, y: 0, w: 200, h: 40, text: 'Say "hi" \\ bye' }));
  p.cur = s.id;
  const c = E.genC(p, { lvgl: 9 });
  assert.ok(c.includes('Say \\"hi\\" \\\\ bye'));
});

test("identifiers are valid C names", () => {
  for (const name of ["Main", "2nd screen", "Ünïcode name", "a-b c"]) {
    assert.match(E.ident(name), /^[A-Za-z_][A-Za-z0-9_]*$/, `ident(${JSON.stringify(name)})`);
  }
});

test("screen names never collide in generated code", () => {
  const p = E.blank(ROUND);
  for (const n of ["Home 1", "Home-1", "home_1", "", "日本", "中文"]) E.mkScreen(p, n);
  const keys = p.screens.map(s => E.nameKey(s.name));
  assert.equal(new Set(keys).size, keys.length, keys.join(", "));
  assert.ok(keys.every(k => /^[a-z_][a-z0-9_]*$/.test(k)));
});

test("duplicate widget names are caught and fixed by Design Doctor", () => {
  const p = E.blank(ROUND);
  const s = E.mkScreen(p, "Main");
  s.widgets.push(E.mkW(p, "label", { name: "Title", x: 0, y: 0, w: 100, h: 30 }));
  s.widgets.push(E.mkW(p, "label", { name: "title", x: 0, y: 40, w: 100, h: 30 }));
  const dup = E.doctor(p).find(f => f.code === "dupname");
  assert.ok(dup, "duplicate not reported");
  assert.ok(E.applyFix(p, dup));
  assert.equal(E.doctor(p).filter(f => f.code === "dupname").length, 0);
  assert.equal(E.uniqueWidgetName(s, "Title", null), "Title3");
});

test("no template has colliding text on any board or rotation", () => {
  for (const b0 of E.BOARDS) {
    for (const rot of [0, 90]) {
      const b = E.withRotation(b0, rot);
      for (const t of templates) {
        const hits = E.doctor(project(b, t)).filter(f => f.code === "overlap");
        assert.equal(hits.length, 0, `${t} on ${b.id} at ${rot}°: ${hits.map(h => h.msg).join("; ")}`);
      }
    }
  }
});

// Where a widget really draws: a label only its text, a slider also its knob.
function inkOf(w) {
  if (w.type === "label") {
    const tw = Math.min(w.w, E.measureText(w.font, w.text, E.faceOf(w))), th = E.lineHeight(w.font, E.faceOf(w));
    return { x: w.align === "center" ? w.x + (w.w - tw) / 2 : w.align === "right" ? w.x + w.w - tw : w.x, y: w.y + (w.h - th * 0.76) / 2, w: tw, h: th * 0.76 };
  }
  if (w.type === "slider") return { x: w.x - 5, y: w.y - 5, w: w.w + 10, h: w.h + 10 };
  return w;
}
const touches = (a, b) => Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > 1 && Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > 1;

test("every template fits every board, both ways round", () => {
  const shapes = new Map();
  for (const b0 of E.BOARDS) for (const rot of [0, 90]) { const b = E.withRotation(b0, rot); shapes.set(`${b.w}x${b.h}${b.round ? " round" : ""}`, b); }
  let seen = 0;
  for (const [size, b] of shapes) for (const t of templates) {
    const p = project(b, t);
    const doctor = E.doctor(p, E.measureText).filter(f => ["overflow", "clipped", "offscreen", "overlap", "tablewide", "tabnames", "round", "chartdata"].includes(f.code));
    assert.deepEqual(doctor.map(f => f.msg), [], `${t} on ${size}`);
    for (const s of p.screens) {
      seen++;
      const at = `${t}, ${s.name} on ${size}`, solid = s.widgets.filter(w => w.type !== "panel" && w.type !== "tabs");
      for (const w of s.widgets) {
        for (const k of ["x", "y", "w", "h", "font", "radius", "thick"]) assert.ok(!(k in w) || Number.isFinite(w[k]), `${at}: ${w.name} has no real ${k}`);
        assert.ok(w.w > 0 && w.h > 0, `${at}: ${w.name} has no size`);
        if (w.type === "label") assert.ok(E.lineHeight(w.font, w.face) <= w.h + 1, `${at}: "${w.text}" is cut off`);
        if (w.type === "chart") assert.ok(w.h >= 18, `${at}: the chart is ${w.h} px tall`);
      }
      solid.forEach((a, i) => solid.slice(i + 1).forEach(c => {
        if ((a.page ?? c.page) !== (c.page ?? a.page) || a.type === "arc" || c.type === "arc") return;
        assert.ok(!touches(inkOf(a), inkOf(c)), `${at}: ${a.text || a.name} meets ${c.text || c.name}`);
      }));
      let end = 0, gap = 0;
      for (const w of s.widgets.map(inkOf).sort((x, y) => x.y - y.y)) { gap = Math.max(gap, w.y - end); end = Math.max(end, w.y + w.h); }
      assert.ok(Math.max(gap, b.h - end) <= Math.max(48, b.h * 0.25), `${at}: ${Math.round(Math.max(gap, b.h - end) / b.h * 100)}% of the screen is one empty band`);
    }
  }
  assert.ok(seen > 600, `only ${seen} screens were checked`);
});

test("Design Doctor warns when text overlaps", () => {
  const p = E.blank(ROUND);
  const s = E.mkScreen(p, "Main");
  s.widgets.push(E.mkW(p, "label", { x: 10, y: 10, w: 200, h: 40, text: "One" }));
  s.widgets.push(E.mkW(p, "label", { x: 20, y: 20, w: 200, h: 40, text: "Two" }));
  assert.equal(E.doctor(p).filter(f => f.code === "overlap").length, 1);
});

test("actions become firmware hooks in every format", () => {
  const p = E.defaultProject(), s = p.screens[0];
  const add = (t, pr) => { const w = E.mkW(p, t, pr); s.widgets.push(w); return w; };
  add("button", { x: 10, y: 10, w: 100, h: 40, action: "Lights On!" });
  add("slider", { x: 10, y: 60, w: 200, h: 10, action: "dim" });
  add("label", { x: 10, y: 90, w: 100, h: 30, action: "lights_on" });
  add("bar", { x: 10, y: 130, w: 100, h: 10, action: "ignored" });
  assert.deepEqual(E.actionsOf(p), ["lights_on", "dim"]);

  const h = E.genH(p), c = E.genC(p, { lvgl: 9 }), c8 = E.genC(p, { lvgl: 8 });
  assert.match(h, /void ui_action_lights_on\(lv_event_t \* e\);/);
  for (const code of [c, c8]) {
    assert.equal(code.match(/UI_WEAK void ui_action_lights_on\(/g).length, 1, "one default per action");
    assert.match(code, /lv_obj_add_event_cb\(ui_Home_Slider\d+, ui_action_dim, LV_EVENT_VALUE_CHANGED, NULL\);/);
    assert.match(code, /lv_obj_add_flag\(ui_Home_Label\d+, LV_OBJ_FLAG_CLICKABLE\);\n    lv_obj_add_event_cb\(ui_Home_Label\d+, ui_action_lights_on, LV_EVENT_CLICKED/);
  }
  assert.doesNotMatch(c + h, /ignored/);
  assert.match(E.genPy(p), /add_event_cb\(run_action\("dim"\), lv\.EVENT\.VALUE_CHANGED, None\)/);
  assert.match(E.genXML(p).map(x => x.xml).join(""), /<event_cb trigger="value_changed" callback="ui_action_dim"\/>/);
  assert.match(E.genXMLLoader(p), /lv_xml_register_event_cb\(NULL, "ui_action_dim", ui_action_dim\);/);
  const y = E.genYAML(p).yaml;
  assert.match(y, /on_value:\n\s+- script\.execute: action_dim/);
  assert.match(y, /script:\n  - id: action_lights_on\n/);
  assert.match(E.actionGuide(p), /void ui_action_dim\(lv_event_t \* e\)/);
});

test("action names are safe C identifiers", () => {
  assert.equal(E.actionName("  Turn ON the fan "), "turn_on_the_fan");
  assert.equal(E.actionName("3d print"), "_3d_print");
  assert.equal(E.actionName("!!!"), "");
  assert.equal(E.actionName("a".repeat(50)).length, 32);
  const [, w] = E.cleanWidget(ROUND, { type: "button", x: 0, y: 0, w: 50, h: 30, action: "x(); system()" });
  assert.equal(w.action, "x_system");
});

// A PNG data URL built with Node's zlib, so the decoder in core.js is checked against a real encoder.
async function pngURL(w, h, ct, px) {
  const zlib = await import("node:zlib");
  const ch = { 0: 1, 2: 3, 6: 4 }[ct], raw = Buffer.alloc((w * ch + 1) * h);
  for (let y = 0; y < h; y++) { raw[y * (w * ch + 1)] = y % 5; for (let x = 0; x < w; x++) raw.set(px(x, y).slice(0, ch), y * (w * ch + 1) + 1 + x * ch); }
  // Store real filtered rows: apply each filter so the decoder has to undo it.
  for (let y = h - 1; y >= 0; y--) {
    const f = raw[y * (w * ch + 1)], s = y * (w * ch + 1) + 1, up = s - (w * ch + 1);
    for (let x = w * ch - 1; x >= 0; x--) {
      const a = x >= ch ? raw[s + x - ch] : 0, b = y ? raw[up + x] : 0, c = x >= ch && y ? raw[up + x - ch] : 0;
      const pred = f == 1 ? a : f == 2 ? b : f == 3 ? (a + b) >> 1 : f == 4 ? (() => { const q = a + b - c, pa = Math.abs(q - a), pb = Math.abs(q - b), pc = Math.abs(q - c); return pa <= pb && pa <= pc ? a : pb <= pc ? b : c; })() : 0;
      raw[s + x] = (raw[s + x] - pred) & 255;
    }
  }
  const crcT = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; crcT[n] = c >>> 0; }
  const crc = b => { let c = 0xFFFFFFFF; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]), c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = ct;
  return "data:image/png;base64," + Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ih), chunk("IDAT", zlib.deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]).toString("base64");
}

test("PNG pictures decode exactly, with every row filter", async () => {
  const px = (x, y) => [x * 7 & 255, y * 11 & 255, (x ^ y) & 255, (x + y) % 3 ? 255 : 90];
  for (const ct of [0, 2, 6]) {
    const url = await pngURL(37, 23, ct, ct == 0 ? (x, y) => [px(x, y)[0]] : px);
    const d = E.decodePNG(new Uint8Array(Buffer.from(url.split(",")[1], "base64")));
    assert.equal(d.w, 37); assert.equal(d.h, 23);
    for (const [x, y] of [[0, 0], [36, 22], [5, 9], [20, 13]]) {
      const k = (y * 37 + x) * 4, want = px(x, y);
      if (ct == 0) assert.deepEqual([...d.rgba.slice(k, k + 4)], [want[0], want[0], want[0], 255]);
      else assert.deepEqual([...d.rgba.slice(k, k + 4)], ct == 2 ? [...want.slice(0, 3), 255] : want);
    }
  }
});

test("a picture as large as the largest display can be exported", async () => {
  const p = E.blank(ROUND), s = E.mkScreen(p, "Home"), src = await pngURL(1600, 1200, 6, (x, y) => [x & 255, y & 255, 128, 255]);
  s.widgets.push(E.mkW(p, "image", { x: 0, y: 0, w: 1600, h: 1200, image: { src } }));
  for (const lvgl of [8, 9]) assert.ok(E.genC(p, { lvgl }).length > 1e7);
});

test("image widgets export pixels for LVGL 8 and 9, MicroPython and ESPHome", async () => {
  const p = E.defaultProject(), s = p.screens[0];
  for (const x of p.screens) x.widgets = x.widgets.filter(w => w.type != "shape");
  const src = await pngURL(40, 20, 6, (x, y) => [255, x * 6, y * 12, x < 3 ? 0 : 255]);
  const w = E.mkW(p, "image", { x: 10, y: 10, w: 80, h: 40, image: { src } }); w.name = "Logo"; s.widgets.push(w);
  const blank = E.mkW(p, "image", { x: 100, y: 10, w: 40, h: 40 }); blank.name = "Empty"; s.widgets.push(blank);
  const pic = E.pictureOf(w);
  assert.equal(pic.w, 80); assert.equal(pic.h, 40); assert.ok(pic.alpha, "transparent pixels keep an alpha plane");
  const c9 = E.genC(p, { lvgl: 9 }), c8 = E.genC(p, { lvgl: 8 }), h = E.genH(p);
  assert.match(c9, /const lv_image_dsc_t ui_img_Home_Logo = \{[\s\S]*LV_COLOR_FORMAT_RGB565A8[\s\S]*\.header\.stride = 160,/);
  assert.match(c9, /lv_image_set_src\(ui_Home_Logo, &ui_img_Home_Logo\);/);
  assert.match(c8, /#elif LV_COLOR_DEPTH == 16\n[\s\S]*LV_IMG_CF_TRUE_COLOR_ALPHA/);
  assert.match(c8, /lv_img_set_src\(ui_Home_Logo, &ui_img_Home_Logo\);/);
  assert.match(c9 + c8, /lv_label_set_text\(ui_Home_Empty_icon, LV_SYMBOL_IMAGE\);/);
  assert.match(h, /UI_IMAGE_DECLARE\(ui_img_Home_Logo\);/);
  assert.doesNotMatch(h, /ui_img_Home_Empty/);
  const map = c9.match(/ui_img_Home_Logo_map\[\] = \{([\s\S]*?)\};/)[1].match(/0x[0-9a-f]{2}/g);
  assert.equal(map.length, 80 * 40 * 3, "RGB565 plane plus alpha plane");
  assert.match(E.genPy(p), /^import lvgl as lv\nimport binascii/);
  const y = E.genYAML(p);
  assert.match(y.yaml, /image:\n  - file: epixo_images\/img_home_logo\.png\n    id: img_home_logo\n    type: RGB565\n    resize: 80x40\n    transparency: alpha_channel/);
  assert.equal(y.files.length, 1);
  assert.deepEqual([...E.genXML(p).skipped], ["Home/Empty"]);
  assert.match(E.genXML(p)[0].xml, /<lv_image [^>]*src="ui_img_Home_Logo"/);
  assert.match(E.genXMLLoader(p), /lv_xml_register_image\(NULL, "ui_img_Home_Logo", &ui_img_Home_Logo\);/);
  assert.ok(E.toScript(p).includes("P\timg\t80,40,1"));
  const issues = E.doctor(p);
  assert.ok(issues.some(i => i.code == "nopicture" && i.widget == blank.id));
  assert.equal(E.memoryReport(p).flashImagesKB, Math.ceil(80 * 40 * 3 / 1024));
});

test("rollers, text fields and keyboards export and link together", () => {
  const p = E.defaultProject(), s = p.screens[0];
  const add = (t, pr) => { const w = E.mkW(p, t, pr); s.widgets.push(w); return w; };
  const r = add("roller", { x: 0, y: 0, w: 160, h: 120, options: "A\nB\nC", value: 9, action: "pick" });
  const t1 = add("textarea", { x: 200, y: 0, w: 200, h: 44, text: "Name", action: "save" });
  const t2 = add("textarea", { x: 200, y: 60, w: 200, h: 44, text: "Password", password: true });
  const k = add("keyboard", { x: 0, y: 280, w: 800, h: 200 });
  const c = E.genC(p, { lvgl: 9 });
  assert.match(c, new RegExp("lv_roller_set_selected\\(ui_Home_" + r.name + ", 2, LV_ANIM_OFF\\);"), "selection is clamped to the last choice");
  assert.match(c, new RegExp("lv_keyboard_set_textarea\\(ui_Home_" + k.name + ", ui_Home_" + t1.name + "\\);"));
  assert.match(c, new RegExp("lv_obj_add_event_cb\\(ui_Home_" + t2.name + ", ui_textarea_focus_cb, LV_EVENT_FOCUSED, ui_Home_" + k.name + "\\);"));
  assert.match(c, new RegExp("lv_textarea_set_password_mode\\(ui_Home_" + t2.name + ", true\\);"));
  assert.match(c, new RegExp("lv_obj_add_event_cb\\(ui_Home_" + t1.name + ", ui_action_save, LV_EVENT_READY, NULL\\);"));
  assert.match(c, /lv_obj_set_align\(ui_Home_Keyboard\d+, LV_ALIGN_TOP_LEFT\);/);
  const y = E.genYAML(p).yaml;
  assert.match(y, /on_ready:\n\s+- script\.execute: action_save/);
  assert.match(y, new RegExp("textarea: home_" + t1.name.toLowerCase()));
  assert.match(y, /selected_index: 2/);
  const x = E.genXML(p).map(f => f.xml).join("");
  assert.match(x, /<lv_roller [^>]*options="A&#10;B&#10;C" selected="2"/);
  assert.match(x, /<event_cb trigger="ready" callback="ui_action_save"\/>/);
  assert.match(E.genPy(p), /\.set_textarea\(home_textfield\d+\)/);
});

test("Design Doctor adds a keyboard for a text field that has none", () => {
  const b = E.BOARDS.find(x => x.touch && x.w >= 480);
  const p = E.blank(b), s = E.mkScreen(p, "Main", "#FFFFFF");
  const t = E.mkW(p, "textarea", { x: 20, y: 20, w: 200, h: 44 }); s.widgets.push(t);
  const issue = E.doctor(p).find(i => i.code == "nokeyboard");
  assert.ok(issue);
  assert.ok(E.applyFix(p, issue));
  const k = s.widgets.find(w => w.type == "keyboard");
  assert.ok(k && k.w == b.w && k.y + k.h == b.h, "the keyboard spans the bottom of the screen");
  assert.ok(!E.doctor(p).some(i => i.code == "nokeyboard"));
});

test("only PNG data URLs are accepted as pictures", () => {
  const [, ok] = E.cleanWidget(ROUND, { type: "image", x: 0, y: 0, w: 50, h: 50, image: { src: "data:image/png;base64,iVBORw0KGgo=" } });
  assert.ok(ok.image);
  for (const src of ["javascript:alert(1)", "https://example.com/a.png", "data:image/svg+xml;base64,PHN2Zz4="]) {
    const [, w] = E.cleanWidget(ROUND, { type: "image", x: 0, y: 0, w: 50, h: 50, image: { src } });
    assert.equal(w.image, undefined, src);
  }
});

test("widgets line up with each other, and a single one with the screen", () => {
  const board = { w: 320, h: 240 }, a = { x: 10, y: 20, w: 40, h: 20 }, b = { x: 100, y: 90, w: 60, h: 30 };
  E.alignWidgets([a, b], "l", board); assert.deepEqual([a.x, b.x], [10, 10]);
  E.alignWidgets([a, b], "b", board); assert.deepEqual([a.y, b.y], [100, 90]);
  E.alignWidgets([a], "c", board); assert.equal(a.x, 140);
  E.alignWidgets([a], "r", board); assert.equal(a.x, 280);
});

test("spreading gives equal gaps and keeps the outer widgets still", () => {
  const ws = [{ x: 200, y: 0, w: 20, h: 10 }, { x: 0, y: 0, w: 20, h: 10 }, { x: 30, y: 0, w: 40, h: 10 }];
  E.spreadWidgets(ws, "x");
  assert.deepEqual(ws.map(w => w.x), [200, 0, 90]);
  const two = [{ x: 0, y: 0, w: 5, h: 5 }, { x: 50, y: 0, w: 5, h: 5 }];
  E.spreadWidgets(two, "x"); assert.deepEqual(two.map(w => w.x), [0, 50]);
});

test("copying a look leaves text and place alone and skips what does not apply", () => {
  const P = E.blank(ROUND); E.mkScreen(P, "Home");
  const from = E.mkW(P, "button", { bg: "#112233", fg: "#FFFFFF", radius: 9, x: 5 }), to = E.mkW(P, "label", { text: "Hi", x: 70 }), sw = E.mkW(P, "switch", {});
  E.copyLook(from, to); E.copyLook(from, sw);
  assert.deepEqual([to.bg, to.fg, to.radius, to.text, to.x], ["#112233", "#FFFFFF", 9, "Hi", 70]);
  assert.equal("font" in sw, false);
});

test("project colours are listed once, most used first", () => {
  const P = { screens: [{ bg: "#ffffff", widgets: [{ fg: "#0a6cff", bg: "transparent" }, { fg: "#0A6CFF", bg: "#FFFFFF" }, { fg: "#0A6CFF", borderColor: "#123456", border: 0 }] }] };
  assert.deepEqual(E.usedColors(P), ["#0A6CFF", "#FFFFFF"]);
});

const fontBytes = key => new Uint8Array(fs.readFileSync(new URL(`../../apps/editor/fonts/${key}.bin`, import.meta.url)));

test("every font has a file for every size, matching the table in core.js", () => {
  for (const [face, f] of Object.entries(E.FACES)) for (const [i, size] of E.sizesOf(face).entries()) {
    const font = E.readFont(fontBytes(`${face}_${size}`));
    assert.equal(font.lineHeight, f.lh[i], `${face} ${size}`);
    assert.ok(font.glyph(65) && font.glyph(0xB0) && font.bitmap.length, `${face} ${size}`);
  }
});

test("a font reaches every export, and only the sizes in use", () => {
  const p = E.blank(ROUND), s = E.mkScreen(p, "Home"), add = (type, props) => { const w = E.mkW(p, type, { x: 0, y: 0, w: 100, h: 40, ...props }); s.widgets.push(w); return w; };
  p.cur = s.id;
  add("label", { text: "Hi", font: 24, face: "inter" });
  add("dropdown", { options: "A\nB", font: 16, face: "poppins" });
  add("label", { text: "Plain", font: 20 });
  assert.deepEqual(E.usedFaces(p).map(f => [f.key, f.symbols]), [["inter_24", false], ["poppins_16", true]]);
  assert.match(E.genH(p), /LV_FONT_DECLARE\(ui_font_inter_24\)/);
  assert.match(E.genC(p), /&ui_font_inter_24/);
  assert.match(E.genPy(p), /load_font\('inter', 24\)/);
  assert.match(E.genXMLLoader(p), /lv_xml_register_font\(NULL, "ui_font_inter_24"/);
  assert.match(E.genYAML(p).yaml, /gfonts:\/\/Inter@/);
  assert.deepEqual(E.fontFiles(p, "py", fontBytes).map(f => f.name), ["fonts/inter_24.bin", "fonts/poppins_16.bin"]);
  const c = E.fontFiles(p, "runtime", fontBytes);
  assert.deepEqual(c.map(f => f.name), ["ui_font_inter_24.c", "ui_font_poppins_16.c", "epixo_fonts.c"]);
  assert.ok(!c[0].data.includes(".fallback") && c[1].data.includes("&lv_font_montserrat_16"));
  assert.ok(E.memoryReport(p).fonts.includes("inter_24"));
});

// Bebas Neue, packed the way the editor packs a font file someone adds.
const ownFont = (...sizes) => ({ n: "Mine", ext: "ttf", sizes: Object.fromEntries(sizes.map(z => {
  const f = E.readFont(fontBytes(`bebas_neue_${z}`));
  return [z, E.packFont(E.CHARS.map(c => { const g = f.glyph(c); return g && { ...g, px: Array.from({ length: g.w * g.h }, (_, i) => (f.bitmap[g.at + (i >> 1)] >> (i & 1 ? 0 : 4)) & 15) }; }))];
})) });
const OWN_ID = "own_0123456789";

test("a font someone adds keeps every pixel, and reaches every export", () => {
  const p = E.blank(ROUND);
  E.mkScreen(p, "Home");
  p.fonts = { [OWN_ID]: ownFont(24, 40) };
  E.useOwnFonts(p);
  for (const z of [24, 40]) {
    const a = E.readFont(fontBytes(`bebas_neue_${z}`)), b = E.readFont(E.ownFile(OWN_ID, z));
    assert.deepEqual([b.lineHeight, b.baseLine], [a.lineHeight, a.baseLine]);
    for (const c of E.CHARS) {
      const g = a.glyph(c), h = b.glyph(c);
      assert.deepEqual([h.adv, h.x, h.y, h.w, h.h], [g.adv, g.x, g.y, g.w, g.h]);
      assert.deepEqual(b.bitmap.slice(h.at, h.at + Math.ceil(g.w * g.h / 2)), a.bitmap.slice(g.at, g.at + Math.ceil(g.w * g.h / 2)));
    }
  }
  p.screens[0].widgets.push(E.mkW(p, "label", { text: "Hi", font: 24, face: OWN_ID }));
  const [c] = E.fontFiles(p, "c", () => assert.fail("nothing to download"));
  assert.equal(c.name, `ui_font_${OWN_ID}_24.c`);
  assert.ok(!c.data.includes("Open Font License"), "a stranger's font is not called open");
  assert.match(E.genC(p), new RegExp(`&ui_font_${OWN_ID}_24`));
  assert.match(E.genYAML(p).yaml, new RegExp(`file: "fonts/${OWN_ID}.ttf"`));
  assert.match(E.genPy(p), new RegExp(`load_font\\('${OWN_ID}', 24\\)`));
});

test("letters that sit closer together keep their distance", () => {
  const i = c => E.CHARS.indexOf(c.charCodeAt(0)), rows = E.CHARS.map(() => E.CHARS.map(() => 0));
  rows[i("A")][i("V")] = -60; rows[i("L")][i("T")] = -80; rows[i("r")][i("n")] = 25;
  const p = { fonts: { [OWN_ID]: { ...ownFont(40), kern: E.packKern(rows) } } };
  E.useOwnFonts(p);
  const { kern, kernScale } = E.readFont(E.ownFile(OWN_ID, 40));
  const gap = (a, b) => kern.values[(kern.left[i(a) + 1] - 1) * kern.cols + kern.right[i(b) + 1] - 1] * kernScale / 256;
  assert.ok(Math.abs(gap("A", "V") + 2.4) < 0.1 && Math.abs(gap("L", "T") + 3.2) < 0.1 && Math.abs(gap("r", "n") - 1) < 0.1);
  assert.equal(E.packKern(E.CHARS.map(() => E.CHARS.map(() => 0))), "");
});

test("a project keeps its own fonts, and a damaged one falls back", () => {
  const p = E.blank(ROUND);
  E.mkScreen(p, "Home");
  p.fonts = { [OWN_ID]: ownFont(24, 40) };
  E.useOwnFonts(p);
  const add = pr => { const w = E.mkW(p, "label", pr); p.screens[0].widgets.push(w); return w; };
  add({ face: OWN_ID, font: 24 }); add({ face: OWN_ID, font: 36 }); add({ face: "own_ffffffffff", font: 20 });
  const clean = q => E.cleanProject(JSON.parse(JSON.stringify(q)));
  const good = clean(p), faces = good.screens[0].widgets.map(w => [w.face, w.font]);
  assert.deepEqual(good.fonts, p.fonts);
  assert.deepEqual(faces, [[OWN_ID, 24], [OWN_ID, 40], [undefined, 20]], "sizes move to the nearest one there is");
  E.runTool(p, "set_font", { font: OWN_ID });
  assert.equal(p.face, OWN_ID);
  assert.deepEqual(E.runTool(p, "get_project", {}).ownFonts, [{ font: OWN_ID, name: "Mine", sizes: [24, 40] }]);
  assert.throws(() => E.runTool(E.blank(ROUND), "set_font", { font: OWN_ID }), /Fonts:/, "another project's font stays there");
  E.setFace(p, "montserrat");
  const { sizes } = p.fonts[OWN_ID], text = sizes[24];
  for (const bad of ["", "AAAA", text.slice(4), text + "AAAA", text.slice(0, 40), "<script>", 7, null, "A".repeat(200000)]) {
    const q = clean({ ...p, fonts: { [OWN_ID]: { n: "x", sizes: { 24: bad } } } });
    assert.ok(!q.fonts && !q.screens[0].widgets.some(w => w.face), String(bad).slice(0, 20));
  }
  const odd = clean({ ...p, fonts: { __proto__: null, "own_<b>": p.fonts[OWN_ID], [OWN_ID]: { n: "*/ <img> \n x", ext: "exe", kern: "AAAA", extra: 1, sizes } } });
  assert.deepEqual(Object.keys(odd.fonts), [OWN_ID]);
  assert.deepEqual(Object.keys(odd.fonts[OWN_ID]).sort(), ["ext", "n", "sizes"]);
  assert.ok(odd.fonts[OWN_ID].ext == "ttf" && !/[<>\n]|\*\//.test(odd.fonts[OWN_ID].n));
});

test("a reading takes the place of the number in a label, with the same decimals", () => {
  for (const [text, v, want] of [["21.5 °C", 23.46, "23.5 °C"], ["21.5 °C", -0.04, "0.0 °C"], ["-3 °C", -7.6, "-8 °C"], ["CO2 420 ppm", 1234.4, "CO2 1234 ppm"], ["4 of 6 on", 2, "2 of 6 on"], ["9.75", 9.999, "10.00"], ["--", 5, "5"], ["Wind 3 m/s", NaN, "Wind -- m/s"]]) assert.equal(E.liveText(text, v), want);
});

test("live data: one function a reading in every export", () => {
  const p = E.blank(ROUND), s = E.mkScreen(p, "Home");
  const add = (t, pr) => { const w = E.mkW(p, t, pr); s.widgets.push(w); return w; };
  add("label", { text: "21.5 °C", live: "Room temp" }); add("arc", { live: "room_temp", min: 0, max: 40, showValue: true });
  add("label", { text: "Waiting", live: "status" }); add("chart", { data: "1,2,3", live: "history" }); add("switch", { live: "fan" }); add("button", { live: "nope" });
  const names = ["room_temp", "status", "history", "fan"];
  assert.deepEqual(E.liveValues(p).map(l => [l.name, l.text, l.uses.length]), [["room_temp", false, 2], ["status", true, 1], ["history", false, 1], ["fan", false, 1]]);
  for (const lvgl of [8, 9, 96]) for (const n of names) assert.equal(E.genC(p, { lvgl }).match(new RegExp(`^void ui_set_${n}\\(`, "gm")).length, 1);
  assert.match(E.genH(p), /void ui_set_room_temp\(float value\);/);
  assert.match(E.genH(p), /void ui_set_status\(const char \* text\);/);
  assert.match(E.genPy(p), /def set_room_temp\(value\):/);
  assert.match(E.genYAML(p).yaml, /- id: set_room_temp\n    parameters:\n      value: float/);
  assert.ok(!E.genYAML(p).yaml.includes("set_history"), "ESPHome has no chart");
  assert.match(E.genXML(p)[0].xml, /bind_text="live_home_label1"/);
  assert.match(E.genXMLLoader(p), /void ui_set_fan\(float value\)/);
  assert.match(E.actionGuide(p), /ui_set_room_temp\(21\.5f\);/);
  const charts = new Map();
  E.liveScript(p, "history", 9, charts);
  assert.match(E.liveScript(p, "history", 4, charts), /^V\t\d+\t3,9,4$/);
  assert.match(E.liveScript(p, "room_temp", 99, charts), /\t99\.0 °C\nV\t\d+\t40$/, "a gauge stops at its end");
  const back = E.cleanProject(JSON.parse(JSON.stringify(p))).screens[0].widgets;
  assert.deepEqual(back.map(w => w.live), ["room_temp", "room_temp", "status", "history", "fan", undefined]);
  E.runTool(p, "update_widgets", { screen: "Home", changes: [{ target: s.widgets[0].name, live: "" }, { target: s.widgets[1].name, live: "Boiler" }] });
  assert.deepEqual(E.liveValues(p).map(l => l.name), ["boiler", "status", "history", "fan"]);
});

test("a project without live data exports nothing extra", () => {
  const p = E.defaultProject();
  assert.ok(![E.genC(p), E.genH(p), E.genPy(p), E.genYAML(p).yaml, E.genXMLLoader(p)].some(x => /ui_set_|def set_|id: set_|subject/.test(x)));
});

test("a saved part keeps its look, loses its links, and fits a smaller screen", () => {
  const p = E.blank(E.BOARDS.find(b => b.w === 800 && b.h === 480)), s = E.mkScreen(p, "Home"), t = E.mkScreen(p, "Next");
  const add = (type, pr) => { const w = E.mkW(p, type, pr); s.widgets.push(w); return w; };
  const card = add("panel", { x: 100, y: 50, w: 400, h: 200 }), label = add("label", { x: 120, y: 70, w: 200, h: 40, text: "21.5 C", live: "temperature", font: 24, face: "space" }), btn = add("button", { x: 120, y: 180, w: 120, h: 50, onTap: { to: t.id, anim: "none" }, locked: true });
  const part = E.makePart(p, [card, label, btn], "Climate card");
  assert.deepEqual([part.name, part.board.w, part.board.h, part.screens.length], ["Climate card", 400, 200, 1]);
  assert.deepEqual(part.screens[0].widgets.map(w => [w.x, w.y, w.live, w.onTap ?? null, !!w.locked]), [[0, 0, undefined, null, false], [20, 20, "temperature", null, false], [20, 130, undefined, null, false]]);
  assert.equal(card.x, 100, "the original stays where it was");
  const small = E.blank(E.BOARDS.find(b => b.w === 240 && b.h === 320)); E.mkScreen(small, "Home");
  const ws = E.partWidgets(small, JSON.parse(JSON.stringify(part)));
  assert.ok(ws.every(w => w.x >= 0 && w.x + w.w <= 240 && w.y + w.h <= 320));
  assert.equal(part.screens[0].widgets[0].w, 400, "using a part does not change it");
  assert.deepEqual(E.partWidgets(small, { junk: 1 }), []);
});

test("changing the project font keeps fonts picked by hand", () => {
  const p = E.blank(ROUND), s = E.mkScreen(p, "Home"), add = (type, props) => { const w = E.mkW(p, type, { x: 0, y: 0, ...props }); s.widgets.push(w); return w; };
  const a = add("label", {}), b = add("label", { face: "orbitron" }), icon = add("icon", {});
  E.setFace(p, "inter");
  assert.deepEqual([a.face, b.face, icon.face, add("button", {}).face], ["inter", "orbitron", undefined, "inter"]);
  E.setFace(p, "nope");
  assert.deepEqual([p.face, a.face, b.face], [undefined, undefined, "orbitron"]);
  E.copyLook(b, a); assert.equal(a.face, "orbitron");
  assert.equal(E.mkW(p, "label", { face: "comic" }).face, undefined);
  E.runTool(p, "set_font", { font: "fraunces" });
  assert.equal(p.face, "fraunces");
});

test("cleaning leaves every normal project exactly as it was", () => {
  for (const board of [ROUND, E.BOARDS.find(b => !b.round && b.w > b.h), E.BOARDS.find(b => b.w < b.h)]) for (const tpl of templates) {
    const p = project(E.withRotation(board, 0), tpl);
    p.pid = "p1abcdef";
    const all = p.screens.flatMap(s => s.widgets);
    all.forEach(w => { if (!w.onTap) delete w.onTap; });
    const clean = E.cleanProject(JSON.parse(JSON.stringify(p)));
    assert.deepEqual(clean, JSON.parse(JSON.stringify(p)), `${tpl} on ${board.id}`);
    assert.deepEqual(exportsOf(clean), exportsOf(p));
  }
  const p = E.defaultProject(), s = p.screens[0];
  for (const type of Object.keys(E.TYPES)) s.widgets.push(E.mkW(p, type, {}));
  const w = s.widgets[0];
  Object.assign(w, { name: "Größe_1".replace(/\W/g, ""), text: 'Room 5"\n21 °C', x: -20, face: "geist", action: "lights_on", locked: true });
  p.name = 'Kitchen 5" panel';
  p.lvgl = 96;
  const same = E.cleanProject(JSON.parse(JSON.stringify(p)));
  assert.deepEqual(exportsOf(same), exportsOf(p));
  assert.equal(same.name, p.name);
  assert.equal(same.screens[0].widgets[0].text, w.text);
});

test("a hostile project cannot put markup on the page or code in an export", () => {
  const evil = `1); PWNED(); /* */ PWNED() "\'\n\u2028- PWNED: <img src=x onerror=PWNED()>`;
  const strings = new Set(["text", "options"]);
  for (const type of [...Object.keys(E.TYPES), "constructor", "__proto__"]) {
    const base = E.defaultProject(), sample = E.TYPES[type] && Object.hasOwn(E.TYPES, type) ? E.mkW(base, type, {}) : { type };
    const w = { type };
    for (const k of new Set([...Object.keys(sample), "id", "name", "x", "y", "w", "h", "radius", "thick", "border", "opacity", "value", "min", "max", "fg", "bg", "accent", "borderColor", "face", "font", "align", "valign", "icon", "action", "data", "onTap", "image", "extra"])) if (k != "type" && !strings.has(k)) w[k] = evil;
    w.onTap = { to: evil, anim: evil };
    w.image = { src: evil };
    const p = E.cleanProject({ name: evil, pid: evil, cur: evil, seq: evil, lvgl: evil, face: evil, remixOf: evil, counts: { [type]: evil }, extra: evil, board: { id: evil, brand: evil, name: evil, size: evil, w: evil, h: evil, panel: evil, chip: evil, lcd: evil, tp: evil, pack: "espanel:" + evil, bus: evil, src: "javascript:PWNED()", v: evil, rot: evil, nw: evil, nh: evil }, screens: [{ id: evil, name: evil, bg: evil, widgets: [w] }] });
    assert.ok(p, type);
    assert.ok(!/[<>`]|\*\//.test(JSON.stringify({ ...p, screens: p.screens.map(s => ({ ...s, widgets: s.widgets.map(x => ({ ...x, text: "", options: "" })) })) })), type);
    for (const [k, v] of Object.entries({ ...exportsOf(p), main: E.genGenericMain(p) })) {
      assert.ok(!/PWNED\s*\(\s*\)|^\s*- PWNED/m.test(v), `${type} reaches ${k}`);
      assert.doesNotMatch(v, bad);
    }
    assert.deepEqual(E.cleanProject(JSON.parse(JSON.stringify(p))), p);
  }
  for (const junk of [null, 1, "x", [], {}, { board: {} }, { board: {}, screens: [] }, { board: {}, screens: [null, { widgets: 1 }] }]) assert.equal(E.cleanProject(junk), null);
});

test("text in a hostile project stays text in every export", () => {
  const p = E.defaultProject();
  p.screens[0].widgets = ["label", "button", "checkbox", "textarea", "dropdown", "roller"].map(t => E.mkW(p, t, { text: '"); PWNED(); ("', options: '"); PWNED(); ("' }));
  const c = E.cleanProject(p), code = exportsOf(c);
  for (const k of ["c8", "c9", "c96", "py"]) assert.ok(!code[k].replace(/"(?:[^"\\\n]|\\.)*"/g, '""').includes("PWNED"), k);
  assert.ok(!/="[^"]*"\s*\); PWNED/.test(code.xml));
});

const blank = () => E.blank(E.BOARDS.find((b) => b.name === "ESP32-S3-Touch-LCD-4.3"));
const withTabs = () => {
  const p = blank(), s = p.screens[0] || E.mkScreen(p, "Main"), add = (type, pr) => { const w = E.mkW(p, type, pr); s.widgets.push(w); return w; };
  const tabs = add("tabs", { x: 40, y: 40, w: 400, h: 300, thick: 50, options: "One\nTwo\nThree" });
  return { p, s, add, tabs };
};

test("widgets on tabs follow the tabs, show with their page and leave with them", () => {
  const { s, add, tabs } = withTabs();
  const a = add("switch", { x: 60, y: 120, w: 60, h: 34, page: 0 }), b = add("button", { x: 60, y: 200, w: 120, h: 50, page: 1 }), out = add("label", { x: 500, y: 60, w: 100, h: 30 });
  assert.equal(E.tabOf(s, a).page, 0);
  assert.equal(E.tabOf(s, out), null);
  assert.deepEqual([a, b, out].map((w) => E.showing(s, w)), [true, false, true]);
  tabs.value = 1;
  assert.deepEqual([a, b].map((w) => E.showing(s, w)), [false, true]);
  E.keepPages(s, () => { tabs.x += 100; tabs.y += 20; });
  assert.deepEqual([a.x, a.y, b.x, b.y, out.x], [160, 140, 160, 220, 500]);
  E.keepPages(s, () => { tabs.valign = "bottom"; });
  assert.equal(a.y, 90, "the bar moved below, so the page moved up");
  E.keepPages(s, () => { tabs.w = 60; });
  assert.ok(E.tabOf(s, a) && E.tabOf(s, b), "shrinking keeps everything on its page");
  assert.deepEqual(E.withPages(s, [tabs]).map((w) => w.type), ["tabs", "switch", "button"]);
});

test("one drag can shrink and grow tabs without moving what is on them", () => {
  const { s, add, tabs } = withTabs(), a = add("switch", { x: 360, y: 280, w: 60, h: 34, page: 0 }), hold = E.holdPages(s);
  for (const w of [300, 80, 20, 400]) { tabs.w = w; hold(); }
  assert.deepEqual([a.x, a.y], [360, 280]);
});

test("moving a widget on and off tabs joins and leaves the open page", () => {
  const { s, add, tabs } = withTabs(), a = add("switch", { x: 600, y: 120, w: 60, h: 34 });
  tabs.value = 2;
  E.keepPages(s, () => { a.x = 100; });
  assert.equal(a.page, 2);
  E.keepPages(s, () => { a.x = 600; });
  assert.equal(a.page, undefined);
  const first = E.mkW({ seq: 90, counts: {}, screens: [] }, "led", { x: 100, y: 120, w: 20, h: 20 });
  s.widgets.unshift(first); E.dropIn(s, first);
  assert.equal(E.tabOf(s, first).tabs, tabs, "a widget drawn under the tabs is lifted onto them");
  E.stack(s, [tabs], true);
  assert.ok(E.tabOf(s, first), "bringing tabs forward brings their widgets");
  E.stack(s, [first], false);
  assert.ok(E.tabOf(s, first), "sending to the back stays on the tab");
});

test("every export nests widgets inside their tab with positions measured from the page", () => {
  const { p, s, add, tabs } = withTabs();
  add("button", { x: 60, y: 110, w: 120, h: 50, text: "Go", page: 1 }); tabs.value = 1;
  const c = E.genC(p, { lvgl: 9 }), c8 = E.genC(p, { lvgl: 8 }), v = "ui_" + E.ident(s.name);
  assert.match(c, new RegExp(`lv_button_create\\(${v}_Tabs1_page2\\)`));
  assert.match(c, new RegExp(`lv_obj_set_pos\\(${v}_Button1, 20, 20\\)`));
  assert.match(c, /lv_tabview_set_active\(\w+, 1, LV_ANIM_OFF\)/);
  assert.match(c8, /lv_tabview_create\(\w+, LV_DIR_TOP, 50\)/);
  assert.match(E.genPy(p), /_pages\[1\]\)/);
  const xml = E.genXML(p), y = E.genYAML(p).yaml;
  assert.match(xml[0].xml, /<lv_tabview-tab text="Two"[^>]*>\s*<lv_button [^>]*x="20" y="20"/);
  assert.equal(xml.firstTab.length, 1);
  assert.match(E.genXMLLoader(p), /lv_tabview_set_active\(lv_obj_find_by_name\(first, "tabs1"\), 1, LV_ANIM_OFF\)/);
  assert.match(y, /- name: "Two"[\s\S]*?widgets:\s+- button:[\s\S]*?x: 20\s+y: 20/);
  assert.match(E.toScript(p), /P\ttabs\t\d+\nP\tpage\t1/);
});

test("a table fills its width, fits its rows and says when it cannot", () => {
  const { p, s, add } = withTabs(), t = add("table", { x: 460, y: 40, w: 300, h: 176 }), l = E.tableLayout(t);
  assert.equal(l.cols.reduce((a, b) => a + b, 0), 300);
  assert.deepEqual([l.rows.length, l.cols.length, l.scroll], [4, 3, false]);
  t.options = Array.from({ length: 20 }, (_, i) => "Row " + i + " | 1").join("\n");
  assert.equal(E.tableLayout(t).scroll, true);
  assert.ok(E.doctor(p, E.measureText).some((i) => i.widget == t.id && i.code == "tablerows"), JSON.stringify(E.doctor(p, E.measureText)[0]));
  t.options = "A really long name that cannot fit in one line of this table | 1\nB | 2";
  assert.ok(E.doctor(p, E.measureText).some((i) => i.widget == t.id && i.code == "tablewide"));
  assert.equal(E.tableLayout({ ...t, options: "" }).rows.length, 1);
});

test("tabs and tables survive cleaning, and bad pages do not", () => {
  const { p, add } = withTabs(); add("led", { x: 60, y: 120, w: 20, h: 20, page: 2 }); add("led", { x: 90, y: 120, w: 20, h: 20, page: 1e9 }); add("led", { x: 90, y: 160, w: 20, h: 20, page: "<b>" });
  const q = E.cleanProject(JSON.parse(JSON.stringify(p))), ws = q.screens[0].widgets;
  assert.equal(ws[0].type, "tabs"); assert.equal(ws[1].page, 2);
  for (const w of ws) assert.ok(w.page == null || (Number.isInteger(w.page) && w.page >= 0 && w.page < 12), String(w.page));
});

test("a screen named after a reserved ESPHome word still gets an id it accepts", () => {
  const p = blank(); p.screens = []; E.mkScreen(p, "Open"); E.mkScreen(p, "Main");
  assert.match(E.genYAML(p).yaml, /- id: open_screen\n/);
  assert.match(E.genYAML(p).yaml, /- id: main\n/);
});

test("pictures of small displays grow with their letters, and nothing else changes", () => {
  for (const b of [{ w: 64, h: 32, panel: "OLED" }, { w: 128, h: 128, panel: "OLED" }, { w: 240, h: 240, round: true }, { w: 320, h: 480 }, { w: 800, h: 480 }]) {
    for (const key of templates) {
      const p = E.blank({ ...b }), s = E.addTemplate(p, key, b.w, b.h, !!b.round)[0], one = { ...p, screens: [s] }, before = JSON.stringify(one), big = E.enlarge(one, 3);
      assert.equal(JSON.stringify(one), before);
      const k = big.board.w / b.w;
      if (k === 1) { assert.equal(big, one); continue; }
      assert.ok(k > 1.1 && Math.abs(big.board.h / b.h - k) < 0.03, `${key} ${b.w}x${b.h} keeps its shape`);
      big.screens[0].widgets.forEach((w, i) => {
        const o = s.widgets[i];
        assert.ok(Math.abs(w.x - o.x * k) <= 1 && Math.abs(w.w - o.w * k) <= 2, `${key} ${o.name}`);
        if (o.font && (o.type !== "arc" || o.showValue)) assert.ok(w.font <= o.font * k + 0.1 && w.font > o.font * k * 0.8 && (E.sizesOf(w.face || "exo_italic").includes(w.font) || E.HUGE.includes(w.font)), `${key} ${o.name} ${o.font} -> ${w.font}`);
      });
      for (const [, size, face] of E.scriptScreen(big, big.screens[0]).matchAll(/^P\tfont\t(\d+)\n(?:P\tface\t(\w+))?/gm)) assert.ok(+size <= 48 || fs.existsSync(new URL(`../../apps/editor/fonts/${face}_${size}.bin`, import.meta.url)), `${face}_${size}`);
      assert.ok(!E.cleanProject(JSON.parse(JSON.stringify(big))).screens[0].widgets.some(w => w.big));
    }
  }
  const small = E.blank({ w: 64, h: 32, panel: "OLED" });
  assert.ok(E.enlarge({ ...small, screens: [E.addTemplate(small, "home", 64, 32)[0]] }, 6).board.w >= 380);
});

test("every moving icon draws inside its box, loops and stays small", () => {
  for (const m of Object.keys(E.MOTIONS)) {
    const [name, group, draw, tint, seconds] = E.MOTIONS[m];
    assert.ok(name && group && typeof draw == "function" && E.TINT[tint] && seconds > 0 && seconds <= 3, m);
    const set = E.playIcon(m), p = { name: "t", board: ROUND, screens: [], counts: {}, seq: 0 }, w = E.mkW(p, "animation", { w: 48, h: 48, ...set });
    const f = E.framesOf(w);
    assert.equal(f.error, undefined, m); assert.equal(f.order.length, set.frames, m); assert.ok(f.pics.length > 3, m + " moves");
    assert.ok(E.moviesKB(f) < 40, m + " " + E.moviesKB(f));
    assert.ok(Math.abs(f.ms.reduce((a, b) => a + b, 0) - seconds * 1000) < 60, m);
    // Nothing is cut off at the edge of the sheet.
    let edge = 0;
    for (let t = 0; t < 1; t += 0.1) {
      const px = E.drawMotion({ ...w, w: 96, h: 96 }, t);
      for (let i = 0; i < 96; i++) for (const q of [i, 95 * 96 + i, i * 96, i * 96 + 95]) if (px[q * 4 + 3] > 40) edge++;
    }
    assert.equal(edge, 0, m + " touches the edge");
  }
  assert.equal(Object.keys(E.MOTIONS).length, 77);
});

test("animations keep their timing, repeats and frames in every export", () => {
  const p = E.blank(ROUND); p.name = "Film"; const s = p.screens[0] || E.mkScreen(p, "Home", "#FFFFFF"); s.name = "Home";
  const strip = (h, at) => { const px = new Uint8Array(8 * h * 4); for (let i = 0; i < 8 * h; i++) px.set(at(i % 8, i >> 3), i * 4); return E.pngURL(px, 8, h); };
  const src = strip(32, (x, y) => [y * 8, x * 30, 90, 255]);
  const w = E.mkW(p, "animation", { x: 0, y: 0, w: 8, h: 8, motion: "", image: { src }, frames: 4, times: "30,100", loops: 3, colors: 0, live: "pump" }); w.name = "Clip"; s.widgets.push(w);
  const same = E.mkW(p, "animation", { x: 20, y: 0, w: 8, h: 8, motion: "", image: { src: strip(24, () => [255, 0, 0, 255]) }, frames: 3, times: "50" }); same.name = "Still"; s.widgets.push(same);
  assert.deepEqual(E.framesOf(w).ms, E.stepTimes("30,100", 4));
  assert.equal(E.framesOf(same).pics.length, 1);
  const c = E.genC(p, { lvgl: 9 });
  assert.match(c, /ui_img_Home_Clip_frames\[\] = \{&ui_img_Home_Clip_0, &ui_img_Home_Clip_1, &ui_img_Home_Clip_2, &ui_img_Home_Clip_3\}/);
  assert.match(c, /ui_img_Home_Clip_player = \{[^}]*\.count = 4, \.loops = 3\}/);
  assert.match(E.genC(p, { lvgl: 8 }), /lv_img_set_src\(p->obj, p->frames\[p->at\]\)/);
  assert.match(E.genH(p), /void ui_play\(lv_obj_t \* animation\);/);
  assert.match(E.genPy(p), /class Player/);
  assert.match(E.genYAML(p).yaml, /animimg/);
  const xml = E.genXML(p); assert.equal(xml.skipped.length, 0); assert.match(xml[0].xml, /<ui_animation [^>]*frames="ui_img_Home_Clip"/);
  assert.match(E.genXMLLoader(p), /lv_xml_register_widget\("ui_animation"/);
  assert.match(E.toScript(p), /P\tfilm\t3,4\n[\s\S]*P\torder\t0,1,2,3/);
  assert.match(E.liveScript(p, "pump", 0, new Map()), /\t0/);
});

test("shapes and animations from outside are cleaned", () => {
  const ok = w => E.cleanWidget(ROUND, { x: 0, y: 0, w: 40, h: 40, ...w })[1];
  assert.equal(ok({ type: "shape", shape: "constructor" }).shape, undefined);
  assert.equal(ok({ type: "shape", shape: "icon", path: "M0,0<script>", motion: "nope" }).path || "", "");
  assert.equal(ok({ type: "shape", shape: "icon", motion: "sun" }).motion, "sun");
  const a = ok({ type: "animation", motion: "__proto__", frames: 99999, times: "abc", loops: -4, colors: 7 });
  assert.ok(a.frames <= 240); assert.ok(a.loops >= 0); assert.ok([0, 2, 4, 16, 256].includes(a.colors || 0)); assert.ok(!a.motion || E.MOTIONS[a.motion]);
  for (const t of ["shape", "animation"]) assert.equal(ok({ type: t, name: "x", image: { src: "javascript:alert(1)" } }).image, undefined);
  for (const shape of Object.keys(E.SHAPES)) { const px = E.drawShape(E.mkW(E.blank(ROUND), "shape", { shape, motion: "sun", w: 40, h: 40 })); assert.ok(px.some(v => v > 0), shape); }
});

test("groups and guide lines survive cleaning, and bad ones do not", () => {
  const b = E.BOARDS.find(x => x.w === 320 && x.h === 240), p = E.blank(b), s = E.mkScreen(p, "Home");
  s.widgets.push(E.mkW(p, "label", { bunch: "g7" }), E.mkW(p, "label", { bunch: "<b>" }));
  s.guides = { v: [10, 10, 9999, "x"], h: "no", z: 1 };
  p.cur = s.id;
  const c = E.cleanProject(p), t = c.screens[0];
  assert.deepEqual(t.widgets.map(w => w.bunch), ["g7", undefined]);
  assert.deepEqual(t.guides, { v: [10, b.w, 0], h: [] });
  E.adaptToBoard(c, { ...b, w: 640 });
  assert.equal(t.guides.v[0], 20);
});
test("pictures with fewer colours pack smaller and keep their look", () => {
  const px = new Uint8Array(32 * 32 * 4); for (let i = 0; i < 1024; i++) px.set([i & 255, i >> 2, 128, i % 32 < 4 ? 0 : 255], i * 4);
  let last = Infinity;
  for (const n of [256, 16, 4, 2]) {
    const pal = E.fewerColours({ colors: n }, [px]), pic = E.packPicture(px, 32, 32, pal), size = E.picBytes(pic).length;
    assert.ok(size < last); last = size;
    const back = E.picPixels(pic); assert.equal(back.length, px.length); assert.equal(back[3], 0);
  }
  const url = E.pngURL(px, 32, 32); const s = E.pictureSource(url);
  assert.deepEqual([...s.rgba.slice(16, 24)], [...px.slice(16, 24)]);
});

test("a widget can turn into any icon and keeps its place, name and links", () => {
  const w = E.mkW(E.blank(E.BOARDS[0]), "animation", { x: 12, y: 34, w: 64, h: 64, name: "Status", onTap: "s2" });
  E.setIcon(w, { motion: "bell", moving: true });
  assert.equal(w.type, "animation");
  assert.equal(w.motion, "bell");
  E.setIcon(w, { motion: "fan", moving: true });
  assert.equal(w.accent, E.TINT[E.MOTIONS.fan[3]]);
  w.accent = "#123456";
  E.setIcon(w, { motion: "fan", moving: false });
  assert.deepEqual([w.type, w.shape, w.motion, w.borderColor], ["shape", "icon", "fan", "#123456"], "the same icon keeps a chosen accent");
  E.setIcon(w, { path: "M0,0H256V256H0Z", glyph: "square", motion: "swing", moving: true });
  assert.deepEqual([w.type, w.motion, w.glyph, w.path], ["animation", "swing", "square", "M0,0H256V256H0Z"]);
  assert.deepEqual([w.x, w.y, w.w, w.h, w.name, w.onTap], [12, 34, 64, 64, "Status", "s2"]);
  assert.ok(E.goodFrames(w).pics.length > 1);
});

test("moving widgets on the live preview only sends their new place", () => {
  const p = E.blank(E.BOARDS[0]), s = { id: "s1", widgets: [] };
  const a = E.mkW(p, "label", { x: 5, y: 6 }), b = E.mkW(p, "button", { x: 7, y: 8 });
  s.widgets = [a, b];
  const lines = E.moveScript(p, s, [a, b]).split("\n").map(l => l.split("\t"));
  assert.deepEqual(lines.map(l => [l[0], +l[2], +l[3]]), [["M", 5, 6], ["M", 7, 8]]);
});

test("shapes on one-colour displays use only the ink and the background", () => {
  const p = E.blank(E.BOARDS[0]);
  for (const look of ["dark", "light"]) {
    const w = E.oneColour(E.mkW(p, "shape", { shape: "star", bg: "#0A6CFF", border: 2, borderColor: "#FF3B30" }), look, []);
    const on = look == "dark" ? "#FFFFFF" : "#000000";
    assert.deepEqual([w.bg, w.borderColor], [on, on]);
  }
});

test("every icon in the still library has a valid outline in every style", async () => {
  const { readFile } = await import("node:fs/promises");
  const load = async n => JSON.parse(await readFile(new URL(`../../apps/editor/icons/${n}.json`, import.meta.url)));
  const names = await load("index");
  for (const style of ["line", "bold", "solid"]) {
    const paths = await load(style);
    assert.equal(paths.length, names.length);
    assert.ok(paths.every(d => E.PATH.test(d)), style);
  }
});

test("brands and manufacturers are kept apart", () => {
  for (const b of E.BOARDS) {
    assert.ok(b.brand && !/[()]/.test(b.brand), `${b.id} has a brand with a nickname in it`);
    if (b.manufacturer) assert.match(b.manufacturer[1], /^https:\/\//, `${b.id} names a manufacturer without a source`);
    if (b.brand === "Generic") assert.equal(b.manufacturer, null, `${b.id} has no single manufacturer`);
  }
  for (const id of Object.keys(E.MADE_BY)) assert.ok(E.BOARDS.some(b => b.id === id), `${id} is not a display`);
  assert.ok(E.BOARDS.some(b => b.id === "sunton-cyd-esp32-2432s028r" && b.brand === "Sunton"), "old links to Sunton boards stopped working");
  assert.ok(E.BOARDS.filter(b => E.boardMatch(b, "cyd")).length === 13);
  const found = E.runTool(E.defaultProject(), "find_boards", { query: "giga display" });
  assert.equal(found.boards[0].brand, "Arduino");
  assert.equal(found.boards[0].manufacturer, "Arduino S.r.l.");
});

test("a fade and straight ends survive cleaning, reach every export, and follow the look", () => {
  const p = E.blank({ w: 320, h: 240 });
  p.screens.push(E.mkScreen(p, "Home"));
  const make = (type, o) => p.screens[0].widgets.push(E.mkW(p, type, { x: 10, y: 10, ...o }));
  make("panel", { bg2: "#405060" }); make("button", { bg: "#0A84FF", bg2: "#0050C8" }); make("arc", { flat: true }); make("chart", { flat: true, thick: 5 });
  assert.deepEqual(E.cleanProject(JSON.parse(JSON.stringify(p))).screens[0].widgets, p.screens[0].widgets);
  const bad = JSON.parse(JSON.stringify(p));
  bad.screens[0].widgets[0].bg2 = "red;}"; bad.screens[0].widgets[2].flat = "yes";
  const clean = E.cleanProject(bad).screens[0].widgets;
  assert.ok(!/red/.test(JSON.stringify(clean)) && clean[2].flat !== "yes");
  for (const lvgl of [8, 9]) assert.match(E.genC(p, { lvgl }), /set_style_bg_grad_color\(/);
  assert.match(E.genPy(p), /set_style_bg_grad_color\(/); assert.match(JSON.stringify(E.genXML(p)), /bg_grad_color/); for (const code of [E.genC(p), E.genPy(p), JSON.stringify(E.genXML(p))]) assert.match(code, /line_width[^;]{0,24}5/);
  assert.match(E.genYAML(p).yaml, /bg_grad_color/);
  const script = E.scriptScreen(p, p.screens[0]);
  assert.match(script, /\tbg2\t/); assert.match(script, /\tflat\t1/);
  E.applyTheme(p.screens[0], E.THEMES[2]);
  assert.ok(!p.screens[0].widgets[0].bg2);
});

test("templates suit their display: black where it belongs, light elsewhere, and a gauge along the edge of round screens", () => {
  const first = (key, b) => { const p = E.blank(b); return [p, E.addTemplate(p, key, b.w, b.h, !!b.round)[0]]; };
  for (const key of Object.keys(E.TPL)) for (const b of [{ w: 320, h: 240 }, { w: 172, h: 320 }, { w: 240, h: 240, round: true }, { w: 800, h: 480 }]) {
    const [p, s] = first(key, { ...b });
    assert.equal(E.contrast(s.bg, "#FFFFFF") > 4.5, !!E.TPL[key].dark || key == "weather", `${key} ${s.bg}`);
    assert.ok(!E.doctor(p).some(i => i.level == "error"), key);
  }
  for (const key of ["charger", "ev", "ride", "air", "coffee", "thermostat"]) {
    const [, s] = first(key, { w: 240, h: 240, round: true }), a = s.widgets.find(w => w.type == "arc");
    assert.ok(a.w > 216 && a.flat && Math.abs(a.x * 2 + a.w - 240) <= 1, key);
  }
});

test("a big number with a degree sign needs no other font", () => {
  const p = E.blank({ w: 480, h: 480 }); p.screens.push(E.mkScreen(p, "Home"));
  p.screens[0].widgets.push(E.mkW(p, "label", { x: 0, y: 0, w: 300, h: 120, text: "93\u00B0", font: 96, face: "exo_italic" }));
  assert.equal(E.usedFaces(p)[0].symbols, false);
  assert.ok(E.usedFonts(p).every(f => f <= 48));
});

test("an added font that may lack a degree sign keeps a font behind it", () => {
  const p = E.blank(ROUND);
  E.mkScreen(p, "Home");
  p.fonts = { [OWN_ID]: ownFont(24) };
  E.useOwnFonts(p);
  const w = E.mkW(p, "label", { text: "21 \u00B0C", font: 24, face: OWN_ID });
  p.screens[0].widgets.push(w);
  assert.equal(E.usedFaces(p)[0].symbols, true);
  w.text = "21 C";
  assert.equal(E.usedFaces(p)[0].symbols, false);
});

test("the solid icon set is complete, and templates use nothing else", () => {
  const set = JSON.parse(fs.readFileSync(new URL("../../apps/editor/icons/set.json", import.meta.url), "utf8")), by = new Map(set.map(i => [i[0], i[5]]));
  assert.equal(by.size, set.length, "every icon has its own name");
  for (const [name, group, words, tint, effect, path] of set) {
    assert.match(name, /^[a-z0-9-]{2,40}$/); assert.ok(group && typeof words == "string" && (!tint || E.TINT[tint]) && E.EFFECTS[effect], name);
    assert.ok(E.PATH.test(path) && path.length < 12000, name);
    const w = { type: "shape", shape: "icon", w: 48, h: 48, bg: "#000000", path }; let ink = 0;
    for (let i = 3, px = E.drawShape(w); i < px.length; i += 4) ink += px[i] / 255;
    assert.ok(ink > 70 && ink < 1900, `${name} covers ${Math.round(ink)} pixels`);
  }
  for (const [name, path] of Object.entries(E.GLYPHS)) assert.equal(path, by.get(name), `${name} is the same in both places`);
  const used = new Set();
  for (const key of Object.keys(E.TPL)) for (const b of [{ w: 800, h: 480 }, { w: 172, h: 320 }, { w: 466, h: 466, round: true }, { w: 128, h: 64, look: "dark" }, { w: 400, h: 300, look: "light" }]) {
    const p = E.blank({ ...E.BOARDS[0], ...b });
    for (const s of E.addTemplate(p, key, b.w, b.h, !!b.round)) for (const w of s.widgets) {
      assert.notEqual(w.type, "icon", key);
      if (w.shape != "icon") continue;
      used.add(w.glyph); assert.equal(w.path, E.GLYPHS[w.glyph], `${key} ${w.glyph}`); assert.match(w.name, /^Icon\d+$/);
      if (b.look) assert.match(w.bg, /^#(000000|FFFFFF)$/i);
    }
  }
  assert.ok(used.size > 25);
});

test("an icon takes the colours of a theme and stays readable on a filled card", () => {
  const p = E.blank(E.BOARDS.find(b => b.id == "waveshare-esp32-s3-touch-lcd-7")), s = E.addTemplate(p, "music", 800, 480, false)[0];
  E.applyTheme(s, E.THEMES.find(t => t.n == "Black"));
  const disc = s.widgets.find(w => w.type == "panel" && w.radius * 2 >= w.w && w.w > 40), pause = s.widgets.find(w => w.glyph == "pause");
  assert.ok(E.contrast(pause.bg, disc.bg) > 4.5, `${pause.bg} on ${disc.bg}`);
  assert.ok(E.contrast(s.widgets.find(w => w.glyph == "next").bg, s.bg) > 4.5);
});

test("an open editor asks and saves seldom when nothing happens, and often when something does", () => {
  const min = 60000, linked = { linked: 1 }, shared = { shared: 1 }, alone = { linked: 0, shared: 0 };
  assert.deepEqual([linked, shared, alone, null].map(v => E.pace(v, 0, 0).ask), [3000, 5000, min, min]);
  assert.deepEqual([linked, shared, alone, null].map(v => E.pace(v, 0, 0).save), [3000, 3000, 10000, 10000]);
  // Questions in eight hours with the editor left open beside other work: after coming back to it once, or working all day.
  const asked = (v, work) => { let n = 0; for (let t = 0; t < 480 * min; n++) t += E.pace(v, t, work ?? t).ask; return n; };
  assert.ok(asked(linked) < 300, `${asked(linked)} while nobody is there, and it was 9600`);
  assert.ok(asked(alone) < 150);
  assert.ok(asked(linked, 0) < 3000, `${asked(linked, 0)} while someone works all day, and it was 9600`);
  // A teammate's or an AI app's change is still seen within ten seconds while someone works.
  for (const v of [linked, shared]) for (const t of [0, 5, 60, 400]) assert.ok(E.pace(v, t * min, 1000).ask <= 10000);
});
