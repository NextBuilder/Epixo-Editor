// The screen redraws only what changed. Pages hold components, and touch, buttons and knobs reach the right one.
#pragma once
#include "canvas.h"
#include "display.h"
#include "motion.h"
#include "theme.h"

namespace epx {

class Stage;
class Group;
class Page;
class Mover;

struct Touch {
  enum Kind : uint8_t { Down, Drag, Up, Click, Hold, Cancel };
  Kind kind;
  int16_t x, y;    // where, counted from the component's corner
  int16_t dx, dy;  // how far it moved since it went down
};

enum class Press : uint8_t { Next, Back, Enter, Up, Down, Left, Right, Home };

struct TouchInput {
  virtual bool begin() { return true; }
  // True while a finger is down, with its place on the screen.
  virtual bool read(int& x, int& y) = 0;
  // Follows the screen when it is turned, in quarter turns.
  virtual void rotate(uint8_t) {}
};

// A button, a knob or anything else that is not touch.
class KeyInput {
 public:
  virtual void begin() {}
  virtual void poll(Stage& s, uint32_t t) = 0;

 private:
  friend class Stage;
  KeyInput* next_ = nullptr;
};

class Widget {
 public:
  typedef void (*Handler)(Widget&);
  Widget(Group& in, int x, int y, int w, int h);
  Widget(const Widget&) = delete;
  Widget& operator=(const Widget&) = delete;

  void place(int x, int y);
  void resize(int w, int h);
  void show(bool on = true);
  void hide() { show(false); }
  bool visible() const { return !(flags_ & Hidden); }
  void enable(bool on = true);
  bool enabled() const { return !(flags_ & Off); }
  // What to do when the component is used: button.on([](epx::Widget&) { ... });
  void on(Handler h) { handler_ = h; }
  void theme(const Theme& t) { theme_ = &t; dirty(); }
  const Theme& theme() const;
  int16_t tag = 0;  // yours to use
  int x() const { return r_.x; }
  int y() const { return r_.y; }
  int width() const { return r_.w; }
  int height() const { return r_.h; }
  Rect onScreen() const;
  bool focused() const;
  bool pressed() const { return flags_ & Held; }
  // Asks to be drawn again, whole or in part.
  void dirty() { dirty(spread()); }
  void dirty(const Rect& part);
  Widget* next() const { return next_; }
  Group* parent() const { return in_; }
  Stage* stage() const;

  /* ---- for your own components ---- */
  virtual void draw(Canvas& c) = 0;         // 0, 0 is the component's corner
  virtual void tick(uint32_t) {}            // called in every frame while the page shows
  virtual bool touch(const Touch&) { return false; }
  virtual bool takes() const { return handler_ != nullptr; }  // whether it can be used
  virtual bool drags(int, int) const { return false; }        // whether it follows this drag itself
  virtual bool turns() const { return false; }                // whether Enter lets a knob change it
  virtual bool press(Press) { return false; }
  virtual Rect spread() const { return Rect(0, 0, r_.w, r_.h); }  // everywhere it draws, with its glow
  virtual int corner() const { return 8; }
  virtual Group* group() { return nullptr; }

 protected:
  ~Widget() { leave(); }
  Widget() {}
  void fire() { if (handler_) handler_(*this); }
  void leave();
  Rect r_;

 private:
  friend class Group;
  friend class Stage;
  friend class Mover;
  enum : uint8_t { Hidden = 1, Off = 2, Held = 4 };
  Widget* next_ = nullptr;
  Group* in_ = nullptr;
  Handler handler_ = nullptr;
  const Theme* theme_ = nullptr;
  Mover* mover_ = nullptr;
  uint8_t flags_ = 0;
};

// Holds other components.
class Group : public Widget {
 public:
  Group(Group& in, int x, int y, int w, int h) : Widget(in, x, y, w, h) {}
  ~Group() { for (Widget* w = first_; w; w = w->next_) w->in_ = nullptr; }
  Widget* first() const { return first_; }
  void draw(Canvas& c) override { children(c); }
  void tick(uint32_t t) override;
  Group* group() override { return this; }

 protected:
  Group() {}
  void children(Canvas& c);
  int16_t ox_ = 0, oy_ = 0;  // how far the content is moved
  bool clips_ = false;

 private:
  friend class Widget;
  friend class Stage;
  Widget* first_ = nullptr;
};

// Gives any component an entrance, an exit or a movement of its own.
class Mover {
 public:
  Value dx, dy, scale, turn, alpha;  // scale: 1 is the normal size, alpha: 0 to 255
  explicit Mover(Widget& w) : scale(1), alpha(255), w_(w) { w.mover_ = this; }
  ~Mover() { w_.mover_ = nullptr; }
  Mover& from(Fix x, Fix y, Fix size = 1, int opacity = 0, Fix degrees = 0) { dx.set(x); dy.set(y); scale.set(size); alpha.set(opacity); turn.set(degrees); w_.dirty(); return *this; }
  void to(Fix x, Fix y, Fix size, int opacity, Fix degrees, uint16_t ms, Ease e = Ease::Out, uint16_t wait = 0);
  void enter(uint16_t ms = 450, Ease e = Ease::Out, uint16_t wait = 0) { to(0, 0, 1, 255, 0, ms, e, wait); }

 private:
  friend class Widget;
  friend class Group;
  friend class Stage;
  bool step(uint32_t t);
  Matrix matrix() const;
  Widget& w_;
  Rect was_;
};

typedef void (*Drawing)(Canvas&);

class Page : public Group {
 public:
  explicit Page(Stage& s) : Page(s, false) {}
  // Over: a layer above every page, which shows only its components.
  Page(Stage& s, bool over);
  ~Page();
  void back(const Paint& p) { paint_ = p; painted_ = true; dirty(); }
  // Draws something of your own behind the components.
  void behind(Drawing d) { drawing_ = d; dirty(); }
  void onShow(void (*f)()) { shown_ = f; }
  void onSwipe(void (*f)(Press)) { swiped_ = f; }
  void draw(Canvas& c) override;
  bool current() const;

 private:
  friend class Widget;
  friend class Stage;
  Stage& stage_;
  Paint paint_;
  bool painted_ = false, over_;
  Page* above_ = nullptr;
  Drawing drawing_ = nullptr;
  void (*shown_)() = nullptr;
  void (*swiped_)(Press) = nullptr;
};

enum class Go : uint8_t { Cut, Left, Right, Up, Down, Cover, Uncover, Fade, Zoom };

class Stage {
 public:
  bool begin();
  // Call it in loop(). True when something was drawn.
  bool update();
  void show(Page& p, Go go = Go::Cut, uint16_t ms = 320);
  Page* page() const { return page_; }
  bool moving() const { return from_ != nullptr; }
  void theme(const Theme& t) { theme_ = t; dirty(); }
  const Theme& theme() const { return theme_; }
  // The size pages are laid out in. It is the size of the display unless you change the scale.
  int width() const { return int((int32_t(d_.width()) * 256 + zoom_.v / 2) / zoom_.v); }
  int height() const { return int((int32_t(d_.height()) * 256 + zoom_.v / 2) / zoom_.v); }
  Rect area() const { return Rect(0, 0, width(), height()); }
  // Draws everything larger or smaller, and just as sharp: a page made for 240 x 240 fills a 480 x 480 display at 2.
  void scale(Fix times);
  Fix scale() const { return zoom_; }
  Display& display() { return d_; }

  void input(TouchInput& t) { touch_ = &t; }
  void input(KeyInput& k) { k.next_ = keys_; keys_ = &k; }
  void press(Press p);
  void focus(Widget* w);
  Widget* focused() const { return focus_; }
  // The time since someone last touched or pressed something.
  uint32_t idle() const { return now() - used_; }
  void rate(int framesPerSecond) { gap_ = uint8_t(1000 / within(framesPerSecond, 4, 120)); }

  void dirty() { dirty(area()); }
  void dirty(const Rect& r);
  void play(Timeline& t) { timeline_ = &t; t.play(); }
  // Draws without pages: all of the screen, or part of it.
  template <class F> void draw(const F& f) { draw(area(), f); }
  template <class F> void draw(const Rect& part, const F& f) {
    struct Job : Painter { const F& f; explicit Job(const F& fn) : f(fn) {} void paint(Canvas& c) const override { f(c); } } job(f);
    paint(part, job);
  }
  void sleep(bool on) { d_.sleep(on); if (!on) dirty(); }
  void brightness(uint8_t level) { d_.brightness(level); }
  void rotate(uint8_t quarters);
  // Gives all touches and buttons to one layer, such as an open dialog, or back to the page.
  void ask(Page* over) { ask_ = over; if (!over) focus(nullptr); }
  struct Stats { uint16_t frames, drawing; uint32_t pixels; };  // in the last second: frames, milliseconds spent drawing, pixels sent
  const Stats& stats() const { return stats_; }

 protected:
  Stage(Display& d, const Theme& t, uint16_t* buffer, size_t size, uint16_t* spare, size_t spareSize) : d_(d), theme_(t), buffer_(buffer), spare_(spare), size_(size), spareSize_(spareSize) {}

 private:
  friend class Widget;
  friend class Page;
  struct Painter { virtual void paint(Canvas& c) const = 0; };
  void fit();
  void paint(const Rect& part, const Painter& p);
  void redraw(Rect* parts, uint8_t n, const Painter& p);
  void strips(Rect r, const Painter& p);
  void strip(const Rect& band, const Painter& p);
  void scene(Canvas& c);
  void hand(uint32_t t);
  Widget* find(Group& g, int x, int y, int& ox, int& oy);
  void send(Touch::Kind k);
  static Widget* after(Group& g, Widget* w, bool& found);
  Widget* after(Widget* w);
  void forget(Widget* w);
  static const int PARTS = 8;
  Display& d_;
  Theme theme_;
  uint16_t *buffer_, *spare_;
  size_t size_, spareSize_;
  Rect parts_[PARTS];
  uint8_t count_ = 0, gap_ = 16;
  Fix zoom_ = 1;
  Page *page_ = nullptr, *from_ = nullptr;
  Go go_ = Go::Cut;
  Value way_;
  Widget *focus_ = nullptr, *held_ = nullptr;
  Page *ask_ = nullptr, *top_ = nullptr;
  bool turning_ = false, down_ = false, dragged_ = false, slept_ = false;
  int16_t hx_ = 0, hy_ = 0, x_ = 0, y_ = 0, sx_ = 0, sy_ = 0;
  uint32_t last_ = 0, used_ = 0, since_ = 0, second_ = 0;
  TouchInput* touch_ = nullptr;
  KeyInput* keys_ = nullptr;
  Timeline* timeline_ = nullptr;
  Stats stats_ = {0, 0, 0}, count2_ = {0, 0, 0};
};

#ifndef EPX_LAYERS
#if defined(EPX_SMALL) || defined(STM32F1xx) || defined(STM32F0xx) || defined(STM32G0xx) || defined(STM32L0xx)
#define EPX_LAYERS 0
#else
#define EPX_LAYERS 1
#endif
#endif

// The screen with its memory. More pixels at a time is faster, and layers allow fades of whole groups and moving icons with gaps.
template <int Pixels = EPX_BAND_PIXELS, int Layers = EPX_LAYERS>
class Screen : public Stage {
 public:
  Screen(Display& d, const Theme& t) : Stage(d, t, pixels_, Pixels, Layers ? spares_ : nullptr, size_t(Pixels) * Layers) {}

 private:
  uint16_t pixels_[Pixels];
  uint16_t spares_[Layers ? Pixels * Layers : 1];
};

}  // namespace epx
