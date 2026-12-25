// FT6236, FT6336, FT5x06 and FT3168: touch displays of 2 to 7 inch.
//   epx::FT6236 touch(320, 480);
#pragma once
#include "Touchpad.h"

namespace epx {

class FT6236 : public WireTouch {
 public:
  FT6236(int w, int h, int rst = -1, TwoWire& wire = Wire) : WireTouch(w, h, 0x38, rst, wire) {}
  bool begin() override {
    wires();
    if (rst_ >= 0) { pinOut(rst_, false); rest(10); pinSet(rst_, true); rest(300); }
    return there();
  }

 protected:
  bool raw(int& x, int& y) override {
    uint8_t b[5];
    if (!ask(0x02, b, 5) || !(b[0] & 15) || (b[0] & 15) > 5) return false;
    x = (b[1] & 15) << 8 | b[2];
    y = (b[3] & 15) << 8 | b[4];
    return true;
  }
};

}  // namespace epx
