// Epixo on top of TFT_eSPI, with the display settings you already have in its User_Setup.
#include <TFT_eSPI.h>
#include <Epixo.h>
#include <epixo/bridges/TFT_eSPI.h>
#include <epixo/fonts/Inter.h>

TFT_eSPI tft;
epx::OnTFT_eSPI display(tft);
epx::Screen<> screen(display, epx::lightTheme(epx::font::Inter, epx::font::InterSemiBold));

epx::Page home(screen);
epx::Label title(home, 16, 16, 200, 24, "Hello");
epx::Gauge gauge(home, 40, 60, 160);
epx::Number number(home, 60, 110, 120, 60, "%");

void setup() {
  tft.init();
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
