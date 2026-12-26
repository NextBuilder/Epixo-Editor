// Outdoor readings over a sky that fills the screen, with the hours ahead and the last day as a chart.
#include <Epixo.h>
#include <epixo/displays/SpiBus.h>
#include <epixo/displays/ST7789.h>
#include <epixo/fonts/Inter.h>
#include <epixo/icons/Solid.h>

#define PIN_CS 5
#define PIN_DC 16
#define PIN_RST 17

epx::SpiBus bus(PIN_CS, PIN_DC, PIN_RST);
epx::ST7789 display(bus, 240, 320);
epx::Theme sky() {
  epx::Theme t = epx::lightTheme(epx::font::InterMedium, epx::font::InterSemiBold, epx::font::InterLight);
  t.ink = 0xFFFFFF; t.soft = 0xDCEBFF; t.accent = t.accent2 = 0xFFFFFF; t.back = 0x3D8BF0; t.card = 0x5B9FF5;
  return t;
}
epx::Screen<> screen(display, sky());

const epx::Paint GLASS = epx::Paint(0xFFFFFF).fade(44);
struct Hour { const char* name; const epx::Icon* icon; const char* text; };
const Hour HOURS[] = {{"Now", &epx::iconSolid::CloudRain, "17°"}, {"15", &epx::iconSolid::CloudRain, "17°"}, {"16", &epx::iconSolid::Cloud, "18°"}, {"17", &epx::iconSolid::CloudSun, "19°"}, {"18", &epx::iconSolid::Sun, "18°"}};

void drawHours(epx::Canvas& c, epx::Sketch&) {
  for (int i = 0; i < 5; i++) {
    int x = 4 + i * 42;
    c.text(HOURS[i].name, epx::Rect(x, 8, 40, 14), epx::TextStyle(epx::font::InterMedium, 12, 0xDCEBFF, epx::Align::Center));
    c.icon(*HOURS[i].icon, x + 9, 25, 22, HOURS[i].icon == &epx::iconSolid::Sun ? 0xFFD94A : 0xFFFFFF);
    c.text(HOURS[i].text, epx::Rect(x + 2, 51, 40, 16), epx::TextStyle(epx::font::InterSemiBold, 14, 0xFFFFFF, epx::Align::Center));
  }
}

epx::Page home(screen);
epx::Label place(home, 20, 16, 200, 18, "Garden", epx::Align::Center);
epx::Number temperature(home, 40, 36, 160, 64, "°", 0);
epx::Label words(home, 20, 104, 200, 18, "Light rain", epx::Align::Center);
epx::Card hoursCard(home, 12, 134, 216, 76);
epx::Sketch hours(home, 12, 134, 216, 76, drawHours);
epx::Card chartCard(home, 12, 218, 104, 90);
epx::Label chartName(home, 24, 228, 86, 14, "24 hours");
epx::Chart<24> chart(home, 24, 250, 80, 46, epx::ChartBase::Area);
epx::Card windCard(home, 124, 218, 104, 41);
epx::IconView windIcon(home, 134, 230, 18, epx::iconSolid::Wind);
epx::Number wind(home, 156, 226, 64, 24, "km/h", 0, epx::Align::Right);
epx::Card wetCard(home, 124, 267, 104, 41);
epx::IconView wetIcon(home, 134, 279, 18, epx::iconSolid::Drop);
epx::Number wet(home, 156, 275, 64, 24, "%", 0, epx::Align::Right);

void setup() {
  screen.begin();
  home.back(epx::linear(0, 0, 0, 320, 0x1F6FE5, 0x7DB9FA));
  place.size(15);
  temperature.size(76, 44);
  words.strong().size(15);
  for (epx::Card* k : {&hoursCard, &chartCard, &windCard, &wetCard}) k->color(GLASS).corners(14);
  chartName.soft().size(12);
  for (epx::Number* n : {&wind, &wet}) n->font(epx::font::InterSemiBold).size(18, 11);
  for (int i = 0; i < 24; i++) chart.add(17 + 4 * sinf((i - 23) * 0.26f));
}

void loop() {
  static uint32_t next = 0;
  if (millis() >= next) {
    next = millis() + 5000;
    // Read your own sensor here.
    float t = 16 + random(30) / 10.0f;
    temperature.set(t);
    chart.add(t);
    wet.set(60 + random(20));
    wind.set(8 + random(12));
  }
  screen.update();
}
