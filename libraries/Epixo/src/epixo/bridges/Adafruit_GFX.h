// Draws through any display that Adafruit GFX supports.
//   Adafruit_ST7789 tft(CS, DC, RST);
//   epx::OnAdafruit<Adafruit_ST7789> display(tft, 240, 280);         colour displays
//   Adafruit_SSD1306 oled(128, 64);
//   epx::OnAdafruitMono<Adafruit_SSD1306> display(oled, 128, 64);     one-colour displays
// Start the display yourself in setup(), before screen.begin().
#pragma once
#include <Adafruit_GFX.h>

#include "../display.h"

namespace epx {

template <class Tft> class OnAdafruit : public Display {
 public:
  OnAdafruit(Tft& tft, int w, int h) : Display(w, h), tft_(tft) {}
  bool begin() override { size(); return true; }
  void push(const Rect& r, uint16_t* p) override { tft_.drawRGBBitmap(r.x, r.y, p, r.w, r.h); }
  void rotate(uint8_t quarters) override { tft_.setRotation(quarters & 3); size(); }

 private:
  void size() { w_ = tft_.width(); h_ = tft_.height(); }
  Tft& tft_;
};

// 'on' and 'off' are the two colours, for libraries that number them differently.
template <class Oled> class OnAdafruitMono : public Display {
 public:
  OnAdafruitMono(Oled& oled, int w, int h, uint16_t on = 1, uint16_t off = 0) : Display(w, h, true), oled_(oled), on_(on), off_(off) {}
  bool begin() override { size(); return true; }
  void push(const Rect& r, const uint8_t* b) override {
    for (int y = 0; y < r.h; y++) for (int x = 0; x < r.w; x++) oled_.drawPixel(int16_t(r.x + x), int16_t(r.y + y), b[y / 8 * r.w + x] >> (y & 7) & 1 ? on_ : off_);
  }
  void finish() override { oled_.display(); }
  void rotate(uint8_t quarters) override { oled_.setRotation(quarters & 3); size(); }

 private:
  void size() { w_ = oled_.width(); h_ = oled_.height(); }
  Oled& oled_;
  uint16_t on_, off_;
};

}  // namespace epx
