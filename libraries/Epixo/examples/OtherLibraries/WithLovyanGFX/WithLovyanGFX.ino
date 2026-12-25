// Epixo on top of LovyanGFX. M5GFX and M5Unified work the same way:
//   #include <M5Unified.h>, then epx::OnLovyan<M5GFX> display(M5.Display);
#include <LovyanGFX.hpp>
#include <LGFX_AUTODETECT.hpp>
#include <Epixo.h>
#include <epixo/bridges/LovyanGFX.h>
#include <epixo/fonts/Inter.h>

LGFX tft;
epx::OnLovyan<LGFX> display(tft);
epx::LovyanTouch<LGFX> touch(tft);
epx::Screen<> screen(display, epx::lightTheme(epx::font::Inter, epx::font::InterSemiBold));

epx::Page home(screen);
epx::Label title(home, 16, 16, 200, 24, "Hello");
epx::Gauge gauge(home, 40, 60, 160);
epx::Number number(home, 60, 110, 120, 60, "%");

void setup() {
  tft.init();
  screen.input(touch);
  screen.begin();
}

void loop() {
  static uint32_t next = 0;
  if (millis() >= next) {
    next = millis() + 1500;
    int value = random(101);
    gauge.set(value);
    number.set(value);
  }
  screen.update();
}
