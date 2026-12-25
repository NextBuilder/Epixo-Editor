import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
const require = createRequire(import.meta.url), E = require('../../apps/editor/core.js'), X = require('../../apps/editor/studio/project.js');
const src = f => fs.readFileSync(new URL('../../libraries/Epixo/src/epixo/' + f, import.meta.url), 'utf8');
const design = (id, templates = Object.keys(E.TPL)) => { const b = E.BOARDS.find(x => x.id == id), p = E.blank(b); p.name = 'Test'; templates.forEach(t => { p.cur = E.addTemplate(p, t, b.w, b.h, b.round)[0].id; }); return p; };
const file = (r, n) => (r.files.find(f => f.name == n) || {}).text;
const known = {};
const has = (header, name) => { known[header] = known[header] || src(header); assert.ok(new RegExp(`\\b${name}\\(`).test(known[header]), `${name} is not in ${header}`); };

test('every board gets a sketch that names only things the library has', () => {
  const seen = new Set();
  for (const b of E.BOARDS) {
    const p = design(b.id, ['charger']), r = X.make(p), d = file(r, 'display.h');
    seen.add(r.kind);
    for (const f of r.files) { assert.doesNotMatch(f.text, /undefined|NaN|\[object/, b.id + ' ' + f.name); assert.equal(f.text.split('{').length, f.text.split('}').length, b.id + ' ' + f.name); }
    for (const [, h] of d.matchAll(/#include <epixo\/(.+)>/g)) assert.ok(fs.existsSync(new URL('../../libraries/Epixo/src/epixo/' + h, import.meta.url)), h);
    assert.match(d, /epx::Screen<> screen\(/);
  }
  assert.deepEqual([...seen].sort(), ['espanel', 'lovyan', 'm5', 'native', 'paper', 'yours']);
});

test('fonts and icons of every design exist in the library', () => {
  for (const [h, n] of Object.values(X.FONTS)) { has(`fonts/${h}.h`, n); has(`fonts/${h}.h`, n + 'Digits'); }
  for (const id of ['waveshare-esp32-s3-touch-lcd-4-3', 'waveshare-esp32-s3-touch-amoled-1-75', 'generic-0-96-inch-oled', 'generic-2-9-inch-e-paper']) {
    const ui = file(X.make(design(id)), 'ui.h');
    for (const [, set, n] of ui.matchAll(/epx::icon(Bold|Solid)::(\w+)/g)) has(`icons/${set}.h`, n);
    for (const [, n] of ui.matchAll(/epx::moving::(\w+)/g)) has('icons/Moving.h', n);
  }
  for (const k of Object.keys(E.ICONS)) assert.ok(X.ICONS[k], 'no icon for ' + k);
});

test('taps, actions and live values reach the sketch', () => {
  const p = design('waveshare-esp32-s3-touch-lcd-4-3', ['home', 'settings']), [a, b] = p.screens;
  a.widgets.push(E.mkW(p, 'button', {name: 'Go', action: 'start_pump', onTap: {to: b.id, anim: 'fade'}}), E.mkW(p, 'label', {name: 'Temp', text: '21.5 °C', live: 'temperature'}), E.mkW(p, 'label', {name: 'State', text: 'Ready', live: 'state'}));
  const r = X.make(p), ui = file(r, 'ui.h'), ino = file(r, 'Test.ino');
  assert.match(ui, new RegExp(`ui_action_start_pump\\(w\\); screen\\.show\\(ui_${E.ident(b.name)}, epx::Go::Fade\\)`));
  assert.match(ino, /void ui_action_start_pump\(epx::Widget& w\) \{/);
  assert.match(ui, /void ui_set_temperature\(float value\) \{\n  ui_number\(\w+, "", value, 1, " °C"\);/);
  assert.match(ui, /void ui_set_state\(const char\* text\)/);
});

test('text cannot break out of the code', () => {
  const p = design('waveshare-esp32-s3-touch-lcd-4-3', ['home']); p.name = '*/ x\n#error';
  p.screens[0].widgets.push(E.mkW(p, 'label', {name: 'Bad', text: '"); system("x"); //\n\\'}));
  const r = X.make(p); assert.match(file(r, 'ui.h'), /"\\"\); system\(\\"x\\"\); \/\/\\n\\\\"/);
  for (const f of r.files) assert.doesNotMatch(f.text, /^#error/m);
});

test('one-colour displays get plain black and white', () => {
  const ui = file(X.make(design('generic-0-96-inch-oled')), 'ui.h');
  for (const [, c] of ui.matchAll(/\.back\((0x\w+)\)/g)) assert.ok(['0x000000', '0xFFFFFF'].includes(c), c);
});
