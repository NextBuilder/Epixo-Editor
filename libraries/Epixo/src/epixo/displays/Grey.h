// OLED displays with sixteen shades of one colour. Colours are shown by how light they are.
#pragma once
#include "Bus.h"
#include "Turned.h"

namespace epx {

class Grey : public Display {
 public:
  void start() override { bus_.start(); }
  void finish() override { bus_.stop(); if (!lit_) { lit_ = true; bus_.send(0xAF); } }
  void push(const Rect& r, uint16_t* p) override {
    Turned t(r, turn_, wide_, tall_);
    window(t.box);
    uint8_t out[32];
    uint8_t k = 0;
    for (int y = 0; y < t.box.h; y++) {
      const uint16_t* s = p + t.first + y * t.line;
      for (int x = 0; x < t.box.w; x += 2, s += 2 * t.next) {
        out[k++] = uint8_t((from565(s[0]).light() & 0xF0) | from565(s[t.next]).light() >> 4);
        if (k == sizeof out) { bus_.data(out, k); k = 0; }
      }
    }
    if (k) bus_.data(out, k);
  }
  void rotate(uint8_t quarters) override {
    turn_ = quarters & 3;
    bool side = turn_ & 1;
    w_ = side ? tall_ : wide_;
    h_ = side ? wide_ : tall_;
    stepX_ = side ? 1 : pack_;
    stepY_ = side ? pack_ : 1;
  }
  void sleep(bool on) override { bus_.send(on ? 0xAE : 0xAF); }

 protected:
  Grey(Bus& bus, int w, int h, uint8_t pack) : Display(w, h), bus_(bus), wide_(int16_t(w)), tall_(int16_t(h)), pack_(pack) { stepX_ = pack; }
  virtual void window(const Rect& r) = 0;
  Bus& bus_;
  int16_t wide_, tall_;
  uint8_t pack_, turn_ = 0;
  bool lit_ = false;
};

}  // namespace epx
