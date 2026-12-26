const E = require('../apps/editor/core.js');
const fs = require('fs'), path = require('path'), zlib = require('zlib');

// A PNG data URL drawn from a pixel function, for testing image widgets.
function png(w, h, px) {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = px(x, y); raw.set(c, y * (w * 4 + 1) + 1 + x * 4); }
  const crcT = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; crcT[n] = c >>> 0; }
  const crc = b => { let c = 0xFFFFFFFF; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]), c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = 6;
  return 'data:image/png;base64,' + Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]).toString('base64');
}
const dot = png(64, 64, (x, y) => { const d = Math.hypot(x - 31.5, y - 31.5); return [255, Math.round(x * 4), Math.round(y * 4), d < 28 ? 255 : d < 32 ? Math.round((32 - d) * 64) : 0]; });
const photo = png(120, 80, (x, y) => [Math.round(x * 2.1), Math.round(255 - y * 3), Math.round((x ^ y) & 255), 255]);
function inputs(p, s, b) {
  const add = (t, pr) => { const w = E.mkW(p, t, pr); s.widgets.push(w); return w; };
  const u = Math.min(b.w, b.h) / 100;
  add('roller', {x: Math.round(u * 4), y: Math.round(u * 4), w: Math.round(b.w * .4), h: Math.round(u * 30), value: 2, font: E.F(u * 4.5), action: 'mode'});
  add('textarea', {x: Math.round(b.w * .5), y: Math.round(u * 4), w: Math.round(b.w * .46), h: Math.round(u * 11), text: 'Password', password: true, font: E.F(u * 4), action: 'join'});
  add('image', {x: Math.round(b.w * .5), y: Math.round(u * 17), w: Math.round(u * 18), h: Math.round(u * 18), image: {src: dot}, action: 'logo'});
  add('image', {x: Math.round(b.w * .72), y: Math.round(u * 17), w: Math.round(u * 16), h: Math.round(u * 11), image: {src: photo}});
  add('image', {x: Math.round(u * 4), y: Math.round(u * 36), w: Math.round(u * 12), h: Math.round(u * 10)});
  add('keyboard', {x: 0, y: Math.round(b.h * .55), w: b.w, h: b.h - Math.round(b.h * .55), font: E.F(u * 4)});
}
const out = path.join(__dirname, 'cases');
const boards = [
  ['ws43', E.BOARDS.find(b => b.name == 'ESP32-S3-Touch-LCD-4.3'), 0],
  ['amoled175', E.BOARDS.find(b => b.name == 'ESP32-S3-Touch-AMOLED-1.75'), 0],
  ['cyd_land', E.BOARDS.find(b => b.name == 'ESP32-2432S028R'), 90],
  ['cyd_port', E.BOARDS.find(b => b.name == 'ESP32-2432S028R'), 0],
  ['ws169', E.BOARDS.find(b => b.name == 'ESP32-S3-Touch-LCD-1.69'), 0],
  ['tamoled', E.BOARDS.find(b => b.name == 'T-Display-S3 AMOLED'), 0],
  ['tab5', E.BOARDS.find(b => b.name == 'Tab5'), 0],
  ['oled096', E.BOARDS.find(b => b.id == 'generic-0-96-inch-oled'), 0],
  ['epaper29', E.BOARDS.find(b => b.id == 'waveshare-2-9inch-e-paper'), 0],
  ['epaper73', E.BOARDS.find(b => b.colours == 'Six colours' && b.w == 800 && b.h == 480), 0]
];
const cases = [];
const LIVE = {art: [['pump', 0]], live: [['temperature', 23.46], ['temperature', -4.04], ['humidity', 130], ['humidity', 61.5], ['co2', 1234], ['co2', 640], ['door', 1], ['mode', 2], ['status', 'Back "online" 100%'], ['level', 0.6], ['lost', NaN]]};
for (const [bk, b0, rot] of boards) {
  const b = E.withRotation(b0, rot);
  for (const t of Object.keys(E.TPL)) {
    const p = E.blank(b); p.name = t + ' ' + bk;
    const ss = E.addTemplate(p, t, b.w, b.h, b.round); p.cur = ss[0].id;
    cases.push([t + '_' + bk, p]);
  }
}
{
  const b = E.BOARDS.find(x => x.name == 'ESP32-S3-Touch-LCD-4.3');
  const p = E.blank(b); p.name = 'kitchen sink';
  const s1 = E.mkScreen(p, 'Main', '#F2F3F7'), s2 = E.mkScreen(p, 'Second Page', '#101418'), s3 = E.mkScreen(p, '3rd', '#FFF4EE'), finish = E.mkScreen(p, 'Finish', '#000000');
  const add = (s, t, pr) => { const w = E.mkW(p, t, pr); s.widgets.push(w); return w; };
  add(s1, 'panel', {x: 10, y: 10, w: 380, h: 220, radius: 30, border: 3, borderColor: '#FF0000', shadow: true});
  add(s1, 'label', {x: 20, y: 20, w: 200, h: 40, text: 'Left "quoted"\\ text', font: 22, align: 'left', valign: 'center'});
  add(s1, 'label', {x: 20, y: 70, w: 200, h: 60, text: 'Centre\nTwo lines', font: 18, align: 'center', valign: 'top', bg: '#DDEEFF', radius: 10});
  add(s1, 'label', {x: 20, y: 140, w: 200, h: 50, text: 'Right bottom', font: 14, align: 'right', valign: 'bottom', opacity: 60, action: 'fan'});
  add(s1, 'label', {x: 230, y: 20, w: 140, h: 30, text: 'Hidden', hidden: true});
  add(s1, 'button', {x: 420, y: 20, w: 160, h: 56, text: 'Go next', font: 24, onTap: {to: s2.id, anim: 'fade'}, action: 'next_pressed'});
  add(s1, 'button', {x: 600, y: 20, w: 56, h: 56, text: '+', radius: 28, bg: '#FFFFFF', fg: '#0E1525', font: 30});
  add(s1, 'icon', {x: 680, y: 20, w: 48, h: 48, icon: 'wifi', onTap: {to: s3.id, anim: 'over_right'}});
  add(s1, 'switch', {x: 420, y: 100, w: 70, h: 40, checked: false, action: 'fan'});
  add(s1, 'switch', {x: 500, y: 100, w: 70, h: 40, checked: true, accent: '#FF2D55'});
  add(s1, 'slider', {x: 420, y: 170, w: 300, h: 12, value: 33, min: -50, max: 50, action: 'brightness'});
  add(s1, 'checkbox', {x: 420, y: 210, w: 220, h: 32, text: 'Unchecked', checked: false, action: 'auto_mode'});
  add(s1, 'checkbox', {x: 420, y: 250, w: 220, h: 32, text: 'Checked box', checked: true, font: 20});
  add(s1, 'dropdown', {x: 20, y: 250, w: 220, h: 50, options: 'One\nTwo\nThree "3"', action: 'room'});
  add(s1, 'arc', {x: 20, y: 310, w: 150, h: 150, value: 80});
  add(s1, 'arc', {x: 190, y: 310, w: 120, h: 120, value: 10, showValue: false, thick: 30, accent: '#00AA00'});
  add(s1, 'bar', {x: 330, y: 320, w: 200, h: 16, value: 70, radius: 0});
  add(s1, 'chart', {x: 330, y: 350, w: 250, h: 110, data: '5, -3, 10, 7 , 12,4'});
  add(s1, 'spinner', {x: 600, y: 330, w: 70, h: 70, thick: 8});
  add(s1, 'led', {x: 700, y: 330, w: 30, h: 30, checked: false, accent: '#FF0000'});
  add(s1, 'led', {x: 740, y: 330, w: 30, h: 30, checked: true});
  add(finish, 'panel', {x: 20, y: 20, w: 240, h: 140, radius: 20, bg: '#1FD0FF', bg2: '#0A5CFF', shadow: false});
  add(finish, 'button', {x: 280, y: 20, w: 200, h: 60, text: 'Start', radius: 14, bg: '#34E27A', bg2: '#0B8F4A', fg: '#001018'});
  add(finish, 'arc', {x: 20, y: 200, w: 200, h: 200, value: 64, thick: 22, flat: true, accent: '#34E27A', bg: '#0C2A18', fg: '#FFFFFF'});
  add(finish, 'arc', {x: 240, y: 200, w: 120, h: 120, value: 30, thick: 10, flat: true, showValue: false});
  add(finish, 'chart', {x: 400, y: 200, w: 340, h: 180, data: '3,6,4,9,7,12,8', flat: true, thick: 5, bg: '#14181E', accent: '#1FD0FF'});
  for (const ic of Object.keys(E.ICONS)) { const i = Object.keys(E.ICONS).indexOf(ic); add(s2, 'icon', {x: 10 + (i % 14) * 56, y: 10 + Math.floor(i / 14) * 60, w: 48, h: 48, icon: ic, fg: '#FFFFFF'}); }
  add(s2, 'label', {x: 10, y: 200, w: 760, h: 60, text: 'Back home', font: 48, fg: '#FFFFFF', onTap: {to: s1.id, anim: 'move_right'}});
  for (const f of E.FONTS) { const i = E.FONTS.indexOf(f); add(s3, 'label', {x: 10 + (i % 4) * 195, y: 10 + Math.floor(i / 4) * 90, w: 190, h: 80, text: 'Aa ' + f, font: f, align: 'center'}); }
  add(s3, 'panel', {x: 600, y: 400, w: 150, h: 60, radius: 12, shadow: false, opacity: 50, bg: '#0A6CFF'});
  const s4 = E.mkScreen(p, 'Inputs', '#F2F3F7'); inputs(p, s4, b);
  p.cur = s1.id;
  cases.push(['kitchen_sink', p]);
}
{
  const b = E.BOARDS.find(x => x.name == 'ESP32-2432S028R');
  const p = E.blank(b); p.name = 'inputs small';
  const s = p.screens[0] || E.mkScreen(p, 'Main', '#FFFFFF');
  inputs(p, s, b); p.cur = s.id;
  cases.push(['inputs_cyd', p]);
}
// Tabs at the top and bottom with widgets on every page, and tables that fit, scroll and wrap.
{
  const b = E.BOARDS.find(x => x.name == 'ESP32-S3-Touch-LCD-4.3'), p = E.blank(b); p.name = 'tabs';
  const add = (s, t, pr) => { const w = E.mkW(p, t, pr); s.widgets.push(w); return w; };
  const s = E.mkScreen(p, 'Tabs', '#F2F3F7'), s2 = E.mkScreen(p, 'Low bar', '#101418'), s3 = E.mkScreen(p, 'Tables', '#FFFFFF');
  add(s, 'tabs', {x: 0, y: 0, w: 480, h: 480, options: 'Now\nRooms & more\n"More"', thick: 52, font: 18, face: 'inter', action: 'tab_changed'});
  add(s, 'panel', {x: 20, y: 70, w: 440, h: 200, page: 0});
  add(s, 'label', {x: 40, y: 90, w: 300, h: 40, text: 'First page', page: 0, action: 'fan'});
  add(s, 'textarea', {x: 40, y: 150, w: 300, h: 50, text: 'Name', page: 0});
  add(s, 'image', {x: 360, y: 100, w: 80, h: 80, image: {src: dot}, page: 0});
  add(s, 'button', {x: 40, y: 300, w: 200, h: 60, onTap: {to: s2.id, anim: 'fade'}, page: 0});
  add(s, 'chart', {x: 40, y: 100, w: 380, h: 150, page: 1});
  add(s, 'arc', {x: 40, y: 270, w: 150, h: 150, page: 1});
  add(s, 'table', {x: 500, y: 20, w: 280, h: 160, options: 'Now | 21 C\nLater | "24" C\nNight', action: 'row'});
  add(s, 'keyboard', {x: 500, y: 240, w: 300, h: 240, font: 14});
  add(s2, 'tabs', {x: 20, y: 20, w: 760, h: 440, options: 'One\nTwo\nThree\nFour', valign: 'bottom', thick: 60, bg: '#1C1F26', fg: '#C5CAD3', accent: '#FF9F0A', opacity: 90});
  add(s2, 'table', {x: 60, y: 60, w: 500, h: 250, options: 'Room | Temp\nNorth | 21 C\nSouth | 24 C', bg: '#1C1F26', fg: '#FFFFFF', borderColor: '#3A3F4B', page: 0});
  add(s2, 'slider', {x: 60, y: 200, w: 300, h: 12, page: 2});
  add(s2, 'spinner', {x: 600, y: 60, w: 80, h: 80, page: 3});
  add(s3, 'table', {x: 10, y: 10, w: 380, h: 120, options: Array.from({length: 9}, (_, i) => 'Row ' + i + ' | ' + i * i).join('\n'), radius: 0, bg: '#EEF2F7'});
  add(s3, 'table', {x: 10, y: 160, w: 200, h: 200, options: 'A long name that wraps | 1\nB | 2', font: 20});
  add(s3, 'table', {x: 420, y: 10, w: 340, h: 300, options: 'Only one cell', face: 'inter', font: 24});
  p.cur = s.id;
  cases.push(['tabs', p]);
  // LVGL's XML module always opens the first tab, so tabs that start on another one are their own case.
  const q = E.blank(b); q.name = 'tabs open';
  const o = E.mkScreen(q, 'Open', '#F2F3F7'), put = (t, pr) => o.widgets.push(E.mkW(q, t, pr));
  put('tabs', {x: 40, y: 30, w: 700, h: 420, value: 2}); put('label', {x: 60, y: 100, w: 300, h: 40, text: 'Third page', page: 2}); put('switch', {x: 60, y: 160, w: 70, h: 40, page: 0});
  q.cur = o.id;
  cases.push(['tabs_open', q]);
}
// Every device font, its symbols and every size, on the widgets that draw text.
{
  const b = E.BOARDS.find(x => x.name == 'Tab5'), p = E.blank(b); p.name = 'fonts';
  const faces = Object.keys(E.FACES), add = (s, t, pr) => { const w = E.mkW(p, t, pr); s.widgets.push(w); return w; };
  for (let k = 0; k < faces.length; k += 4) {
    const s = E.mkScreen(p, 'Fonts ' + (k / 4 + 1), '#F2F3F7');
    faces.slice(k, k + 4).forEach((face, i) => {
      const y = i * 178 + 6, size = E.FONTS[(k + i) % E.FONTS.length], big = E.FONTS[E.FONTS.length - 1 - (k + i) % E.FONTS.length];
      add(s, 'label', {x: 10, y, w: 620, h: 60, text: 'AVATAR To Yes. ' + face, font: big, face, align: 'left', valign: 'center'});
      add(s, 'label', {x: 10, y: y + 62, w: 620, h: 54, text: ' !"#$%&\'()*+,-./0123456789:;<=>?@[\\]^_`{|}~', font: size, face, align: 'center', valign: 'top', bg: '#FFFFFF', radius: 8});
      add(s, 'label', {x: 10, y: y + 120, w: 620, h: 50, text: 'abcdefghijklmnopqrstuvwxyz ABCDEFGHIJKLMNOPQRSTUVWXYZ', font: size, face, valign: 'bottom'});
      add(s, 'button', {x: 640, y, w: 150, h: 60, text: 'Save', font: size, face});
      add(s, 'checkbox', {x: 640, y: y + 70, w: 200, h: 40, text: 'Checked', checked: true, font: size, face});
      add(s, 'dropdown', {x: 640, y: y + 118, w: 200, h: 54, options: 'One\nTwo', font: size, face});
      add(s, 'arc', {x: 850, y, w: 110, h: 110, value: 42, font: size, face});
      add(s, 'roller', {x: 970, y, w: 140, h: 120, options: 'Low\nMid\nHigh', value: 1, font: size, face});
      add(s, 'textarea', {x: 850, y: y + 120, w: 260, h: 56, text: 'Password', password: true, oneLine: true, font: size, face});
      if (i == 3) add(s, 'keyboard', {x: 1115, y: 0, w: 165, h: 700, font: size, face});
    });
  }
  const all = E.mkScreen(p, 'Sizes', '#FFFFFF');
  E.FONTS.forEach((f, i) => add(all, 'label', {x: 10 + (i % 3) * 420, y: 8 + Math.floor(i / 3) * 100, w: 400, h: 90, text: 'Wave 21.5 ' + f, font: f, face: faces[i % faces.length], valign: 'center'}));
  p.cur = p.screens[0].id;
  cases.push(['fonts', p]);
}
// Every shape, still pictures in every packing, and animations: Epixo's icons, moving paths, own frames, one-shot and uneven timing.
{
  const b = E.BOARDS.find(x => x.name == 'ESP32-S3-Touch-LCD-4.3'), p = E.blank(b); p.name = 'art';
  const add = (s, t, pr) => { const w = E.mkW(p, t, pr); s.widgets.push(w); return w; };
  const s = E.mkScreen(p, 'Shapes', '#F2F3F7'), a = E.mkScreen(p, 'Moving', '#FFFFFF'), d = E.mkScreen(p, 'Dark', '#101418');
  Object.keys(E.SHAPES).forEach((shape, i) => add(s, 'shape', {shape, x: 8 + (i % 8) * 98, y: 8 + Math.floor(i / 8) * 98, w: 60 + i % 4 * 8, h: 90 - i % 3 * 12, border: i % 3 * 2, borderColor: '#0E1525', turn: i % 5 * 15, bg: ['#0A6CFF', '#30B85A', '#FFAE1A'][i % 3], ...(shape == 'icon' ? {motion: 'sun', turn: 0} : {}), ...(i == 2 ? {onTap: {to: a.id, anim: 'fade'}} : {}), ...(i == 3 ? {action: 'star', opacity: 60} : {})}));
  [2, 4, 16, 256].forEach((colors, i) => add(s, 'image', {x: 10 + i * 130, y: 320, w: 101, h: 67, image: {src: i % 2 ? dot : photo}, colors}));
  add(s, 'image', {x: 540, y: 320, w: 120, h: 90, image: {src: dot}}); add(s, 'image', {x: 670, y: 320, w: 101, h: 101, image: {src: dot}, pixel: true});
  Object.keys(E.MOTIONS).slice(0, 33).forEach((m, i) => add(a, 'animation', {...E.playIcon(m, 'low'), x: 6 + (i % 11) * 72, y: 6 + Math.floor(i / 11) * 72, w: 40 + i % 5 * 6, h: 40 + i % 5 * 6}));
  const film = png(20, 80, (x, y) => [y * 3, x * 12, 200 - y, Math.hypot(x - 10, y % 20 - 10) < 3 + 2 * Math.floor(y / 20) ? 255 : 0]);
  add(a, 'animation', {x: 10, y: 240, w: 81, h: 80, motion: '', image: {src: film}, frames: 4, times: '30,100,50,45'}); add(a, 'animation', {x: 110, y: 240, w: 80, h: 80, motion: '', image: {src: film}, frames: 4, times: '40', loops: 2, colors: 0});
  add(a, 'animation', {x: 210, y: 240, w: 80, h: 80, motion: '', image: {src: film}, frames: 4, times: '35', pixel: true, action: 'film'}); add(a, 'animation', {x: 310, y: 240, w: 64, h: 64, motion: 'spin', path: 'M128,20L230,220H26Z', frames: 12, times: '50', colors: 4});
  add(a, 'animation', {x: 410, y: 240, w: 64, h: 64, motion: 'pulse', path: 'M128,20L230,220H26Z', frames: 10, times: '60', live: 'pump'});
  Object.keys(E.MOTIONS).slice(33).forEach((m, i) => add(d, 'animation', {...E.playIcon(m, 'low'), fg: '#F4F6FA', x: 6 + (i % 11) * 72, y: 6 + Math.floor(i / 11) * 72, w: 44, h: 44, loops: i % 6 == 5 ? 1 : 0}));
  p.cur = a.id;
  cases.push(['art', p]);
}
const cstr = s => JSON.stringify(s);
const fileOf = key => new Uint8Array(fs.readFileSync(path.join(__dirname, '../apps/editor/fonts', key + '.bin')));
// A font of the maker's own, next to a device font: every size, with letters that sit closer together, and one letter it lacks.
{
  const b = E.BOARDS.find(x => x.name == 'Tab5'), p = E.blank(b), id = 'own_0a1b2c3d4e', sizes = {}; p.name = 'own_font';
  const add = (s, t, pr) => { const w = E.mkW(p, t, pr); s.widgets.push(w); return w; };
  for (const z of E.FONTS) {
    const f = E.readFont(fileOf('bebas_neue_' + z));
    sizes[z] = E.packFont(E.CHARS.map(c => { const g = f.glyph(c); return c == 0x7E || !g ? null : {...g, px: Array.from({length: g.w * g.h}, (_, i) => f.bitmap[g.at + (i >> 1)] >> (i & 1 ? 0 : 4) & 15)}; }));
  }
  const at = c => E.CHARS.indexOf(c.charCodeAt(0)), kern = E.CHARS.map(() => E.CHARS.map(() => 0));
  for (const [a, c, v] of [['A', 'V', -60], ['V', 'A', -60], ['T', 'o', -45], ['T', 'e', -45], ['L', 'T', -80], ['r', 'n', 25]]) kern[at(a)][at(c)] = v;
  p.fonts = {[id]: {n: 'Bebas "Neue"', ext: 'woff', kern: E.packKern(kern), sizes}}; E.useOwnFonts(p); p.face = id;
  const s = E.mkScreen(p, 'Mine', '#F2F3F7'), all = E.mkScreen(p, 'Sizes', '#FFFFFF');
  add(s, 'label', {x: 10, y: 10, w: 700, h: 60, text: 'AVATAR To LT rn 21.5 °C ~ •', font: 48, align: 'left'});
  add(s, 'label', {x: 10, y: 80, w: 700, h: 90, text: 'Long text in your own font wraps to the next line when it does not fit', font: 24});
  add(s, 'button', {x: 10, y: 190, w: 170, h: 60, text: 'Save', font: 22}); add(s, 'dropdown', {x: 200, y: 190, w: 200, h: 54, options: 'One\nTwo', font: 20});
  add(s, 'arc', {x: 420, y: 190, w: 150, h: 150, value: 42, font: 30}); add(s, 'checkbox', {x: 10, y: 270, w: 220, h: 40, text: 'Checked', checked: true, font: 18});
  add(s, 'table', {x: 10, y: 360, w: 560, h: 200, options: 'Room,Now\nKitchen,21 °C', font: 18}); add(s, 'label', {x: 600, y: 200, w: 400, h: 50, text: 'And a device font', font: 28, face: 'inter'});
  E.FONTS.forEach((f, i) => add(all, 'label', {x: 10 + (i % 3) * 420, y: 8 + Math.floor(i / 3) * 100, w: 400, h: 90, text: 'Wave 21.5 LT ' + f, font: f, valign: 'center'}));
  p.cur = s.id;
  cases.push(['own_font', p]);
}
// Readings from sensors on every widget that can show one, on two screens and inside tabs.
{
  const b = E.BOARDS.find(x => x.id == 'waveshare-esp32-s3-touch-lcd-4.3') || E.BOARDS.find(x => x.w == 800 && x.h == 480), p = E.blank(b); p.name = 'live';
  const add = (s, t, pr) => { const w = E.mkW(p, t, pr); s.widgets.push(w); return w; };
  const s = E.mkScreen(p, 'Now', '#F2F3F7'), s2 = E.mkScreen(p, 'More', '#0B0B0F');
  add(s, 'label', {x: 10, y: 10, w: 260, h: 60, text: '21.5 °C', font: 40, live: 'temperature'}); add(s, 'label', {x: 280, y: 10, w: 300, h: 30, text: 'Outside is -3 degrees, 100% sure', font: 16, live: 'temperature'});
  add(s, 'arc', {x: 10, y: 90, w: 150, h: 150, value: 45, min: 0, max: 100, showValue: true, live: 'humidity'}); add(s, 'bar', {x: 180, y: 100, w: 200, h: 20, value: 45, live: 'humidity'}); add(s, 'slider', {x: 190, y: 150, w: 180, h: 16, value: 20, live: 'humidity'});
  add(s, 'chart', {x: 400, y: 60, w: 380, h: 200, data: '400,420,410,500,640,600', live: 'co2'}); add(s, 'label', {x: 600, y: 10, w: 180, h: 30, text: 'CO2 420 ppm', font: 20, live: 'CO2'});
  add(s, 'switch', {x: 10, y: 270, w: 70, h: 40, live: 'door'}); add(s, 'checkbox', {x: 100, y: 270, w: 160, h: 40, text: 'Door open', live: 'door'}); add(s, 'led', {x: 280, y: 270, w: 36, h: 36, checked: false, live: 'door'});
  add(s, 'dropdown', {x: 10, y: 340, w: 180, h: 50, options: 'Off\nEco\nBoost', live: 'mode'}); add(s, 'roller', {x: 210, y: 330, w: 160, h: 130, options: 'Off\nEco\nBoost', value: 1, live: 'mode'});
  add(s, 'label', {x: 400, y: 280, w: 380, h: 40, text: 'Waiting', font: 24, live: 'status'}); add(s, 'label', {x: 400, y: 330, w: 380, h: 40, text: '--', font: 24, live: 'level'}); add(s, 'arc', {x: 400, y: 380, w: 90, h: 90, value: 3, max: 10, showValue: false, live: 'level'});
  add(s, 'label', {x: 520, y: 390, w: 250, h: 40, text: 'Wind 3.25 m/s', font: 24, live: 'lost'});
  const tabs = add(s2, 'tabs', {x: 20, y: 20, w: 760, h: 300, value: 0});
  add(s2, 'label', {x: 40, y: 100, w: 300, h: 50, text: '19.75', font: 32, live: 'temperature', page: 0}); add(s2, 'bar', {x: 40, y: 180, w: 300, h: 20, value: 5, min: -20, max: 40, live: 'temperature', page: 0}); add(s2, 'label', {x: 40, y: 340, w: 400, h: 40, text: 'Plain', live: 'status', fg: '#FFFFFF'});
  p.cur = s.id;
  cases.push(['live', p]);
}
fs.rmSync(out, {recursive: true, force: true});
const bytesOf = f => E.ownFile(f.face, f.size) || fileOf(f.key);
for (const [name, p] of cases) {
  const d = path.join(out, name); fs.mkdirSync(d, {recursive: true});
  fs.writeFileSync(d + '/project.json', JSON.stringify(p));
  const live = LIVE[name] || [], charts = new Map(), text = v => typeof v == 'string' ? cstr(v) : Number.isNaN(v) ? '0.0f / 0.0f' : v.toFixed(3) + 'f';
  const c = live.map(([k, v]) => '    ui_set_' + k + '(' + text(v) + ');').join('\n') + '\n';
  if (live.length) fs.writeFileSync(d + '/live.h', c);
  fs.writeFileSync(d + '/script.txt', [E.toScript(p), ...live.map(([k, v]) => E.liveScript(p, k, v, charts)), ''].join('\n'));
  // Readings arrive right after the screens are made.
  for (const [f, lvgl] of [['ui.c', 9], ['ui_v8.c', 8], ['ui_v96.c', 96]]) { const code = E.genC(p, {lvgl}); fs.writeFileSync(d + '/' + f, live.length ? code.replace(/(void ui_init\(void\)\n\{\n[^}]*)\}/, '$1' + c.replace(/\$/g, '$$$$') + '}') : code); }
  fs.writeFileSync(d + '/ui.h', E.genH(p));
  const own = E.usedFaces(p); fs.mkdirSync(d + '/fonts', {recursive: true});
  own.forEach(f => { fs.writeFileSync(d + '/fonts/' + f.name + '.c', E.genFontC(f, bytesOf(f))); fs.writeFileSync(d + '/fonts/' + f.key + '.bin', bytesOf(f)); if (E.faceInfo(f.face).own) fs.copyFileSync(__dirname + '/fonts/bebas-neue.woff', d + '/fonts/' + f.face + '.woff'); });
  if (own.length) { fs.writeFileSync(d + '/epixo_fonts.c', E.genFontTable(p)); fs.writeFileSync(d + '/xml_fonts.inc', own.map(f => 'lv_xml_register_font(NULL, "' + f.name + '", &' + f.name + ');').join('\n') + '\n'); }
  fs.writeFileSync(d + '/ui.py', E.genPy(p) + live.map(([k, v]) => 'set_' + k + '(' + (typeof v == 'string' ? cstr(v) : Number.isNaN(v) ? 'None' : v) + ')\n').join(''));
  const xs = E.genXML(p); fs.mkdirSync(d + '/xml', {recursive: true}); xs.forEach(x => fs.writeFileSync(d + '/xml/' + x.name + '.xml', x.xml)); fs.writeFileSync(d + '/xml/index.txt', xs.map(x => x.name).join('\n') + '\n'); fs.writeFileSync(d + '/xml/skipped.txt', [...xs.skipped, ...xs.firstTab].join('\n'));
  fs.writeFileSync(d + '/xml_loader.c', [...xs.map(x => 'const char epixo_xml_' + x.name + '[] = ' + cstr(x.xml) + ';'), E.genXMLLoader(p), 'const char * xml_names[] = {' + xs.map(x => cstr(x.name)).join(', ') + ', NULL};', 'void xml_live(void)', '{', c + '}', ''].join('\n'));
  const y = E.genYAML(p); fs.writeFileSync(d + '/epixo.yaml', y.yaml);
  y.files.forEach(f => { fs.mkdirSync(path.dirname(d + '/' + f.name), {recursive: true}); fs.writeFileSync(d + '/' + f.name, f.bytes); });
  fs.writeFileSync(d + '/screens.txt', p.screens.map(s => E.ident(s.name).toLowerCase()).join('\n') + '\n');
  fs.writeFileSync(d + '/meta.txt', [p.board.w, p.board.h, p.screens.map(s => E.sid(s.id)).join(',')].join(' '));
}
console.log(cases.length + ' cases');
