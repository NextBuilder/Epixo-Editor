// Turns a whole project into an Arduino sketch for the Epixo library. Works in the browser and in Node.
(function (root) {
'use strict';
const node = typeof require == 'function' && typeof module == 'object', E = node ? require('../core.js') : root.EpixoCore, L = node ? require('./epixo.js') : root.EpixoLib, Pixels = node ? require('./pixels.js') : root.EpixoPixels;
const LIBRARY = 'https://epixo.nextbuilderdiy.workers.dev/library';

/* ---------------- fonts ---------------- */
// The editor's fonts by their names in the library: [header, font].
const FONTS = {
  '': ['Montserrat', 'MontserratMedium'], montserrat_bold: ['Montserrat', 'MontserratBold'], inter: ['Inter', 'InterMedium'], inter_bold: ['Inter', 'InterBold'], poppins: ['Poppins', 'PoppinsMedium'],
  manrope: ['Manrope', 'ManropeSemiBold'], outfit: ['Outfit', 'OutfitMedium'], nunito: ['Nunito', 'NunitoBold'], geist: ['Geist', 'GeistSemiBold'], urbanist: ['Urbanist', 'UrbanistSemiBold'], sora: ['Sora', 'SoraSemiBold'], jakarta: ['PlusJakartaSans', 'PlusJakartaSansBold'], space_grotesk: ['SpaceGrotesk', 'SpaceGroteskMedium'], barlow_condensed: ['BarlowCondensed', 'BarlowCondensedMedium'],
  rajdhani: ['Rajdhani', 'RajdhaniSemiBold'], exo_italic: ['Exo2Italic', 'Exo2ItalicSemiBold'], oswald: ['Oswald', 'OswaldMedium'], bebas_neue: ['BebasNeue', 'BebasNeue'], orbitron: ['Orbitron', 'OrbitronSemiBold'],
  jetbrains_mono: ['JetBrainsMono', 'JetBrainsMonoMedium'], fraunces: ['Fraunces', 'FrauncesSemiBold'], instrument_serif: ['InstrumentSerif', 'InstrumentSerif']
};
const DIGITS = L.letters(['digits']);
const onlyDigits = s => [...s].every(c => DIGITS.has(c.codePointAt(0)));

/* ---------------- names ---------------- */
// LVGL's symbols by the names of the library's icons.
const ICONS = {
  home: 'House', wifi: 'WifiHigh', bluetooth: 'Bluetooth', bell: 'Bell', settings: 'Gear', power: 'Power', charge: 'Lightning', play: 'Play', pause: 'Pause', stop: 'Stop', prev: 'SkipBack', next: 'SkipForward', volume: 'SpeakerHigh', mute: 'SpeakerX',
  audio: 'MusicNotes', refresh: 'ArrowsClockwise', ok: 'Check', close: 'X', plus: 'Plus', minus: 'Minus', left: 'CaretLeft', right: 'CaretRight', up: 'CaretUp', down: 'CaretDown', battery: 'BatteryFull', eye: 'Eye', image: 'Image', gps: 'NavigationArrow',
  trash: 'Trash', edit: 'PencilSimple', save: 'FloppyDisk', warning: 'Warning', call: 'Phone', envelope: 'Envelope', list: 'List', usb: 'Usb', upload: 'Upload', download: 'Download', loop: 'Repeat', shuffle: 'Shuffle', keyboard: 'Keyboard', tint: 'Drop'
};
const MOTIONS = {spin: 'Spin', turnback: 'SpinBack', tick: 'Tick', pulse: 'Pulse', beat: 'Beat', bounce: 'Bounce', float: 'Float', shake: 'Shake', swing: 'Swing', wiggle: 'Wiggle', nod: 'Nod', fade: 'Fade', blink: 'Blink', flip: 'Flip', tada: 'Celebrate', rise: 'Rise', drop: 'Fall', pass: 'Pass', reveal: 'Reveal', pop: 'Pop'};
const GO = {move_left: 'Left', move_right: 'Right', fade: 'Fade', over_left: 'Cover', over_right: 'Uncover', move_top: 'Up', move_bottom: 'Down', none: 'Cut'};
// The rest of LVGL's symbols are solid shapes. Arrows and signs are strokes.
const STROKES = ['wifi', 'bluetooth', 'power', 'refresh', 'ok', 'close', 'plus', 'minus', 'left', 'right', 'up', 'down', 'usb', 'list', 'upload', 'download', 'loop', 'shuffle'];
const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const str = s => JSON.stringify(String(s == null ? '' : s)).replace(/\u2028|\u2029/g, ' '), cap = s => s[0].toUpperCase() + s.slice(1), R = Math.round;
// Names people typed, safe inside a comment.
const say = s => String(s == null ? '' : s).replace(/[\u0000-\u001f\u2028\u2029]+/g, ' ').replace(/\\/g, '/').replace(/\*\//g, '* /').trim(), boardName = b => say(`${b.brand || ''} ${b.name || ''}`);
const parts = c => { const v = parseInt(E.hexv(c), 16); return [v >> 16, v >> 8 & 255, v & 255]; };
const mix = (a, b, k) => { const x = parts(a), y = parts(b); return '#' + x.map((v, i) => R(v + (y[i] - v) * k).toString(16).padStart(2, '0')).join('').toUpperCase(); };

// Colours close to black or white become exactly that on a display with one colour, instead of a pattern of dots.
let oneColour = false;
const hex = (c, text) => { const v = E.hexv(c), [r, g, b] = parts(c), l = (r * 3 + g * 6 + b) / 2550; return '0x' + (!oneColour ? v : l > (text ? .5 : .8) ? 'FFFFFF' : l < (text ? .5 : .25) ? '000000' : v); };

/* ---------------- displays ---------------- */
const CHIPS = {
  ST7789: 'ST7789', ST7735: 'ST7735', ILI9341: 'ILI9341', ILI9486: 'ILI9488', ILI9488: 'ILI9488', ST7796: 'ST7796', GC9A01: 'GC9A01', GC9107: 'GC9107', ST77916: 'ST77916', CO5300: 'CO5300', SH8601: 'SH8601', RM67162: 'RM67162', RM690B0: 'RM690B0',
  SSD1306: 'SSD1306', SSD1309: 'SSD1306', SSD1315: 'SSD1306', SH1106: 'SH1106', SH1107: 'SH1107', SSD1327: 'SSD1327', SSD1322: 'SSD1322', SSD1351: 'SSD1351'
};
const WIDE = ['SSD1306', 'SH1106', 'SSD1322'], QUAD = ['ST77916', 'CO5300', 'SH8601', 'RM67162', 'RM690B0'];
const HEADERS = {SSD1306: 'SSD1306', SH1106: 'SH1106', SH1107: 'SH1107'};
const PAPERS = {'200x200': 'EPaper154', '122x250': 'EPaper213', '128x296': 'EPaper290', '300x400': 'EPaper420', '480x800': 'EPaper750'};
const TOUCH = [[/^CST8/, 'CST816', 'irq'], [/^FT/, 'FT6236'], [/^GT9|^GT1/, 'GT911', 'irq'], [/^XPT2046/, 'XPT2046']];
// What some boards need before their display starts, from the code their brands publish: pins to switch on, a reset
// line behind an I/O chip, or a pin our list does not have.
const START = {
  'lilygo-t-deck': {on: [9, 39, 10], wait: 500, why: 'the radio and the memory card share the wires, and pin 10 switches the power on'},
  'lilygo-t-display-s3-pro': {on: [14], why: 'the memory card shares the wires'},
  'waveshare-esp32-s3-touch-amoled-1-64': {rst: 21},
  'waveshare-esp32-c6-touch-amoled-1-8': {expander: [4, 5]},
  'lilygo-t-watch-s3': {note: 'This watch powers its display through the chip AXP2101. Switch it on before screen.begin(), for example with the library XPowersLib.'}
};
const LOVYAN = ['seeed-studio-wio-terminal'];
const chipOf = b => { const id = String(b.lcd || '').toUpperCase(), k = Object.keys(CHIPS).find(x => id.startsWith(x)); return k ? CHIPS[k] : ''; };
const pinOf = v => { const n = String(v == null ? '' : v).split('/').pop().trim(); return /^\d+$/.test(n) ? +n : /^(EXIO|IO|GPIO)?\s*\d+$/i.test(n) && !/^EXIO/i.test(n) ? +n.replace(/\D/g, '') : -1; };
// How a board is set up: 'm5', 'espanel', 'native', 'paper', or 'yours' when the library has no driver for it.
function displayOf(P) {
  const b = P.board, known = E.BOARDS.find(x => x.id == b.id) || b, pins = known.pins || {}, pack = E.packOf(b), chip = chipOf(b), full = Object.keys(pins).length > 0;
  if (/^m5/i.test(b.brand || '') && !b.bare) return {kind: 'm5'};
  if (pack && pack.kind == 'espanel') return {kind: 'espanel', id: pack.id};
  if (LOVYAN.includes(known.id)) return {kind: 'lovyan'};
  if (/paper/i.test(known.panel || '') && known.bare && known.bus == 'spi' && /^(SSD16|UC8179)/.test(known.lcd || '') && /black and white$/i.test(known.colours || '')) {
    const [w, h] = [b.w, b.h].sort((x, y) => x - y), name = PAPERS[w + 'x' + h]; if (name) return {kind: 'paper', chip: name, pins};
  }
  const spi = known.bus == 'spi' || known.bus == 'serial', quad = known.bus == 'qspi';
  if (chip && (spi && !QUAD.includes(chip) || quad && QUAD.includes(chip) || known.bus == 'i2c') && (known.bare || full && ['sclk', 'cs'].every(k => pinOf(pins[k]) >= 0))) return {kind: 'native', chip, bus: known.bus, pins, bare: !full, esp: /^ESP32/.test(known.chip || '')};
  // The chip is known but the pins are not, so the sketch asks for them.
  if (chip && !known.bus && !known.bare && !full) return {kind: 'native', chip, bus: QUAD.includes(chip) ? 'qspi' : 'spi', pins, bare: true, ask: true, esp: /^ESP32/.test(known.chip || '')};
  return {kind: 'yours'};
}
function touchOf(P, bare) {
  const b = E.BOARDS.find(x => x.id == P.board.id) || P.board, t = b.touch && TOUCH.find(x => x[0].test(b.tp || '')), p = b.pins || {};
  if (!t || bare) return null;
  if (t[1] == 'XPT2046') return pinOf(p.tcs) >= 0 ? {chip: t[1], cs: pinOf(p.tcs), irq: pinOf(p.tint), own: pinOf(p.tclk) >= 0 && pinOf(p.tclk) != pinOf(p.sclk), p} : null;
  return pinOf(p.tsda) >= 0 ? {chip: t[1], rst: pinOf(p.trst), irq: t[2] ? pinOf(p.tint) : null, sda: pinOf(p.tsda), scl: pinOf(p.tscl)} : null;
}
function genDisplay(P, theme) {
  const b = P.board, known = E.BOARDS.find(x => x.id == b.id) || b, d = displayOf(P), w = b.w, h = b.h, inc = ['#include <Epixo.h>'], out = [], begin = [], n = boardName(b), notes = [];
  let touch = '';
  if (d.kind == 'm5') {
    inc.unshift('#include <M5Unified.h>'); inc.push('#include <epixo/bridges/LovyanGFX.h>');
    out.push('epx::OnLovyan<M5GFX> display(M5.Display);', 'epx::LovyanTouch<M5GFX> touch(M5.Display);'); touch = 'touch'; begin.push('M5.begin();'); notes.push('Install the library "M5Unified" too.');
  } else if (d.kind == 'lovyan') {
    inc.unshift('#define LGFX_AUTODETECT', '#include <LovyanGFX.hpp>'); inc.push('#include <epixo/bridges/LovyanGFX.h>');
    out.push('LGFX lcd;', 'epx::OnLovyan<LGFX> display(lcd);'); begin.push('lcd.init();', ...(w > h ? ['lcd.setRotation(1);'] : [])); notes.push('Install the library "LovyanGFX" too. It knows this board by name.');
  } else if (d.kind == 'espanel') {
    inc.unshift('#include <esp_display_panel.hpp>'); inc.push('#include <epixo/bridges/ESP32_Display_Panel.h>');
    out.push('esp_panel::board::Board board;', `epx::OnDisplayPanel<esp_panel::board::Board> display(board, ${b.rot === 90 ? h + ', ' + w : w + ', ' + h});`, 'epx::DisplayPanelTouch<esp_panel::board::Board> touch(board);');
    touch = 'touch'; begin.push('board.init();', 'board.begin();'); notes.push('Install the library "ESP32_Display_Panel", version 2 or newer, too. The file esp_panel_board_supported_conf.h names your board.');
    if (b.rot === 90) begin.push('*turn');
  } else if (d.kind == 'native' || d.kind == 'paper') {
    const extra = START[b.id] || {}, p = {...d.pins, ...(extra.rst ? {rst: extra.rst} : {})}, no = d.ask, bare = d.kind == 'paper' || d.bare, up = WIDE.includes(d.chip) || d.chip == 'EPaper420' || d.chip == 'EPaper750' ? [Math.max(w, h), Math.min(w, h)] : [Math.min(w, h), Math.max(w, h)], pin = (k, use) => bare ? use : pinOf(p[k]);
    const light = pin('bl', -1), turned = w != up[0] && w != h, paper = d.kind == 'paper';
    const pad = (name, n) => `#define PIN_${name} ${no ? -1 : n}`;
    if (extra.note) notes.push(extra.note);
    if (!bare && known.src) notes.push('Pins: ' + known.src);
    if (!bare && light < 0 && !/OLED/.test(known.panel || '')) notes.push('The pin of the backlight is not in our list. Look it up if the screen stays dark.');
    if (extra.on) { begin.push(`// Pins to switch on first: ${extra.why}.`, `for (int pin : {${extra.on.join(', ')}}) { pinMode(pin, OUTPUT); digitalWrite(pin, HIGH); }`); if (extra.wait) begin.push(`delay(${extra.wait});`); }
    if (bare && d.bus != 'i2c') out.push(no ? '// The pins of this board are not in our list. Fill them in from its documentation. -1 is for a pin it does not have.' : '// Change these pins to match your wiring.', pad('CS', 5), pad('DC', 16), pad('RST', 17), ...(paper ? [pad('BUSY', 4)] : []), ...(no && d.bus == 'spi' ? [pad('CLK'), pad('MOSI')] : []), '');
    if (d.bus == 'i2c') { inc.push('#include <epixo/displays/I2cBus.h>'); out.push('epx::I2cBus bus(0x3C);  // some displays use 0x3D'); }
    else if (d.bus == 'qspi') { inc.push('#include <epixo/displays/DmaBus.h>'); out.push(...(bare ? [pad('CLK', 18), pad('D0', 19), pad('D1', 20), pad('D2', 21), pad('D3', 22), 'epx::QspiBus bus(PIN_CS, PIN_CLK, PIN_D0, PIN_D1, PIN_D2, PIN_D3, PIN_RST);'] : [`epx::QspiBus bus(${['cs', 'sclk', 'd0', 'd1', 'd2', 'd3', 'rst'].map(k => pinOf(p[k])).join(', ')});  // CS, CLK, D0, D1, D2, D3, RST`])); }
    else if (no && d.esp) { inc.push('#include <epixo/displays/DmaBus.h>'); out.push('epx::DmaBus bus(PIN_CS, PIN_DC, PIN_RST, PIN_CLK, PIN_MOSI);'); }
    else if (bare) { inc.push('#include <epixo/displays/SpiBus.h>'); out.push('epx::SpiBus bus(PIN_CS, PIN_DC, PIN_RST);'); if (no) begin.push('bus.pins(PIN_CLK, PIN_MOSI);'); }
    else if (d.esp) { inc.push('#include <epixo/displays/DmaBus.h>'); out.push(`epx::DmaBus bus(${['cs', 'dc', 'rst', 'sclk', 'mosi'].map(k => pinOf(p[k])).join(', ')});  // CS, DC, RST, CLK, MOSI`); }
    else { inc.push('#include <epixo/displays/SpiBus.h>'); out.push(`epx::SpiBus bus(${['cs', 'dc', 'rst'].map(k => pinOf(p[k])).join(', ')});  // CS, DC, RST`); begin.push(`bus.pins(${pinOf(p.sclk)}, ${pinOf(p.mosi)});`); }
    inc.push(`#include <epixo/displays/${paper ? 'EPaper' : HEADERS[d.chip] || d.chip}.h>`);
    out.push(paper ? `epx::${d.chip} display(bus, PIN_BUSY);` : `epx::${d.chip} display(bus, ${up.join(', ')}${light >= 0 && !QUAD.includes(d.chip) && !['SSD1306', 'SH1106', 'SH1107', 'SSD1327', 'SSD1322', 'SSD1351'].includes(d.chip) ? ', ' + light : ''});`);
    if (light >= 0 && QUAD.includes(d.chip)) begin.push(`pinMode(${light}, OUTPUT);`, `digitalWrite(${light}, HIGH);`);
    const t = touchOf(P, bare);
    if (t && t.chip == 'XPT2046') {
      inc.push('#include <epixo/touch/XPT2046.h>');
      if (t.own) begin.push(`touch.pins(${['tclk', 'tmosi', 'tmiso'].map(k => pinOf(t.p[k])).join(', ')});`);
      else if (d.esp) begin.push(`bus.pins(${['sclk', 'mosi', 'miso'].map(k => pinOf(p[k])).join(', ')});`);
      // With the wires shared, the display has to use the same SPI driver as the touch.
      if (!t.own && d.esp) { const i = out.findIndex(x => x.includes('DmaBus')); out[i] = `epx::SpiBus bus(${['cs', 'dc', 'rst'].map(k => pinOf(p[k])).join(', ')});  // CS, DC, RST`; inc.splice(inc.findIndex(x => x.includes('DmaBus')), 1, '#include <epixo/displays/SpiBus.h>'); }
      out.push(`epx::XPT2046 touch(${up.join(', ')}, ${t.cs}, ${t.irq});`); touch = 'touch';
    } else if (t) {
      inc.push(`#include <epixo/touch/${t.chip}.h>`); out.push(`epx::${t.chip} touch(${up.join(', ')}, ${t.rst}${t.irq == null ? '' : ', ' + t.irq});`); touch = 'touch';
      begin.push(`Wire.begin(${t.sda}, ${t.scl});`);
    }
    if (b.touch && !touch) notes.push(bare ? 'Touch: add its chip here, as shown in the guide "Displays, touch and knobs".' : 'The library has no driver for the touch chip of this board' + (known.tp ? ', ' + known.tp : '') + '. Buttons and knobs work, and epx::AnyTouch takes a function of your own.');
    if (turned) begin.push('*turn');
    if (extra.expander) {
      const mask = extra.expander.reduce((a, n) => a | 1 << n, 0);
      if (!t) { inc.splice(1, 0, '#include <Wire.h>'); begin.push(`Wire.begin(${pinOf(p.tsda)}, ${pinOf(p.tscl)});`); }
      begin.push('// The reset lines of the display and the touch are behind a TCA9554 chip.', 'auto reset = [](uint8_t at, uint8_t value) { Wire.beginTransmission(0x20); Wire.write(at); Wire.write(value); Wire.endTransmission(); };', `reset(3, ${255 & ~mask});`, `reset(1, ${255 & ~mask});`, 'delay(20);', 'reset(1, 255);', 'delay(120);');
    }
  } else {
    out.push('// The library has no start-up code for this display. Copy it from the example of the brand, or use a bridge', '// to a library you already have: TFT_eSPI, LovyanGFX, Arduino_GFX, GxEPD2, U8g2 or esp_lcd.', `// ${LIBRARY}`, 'class YourDisplay : public epx::Display {', ' public:', `  YourDisplay() : epx::Display(${w}, ${h}) {}`, '  bool begin() override {', '    // Start your display here.', '    return true;', '  }', '  void push(const epx::Rect& area, uint16_t* pixels) override {', '    // Send area.w times area.h pixels to area.x, area.y here. Every pixel is RGB565.', '    (void)area;', '    (void)pixels;', '  }', '};', 'YourDisplay display;');
  }
  const turn = begin.includes('*turn');
  const text = [`// ${n}: the display, its touch and the wires.`, ...notes.filter(Boolean).map(x => '// ' + x), '#pragma once', ...inc, ...theme.includes, '', ...out, '', ...theme.lines, `epx::Screen<> screen(display, ${theme.name});`, '',
    'inline void display_begin() {', ...begin.filter(x => x != '*turn').map(x => '  ' + x), ...(touch ? [`  screen.input(${touch});`] : []), '  if (!screen.begin()) Serial.println("The display did not start. Check the wires.");', ...(turn ? ['  screen.rotate(1);  // use 3 when it is upside down'] : []), '}', ''].join('\n');
  return {text, ready: d.kind != 'yours', kind: d.kind, id: d.id || '', needs: d.kind == 'lovyan' ? ['LovyanGFX'] : d.kind == 'm5' ? ['M5Unified'] : d.kind == 'espanel' ? ['ESP32_Display_Panel'] : []};
}

/* ---------------- the project ---------------- */
// Returns {name, files: [{name, text}], ready, notes}. fileOf gives the bytes of a font file of your own.
function make(project, fileOf) {
  const P = project, known = E.BOARDS.find(x => x.id == P.board.id) || P.board, mono = oneColour = !!isMono(known), notes = new Set(), assets = [], headers = new Set(), looks = new Map(), used = new Map(), fonts = [];
  E.usedFaces(P);  // learns the project's own fonts
  const words = new Map();  // every font with the text it has to draw
  const spell = (face, text) => { const k = face || ''; words.set(k, (words.get(k) || '') + text); }, FULL = 'Ag';
  P.screens.forEach(s => s.widgets.forEach(w => {
    const f = E.faceOf(w), live = E.liveOf(w);
    if (w.type == 'arc') { if (w.showValue) spell(f, '0'); } else if (w.type == 'label') spell(f, live && !E.numberIn(w.text) ? FULL : w.text || ''); else if (w.type == 'button' || w.type == 'checkbox') spell(f, w.text || ''); else if (['tabs', 'table', 'dropdown', 'roller'].includes(w.type)) spell(f, w.options || ''); else if (['textarea', 'keyboard'].includes(w.type)) spell(f, FULL);
  }));
  const fontAt = new Map();
  const fontOf = face => {
    const k = face || ''; if (fontAt.has(k)) return fontAt.get(k);
    let id;
    if (!own(FONTS, k)) {
      const bytes = fileOf && fileOf(k);
      if (bytes) try {
        const letters = L.letters(['basic'], [...new Set(words.get(k) || '')].join('')), name = E.ident(k), data = L.packFont(L.readFont(bytes), {letters}).bytes;
        fonts.push('// ' + say(E.faceInfo(k).n) + '\n' + L.bytesC(name + 'Data', data) + `static const epx::Font ${name}(${name}Data);\n`); id = name;
      } catch (e) { notes.add(E.faceInfo(k).n + ': ' + e.message + ' The sketch uses Montserrat instead.'); }
      else notes.add(E.faceInfo(k).n + ' is not on this computer. The sketch uses Montserrat instead.');
    }
    if (!id) { const [h, n] = FONTS[own(FONTS, k) ? k : '']; headers.add(`#include <epixo/fonts/${h}.h>`); id = 'epx::font::' + n + (words.get(k) && onlyDigits(words.get(k)) ? 'Digits' : ''); }
    fontAt.set(k, id); return id;
  };
  // Components that take their colours from a theme share the ones that are alike.
  const look = o => {
    const f = '&' + (o.font || base), v = [o.back, o.card, o.ink, o.soft, o.line, o.track, o.accent, o.accent, '#30B85A', '#FF9F0A', '#FF453A', o.on || '#FFFFFF'].map((c, i) => hex(c, i == 2 || i == 11)).join(', '), k = `{${v}, ${f}, ${f}, ${f}, ${Math.min(255, o.size || 16)}, ${Math.min(255, o.round || 0)}, false, ${mono}}`;
    if (!looks.has(k)) looks.set(k, 'look' + (looks.size + 1)); return looks.get(k);
  };
  const first = [...words.keys()].find(k => !onlyDigits(words.get(k)));
  const base = fontOf(first == null ? [...words.keys()][0] : first);
  const texts = new Map(), art = new Map();
  const list = names => { const k = names.map(str).join(', '); if (!texts.has(k)) texts.set(k, 'words' + (texts.size + 1)); return texts.get(k); };
  const drawn = (name, make) => { const r = make(name), k = r.replace(new RegExp('\\b' + name, 'g'), '\u0001'); if (art.has(k)) return art.get(k); art.set(k, name); assets.push(r); return name; };
  const shapes = new Set();
  const decl = [], setup = [], glow = [], lives = [];
  const all = P.screens.map(s => {
    const page = 'ui_' + E.ident(s.name), D = [], S = [], groups = new Set();
    D.push(`epx::Page ${page}(screen);`); S.push(`${page}.back(${hex(s.bg)});`);
    const pairs = E.keyboardPairs(s), keyboards = [];
    s.widgets.forEach(w => {
      const v = E.vname(s, w), on = E.tabOf(s, w), at = on ? E.tabArea(on.tabs) : {x: 0, y: 0}, parent = on ? `${E.vname(s, on.tabs)}_page${on.page + 1}` : page;
      const x = w.x - at.x, y = w.y - at.y, W = w.w, H = w.h, m = Math.min(W, H), cx = x + R((W - m) / 2), cy = y + R((H - m) / 2), back = E.hasBg(w) ? w.bg : s.bg, font = w.font ? fontOf(E.faceOf(w)) : base;
      const put = (type, args, name) => D.push(`epx::${type} ${name || v}(${parent}, ${args.join(', ')});`), set = (...calls) => S.push(`${v}${calls.map(c => '.' + c).join('')};`);
      const theme = o => S.push(`${v}.theme(${look({back, card: back, ink: w.fg || '#000000', soft: mix(w.fg || '#808080', back, .45), line: mix(back, w.fg || '#808080', .14), track: back, accent: w.accent || '#0A84FF', size: w.font, round: w.radius, font, ...o})});`);
      const board = (name, o = {}) => { put('Card', [x, y, W, H], name); S.push(`${name}.color(${hex(w.bg)}).corners(${Math.min(w.radius || 0, R(m / 2))})${o.edge || ''};`); if (w.hidden) S.push(`${name}.hide();`); if (pale) S.push(`fade_${name}.alpha.set(${E.opaOf(w)});`), glow.push(`epx::Mover fade_${name}(${name});`); };
      const pale = (w.opacity == null ? 100 : w.opacity) < 100, live = E.liveOf(w), rows = E.optionList(w);
      let type = w.type;
      switch (w.type) {
        case 'panel': {
          put('Card', [x, y, W, H]); set(E.gradOf(w) ? `color(epx::linear(0, 0, 0, ${H}, ${hex(w.bg)}, ${hex(w.bg2)}))` : `color(${hex(w.bg)})`, `corners(${Math.min(w.radius || 0, R(m / 2))})`, ...(w.border ? [`outline(${hex(w.borderColor)}, ${w.border})`] : []), ...(w.shadow ? ['shadow(18, 20)'] : [])); break;
        }
        case 'label': {
          if (E.hasBg(w)) board(v + '_back');
          const pad = E.hasBg(w) ? 8 : 0, lh = E.lhOf(w), room = W - 2 * pad, n = wrapped(w, room), one = n == 1, top = y + E.padOf(w), high = Math.max(lh, Math.min(n * lh, y + H - top)), wide = one ? 4 : 0, off = one ? {left: 0, center: 2, right: 4}[w.align] || 0 : 0;
          put('Label', [x + pad - off, top, room + wide, high, str(w.text), ...(w.align && w.align != 'left' ? ['epx::Align::' + cap(w.align)] : [])]);
          set(`font(${font})`, `size(${w.font})`, `color(${hex(w.fg, 1)})`, ...(one ? [] : ['wrap()'])); break;
        }
        case 'button': put('Button', [x, y, W, H, str(w.text)]); set(`color(${hex(w.bg)})`, `corners(${Math.min(w.radius || 0, R(H / 2))})`, `size(${w.font})`); theme(mono ? {back: w.fg, ink: w.bg, on: w.fg} : {back: s.bg, on: w.fg, track: s.bg}); break;
        case 'icon': { const z = Math.min(m, E.iconFont(w) + 2), set1 = STROKES.includes(w.icon) ? 'Bold' : 'Solid'; put('IconView', [x + R((W - z) / 2), y + R((H - z) / 2), z, `epx::icon${set1}::${ICONS[w.icon] || 'House'}`]); headers.add(`#include <epixo/icons/${set1}.h>`); set(`color(${hex(w.fg, 1)})`); break; }
        case 'tabs': {
          const bar = E.tabArea(w), low = w.valign == 'bottom', names = E.tabNames(w), high = H - bar.h, a = {x, y: low ? y : y + high};
          put('Tabs', [x, low ? y + bar.h : y, W, high, list(names), E.tabSel(w)]); if (low) set('low()'); theme({soft: w.fg});
          names.forEach((_, i) => { if (!s.widgets.some(o => { const t = E.tabOf(s, o); return t && t.tabs == w && t.page == i; })) return; const g = `${v}_page${i + 1}`; put('Group', [a.x, a.y, W, bar.h], g); S.push(`${v}.holds(${i}, ${g});`); }); break;
        }
        case 'table': {
          const l = E.tableLayout(w), n = l.cols.length, cells = l.rows.flatMap(r => Array.from({length: n}, (_, i) => str(r[i] || '')));
          D.push(`const char* ${v}_cells[] = {${cells.join(', ')}};`, `const int16_t ${v}_wide[] = {${l.cols.join(', ')}};`); put('Table', [x, y, W, H, v + '_cells', n]);
          set(`widths(${v}_wide)`, `rowHeight(${Math.min(255, Math.max(l.top + l.bottom + E.lhOf(w), 1))})`, `corners(${w.radius || 0})`); theme({line: w.borderColor, track: mix(back, w.fg, .1)}); break;
        }
        case 'switch': put('Switch', [x, y, !!w.checked, W, H]); set(`color(${hex(w.accent)})`); theme({back: s.bg, track: w.bg, ink: w.accent}); break;
        case 'checkbox': put('Checkbox', [x, y, W, H, str(w.text), !!w.checked]); theme({back: s.bg}); break;
        case 'slider': {
          const flat = W >= H, thick = m, big = thick >= 26, z = big ? thick : Math.max(18, Math.min(R(thick / .24), thick + 16)), off = R((z - thick) / 2);
          put('Slider', flat ? [x, y - off, W, z, w.min, w.max, R(w.value)] : [x - off, y, z, H, w.min, w.max, R(w.value)]); if (big) set('bar()'); theme({back: s.bg, track: w.bg, ink: w.accent, round: Math.ceil(thick / 2)}); break;
        }
        case 'bar': put('Progress', [x, y, W, H]); set(`corners(${Math.min(w.radius || 0, R(m / 2))})`); set(`range(${w.min}, ${w.max})`); set(`color(${hex(w.accent)})`); set(`set(${R(w.value)}, 0)`); theme({back: s.bg, track: w.bg, ink: w.accent}); break;
        case 'arc': {
          put('Gauge', [cx, cy, m]); set(`thick(${w.thick})`, ...(w.flat ? ['flat()'] : [])); set(`range(${w.min}, ${w.max})`); set(`color(${hex(w.accent)})`); set(`set(${R(w.value)}, 0)`); theme({back: s.bg, track: w.bg, ink: w.accent});
          if (w.showValue) { put('Number', [cx, cy, m, m], v + '_value'); S.push(`${v}_value.font(${font}).size(${w.font}).color(${hex(w.fg)});`, `${v}_value.set(${R(w.value)}, 0);`); if (w.hidden) S.push(`${v}_value.hide();`); if (pale) { glow.push(`epx::Mover fade_${v}_value(${v}_value);`); S.push(`fade_${v}_value.alpha.set(${E.opaOf(w)});`); } } break;
        }
        case 'chart': {
          const vs = E.nums(w.data), n = Math.max(2, vs.length), in1 = Math.min(12, R(m / 8));
          board(v + '_back'); put(`Chart<${n}>`, [x + in1, y + in1, W - 2 * in1, H - 2 * in1]); set(...(live ? [] : [`range(${Math.min(0, ...vs)}, ${Math.max(1, ...vs)})`]), `color_(${hex(w.accent)})`, 'grid(3)', 'smooth(false)', `thick(${w.thick || 3})`); S[S.length - 1] = S[S.length - 1].replace(/color_\((0x[0-9A-F]{6})\)/, 'colors($1, $1)');
          vs.forEach((n, i) => S.push(`${v}.put(${i}, ${n});`)); theme({ink: w.accent}); break;
        }
        case 'dropdown': put('Dropdown', [x, y, W, H, list(rows), 0]); set(`corners(${Math.min(w.radius || 0, R(H / 2))})`); theme({}); break;
        case 'roller': board(v + '_back'); put('Roller', [x, y, W, H, list(rows), E.rollerSel(w)]); set('solid()'); theme({on: '#FFFFFF'}); break;
        case 'spinner': put('Spinner', [cx, cy, m]); set(`color(${hex(w.accent)})`); theme({back: s.bg, track: w.bg, ink: w.accent}); break;
        case 'led': put('Led', [cx, cy, m, hex(w.accent), !!w.checked]); theme({back: s.bg, ink: w.accent}); break;
        case 'textarea': put('TextField', [x, y, W, H, str(w.text)]); if (w.password) set('secret()'); if (!w.oneLine) notes.add('Text areas become one line in the Epixo library.'); theme({track: w.bg}); break;
        case 'keyboard': {
          let field = pairs && E.vname(s, pairs.tas[0]);
          if (!field) { field = v + '_field'; put('TextField', [x, y, W, 1], field); S.push(`${field}.hide();`); notes.add(`${w.name} has no text area on its screen. Read what was typed from ${field}.`); }
          board(v + '_back'); put('Keyboard', [x + 3, y + 3, W - 6, H - 6, field]); theme({back: w.bg, card: w.accent, track: E.shade(w.accent), accent: pairs && pairs.tas[0].accent || '#0A84FF'}); keyboards.push(v); break;
        }
        case 'animation': case 'image': case 'shape': {
          const src = w.image && w.image.src, e = own(MOTIONS, w.motion), moving = !src && own(E.MOTIONS, w.motion || ''), a = 'art_' + E.ident(s.name) + '_' + E.ident(w.name);
          if (type == 'animation' && moving) { headers.add('#include <epixo/icons/Moving.h>'); put('MovingView', [cx, cy, m, 'epx::moving::' + cap(w.motion)]); set(`colors(${hex(w.fg)}, ${hex(w.accent || w.fg)})`); break; }
          if (!src && w.path && (type == 'animation' && e || type == 'shape' && w.shape == 'icon' && W == H && !w.border && !w.turn && !w.flip)) {
            const name = drawn(a, n => L.bytesC(n + '_data', L.packIcon(w.path, 256)) + `static const epx::Icon ${n}(${n}_data);\n`);
            put('IconView', [cx, cy, m, name]); set(`color(${hex(type == 'shape' ? w.bg : w.fg)})`, ...(type == 'animation' ? [`motion(epx::Motion::${MOTIONS[w.motion]}, ${span(w)}, ${Math.min(255, w.loops || 0)})`] : [])); break;
          }
          const film = E.goodFrames(w), pic = E.goodPicture(w);
          if (film) { const px = film.pics.map(E.picPixels), name = drawn(a, n => L.pictureC(n, film.order.map((k, i) => ({px: px[k], ms: film.ms[i]})), W, H, {loops: film.loops}).text); put('FilmView', [x, y, name]); }
          else if (pic) { const name = drawn(a, n => L.pictureC(n, [{px: E.picPixels(pic), ms: 1}], W, H).text); put('Picture', [x, y, name]); }
          else { put('Card', [x, y, W, H]); set('color(0xE4E6EB)', 'corners(12)'); notes.add(`${w.name} has no picture yet, so it shows a grey box.`); type = 'panel'; } break;
        }
      }
      if (pale) { glow.push(`epx::Mover fade_${v}(${v});`); S.push(`fade_${v}.alpha.set(${E.opaOf(w)});`); }
      if (w.hidden) S.push(`${v}.hide();`);
      const to = E.tapOf(P, w), act = E.actionOf(w);
      if (to || act) S.push(`${v}.on([](epx::Widget& w) { ${act ? `ui_action_${act}(w);` : '(void)w;'}${to ? ` screen.show(ui_${E.ident(to.name)}, epx::Go::${GO[E.ANIM_OF(w.onTap.anim)] || 'Left'});` : ''} });`);
    });
    if (pairs && pairs.tas.length > 1) pairs.tas.forEach(t => S.push(`${E.vname(s, t)}.keys(${keyboards[0]});`));
    decl.push(`/* ---- ${say(s.name)} ---- */`, ...D, ''); setup.push(`  /* ---- ${say(s.name)} ---- */`, ...S.map(l => '  ' + l));
    return page;
  });
  E.liveValues(P).forEach(l => {
    const body = l.uses.flatMap(({s, w}) => {
      const v = E.vname(s, w);
      if (w.type == 'label') { if (l.text) return [`${v}.set(text);`]; const f = E.numberIn(w.text) || {before: '', after: '', decimals: 0}; return [`ui_number(${v}, ${str(f.before)}, value, ${f.decimals}, ${str(f.after)});`]; }
      if (w.type == 'chart') return [`if (value == value) ${v}.add(value);`];
      if (['switch', 'checkbox', 'led'].includes(w.type)) return [`if (value == value) ${v}.set(value > 0);`];
      if (w.type == 'dropdown' || w.type == 'roller') return [`if (value == value) ${v}.set(int(value));`];
      if (w.type == 'animation') { const view = decl.find(x => x.includes(` ${v}(`)) || ''; if (!/MovingView|FilmView/.test(view)) return [`if (value == value) ${v}.motion(value > 0 ? epx::Motion::${MOTIONS[w.motion] || 'Spin'} : epx::Motion::None, ${span(w)});`]; return [`if (value == value) { if (value > 0) ${v}.play(); else ${v}.stop(); }`]; }
      return [`if (value == value) ${v}.set(value);`, ...(w.type == 'arc' && w.showValue ? [`if (value == value) ${v}_value.set(value);`] : [])];
    });
    lives.push(`inline void ui_set_${l.name}(${l.text ? 'const char* text' : 'float value'}) {`, ...body.map(b => '  ' + b), '}');
  });
  const acts = E.actionsOf(P), hasNumber = lives.some(x => x.includes('ui_number(')), name = E.ident(P.name).replace(/^_+/, '') || 'Epixo', theme = {includes: [...headers].filter(h => h.includes('/fonts/')), lines: [], name: ''};
  const s0 = P.screens[0], dark = E.isDark(s0.bg), baseHeader = /^epx::font::/.test(base);
  if (!baseHeader) theme.includes.push('#include "assets.h"');
  theme.name = mono ? (dark ? `epx::monoTheme(${base})` : `epx::paperTheme(${base}, ${base})`) : `epx::${dark ? 'dark' : 'light'}Theme(${base}, ${base})`;
  const display = genDisplay(P, theme), hasAssets = assets.length || fonts.length;
  const ui = [`// ${say(P.name)}, made with Epixo Editor. Include it once, from the sketch.`, `// Change the design in the editor and export it again, and keep your own code in the .ino file.`, '#pragma once', '#include "display.h"', ...(hasAssets ? ['#include "assets.h"'] : []), ...[...headers].filter(h => h.includes('/icons/')), '',
    ...(acts.length ? ['// What happens when someone uses the screen. Write these in the .ino file.', ...acts.map(a => `void ui_action_${a}(epx::Widget& w);`), ''] : []),
    ...(looks.size ? ['// Colours and fonts.', ...[...looks].map(([k, n]) => `static const epx::Theme ${n} = ${k};`), ''] : []),
    ...(texts.size ? [...[...texts].map(([k, n]) => `static const char* const ${n}[] = {${k}};`), ''] : []),
    ...decl, ...(glow.length ? [...glow, ''] : []),
    ...(hasNumber ? ['inline void ui_number(epx::Label& label, const char* before, float value, int decimals, const char* after) {', '  char number[20] = "--";', '  if (value == value) epx::write(number, value, decimals);', '  label.print("%s%s%s", before, number, after);', '}'] : []),
    ...(lives.length ? ['// Live values. Call these with every new reading.', ...lives, ''] : []),
    'inline void ui_begin() {', ...setup, `  screen.show(${all[0]});`, '}', ''].join('\n');
  const values = E.liveValues(P);
  const ino = [`// ${say(P.name)} for ${boardName(P.board)}`, `// Needs the Epixo library: ${LIBRARY}`, '#include "ui.h"', '', ...acts.flatMap(a => [`void ui_action_${a}(epx::Widget& w) {`, '  (void)w;', `  Serial.println(${str(a)});`, '}', '']),
    'void setup() {', '  Serial.begin(115200);', '  display_begin();', '  ui_begin();', '}', '', 'void loop() {', ...(values.length ? ['  // Show your readings here, for example:', ...values.slice(0, 4).map(l => `  //   ui_set_${l.name}(${l.text ? '"Ready"' : '21.5'});`)] : []), '  screen.update();', '}', ''].join('\n');
  const files = [{name: name + '.ino', text: ino}, {name: 'ui.h', text: ui}, {name: 'display.h', text: display.text}];
  const ini = platformio(known, display.needs, P); if (ini) files.push({name: 'platformio.ini', text: ini});
  if (hasAssets) files.push({name: 'assets.h', text: ['// Pictures, icons and fonts of this project.', '#pragma once', '#include <Epixo.h>', '', ...fonts, ...assets].join('\n')});
  return {name, files, ready: display.ready, kind: display.kind, id: display.id, needs: display.needs, notes: [...notes]};
}
// The same folder opens in PlatformIO.
const FAMILY = {ESP32: 'esp32dev', 'ESP32-S2': 'esp32-s2-saola-1', 'ESP32-S3': 'esp32-s3-devkitc-1', 'ESP32-C3': 'esp32-c3-devkitm-1', 'ESP32-C5': 'esp32-c5-devkitc-1', 'ESP32-C6': 'esp32-c6-devkitc-1', 'ESP32-P4': 'esp32-p4-evboard'};
const PACKAGES = {
  M5Unified: 'm5stack/M5Unified', LovyanGFX: 'lovyan03/LovyanGFX',
  ESP32_Display_Panel: ['ESP32_Display_Panel.git#v2.0.0', 'ESP32_IO_Expander.git#v2.0.0', 'esp-lib-utils.git#v0.2.3'].map(x => 'https://github.com/esp-arduino-libs/' + x)
};
function platformio(b, needs, P) {
  const chip = String(b.chip || ''), pico = /^RP2/.test(chip), wio = b.id == 'seeed-studio-wio-terminal', any = /^Any|^Raspberry/.test(chip), esp = FAMILY[chip] || any;
  if (!esp && !pico && !wio) return '';
  const board = {'m5stack-core2': 'm5stack-core2', 'm5stack-cores3': 'm5stack-cores3'}[b.id] || (wio ? 'seeed_wio_terminal' : pico ? chip == 'RP2040' ? 'rpipico' : 'rpipico2' : FAMILY[chip] || 'esp32dev');
  return [`; ${say(P.name)} for ${boardName(b)}`, ...(any ? ['; Change "board" to the one you use.'] : []), '[platformio]', 'src_dir = .', '', '[env:display]',
    'platform = ' + (wio ? 'atmelsam' : pico ? 'https://github.com/maxgerhardt/platform-raspberrypi.git' : 'https://github.com/pioarduino/platform-espressif32/releases/download/61.04.00/platform-espressif32.zip'), 'framework = arduino', 'board = ' + board,
    ...(esp ? ['board_build.partitions = huge_app.csv'] : pico ? ['board_build.core = earlephilhower'] : []), 'monitor_speed = 115200', 'lib_deps =', '    ' + LIBRARY + '/Epixo.zip', ...needs.flatMap(n => PACKAGES[n]).map(x => '    ' + x), ''].join('\n');
}
const isMono = b => Pixels.paletteFor(b) == 'mono' || /paper/i.test(b.panel || '') && /black and white$/i.test(b.colours || '');
const span = w => Math.max(100, Math.min(60000, String(w.times || '').split(',').map(Number).filter(n => n > 0).reduce((a, n, i, l) => a + (l.length == 1 ? n * (w.frames || 1) : n), 0) || 1200));
// How many lines a label takes, breaking at spaces the way LVGL does.
function wrapped(w, room) {
  const f = E.faceOf(w), wide = t => E.measureText(w.font, t, f); let n = 0;
  for (const line of String(w.text || '').split('\n')) { let at = ''; n++; for (const word of line.split(' ')) { const t = at ? at + ' ' + word : word; if (at && wide(t) > room) { n++; at = word; } else at = t; const long = wide(at); if (long > room && room > 0) { n += Math.ceil(long / room) - 1; at = at.slice(-Math.max(1, Math.floor(at.length * (long % room) / long))); } } }
  return Math.max(1, n);
}
// Whether a display can be driven by a sketch at all: monitors and USB screens cannot.
const fits = b => !/hdmi|usb/.test((E.BOARDS.find(x => x.id == b.id) || b).bus || '');
const API = {make, fits, displayOf, FONTS, ICONS, LIBRARY};
if (typeof module == 'object' && module.exports) module.exports = API; else root.EpixoProject = API;
})(typeof window == 'object' ? window : globalThis);
