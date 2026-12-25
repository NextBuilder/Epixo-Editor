// What a shape is filled with: a colour, or a gradient of two or more colours.
#pragma once
#include "base.h"

namespace epx {

struct Stop { uint8_t at; Color color; };  // 'at' goes from 0 to 255

struct Paint {
  enum Kind : uint8_t { Solid, Linear, Radial, Sweep, Behind };
  Kind kind;
  uint8_t alpha;   // 0 is invisible and 255 is solid
  bool glow;       // adds light instead of covering what is there
  uint8_t count;   // how many colours a gradient has
  Color a, b, m;
  const Stop* stops;
  Fix x0, y0, x1, y1;

  constexpr Paint(Color c = Color()) : kind(Solid), alpha(255), glow(false), count(1), a(c), b(c), m(c), stops(nullptr) {}
  constexpr Paint(int hex) : Paint(Color(hex)) {}
  constexpr Paint(unsigned hex) : Paint(Color(hex)) {}
  constexpr Paint(long hex) : Paint(Color(hex)) {}
  constexpr Paint(unsigned long hex) : Paint(Color(hex)) {}
  constexpr Paint(Kind k, Color from, Color to, Fix ax, Fix ay, Fix bx, Fix by)
      : kind(k), alpha(255), glow(false), count(2), a(from), b(to), m(from), stops(nullptr), x0(ax), y0(ay), x1(bx), y1(by) {}

  Paint fade(uint8_t to) const { Paint p = *this; p.alpha = uint8_t(uint16_t(alpha) * to / 255); return p; }
  Paint via(Color middle) const { Paint p = *this; p.m = middle; p.count = 3; return p; }
  Paint light() const { Paint p = *this; p.glow = true; return p; }
  template <size_t N> Paint through(const Stop (&list)[N]) const { Paint p = *this; p.stops = list; p.count = N; return p; }
  Color at(uint8_t t) const;
};

// From one point to another.
constexpr Paint linear(Fix x0, Fix y0, Fix x1, Fix y1, Color from, Color to) { return Paint(Paint::Linear, from, to, x0, y0, x1, y1); }
// From the middle of a circle to its edge.
constexpr Paint radial(Fix cx, Fix cy, Fix r, Color from, Color to) { return Paint(Paint::Radial, from, to, cx, cy, r, 0); }
// Around a point, between two angles in degrees.
constexpr Paint sweep(Fix cx, Fix cy, Fix from, Fix to, Color a, Color b) { return Paint(Paint::Sweep, a, b, cx, cy, from, to); }

}  // namespace epx
