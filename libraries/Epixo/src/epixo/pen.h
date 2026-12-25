// Pens trace outlines. One turns them into exact pixel coverage, one thickens lines, others measure.
#pragma once
#include "base.h"

namespace epx {

class Pen {
 public:
  void move(Fix x, Fix y);
  void line(Fix x, Fix y);
  void quad(Fix cx, Fix cy, Fix x, Fix y);
  void cubic(Fix ax, Fix ay, Fix bx, Fix by, Fix x, Fix y);
  // Follows a circle from one angle to another, after a line to its start when the outline is already begun.
  void arc(Fix cx, Fix cy, Fix r, Fix from, Fix to);
  void close();
  void circle(Fix cx, Fix cy, Fix r, bool backwards = false);
  void rect(Fix x, Fix y, Fix w, Fix h, Fix r = 0, bool backwards = false);
  void rect(Fix x, Fix y, Fix w, Fix h, const Fix corners[4]);
  // SVG path data, such as "M4,12L10,18L20,6". False when it cannot be read.
  bool svg(const char* path);

  void set(const Matrix* m) { m_ = m; }
  const Matrix* matrix() const { return m_; }
  // The same as above for points that are already in place, in steps of 1/256 of a pixel.
  void moveTo(int32_t x, int32_t y);
  void lineTo(int32_t x, int32_t y);
  void quadTo(int32_t cx, int32_t cy, int32_t x, int32_t y);
  void finish() { if (open_) { open_ = false; end(false); } }

 protected:
  virtual void begin(int32_t, int32_t) {}
  virtual void piece(int32_t x0, int32_t y0, int32_t x1, int32_t y1) = 0;
  virtual void end(bool closed) = 0;
  int32_t x_ = 0, y_ = 0, sx_ = 0, sy_ = 0;

 private:
  void bend(int32_t x0, int32_t y0, int32_t cx, int32_t cy, int32_t x1, int32_t y1, uint8_t deep);
  void curve(int32_t x0, int32_t y0, int32_t ax, int32_t ay, int32_t bx, int32_t by, int32_t x1, int32_t y1, uint8_t deep);
  void place(Fix& x, Fix& y) const { if (m_) { int32_t px = x.v, py = y.v; x.v = m_->x(px, py); y.v = m_->y(px, py); } }
  const Matrix* m_ = nullptr;
  bool open_ = false;
};

// Something that can be traced as often as needed: once for every strip of the screen it touches.
struct Outline {
  virtual void trace(Pen& pen) const = 0;
};
template <class F> struct OutlineOf : Outline {
  const F& f;
  explicit OutlineOf(const F& fn) : f(fn) {}
  void trace(Pen& pen) const override { f(pen); }
};

class BoundsPen : public Pen {
 public:
  Rect box() const { return l_ > r_ ? Rect() : Rect(int(l_ >> 8), int(t_ >> 8), int(((r_ + 255) >> 8) - (l_ >> 8)), int(((b_ + 255) >> 8) - (t_ >> 8))); }
 protected:
  void begin(int32_t x, int32_t y) override { see(x, y); }
  void piece(int32_t, int32_t, int32_t x, int32_t y) override { see(x, y); }
  void end(bool) override {}
 private:
  void see(int32_t x, int32_t y) { l_ = least(l_, x); r_ = most(r_, x); t_ = least(t_, y); b_ = most(b_, y); }
  int32_t l_ = INT32_MAX, t_ = INT32_MAX, r_ = INT32_MIN, b_ = INT32_MIN;
};

class LengthPen : public Pen {
 public:
  int32_t length = 0;
 protected:
  void piece(int32_t x0, int32_t y0, int32_t x1, int32_t y1) override;
  void end(bool closed) override { if (closed) piece(x_, y_, sx_, sy_); }
};

// Adds up exactly how much of every pixel the outline covers, for a window of the screen.
#ifdef EPX_SMALL
typedef int16_t Cell;
#else
typedef int32_t Cell;
#endif
class CoverPen : public Pen {
 public:
  CoverPen(Cell* cells, int x, int y, int w, int h) : cells_(cells), left_(int32_t(x) * 256), top_(int32_t(y) * 256), w_(w), h_(h) {}
  void piece(int32_t x0, int32_t y0, int32_t x1, int32_t y1) override;
 protected:
  void end(bool closed) override;
 private:
  void put(Cell* row, int col, int32_t tall, int32_t in);
  Cell* cells_;
  int32_t left_, top_;
  int w_, h_;
};

enum class Cap : uint8_t { Round, Flat };

// Thickens whatever is traced with it and passes the result on. Joins are round.
class LinePen : public Pen {
 public:
  LinePen(CoverPen* to, int32_t width, Cap cap) : cover_(to), half_(most<int32_t>(width / 2, 1)), cap_(cap) {}
  void aim(CoverPen* to) { cover_ = to; }
  void dash(Fix on, Fix off) { on_ = on.v; off_ = off.v; }
  // Draws only the part between two lengths along the line.
  void trim(int32_t from, int32_t to) { from_ = from; to_ = to; trimmed_ = true; }
 protected:
  void begin(int32_t x, int32_t y) override;
  void piece(int32_t x0, int32_t y0, int32_t x1, int32_t y1) override;
  void end(bool closed) override;
 private:
  void solid(int32_t x0, int32_t y0, int32_t x1, int32_t y1);
  void stop();
  void edge(int32_t x0, int32_t y0, int32_t x1, int32_t y1) { cover_->piece(x0, y0, x1, y1); }
  void fan(int32_t x, int32_t y, int32_t ax, int32_t ay, int32_t bx, int32_t by, int32_t mx, int32_t my, uint8_t deep);
  void join(int32_t x, int32_t y, int32_t ax, int32_t ay, int32_t bx, int32_t by);
  void cap(int32_t x, int32_t y, int32_t nx, int32_t ny, bool front);
  CoverPen* cover_;
  int32_t half_, on_ = 0, off_ = 0, from_ = 0, to_ = 0, at_ = 0;
  int32_t lx_ = 0, ly_ = 0, nx_ = 0, ny_ = 0, fx_ = 0, fy_ = 0, fnx_ = 0, fny_ = 0;
  Cap cap_;
  bool trimmed_ = false, going_ = false, whole_ = true;
};

}  // namespace epx
