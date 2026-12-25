// Movement: entrances one after another, keyframes, springs, a timeline and moving icons.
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
epx::ST7789 display(bus, 240, 240);
epx::Screen<> screen(display, epx::lightTheme(epx::font::Inter, epx::font::InterSemiBold));

epx::Page first(screen);
epx::Label title(first, 20, 20, 200, 30, "Motion");
epx::Card a(first, 20, 64, 60, 60), b(first, 90, 64, 60, 60), c(first, 160, 64, 60, 60);
epx::MovingView ia(first, 32, 76, 36, epx::moving::Heart), ib(first, 102, 76, 36, epx::moving::Wifi), ic(first, 172, 76, 36, epx::moving::Charging);

// Keyframes: at this moment, this value, reached this way.
const epx::Key HOP[] = {{0, 0, epx::Ease::Linear}, {350, -34, epx::Ease::Out}, {900, 0, epx::Ease::Bounce}, {1400, 0, epx::Ease::Linear}};
const epx::Track hop(HOP);
epx::Sketch ball(first, 20, 140, 200, 80, [](epx::Canvas& k, epx::Sketch&) {
  epx::Fix y = hop.at(millis());
  k.ellipse(100, 72, epx::Fix(15) + y / 6, 3, epx::Paint(0x000000).fade(30));
  k.circle(100, y + 56, 14, epx::radial(95, y + 50, 22, 0x7DC4FF, 0x0A84FF));
}, 16);

epx::Page second(screen);
epx::Label done(second, 20, 150, 200, 30, "All done", epx::Align::Center);
epx::MovingView check(second, 80, 60, 80, epx::moving::Check);

epx::Mover ma(a), mb(b), mc(c), mt(title), mia(ia), mib(ib), mic(ic);

void enter() {
  mt.from(-40, 0).enter(500);
  epx::Mover* cards[] = {&ma, &mb, &mc}, *icons[] = {&mia, &mib, &mic};
  for (int i = 0; i < 3; i++) {
    cards[i]->from(0, 30, 0.6).enter(520, epx::Ease::Back, uint16_t(120 + i * 90));
    icons[i]->from(0, 30, 0.6).enter(520, epx::Ease::Back, uint16_t(180 + i * 90));
  }
}

// Scenes follow each other at set moments.
const epx::Cue SCENES[] = {
  {0, [] { screen.show(first, epx::Go::Fade); enter(); }},
  {4000, [] { screen.show(second, epx::Go::Left); }},
  {6500, [] {}},
};
epx::Timeline story(SCENES, true);

void setup() {
  screen.begin();
  title.strong().size(24);
  done.strong().size(20);
  screen.play(story);
}

void loop() {
  screen.update();
}
