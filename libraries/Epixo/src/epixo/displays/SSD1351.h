// SSD1351: colour OLED displays of 128 × 128 and 128 × 96.
#pragma once
#include "../display.h"
#include "Bus.h"

namespace epx {

class SSD1351 : public Display {
 public:
  SSD1351(Bus& bus, int w = 128, int h = 128) : Display(w, h), bus_(bus), wide_(int16_t(w)), tall_(int16_t(h)) {}
  bool begin() override {
    if (!bus_.begin(16000000)) return false;
    bus_.reset();
    bus_.put(0xFD, 0x12); bus_.put(0xFD, 0xB1);       // unlock
    bus_.send(0xAE);
    bus_.put(0xB3, 0xF1); bus_.put(0xCA, 0x7F);       // clock, rows
    bus_.put(0xA2, 0x00); bus_.put(0xB5, 0x00);
    bus_.put(0xAB, 0x01); bus_.put(0xB1, 0x32);
    bus_.put(0xBE, 0x05); bus_.send(0xA6);
    bus_.put(0xC1, 0xC8, 0x80, 0xC8);                 // red, green and blue in balance
    brightness(level_);
    bus_.put(0xB4, 0xA0, 0xB5, 0x55); bus_.put(0xB6, 0x01);
    on_ = true;
    rotate(turn_);
    return true;
  }
  void start() override { bus_.start(); }
  void finish() override { bus_.stop(); if (!lit_) { lit_ = true; bus_.send(0xAF); } }
  void push(const Rect& r, uint16_t* p) override {
    bool side = turn_ & 1;
    bus_.put(side ? 0x75 : 0x15, r.x, r.right() - 1);
    bus_.put(side ? 0x15 : 0x75, r.y, r.bottom() - 1);
    bus_.send(0x5C);
    bus_.pixels(p, size_t(r.w) * r.h);
  }
  void rotate(uint8_t quarters) override {
    static const uint8_t way[4] = {0x74, 0x77, 0x66, 0x65};
    turn_ = quarters & 3;
    w_ = turn_ & 1 ? tall_ : wide_;
    h_ = turn_ & 1 ? wide_ : tall_;
    if (!on_) return;
    bus_.put(0xA0, way[turn_]);
    bus_.put(0xA1, turn_ < 2 ? tall_ : 0);
  }
  void brightness(uint8_t level) override { level_ = level; bus_.put(0xC7, level >> 4); }
  void sleep(bool on) override { bus_.send(on ? 0xAE : 0xAF); }

 private:
  Bus& bus_;
  int16_t wide_, tall_;
  uint8_t turn_ = 0, level_ = 255;
  bool on_ = false, lit_ = false;
};

}  // namespace epx
