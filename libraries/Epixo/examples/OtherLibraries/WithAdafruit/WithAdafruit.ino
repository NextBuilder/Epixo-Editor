// Epixo on top of any display Adafruit GFX supports. The first few lines of setup() start it as usual.
#include <Adafruit_ST7789.h>
#include <Epixo.h>
#include <epixo/bridges/Adafruit_GFX.h>
#include <epixo/fonts/Inter.h>

Adafruit_ST7789 tft(5 /* CS */, 16 /* DC */, 17 /* RST */);
epx::OnAdafruit<Adafruit_ST7789> display(tft, 240, 320);
epx::Screen<> screen(display, epx::lightTheme(epx::font::Inter, epx::font::InterSemiBold));

epx::Page home(screen);
epx::Label title(home, 16, 16, 200, 24, "Hello");
epx::Gauge gauge(home, 40, 60, 160);
epx::Number number(home, 60, 110, 120, 60, "%");

void setup() {
  tft.init(240, 320);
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
