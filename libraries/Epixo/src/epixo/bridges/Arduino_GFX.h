// Draws through Arduino_GFX (GFX Library for Arduino), which knows many displays, RGB and MIPI-DSI ones as well.
//   Arduino_GFX* gfx = new Arduino_...;
//   epx::OnArduino_GFX display(*gfx, 480, 480);
//   In setup(): gfx->begin(); screen.begin();
#pragma once
#include <Arduino_GFX_Library.h>

#include "../display.h"

namespace epx {

class OnArduino_GFX : public Display {
 public:
  OnArduino_GFX(Arduino_GFX& gfx, int w, int h) : Display(w, h), gfx_(gfx) { stepX_ = stepY_ = 2; }
  bool begin() override { size(); return true; }
  void push(const Rect& r, uint16_t* p) override { gfx_.draw16bitRGBBitmap(r.x, r.y, p, r.w, r.h); }
  void finish() override { gfx_.flush(); }
  void rotate(uint8_t quarters) override { gfx_.setRotation(quarters & 3); size(); }

 private:
  void size() { w_ = gfx_.width(); h_ = gfx_.height(); }
  Arduino_GFX& gfx_;
};

}  // namespace epx
