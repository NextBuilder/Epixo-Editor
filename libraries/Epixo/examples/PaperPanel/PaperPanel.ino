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
epx::Label room(home, 12, 10, 160, 20, "Bedroom");
epx::Battery battery(home, 260, 12, 26, 13);
epx::Number temperature(home, 12, 36, 150, 56, "°", 1, epx::Align::Left);
epx::IconView dropIcon(home, 180, 44, 20, epx::iconBold::Drop);
epx::Number humidity(home, 206, 42, 80, 24, "%", 0, epx::Align::Left);
epx::IconView airIcon(home, 180, 74, 20, epx::iconBold::Wind);
epx::Number air(home, 206, 72, 80, 24, "ppm", 0, epx::Align::Left);
epx::Progress comfort(home, 12, 106, 272, 10);

void setup() {
  screen.begin();
  screen.rotate(1);
  room.strong();
  temperature.size(52, 34);
  humidity.size(22, 13);
  air.size(22, 13);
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
