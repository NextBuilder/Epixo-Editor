// Draws through LovyanGFX, M5GFX or M5Unified.
//   #include <M5Unified.h>
//   #include <epixo/bridges/LovyanGFX.h>
//   epx::OnLovyan<M5GFX> display(M5.Display);
//   In setup(): M5.begin(); screen.begin();
// Include the other library first. Its touch works too: epx::LovyanTouch<M5GFX> touch(M5.Display);
#pragma once
#include "../screen.h"

namespace epx {

template <class Gfx> class OnLovyan : public Display {
 public:
  explicit OnLovyan(Gfx& gfx) : Display(0, 0), gfx_(gfx) { size(); }
  bool begin() override { size(); return true; }
  void start() override { gfx_.startWrite(); swap_ = gfx_.getSwapBytes(); gfx_.setSwapBytes(true); }
  void finish() override { gfx_.setSwapBytes(swap_); gfx_.endWrite(); }
  void push(const Rect& r, uint16_t* p) override { gfx_.pushImage(r.x, r.y, r.w, r.h, static_cast<const uint16_t*>(p)); }
  void rotate(uint8_t quarters) override { gfx_.setRotation(quarters & 3); size(); }
  void brightness(uint8_t level) override { gfx_.setBrightness(level); }
  void sleep(bool on) override { if (on) gfx_.sleep(); else gfx_.wakeup(); }

 private:
  void size() { w_ = int16_t(gfx_.width()); h_ = int16_t(gfx_.height()); }
  Gfx& gfx_;
  bool swap_ = false;
};

template <class Gfx> class LovyanTouch : public TouchInput {
 public:
  explicit LovyanTouch(Gfx& gfx) : gfx_(gfx) {}
  bool read(int& x, int& y) override {
    int32_t u = 0, v = 0;
    if (!gfx_.getTouch(&u, &v)) return false;
    x = int(u); y = int(v);
    return true;
  }

 private:
  Gfx& gfx_;
};

}  // namespace epx
