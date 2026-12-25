// Draws the same scenes on a computer and on emulated microcontrollers, and prints a number for every scene.
// The numbers have to be equal: that shows the arithmetic is right on 8-bit, 16-bit and 32-bit chips.
#include <Epixo.h>
#include <epixo/fonts/Numbers.h>
#include <epixo/fonts/Pixel.h>
#include <epixo/icons/Moving.h>

#include <stdio.h>

void say(const char* s);

static uint32_t t = 1000;
extern "C" uint32_t epx_millis() { return t; }

struct Sum : epx::Display {
  uint32_t sum = 1;
  Sum(int w, int h, bool mono) : Display(w, h, mono) {}
  bool begin() override { return true; }
  void push(const epx::Rect& r, uint16_t* p) override { place(r); for (int32_t i = 0; i < int32_t(r.w) * r.h; i++) add(p[i]); }
  void push(const epx::Rect& r, const uint8_t* b) override { place(r); for (int i = 0; i < r.w * ((r.h + 7) / 8); i++) add(b[i]); }
  void place(const epx::Rect& r) { add(uint16_t(r.x)); add(uint16_t(r.y)); add(uint16_t(r.w)); add(uint16_t(r.h)); }
  void add(uint16_t v) { sum = (sum ^ v) * 16777619UL; }
};

static void done(const char* name, Sum& d) {
  char b[40];
  snprintf(b, sizeof b, "%s %08lx\n", name, (unsigned long)d.sum);
  say(b);
  d.sum = 1;
}

using namespace epx;

// The scenes can be shared out between several runs, because an emulated 8-bit chip is slow.
#ifndef FROM
#define FROM 0
#define ONE_IN 1
#endif
static int number = 0;

static const Font text(font::Pixel6x10);
static const Theme& themeOf(bool mono) { static Theme m = monoTheme(text), c = midnightTheme(text, text, font::VoltBold); return mono ? m : c; }

template <class F> static void scene(const char* name, bool mono, int w, int h, int ms, const F& build) {
  if (number++ % ONE_IN != FROM) return;
  Sum d(w, h, mono);
  t = 1000;
  Screen<640, 0> s(d, themeOf(mono));
  still = false;
  Page p(s);
  struct Go { Stage& s; int ms; void operator()() const { for (int i = 0; i < ms; i += 40) { t += 40; s.update(); } } } go = {s, ms};
  s.begin();
  build(p, go);
  done(name, d);
}

void parity() {
  static const Stop HEAT[] = {{0, 0x2BE38F}, {140, 0xFFD040}, {255, 0xFF5A4F}};
  static const Menu::Item ITEMS[] = {{"One", nullptr}, {"Two", nullptr}, {"Three", nullptr}, {"Four", nullptr}, {"Five", nullptr}};
  static const char* const NAMES[] = {"Day", "Night"};
#define SCENE(name, mono, w, h, ms, ...) scene(name, mono, w, h, ms, [](Page& p, const auto& go) { __VA_ARGS__; go(); });
  for (int mono = 0; mono < 2; mono++) {
    SCENE("gauge", mono, 160, 128, 200, Gauge g(p, 20, 4, 120); g.set(63); g.ticks(10, 5); go(); g.set(20))
    SCENE("ring", mono, 240, 320, 120, Ring g(p, 10, 40, 220); g.set(80))
    SCENE("number", mono, 240, 320, 120, Number n(p, 10, 100, 220, 90, "W", 1); n.set(89.5); go(); n.set(-12.25))
    SCENE("level", mono, 240, 80, 80, LevelBar b(p, 10, 20, 220, 30); b.through(HEAT); b.zones(4); b.set(70))
    SCENE("progress", mono, 320, 60, 120, Progress b(p, 10, 10, 300, 24); b.set(77); b.busy())
    SCENE("menu", mono, 128, 64, 200, Menu m(p, 0, 0, 128, 64, ITEMS, 16); go(); m.set(4))
    SCENE("switches", mono, 200, 80, 200, Switch a(p, 10, 10); Checkbox c(p, 80, 10, 100, 24, "Text"); Segmented g(p, 10, 44, 180, 30, NAMES); go(); a.set(true); c.set(true); g.set(1))
    SCENE("chart", mono, 180, 80, 40, Chart<20> c(p, 10, 10, 160, 60, ChartBase::Area); for (int i = 0; i < 20; i++) c.add((i * 7) % 13); c.grid(3))
    SCENE("ports", mono, 240, 60, 160, PortRow a(p, 4, 8, 110, 44, "C1"); PortRow b(p, 124, 8, 110, 44, "A1"); a.set(45); b.set(-100))
    SCENE("clock", mono, 128, 128, 40, Clock c(p, 4, 4, 120); c.set(10, 9, 36))
    SCENE("card", mono, 240, 200, 40, Card c(p, 20, 20, 200, 160); c.shadow(14, 60); c.outline(0x45F0FF, 2); Label l(p, 30, 60, 180, 60, "Words that wrap inside their box, and end in dots when there are too many of them to show"); l.wrap(3); l.size(13))
    SCENE("moving", mono, 128, 128, 240, MovingView m(p, 8, 8, 110, moving::Rain))
    SCENE("backdrop", mono, 128, 160, 40, Backdrop b(p, Backdrop::Aurora, 0x0A3CFF, 0x00B4C8))
    SCENE("waves", mono, 128, 160, 40, Backdrop b(p, Backdrop::Waves, 0x0A3CFF, 0x00B4C8))
    SCENE("battery", mono, 128, 64, 120, Battery b(p, 4, 4, 60, 30); b.set(55); b.charging(); Signal s(p, 80, 4, 40, 30); s.rssi(-70); Spinner q(p, 80, 36, 26))
  }
}
