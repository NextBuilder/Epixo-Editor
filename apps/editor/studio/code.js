/* Turns a picture or an animation into code for the common display libraries.
   Everything here is plain logic: frames in, files out. */
(function (root) {
'use strict';
const E = root.EpixoCore || (typeof require == 'function' ? require('../core.js') : null), P = root.EpixoPixels || (typeof require == 'function' ? require('./pixels.js') : null);
const hex = (v, n = 2) => '0x' + v.toString(16).toUpperCase().padStart(n, '0');
const lum = c => c[0] * .299 + c[1] * .587 + c[2] * .114, to565 = c => (c[0] & 248) << 8 | (c[1] & 252) << 3 | c[2] >> 3;

// Each target: its name, the picture kind it takes, the file it makes, and where the code is known to work.
const TARGETS = {
  epixo: {n: 'Epixo library', kind: 'epixo', about: 'Every display, in our own graphics library'},
  adafruit: {n: 'Adafruit GFX', kind: 'mono', about: 'SSD1306, SH1106 and other one-colour displays'},
  u8g2: {n: 'U8g2', kind: 'mono', about: 'One-colour OLED and LCD'},
  adafruit16: {n: 'Adafruit GFX, colour', kind: 'colour', about: 'ST7735, ST7789, ILI9341, SSD1351'},
  tft_espi: {n: 'TFT_eSPI', kind: 'colour', about: 'Colour TFT on ESP32 and RP2040'},
  lovyan: {n: 'LovyanGFX and M5GFX', kind: 'colour', about: 'ESP32 and M5Stack displays'},
  arduino_gfx: {n: 'Arduino_GFX', kind: 'colour', about: 'Colour TFT and AMOLED'},
  gxepd2: {n: 'GxEPD2', kind: 'ink', about: 'E-paper, in every ink colour'},
  lvgl9: {n: 'LVGL 9', kind: 'lvgl', about: 'A picture or animation for lv_image'},
  lvgl8: {n: 'LVGL 8', kind: 'lvgl', about: 'A picture or animation for lv_img'},
  micropython: {n: 'MicroPython', kind: 'either', about: 'framebuf, for any display driver'},
  circuitpython: {n: 'CircuitPython', kind: 'bmp', about: 'displayio, with a BMP file'},
  esphome: {n: 'ESPHome', kind: 'files', about: 'image and animation'},
  flipper: {n: 'Flipper Zero', kind: 'mono', about: 'canvas_draw_xbm'},
  bytes: {n: 'Plain numbers', kind: 'either', about: 'A C array for your own driver'},
};
const INKS = {GxEPD_BLACK: [0, 0, 0], GxEPD_RED: [255, 0, 0], GxEPD_YELLOW: [255, 255, 0], GxEPD_BLUE: [0, 0, 255], GxEPD_GREEN: [0, 255, 0], GxEPD_ORANGE: [255, 128, 0], GxEPD_DARKGREY: [96, 96, 96], GxEPD_LIGHTGREY: [184, 184, 184]};

// The target that fits a board best.
function targetFor(b) {
  if (!b) return 'bytes';
  if (/paper/i.test(b.panel || '')) return 'gxepd2';
  if (P.paletteFor(b)) return /SSD1306|SSD1309|SH110[67]/i.test(b.lcd || '') ? 'adafruit' : 'u8g2';
  if (/hdmi|usb/.test(b.bus || '')) return 'bytes';
  return /m5/i.test(b.brand + b.name) ? 'lovyan' : b.bus == 'spi' ? 'tft_espi' : 'arduino_gfx';
}

// Bits in rows, one for each pixel that differs from the background.
function bits(px, w, h, low, on) { const row = Math.ceil(w / 8), o = new Uint8Array(row * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (on((y * w + x) * 4)) o[y * row + (x >> 3)] |= low ? 1 << (x & 7) : 128 >> (x & 7); return o; }
const words565 = (px, n) => { const o = new Uint16Array(n); for (let i = 0; i < n; i++) o[i] = to565([px[i * 4], px[i * 4 + 1], px[i * 4 + 2]]); return o; };
const solid = (px, back) => P.adjust(px, {back});
const list = (a, digits, per) => { const o = []; for (let i = 0; i < a.length; i += per) o.push('  ' + Array.from(a.subarray(i, i + per), v => hex(v, digits)).join(', ')); return o.join(',\n'); };
// Frames that look the same are stored once.
function unique(all) { const seen = new Map(), kept = [], order = all.map(a => { const k = Array.isArray(a) ? a.map(x => x.join()).join(';') : a.join(); if (!seen.has(k)) { seen.set(k, kept.length); kept.push(a); } return seen.get(k); }); return {kept, order}; }

/* ---------------- Arduino libraries ---------------- */
// How each library draws one stored picture. d is the picture and m its mask.
const DRAW = {
  adafruit: {inc: 'Adafruit_GFX.h', type: 'Adafruit_GFX &gfx', arg: ', uint16_t color = 1, uint16_t back = 0', pass: ', color, back', put: n => `gfx.drawBitmap(x, y, d, ${n}_WIDTH, ${n}_HEIGHT, color, back);`, clear: n => `gfx.drawBitmap(x, y, d, ${n}_WIDTH, ${n}_HEIGHT, color);`, use: (n, a) => a ? [`if (${n}_play(display, 0, 0)) display.display();`] : [`${n}_draw(display, 0, 0);`, 'display.display();']},
  u8g2: {inc: 'U8g2lib.h', type: 'U8G2 &gfx', arg: '', pass: '', low: 1, put: n => `gfx.setBitmapMode(0);\n  gfx.drawXBMP(x, y, ${n}_WIDTH, ${n}_HEIGHT, d);`, clear: n => `gfx.setBitmapMode(1);\n  gfx.drawXBMP(x, y, ${n}_WIDTH, ${n}_HEIGHT, d);`, use: (n, a) => a ? [`if (${n}_play(u8g2, 0, 0)) u8g2.sendBuffer();`] : ['u8g2.clearBuffer();', `${n}_draw(u8g2, 0, 0);`, 'u8g2.sendBuffer();']},
  adafruit16: {inc: 'Adafruit_GFX.h', type: 'Adafruit_GFX &gfx', put: n => `gfx.drawRGBBitmap(x, y, d, ${n}_WIDTH, ${n}_HEIGHT);`, mask: n => `gfx.drawRGBBitmap(x, y, d, m, ${n}_WIDTH, ${n}_HEIGHT);`},
  tft_espi: {inc: 'TFT_eSPI.h', type: 'TFT_eSPI &gfx', put: n => `bool swap = gfx.getSwapBytes();\n  gfx.setSwapBytes(true);\n  gfx.pushImage(x, y, ${n}_WIDTH, ${n}_HEIGHT, d);\n  gfx.setSwapBytes(swap);`, key: n => `bool swap = gfx.getSwapBytes();\n  gfx.setSwapBytes(true);\n  gfx.pushImage(x, y, ${n}_WIDTH, ${n}_HEIGHT, d, ${n}_CLEAR);\n  gfx.setSwapBytes(swap);`},
  lovyan: {inc: 'LovyanGFX.hpp', other: 'For M5Stack boards, include <M5Unified.h> before this file.', type: 'lgfx::LovyanGFX &gfx', put: n => `bool swap = gfx.getSwapBytes();\n  gfx.setSwapBytes(true);\n  gfx.pushImage(x, y, ${n}_WIDTH, ${n}_HEIGHT, d);\n  gfx.setSwapBytes(swap);`, key: n => `bool swap = gfx.getSwapBytes();\n  gfx.setSwapBytes(true);\n  gfx.pushImage(x, y, ${n}_WIDTH, ${n}_HEIGHT, d, (uint16_t)${n}_CLEAR);\n  gfx.setSwapBytes(swap);`},
  arduino_gfx: {inc: 'Arduino_GFX_Library.h', type: 'Arduino_GFX &gfx', put: n => `gfx.draw16bitRGBBitmap(x, y, d, ${n}_WIDTH, ${n}_HEIGHT);`, mask: n => `gfx.draw16bitRGBBitmapWithMask(x, y, d, m, ${n}_WIDTH, ${n}_HEIGHT);`},
};
const table = (type, name, a) => `static const ${type} ${name}[] PROGMEM = {${Array.from(a).join(', ')}};`;
const steps = (n, order, ms, loops) => [table(order.some(v => v > 255) ? 'uint16_t' : 'uint8_t', n + '_order', order), table('uint16_t', n + '_ms', ms), `#define ${n.toUpperCase()}_FRAMES ${order.length}`, `#define ${n.toUpperCase()}_REPEAT ${loops}  // 0 repeats forever`];
const note = (o, w, h, n) => `// ${o.label}, ${w} x ${h}${n > 1 ? `, ${n} frames` : ''}. Made with Epixo.`;
function arduino(o, frames, w, h, t) {
  const d = DRAW[t], n = o.name, N = n.toUpperCase(), many = frames.length > 1, keep = o.clear && !many && frames[0].px.some((v, i) => i % 4 == 3 && v < 128), mono = TARGETS[t].kind == 'mono';
  let key = null, make;
  if (mono) { const dark = E.isDark(o.back); make = f => { const p = solid(f.px, o.back); return bits(p, w, h, d.low, i => (lum([p[i], p[i + 1], p[i + 2]]) > 127) == dark != !!o.invert && !(keep && f.px[i + 3] < 128)); }; }
  else {
    if (keep && d.key) { const used = new Set(words565(frames[0].px, w * h)); key = 0xF81F; while (used.has(key)) key--; }
    make = f => { const a = words565(keep ? f.px : solid(f.px, o.back), w * h); if (key != null) for (let i = 0; i < a.length; i++) if (f.px[i * 4 + 3] < 128) a[i] = key; return a; };
  }
  const {kept, order} = unique(frames.map(make)), type = mono ? 'uint8_t' : 'uint16_t', mask = keep && d.mask ? bits(frames[0].px, w, h, 0, i => frames[0].px[i + 3] > 127) : null, arg = d.arg || '', pass = d.pass || '';
  const L = [note(o, w, h, frames.length), '#pragma once', '#include <Arduino.h>', `#include <${d.inc}>`, ...(d.other ? ['// ' + d.other] : []), '', `#define ${N}_WIDTH ${w}`, `#define ${N}_HEIGHT ${h}`, ...(key != null ? [`#define ${N}_CLEAR ${hex(key, 4)}  // pixels in this colour stay clear`] : []), ''];
  kept.forEach((a, i) => L.push(`static const ${type} ${n}_${i}[] PROGMEM = {`, list(a, mono ? 2 : 4, mono ? 16 : 12), '};'));
  if (mask) L.push(`static const uint8_t ${n}_mask[] PROGMEM = {`, list(mask, 2, 16), '};');
  const body = keep ? mono ? d.clear(N) : mask ? d.mask(N) : d.key(N) : d.put(N), sign = keep && mono ? arg.replace(', uint16_t back = 0', '') : arg;
  if (!many) L.push('', '// Draws the picture with its top left corner at x, y.', `inline void ${n}_draw(${d.type}, int16_t x, int16_t y${sign}) {`, `  const ${type} *d = ${n}_0;`, ...(mask ? [`  const uint8_t *m = ${n}_mask;`] : []), '  ' + body, '}');
  else L.push(`static const ${type} *const ${n}_pictures[] = {${kept.map((_, i) => `${n}_${i}`).join(', ')}};`, ...steps(n, order, frames.map(f => f.ms), o.loops), '',
    '// Draws one frame with its top left corner at x, y.', `inline void ${n}_draw(${d.type}, int16_t x, int16_t y, uint16_t frame${arg}) {`, `  const ${type} *d = ${n}_pictures[${order.some(v => v > 255) ? 'pgm_read_word' : 'pgm_read_byte'}(&${n}_order[frame])];`, '  ' + body, '}', '',
    '// Call this often from loop(). It draws the next frame when it is time, returns true when it did, and never waits.', `inline bool ${n}_play(${d.type}, int16_t x, int16_t y${arg}) {`,
    '  static uint32_t since = 0;', '  static uint16_t frame = 0, turns = 0, stay = 0;', '  static bool started = false;', `  if (${N}_REPEAT && turns >= ${N}_REPEAT) return false;`, '  if (started && millis() - since < stay) return false;', '  since = millis();', '  started = true;',
    `  ${n}_draw(gfx, x, y, frame${pass});`, `  stay = pgm_read_word(&${n}_ms[frame]);`, `  if (++frame == ${N}_FRAMES) {`, '    frame = 0;', '    turns++;', '  }', '  return true;', '}');
  const obj = {tft_espi: 'tft', lovyan: 'display', adafruit16: 'tft', arduino_gfx: '*gfx'}[t], use = d.use ? d.use(n, many) : [`${n}_${many ? 'play' : 'draw'}(${obj}, 0, 0);`];
  return {files: [{name: n + '.h', text: L.join('\n') + '\n'}], use: [`#include "${n}.h"`, '', many ? '// in loop()' : '// in setup(), after the display has started', ...use].join('\n')};
}

/* ---------------- the Epixo library ---------------- */
function epixo(o, frames, w, h) {
  const n = o.name, many = frames.length > 1, L = typeof require == 'function' && typeof module == 'object' ? require('./epixo.js') : root.EpixoLib;
  const px = frames.map(f => ({ms: f.ms, px: o.clear ? f.px : solid(f.px, o.back)}));
  const pic = L.pictureC(n, px, w, h, {loops: o.loops});
  return {size: pic.size, files: [{name: n + '.h', text: [note(o, w, h, frames.length), '#pragma once', '#include <Epixo.h>', '', pic.text].join('\n').trimEnd() + '\n'}],
    use: [`#include "${n}.h"`, '', ...(many ? ['// It plays by itself. Call screen.update() in loop().', `epx::FilmView view(page, 0, 0, ${n});`] : [`epx::Picture view(page, 0, 0, ${n});`])].join('\n')};
}

/* ---------------- e-paper ---------------- */
function gxepd2(o, frames, w, h) {
  const n = o.name, N = n.toUpperCase(), px = frames[o.frame || 0].px, pal = o.inks && o.inks.length > 1 ? o.inks : ['#000000', '#FFFFFF'], p = P.reduce(solid(px, '#FFFFFF'), w, h, pal, o.dither || 'floyd'), near = c => { let b = null, s = 1e9; for (const k in INKS) { const v = INKS[k], d = (v[0] - c[0]) ** 2 + (v[1] - c[1]) ** 2 + (v[2] - c[2]) ** 2; if (d < s) { s = d; b = k; } } return b; };
  const used = new Map(); for (let i = 0; i < p.length; i += 4) { const v = p[i] << 16 | p[i + 1] << 8 | p[i + 2]; if (!used.has(v)) used.set(v, lum([p[i], p[i + 1], p[i + 2]]) > 235 ? null : near([p[i], p[i + 1], p[i + 2]])); }
  const inks = [...new Set(used.values())].filter(Boolean), L = [note(o, w, h, 1), '#pragma once', '#include <Arduino.h>', '#include <GxEPD2_GFX.h>', '', `#define ${N}_WIDTH ${w}`, `#define ${N}_HEIGHT ${h}`, ''];
  inks.forEach(k => L.push(`static const uint8_t ${n}_${k.slice(6).toLowerCase()}[] PROGMEM = {`, list(bits(p, w, h, 0, i => used.get(p[i] << 16 | p[i + 1] << 8 | p[i + 2]) == k), 2, 16), '};'));
  L.push('', '// Draws every ink of the picture. Call it between firstPage() and nextPage().', `template <class Display> void ${n}_draw(Display &display, int16_t x, int16_t y) {`, ...inks.map(k => `  display.drawBitmap(x, y, ${n}_${k.slice(6).toLowerCase()}, ${N}_WIDTH, ${N}_HEIGHT, ${k});`), '}');
  return {files: [{name: n + '.h', text: L.join('\n') + '\n'}], use: [`#include "${n}.h"`, '', 'display.setFullWindow();', 'display.firstPage();', 'do {', '  display.fillScreen(GxEPD_WHITE);', `  ${n}_draw(display, 0, 0);`, '} while (display.nextPage());'].join('\n'), one: frames.length > 1};
}

/* ---------------- LVGL ---------------- */
function lvgl(o, frames, w, h, v) {
  const n = o.name, pal = E.paletteOf(frames.map(f => f.px), o.colors), pics = frames.map(f => E.packPicture(f.px, w, h, pal)), {kept, order} = unique(pics.map(p => [E.picBytes(p), [+!!p.alpha]])), many = frames.length > 1, t = v == 8 ? 'lv_img_dsc_t' : 'lv_image_dsc_t';
  const L = [`/* ${o.label}, ${w} x ${h}${many ? `, ${frames.length} frames` : ''}. Made with Epixo. */`, '#include "lvgl.h"', ''], H = [`/* ${o.label}. Made with Epixo. */`, '#pragma once', '#include "lvgl.h"', '', '#ifdef __cplusplus', 'extern "C" {', '#endif', ''];
  kept.forEach((k, i) => {
    const pic = pics[order.indexOf(i)], f = E.picFormat(pic), name = many ? `${n}_${i}` : n; let b = k[0], size = b.length;
    // LVGL 8 keeps a see-through picture as colour, colour, opacity for each pixel.
    if (v == 8 && pic.alpha && !pic.packed) { b = new Uint8Array(w * h * 3); for (let j = 0; j < w * h; j++) { b[j * 3] = pic.rgb[j * 2]; b[j * 3 + 1] = pic.rgb[j * 2 + 1]; b[j * 3 + 2] = pic.alpha[j]; } size = b.length; }
    L.push(`static const LV_ATTRIBUTE_MEM_ALIGN uint8_t ${name}_map[] = {`, list(b, 2, 24), '};', '', `${many ? 'static ' : ''}const ${t} ${name} = {`, ...(v == 8 ? [`  .header.cf = LV_IMG_CF_${f.v8},`, `  .header.w = ${w},`, `  .header.h = ${h},`] : ['  .header.magic = LV_IMAGE_HEADER_MAGIC,', `  .header.cf = LV_COLOR_FORMAT_${f.v9},`, `  .header.w = ${w},`, `  .header.h = ${h},`, `  .header.stride = ${f.stride},`]), `  .data_size = ${size},`, `  .data = ${name}_map,`, '};', '');
  });
  const swap = v == 8 && kept.some((_, i) => !pics[order.indexOf(i)].packed);
  if (swap) L.splice(2, 0, '#if LV_COLOR_DEPTH != 16 || LV_COLOR_16_SWAP', '#error "This picture is made for 16-bit colour. Set LV_COLOR_DEPTH to 16 and LV_COLOR_16_SWAP to 0 in lv_conf.h."', '#endif', '');
  if (!many) H.push(v == 8 ? `LV_IMG_DECLARE(${n});` : `LV_IMAGE_DECLARE(${n});`, '');
  else {
    const img = v == 8 ? 'lv_img' : 'lv_image', del = v == 8 ? 'lv_timer_del' : 'lv_timer_delete', time = v == 8 ? 'timer->user_data' : 'lv_timer_get_user_data(timer)', gone = v == 8 ? 'LV_EVENT_DELETE' : 'LV_EVENT_DELETE', target = 'lv_event_get_user_data(e)';
    H.push('/* Makes the animation. Move it and remove it like any other object. */', `lv_obj_t * ${n}_create(lv_obj_t * parent);`, '');
    L.push(`static const ${t} * const ${n}_frames[] = {${order.map(i => `&${n}_${i}`).join(', ')}};`, `static const uint16_t ${n}_ms[] = {${frames.map(f => f.ms).join(', ')}};`, '',
      `static void ${n}_step(lv_timer_t * timer) {`, `  lv_obj_t * img = (lv_obj_t *)${time};`, `  uintptr_t step = (uintptr_t)lv_obj_get_user_data(img) + 1;`, ...(o.loops ? [`  if (step >= ${frames.length * o.loops}) {`, `    lv_timer_pause(timer);`, '    return;', '  }'] : []), `  uint32_t frame = step % ${frames.length};`, `  lv_obj_set_user_data(img, (void *)${o.loops ? 'step' : '(uintptr_t)frame'});`, `  ${img}_set_src(img, ${n}_frames[frame]);`, `  lv_timer_set_period(timer, ${n}_ms[frame]);`, '}', '',
      `static void ${n}_gone(lv_event_t * e) {`, `  ${del}((lv_timer_t *)${target});`, '}', '',
      `lv_obj_t * ${n}_create(lv_obj_t * parent) {`, `  lv_obj_t * img = ${img}_create(parent);`, `  ${img}_set_src(img, ${n}_frames[0]);`, `  lv_timer_t * timer = lv_timer_create(${n}_step, ${n}_ms[0], img);`, `  lv_obj_add_event_cb(img, ${n}_gone, ${gone}, timer);`, '  return img;', '}');
  }
  H.push('#ifdef __cplusplus', '}', '#endif');
  return {files: [{name: n + '.h', text: H.join('\n') + '\n'}, {name: n + '.c', text: L.join('\n').trimEnd() + '\n'}], use: [`#include "${n}.h"`, '', ...(many ? [`lv_obj_t * img = ${n}_create(lv_screen_active());`] : [`lv_obj_t * img = ${v == 8 ? 'lv_img' : 'lv_image'}_create(lv_screen_active());`, `${v == 8 ? 'lv_img' : 'lv_image'}_set_src(img, &${n});`]), 'lv_obj_center(img);'].join('\n').replace(/lv_screen_active/g, v == 8 ? 'lv_scr_act' : 'lv_screen_active')};
}

/* ---------------- Python ---------------- */
const pyBytes = (a, per = 24) => { const o = []; for (let i = 0; i < a.length; i += per) o.push("    b'" + Array.from(a.subarray(i, i + per), v => '\\x' + v.toString(16).padStart(2, '0')).join('') + "'"); return '(\n' + o.join('\n') + '\n)'; };
function micropython(o, frames, w, h) {
  const n = o.name, mono = o.mono, dark = E.isDark(o.back), many = frames.length > 1;
  const {kept, order} = unique(frames.map(f => { const p = solid(f.px, o.back); if (mono) return bits(p, w, h, 0, i => (lum([p[i], p[i + 1], p[i + 2]]) > 127) == dark != !!o.invert); const a = words565(p, w * h), b = new Uint8Array(a.length * 2); a.forEach((v, i) => { const s = o.swap ? (v >> 8 | v << 8) & 65535 : v; b[i * 2] = s & 255; b[i * 2 + 1] = s >> 8; }); return b; }));
  const L = [`# ${o.label}, ${w} x ${h}${many ? `, ${frames.length} frames` : ''}. Made with Epixo.`, 'import framebuf', ...(many ? ['import time'] : []), '', `WIDTH, HEIGHT = ${w}, ${h}`, ''];
  kept.forEach((b, i) => L.push(`_${i} = ${pyBytes(b)}`));
  L.push('', `PICTURES = tuple(framebuf.FrameBuffer(bytearray(d), WIDTH, HEIGHT, framebuf.${mono ? 'MONO_HLSB' : 'RGB565'}) for d in (${kept.map((_, i) => '_' + i).join(', ')},))`);
  if (many) L.push(`ORDER = (${order.join(', ')})`, `MS = (${frames.map(f => f.ms).join(', ')})`, '', '', 'def draw(fb, x, y, frame=0):', '    fb.blit(PICTURES[ORDER[frame]], x, y)', '', '', 'def play(fb, show, x=0, y=0, repeat=' + o.loops + '):', '    """Plays the animation. repeat=0 plays it forever."""', '    turn = 0', '    while not repeat or turn < repeat:', '        for frame in range(len(ORDER)):', '            start = time.ticks_ms()', '            draw(fb, x, y, frame)', '            show()', '            time.sleep_ms(max(0, MS[frame] - time.ticks_diff(time.ticks_ms(), start)))', '        turn += 1');
  else L.push('', '', 'def draw(fb, x, y):', '    fb.blit(PICTURES[0], x, y)');
  return {files: [{name: n + '.py', text: L.join('\n') + '\n'}], use: [`import ${n}`, '', '# display is your driver, for example SSD1306_I2C or ST7789 with a framebuf', ...(many ? [`${n}.play(display, display.show, 0, 0)`] : [`${n}.draw(display, 0, 0)`, 'display.show()'])].join('\n')};
}
function circuitpython(o, frames, w, h) {
  const n = o.name, many = frames.length > 1, {kept, order} = unique(frames.map(f => solid(f.px, o.back))), one = P.sheet(kept, w, h), used = new Set(); for (let i = 0; i < one.px.length && used.size < 257; i += 4) used.add(one.px[i] << 16 | one.px[i + 1] << 8 | one.px[i + 2]);
  const few = used.size < 257;
  const L = [`# ${o.label}, ${w} x ${h}${many ? `, ${frames.length} frames` : ''}. Made with Epixo.`, `# Copy ${n}.bmp next to this file.`, 'import displayio', ...(many ? ['import supervisor'] : []), '', `_bitmap = displayio.OnDiskBitmap("/${n}.bmp")`, ...(many ? [`ORDER = (${order.join(', ')})`, `MS = (${frames.map(f => f.ms).join(', ')})`] : []), '', '', `def make(x=0, y=0):`, '    """Returns a tile. Append it to a displayio.Group to show it."""', `    return displayio.TileGrid(_bitmap, pixel_shader=_bitmap.pixel_shader, x=x, y=y, width=1, height=1, tile_width=${w}, tile_height=${h})`];
  if (many) L.push('', '', 'class Player:', '    """Call update() often from the main loop. It never waits."""', '', `    def __init__(self, tile, repeat=${o.loops}):`, '        self.tile, self.repeat = tile, repeat', '        self.frame, self.turns = 0, 0', '        self.since = supervisor.ticks_ms()', '        tile[0] = ORDER[0]', '', '    def update(self):', '        if self.repeat and self.turns >= self.repeat:', '            return', '        now = supervisor.ticks_ms()', '        if (now - self.since) & 0x1FFFFFFF < MS[self.frame]:', '            return', '        self.since = now', '        self.frame += 1', '        if self.frame == len(ORDER):', '            self.frame = 0', '            self.turns += 1', '            if self.repeat and self.turns >= self.repeat:', '                return', '        self.tile[0] = ORDER[self.frame]');
  return {files: [{name: n + '.py', text: L.join('\n') + '\n'}, {name: n + '.bmp', bytes: P.writeBMP(one.px, one.w, one.h, few ? 8 : 24)}], use: ['import board', 'import displayio', `import ${n}`, '', 'group = displayio.Group()', 'board.DISPLAY.root_group = group', `tile = ${n}.make(0, 0)`, 'group.append(tile)', ...(many ? [`player = ${n}.Player(tile)`, 'while True:', '    player.update()'] : [])].join('\n')};
}

/* ---------------- ESPHome ---------------- */
function esphome(o, frames, w, h) {
  const n = o.name, many = frames.length > 1, mono = o.mono, clear = frames.some(f => f.px.some((v, i) => i % 4 == 3 && v < 255)), ms = Math.max(20, Math.round(frames.reduce((a, f) => a + f.ms, 0) / frames.length));
  const file = many ? {name: n + '.gif', bytes: P.writeGIF(frames, w, h, 0)} : {name: n + '.png', png: {px: frames[0].px, w, h}};
  return {files: [{name: n + '.yaml', text: [`# ${o.label}, ${w} x ${h}. Made with Epixo.`, `# Copy ${file.name} into the folder of your ESPHome configuration.`, many ? 'animation:' : 'image:', `  - file: "${file.name}"`, `    id: ${n}`, `    type: ${mono ? 'BINARY' : 'RGB565'}`, ...(clear ? [`    transparency: ${mono || many ? 'chroma_key' : 'alpha_channel'}`] : []), ...(many ? ['', 'interval:', `  - interval: ${ms}ms`, '    then:', `      - animation.next_frame: ${n}`, '      - component.update: my_display'] : [])].join('\n') + '\n'}, file], use: ['# in the lambda of your display, which has the id my_display', `it.image(0, 0, id(${n})${mono ? ', COLOR_ON, COLOR_OFF' : ''});`].join('\n')};
}

/* ---------------- Flipper Zero and plain numbers ---------------- */
function flipper(o, frames, w, h) {
  const n = o.name, dark = E.isDark(o.back), {kept, order} = unique(frames.map(f => { const p = solid(f.px, o.back); return bits(p, w, h, 1, i => (lum([p[i], p[i + 1], p[i + 2]]) > 127) == dark != !!o.invert); })), many = frames.length > 1, N = n.toUpperCase();
  const L = [note(o, w, h, frames.length), '#pragma once', '#include <furi.h>', '#include <gui/gui.h>', '', `#define ${N}_WIDTH ${w}`, `#define ${N}_HEIGHT ${h}`, '']; kept.forEach((a, i) => L.push(`static const uint8_t ${n}_${i}[] = {`, list(a, 2, 16), '};'));
  if (many) L.push(`static const uint8_t* const ${n}_frames[] = {${order.map(i => `${n}_${i}`).join(', ')}};`, `static const uint16_t ${n}_ms[] = {${frames.map(f => f.ms).join(', ')}};`, '', '// Draws the frame for the time since the animation began. Call view_port_update() from a timer to keep it moving.', `static inline void ${n}_draw(Canvas* canvas, int32_t x, int32_t y, uint32_t ms) {`, `  uint32_t frame = 0, total = ${frames.reduce((a, f) => a + f.ms, 0)};`, ...(o.loops ? [`  if(ms >= total * ${o.loops}) ms = total - 1;`] : []), '  ms %= total;', `  while(ms >= ${n}_ms[frame]) ms -= ${n}_ms[frame++];`, `  canvas_draw_xbm(canvas, x, y, ${N}_WIDTH, ${N}_HEIGHT, ${n}_frames[frame]);`, '}');
  else L.push('', `static inline void ${n}_draw(Canvas* canvas, int32_t x, int32_t y) {`, `  canvas_draw_xbm(canvas, x, y, ${N}_WIDTH, ${N}_HEIGHT, ${n}_0);`, '}');
  return {files: [{name: n + '.h', text: L.join('\n') + '\n'}], use: [`#include "${n}.h"`, '', '// in your draw callback', many ? `${n}_draw(canvas, 0, 0, furi_get_tick());` : `${n}_draw(canvas, 0, 0);`].join('\n')};
}
function bytes(o, frames, w, h) {
  const n = o.name, dark = E.isDark(o.back), make = f => { const p = solid(f.px, o.back); if (o.mono) return bits(p, w, h, o.low, i => (lum([p[i], p[i + 1], p[i + 2]]) > 127) == dark != !!o.invert); const a = words565(p, w * h); if (o.swap) a.forEach((v, i) => { a[i] = v >> 8 | v << 8; }); return a; }, all = frames.map(make), type = o.mono ? 'uint8_t' : 'uint16_t';
  return {files: [{name: n + '.h', text: [note(o, w, h, frames.length), `// ${o.mono ? `One bit for each pixel, ${o.low ? 'lowest' : 'highest'} bit first, rows padded to whole bytes` : `RGB565${o.swap ? ', bytes swapped' : ''}`}.`, '#pragma once', '#include <stdint.h>', '', ...all.flatMap((a, i) => [`static const ${type} ${n}${all.length > 1 ? '_' + i : ''}[${a.length}] = {`, list(a, o.mono ? 2 : 4, o.mono ? 16 : 12), '};']), ...(all.length > 1 ? [`static const ${type} *const ${n}_frames[${all.length}] = {${all.map((_, i) => `${n}_${i}`).join(', ')}};`, `static const uint16_t ${n}_ms[${all.length}] = {${frames.map(f => f.ms).join(', ')}};`] : [])].join('\n') + '\n'}], use: `#include "${n}.h"`};
}

// frames: [{px, ms}]. o: {name, back, clear, invert, loops, mono, dither, inks, colors, swap, low}
function make(target, frames, w, h, opts = {}) {
  const t = TARGETS[target] ? target : 'bytes', o = {back: '#000000', loops: 0, ...opts}; o.label = String(o.name || 'Picture').replace(/[^\w .-]/g, ' ').trim() || 'Picture'; o.name = E.ident(o.name || 'picture').toLowerCase().replace(/^_+|_+$/g, '') || 'picture'; if (/^\d/.test(o.name)) o.name = 'img_' + o.name; if (/^(int|float|double|char|long|short|bool|void|if|for|while|do|switch|case|return|static|const|new|delete|class|import|def|time|display|framebuf|board)$/.test(o.name)) o.name += '_img';
  if (o.mono == null) o.mono = false;
  // One-colour code gets the greys as dots first, so that photos stay readable.
  const mono = TARGETS[t].kind == 'mono' || o.mono && TARGETS[t].kind == 'either', src = mono && o.dither && o.dither != 'none' ? frames.map(f => { const a = P.reduce(solid(f.px, o.back), w, h, ['#000000', '#FFFFFF'], o.dither); for (let i = 3; i < a.length; i += 4) a[i] = f.px[i]; return {ms: f.ms, px: a}; }) : frames;
  const r = {epixo, gxepd2, lvgl9: (a, b, c, d) => lvgl(a, b, c, d, 9), lvgl8: (a, b, c, d) => lvgl(a, b, c, d, 8), micropython, circuitpython, esphome, flipper, bytes}[t];
  return r ? r(o, src, w, h) : arduino(o, src, w, h, t);
}
const API = {TARGETS, targetFor, make};
if (typeof module == 'object' && module.exports) module.exports = API; else root.EpixoCode = API;
})(typeof window == 'object' ? window : globalThis);
