// A desk charger: total power on a gauge, one tile for each port and the temperature inside.
#include <Epixo.h>
#include <epixo/displays/SpiBus.h>
#include <epixo/displays/ST7789.h>
#include <epixo/fonts/BarlowCondensed.h>
#include <epixo/fonts/Exo2Italic.h>
#include <epixo/fonts/Inter.h>
#include <epixo/icons/Solid.h>

#define PIN_CS 5
#define PIN_DC 16
#define PIN_RST 17

epx::SpiBus bus(PIN_CS, PIN_DC, PIN_RST);
epx::ST7789 display(bus, 240, 320);
epx::Screen<> screen(display, epx::midnightTheme(epx::font::InterMedium, epx::font::InterSemiBold, epx::font::Exo2ItalicSemiBoldDigits));

epx::Page home(screen);
epx::Gauge gauge(home, 14, 16, 150, 150, 390);
epx::IconView bolt(home, 80, 42, 18, epx::iconSolid::Lightning);
epx::Number watts(home, 34, 70, 110, 50, "W");
epx::Label caption(home, 29, 130, 120, 16, "Total output", epx::Align::Center);
epx::Label heatName(home, 14, 186, 90, 16, "Temperature");
epx::Label heatText(home, 94, 186, 70, 16, "", epx::Align::Right);
epx::Progress heat(home, 14, 210, 150, 14);
epx::PortRow c1(home, 180, 16, 126, 46, "C1");
epx::PortRow c2(home, 180, 70, 126, 46, "C2");
epx::PortRow c3(home, 180, 124, 126, 46, "C3");
epx::PortRow a1(home, 180, 178, 126, 46, "A");

void setup() {
  screen.begin();
  screen.rotate(1);
  gauge.range(0, 160);
  gauge.thick(13).flat();
  gauge.colors(0x0A5CFF, 0x22E0FF);
  bolt.color(0x22E0FF);
  watts.size(46, 17);
  caption.soft().size(13);
  heatName.soft().size(13);
  heatText.strong().size(13);
  heat.range(0, 80);
  heat.pieces(20).corners(1);
  heat.colors(0x0E9C49, 0x4BF58C);
  for (epx::PortRow* p : {&c1, &c2, &c3, &a1}) p->font(epx::font::BarlowCondensedSemiBold);
}

void loop() {
  static uint32_t next = 0;
  if (millis() >= next) {
    next = millis() + 2500;
    // Put the values of your own power chips here.
    float p1 = 60 + random(80) / 10.0f, p2 = 30 + random(60) / 10.0f, p3 = random(3) ? 20 + random(40) / 10.0f : 0, p4 = 12 + random(20) / 10.0f;
    c1.set(p1);
    c2.set(p2);
    c3.set(p3);
    a1.set(p4);
    gauge.set(p1 + p2 + p3 + p4);
    watts.set(p1 + p2 + p3 + p4);
    int inside = 36 + random(8);
    heat.set(inside);
    heatText.print("%d°C", inside);
  }
  screen.update();
}
