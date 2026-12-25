// Writes every test project as a sketch for the Epixo library, with its display kept in memory.
const fs = require('fs'), path = require('path'), X = require('../apps/editor/studio/project.js'), E = require('../apps/editor/core.js');
const cases = path.join(__dirname, 'cases'), out = process.argv[2], only = process.argv.slice(3), ttf = path.join(__dirname, 'fonts/bebas-neue.ttf');
for (const n of fs.readdirSync(cases)) {
  if (only.length && !only.includes(n)) continue;
  const p = JSON.parse(fs.readFileSync(path.join(cases, n, 'project.json'))), d = path.join(out, n), r = X.make(p, () => fs.existsSync(ttf) && fs.readFileSync(ttf)), text = f => (r.files.find(x => x.name == f) || {text: ''}).text;
  fs.mkdirSync(d, {recursive: true});
  for (const f of r.files) fs.writeFileSync(path.join(d, f.name), f.text);
  fs.mkdirSync(d + '/real', {recursive: true}); fs.renameSync(d + '/display.h', d + '/real/display.h');
  const real = text('display.h'), theme = real.match(/^epx::Screen<> screen\(display, (.*)\);$/m)[1], mono = /mono|paper/.test(theme);
  fs.writeFileSync(d + '/display.h', ['#pragma once', '#include "host.h"', ...real.split('\n').filter(l => /fonts\/|"assets/.test(l)), `inline MemoryDisplay display(${p.board.w}, ${p.board.h}, ${mono});`, `inline epx::Screen<4000, 1> screen(display, ${theme});`, ''].join('\n'));
  const acts = E.actionsOf(p), live = path.join(cases, n, 'live.h'), pages = p.screens.map(s => 'ui_' + E.ident(s.name));
  fs.writeFileSync(d + '/main.cpp', ['#include "ui.h"', ...acts.map(a => `void ui_action_${a}(epx::Widget&) {}`), 'int main(int, char** to) {', '  epx::still = true;', '  ui_begin();', '  screen.begin();', '  run(screen, 100);', ...(fs.existsSync(live) ? [fs.readFileSync(live, 'utf8')] : []),
    '  char name[400];', ...pages.flatMap((g, i) => [`  screen.show(${g}, epx::Go::Cut);`, '  run(screen, 1200);', `  snprintf(name, sizeof name, "%s/${i}.ppm", to[1]);`, '  display.save(name);']), '}', ''].join('\n'));
  fs.writeFileSync(d + '/info.txt', [r.kind, p.screens.length, p.board.w, p.board.h, mono ? 1 : 0].join(' ') + '\n');
  if (r.notes.length) console.log(n + ': ' + r.notes.join(' '));
}
