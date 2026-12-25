// A button between a pin and ground.
//   epx::PushButton next(0, epx::Press::Next, epx::Press::Enter);   short press, long press
//   screen.input(next);
#pragma once
#include "../displays/pins.h"
#include "../screen.h"

namespace epx {

class PushButton : public KeyInput {
 public:
  PushButton(int pin, Press onPress) : pin_(int16_t(pin)), tap_(onPress), hold_(onPress), two_(false) {}
  PushButton(int pin, Press onPress, Press onHold) : pin_(int16_t(pin)), tap_(onPress), hold_(onHold), two_(true) {}
  // For buttons that connect the pin to power instead.
  PushButton& high() { high_ = true; return *this; }
  void begin() override { pinIn(pin_, !high_); }
  void poll(Stage& s, uint32_t t) override {
    bool on = pinGet(pin_) == high_;
    if (on != on_) {
      if (t - since_ < 20) return;  // contacts bounce for a moment
      on_ = on; since_ = t;
      if (on) { held_ = false; if (!two_) s.press(tap_); }
      else if (two_ && !held_) s.press(tap_);
    } else if (on_ && two_ && !held_ && t - since_ > 600) { held_ = true; s.press(hold_); }
    else if (on_ && !two_ && t - since_ > 500) { since_ = t - 380; s.press(tap_); }  // repeats while it is held
  }

 private:
  uint32_t since_ = 0;
  int16_t pin_;
  Press tap_, hold_;
  bool two_, high_ = false, on_ = false, held_ = false;
};

}  // namespace epx
