#include "motion.h"

namespace epx {

bool still = false;

int32_t ease(Ease e, int32_t t) {
  if (t <= 0) return 0;
  if (t >= 65536) return 65536;
  int32_t u = 65536 - t, u3 = mul16(mul16(u, u), u);
  switch (e) {
    case Ease::In: return mul16(mul16(t, t), t);
    case Ease::Out: return 65536 - u3;
    case Ease::InOut: return t < 32768 ? 4 * mul16(mul16(t, t), t) : 65536 - 4 * u3;
    case Ease::Back: return 65536 - mul16(177051, u3) + mul16(111515, mul16(u, u));
    case Ease::Spring: return 65536 - mul16(u3, cosine(Fix::raw(int32_t((int64_t(t) * 560 * 256L) >> 16))));
    case Ease::Bounce: {
      const int32_t k = 495616;  // 7.5625
      if (t < 23831) return mul16(k, mul16(t, t));
      if (t < 47663) { t -= 35747; return mul16(k, mul16(t, t)) + 49152; }
      if (t < 59578) { t -= 53620; return mul16(k, mul16(t, t)) + 61440; }
      t -= 62557;
      return mul16(k, mul16(t, t)) + 64512;
    }
    case Ease::Step: return 0;
    default: return t;
  }
}

bool Value::step(uint32_t t) {
  if (!ms_) return false;
  if (fresh_) { fresh_ = false; start_ = t + wait_; }
  Fix was = at_;
  int32_t gone = int32_t(t - start_);
  if (still || gone >= int32_t(ms_)) { at_ = to_; ms_ = 0; return true; }
  if (gone <= 0) return false;
  at_ = Fix::raw(from_.v + mul16(to_.v - from_.v, ease(ease_, int32_t((int64_t(gone) << 16) / ms_))));
  return at_ != was;
}

bool Spring::step(uint32_t t) {
  int32_t ms = last_ ? least<int32_t>(int32_t(t - last_), 64) : 16;
  last_ = t;
  if (at == goal_ && !speed.v) { last_ = 0; return false; }
  if (still) { at = goal_; speed = 0; return true; }
  Fix was = at;
  for (; ms > 0; ms -= 4) {
    int32_t pull = int32_t((int64_t(goal_.v - at.v) * stiff - int64_t(speed.v) * damp) / 250);
    speed.v += pull;
    at.v += speed.v / 250;
  }
  if (size(goal_.v - at.v) < 64 && size(speed.v) < 1500) { at = goal_; speed = 0; }
  return at != was;
}

Fix Track::at(uint32_t ms) const {
  uint16_t all = duration();
  if (loop_ && all) ms %= all;
  if (ms <= keys_[0].at) return keys_[0].value;
  if (ms >= all) return keys_[n_ - 1].value;
  uint8_t i = 1;
  while (ms >= keys_[i].at) i++;
  const Key &a = keys_[i - 1], &b = keys_[i];
  return Fix::raw(a.value.v + mul16(b.value.v - a.value.v, ease(b.ease, int32_t(((ms - a.at) << 16) / (b.at - a.at)))));
}

void Timeline::step(uint32_t t) {
  if (!on_) return;
  if (fresh_) { fresh_ = false; start_ = t; }
  while (on_ && next_ < n_ && t - start_ >= cues_[next_].at) cues_[next_++].run();
  if (on_ && next_ >= n_) { if (loop_) { next_ = 0; start_ = t; } else on_ = false; }
}

}  // namespace epx
