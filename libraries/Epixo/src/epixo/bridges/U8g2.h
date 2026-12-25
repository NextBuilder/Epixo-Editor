// Draws through U8g2, which knows nearly every one-colour display. The small constructors, ending in _1_, are enough.
//   U8G2_SSD1306_128X64_NONAME_1_HW_I2C u8g2(U8G2_R0);
//   epx::OnU8g2 display(u8g2, 128, 64);
//   In setup(): u8g2.begin(); screen.begin();
#pragma once
#include <U8g2lib.h>

#include "../display.h"

namespace epx {

class OnU8g2 : public Display {
 public:
  OnU8g2(U8G2& u, int w, int h) : Display(w, h, true), u_(u) { stepX_ = 8; }
  bool begin() override { return true; }
  void push(const Rect& r, const uint8_t* b) override {
    // U8g2 holds its pictures the same way.
    for (int y = 0; y < r.h / 8; y++) u8x8_DrawTile(u_.getU8x8(), uint8_t(r.x / 8), uint8_t(r.y / 8 + y), uint8_t(r.w / 8), const_cast<uint8_t*>(b) + y * r.w);
  }
  void finish() override { u8x8_RefreshDisplay(u_.getU8x8()); }
  void brightness(uint8_t level) override { u_.setContrast(level); }
  void sleep(bool on) override { u_.setPowerSave(on); }

 private:
  U8G2& u_;
};

}  // namespace epx
