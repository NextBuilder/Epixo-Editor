// Takes every piece of code out of the guides, so that run.sh can check that it compiles.
const fs = require('fs'), path = require('path'), [root, out] = process.argv.slice(2);
fs.writeFileSync(path.join(out, 'top.h'), `#include <Epixo.h>
#include <epixo/displays/SpiBus.h>
#include <epixo/displays/I2cBus.h>
#include <epixo/displays/ST7789.h>
#include <epixo/displays/EPaper.h>
#include <epixo/touch/CST816.h>
#include <epixo/inputs/PushButton.h>
#include <epixo/inputs/Knob.h>
#include <epixo/fonts/Inter.h>
#include <epixo/fonts/InterGreek.h>
#include <epixo/fonts/Numbers.h>
#include <epixo/icons/Line.h>
#include <epixo/icons/Solid.h>
#include <epixo/icons/Moving.h>
using namespace epx;
epx::SpiBus bus(5, 16, 17);
epx::ST7789 display(bus);
epx::Screen<> screen(display, epx::lightTheme(epx::font::Inter, epx::font::InterSemiBold));
epx::Theme look = screen.theme();
epx::Page home(screen), settings(screen);
epx::Card card(home, 0, 0, 10, 10);
epx::Label title(home, 0, 0, 10, 10);
extern epx::Canvas& c;
extern const epx::Image Photo;
extern const epx::Film Walk;
void redraw(); void showLogo(); void showTitle(); void showHome();
`);
const names = 'extern int x0, y0, x1, y1, cx, cy, r, middle, edge, fromAngle, toAngle; extern epx::Color from, to, a, b;\n';
let n = 0;
for (const f of ['README.md', ...fs.readdirSync(path.join(root, 'docs')).map(d => 'docs/' + d)]) for (const [, code] of fs.readFileSync(path.join(root, f), 'utf8').matchAll(/```cpp\n([\s\S]*?)```/g)) {
  const line = `#line 1 "${f} piece ${++n}"\n`, file = path.join(out, `piece${n}`), inside = code.replace(/^#include.*$/gm, '');
  // Some pieces stand alone, some stand between functions and some inside one.
  fs.writeFileSync(file + 'a.cpp', '#include <Epixo.h>\n' + line + code);
  fs.writeFileSync(file + 'b.cpp', '#include "top.h"\nnamespace piece {\n' + names + `${line}${inside}\n}\n`);
  fs.writeFileSync(file + 'c.cpp', '#include "top.h"\nnamespace piece {\n' + names + `void piece() {\n${line}${inside}\n}\n}\n`);
}
console.log(n);
