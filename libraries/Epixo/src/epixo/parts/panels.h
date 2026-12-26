// Rows, lists, tabs, messages and everything that holds other components.
#pragma once
#include "controls.h"

namespace epx {

// Content taller than its box. It follows the finger, glides on and springs back.
class Scroll : public Group {
 public:
  Scroll(Group& in, int x, int y, int w, int h, int tall = 0) : Group(in, x, y, w, h), at_(0, 170, 26), tall_(int16_t(tall)) { clips_ = true; }
  // How tall the content is. When 0 it is measured from the components inside.
  void tall(int h) { tall_ = int16_t(h); }
  void to(int y) { at_.to(within(y, 0, most_())); }
  int at() const { return -oy_; }
  bool drags(int dx, int dy) const override { return epx::size(dy) >= epx::size(dx) && most_() > 0; }
  bool press(Press p) override;
  bool touch(const Touch& t) override;
  void tick(uint32_t t) override;
  void draw(Canvas& c) override;

 private:
  int most_() const;
  Spring at_;
  Fix grip_, fling_;
  int16_t tall_, seen_ = 0;
  uint32_t moved_ = 0;
  uint8_t bar_ = 0;
};

// Pages side by side in one box. Swipe to change.
class Carousel : public Group {
 public:
  Carousel(Group& in, int x, int y, int w, int h, int pages) : Group(in, x, y, w, h), at_(0, 190, 27), n_(uint8_t(pages)) { clips_ = true; }
  // Where page i starts. Place its components from here.
  int left(int i) const { return i * r_.w; }
  void to(int i) { i = within<int>(i, 0, n_ - 1); if (i == page_) return; page_ = uint8_t(i); at_.to(i * r_.w); fire(); }
  int page() const { return page_; }
  int pages() const { return n_; }
  Fix place() const { return at_.at / Fix(r_.w); }
  bool drags(int dx, int dy) const override { return epx::size(dx) > epx::size(dy); }
  bool touch(const Touch& t) override;
  void tick(uint32_t t) override;
  void draw(Canvas& c) override { c.clip(Rect(0, 0, r_.w, r_.h)); children(c); }

 private:
  Spring at_;
  Fix grip_;
  uint8_t n_, page_ = 0;
};

// Shows which page of a carousel is on.
class PageDots : public Widget {
 public:
  PageDots(Group& in, int x, int y, int w, int h, const Carousel& c) : Widget(in, x, y, w, h), of_(&c), n_(uint8_t(c.pages())) {}
  PageDots(Group& in, int x, int y, int w, int h, int pages) : Widget(in, x, y, w, h), n_(uint8_t(pages)) {}
  void set(int i) { if (i * 256L != at_.v) { at_ = i; dirty(); } }
  void tick(uint32_t) override { if (of_ && of_->place() != at_) { at_ = of_->place(); dirty(); } }
  void draw(Canvas& c) override;

 private:
  const Carousel* of_ = nullptr;
  Fix at_;
  uint8_t n_;
};

// A line of a settings page: an icon on a coloured tile, a title, a value and an arrow.
class Row : public Widget {
 public:
  Row(Group& in, int x, int y, int w, int h, const char* title, const char* value = "", const Icon* i = nullptr) : Widget(in, x, y, w, h), title_(title), value_(value), icon_(i) {}
  void set(const char* value) { if (value_.set(value)) dirty(); }
  void title(const char* s) { if (title_.set(s)) dirty(); }
  Row& tile(Color c) { tile_ = c; own_ = true; dirty(); return *this; }
  Row& arrow(bool on = true) { arrow_ = on; dirty(); return *this; }
  // A thin line below, to part it from the next row.
  Row& line(bool on = true) { line_ = on; dirty(); return *this; }
  bool takes() const override { return arrow_ || Widget::takes(); }
  void draw(Canvas& c) override;

 private:
  Words title_, value_;
  const Icon* icon_;
  Color tile_;
  bool own_ = false, arrow_ = false, line_ = false;
};

// A charging port: its name on a dark tile and its power on a bright one, or grey when nothing is plugged in.
class PortRow : public Widget {
 public:
  PortRow(Group& in, int x, int y, int w, int h, const char* name) : Widget(in, x, y, w, h), name_(name), watts_(0), on_(0) {}
  // Above 0 it gives power, below 0 it takes power, and 0 is off.
  void set(Fix watts, int decimals = 1);
  PortRow& colors(Color a, Color b) { a_ = a; b_ = b; own_ = true; dirty(); return *this; }
  PortRow& color(Color c) { return colors(c, c); }
  PortRow& font(const Font& f) { font_ = &f; dirty(); return *this; }
  void tick(uint32_t t) override { bool a = watts_.step(t); if (on_.step(t) || a) dirty(); if (goal_.v && !still) { uint16_t p = phase(t, 1400); if (p >> 11 != run_ >> 11) { run_ = p; dirty(Rect(0, 0, r_.w * 45 / 100, r_.h)); } } }
  void draw(Canvas& c) override;

 private:
  const char* name_;
  const Font* font_ = nullptr;
  Value watts_, on_;
  Fix goal_;
  Color a_, b_;
  uint16_t run_ = 0;
  uint8_t decimals_ = 1;
  bool own_ = false;
};

// Buttons along the bottom that switch pages.
class TabBar : public Widget {
 public:
  struct Tab { const Icon* icon; const char* text; };
  template <size_t N> TabBar(Group& in, int x, int y, int w, int h, const Tab (&tabs)[N], int chosen = 0) : Widget(in, x, y, w, h), tabs_(tabs), n_(uint8_t(N)), chosen_(uint8_t(chosen)), at_(chosen) {}
  void set(int i) { if (i == chosen_ || i < 0 || i >= n_) return; chosen_ = uint8_t(i); at_.to(i, 280); dirty(); }
  int chosen() const { return chosen_; }
  bool takes() const override { return true; }
  bool turns() const override { return true; }
  bool press(Press p) override;
  bool touch(const Touch& t) override;
  void tick(uint32_t t) override { if (at_.step(t)) dirty(); }
  void draw(Canvas& c) override;

 private:
  const Tab* tabs_;
  uint8_t n_, chosen_;
  Value at_;
};

// A list of choices for screens with buttons or a knob.
class Menu : public Widget {
 public:
  struct Item { const char* text; const Icon* icon; };
  template <size_t N> Menu(Group& in, int x, int y, int w, int h, const Item (&items)[N], int rowHeight = 0) : Widget(in, x, y, w, h), items_(items), n_(uint8_t(N)), row_(uint8_t(rowHeight)), at_(0), top_(0) {}
  void set(int i) { i = within<int>(i, 0, n_ - 1); if (i == chosen_) return; chosen_ = uint8_t(i); follow(); }
  int chosen() const { return chosen_; }
  bool takes() const override { return true; }
  bool drags(int dx, int dy) const override { return epx::size(dy) > epx::size(dx) && n_ * tall() > r_.h; }
  bool press(Press p) override;
  bool touch(const Touch& t) override;
  void tick(uint32_t t) override { bool a = at_.step(t); if (top_.step(t) || a) dirty(); }
  void draw(Canvas& c) override;
  int corner() const override { return 0; }

 private:
  int tall() const { return row_ ? row_ : theme().size * 5 / 2; }
  void follow();
  const Item* items_;
  uint8_t n_, chosen_ = 0, row_;
  Value at_, top_;
  Fix grip_;
};

// A layer above every page, for things that are not part of one.
struct Over { Page layer; explicit Over(Stage& s) : layer(s, true) {} };

// A message that slides in, waits and leaves: toast.say("Saved");
class Toast : private Over, public Widget {
 public:
  explicit Toast(Stage& s, int height = 0);
  void say(const char* text, const Icon* i = nullptr, uint16_t ms = 2200);
  void color(Color c) { color_ = c; own_ = true; }
  void tick(uint32_t t) override;
  void draw(Canvas& c) override;
  Rect spread() const override { return Rect(-14, -14, r_.w + 28, r_.h + 30); }

 private:
  Words text_;
  const Icon* icon_ = nullptr;
  Value in_;
  Color color_;
  uint32_t until_ = 0;
  uint16_t ms_ = 0;
  bool own_ = false, on_ = false;
};

// A question over everything else.
class Dialog : private Over, public Group {
 public:
  typedef void (*Answer)(bool yes);
  Dialog(Stage& s, const char* title, const char* text, const char* yes = "OK", const char* no = nullptr);
  void open(Answer a = nullptr);
  void close();
  void text(const char* title, const char* text) { title_.set(title); text_.set(text); dirty(); }
  void tick(uint32_t t) override;
  void draw(Canvas& c) override;

 private:
  static void answer(Widget& w);
  Rect box() const;
  Words title_, text_;
  Button yes_, no_;
  Value in_;
  Answer answer_ = nullptr;
  bool two_, going_ = false;
};

// A line people type into, and the keys to type with.
class Keyboard;

class TextField : public Widget {
 public:
#ifdef EPX_SMALL
  static const int ROOM = 24;
#else
  static const int ROOM = 64;
#endif
  TextField(Group& in, int x, int y, int w, int h, const char* hint = "") : Widget(in, x, y, w, h), hint_(hint) { b_[0] = 0; }
  void set(const char* s);
  const char* text() const { return b_; }
  TextField& secret(bool on = true) { secret_ = on; dirty(); return *this; }
  // Which keyboard types here after a tap, for pages with more than one field.
  TextField& keys(Keyboard& k) { keys_ = &k; return *this; }
  void type(const char* s);
  void rub();
  void done() { fire(); }
  bool takes() const override { return true; }
  bool touch(const Touch& t) override;
  void tick(uint32_t t) override { bool on = focused() && (still || t / 530 % 2 == 0); if (on != blink_) { blink_ = on; dirty(); } }
  void draw(Canvas& c) override;

 private:
  const char* hint_;
  Keyboard* keys_ = nullptr;
  char b_[ROOM];
  bool secret_ = false, blink_ = false;
};

class Keyboard : public Widget {
 public:
  Keyboard(Group& in, int x, int y, int w, int h, TextField& into) : Widget(in, x, y, w, h), into_(&into) {}
  void into(TextField& t) { into_ = &t; }
  // Only digits, for codes and numbers.
  Keyboard& digits(bool on = true) { layer_ = on ? 3 : 0; only_ = on; dirty(); return *this; }
  bool takes() const override { return true; }
  bool touch(const Touch& t) override;
  void draw(Canvas& c) override;
  int corner() const override { return 0; }

 private:
  struct Spot { int x, w; };
  int rows() const { return 4; }
  int keys(int row) const;
  void key(int row, int i, char* out, Fix& x, Fix& w) const;
  TextField* into_;
  int8_t row_ = -1, col_ = -1;
  uint8_t layer_ = 0;  // 0 letters, 1 capitals, 2 signs, 3 digits
  bool only_ = false;
};

// Names with a line under the chosen one. Give each name a group, and only the chosen group shows.
class Tabs : public Widget {
 public:
  template <size_t N> Tabs(Group& in, int x, int y, int w, int h, const char* const (&names)[N], int chosen = 0) : Widget(in, x, y, w, h), names_(names), n_(uint8_t(N)), chosen_(uint8_t(chosen)), at_(chosen) { static_assert(N <= MANY, "Tabs holds up to eight names."); }
  void set(int i);
  int chosen() const { return chosen_; }
  Tabs& holds(int i, Group& g) { if (i >= 0 && i < MANY) { groups_[i] = &g; g.show(i == chosen_); } return *this; }
  // The line above the names, for tabs along the bottom.
  Tabs& low(bool on = true) { low_ = on; dirty(); return *this; }
  bool takes() const override { return true; }
  bool turns() const override { return true; }
  bool press(Press p) override;
  bool touch(const Touch& t) override;
  void tick(uint32_t t) override { if (at_.step(t)) dirty(); }
  void draw(Canvas& c) override;
  int corner() const override { return 0; }

 private:
  static const int MANY = 8;
  const char* const* names_;
  Group* groups_[MANY] = {};
  uint8_t n_, chosen_;
  Value at_;
  bool low_ = false;
};

// Rows and columns of words. It scrolls when there are more rows than fit.
class Table : public Widget {
 public:
  // The cells row after row, as in {"Room", "Now", "Kitchen", "21°"} with 2 columns.
  template <size_t N> Table(Group& in, int x, int y, int w, int h, const char* (&cells)[N], int columns) : Widget(in, x, y, w, h), cells_(cells), rows_(uint8_t(N / size_t(columns))), columns_(uint8_t(columns)) {}
  void set(int row, int column, const char* text) { if (row >= 0 && row < rows_ && column >= 0 && column < columns_) { cells_[row * columns_ + column] = text; dirty(); } }
  // Pixels for each column. Without it they are all as wide.
  template <size_t N> Table& widths(const int16_t (&w)[N]) { widths_ = w; dirty(); return *this; }
  Table& rowHeight(int h) { tall_ = uint8_t(h); dirty(); return *this; }
  // The first row as a heading that stays in place.
  Table& head(bool on = true) { head_ = on; dirty(); return *this; }
  Table& corners(int r) { round_ = int16_t(r); dirty(); return *this; }
  bool takes() const override { return over() > 0 || Widget::takes(); }
  bool drags(int dx, int dy) const override { return epx::size(dy) > epx::size(dx) && over() > 0; }
  bool press(Press p) override;
  bool touch(const Touch& t) override;
  void draw(Canvas& c) override;

 private:
  int tall() const { return tall_ ? tall_ : most(theme().size * 9 / 5, r_.h / most<int>(rows_, 1)); }
  int over() const { return most(0, rows_ * tall() - r_.h); }
  const char** cells_;
  const int16_t* widths_ = nullptr;
  uint8_t rows_, columns_, tall_ = 0;
  int16_t round_ = -1, top_ = 0, grip_ = 0;
  bool head_ = false;
};

// Shows one choice and opens a list of all of them.
class Dropdown : public Widget {
 public:
  template <size_t N> Dropdown(Group& in, int x, int y, int w, int h, const char* const (&names)[N], int chosen = 0) : Widget(in, x, y, w, h), names_(names), n_(uint8_t(N)), chosen_(uint8_t(chosen)), over_(*in.stage()), list_(over_.layer, *this) {}
  void set(int i) { if (i != chosen_ && i >= 0 && i < n_) { chosen_ = uint8_t(i); dirty(); } }
  int chosen() const { return chosen_; }
  Dropdown& corners(int r) { round_ = int16_t(r); dirty(); return *this; }
  bool takes() const override { return true; }
  bool touch(const Touch& t) override { if (t.kind == Touch::Click) open(); return true; }
  void draw(Canvas& c) override;
  int corner() const override { return round_ < 0 ? least(r_.h / 3, 12) : round_; }
  void open();

 private:
  class List : public Widget {
   public:
    List(Page& layer, Dropdown& of) : Widget(layer, 0, 0, 0, 0), of_(of), in_(0) { show(false); }
    void open();
    void close(int chosen);
    bool takes() const override { return true; }
    bool drags(int, int dy) const override { return dy != 0; }
    bool press(Press p) override;
    bool touch(const Touch& t) override;
    void tick(uint32_t t) override;
    void draw(Canvas& c) override;
    int corner() const override { return 0; }

   private:
    Dropdown& of_;
    Rect box_;
    Value in_;
    int16_t top_ = 0, grip_ = 0;
    uint8_t at_ = 0;
    bool going_ = false;
  };
  const char* const* names_;
  uint8_t n_, chosen_;
  int16_t round_ = -1;
  Over over_;
  List list_;
};

}  // namespace epx
