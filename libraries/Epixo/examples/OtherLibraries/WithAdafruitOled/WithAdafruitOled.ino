// Epixo on top of a one-colour display from Adafruit.
#include <Adafruit_SSD1306.h>
#include <Epixo.h>
#include <epixo/bridges/Adafruit_GFX.h>
#include <epixo/fonts/Pixel.h>

Adafruit_SSD1306 oled(128, 64, &Wire);
epx::OnAdafruitMono<Adafruit_SSD1306> display(oled, 128, 64);
epx::Screen<> screen(display, epx::monoTheme(epx::font::Pixel6x10));

epx::Page home(screen);
epx::Label title(home, 0, 0, 80, 10, "Hello");
epx::Number number(home, 0, 24, 70, 20, "%");
epx::Gauge gauge(home, 76, 10, 48);

void setup() {
  oled.begin(SSD1306_SWITCHCAPVCC, 0x3C);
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
