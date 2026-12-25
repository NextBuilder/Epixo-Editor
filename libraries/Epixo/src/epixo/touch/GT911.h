// GT911: touch displays of 3.5 to 10 inch.
//   epx::GT911 touch(800, 480, RST, INT);
#pragma once
#include "Touchpad.h"

namespace epx {

class GT911 : public WireTouch {
 public:
  GT911(int w, int h, int rst = -1, int irq = -1, TwoWire& wire = Wire) : WireTouch(w, h, 0x5D, rst, wire), irq_(int16_t(irq)) {}
  bool begin() override {
    // Its address depends on the INT pin while it wakes: low for 0x5D.
    if (rst_ >= 0) {
      pinOut(rst_, false);
      pinOut(irq_, false);
      rest(11);
      pinSet(rst_, true);
      rest(55);
      pinIn(irq_, false);
      rest(50);
    }
    wires();
    if (!there()) { address_ = 0x14; if (!there()) return false; }
    // The chip counts in its own size, which can differ from the display's.
    uint8_t b[4];
    if (ask(0x8048, b, 4, true)) { chipW_ = int16_t(b[0] | b[1] << 8); chipH_ = int16_t(b[2] | b[3] << 8); }
    if (chipW_ <= 0 || chipH_ <= 0) { chipW_ = wide_; chipH_ = tall_; }
    return true;
  }

 protected:
  bool raw(int& x, int& y) override {
    uint8_t s = 0, b[4];
    if (!ask(0x814E, &s, 1, true)) return false;
    if (s & 0x80) {
      // Something new. Otherwise the finger is where it was.
      down_ = (s & 15) && ask(0x8150, b, 4, true);
      if (down_) { x_ = b[0] | b[1] << 8; y_ = b[2] | b[3] << 8; }
      const uint8_t seen[] = {0x81, 0x4E, 0};
      write(seen, 3);
    }
    int w = swap_ ? tall_ : wide_, h = swap_ ? wide_ : tall_;
    x = int(int32_t(x_) * w / chipW_);
    y = int(int32_t(y_) * h / chipH_);
    return down_;
  }
  int16_t irq_, chipW_ = 0, chipH_ = 0;
  int x_ = 0, y_ = 0;
  bool down_ = false;
};

}  // namespace epx
