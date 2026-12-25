// E-paper displays. They keep the picture without power, take a moment to change it, and wear a little each time.
//   epx::SpiBus bus(CS, DC, RST);
//   epx::EPaper290 display(bus, BUSY);
#pragma once
#include "Bus.h"
#include "Turned.h"

namespace epx {

class EPaper : public Display {
 public:
  void rotate(uint8_t quarters) override {
    turn_ = quarters & 3;
    bool side = turn_ & 1;
    w_ = side ? tall_ : wide_;
    h_ = side ? wide_ : tall_;
    // The memory is a multiple of eight wide, and the glass may be narrower.
    uint8_t over = uint8_t((8 - (wide_ & 7)) & 7);
    shiftX_ = turn_ == 2 ? over : 0;
    shiftY_ = turn_ == 1 ? over : 0;
    if (flow_ != Anywhere) flow_ = turn_ == 1 ? FromLeft : turn_ == 2 ? FromBottom : turn_ == 3 ? FromRight : FromTop;
  }
  // Redraws everything with a flash now and then, which wipes away ghosts. The next update does it when you ask.
  void refresh() { fast_ = 0; }
  // How many quick updates may follow each other before a full one. 0 always does a full one.
  void quick(uint8_t updates) { most_ = updates; }
  // Takes no power at all. The picture stays, and the next update wakes the display.
  void sleep(bool on) override { if (on && awake_) { doze(); awake_ = false; fast_ = 0; } }

 protected:
  EPaper(Bus& bus, int busy, int w, int h, bool mono) : Display(w, h, mono), bus_(bus), wide_(int16_t(w)), tall_(int16_t(h)), busy_(int16_t(busy)) { slow_ = true; stepX_ = stepY_ = 8; }
  bool begin() override { pinIn(busy_, false); return bus_.begin(10000000); }
  // Waits until the display is done, but never for ever.
  void ready(bool busyLevel, uint32_t most = 40000) {
    if (busy_ < 0) { rest(most < 40000 ? most : 5000); return; }
    rest(2);
    for (uint32_t t = now(); pinGet(busy_) == busyLevel && now() - t < most;) rest(2);
  }
  // Goes through a strip the way the display holds it, eight pixels at a time with the left one in the highest bit.
  template <class F> void bytes(const Rect& r, const F& dot) {
    Turned t(r, turn_, wide_, tall_);
    uint8_t out[32];
    uint8_t k = 0;
    for (int y = 0; y < t.box.h; y++) {
      int32_t at = t.first + y * t.line;
      for (int x = 0; x < t.box.w; x += 8) {
        uint8_t v = 0;
        for (uint8_t j = 0; j < 8; j++, at += t.next) v = uint8_t(v << 1 | (x + j < t.box.w && dot(at, t.box.x + x + j, t.box.y + y) ? 1 : 0));
        out[k++] = v;
        if (k == sizeof out) { bus_.data(out, k); k = 0; }
      }
    }
    if (k) bus_.data(out, k);
  }
  virtual void doze() = 0;

  Bus& bus_;
  int16_t wide_, tall_, busy_;
  uint8_t turn_ = 0, fast_ = 0, most_ = 20;
  bool awake_ = false, whole_ = false;
};

// Mixes the colours a display has into the ones it lacks, with a fine fixed pattern.
struct Pattern {
  static int8_t at(int x, int y) {
    static const uint8_t P[16] EPX_ROM = {0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5};
    return int8_t(int(rom8(P + ((y & 3) << 2 | (x & 3)))) * 2 - 15);
  }
  // The nearest of the given colours. One that is nearly an ink already stays clean, without a pattern.
  static uint8_t pick(Color c, int x, int y, const Color* from, uint8_t n) {
    int32_t far = 0;
    uint8_t i = nearest(c.r, c.g, c.b, from, n, far);
    if (far < 4000) return i;
    int s = at(x, y) * 5;
    return nearest(c.r + s, c.g + s, c.b + s, from, n, far);
  }
  static uint8_t nearest(int r, int g, int b, const Color* from, uint8_t n, int32_t& far) {
    uint8_t best = 0;
    far = INT32_MAX;
    for (uint8_t i = 0; i < n; i++) {
      int32_t dr = r - from[i].r, dg = g - from[i].g, db = b - from[i].b, d = dr * dr * 3 + dg * dg * 6 + db * db;
      if (d < far) { far = d; best = i; }
    }
    return best;
  }
};

/* ---- black and white, and with red or yellow: SSD1680, SSD1681, SSD1683 and SSD1677 ---- */

class SSD1680 : public EPaper {
 public:
  // 'colour' is for displays that have red or yellow as well. They update slowly, always as a whole.
  SSD1680(Bus& bus, int busy, int w, int h, bool colour = false) : EPaper(bus, busy, w, h, !colour) {}
  bool begin() override { return EPaper::begin() && (wake(), true); }
  void start() override { if (again_) return; if (!awake_) wake(); whole_ = !mono_ || !fast_; }
  void push(const Rect& r, const uint8_t* b) override {
    window(r);
    // Black and white hold the new picture in one memory and the one on the glass in the other.
    bus_.send(again_ ? 0x26 : 0x24);
    int w = r.w;
    bytes(r, [b, w](int32_t i, int, int) { int y = int(i / w), x = int(i % w); return b[y / 8 * w + x] >> (y & 7) & 1; });
  }
  void push(const Rect& r, uint16_t* p) override {
    static const Color all[3] = {Color(0x000000), Color(0xFFFFFF), Color(0xFF0000)}, yellow[3] = {Color(0x000000), Color(0xFFFFFF), Color(0xFFD000)};
    const Color* from = yellow_ ? yellow : all;
    window(r);
    bus_.send(0x24);
    bytes(r, [p, from](int32_t i, int x, int y) { return Pattern::pick(from565(p[i]), x, y, from, 3) != 0; });
    window(r);
    bus_.send(0x26);
    bytes(r, [p, from](int32_t i, int x, int y) { return Pattern::pick(from565(p[i]), x, y, from, 3) == 2; });
  }
  void finish() override {
    if (again_) return;
    // A full update leaves the old picture out of it. Narrow glass starts at the ninth line of the chip.
    bus_.put(0x21, whole_ && mono_ ? 0x40 : 0x00, wide_ < 176 ? 0x80 : 0x00);
    bus_.put(0x3C, whole_ ? 0x05 : 0x80);
    bus_.put(0x22, whole_ ? 0xF7 : 0xFF);
    bus_.send(0x20);
    ready(true);
    fast_ = whole_ ? most_ : uint8_t(fast_ - 1);
  }
  // The old picture has to match the glass before the next quick update.
  bool more() override { return again_ = mono_ && !again_; }
  SSD1680& yellow() { yellow_ = true; return *this; }

 protected:
  // The chip for large displays counts single pixels across instead of eight at a time.
  bool large() const { return wide_ > 400; }
  void wake() {
    bus_.reset();
    ready(true, 2000);
    bus_.send(0x12);
    rest(10);
    ready(true, 2000);
    bus_.put(0x18, 0x80);
    if (large()) bus_.put(0x0C, 0xAE, 0xC7, 0xC3, 0xC0, 0x80);
    bus_.put(0x01, tall_ - 1, (tall_ - 1) >> 8, large() ? 0x02 : 0x00);
    bus_.put(0x3C, 0x05);
    bus_.put(0x11, large() ? 0x01 : 0x03);
    awake_ = true;
    fast_ = 0;
  }
  void window(const Rect& r) {
    Turned t(r, turn_, wide_, tall_);
    int x = t.box.x, y = t.box.y, e = t.box.right() - 1, b = t.box.bottom() - 1;
    // The chip for large displays also counts rows from the bottom.
    if (large()) { y = tall_ - 1 - y; b = tall_ - 1 - b; bus_.put(0x44, x, x >> 8, e, e >> 8); bus_.put(0x4E, x, x >> 8); }
    else { bus_.put(0x44, x >> 3, e >> 3); bus_.put(0x4E, x >> 3); }
    bus_.put(0x45, y, y >> 8, b, b >> 8);
    bus_.put(0x4F, y, y >> 8);
  }
  void doze() override { bus_.put(0x10, 0x01); }
  bool again_ = false, yellow_ = false;
};

/* ---- 7.5 inch, 800 x 480: UC8179 ---- */

class UC8179 : public EPaper {
 public:
  UC8179(Bus& bus, int busy, int w = 800, int h = 480) : EPaper(bus, busy, w, h, true) {}
  bool begin() override { return EPaper::begin() && (wake(), true); }
  void start() override {
    if (!awake_) wake();
    whole_ = !fast_;
    // Quick updates use the waveform for warm rooms, which the display holds for this.
    if (whole_) { bus_.put(0xE0, 0x00); }
    else { bus_.put(0xE0, 0x02); bus_.put(0xE5, 0x6E); }
  }
  void push(const Rect& r, const uint8_t* b) override {
    Turned t(r, turn_, wide_, tall_);
    int x = t.box.x, y = t.box.y, e = t.box.right() - 1, f = t.box.bottom() - 1, w = r.w;
    bus_.send(0x91);
    bus_.put(0x90, x >> 8, x, e >> 8, e, y >> 8, y, f >> 8, f, 0x01);
    bus_.send(0x13);
    bytes(r, [b, w](int32_t i, int, int) { int v = int(i / w), u = int(i % w); return b[v / 8 * w + u] >> (v & 7) & 1; });
    bus_.send(0x92);
  }
  void finish() override {
    bus_.send(0x04);
    ready(false, 1000);
    bus_.send(0x12);
    rest(100);
    ready(false);
    bus_.send(0x02);
    ready(false, 1000);
    lost_ = false;
    fast_ = whole_ ? most_ : uint8_t(fast_ - 1);
  }

 protected:
  void wake() {
    bus_.reset();
    bus_.put(0x01, 0x07, 0x07, 0x3F, 0x3F);
    bus_.put(0x06, 0x17, 0x17, 0x28, 0x17);
    bus_.put(0x00, 0x1F);
    bus_.put(0x61, wide_ >> 8, wide_, tall_ >> 8, tall_);
    bus_.put(0x15, 0x00);
    bus_.put(0x50, 0x29, 0x07);  // the new picture becomes the old one by itself
    bus_.put(0x60, 0x22);
    awake_ = true;
    fast_ = 0;
  }
  void doze() override { bus_.put(0x07, 0xA5); lost_ = true; }
};

/* ---- colours, sent as one whole picture: four inks (black, white, yellow, red) and six inks (with blue and green) ---- */

class Inks : public EPaper {
 public:
  void start() override { if (!awake_) wake(); bus_.send(0x10); }
  void push(const Rect& r, uint16_t* p) override {
    Turned t(r, turn_, wide_, tall_);
    uint8_t out[32], k = 0, v = 0, per = uint8_t(8 / bits_), j = 0;
    for (int y = 0; y < t.box.h; y++) {
      int32_t at = t.first + y * t.line;
      for (int x = 0; x < memory_; x++, at += t.next) {
        uint8_t c = x < wide_ ? rom8(codes_ + Pattern::pick(from565(p[at]), x, t.box.y + y, inks_, count_)) : 0;
        v = uint8_t(v << bits_ | c);
        if (++j == per) { out[k++] = v; j = 0; if (k == sizeof out) { bus_.data(out, k); k = 0; } }
      }
    }
    if (k) bus_.data(out, k);
  }

 protected:
  Inks(Bus& bus, int busy, int w, int h, int memory, const Color* inks, const uint8_t* codes, uint8_t count, uint8_t bits)
      : EPaper(bus, busy, w, h, false), inks_(inks), codes_(codes), memory_(int16_t(memory)), count_(count), bits_(bits) { flow_ = FromTop; lost_ = true; stepX_ = stepY_ = 1; }
  virtual void wake() = 0;
  const Color* inks_;
  const uint8_t* codes_;
  int16_t memory_;
  uint8_t count_, bits_;
};

inline const Color* inkList() { static const Color c[6] = {Color(0x000000), Color(0xFFFFFF), Color(0xFFF000), Color(0xF00000), Color(0x0050F0), Color(0x00A040)}; return c; }

// Spectra 6 displays of 7.3 inch, 800 x 480. A new picture takes about twenty seconds.
class Spectra6 : public Inks {
 public:
  Spectra6(Bus& bus, int busy, int w = 800, int h = 480) : Inks(bus, busy, w, h, w, inkList(), codes(), 6, 4) {}
  bool begin() override { return EPaper::begin() && (wake(), true); }
  void finish() override {
    bus_.send(0x04); ready(false);
    bus_.put(0x06, 0x6F, 0x1F, 0x17, 0x49);
    bus_.put(0x12, 0x00); ready(false, 60000);
    bus_.put(0x02, 0x00); ready(false);
  }

 protected:
  static const uint8_t* codes() { static const uint8_t c[6] EPX_ROM = {0, 1, 2, 3, 5, 6}; return c; }
  void wake() override {
    bus_.reset();
    ready(false, 2000);
    rest(30);
    bus_.put(0xAA, 0x49, 0x55, 0x20, 0x08, 0x09, 0x18);
    bus_.put(0x01, 0x3F);
    bus_.put(0x00, 0x5F, 0x69);
    bus_.put(0x03, 0x00, 0x54, 0x00, 0x44);
    bus_.put(0x05, 0x40, 0x1F, 0x1F, 0x2C);
    bus_.put(0x06, 0x6F, 0x1F, 0x17, 0x49);
    bus_.put(0x08, 0x6F, 0x1F, 0x1F, 0x22);
    bus_.put(0x30, 0x03);
    bus_.put(0x50, 0x3F);
    bus_.put(0x60, 0x02, 0x00);
    bus_.put(0x61, wide_ >> 8, wide_, tall_ >> 8, tall_);
    bus_.put(0x84, 0x01);
    bus_.put(0xE3, 0x2F);
    bus_.send(0x04);
    ready(false);
    awake_ = true;
  }
  void doze() override { bus_.put(0x07, 0xA5); lost_ = true; }
};

// Four-colour displays of 2.13 inch, 122 x 250.
class FourInks : public Inks {
 public:
  FourInks(Bus& bus, int busy, int w = 122, int h = 250) : Inks(bus, busy, w, h, (w + 7) / 8 * 8, inkList(), codes(), 4, 2) {}
  bool begin() override { return EPaper::begin() && (wake(), true); }
  void finish() override { bus_.put(0x12, 0x00); rest(100); ready(false, 60000); }

 protected:
  static const uint8_t* codes() { static const uint8_t c[4] EPX_ROM = {0, 1, 2, 3}; return c; }
  void wake() override {
    bus_.reset();
    ready(false, 2000);
    bus_.put(0x4D, 0x78);
    bus_.put(0x00, 0x0F, 0x29);
    bus_.put(0x01, 0x07, 0x00);
    bus_.put(0x03, 0x10, 0x54, 0x44);
    bus_.put(0x06, 0x05, 0x00, 0x3F, 0x0A, 0x25, 0x12, 0x1A);
    bus_.put(0x50, 0x37);
    bus_.put(0x60, 0x02, 0x02);
    bus_.put(0x61, memory_ >> 8, memory_, tall_ >> 8, tall_);
    bus_.put(0xE7, 0x1C);
    bus_.put(0xE3, 0x22);
    bus_.put(0xB4, 0xD0);
    bus_.put(0xB5, 0x03);
    bus_.put(0xE9, 0x01);
    bus_.put(0x30, 0x08);
    bus_.send(0x04);
    ready(false);
    awake_ = true;
  }
  void doze() override { bus_.put(0x02, 0x00); ready(false); bus_.put(0x07, 0xA5); }
};

/* ---- by size, in black and white ---- */

struct EPaper154 : SSD1680 { EPaper154(Bus& bus, int busy) : SSD1680(bus, busy, 200, 200) {} };
struct EPaper213 : SSD1680 { EPaper213(Bus& bus, int busy) : SSD1680(bus, busy, 122, 250) {} };
struct EPaper290 : SSD1680 { EPaper290(Bus& bus, int busy) : SSD1680(bus, busy, 128, 296) {} };
struct EPaper420 : SSD1680 { EPaper420(Bus& bus, int busy) : SSD1680(bus, busy, 400, 300) {} };
struct EPaper426 : SSD1680 { EPaper426(Bus& bus, int busy) : SSD1680(bus, busy, 800, 480) {} };
struct EPaper750 : UC8179 { EPaper750(Bus& bus, int busy) : UC8179(bus, busy) {} };

}  // namespace epx
