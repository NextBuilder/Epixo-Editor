// Draws through TFT_eSPI, for boards you have set up for it already.
//   TFT_eSPI tft;
//   epx::OnTFT_eSPI display(tft);
//   In setup(): tft.init(); tft.setRotation(1); screen.begin();
#pragma once
#include <TFT_eSPI.h>

#include "../display.h"

namespace epx {

class OnTFT_eSPI : public Display {
 public:
  explicit OnTFT_eSPI(TFT_eSPI& tft) : Display(tft.width(), tft.height()), tft_(tft) {}
  bool begin() override { size(); return true; }
  void start() override { tft_.startWrite(); swap_ = tft_.getSwapBytes(); tft_.setSwapBytes(true); }
  void finish() override { tft_.setSwapBytes(swap_); tft_.endWrite(); }
  void push(const Rect& r, uint16_t* p) override { tft_.pushImage(r.x, r.y, r.w, r.h, p); }
  void rotate(uint8_t quarters) override { tft_.setRotation(quarters & 3); size(); }

 private:
  void size() { w_ = int16_t(tft_.width()); h_ = int16_t(tft_.height()); }
  TFT_eSPI& tft_;
  bool swap_ = false;
};

}  // namespace epx
