// SSD1322: 3.12 inch OLED displays of 256 × 64 with sixteen shades, over SPI.
#pragma once
#include "Grey.h"

namespace epx {

class SSD1322 : public Grey {
 public:
  SSD1322(Bus& bus, int w = 256, int h = 64) : Grey(bus, w, h, 4) {}
  bool begin() override {
    if (!bus_.begin(10000000)) return false;
    bus_.reset();
    bus_.put(0xFD, 0x12);
    bus_.send(0xAE);
    bus_.put(0xB3, 0x91); bus_.put(0xCA, tall_ - 1); bus_.put(0xA2, 0x00); bus_.put(0xA1, 0x00);
    bus_.put(0xA0, 0x14, 0x11);
    bus_.put(0xAB, 0x01); bus_.put(0xB4, 0xA0, 0xFD); bus_.put(0xC1, 0x9F); bus_.put(0xC7, 0x0F);
    bus_.send(0xB9);
    bus_.put(0xB1, 0xE2); bus_.put(0xD1, 0xA2, 0x20); bus_.put(0xBB, 0x1F); bus_.put(0xB6, 0x08); bus_.put(0xBE, 0x07);
    bus_.send(0xA6);
    bus_.send(0xA9);
    return true;
  }
  void brightness(uint8_t level) override { bus_.put(0xC1, level); }

 protected:
  void window(const Rect& r) override {
    // Columns go four pixels at a time, and the glass sits in the middle of 480.
    int left = (480 - wide_) / 8;
    bus_.put(0x15, left + r.x / 4, left + r.right() / 4 - 1);
    bus_.put(0x75, r.y, r.bottom() - 1);
    bus_.send(0x5C);
  }
};

}  // namespace epx
