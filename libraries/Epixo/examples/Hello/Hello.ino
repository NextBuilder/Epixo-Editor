// The smallest useful screen: a title, a number that counts and a bar.
// Change the pins to match your wiring, and the display to match yours.
#include <Epixo.h>
#include <epixo/displays/SpiBus.h>
#include <epixo/displays/ST7789.h>
#include <epixo/fonts/Inter.h>

#define PIN_CS 5
#define PIN_DC 16
#define PIN_RST 17

epx::SpiBus bus(PIN_CS, PIN_DC, PIN_RST);
epx::ST7789 display(bus, 240, 280);
epx::Screen<> screen(display, epx::lightTheme(epx::font::Inter, epx::font::InterSemiBold));

epx::Page home(screen);
epx::Label title(home, 20, 28, 200, 24, "Hello");
epx::Number number(home, 20, 90, 200, 80, "%");
epx::Progress bar(home, 30, 200, 180, 12);

void setup() {
  screen.begin();
  title.strong().size(20);
}

void loop() {
  static uint32_t next = 0;
  if (millis() >= next) {
    next = millis() + 1500;
    int value = random(101);
    number.set(value);
    bar.set(value);
  }
  screen.update();
}
