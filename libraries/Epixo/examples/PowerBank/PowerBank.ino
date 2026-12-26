// The screen of a power bank: charge, ports, battery health and a clock. Tap to change the page, or wait.
#include <Epixo.h>
#include <epixo/displays/SpiBus.h>
#include <epixo/displays/ST7789.h>
#include <epixo/fonts/BarlowCondensed.h>
#include <epixo/fonts/Exo2Italic.h>
#include <epixo/fonts/Inter.h>
#include <epixo/icons/Bold.h>
#include <epixo/icons/Solid.h>

#define PIN_CS 5
#define PIN_DC 16
#define PIN_RST 17

epx::SpiBus bus(PIN_CS, PIN_DC, PIN_RST);
epx::ST7789 display(bus, 172, 320);
epx::Screen<> screen(display, epx::lightTheme(epx::font::InterMedium, epx::font::InterSemiBold, epx::font::Exo2ItalicSemiBoldDigits));

const uint32_t GREEN = 0x1DB35B, BLUE = 0x0A84FF, GREY = 0x7A808A;

// A quiet name at the left and its reading at the right, with a thin line above.
struct Fact : epx::Widget {
  const char* name;
  char text[12] = "";
  Fact(epx::Group& in, int y, const char* n, const char* t = "") : Widget(in, 14, y, 144, 34), name(n) { strcpy(text, t); }
  void watts(float w) { strcpy(epx::write(text, w, 1), " W"); dirty(); }
  void draw(epx::Canvas& c) override {
    c.hline(0, 0, r_.w, theme().line);
    c.text(name, epx::Rect(0, 1, r_.w, r_.h), epx::TextStyle(epx::font::InterMedium, 13, GREY));
    c.text(text, epx::Rect(0, 1, r_.w, r_.h), epx::TextStyle(epx::font::InterSemiBold, 14, theme().ink, epx::Align::Right));
  }
};

epx::Page charge(screen);
epx::IconView bolt(charge, 14, 14, 18, epx::iconSolid::Lightning);
epx::IconView radio(charge, 140, 14, 18, epx::iconBold::Bluetooth);
epx::Gauge level(charge, 14, 48, 144, 150, 390);
epx::Number percent(charge, 32, 92, 108, 52, "%");
epx::Label state(charge, 16, 158, 140, 18, "Charging", epx::Align::Center);
Fact f1(charge, 212, "Input", "140.0 W");
Fact f2(charge, 246, "Full in", "0:42");
Fact f3(charge, 280, "Output");

epx::Page ports(screen);
epx::Label portsName(ports, 14, 14, 144, 18, "Total output");
epx::Number total(ports, 14, 38, 144, 46, "W", 1, epx::Align::Left);
epx::PortRow c1(ports, 14, 104, 144, 44, "C1");
epx::PortRow c2(ports, 14, 156, 144, 44, "C2");
epx::PortRow a1(ports, 14, 208, 144, 44, "A");
epx::PortRow in(ports, 14, 260, 144, 44, "IN");

epx::Page health(screen);
epx::Label healthName(health, 14, 14, 144, 18, "Battery");
epx::Card safe(health, 14, 44, 144, 96);
epx::IconView shield(health, 28, 62, 28, epx::iconBold::ShieldCheck);
epx::Number heat(health, 64, 56, 84, 40, "°C", 0, epx::Align::Left);
epx::Label verdict(health, 28, 108, 120, 18, "Safe temperature");
epx::Progress scale(health, 14, 154, 144, 8);
epx::Label cold(health, 14, 168, 40, 16, "0°");
epx::Label hot(health, 118, 168, 40, 16, "60°", epx::Align::Right);
Fact h1(health, 212, "Health", "98%");
Fact h2(health, 246, "Cycles", "42");
Fact h3(health, 280, "Capacity", "27.6 Ah");

epx::Page clockPage(screen);
epx::Label day(clockPage, 14, 26, 144, 20, "Thu 14 Jan", epx::Align::Center);
epx::Number hours(clockPage, 10, 66, 152, 88);
epx::Number minutes(clockPage, 10, 158, 152, 88);
epx::Battery left(clockPage, 51, 282, 28, 14);
epx::Label leftText(clockPage, 86, 280, 60, 18, "86%");

epx::Page* const pages[] = {&charge, &ports, &health, &clockPage};
int page = 0;
uint32_t turned = 0;

void nextPage() {
  page = (page + 1) % 4;
  turned = millis();
  screen.show(*pages[page], epx::Go::Left);
}

void setup() {
  screen.begin();
  for (epx::Page* p : pages) p->on([](epx::Widget&) { nextPage(); });
  for (epx::Page* p : pages) p->back(0xFFFFFF);
  bolt.color(GREEN);
  radio.color(BLUE);
  level.thick(12);
  level.colors(0x14A552, 0x45DC83);
  percent.size(54, 20);
  state.size(14).color(GREY);
  portsName.size(14).color(GREY);
  total.size(44, 20);
  for (epx::PortRow* p : {&c1, &c2, &a1, &in}) p->font(epx::font::BarlowCondensedSemiBold).colors(0x0A6CFF, 0x1E90FF);
  in.colors(0x12984A, 0x22B863);
  healthName.size(14).color(GREY);
  safe.color(0xE9F8EF).corners(14);
  shield.color(GREEN);
  heat.size(36, 18);
  verdict.strong().size(13).color(GREEN);
  scale.range(0, 60);
  scale.colors(0x14A552, 0x45DC83);
  scale.pieces(12).corners(1);
  cold.size(12).color(GREY);
  hot.size(12).color(GREY);
  day.size(15).color(GREY);
  hours.size(104);
  minutes.size(104).color(epx::linear(0, 0, 0, 88, 0x3FB4FF, 0x0A5CFF));
  left.set(86);
  leftText.strong().size(14);
  hours.set(10);
  minutes.set(24);
}

void loop() {
  static uint32_t next = 0;
  if (millis() >= next) {
    next = millis() + 2500;
    // Put the values of your own battery and power chips here.
    float p1 = 44 + random(20) / 10.0f, p2 = 29 + random(20) / 10.0f, p3 = 11 + random(20) / 10.0f;
    level.set(86, 1400);
    percent.set(86, 1400);
    c1.set(p1);
    c2.set(p2);
    a1.set(p3);
    in.set(-140);
    total.set(p1 + p2 + p3);
    f3.watts(p1 + p2 + p3);
    heat.set(30 + random(3));
    scale.set(heat.value());
  }
  if (millis() - turned > 6000) nextPage();
  screen.update();
}
