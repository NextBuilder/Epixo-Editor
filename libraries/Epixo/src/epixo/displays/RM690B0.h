// RM690B0: 2.4 inch AMOLED displays of 450 × 600.
#pragma once
#include "Amoled.h"

namespace epx {

static const uint8_t RM690B0_START[] EPX_ROM = {
    0x11, 128, 150, 0xFE, 1, 0x20, 0x26, 1, 0x0A, 0x24, 1, 0x80, 0x5A, 1, 0x51, 0x5B, 1, 0x2E, 0xFE, 1, 0x00, 0xC2, 1, 0xA1,
};

class RM690B0 : public Amoled {
 public:
  RM690B0(Bus& bus, int w = 450, int h = 600) : Amoled(bus, RM690B0_START, w, h, 16, true, 75000000) {}
};

}  // namespace epx
