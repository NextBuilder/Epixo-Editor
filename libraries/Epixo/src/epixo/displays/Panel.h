// What all colour displays with the common command set share: windows, turning, light and sleep.
#pragma once
#include "../display.h"
#include "Bus.h"

namespace epx {

class Panel : public Display {
 public:
  bool begin() override {
    pinOut(light_, dark_);
    if (!bus_.begin(hz_)) return false;
    if (!bus_.reset()) { bus_.send(0x01); rest(150); }
    play(table_, bytes_);
    const uint8_t format = format_;
    bus_.send(0x3A, &format, 1);
    aim();
    bus_.send(invert_ ? 0x21 : 0x20);
    on_ = true;
    return true;
  }
  void start() override { bus_.start(); }
  void finish() override {
    bus_.stop();
    if (lit_) return;
    // Lit only once there is something to see.
    lit_ = true;
    bus_.send(0x29);
    rest(20);
    brightness(level_);
  }
  void push(const Rect& r, uint16_t* p) override {
    size_t n = size_t(r.w) * r.h;
    int x = r.x, y = r.y;
    switch (turn_) {
      case 1: x += top_; y += memW_ - wide_ - left_; break;
      case 2: x += memW_ - wide_ - left_; y += memH_ - tall_ - top_; break;
      case 3: x += memH_ - tall_ - top_; y += left_; break;
      default: x += left_; y += top_;
    }
    window(x, y, r.w, r.h);
    if (format_ != 0x66) { bus_.pixels(p, n); return; }
    // Three bytes for each pixel.
    uint8_t b[96];
    while (n) {
      size_t k = 0;
      for (; k < sizeof b && n; k += 3, n--, p++) { b[k] = uint8_t(*p >> 8 & 0xF8); b[k + 1] = uint8_t(*p >> 3 & 0xFC); b[k + 2] = uint8_t(*p << 3); }
      bus_.data(b, k);
    }
  }
  void rotate(uint8_t quarters) override {
    turn_ = quarters & 3;
    w_ = turn_ & 1 ? tall_ : wide_;
    h_ = turn_ & 1 ? wide_ : tall_;
    if (on_) aim();
  }
  void brightness(uint8_t level) override {
    level_ = level;
    if (!lit_) return;
    if (self_) { bus_.send(0x51, &level, 1); return; }
    if (light_ < 0) return;
#if defined(ARDUINO)
    if (dimmed_ || (level && level < 255)) { dimmed_ = true; analogWrite(light_, dark_ ? 255 - level : level); return; }
#endif
    pinSet(light_, dark_ ? !level : level > 0);
  }
  void sleep(bool on) override {
    if (on) { uint8_t was = level_; if (!self_) brightness(0); level_ = was; bus_.send(0x28); bus_.send(0x10); rest(120); }
    else { bus_.send(0x11); rest(120); bus_.send(0x29); brightness(level_); }
  }

  /* ---- for displays that differ from the usual ones. Call these before begin() ---- */
  // Where the glass starts in the chip's memory. Try this when the picture is shifted or has a noisy edge.
  Panel& offset(int x, int y) {
    left_ = int16_t(x); top_ = int16_t(y);
    memW_ = most(memW_, int16_t(wide_ + 2 * x)); memH_ = most(memH_, int16_t(tall_ + 2 * y));
    return *this;
  }
  // Try this when black shows as white.
  Panel& invert(bool on = true) { invert_ = on; return *this; }
  // Try this when red and blue are swapped.
  Panel& bgr(bool on = true) { order_ = uint8_t(on ? order_ | 0x08 : order_ & ~0x08); return *this; }
  // Try this when the picture reads backwards.
  Panel& mirror(bool x, bool y) { if (x) order_ ^= 0x40; if (y) order_ ^= 0x80; return *this; }
  // For boards where a low pin turns the light on.
  Panel& lightLow() { dark_ = true; return *this; }
  // Your own start-up commands: command, number of values (add 128 to wait afterwards), values, milliseconds to wait.
  template <size_t N> Panel& setup(const uint8_t (&table)[N]) { table_ = table; bytes_ = N; return *this; }
  // Sends anything else the chip knows.
  template <class... V> void command(uint8_t c, V... values) { bus_.put(c, values...); }
  void command(uint8_t c) { bus_.send(c); }

 protected:
  template <size_t N> Panel(Bus& bus, const uint8_t (&table)[N], int w, int h, int memW, int memH, int light, uint8_t order, uint32_t hz)
      : Display(w, h), bus_(bus), table_(table), bytes_(N), hz_(hz), wide_(int16_t(w)), tall_(int16_t(h)), memW_(int16_t(memW)), memH_(int16_t(memH)), light_(int16_t(light)), order_(order) {}

  void play(const uint8_t* t, size_t n) {
    uint8_t v[40];
    for (size_t i = 0; i + 1 < n;) {
      uint8_t c = rom8(t + i), k = rom8(t + i + 1), m = k & 127;
      i += 2;
      for (uint8_t j = 0; j < m; j++, i++) if (j < sizeof v) v[j] = rom8(t + i);
      bus_.send(c, v, least(size_t(m), sizeof v));
      if (k & 128) rest(rom8(t + i++));
    }
  }
  void window(int x, int y, int w, int h) {
    int r = x + w - 1, b = y + h - 1;
    bus_.put(0x2A, x >> 8, x, r >> 8, r);
    bus_.put(0x2B, y >> 8, y, b >> 8, b);
    bus_.send(0x2C);
  }
  virtual void aim() {
    static const uint8_t way[4] = {0x00, 0x60, 0xC0, 0xA0};
    uint8_t v = uint8_t(order_ ^ way[turn_]);
    bus_.send(0x36, &v, 1);
  }

  Bus& bus_;
  const uint8_t* table_;
  size_t bytes_;
  uint32_t hz_;
  int16_t wide_, tall_, memW_, memH_, left_ = 0, top_ = 0, light_;
  uint8_t order_, format_ = 0x55, turn_ = 0, level_ = 255;
  bool invert_ = false, self_ = false, dark_ = false, dimmed_ = false, on_ = false, lit_ = false;
};

}  // namespace epx
