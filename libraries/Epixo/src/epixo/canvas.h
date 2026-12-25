// The canvas draws shapes, text, icons and pictures into one strip of the screen at a time.
#pragma once
#include "paint.h"
#include "pen.h"

namespace epx {

struct Font;
struct Icon;
struct MovingIcon;
enum class Motion : uint8_t;
struct Image;

enum class Align : uint8_t { Left, Center, Right };
enum class Rule : uint8_t { Solid, EvenOdd };

struct TextStyle {
  const Font* font;
  Fix size;
  Paint paint;
  Align align;
  Fix gap;            // extra room between letters
  Fix leading;        // from line to line, or 0 for the font's own
  int16_t width;      // wraps at this width, at the box when below 0, or stays on one line when 0
  uint8_t lines;      // the most lines to show, or 0 for all. A cut ends in "…"
  int8_t slant;       // leans the letters, in degrees
  TextStyle(const Font& f, Fix s, Paint p = Paint(), Align a = Align::Left) : font(&f), size(s), paint(p), align(a), width(0), lines(0), slant(0) {}
  TextStyle& wrap(int w = -1, int most = 0) { width = int16_t(w); lines = uint8_t(most); return *this; }
  TextStyle& space(Fix g) { gap = g; return *this; }
  TextStyle& line(Fix l) { leading = l; return *this; }
  TextStyle& lean(int degrees) { slant = int8_t(degrees); return *this; }
};
struct TextSize { Fix w, h; int lines; };

struct ImageStyle {
  Fix scale;
  Fix angle;
  uint8_t alpha;
  bool smooth;        // blends between pixels when the picture is resized or turned
  Paint tint;         // the colour of pictures that hold only a shape
  ImageStyle(Paint t = Paint()) : scale(1), angle(0), alpha(255), smooth(true), tint(t) {}
};

class Canvas {
 public:
  /* ---- shapes ---- */
  void fill(const Paint& p);
  void rect(Fix x, Fix y, Fix w, Fix h, const Paint& p) { rect(x, y, w, h, 0, p); }
  void rect(Fix x, Fix y, Fix w, Fix h, Fix r, const Paint& p);
  // A radius for each corner, from the top left round with the clock.
  void rect(Fix x, Fix y, Fix w, Fix h, Fix tl, Fix tr, Fix br, Fix bl, const Paint& p);
  // An outline drawn inside the box, 'thick' pixels wide.
  void frame(Fix x, Fix y, Fix w, Fix h, Fix r, Fix thick, const Paint& p);
  void circle(Fix cx, Fix cy, Fix r, const Paint& p);
  void ring(Fix cx, Fix cy, Fix r, Fix thick, const Paint& p);
  void ellipse(Fix cx, Fix cy, Fix rx, Fix ry, const Paint& p);
  // Part of a ring. Angles are in degrees: 0 points right and 90 points down. 'r' is the outer edge.
  void arc(Fix cx, Fix cy, Fix r, Fix thick, Fix from, Fix to, const Paint& p, Cap cap = Cap::Round);
  void slice(Fix cx, Fix cy, Fix r, Fix from, Fix to, const Paint& p);
  void triangle(Fix x0, Fix y0, Fix x1, Fix y1, Fix x2, Fix y2, const Paint& p);
  void line(Fix x0, Fix y0, Fix x1, Fix y1, Fix thick, const Paint& p, Cap cap = Cap::Round);
  void hline(int x, int y, int w, const Paint& p) { rect(x, y, w, 1, p); }
  void vline(int x, int y, int h, const Paint& p) { rect(x, y, 1, h, p); }
  void pixel(int x, int y, const Paint& p) { rect(x, y, 1, 1, p); }
  void star(Fix cx, Fix cy, Fix outer, Fix inner, int points, const Paint& p, Fix turn = 0);

  // Any outline you can trace: canvas.path([&](Pen& p) { p.move(10, 10); p.line(40, 60); p.quad(0, 60, 10, 10); }, 0x0A84FF);
  template <class F> void path(const F& trace, const Paint& p, Rule rule = Rule::Solid) { OutlineOf<F> o(trace); fill(o, p, rule); }
  // A line along it. 'from' and 'to' go from 0 to 255 along the line, which lets a line draw itself. 'on' and 'off' make dashes.
  template <class F> void stroke(const F& trace, Fix thick, const Paint& p, Cap cap = Cap::Round, uint8_t from = 0, uint8_t to = 255, Fix on = 0, Fix off = 0) { OutlineOf<F> o(trace); along(o, thick, p, cap, from, to, on, off); }
  void fill(const Outline& o, const Paint& p, Rule rule = Rule::Solid) { run(o, nullptr, nullptr, p, rule); }
  void fill(const Outline& o, const Rect& box, const Paint& p, Rule rule = Rule::Solid) { run(o, nullptr, &box, p, rule); }
  // Only where both outlines overlap.
  void both(const Outline& a, const Outline& b, const Paint& p) { run(a, &b, nullptr, p, Rule::Solid); }
  void along(const Outline& o, Fix thick, const Paint& p, Cap cap = Cap::Round, uint8_t from = 0, uint8_t to = 255, Fix on = 0, Fix off = 0);
  // SVG path data drawn at a place and size: canvas.svg("M12,3L21,20H3Z", 10, 10, 2, 0xFF3B30);
  bool svg(const char* path, Fix x, Fix y, float scale, const Paint& p, Fix thick = 0);

  /* ---- light and depth ---- */
  // A soft shadow behind a rounded box. 'blur' is how far it spreads.
  void shadow(Fix x, Fix y, Fix w, Fix h, Fix r, Fix blur, const Paint& p);
  // Light around the outline of a box, a ring or an arc.
  void glow(Fix x, Fix y, Fix w, Fix h, Fix r, Fix blur, const Paint& p);
  void glowArc(Fix cx, Fix cy, Fix r, Fix thick, Fix from, Fix to, Fix blur, const Paint& p);

  /* ---- text, icons and pictures ---- */
  // Draws text with its first baseline at y, and says how wide it is.
  Fix text(const char* s, Fix x, Fix y, const TextStyle& style);
  // Draws text in the middle of a box, from top to bottom. The style's alignment places it from side to side.
  void text(const char* s, const Rect& box, const TextStyle& style);
  static TextSize measure(const char* s, const TextStyle& style);
  void icon(const Icon& i, Fix x, Fix y, Fix size, const Paint& p, Fix turn = 0);
  // t goes from 0 to 65535 through one round of the movement.
  void icon(const Icon& i, Motion motion, uint16_t t, Fix x, Fix y, Fix size, const Paint& p);
  void icon(const MovingIcon& i, Fix x, Fix y, Fix size, uint16_t t, Color ink, Color accent);
  void image(const Image& i, int x, int y, uint8_t alpha = 255, const Paint& tint = Paint());
  // Placed by its middle, with any size and angle.
  void image(const Image& i, Fix cx, Fix cy, const ImageStyle& style);

  /* ---- placing and clipping ---- */
  struct State { Rect clip; Matrix m; bool moved; uint8_t alpha; };
  State save() const { return s_; }
  void restore(const State& s) { s_ = s; }
  void clip(const Rect& r);
  Rect clip() const { return s_.clip; }
  void move(Fix x, Fix y) { transform(Matrix::move(x, y)); }
  void transform(const Matrix& m);
  // Fades everything drawn after it.
  void fade(uint8_t alpha) { s_.alpha = uint8_t(uint16_t(s_.alpha) * alpha / 255); }
  // Whether anything drawn in this box would show. Use it to skip slow work.
  bool sees(const Rect& r) const;

  /* ---- layers ---- */
  // Everything between layer() and flatten() is drawn on its own and then laid down as one, faded or cut to a rounded box.
  // Layers use the spare strip of the screen. Without one they return false and draw straight to the screen.
  bool layer();
  void flatten(uint8_t alpha = 255);
  void flatten(uint8_t alpha, Fix x, Fix y, Fix w, Fix h, Fix r);
  // Rubs out to what was there before the layer.
  void erase(const Outline& o) { fill(o, behind()); }
  static Paint behind() { Paint p; p.kind = Paint::Behind; return p; }

  bool mono() const { return bits_ != nullptr; }
  Rect band() const { return band_; }

  /* ---- for the screen and the parts of the library ---- */
  void aim(uint16_t* pixels, const Rect& band, uint16_t* spare = nullptr, size_t spareSize = 0);
  void aim(uint8_t* bits, const Rect& band);
  // One row of pixels with how much of each is covered, or all of it when 'cover' is null.
  struct Shader;
  void row(int x, int y, int n, const uint8_t* cover, const Shader& s);
  uint16_t* at(int x, int y) { return px_ + int32_t(y - band_.y) * band_.w + (x - band_.x); }
  void spot(int x, int y, uint16_t c, uint8_t alpha);

 private:
  void run(const Outline& a, const Outline* b, const Rect* box, const Paint& p, Rule rule);
  void cover(const Outline& a, const Outline* b, const Rect& area, const Shader& s, Rule rule, LinePen* via);
  void block(int x, int y, int w, int h, const Shader& s);
  Rect place(const Rect& r) const;
  Rect shown() const { return s_.clip.both(band_); }
  uint16_t* px_ = nullptr;
  uint8_t* bits_ = nullptr;
  uint16_t* spare_ = nullptr;
  size_t spareSize_ = 0;
  uint8_t deep_ = 0, missed_ = 0;
  Rect band_;
  State s_;
};

// A paint made ready for one drawing: placed on the screen, with its sums done.
struct Canvas::Shader {
  Paint p;
  uint8_t alpha;
  uint16_t solid;
  int32_t t0, tx, ty;
  int32_t cx, cy;
  uint32_t k;
  Shader(const Paint& paint, const State& s);
  uint16_t t(int x, int y) const;
  Color color(uint16_t t) const;
};

}  // namespace epx
