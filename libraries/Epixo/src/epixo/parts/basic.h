// Text, numbers, icons, pictures and the plain shapes that hold them.
#pragma once
#include "../image.h"
#include "../screen.h"

namespace epx {

// Text that is kept safely: short text inside, longer text in memory of its own.
class Words {
 public:
  Words(const char* fixed = "") : p_(fixed) {}
  ~Words() { drop(); }
  Words(const Words&) = delete;
  Words& operator=(const Words&) = delete;
  // Copies the text. False when it is the same as before.
  bool set(const char* s);
  operator const char*() const { return p_; }

 private:
  void drop();
#ifdef EPX_SMALL
  static const int ROOM = 12;
#else
  static const int ROOM = 24;
#endif
  const char* p_;
  char* own_ = nullptr;
  char in_[ROOM];
};

// Writes a number such as 23.5 and returns the end of it.
char* write(char* to, Fix v, int decimals);

class Label : public Widget {
 public:
  Label(Group& in, int x, int y, int w, int h, const char* text = "", Align align = Align::Left) : Widget(in, x, y, w, h), text_(text), align_(align) {}
  void set(const char* s) { if (text_.set(s)) dirty(); }
#if defined(ARDUINO)
  void set(const String& s) { set(s.c_str()); }
#endif
  // Like printf: title.print("%d of %d", 3, 8);
  void print(const char* format, ...) __attribute__((format(printf, 2, 3)));
  void set(Fix v, int decimals = 0) { char b[20]; write(b, v, decimals); set(b); }
  const char* text() const { return text_; }
  Label& font(const Font& f) { font_ = &f; dirty(); return *this; }
  Label& size(Fix s) { size_ = s; dirty(); return *this; }
  Label& color(const Paint& p) { paint_ = p; own_ = true; dirty(); return *this; }
  Label& strong() { strong_ = true; dirty(); return *this; }
  Label& soft() { soft_ = true; dirty(); return *this; }
  // Wraps inside the box, up to this many lines, or as many as fit.
  Label& wrap(int lines = 0) { wrap_ = true; lines_ = uint8_t(lines); dirty(); return *this; }
  Label& space(Fix gap) { gap_ = gap; dirty(); return *this; }
  Label& lean(int degrees) { lean_ = int8_t(degrees); dirty(); return *this; }
  // Text that does not fit glides past instead of being cut.
  Label& glide() { glide_ = true; dirty(); return *this; }
  void draw(Canvas& c) override;
  void tick(uint32_t t) override;
  Rect spread() const override { return Rect(-2, -2, r_.w + 4, r_.h + 4); }

 private:
  TextStyle style() const;
  Words text_;
  const Font* font_ = nullptr;
  Paint paint_;
  Fix size_, gap_;
  Align align_;
  uint8_t lines_ = 0;
  int8_t lean_ = 0;
  int16_t shift_ = 0;
  bool own_ = false, strong_ = false, soft_ = false, wrap_ = false, glide_ = false;
};

// A big number with a small unit. It counts to every new value.
class Number : public Widget {
 public:
  Number(Group& in, int x, int y, int w, int h, const char* unit = "", int decimals = 0, Align align = Align::Center) : Widget(in, x, y, w, h), unit_(unit), decimals_(uint8_t(decimals)), align_(align) {}
  void set(Fix v, uint16_t ms = 500) { if (v == value_.goal() && known_) return; if (known_ && ms) value_.to(v, ms); else value_.set(v); known_ = true; dirty(); }
  Fix value() const { return value_.goal(); }
  void unit(const char* u) { unit_ = u; dirty(); }
  Number& font(const Font& f) { font_ = &f; dirty(); return *this; }
  Number& size(Fix digits, Fix unit = 0) { size_ = digits; small_ = unit; dirty(); return *this; }
  Number& color(const Paint& p) { paint_ = p; own_ = true; dirty(); return *this; }
  Number& unitColor(Color c) { unitPaint_ = c; ownUnit_ = true; dirty(); return *this; }
  Number& lean(int degrees) { lean_ = int8_t(degrees); dirty(); return *this; }
  // Shows time as 14:36 from a number of seconds.
  Number& time(bool hours = false) { time_ = hours ? 2 : 1; dirty(); return *this; }
  // What to show before the first value arrives.
  Number& empty(const char* text) { empty_ = text; return *this; }
  void draw(Canvas& c) override;
  void tick(uint32_t t) override { if (value_.step(t)) dirty(); }
  Rect spread() const override { return Rect(-4, -4, r_.w + 8, r_.h + 8); }

 private:
  Value value_;
  const char *unit_, *empty_ = "--";
  const Font* font_ = nullptr;
  Paint paint_;
  Color unitPaint_;
  Fix size_, small_;
  uint8_t decimals_, time_ = 0;
  Align align_;
  int8_t lean_ = 0;
  bool own_ = false, ownUnit_ = false, known_ = false;
};

class IconView : public Widget {
 public:
  IconView(Group& in, int x, int y, int size, const Icon& i) : Widget(in, x, y, size, size), icon_(&i) {}
  void set(const Icon& i) { icon_ = &i; dirty(); }
  IconView& color(const Paint& p) { paint_ = p; own_ = true; dirty(); return *this; }
  // Moves for as long as 'rounds' says, or for ever when it is 0.
  IconView& motion(Motion m, uint16_t ms = 1200, uint8_t rounds = 0) { motion_ = m; ms_ = ms; rounds_ = rounds; fresh_ = true; dirty(); return *this; }
  void draw(Canvas& c) override;
  void tick(uint32_t t) override;
  Rect spread() const override { int k = motion_ == Motion::None ? 1 : r_.w / 6 + 1; return Rect(-k, -k, r_.w + 2 * k, r_.h + 2 * k); }

 private:
  const Icon* icon_;
  Paint paint_;
  uint32_t start_ = 0;
  uint16_t ms_ = 0, at_ = 0;
  Motion motion_ = Motion::None;
  uint8_t rounds_ = 0;
  bool own_ = false, fresh_ = false;
};

// One of the icons that were drawn to move, such as moving::Rain.
class MovingView : public Widget {
 public:
  MovingView(Group& in, int x, int y, int size, const MovingIcon& i) : Widget(in, x, y, size, size), icon_(&i) { at_ = i.still(); }
  void set(const MovingIcon& i) { icon_ = &i; at_ = i.still(); dirty(); }
  MovingView& colors(Color ink, Color accent) { ink_ = ink; accent_ = accent; own_ = true; dirty(); return *this; }
  // 100 is the normal speed.
  MovingView& speed(int percent) { speed_ = uint16_t(percent); return *this; }
  void play(bool on = true) { on_ = on; }
  void stop() { on_ = false; at_ = icon_->still(); dirty(); }
  void draw(Canvas& c) override;
  void tick(uint32_t t) override;
  Rect spread() const override { return Rect(-1, -1, r_.w + 2, r_.h + 2); }

 private:
  const MovingIcon* icon_;
  Color ink_, accent_;
  uint16_t at_, speed_ = 100;
  bool own_ = false, on_ = true;
};

class Picture : public Widget {
 public:
  Picture(Group& in, int x, int y, const Image& i) : Widget(in, x, y, i.w, i.h), image_(&i) {}
  Picture(Group& in, int x, int y, int w, int h, const Image& i) : Widget(in, x, y, w, h), image_(&i) {}
  void set(const Image& i) { image_ = &i; dirty(); }
  Picture& tint(const Paint& p) { tint_ = p; dirty(); return *this; }
  void draw(Canvas& c) override;

 private:
  const Image* image_;
  Paint tint_;
};

class FilmView : public Widget {
 public:
  FilmView(Group& in, int x, int y, const Film& f) : Widget(in, x, y, f.w, f.h), film_(&f) {}
  void set(const Film& f) { film_ = &f; fresh_ = true; dirty(); }
  void play() { on_ = fresh_ = true; }
  void stop() { on_ = false; }
  FilmView& tint(const Paint& p) { tint_ = p; dirty(); return *this; }
  void draw(Canvas& c) override { Image i = film_->frame(at_); c.image(i, 0, 0, 255, tint_); }
  void tick(uint32_t t) override;

 private:
  const Film* film_;
  Paint tint_;
  uint32_t start_ = 0;
  uint16_t at_ = 0;
  bool on_ = true, fresh_ = true;
};

// A rounded surface. Put it behind other components.
class Card : public Widget {
 public:
  Card(Group& in, int x, int y, int w, int h) : Widget(in, x, y, w, h) {}
  Card& color(const Paint& p) { paint_ = p; own_ = true; dirty(); return *this; }
  Card& corners(int r) { round_ = int16_t(r); dirty(); return *this; }
  Card& outline(const Paint& p, Fix thick = 1) { edge_ = p; thick_ = thick; dirty(); return *this; }
  Card& shadow(int blur = 12, uint8_t strength = 26) { blur_ = uint8_t(blur); dark_ = strength; dirty(); return *this; }
  // Light around the card.
  Card& glow(Color c, int blur = 10) { light_ = c; lit_ = uint8_t(blur); dirty(); return *this; }
  void draw(Canvas& c) override;
  Rect spread() const override { int k = most<int>(blur_ + blur_ / 3, lit_) + 1; return Rect(-k, -k, r_.w + 2 * k, r_.h + 2 * k); }

 private:
  Paint paint_, edge_;
  Fix thick_;
  Color light_;
  int16_t round_ = -1;
  uint8_t blur_ = 0, dark_ = 0, lit_ = 0;
  bool own_ = false;
};

// A short word on a coloured lozenge, such as "Optimal".
class Pill : public Widget {
 public:
  Pill(Group& in, int x, int y, int w, int h, const char* text, Color c) : Widget(in, x, y, w, h), text_(text), color_(c) {}
  void set(const char* s) { if (text_.set(s)) dirty(); }
  void set(const char* s, Color c) { text_.set(s); color_ = c; dirty(); }
  Pill& solid(bool on = true) { solid_ = on; dirty(); return *this; }
  void draw(Canvas& c) override;

 private:
  Words text_;
  Color color_;
  bool solid_ = false;
};

// A small light that is on or off.
class Led : public Widget {
 public:
  Led(Group& in, int x, int y, int size, Color c, bool on = false) : Widget(in, x, y, size, size), color_(c), at_(on ? 256 : 0), on_(on) {}
  void set(bool on) { if (on == on_) return; on_ = on; at_.to(on ? 256 : 0, 160); dirty(); }
  bool isOn() const { return on_; }
  Led& color(Color c) { color_ = c; dirty(); return *this; }
  void tick(uint32_t t) override { if (at_.step(t)) dirty(); }
  void draw(Canvas& c) override;
  Rect spread() const override { int k = r_.w / 2 + 1; return Rect(-k, -k, r_.w + 2 * k, r_.h + 2 * k); }

 private:
  Color color_;
  Value at_;
  bool on_;
};

// Draws whatever you like, with your own function.
class Sketch : public Widget {
 public:
  Sketch(Group& in, int x, int y, int w, int h, void (*draw)(Canvas&, Sketch&), uint16_t everyMs = 0) : Widget(in, x, y, w, h), draw_(draw), every_(everyMs) {}
  void draw(Canvas& c) override { c.clip(Rect(0, 0, r_.w, r_.h)); draw_(c, *this); }
  void tick(uint32_t t) override { if (every_ && !still && t - last_ >= every_) { last_ = t; dirty(); } }

 private:
  void (*draw_)(Canvas&, Sketch&);
  uint32_t last_ = 0;
  uint16_t every_;
};

}  // namespace epx
