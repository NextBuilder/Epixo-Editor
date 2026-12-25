// CO5300: round and square AMOLED displays, such as 466 × 466, 410 × 502 and 280 × 456.
#pragma once
#include "Amoled.h"

namespace epx {

static const uint8_t CO5300_START[] EPX_ROM = {
    0x11, 128, 120, 0xFE, 1, 0x00, 0xC4, 1, 0x80, 0x53, 1, 0x20, 0x63, 1, 0xFF, 0x58, 129, 0x00, 10,
};

class CO5300 : public Amoled {
 public:
  CO5300(Bus& bus, int w = 466, int h = 466) : Amoled(bus, CO5300_START, w, h, w == 466 ? 6 : w == 410 ? 22 : w == 280 ? 20 : 0, false, 80000000) {}
};

}  // namespace epx
