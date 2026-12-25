// Draws through GxEPD2, which knows most e-paper displays.
//   GxEPD2_290_GDEY029T94 paper(CS, DC, RST, BUSY);
//   epx::OnGxEPD2 display(paper);
//   In setup(): paper.init(); screen.begin();
#pragma once
#include <GxEPD2_EPD.h>

#include "../displays/Turned.h"

namespace epx {

class OnGxEPD2 : public Display {
 public:
  explicit OnGxEPD2(GxEPD2_EPD& paper) : Display(paper.WIDTH, paper.HEIGHT, true), paper_(paper) { slow_ = true; stepX_ = 8; }
  bool begin() override { paper_.writeScreenBuffer(0xFF); fast_ = 0; return true; }
  void start() override { box_ = Rect(); }
  void push(const Rect& r, const uint8_t* b) override {
    // The display wants its eight pixels side by side, so blocks of eight by eight are turned.
    uint8_t out[8 * 16];
    for (int y = 0; y < r.h; y += 8) for (int x = 0; x < r.w; x += 128) {
      int w = least(128, r.w - x), n = (w + 7) / 8;
      memset(out, 0, sizeof out);
      for (int i = 0; i < w; i++) { uint8_t v = b[y / 8 * r.w + x + i]; for (int j = 0; j < 8; j++) if (v >> j & 1) out[j * n + i / 8] = uint8_t(out[j * n + i / 8] | 0x80 >> (i & 7)); }
      int h = least(8, r.h - y);
      if (again_) paper_.writeImageAgain(out, int16_t(r.x + x), int16_t(r.y + y), int16_t(n * 8), int16_t(h));
      else if (fast_) paper_.writeImage(out, int16_t(r.x + x), int16_t(r.y + y), int16_t(n * 8), int16_t(h));
      else paper_.writeImageForFullRefresh(out, int16_t(r.x + x), int16_t(r.y + y), int16_t(n * 8), int16_t(h));
    }
    box_ = box_.around(r);
  }
  void finish() override {
    if (again_) return;
    if (fast_ && paper_.hasFastPartialUpdate) { paper_.refresh(box_.x, box_.y, box_.w, box_.h); fast_--; }
    else { paper_.refresh(false); fast_ = 20; }
    paper_.powerOff();
  }
  bool more() override { return again_ = !again_ && paper_.hasFastPartialUpdate; }
  void sleep(bool on) override { if (on) { paper_.hibernate(); fast_ = 0; } }

 private:
  GxEPD2_EPD& paper_;
  Rect box_;
  uint8_t fast_ = 0;
  bool again_ = false;
};

}  // namespace epx
