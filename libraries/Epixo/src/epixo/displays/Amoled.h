// What AMOLED displays share: they make their own light, and take pixels in pairs.
#pragma once
#include "Panel.h"
#include "Turned.h"

namespace epx {

class Amoled : public Panel {
 public:
  // The picture is turned on its way to the display, which costs a little time.
  void push(const Rect& r, uint16_t* p) override {
    if (!turn_ || !own_) { Panel::push(r, p); return; }
    Turned t(r, turn_, wide_, tall_);
    window(t.box.x + left_, t.box.y + top_, t.box.w, t.box.h);
    uint16_t row[240];
    int k = 0;
    for (int y = 0; y < t.box.h; y++) {
      const uint16_t* s = p + t.first + y * t.line;
      for (int x = 0; x < t.box.w; x++, s += t.next) { row[k++] = *s; if (k == 240) { bus_.pixels(row, 240); k = 0; } }
    }
    if (k) bus_.pixels(row, size_t(k));
  }

 protected:
  template <size_t N> Amoled(Bus& bus, const uint8_t (&table)[N], int w, int h, int left, bool turnsItself, uint32_t hz) : Panel(bus, table, w, h, left * 2 + w, h, -1, 0, hz) {
    self_ = true; own_ = !turnsItself; left_ = int16_t(left);
    stepX_ = stepY_ = 2;
  }
  void aim() override { if (!own_) Panel::aim(); else bus_.send(0x36, &order_, 1); }
  bool own_;
};

}  // namespace epx
