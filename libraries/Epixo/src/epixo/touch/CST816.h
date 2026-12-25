// CST816, CST816S, CST816T and CST820: small touch displays, often round.
//   epx::CST816 touch(240, 240, RST, INT);
#pragma once
#include "Touchpad.h"

namespace epx {

class CST816 : public WireTouch {
 public:
  // 'irq' is worth connecting: the chip sleeps on its own, and does not answer until it is touched.
  CST816(int w, int h, int rst = -1, int irq = -1, TwoWire& wire = Wire) : WireTouch(w, h, 0x15, rst, wire), irq_(int16_t(irq)) {}
  bool begin() override {
    wires();
    if (rst_ >= 0) { pinOut(rst_, false); rest(10); pinSet(rst_, true); rest(50); }
    pinIn(irq_, true);
    const uint8_t awake[] = {0xFE, 0x01};  // stays awake, on the versions that can
    write(awake, 2);
    return true;
  }

 protected:
  bool raw(int& x, int& y) override {
    uint8_t b[5];
    if (!ask(0x02, b, 5) || !(b[0] & 15) || (b[0] & 15) > 2) return false;
    x = (b[1] & 15) << 8 | b[2];
    y = (b[3] & 15) << 8 | b[4];
    return true;
  }
  int16_t irq_;
};

}  // namespace epx
