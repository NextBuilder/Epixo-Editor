// Runs every display driver against a simulated chip, in all four directions, and compares what ends up on the glass
// with what was drawn. The chips follow their data sheets: windows, address order, memory layout and colour formats.
#include <Epixo.h>
#include <epixo/displays/CO5300.h>
#include <epixo/displays/DmaBus.h>
#include <epixo/displays/EPaper.h>
#include <epixo/displays/GC9107.h>
#include <epixo/displays/GC9A01.h>
#include <epixo/displays/I2cBus.h>
#include <epixo/displays/ILI9341.h>
#include <epixo/displays/ILI9488.h>
#include <epixo/displays/Oled.h>
#include <epixo/displays/RM67162.h>
#include <epixo/displays/RM690B0.h>
#include <epixo/displays/SH8601.h>
#include <epixo/displays/SSD1322.h>
#include <epixo/displays/SSD1327.h>
#include <epixo/displays/SSD1351.h>
#include <epixo/displays/ST7735.h>
#include <epixo/displays/ST7789.h>
#include <epixo/displays/ST77916.h>
#include <epixo/displays/ST7796.h>
#include <epixo/displays/SpiBus.h>
#include <epixo/inputs/Knob.h>
#include <epixo/inputs/PushButton.h>
#include <epixo/touch/CST816.h>
#include <epixo/touch/FT6236.h>
#include <epixo/touch/GT911.h>
#include <epixo/touch/XPT2046.h>

#include <cstdio>
#include <cstdlib>
#include <functional>

#include "board/chips.h"

using namespace epx;

static int failures = 0;

/* ---- the test picture ---- */

// Every spot has a colour of its own, so nothing can be swapped, turned or shifted unnoticed.
static uint16_t colourAt(int x, int y) { return uint16_t((x * 7 + 3) % 32 << 11 | (y * 5 + 1) % 64 << 5 | (x + y * 3) % 32); }
static bool inkAt(int x, int y) { return ((x * 13 + y * 7) % 11 < 4) ^ (x / 9 + y / 5) % 2; }

struct Picture : TouchInput { bool read(int&, int&) override { return false; } };

static void check(const char* name, int turn, bool ok) { if (!ok) { printf("FAIL %s, turned %d\n", name, turn); failures++; } }

// Which spot of the picture sits at a place on the glass.
static void spot(int turn, int w, int h, int gx, int gy, int& x, int& y) {
  if (turn == 0) { x = gx; y = gy; } else if (turn == 1) { x = gy; y = w - 1 - gx; } else if (turn == 2) { x = w - 1 - gx; y = h - 1 - gy; } else { x = h - 1 - gy; y = gx; }
}

template <class D> static void paint(D& d, int turn) {
  static Screen<4000, 0>* s;
  static uint8_t room[sizeof(Screen<4000, 0>)];
  static Theme t = Theme();
  s = new (room) Screen<4000, 0>(d, t);
  d.begin();
  s->rotate(uint8_t(turn));
  auto scene = [&](Canvas& c) {
    Rect b = c.band();
    for (int y = most(int(b.y), 0); y < b.bottom(); y++) for (int x = most(int(b.x), 0); x < b.right(); x++) {
      if (c.mono()) { if (inkAt(x, y)) c.pixel(x, y, Color(0xFFFFFF)); } else *c.at(x, y) = colourAt(x, y);
    }
  };
  // First with something else, then with small parts, the way a real program draws.
  s->draw([&](Canvas& c) { c.fill(Color(0xFF00FF)); });
  int w = s->width(), h = s->height();
  for (int y = 0; y < h; y += 37) for (int x = 0; x < w; x += 53) s->draw(Rect(x, y, least(53, w - x), least(37, h - y)), scene);
}

template <class D, class C> static void tft(const char* name, D make, C fresh, int w, int h, int left, int top, bool exact, int order) {
  for (int turn = 0; turn < 4; turn++) {
    Mipi m = fresh();
    chip = &m;
    auto d = make();
    paint(d, turn);
    bool ok = m.on && m.awake && !m.outside;
    long wrong = 0;
    // What the eye sees at the top left is where the first pixel goes without turning.
    for (int gy = 0; gy < h; gy++) for (int gx = 0; gx < w; gx++) {
      int x, y, cx = left + gx, cy = top + gy;
      spot(turn, w, h, gx, gy, x, y);
      if (order & 0x40) cx = m.w - 1 - cx;
      if (order & 0x80) cy = m.h - 1 - cy;
      Color k = from565(colourAt(x, y));
      uint32_t want = uint32_t(k.r) << 16 | k.g << 8 | k.b, got = m.px[size_t(cy * m.w + cx)];
      if (exact ? want != got : (want ^ got) & 0xF8FCF8) wrong++;
    }
    if (wrong) printf("%s turned %d: %ld wrong\n", name, turn, wrong);
    check(name, turn, ok && !wrong);
  }
}

template <class D> static void oled(const char* name, D make, int w, int h, int left, int memory, bool base) {
  for (int turn = 0; turn < 4; turn++) {
    PageOled o(memory);
    chip = &o;
    auto d = make();
    paint(d, turn);
    long wrong = 0;
    for (int gy = 0; gy < h; gy++) for (int gx = 0; gx < w; gx++) {
      int x, y;
      spot(turn, w, h, gx, gy, x, y);
      // The chip can turn its columns and rows. 'base' is how the glass is wired.
      int c = o.columnsTurned == base ? left + gx : memory - 1 - left - gx, r = o.rowsTurned == base ? gy : h - 1 - gy;
      if (o.dot(c, r) != inkAt(x, y)) wrong++;
    }
    if (wrong) printf("%s turned %d: %ld wrong\n", name, turn, wrong);
    check(name, turn, o.on && !wrong);
  }
}

template <class C, class D, class S> static void grey(const char* name, D make, S seen, int w, int h) {
  for (int turn = 0; turn < 4; turn++) {
    C c;
    chip = &c;
    auto d = make();
    paint(d, turn);
    long wrong = 0;
    for (int gy = 0; gy < h; gy++) for (int gx = 0; gx < w; gx++) { int x, y; spot(turn, w, h, gx, gy, x, y); if (seen(c, gx, gy) != from565(colourAt(x, y)).light() >> 4) wrong++; }
    if (wrong) printf("%s turned %d: %ld wrong\n", name, turn, wrong);
    check(name, turn, !wrong);
  }
}

// Runs everything, or one part of it: displays tft, displays oled, displays paper, displays input.
int main(int argc, char** argv) {
  setvbuf(stdout, nullptr, _IOLBF, 0);
  auto part = [&](const char* name) { return argc < 2 || !strcmp(argv[1], name); };
  SpiBus bus(5, 6, 4), noReset(5, 6);
#define TFT(D, w, h, mw, mh, l, t, exact, order) tft(#D " " #w "x" #h, [&] { return D(bus, w, h); }, [] { return Mipi(mw, mh); }, w, h, l, t, exact, order)
  if (part("tft")) {
  TFT(ST7789, 240, 320, 240, 320, 0, 0, true, 0);
  TFT(ST7789, 240, 240, 240, 320, 0, 0, true, 0);
  TFT(ST7789, 240, 280, 240, 320, 0, 20, true, 0);
  TFT(ST7789, 172, 320, 240, 320, 34, 0, true, 0);
  TFT(ST7789, 170, 320, 240, 320, 35, 0, true, 0);
  TFT(ST7789, 135, 240, 240, 320, 52, 40, true, 0);
  TFT(ST7735, 128, 160, 128, 160, 0, 0, true, 0xC0);
  TFT(ST7735, 80, 160, 132, 162, 26, 1, true, 0xC0);
  TFT(ST7735, 128, 128, 132, 132, 2, 3, true, 0xC0);
  TFT(ILI9341, 240, 320, 240, 320, 0, 0, true, 0x40);
  TFT(ST7796, 320, 480, 320, 480, 0, 0, true, 0x40);
  TFT(ILI9488, 320, 480, 320, 480, 0, 0, false, 0x40);
  TFT(GC9A01, 240, 240, 240, 240, 0, 0, true, 0);
  TFT(GC9107, 128, 128, 128, 160, 0, 0, true, 0xC0);
  TFT(ST77916, 360, 360, 360, 360, 0, 0, true, 0);
  TFT(RM67162, 240, 536, 240, 536, 0, 0, true, 0);
  TFT(RM690B0, 450, 600, 482, 600, 16, 0, true, 0);
  TFT(SH8601, 368, 448, 368, 448, 0, 0, true, 0);
  TFT(CO5300, 466, 466, 480, 480, 6, 0, true, 0);
  TFT(CO5300, 410, 502, 480, 502, 22, 0, true, 0);
  // The ESP32's own SPI, with one data line and with four
  DmaBus fast(5, 6, 4, 1, 2);
  QspiBus four(5, 1, 8, 9, 10, 11, 4);
  tft("ST7789 with DMA", [&] { return ST7789(fast, 240, 280); }, [] { return Mipi(240, 320); }, 240, 280, 0, 20, true, 0);
  tft("CO5300 with QSPI", [&] { return CO5300(four, 410, 502); }, [] { return Mipi(480, 502); }, 410, 502, 22, 0, true, 0);
  // Without a reset pin the software reset has to do.
  { Mipi m(240, 320); chip = &m; ST7789 d(noReset); paint(d, 0); check("ST7789 without reset", 0, m.on); }
  }

  if (part("oled")) {
  for (int turn = 0; turn < 4; turn++) {
    Chip1351 c;
    chip = &c;
    SSD1351 d(bus);
    paint(d, turn);
    long wrong = 0;
    // The first picture shows how the glass is wired: compare against the untuned one.
    for (int gy = 0; gy < 128; gy++) for (int gx = 0; gx < 128; gx++) {
      int x, y;
      spot(turn, 128, 128, gx, gy, x, y);
      Color k = from565(colourAt(x, y));
      if (c.seen(gx, gy) != (uint32_t(k.r) << 16 | k.g << 8 | k.b)) wrong++;
    }
    if (wrong) printf("SSD1351 turned %d: %ld wrong\n", turn, wrong);
    check("SSD1351", turn, !wrong);
  }

  I2cBus wire;
  oled("SSD1306 I2C", [&] { return SSD1306(wire); }, 128, 64, 0, 128, true);
  oled("SSD1306 SPI", [&] { return SSD1306(bus); }, 128, 64, 0, 128, true);
  oled("SSD1306 128x32", [&] { return SSD1306(wire, 128, 32); }, 128, 32, 0, 128, true);
  oled("SSD1306 72x40", [&] { return SSD1306(wire, 72, 40); }, 72, 40, 28, 128, true);
  oled("SH1106", [&] { return SH1106(wire); }, 128, 64, 2, 132, true);
  oled("SH1107", [&] { return SH1107(wire); }, 128, 128, 0, 128, false);
  oled("SH1107 64x128", [&] { return SH1107(wire, 64, 128); }, 64, 128, 0, 64, false);
  grey<Grey1327>("SSD1327", [&] { return SSD1327(bus); }, [](Grey1327& c, int x, int y) { return c.px[size_t(y * 128 + x)]; }, 128, 128);
  grey<Grey1322>("SSD1322", [&] { return SSD1322(bus); }, [](Grey1322& c, int x, int y) { return c.px[size_t(y * 480 + 112 + x)]; }, 256, 64);
  }

  if (part("paper")) {
  struct Size { int w, h; } sizes[] = {{200, 200}, {122, 250}, {128, 296}, {400, 300}, {800, 480}};
  for (Size z : sizes) for (int turn = 0; turn < 4; turn++) {
    Paper1680 c(z.w, z.h);
    chip = &c;
    SSD1680 d(bus, 7, z.w, z.h);
    d.quick(255);
    paint(d, turn);
    long wrong = 0;
    for (int gy = 0; gy < z.h; gy++) for (int gx = 0; gx < z.w; gx++) { int x, y; spot(turn, z.w, z.h, gx, gy, x, y); if (c.seen(gx, gy) != inkAt(x, y)) wrong++; }
    char name[40];
    snprintf(name, sizeof name, "e-paper %d x %d", z.w, z.h);
    if (wrong) printf("%s turned %d: %ld wrong\n", name, turn, wrong);
    check(name, turn, !wrong && c.quick == c.updates - 1);
  }
  for (int turn = 0; turn < 4; turn++) {
    Paper1680 c(128, 296);
    chip = &c;
    SSD1680 d(bus, 7, 128, 296, true);
    static Theme t = Theme();
    Screen<4000, 0> s(d, t);
    d.begin();
    s.rotate(uint8_t(turn));
    s.draw([&](Canvas& k) { k.fill(Color(0xFFFFFF)); k.rect(8, 8, 40, 24, Color(0xFF0000)); k.rect(60, 8, 24, 40, Color(0x000000)); });
    long wrong = 0;
    for (int gy = 0; gy < 296; gy++) for (int gx = 0; gx < 128; gx++) {
      int x, y;
      spot(turn, 128, 296, gx, gy, x, y);
      int want = Rect(8, 8, 40, 24).has(x, y) ? 3 : Rect(60, 8, 24, 40).has(x, y) ? 0 : 1;
      if (c.seen(gx, gy) != want) wrong++;
    }
    if (wrong) printf("red e-paper turned %d: %ld wrong\n", turn, wrong);
    check("red e-paper", turn, !wrong && c.quick == 0);
  }
  for (int turn = 0; turn < 4; turn++) {
    Paper8179 c;
    chip = &c;
    EPaper750 d(bus, 7);
    paint(d, turn);
    long wrong = 0;
    for (int gy = 0; gy < 480; gy++) for (int gx = 0; gx < 800; gx++) { int x, y; spot(turn, 800, 480, gx, gy, x, y); if (c.glass[size_t(gy * 800 + gx)] != inkAt(x, y)) wrong++; }
    if (wrong) printf("7.5 inch turned %d: %ld wrong\n", turn, wrong);
    check("7.5 inch e-paper", turn, !wrong);
  }
  for (int six = 0; six < 2; six++) for (int turn = 0; turn < 4; turn++) {
    int w = six ? 800 : 122, h = six ? 480 : 250, memory = six ? 800 : 128;
    PaperInks c(memory, h, six ? 4 : 2);
    chip = &c;
    Spectra6 a(bus, 7);
    FourInks b(bus, 7);
    Display& d = six ? static_cast<Display&>(a) : b;
    static Theme t = Theme();
    Screen<4000, 0> s(d, t);
    d.begin();
    s.rotate(uint8_t(turn));
    const Rect boxes[4] = {Rect(10, 10, 20, 30), Rect(40, 10, 20, 30), Rect(70, 10, 20, 30), Rect(10, 60, 20, 30)};
    const Color inks[4] = {Color(0x000000), Color(0xFFE000), Color(0xE00000), Color(0x0040F0)};
    const uint8_t codes[4] = {0, 2, 3, 5};
    // Even a small change has to bring the whole picture.
    s.draw(Rect(0, 0, 8, 8), [&](Canvas& k) { k.fill(Color(0xFFFFFF)); for (int i = 0; i < 3 + six; i++) k.rect(boxes[i].x, boxes[i].y, boxes[i].w, boxes[i].h, inks[i]); });
    long wrong = c.in.size() == size_t(memory * h) ? 0 : 1;
    if (!wrong) for (int gy = 0; gy < h; gy++) for (int gx = 0; gx < w; gx++) {
      int x, y, want = 1;
      spot(turn, w, h, gx, gy, x, y);
      for (int i = 0; i < 3 + six; i++) if (boxes[i].has(x, y)) want = codes[i];
      if (c.in[size_t(gy * memory + gx)] != want) wrong++;
    }
    if (wrong) printf("%d inks turned %d: %ld wrong\n", six ? 6 : 4, turn, wrong);
    check(six ? "six inks" : "four inks", turn, !wrong);
  }

  }

  /* touch: the same finger, seen from all four directions */
  chip = nullptr;
  {
    CST816 c(240, 280); FT6236 f(240, 280); GT911 g(240, 280);
    Wire.memory[0x02] = 1; Wire.memory[0x03] = 0; Wire.memory[0x04] = 30; Wire.memory[0x05] = 0x01; Wire.memory[0x06] = 4;  // 30, 260
    c.begin(); f.begin();
    Wire.memory[0x48] = 240; Wire.memory[0x49] = 0; Wire.memory[0x4A] = 24; Wire.memory[0x4B] = 1;  // 240 x 280
    g.begin();
    Wire.memory[0x4E] = 0x81; Wire.memory[0x50] = 30; Wire.memory[0x51] = 0; Wire.memory[0x52] = 4; Wire.memory[0x53] = 1;
    const int want[4][2] = {{30, 260}, {260, 209}, {209, 19}, {19, 30}};
    for (int turn = 0; turn < 4; turn++) {
      Touchpad* all[3] = {&c, &f, &g};
      for (int i = 0; i < 3; i++) { int x = 0, y = 0; all[i]->rotate(uint8_t(turn)); check(i == 0 ? "CST816" : i == 1 ? "FT6236" : "GT911", turn, all[i]->read(x, y) && x == want[turn][0] && y == want[turn][1]); }
    }
    int x, y;
    Wire.memory[0x02] = 0; Wire.memory[0x4E] = 0x80;
    check("no finger", 0, !c.read(x, y) && !f.read(x, y) && !g.read(x, y));
  }

  /* buttons and knobs */
  {
    Mipi m(240, 320);
    chip = &m;
    ST7789 d(bus);
    static Theme t = Theme();
    Screen<4000, 0> s(d, t);
    Page p(s);
    static int hits = 0;
    struct Box : Widget { Box(Group& g, int y) : Widget(g, 0, y, 50, 20) {} void draw(Canvas&) override {} bool takes() const override { return true; } bool touch(const Touch&) override { hits++; return true; } } a(p, 0), b(p, 40), e(p, 80);
    PushButton next(10, Press::Next, Press::Enter);
    Knob k(11, 12, 13);
    s.input(next); s.input(k);
    s.begin();
    auto wait = [&](int ms) { for (uint32_t end = clockMs + uint32_t(ms); clockMs < end;) { clockMs += 5; s.update(); } };
    pins[10] = 0; wait(100); pins[10] = 1; wait(100);
    check("short press", 0, s.focused() == &a);
    pins[10] = 0; wait(900); pins[10] = 1; wait(100);
    check("long press", 0, hits == 1 && s.focused() == &a);
    auto click = [&](bool forward) { static const int way[5][2] = {{1, 1}, {0, 1}, {0, 0}, {1, 0}, {1, 1}}; for (int i = 1; i < 5; i++) { pins[11] = way[i][forward ? 0 : 1]; edges[11](); pins[12] = way[i][forward ? 1 : 0]; edges[12](); } wait(40); };
    click(true); check("knob forward", 0, s.focused() == &b);
    click(true); check("knob forward again", 0, s.focused() == &e);
    click(false); check("knob back", 0, s.focused() == &b);
    pins[13] = 0; wait(100); pins[13] = 1; wait(60);
    check("knob press", 0, hits == 2);
  }
  printf(failures ? "%d failed\n" : "All display, touch and input drivers passed\n", failures);
  return failures != 0;
}
