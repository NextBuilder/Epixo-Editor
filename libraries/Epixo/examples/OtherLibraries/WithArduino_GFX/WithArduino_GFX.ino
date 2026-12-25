// Epixo on top of GFX Library for Arduino, which also drives RGB and MIPI-DSI panels.
// Put your own bus and display here, the way its examples do.
#include <Arduino_GFX_Library.h>
#include <Epixo.h>
#include <epixo/bridges/Arduino_GFX.h>
#include <epixo/fonts/Inter.h>

Arduino_DataBus* bus = new Arduino_HWSPI(16 /* DC */, 5 /* CS */);
Arduino_GFX* gfx = new Arduino_ST7789(bus, 17 /* RST */, 0, true, 240, 320);
epx::OnArduino_GFX display(*gfx, 240, 320);
epx::Screen<> screen(display, epx::lightTheme(epx::font::Inter, epx::font::InterSemiBold));

epx::Page home(screen);
epx::Label title(home, 16, 16, 200, 24, "Hello");
epx::Gauge gauge(home, 40, 60, 160);
epx::Number number(home, 60, 110, 120, 60, "%");

void setup() {
  gfx->begin();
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
