#if defined(ARDUINO)
#include "Knob.h"

// Interrupts of the ESP chips have to be in fast memory.
#if defined(ESP32) || defined(ESP8266)
#define EPX_FAST IRAM_ATTR
#else
#define EPX_FAST
#endif

namespace epx {

Knob* Knob::knobs_[2] = {nullptr, nullptr};

void EPX_FAST Knob::first() { knobs_[0]->count(); }
void EPX_FAST Knob::second() { knobs_[1]->count(); }

void EPX_FAST Knob::count() {
  uint8_t now = uint8_t(digitalRead(a_) << 1 | digitalRead(b_)), was = state_;
  if (now == was) return;
  state_ = now;
  // One way round goes 3, 1, 0, 2 and the other way 3, 2, 0, 1. Anything else is noise.
  uint8_t move = uint8_t(was << 2 | now);
  if (move == 13 || move == 4 || move == 2 || move == 11) count_ = int8_t(count_ + 1);
  else if (move == 14 || move == 8 || move == 1 || move == 7) count_ = int8_t(count_ - 1);
}

void Knob::begin() {
  pinIn(a_, true); pinIn(b_, true); pinIn(button_, true);
  state_ = uint8_t(pinGet(a_) << 1 | pinGet(b_));
  // Signals arrive while the screen is drawing, so they are counted as they come. Two knobs can do this.
  for (uint8_t i = 0; i < 2; i++) {
    if (knobs_[i] && knobs_[i] != this) continue;
    knobs_[i] = this;
    void (*f)() = i ? second : first;
    attachInterrupt(digitalPinToInterrupt(a_), f, CHANGE);
    attachInterrupt(digitalPinToInterrupt(b_), f, CHANGE);
    break;
  }
}

}  // namespace epx
#endif
