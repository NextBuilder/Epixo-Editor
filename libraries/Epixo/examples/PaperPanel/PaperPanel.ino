// A room sensor on e-paper. It draws once a minute and keeps its picture without power.
#include <Epixo.h>
#include <epixo/displays/EPaper.h>
#include <epixo/displays/SpiBus.h>
#include <epixo/fonts/Inter.h>
#include <epixo/icons/Bold.h>

#define PIN_CS 5
#define PIN_DC 16
#define PIN_RST 17
#define PIN_BUSY 4

epx::SpiBus bus(PIN_CS, PIN_DC, PIN_RST);
epx::EPaper290 display(bus, PIN_BUSY);
epx::Screen<> screen(display, epx::paperTheme(epx::font::Inter, epx::font::InterSemiBold));

epx::Page home(screen);
epx::Label room(home, 14, 11, 160, 18, "Bedroom");
epx::Battery battery(home, 256, 13, 27, 13);
epx::Number temperature(home, 12, 34, 160, 66, "°", 1, epx::Align::Left);
epx::Card line(home, 178, 42, 1, 74);
epx::IconView dropIcon(home, 192, 42, 22, epx::iconBold::Drop);
epx::Number humidity(home, 220, 40, 66, 26, "%", 0, epx::Align::Left);
epx::IconView airIcon(home, 192, 82, 22, epx::iconBold::Wind);
epx::Number air(home, 220, 80, 66, 26, "ppm", 0, epx::Align::Left);
epx::Progress comfort(home, 14, 108, 150, 8);

void setup() {
  screen.begin();
  screen.rotate(1);
  room.strong().size(16);
  temperature.size(62, 38);
  humidity.size(24, 13);
  air.size(24, 13);
  line.color(0x000000).corners(0);
  comfort.pieces(19).corners(0);
  battery.set(70);
}

void loop() {
  static uint32_t next = 0;
  if (millis() >= next) {
    next = millis() + 60000;
    // Read your own sensor here.
    temperature.set(21 + random(20) / 10.0f);
    humidity.set(45 + random(10));
    air.set(500 + random(200));
    comfort.set(70 + random(30));
  }
  screen.update();
}
