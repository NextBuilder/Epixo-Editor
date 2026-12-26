// A watch on a round AMOLED with a QSPI connection. For ESP32-S3 boards.
#include <Epixo.h>
#if !defined(ESP32)
#error "This example needs an ESP32-S3 with an AMOLED display"
#endif
#include <epixo/displays/CO5300.h>
#include <epixo/displays/DmaBus.h>
#include <epixo/fonts/Exo2Italic.h>
#include <epixo/fonts/Inter.h>
#include <epixo/icons/Solid.h>

#define PIN_CS 12
#define PIN_SCK 38
#define PIN_D0 4
#define PIN_D1 5
#define PIN_D2 6
#define PIN_D3 7
#define PIN_RST 39

epx::QspiBus bus(PIN_CS, PIN_SCK, PIN_D0, PIN_D1, PIN_D2, PIN_D3, PIN_RST);
epx::CO5300 display(bus, 466, 466);
epx::Screen<466 * 24> screen(display, epx::lightTheme(epx::font::InterMedium, epx::font::InterSemiBold, epx::font::Exo2ItalicSemiBoldDigits));

const uint32_t RED = 0xFF3355, BLUE = 0x0A84FF, GREEN = 0x1FBF63;

// Sixty marks around the glass that fill up with the seconds.
struct Bezel : epx::Widget {
  int now = -1;
  explicit Bezel(epx::Group& in) : Widget(in, 0, 0, 466, 466) {}
  // Only the mark that changes is drawn again.
  void mark(int i) { int x = 233 + int(219 * cosf((i - 15) * 0.10472f)), y = 233 + int(219 * sinf((i - 15) * 0.10472f)); dirty(epx::Rect(x - 16, y - 16, 32, 32)); }
  void set(int s) { if (s == now) return; if (s < now || now < 0) dirty(); else for (int i = now; i <= s; i++) mark(i); now = s; }
  void draw(epx::Canvas& c) override {
    for (int i = 0; i < 60; i++) {
      bool big = i % 5 == 0;
      epx::Canvas::State s = c.save();
      c.transform(epx::Matrix::turn(i * 6, 233, 233));
      if (c.sees(epx::Rect(228, 4, 10, 28))) c.rect(big ? 230.5 : 231.5, 8, big ? 5 : 3, big ? 20 : 12, 1.5, i <= now ? (big ? 0x1D1D1F : BLUE) : 0xD6DAE0);
      c.restore(s);
    }
  }
};

// A small dial with an icon and a reading.
struct Dial : epx::Widget {
  const epx::Icon& icon;
  epx::Color color;
  epx::Value part;
  char text[8] = "";
  Dial(epx::Group& in, int x, int y, const epx::Icon& i, uint32_t k) : Widget(in, x, y, 92, 92), icon(i), color(k), part(0) {}
  void set(int percent, const char* t) { strcpy(text, t); part.to(percent, 900); dirty(); }
  void tick(uint32_t t) override { if (part.step(t)) dirty(); }
  void draw(epx::Canvas& c) override {
    c.arc(46, 46, 46, 8, 135, 405, epx::Paint(color).fade(38));
    if (part.get() > epx::Fix(0)) c.arc(46, 46, 46, 8, 135, epx::Fix(135) + part.get() * epx::Fix(2.7), color);
    c.icon(icon, 35, 20, 22, color);
    c.text(text, epx::Rect(0, 42, 92, 30), epx::TextStyle(epx::font::InterSemiBold, 21, theme().ink, epx::Align::Center));
  }
};

epx::Page face(screen);
Bezel bezel(face);
epx::Label day(face, 133, 74, 200, 30, "Thu 25", epx::Align::Center);
epx::Number hours(face, 68, 136, 156, 150, "", 0, epx::Align::Right);
epx::Number minutes(face, 242, 136, 156, 150, "", 0, epx::Align::Left);
Dial pulse(face, 84, 298, epx::iconSolid::Heart, RED);
Dial steps(face, 187, 334, epx::iconSolid::Footprints, GREEN);
Dial charge(face, 290, 298, epx::iconSolid::Lightning, BLUE);

void setup() {
  screen.begin();
  face.back(0xFFFFFF);
  day.strong().size(24).color(0x7A808A);
  hours.size(150);
  minutes.size(150).color(epx::linear(0, 20, 0, 130, 0x3FB4FF, 0x0A5CFF));
  hours.set(10);
  steps.set(64, "6.4k");
  charge.set(82, "82%");
}

void loop() {
  static uint32_t next = 0;
  if (millis() >= next) {
    next = millis() + 1000;
    // Read your own clock and pulse sensor here.
    uint32_t s = 2540 + millis() / 1000;
    minutes.set(int(s / 60 % 60), 0);
    bezel.set(int(s % 60));
    int beats = 68 + random(6);
    char b[8];
    epx::write(b, beats, 0);
    pulse.set(beats * 100 / 160, b);
  }
  screen.update();
}
