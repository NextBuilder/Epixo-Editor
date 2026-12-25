// One-colour OLED displays. They hold eight rows in each byte, which is just how the library draws them.
//   epx::I2cBus bus;                 or  epx::SpiBus bus(CS, DC, RST);
//   epx::SSD1306 display(bus);
#pragma once
#include "../display.h"
#include "Bus.h"

namespace epx {

class Oled : public Display {
 public:
  void start() override { bus_.start(); }
  void finish() override { bus_.stop(); if (!lit_) { lit_ = true; order(0xAF); } }
  void push(const Rect& r, const uint8_t* b) override {
    bool side = turn_ & 1;
    // Turned sideways, every block of eight by eight pixels is turned on its own.
    int rows = side ? r.w / 8 : r.h / 8, long_ = side ? r.h : r.w;
    for (int i = 0; i < rows; i++) {
      int page = side ? (turn_ == 1 ? r.x / 8 + i : tall_ / 8 - 1 - r.x / 8 - i) : r.y / 8 + i;
      int from = side ? (turn_ == 1 ? wide_ - r.bottom() : r.y) : r.x;
      at(page, from);
      uint8_t out[16];
      uint8_t k = 0;
      for (int x = 0; x < long_; x++) {
        uint8_t v;
        if (!side) v = b[i * r.w + x];
        else {
          int y = turn_ == 1 ? r.h - 1 - x : x;
          const uint8_t* s = b + y / 8 * r.w + i * 8;
          v = 0;
          for (uint8_t j = 0; j < 8; j++) if (s[turn_ == 1 ? j : 7 - j] >> (y & 7) & 1) v = uint8_t(v | 1 << j);
        }
        out[k++] = v;
        if (k == sizeof out) { bus_.data(out, k); k = 0; }
      }
      if (k) bus_.data(out, k);
    }
  }
  void rotate(uint8_t quarters) override {
    turn_ = quarters & 3;
    w_ = turn_ & 1 ? tall_ : wide_;
    h_ = turn_ & 1 ? wide_ : tall_;
    stepX_ = turn_ & 1 ? 8 : 1;
    if (on_) flip();
  }
  void brightness(uint8_t level) override { level_ = level; if (on_) order(0x81, level); }
  void sleep(bool on) override { order(on ? 0xAE : 0xAF); }
  // Black on light instead of light on black.
  void invert(bool on) { order(on ? 0xA7 : 0xA6); }
  // Where the glass starts in the chip's memory. Try this when the picture is shifted.
  Oled& offset(int x) { left_ = uint8_t(x); return *this; }

 protected:
  Oled(Bus& bus, int w, int h, int left, int memory) : Display(w, h, true), bus_(bus), wide_(int16_t(w)), tall_(int16_t(h)), left_(uint8_t(left)), memory_(uint8_t(memory)) {}
  template <class... V> void order(V... v) { const uint8_t b[] = {uint8_t(v)...}; bus_.orders(b, sizeof b); }
  void ready() {
    order(0xA4, 0xA6);
    // The memory holds noise after power-on. Clear the part no picture reaches as well.
    uint8_t none[16];
    for (int page = 0; page < tall_ / 8; page++) {
      order(0xB0 | page, 0x00, 0x10);
      for (int x = 0; x < memory_; x += 16) { memset(none, 0, sizeof none); bus_.data(none, size_t(least(16, memory_ - x))); }
    }
    on_ = true;
    flip();
    brightness(level_);
  }
  virtual void flip() { bool turned = turn_ == 2; order(turned ? 0xA0 : 0xA1, turned ? 0xC0 : 0xC8); }
  virtual void at(int page, int x) {
    int c = x + (turn_ == 2 ? memory_ - wide_ - left_ : left_);
    order(0xB0 | page, c & 15, 0x10 | c >> 4);
  }
  Bus& bus_;
  int16_t wide_, tall_;
  uint8_t left_, memory_, turn_ = 0, level_ = 0xCF;
  bool on_ = false, lit_ = false;
};

// SSD1306, SSD1309 and SSD1315: 0.42 to 2.42 inch.
class SSD1306 : public Oled {
 public:
  SSD1306(Bus& bus, int w = 128, int h = 64) : Oled(bus, w, h, w == 128 || w == 96 ? 0 : (128 - w) / 2, 128) {}
  bool begin() override {
    if (!bus_.begin(8000000)) return false;
    bus_.reset();
    order(0xAE);
    order(0xD5, 0x80, 0xA8, tall_ - 1, 0xD3, 0x00, 0x40);
    order(0x8D, 0x14, 0x20, 0x02);  // its own supply on, page by page
    order(0xDA, tall_ == 32 && wide_ == 128 ? 0x02 : tall_ == 16 ? 0x02 : 0x12);
    order(0xD9, 0xF1, 0xDB, 0x40, 0x2E);
    ready();
    return true;
  }
};

// SH1106: 1.3 inch, 128 × 64.
class SH1106 : public Oled {
 public:
  SH1106(Bus& bus, int w = 128, int h = 64) : Oled(bus, w, h, (132 - w) / 2, 132) {}
  bool begin() override {
    if (!bus_.begin(4000000)) return false;
    bus_.reset();
    order(0xAE);
    order(0xD5, 0x80, 0xA8, tall_ - 1, 0xD3, 0x00, 0x40);
    order(0xAD, 0x8B, 0xDA, 0x12, 0xD9, 0x1F, 0xDB, 0x40);
    ready();
    return true;
  }
};

// SH1107: 1.5 inch, 128 × 128, and 1.3 inch, 64 × 128.
class SH1107 : public Oled {
 public:
  SH1107(Bus& bus, int w = 128, int h = 128) : Oled(bus, w, h, 0, w) {}
  bool begin() override {
    if (!bus_.begin(4000000)) return false;
    bus_.reset();
    order(0xAE);
    order(0xDC, 0x00, 0x20);
    order(0xA8, 0x7F, 0xD3, wide_ == 64 ? 0x60 : 0x00, 0xD5, 0x51);
    order(0xAD, 0x8B, 0xD9, 0x22, 0xDB, 0x35, 0xDA, 0x12);
    ready();
    return true;
  }

 protected:
  void flip() override { bool turned = turn_ == 2; order(turned ? 0xA1 : 0xA0, turned ? 0xC8 : 0xC0); }
};

}  // namespace epx
