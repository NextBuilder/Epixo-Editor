// Things people press, slide and choose.
#pragma once
#include "basic.h"

namespace epx {

class Button : public Widget {
 public:
  enum Look : uint8_t { Filled, Soft, Outline, Plain };
  Button(Group& in, int x, int y, int w, int h, const char* text, Look look = Filled) : Widget(in, x, y, w, h), text_(text), look_(look) {}
  Button(Group& in, int x, int y, int w, int h, const Icon& i, const char* text = "", Look look = Filled) : Widget(in, x, y, w, h), text_(text), icon_(&i), look_(look) {}
  void set(const char* s) { if (text_.set(s)) dirty(); }
  void set(const Icon& i) { icon_ = &i; dirty(); }
  Button& look(Look l) { look_ = l; dirty(); return *this; }
  Button& color(Color c) { color_ = c; own_ = true; dirty(); return *this; }
  Button& corners(int r) { round_ = int16_t(r); dirty(); return *this; }
  Button& size(int text, int icon = 0) { size_ = uint8_t(text); iconSize_ = uint8_t(icon); dirty(); return *this; }
  // The icon above the text instead of beside it.
  Button& stacked() { stacked_ = true; dirty(); return *this; }
  // Stays down until it is pressed again.
  Button& toggles(bool on = false) { toggles_ = true; on_ = on; dirty(); return *this; }
  bool isOn() const { return on_; }
  void turn(bool on) { if (on != on_) { on_ = on; dirty(); } }
  bool takes() const override { return true; }
  bool touch(const Touch& t) override { if (t.kind == Touch::Click && toggles_) { on_ = !on_; dirty(); } return false; }
  void draw(Canvas& c) override;
  void tick(uint32_t t) override;
  Rect spread() const override { return Rect(-10, -10, r_.w + 20, r_.h + 20); }
  int corner() const override { return round_ < 0 ? least(r_.h / 2, 14) : round_; }

 private:
  Words text_;
  const Icon* icon_ = nullptr;
  Color color_;
  Value down_;
  Look look_;
  int16_t round_ = -1;
  uint8_t size_ = 0, iconSize_ = 0;
  bool own_ = false, stacked_ = false, toggles_ = false, on_ = false, was_ = false;
};

class Switch : public Widget {
 public:
  Switch(Group& in, int x, int y, bool on = false, int w = 51, int h = 31) : Widget(in, x, y, w, h), at_(on ? 256 : 0), on_(on) {}
  void set(bool on) { if (on == on_) return; on_ = on; at_.to(on ? 256 : 0, 260, Ease::Out); dirty(); }
  bool isOn() const { return on_; }
  Switch& color(Color c) { color_ = c; own_ = true; dirty(); return *this; }
  bool takes() const override { return true; }
  bool touch(const Touch& t) override { if (t.kind == Touch::Click) set(!on_); return false; }
  void tick(uint32_t t) override { if (at_.step(t)) dirty(); }
  void draw(Canvas& c) override;
  int corner() const override { return r_.h / 2; }
  Rect spread() const override { return Rect(-4, -4, r_.w + 8, r_.h + 10); }

 private:
  Value at_;
  Color color_;
  bool on_, own_ = false;
};

class Checkbox : public Widget {
 public:
  Checkbox(Group& in, int x, int y, int w, int h, const char* text, bool on = false) : Widget(in, x, y, w, h), text_(text), at_(on ? 256 : 0), on_(on) {}
  void set(bool on) { if (on == on_) return; on_ = on; at_.to(on ? 256 : 0, 260, Ease::Out); dirty(); }
  bool isOn() const { return on_; }
  // A round mark, for choosing one of several.
  Checkbox& radio() { radio_ = true; dirty(); return *this; }
  bool takes() const override { return true; }
  bool touch(const Touch& t) override;
  void tick(uint32_t t) override { if (at_.step(t)) dirty(); }
  void draw(Canvas& c) override;

 private:
  Words text_;
  Value at_;
  bool on_, radio_ = false;
};

// Two to five choices side by side, with a marker that glides between them.
class Segmented : public Widget {
 public:
  template <size_t N> Segmented(Group& in, int x, int y, int w, int h, const char* const (&names)[N], int chosen = 0) : Widget(in, x, y, w, h), names_(names), n_(uint8_t(N)), chosen_(uint8_t(chosen)), at_(chosen) {}
  void set(int i) { if (i == chosen_ || i < 0 || i >= n_) return; chosen_ = uint8_t(i); at_.to(i, 280, Ease::Out); dirty(); }
  int chosen() const { return chosen_; }
  bool takes() const override { return true; }
  bool turns() const override { return true; }
  bool press(Press p) override;
  bool touch(const Touch& t) override;
  void tick(uint32_t t) override { if (at_.step(t)) dirty(); }
  void draw(Canvas& c) override;
  int corner() const override { return least(r_.h / 2, 10); }
  Rect spread() const override { return Rect(-8, -8, r_.w + 16, r_.h + 16); }

 private:
  const char* const* names_;
  uint8_t n_, chosen_;
  Value at_;
};

class Slider : public Widget {
 public:
  Slider(Group& in, int x, int y, int w, int h, Fix from = 0, Fix to = 100, Fix value = 0) : Widget(in, x, y, w, h), lo_(from), hi_(to), v_(value), at_(value) {}
  void set(Fix v, uint16_t ms = 250) { v = within(v, lo_, hi_); if (v == v_) return; v_ = v; at_.to(v, ms); dirty(); }
  Fix value() const { return v_; }
  Slider& step(Fix s) { step_ = s; return *this; }
  Slider& colors(Color a, Color b) { a_ = a; b_ = b; own_ = true; dirty(); return *this; }
  // A thick bar without a knob, like a brightness control.
  Slider& bar(const Icon* i = nullptr) { bar_ = true; icon_ = i; dirty(); return *this; }
  bool takes() const override { return true; }
  bool turns() const override { return true; }
  bool drags(int dx, int dy) const override { return r_.w >= r_.h ? epx::size(dx) >= epx::size(dy) : epx::size(dy) >= epx::size(dx); }
  bool press(Press p) override;
  bool touch(const Touch& t) override;
  void tick(uint32_t t) override { if (at_.step(t)) dirty(); }
  void draw(Canvas& c) override;
  Rect spread() const override { return Rect(-6, -6, r_.w + 12, r_.h + 12); }

 private:
  void choose(Fix v);
  Fix lo_, hi_, v_, step_ = 1;
  Value at_;
  Color a_, b_;
  const Icon* icon_ = nullptr;
  bool own_ = false, bar_ = false;
};

// A number with a minus and a plus.
class Stepper : public Widget {
 public:
  Stepper(Group& in, int x, int y, int w, int h, Fix from, Fix to, Fix value, Fix step = 1, const char* unit = "", int decimals = 0) : Widget(in, x, y, w, h), lo_(from), hi_(to), v_(value), step_(step), unit_(unit), decimals_(uint8_t(decimals)) {}
  void set(Fix v) { v = within(v, lo_, hi_); if (v != v_) { v_ = v; dirty(); } }
  Fix value() const { return v_; }
  bool takes() const override { return true; }
  bool turns() const override { return true; }
  bool press(Press p) override;
  bool touch(const Touch& t) override;
  void tick(uint32_t t) override;
  void draw(Canvas& c) override;
  int corner() const override { return r_.h / 2; }

 private:
  void change(int by) { Fix was = v_; set(v_ + step_ * Fix(by)); if (v_ != was) fire(); }
  Fix lo_, hi_, v_, step_;
  const char* unit_;
  uint32_t next_ = 0;
  uint8_t decimals_;
  int8_t held_ = 0;
};

// A wheel of choices to roll through.
class Roller : public Widget {
 public:
  template <size_t N> Roller(Group& in, int x, int y, int w, int h, const char* const (&names)[N], int chosen = 0) : Widget(in, x, y, w, h), names_(names), n_(int16_t(N)), chosen_(int16_t(chosen)), at_(chosen, 170, 24) {}
  // Numbers instead of words, such as 0 to 59.
  Roller(Group& in, int x, int y, int w, int h, int from, int to, int chosen = 0) : Widget(in, x, y, w, h), n_(int16_t(to - from + 1)), chosen_(int16_t(chosen - from)), from_(int16_t(from)), at_(chosen - from, 170, 24) {}
  // Shows the choice in the accent colour instead of a soft one.
  Roller& solid(bool on = true) { solid_ = on; dirty(); return *this; }
  void set(int i) { i = within<int>(i, 0, n_ - 1); if (i != chosen_) { chosen_ = int16_t(i); at_.to(i); dirty(); } }
  int chosen() const { return chosen_; }
  int number() const { return from_ + chosen_; }
  bool takes() const override { return true; }
  bool turns() const override { return true; }
  bool drags(int dx, int dy) const override { return epx::size(dy) >= epx::size(dx); }
  bool press(Press p) override;
  bool touch(const Touch& t) override;
  void tick(uint32_t t) override { if (!pressed() && at_.step(t)) dirty(); }
  void draw(Canvas& c) override;

 private:
  Fix pitch() const { return Fix(r_.h) * Fix(0.24); }
  const char* const* names_ = nullptr;
  int16_t n_, chosen_, from_ = 0;
  bool solid_ = false;
  Spring at_;
  Fix grip_;
};

}  // namespace epx
