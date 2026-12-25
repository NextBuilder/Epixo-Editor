// A component of your own, here a thermometer. It gets a page, a theme, a value that glides and a size, like all the others.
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

class Thermometer : public epx::Widget {
 public:
  Thermometer(epx::Group& in, int x, int y, int w, int h) : Widget(in, x, y, w, h) {}

  void set(epx::Fix celsius) { level_.to(celsius, 700); }

  // Runs in every frame. It asks to be drawn again only when the level moved.
  void tick(uint32_t t) override { if (level_.step(t)) dirty(); }

  // 0, 0 is the corner of the component.
  void draw(epx::Canvas& c) override {
    using namespace epx;
    Fix bulb = r_.w / 2, tube = Fix(r_.w) * Fix(0.28), top = tube, bottom = Fix(r_.h) - bulb;
    Fix part = within(level_.get() / Fix(40), Fix(0), Fix(1)), at = bottom - (bottom - top) * part;
    Color warm = mix(Color(0x0A84FF), Color(0xFF453A), uint8_t(part.v * 255 / 256));
    c.line(bulb, top, bulb, bottom, tube * Fix(2), theme().track);
    c.circle(bulb, bottom, bulb, theme().track);
    c.line(bulb, at, bulb, bottom, tube, warm);
    c.circle(bulb, bottom, bulb * Fix(0.72), warm);
  }

 private:
  epx::Value level_;
};

epx::Page home(screen);
Thermometer meter(home, 40, 40, 48, 200);
epx::Number number(home, 104, 100, 120, 70, "°");

void setup() {
  screen.begin();
}

void loop() {
  static uint32_t next = 0;
  if (millis() >= next) {
    next = millis() + 2000;
    int celsius = random(5, 38);
    meter.set(celsius);
    number.set(celsius);
  }
  screen.update();
}
