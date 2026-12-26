// The example sketches of the Epixo library in one web module. The sketches and the library are the originals:
// only the display, the touch and the clock come from the page.
#include "Arduino.h"
#include "page.h"
#include <epixo/displays/SpiBus.h>
#include <epixo/displays/ST7789.h>
#include <epixo/displays/ILI9341.h>
#include <epixo/displays/GC9A01.h>
#include <epixo/displays/CO5300.h>
#include <epixo/displays/DmaBus.h>
#include <epixo/displays/I2cBus.h>
#include <epixo/displays/SSD1306.h>
#include <epixo/displays/EPaper.h>
#include <epixo/touch/FT6236.h>
#include <epixo/inputs/Knob.h>
#include <epixo/inputs/PushButton.h>
#include <epixo/fonts/BarlowCondensed.h>
#include <epixo/fonts/Exo2Italic.h>
#include <epixo/fonts/Inter.h>
#include <epixo/fonts/Numbers.h>
#include <epixo/fonts/Pixel.h>
#include <epixo/icons/Bold.h>
#include <epixo/icons/Moving.h>
#include <epixo/icons/Solid.h>

#define ESP32 1  // the watch asks for it

static uint32_t now = 0, seed = 7;
extern "C" uint32_t epx_millis() { return now; }
uint32_t millis() { return now; }
long random(long top) { seed = seed * 1103515245u + 12345u; return top > 0 ? long((seed >> 8) % uint32_t(top)) : 0; }
bool epx::PageTouch::on = false;
int epx::PageTouch::x = 0, epx::PageTouch::y = 0;

#pragma clang diagnostic ignored "-Wmacro-redefined"
namespace charging {
#include "ChargingStation/ChargingStation.ino"
}
namespace watch {
#include "WatchFace/WatchFace.ino"
}
namespace thermostat {
#include "RoundThermostat/RoundThermostat.ino"
}
namespace home {
#include "SmartHome/SmartHome.ino"
}
namespace weather {
#include "WeatherStation/WeatherStation.ino"
}
namespace oled {
#include "SmallOled/SmallOled.ino"
}
namespace paper {
#include "PaperPanel/PaperPanel.ino"
}

namespace bank {
#include "PowerBank/PowerBank.ino"
}

struct Demo { void (*setup)(); void (*loop)(); epx::PageDisplay& display; epx::Stage& stage; int w, h; };
#define DEMO(n) {n::setup, n::loop, n::display, n::screen, 0, 0}
static Demo demos[] = {DEMO(charging), DEMO(watch), DEMO(thermostat), DEMO(home), DEMO(weather), DEMO(oled), DEMO(paper), DEMO(bank)};
static epx::PageTouch finger;

#define EXPORT(name) __attribute__((export_name(#name))) extern "C"
EXPORT(demo_start) void demo_start(int i, uint32_t ms) { now = ms; Demo& d = demos[i]; d.stage.input(finger); d.setup(); d.w = d.display.width(); d.h = d.display.height(); }
// Draws the screen with this many pixels from side to side. Displays of one colour keep their own pixels.
EXPORT(demo_size) void demo_size(int i, int w) {
  Demo& d = demos[i];
  if (d.display.mono() || w == d.display.width()) return;
  d.display.resize(w, (d.h * w + d.w / 2) / d.w);
  d.stage.scale(epx::Fix(w) / epx::Fix(d.w));
}
// One turn of loop(). Says whether anything on the glass changed.
EXPORT(demo_loop) int demo_loop(int i, uint32_t ms, int down, int x, int y) {
  now = ms;
  epx::PageTouch::on = down; epx::PageTouch::x = x; epx::PageTouch::y = y;
  demos[i].display.changed = false;
  demos[i].loop();
  return demos[i].display.changed;
}
EXPORT(demo_pixels) uint32_t* demo_pixels(int i) { return demos[i].display.px; }
EXPORT(demo_width) int demo_width(int i) { return demos[i].display.width(); }
EXPORT(demo_height) int demo_height(int i) { return demos[i].display.height(); }
