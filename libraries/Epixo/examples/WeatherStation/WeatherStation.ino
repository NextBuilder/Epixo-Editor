// Outdoor readings with a moving icon and the last day as a chart.
#include <Epixo.h>
#include <epixo/displays/SpiBus.h>
#include <epixo/displays/ST7789.h>
#include <epixo/fonts/Inter.h>
#include <epixo/icons/Moving.h>
#include <epixo/icons/Solid.h>

#define PIN_CS 5
#define PIN_DC 16
#define PIN_RST 17

epx::SpiBus bus(PIN_CS, PIN_DC, PIN_RST);
epx::ST7789 display(bus, 240, 320);
epx::Screen<> screen(display, epx::lightTheme(epx::font::Inter, epx::font::InterSemiBold, epx::font::InterLight));

epx::Page home(screen);
epx::MovingView sky(home, 136, 16, 88, epx::moving::Rain);
epx::Number temperature(home, 18, 22, 120, 60, "°", 0, epx::Align::Left);
epx::Label words(home, 20, 88, 130, 20, "Light rain");
epx::Card chartCard(home, 12, 124, 216, 100);
epx::Label chartName(home, 26, 132, 150, 16, "Temperature");
epx::Chart<24> chart(home, 26, 156, 188, 54, epx::ChartBase::Area);
epx::Card humidityCard(home, 12, 236, 102, 72);
epx::IconView humidityIcon(home, 24, 248, 20, epx::iconSolid::Drop);
epx::Number humidity(home, 24, 274, 80, 26, "%", 0, epx::Align::Left);
epx::Card windCard(home, 126, 236, 102, 72);
epx::IconView windIcon(home, 138, 248, 20, epx::iconSolid::Wind);
epx::Number wind(home, 138, 274, 80, 26, "km/h", 0, epx::Align::Left);

void setup() {
  screen.begin();
  temperature.size(60, 36);
  words.soft();
  chartName.soft().size(12);
  chart.tip();
  humidity.font(epx::font::InterSemiBold).size(22, 13);
  wind.font(epx::font::InterSemiBold).size(22, 13);
  windIcon.color(0x30B0C7);
  for (int i = 0; i < 24; i++) chart.add(14 + 5 * sinf((i - 9) * 0.26f));
}

void loop() {
  static uint32_t next = 0;
  if (millis() >= next) {
    next = millis() + 5000;
    // Read your own sensor here.
    float t = 16 + random(50) / 10.0f;
    temperature.set(t);
    chart.add(t);
    humidity.set(60 + random(20));
    wind.set(8 + random(12));
  }
  screen.update();
}
