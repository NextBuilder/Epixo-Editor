// XPT2046: touch displays you press, such as the ones on many 2.4 to 3.5 inch boards.
//   epx::XPT2046 touch(240, 320, CS, IRQ);
#pragma once
#include "../displays/Spi.h"
#include "Touchpad.h"

namespace epx {

class XPT2046 : public Touchpad {
 public:
  XPT2046(int w, int h, int cs, int irq = -1, Spi& spi = SPI) : Touchpad(w, h), spi_(spi), cs_(int16_t(cs)), irq_(int16_t(irq)) {}
  // Other pins than the display's, for boards that give the touch chip its own wires.
  XPT2046& pins(int sck, int mosi, int miso) { sck_ = int16_t(sck); mosi_ = int16_t(mosi); miso_ = int16_t(miso); own_ = true; return *this; }
  // What the chip reads at the edges of the glass. Print measure() in the corners to find yours.
  XPT2046& edges(int left, int right, int top, int bottom) { l_ = int16_t(left); r_ = int16_t(right); t_ = int16_t(top); b_ = int16_t(bottom); return *this; }
  bool begin() override {
    pinOut(cs_, true);
    pinIn(irq_, true);
    if (own_) {
#if defined(ARDUINO_ARCH_ESP32)
      spi_.begin(sck_, miso_, mosi_, -1);
#elif defined(ARDUINO_ARCH_RP2040) && !defined(ARDUINO_ARCH_MBED)
      spi_.setSCK(pin_size_t(sck_)); spi_.setTX(pin_size_t(mosi_)); spi_.setRX(pin_size_t(miso_));
      spi_.begin();
#else
      spi_.begin();
#endif
    }
#if !defined(ARDUINO_ARCH_ESP32)
    else spi_.begin();
#endif
    return true;
  }
  // The readings themselves, from 0 to 4095, and how hard it is pressed.
  bool measure(int& x, int& y, int& force) {
    if (irq_ >= 0 && pinGet(irq_)) return false;
    spi_.beginTransaction(SPISettings(2000000, MSBFIRST, SPI_MODE0));
    pinSet(cs_, false);
    int z1 = one(0xB1), z2 = one(0xC1);
    force = z1 + 4095 - z2;
    int xs[5], ys[5];
    if (force > 300) for (int i = 0; i < 5; i++) { xs[i] = one(0xD1); ys[i] = one(0x91); }
    spi_.transfer(0x80);  // sleeps until the next touch
    spi_.transfer16(0);
    pinSet(cs_, true);
    spi_.endTransaction();
    if (force <= 300) return false;
    x = middle(xs); y = middle(ys);
    return true;
  }

 protected:
  bool raw(int& x, int& y) override {
    int u, v, f;
    if (!measure(u, v, f)) return false;
    int w = swap_ ? tall_ : wide_, h = swap_ ? wide_ : tall_;
    x = int(int32_t(u - l_) * w / (r_ - l_));
    y = int(int32_t(v - t_) * h / (b_ - t_));
    return true;
  }
  int one(uint8_t what) { spi_.transfer(what); return spi_.transfer16(0) >> 3 & 4095; }
  // One wild reading does not count.
  static int middle(int* v) { for (int i = 0; i < 4; i++) for (int j = i + 1; j < 5; j++) if (v[j] < v[i]) swap(v[i], v[j]); return v[2]; }
  Spi& spi_;
  int16_t cs_, irq_, sck_ = -1, mosi_ = -1, miso_ = -1, l_ = 300, r_ = 3800, t_ = 300, b_ = 3800;
  bool own_ = false;
};

}  // namespace epx
