// Movement: easing, values that glide to where they should be, springs, keyframes and timelines.
#pragma once
#include "base.h"

namespace epx {

enum class Ease : uint8_t { Linear, In, Out, InOut, Back, Spring, Bounce, Step };

// t and the result go from 0 to 65536. Back and Spring go a little past the end and return.
int32_t ease(Ease e, int32_t t);

// When true, everything goes straight to its end. Screens turn it on for e-paper, and it suits people who prefer less movement.
extern bool still;

// A number that glides instead of jumping: level.to(80); then level.step(now()) in every frame.
class Value {
 public:
  Value(Fix v = 0) : from_(v), to_(v), at_(v) {}
  void set(Fix v) { from_ = to_ = at_ = v; ms_ = 0; }
  void to(Fix v, uint16_t ms = 400, Ease e = Ease::Out, uint16_t wait = 0) {
    from_ = at_; to_ = v; ms_ = ms; wait_ = wait; ease_ = e; fresh_ = true;
    if (!ms) at_ = v;
  }
  // Moves on, and says whether the number changed.
  bool step(uint32_t t);
  bool busy() const { return ms_ != 0; }
  Fix goal() const { return to_; }
  operator Fix() const { return at_; }
  Fix get() const { return at_; }

 private:
  Fix from_, to_, at_;
  uint32_t start_ = 0;
  uint16_t ms_ = 0, wait_ = 0;
  Ease ease_ = Ease::Out;
  bool fresh_ = false;
};

// A weight on a spring. It keeps its speed when the goal changes, which suits things that follow a finger.
class Spring {
 public:
  Fix at, speed;
  int16_t stiff, damp;
  explicit Spring(Fix v = 0, int stiffness = 180, int damping = 22) : at(v), speed(0), stiff(int16_t(stiffness)), damp(int16_t(damping)), goal_(v) {}
  void to(Fix v) { goal_ = v; }
  void set(Fix v) { at = goal_ = v; speed = 0; }
  Fix goal() const { return goal_; }
  bool step(uint32_t t);

 private:
  Fix goal_;
  uint32_t last_ = 0;
};

// One moment of a movement: at this many milliseconds the value is this, reached in this way.
struct Key { uint16_t at; Fix value; Ease ease; };

class Track {
 public:
  template <size_t N> explicit Track(const Key (&keys)[N], bool loop = true) : keys_(keys), n_(uint8_t(N)), loop_(loop) {}
  uint16_t duration() const { return keys_[n_ - 1].at; }
  Fix at(uint32_t ms) const;

 private:
  const Key* keys_;
  uint8_t n_;
  bool loop_;
};

// Calls functions at set moments, to stage a whole scene.
struct Cue { uint16_t at; void (*run)(); };

class Timeline {
 public:
  template <size_t N> explicit Timeline(const Cue (&cues)[N], bool loop = false) : cues_(cues), n_(uint8_t(N)), loop_(loop) {}
  void play() { next_ = 0; fresh_ = on_ = true; }
  void stop() { on_ = false; }
  bool playing() const { return on_; }
  void step(uint32_t t);

 private:
  const Cue* cues_;
  uint8_t n_, next_ = 0;
  bool loop_, on_ = false, fresh_ = false;
  uint32_t start_ = 0;
};

// Where a repeating movement is, from 0 to 65535.
inline uint16_t phase(uint32_t t, uint32_t ms) { return ms ? uint16_t((uint64_t(t % ms) << 16) / ms) : 0; }

}  // namespace epx
