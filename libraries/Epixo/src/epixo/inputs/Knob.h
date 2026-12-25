// A rotary encoder, with or without a button.
//   epx::Knob knob(A, B, SW);
//   screen.input(knob);
// Turning moves from one component to the next. Pressing picks one, and turning then changes it.
#pragma once
#include "../displays/pins.h"
#include "../screen.h"

#if defined(ARDUINO)

namespace epx {

class Knob : public KeyInput {
 public:
  // 'steps' is how many signals one click gives: 4 for most knobs, 2 for some.
  Knob(int a, int b, int button = -1, int steps = 4) : a_(int16_t(a)), b_(int16_t(b)), button_(int16_t(button)), steps_(int8_t(steps)) {}
  void begin() override;
  void poll(Stage& s, uint32_t t) override {
    noInterrupts();
    count();
    int8_t n = int8_t(count_ / steps_);
    count_ = int8_t(count_ - n * steps_);
    interrupts();
    for (; n > 0; n--) s.press(Press::Next);
    for (; n < 0; n++) s.press(Press::Back);
    if (button_ < 0) return;
    bool on = !pinGet(button_);
    if (on != on_ && t - since_ >= 20) { on_ = on; since_ = t; if (on) s.press(Press::Enter); }
  }

 private:
  static void first();
  static void second();
  void count();
  static Knob* knobs_[2];
  uint32_t since_ = 0;
  int16_t a_, b_, button_;
  int8_t steps_;
  volatile int8_t count_ = 0;
  volatile uint8_t state_ = 3;
  bool on_ = false;
};

}  // namespace epx
#endif
