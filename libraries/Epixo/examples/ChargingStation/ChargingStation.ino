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
epx::Screen<> screen(display, epx::lightTheme(epx::font::InterMedium, epx::font::InterSemiBold, epx::font::Exo2ItalicSemiBoldDigits));

epx::Page home(screen);
epx::Card total(home, 10, 10, 160, 158);
epx::Card inside(home, 10, 176, 160, 54);
epx::Gauge gauge(home, 21, 25, 138, 150, 390);
epx::IconView bolt(home, 81, 47, 18, epx::iconSolid::Lightning);
epx::Number watts(home, 35, 71, 110, 48, "W");
epx::Label caption(home, 30, 133, 120, 16, "Total output", epx::Align::Center);
epx::Label heatName(home, 22, 184, 90, 16, "Temperature");
epx::Label heatText(home, 88, 184, 70, 16, "", epx::Align::Right);
epx::Progress heat(home, 22, 207, 136, 12);
epx::PortRow c1(home, 180, 10, 130, 49, "C1");
epx::PortRow c2(home, 180, 67, 130, 49, "C2");
epx::PortRow c3(home, 180, 124, 130, 49, "C3");
epx::PortRow a1(home, 180, 181, 130, 49, "A");

void setup() {
  screen.begin();
  screen.rotate(1);
  home.back(0xE6E9EF);
  gauge.range(0, 160);
  for (epx::Card* k : {&total, &inside}) k->corners(16).shadow(10, 16);
  gauge.thick(13);
  gauge.colors(0x0A5CFF, 0x2FB8FF);
  bolt.color(0x0A84FF);
  watts.size(43, 16);
  caption.soft().size(13);
  heatName.soft().size(13);
  heatText.strong().size(13);
  heat.range(0, 80);
  heat.pieces(18).corners(1);
  heat.colors(0x1FA855, 0x3ED67C);
  for (epx::PortRow* p : {&c1, &c2, &c3, &a1}) p->font(epx::font::BarlowCondensedSemiBold).colors(0x0A6CFF, 0x1E90FF);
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
