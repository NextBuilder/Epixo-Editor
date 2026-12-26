// Values you can read at a glance: bars, rings, gauges, batteries and charts.
#pragma once
#include "basic.h"

namespace epx {

// What all meters share: a range, a value that glides and two colours.
class Meter : public Widget {
 public:
  void set(Fix v, uint16_t ms = 600) { v = within(v, lo_, hi_); if (v == at_.goal()) return; at_.to(v, ms); changed(); }
  Fix value() const { return at_.goal(); }
  void range(Fix from, Fix to) { lo_ = from; hi_ = to; dirty(); }
  void colors(Color a, Color b) { a_ = a; b_ = b; own_ = true; dirty(); }
  void color(Color c) { colors(c, c); }
  void tick(uint32_t t) override { if (at_.step(t)) changed(); }

 protected:
  Meter(Group& in, int x, int y, int w, int h) : Widget(in, x, y, w, h) {}
  virtual void changed() { dirty(); }
  Fix part() const { return hi_ > lo_ ? within((at_.get() - lo_) / (hi_ - lo_), Fix(0), Fix(1)) : Fix(0); }
  Color a() const { return own_ ? a_ : theme().accent; }
  Color b() const { return own_ ? b_ : theme().accent2; }
  Value at_;
  Fix lo_ = 0, hi_ = 100;
  Color a_, b_;
  bool own_ = false;
};

class Progress : public Meter {
 public:
  Progress(Group& in, int x, int y, int w, int h) : Meter(in, x, y, w, h) {}
  // Light runs along the bar while something is going on.
  Progress& busy(bool on = true) { busy_ = on; dirty(); return *this; }
  Progress& corners(int r) { round_ = int16_t(r); dirty(); return *this; }
  Progress& pieces(int n) { pieces_ = uint8_t(n); dirty(); return *this; }
  void draw(Canvas& c) override;
  void tick(uint32_t t) override { Meter::tick(t); if (busy_ && !still) { run_ = phase(t, 1500); dirty(); } }

 private:
  uint16_t run_ = 0;
  int16_t round_ = -1;
  uint8_t pieces_ = 0;
  bool busy_ = false;
};

// An arc that fills up. Angles are in degrees, 0 right and 90 down, so 135 to 405 leaves a gap at the bottom.
class Gauge : public Meter {
 public:
  Gauge(Group& in, int x, int y, int size, Fix from = 135, Fix to = 405) : Meter(in, x, y, size, size), from_(from), to_(to) {}
  Gauge& thick(Fix t) { thick_ = t; dirty(); return *this; }
  // Straight ends instead of round ones.
  Gauge& flat(bool on = true) { cap_ = on ? Cap::Flat : Cap::Round; dirty(); return *this; }
  Gauge& glow(int blur) { glow_ = int8_t(blur); dirty(); return *this; }
  // Colours for parts of the range, such as green, amber and red. They replace the gradient.
  template <size_t N> Gauge& through(const Stop (&stops)[N]) { stops_ = stops; count_ = uint8_t(N); dirty(); return *this; }
  // Small lines inside the arc, with every 'big'th one longer.
  Gauge& ticks(int n, int big = 0) { ticks_ = uint8_t(n); big_ = uint8_t(big); dirty(); return *this; }
  Gauge& needle(bool on = true) { needle_ = on; dirty(); return *this; }
  // A round knob at the end of the arc that a finger can move.
  Gauge& knob(bool on = true) { knob_ = on; dirty(); return *this; }
  bool takes() const override { return knob_; }
  bool turns() const override { return knob_; }
  bool drags(int, int) const override { return knob_; }
  bool press(Press p) override;
  bool touch(const Touch& t) override;
  void draw(Canvas& c) override;
  Rect spread() const override { int g = most<int>(blur(), 2); return Rect(-g, -g, r_.w + 2 * g, r_.h + 2 * g); }
  int corner() const override { return -1; }  // the knob grows instead of an outline

 protected:
  void changed() override;

 private:
  int blur() const { return theme().mono ? 0 : glow_ >= 0 ? glow_ : theme().glow ? r_.w / 14 + 3 : 0; }
  Fix width() const { return thick_.v ? thick_ : Fix(r_.w) * Fix(0.09); }
  Fix from_, to_, thick_, shown_;
  const Stop* stops_ = nullptr;
  uint8_t count_ = 0, ticks_ = 0, big_ = 0;
  int8_t glow_ = -1;
  Cap cap_ = Cap::Round;
  bool needle_ = false, knob_ = false;
};

// A full ring, for progress and countdowns.
class Ring : public Gauge {
 public:
  Ring(Group& in, int x, int y, int size) : Gauge(in, x, y, size, -90, 270) {}
};

// Several values as parts of one ring.
class Donut : public Widget {
 public:
  Donut(Group& in, int x, int y, int size, Fix thick = 0) : Widget(in, x, y, size, size), thick_(thick), grow_(0) {}
  struct Slice { Fix value; Color color; };
  template <size_t N> void set(const Slice (&s)[N]) { slices_ = s; n_ = uint8_t(N); grow_.set(0); grow_.to(1000, 900, Ease::InOut); dirty(); }
  void tick(uint32_t t) override { if (grow_.step(t)) dirty(); }
  void draw(Canvas& c) override;

 private:
  const Slice* slices_ = nullptr;
  Fix thick_;
  Value grow_;
  uint8_t n_ = 0;
};

// A bar of zones with a marker over the value, such as battery health.
class LevelBar : public Meter {
 public:
  LevelBar(Group& in, int x, int y, int w, int h) : Meter(in, x, y, w, h) {}
  template <size_t N> LevelBar& through(const Stop (&stops)[N]) { stops_ = stops; count_ = uint8_t(N); dirty(); return *this; }
  // Splits the bar into equal parts with small gaps.
  LevelBar& zones(int n) { zones_ = uint8_t(n); dirty(); return *this; }
  void draw(Canvas& c) override;
  Rect spread() const override { int k = r_.h * 21 / 100 + 4; return Rect(-k, -2, r_.w + 2 * k, r_.h + 6); }

 private:
  const Stop* stops_ = nullptr;
  uint8_t count_ = 0, zones_ = 0;
};

class Battery : public Meter {
 public:
  Battery(Group& in, int x, int y, int w, int h) : Meter(in, x, y, w, h) {}
  Battery& charging(bool on = true) { if (on != charging_) { charging_ = on; dirty(); } return *this; }
  void draw(Canvas& c) override;
  void tick(uint32_t t) override { Meter::tick(t); if (charging_ && !still) { run_ = phase(t, 1800); dirty(); } }

 private:
  uint16_t run_ = 0;
  bool charging_ = false;
};

// Bars for how strong a connection is.
class Signal : public Widget {
 public:
  Signal(Group& in, int x, int y, int w, int h, int bars = 4) : Widget(in, x, y, w, h), n_(uint8_t(bars)) {}
  void set(int bars) { if (bars != on_) { on_ = int8_t(bars); dirty(); } }
  // From the strength Wi-Fi reports, in dBm.
  void rssi(int dbm) { set(dbm >= -55 ? n_ : dbm <= -95 ? 0 : (dbm + 95) * n_ / 40 + 1 > n_ ? n_ : (dbm + 95) * n_ / 40 + 1); }
  void draw(Canvas& c) override;

 private:
  uint8_t n_;
  int8_t on_ = 0;
};

class Spinner : public Widget {
 public:
  enum Look : uint8_t { Arc, Dots, Rays };
  Spinner(Group& in, int x, int y, int size, Look look = Arc) : Widget(in, x, y, size, size), look_(look) {}
  Spinner& color(Color c) { color_ = c; own_ = true; dirty(); return *this; }
  void draw(Canvas& c) override;
  void tick(uint32_t t) override { if (!still) { t_ = t; dirty(); } }
  Rect spread() const override { return Rect(-1, -1, r_.w + 2, r_.h + 2); }

 private:
  uint32_t t_ = 0;
  Color color_;
  Look look_;
  bool own_ = false;
};

// Lines, filled areas or bars. It keeps its own points: Chart<60> holds the last sixty.
class ChartBase : public Widget {
 public:
  enum Look : uint8_t { Line, Area, Bars, Dots };
  // Adds a point at the right and moves the rest along.
  void add(Fix v);
  void put(int i, Fix v) { if (i >= 0 && i < room_) { points_[(head_ + i) % room_] = v; if (i >= count_) count_ = int16_t(i + 1); dirty(); } }
  void clear() { count_ = head_ = 0; dirty(); }
  Fix last() const { return count_ ? get(count_ - 1) : Fix(0); }
  ChartBase& look(Look l) { look_ = l; dirty(); return *this; }
  // Without a range the chart fits itself to its points.
  ChartBase& range(Fix from, Fix to) { lo_ = from; hi_ = to; fixed_ = true; dirty(); return *this; }
  ChartBase& colors(Color a, Color b) { a_ = a; b_ = b; own_ = true; dirty(); return *this; }
  ChartBase& grid(int lines) { grid_ = uint8_t(lines); dirty(); return *this; }
  ChartBase& smooth(bool on = true) { smooth_ = on; dirty(); return *this; }
  ChartBase& thick(Fix t) { thick_ = t; dirty(); return *this; }
  // A dot on the newest point.
  ChartBase& tip(bool on = true) { tip_ = on; dirty(); return *this; }
  void draw(Canvas& c) override;
  void tick(uint32_t t) override { bool a = slide_.step(t); if (l_.step(t) | h_.step(t) | a) dirty(); }
  Rect spread() const override { return Rect(-6, -6, r_.w + 12, r_.h + 12); }

 protected:
  ChartBase(Group& in, int x, int y, int w, int h, Fix* points, int room) : Widget(in, x, y, w, h), points_(points), room_(int16_t(room)), slide_(0) {}

 private:
  Fix get(int i) const { return points_[(head_ + i) % room_]; }
  void fit(bool now);
  Fix* points_;
  int16_t room_, count_ = 0, head_ = 0;
  Fix lo_ = 0, hi_ = 100, thick_ = 2.5;
  Value l_, h_, slide_;
  Color a_, b_;
  Look look_ = Line;
  uint8_t grid_ = 0;
  bool fixed_ = false, own_ = false, smooth_ = true, tip_ = false;
};
template <int N = 48>
class Chart : public ChartBase {
 public:
  Chart(Group& in, int x, int y, int w, int h, Look l = Line) : ChartBase(in, x, y, w, h, own_, N) { look(l); }

 private:
  Fix own_[N];
};

// A clock with hands.
class Clock : public Widget {
 public:
  Clock(Group& in, int x, int y, int size) : Widget(in, x, y, size, size) {}
  void set(int hours, int minutes, int seconds = -1) { h_ = int8_t(hours); m_ = int8_t(minutes); if (seconds != s_ && seconds >= 0) { beat_.set(0); beat_.to(256, 240, Ease::Back); } s_ = int8_t(seconds); dirty(); }
  Clock& numbers(bool on = true) { numbers_ = on; dirty(); return *this; }
  void tick(uint32_t t) override { if (beat_.step(t)) dirty(); }
  void draw(Canvas& c) override;

 private:
  Value beat_;
  int8_t h_ = 10, m_ = 9, s_ = -1;
  bool numbers_ = false;
};

}  // namespace epx
