// SH8601: 1.8 inch AMOLED displays of 368 × 448.
#pragma once
#include "Amoled.h"

namespace epx {

static const uint8_t SH8601_START[] EPX_ROM = {
    0x11, 128, 120, 0x13, 0, 0x53, 1, 0x28, 0x58, 129, 0x00, 10,
};

class SH8601 : public Amoled {
 public:
  SH8601(Bus& bus, int w = 368, int h = 448) : Amoled(bus, SH8601_START, w, h, 0, false, 40000000) {}
};

}  // namespace epx
