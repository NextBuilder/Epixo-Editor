// Displays and touch for the example sketches when they run in a web page: every driver draws into memory that a canvas shows.
#pragma once
#include <Epixo.h>

namespace epx {

class PageDisplay : public Display {
 public:
  uint32_t* px = nullptr;
  bool changed = false;
  PageDisplay(int w, int h, bool mono = false, bool paper = false) : Display(w, h, mono), paper_(paper) { slow_ = paper; }
  bool begin() override {
    if (!px) px = new uint32_t[size_t(w_) * size_t(h_)]();
    return true;
  }
  // As many pixels as the page has for it, so nothing is stretched.
  void resize(int w, int h) { delete[] px; w_ = int16_t(w); h_ = int16_t(h); px = new uint32_t[size_t(w) * size_t(h)](); }
  void rotate(uint8_t q) override { if (q & 1) { int16_t w = w_; w_ = h_; h_ = w; } }
  void push(const Rect& r, uint16_t* p) override {
    for (int y = 0; y < r.h; y++) for (int x = 0; x < r.w; x++) { Color c = from565(*p++); set(r.x + x, r.y + y, c.r, c.g, c.b); }
  }
  void push(const Rect& r, const uint8_t* b) override {
    for (int y = 0; y < r.h; y++) for (int x = 0; x < r.w; x++) {
      bool on = b[y / 8 * r.w + x] >> (y & 7) & 1;
      if (paper_) { uint8_t v = on ? 0xF2 : 0x1A; set(r.x + x, r.y + y, v, v, uint8_t(v - 3)); } else set(r.x + x, r.y + y, on ? 0xEA : 6, on ? 0xF6 : 7, on ? 0xFF : 9);
    }
  }

 private:
  bool paper_;
  void set(int x, int y, uint8_t r, uint8_t g, uint8_t b) { px[y * w_ + x] = 0xFF000000u | uint32_t(b) << 16 | uint32_t(g) << 8 | r; changed = true; }
};

struct PageBus { template <class... A> PageBus(A...) {} };
typedef PageBus SpiBus, QspiBus, I2cBus;

struct ST7789 : PageDisplay { ST7789(PageBus&, int w = 240, int h = 320) : PageDisplay(w, h) {} };
struct ILI9341 : PageDisplay { ILI9341(PageBus&) : PageDisplay(240, 320) {} };
struct GC9A01 : PageDisplay { GC9A01(PageBus&) : PageDisplay(240, 240) {} };
struct CO5300 : PageDisplay { CO5300(PageBus&, int w, int h) : PageDisplay(w, h) {} };
struct SSD1306 : PageDisplay { SSD1306(PageBus&) : PageDisplay(128, 64, true) {} };
struct EPaper290 : PageDisplay { EPaper290(PageBus&, int) : PageDisplay(128, 296, true, true) {} };

// The finger on the page. Every sketch gets it, also those that work with a knob or a button on real boards.
struct PageTouch : TouchInput {
  static bool on;
  static int x, y;
  template <class... A> PageTouch(A...) {}
  bool read(int& tx, int& ty) override { if (on) { tx = x; ty = y; } return on; }
};
typedef PageTouch FT6236;

struct PageKeys : KeyInput { template <class... A> PageKeys(A...) {} void begin() override {} void poll(Stage&, uint32_t) override {} };
typedef PageKeys Knob, PushButton;

}  // namespace epx
