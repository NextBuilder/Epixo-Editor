// ILI9488 and ILI9486: 3.5 to 4 inch displays of 320 × 480. ILI9488 takes three bytes for each pixel over SPI, so choose ST7796 when speed matters.
#pragma once
#include "Panel.h"

namespace epx {

static const uint8_t ILI9488_START[] EPX_ROM = {
    0xC0, 2, 0x17, 0x15, 0xC1, 1, 0x41, 0xC5, 3, 0x00, 0x12, 0x80, 0xB1, 1, 0xA0, 0xB4, 1, 0x02, 0xB6, 3, 0x02, 0x22, 0x3B, 0xB7, 1, 0xC6,
    0xF7, 4, 0xA9, 0x51, 0x2C, 0x82, 0x11, 128, 120, 0x38, 0,
};

class ILI9488 : public Panel {
 public:
  ILI9488(Bus& bus, int w = 320, int h = 480, int light = -1)
      : Panel(bus, ILI9488_START, w, h, 320, 480, light, 0x48, 27000000) { format_ = 0x66; }
};

}  // namespace epx
