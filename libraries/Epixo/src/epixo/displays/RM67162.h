// RM67162: 1.9 inch AMOLED displays of 240 × 536.
#pragma once
#include "Amoled.h"

namespace epx {

static const uint8_t RM67162_START[] EPX_ROM = {
    0xFE, 1, 0x00, 0x11, 128, 150, 0xFE, 1, 0x05, 0x05, 1, 0x05, 0xFE, 1, 0x01, 0x73, 1, 0x25, 0xFE, 1, 0x00,
};

class RM67162 : public Amoled {
 public:
  RM67162(Bus& bus, int w = 240, int h = 536) : Amoled(bus, RM67162_START, w, h, 0, true, 75000000) {}
};

}  // namespace epx
