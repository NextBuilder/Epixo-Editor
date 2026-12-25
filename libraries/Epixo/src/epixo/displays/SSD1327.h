// SSD1327: 1.5 inch OLED displays of 128 × 128 with sixteen shades.
#pragma once
#include "Grey.h"

namespace epx {

class SSD1327 : public Grey {
 public:
  SSD1327(Bus& bus, int w = 128, int h = 128) : Grey(bus, w, h, 2) {}
  bool begin() override {
    if (!bus_.begin(10000000)) return false;
    bus_.reset();
    static const uint8_t START[] EPX_ROM = {0xFD, 0x12, 0xAE, 0x81, 0x80, 0xA0, 0x51, 0xA1, 0x00, 0xA2, 0x00, 0xA4, 0xA8, 0x7F, 0xB1, 0xF1,
                                            0xB3, 0x00, 0xAB, 0x01, 0xB6, 0x0F, 0xBE, 0x0F, 0xBC, 0x08, 0xD5, 0x62};
    uint8_t b[sizeof START];
    for (size_t i = 0; i < sizeof b; i++) b[i] = rom8(START + i);
    bus_.orders(b, sizeof b);
    return true;
  }
  void brightness(uint8_t level) override { const uint8_t b[] = {0x81, level}; bus_.orders(b, 2); }

 protected:
  void window(const Rect& r) override {
    int left = (128 - wide_) / 2;
    const uint8_t b[] = {0x15, uint8_t((left + r.x) / 2), uint8_t((left + r.right()) / 2 - 1), 0x75, uint8_t(r.y), uint8_t(r.bottom() - 1)};
    bus_.orders(b, sizeof b);
  }
};

}  // namespace epx
