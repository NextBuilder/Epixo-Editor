// Epixo on top of U8g2, which knows nearly every one-colour display.
#include <U8g2lib.h>
#include <Wire.h>
#include <Epixo.h>
#include <epixo/bridges/U8g2.h>
#include <epixo/fonts/Pixel.h>

U8G2_SH1106_128X64_NONAME_1_HW_I2C u8g2(U8G2_R0);
epx::OnU8g2 display(u8g2, 128, 64);
epx::Screen<> screen(display, epx::monoTheme(epx::font::Pixel6x10));

epx::Page home(screen);
epx::Label title(home, 0, 0, 80, 10, "Hello");
epx::Number number(home, 0, 24, 70, 20, "%");
epx::Gauge gauge(home, 76, 10, 48);

void setup() {
  u8g2.begin();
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
