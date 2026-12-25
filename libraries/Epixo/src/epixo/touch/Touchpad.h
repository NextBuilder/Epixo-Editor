// What touch chips share: finding the place on the screen, whichever way the screen is turned.
#pragma once
#include "../displays/pins.h"
#include "../screen.h"

#if defined(ARDUINO)
#include <Wire.h>
#endif

namespace epx {

class Touchpad : public TouchInput {
 public:
  // Try these when the touch point lands in the wrong place.
  Touchpad& mirror(bool x, bool y) { flipX_ = x; flipY_ = y; return *this; }
  Touchpad& swapXY(bool on = true) { swap_ = on; return *this; }
  void rotate(uint8_t quarters) override { turn_ = quarters & 3; }
  bool read(int& x, int& y) override {
    int px = 0, py = 0;
    if (!raw(px, py)) return false;
    if (swap_) swap(px, py);
    if (flipX_) px = wide_ - 1 - px;
    if (flipY_) py = tall_ - 1 - py;
    px = within(px, 0, wide_ - 1); py = within(py, 0, tall_ - 1);
    switch (turn_) {
      case 1: x = py; y = wide_ - 1 - px; break;
      case 2: x = wide_ - 1 - px; y = tall_ - 1 - py; break;
      case 3: x = tall_ - 1 - py; y = px; break;
      default: x = px; y = py;
    }
    return true;
  }

 protected:
  Touchpad(int w, int h) : wide_(int16_t(w)), tall_(int16_t(h)) {}
  // The place on the display before it is turned.
  virtual bool raw(int& x, int& y) = 0;
  int16_t wide_, tall_;
  uint8_t turn_ = 0;
  bool flipX_ = false, flipY_ = false, swap_ = false;
};

#if defined(ARDUINO)
// A chip on the I2C wires.
class WireTouch : public Touchpad {
 public:
  // Other pins than the board's own, on chips that can move them.
  WireTouch& pins(int sda, int scl) { sda_ = int16_t(sda); scl_ = int16_t(scl); return *this; }

 protected:
  WireTouch(int w, int h, int address, int rst, TwoWire& wire) : Touchpad(w, h), wire_(wire), rst_(int16_t(rst)), address_(uint8_t(address)) {}
  void wires() {
#if defined(ARDUINO_ARCH_ESP32) || defined(ARDUINO_ARCH_ESP8266)
    if (sda_ >= 0) wire_.begin(int(sda_), int(scl_)); else wire_.begin();
#else
#if (defined(ARDUINO_ARCH_RP2040) && !defined(ARDUINO_ARCH_MBED)) || defined(ARDUINO_ARCH_STM32)
    if (sda_ >= 0) { wire_.setSDA(sda_); wire_.setSCL(scl_); }
#endif
    wire_.begin();
#endif
    wire_.setClock(400000);
  }
  bool there() { wire_.beginTransmission(address_); return wire_.endTransmission() == 0; }
  bool write(const uint8_t* b, size_t n) { wire_.beginTransmission(address_); wire_.write(b, n); return wire_.endTransmission() == 0; }
  // Reads after sending a register of one or two bytes.
  bool ask(uint16_t reg, uint8_t* b, uint8_t n, bool two = false) {
    wire_.beginTransmission(address_);
    if (two) wire_.write(uint8_t(reg >> 8));
    wire_.write(uint8_t(reg));
    if (wire_.endTransmission(false)) return false;
    if (wire_.requestFrom(address_, n) != n) return false;
    for (uint8_t i = 0; i < n; i++) b[i] = uint8_t(wire_.read());
    return true;
  }
  TwoWire& wire_;
  int16_t rst_, sda_ = -1, scl_ = -1;
  uint8_t address_;
};
#endif

}  // namespace epx
