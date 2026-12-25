// A desk charger: total power on a glowing gauge, and one tile for each port.
#include <Epixo.h>
#include <epixo/displays/SpiBus.h>
#include <epixo/displays/ST7789.h>
#include <epixo/fonts/Inter.h>
#include <epixo/fonts/Numbers.h>
#include <epixo/icons/Bold.h>

#define PIN_CS 5
#define PIN_DC 16
#define PIN_RST 17

epx::SpiBus bus(PIN_CS, PIN_DC, PIN_RST);
epx::ST7789 display(bus, 240, 320);
epx::Screen<> screen(display, epx::midnightTheme(epx::font::Inter, epx::font::InterSemiBold, epx::font::VoltBold));

epx::Page home(screen);
epx::Backdrop light(home, epx::Backdrop::Aurora, 0x0A3CFF, 0x00B4C8);
epx::Gauge gauge(home, 12, 22, 176);
epx::IconView bolt(home, 87, 52, 26, epx::iconBold::Lightning);
epx::Number watts(home, 34, 84, 132, 52, "W", 1);
epx::Label caption(home, 40, 144, 120, 18, "Total output", epx::Align::Center);
epx::PortRow c1(home, 200, 16, 108, 40, "C1");
epx::PortRow c2(home, 200, 64, 108, 40, "C2");
epx::PortRow c3(home, 200, 112, 108, 40, "C3");
epx::PortRow a1(home, 200, 160, 108, 40, "A1");
epx::LevelBar heat(home, 16, 208, 172, 20);
epx::Pill state(home, 200, 210, 108, 22, "Safe temp", 0x2BE38F);

const epx::Stop HEAT[] = {{0, 0x2BE38F}, {140, 0xFFD040}, {255, 0xFF5A4F}};

void setup() {
  screen.begin();
  screen.rotate(1);
  gauge.range(0, 160);
  watts.lean(8).size(42, 18);
  caption.soft().size(13);
  bolt.color(0x45F0FF).motion(epx::Motion::Pulse, 1600);
  heat.range(20, 90);
  heat.through(HEAT);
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
    heat.set(36 + random(12));
  }
  screen.update();
}
