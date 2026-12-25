// Fonts are outlines, so one font draws at every size. Pixel fonts are made of dots, for very small screens.
#pragma once
#include "pen.h"

namespace epx {

struct Font {
  const uint8_t* data;
  const Font* next;  // where to look for letters this font does not have
  constexpr explicit Font(const uint8_t* d, const Font* n = nullptr) : data(d), next(n) {}
  // The same font with more letters behind it: static const Font text = font::Inter.with(font::InterGreek);
  constexpr Font with(const Font& more) const { return Font(data, &more); }
};

struct Icon {
  const uint8_t* data;
  constexpr explicit Icon(const uint8_t* d) : data(d) {}
};

// A drawing that moves, kept as shapes whose numbers change over time. It is sharp at every size and smooth at every speed.
struct MovingIcon {
  const uint8_t* data;
  constexpr explicit MovingIcon(const uint8_t* d) : data(d) {}
  uint16_t duration() const { return uint16_t(rom8(data + 1) | rom8(data + 2) << 8); }  // one round, in milliseconds
  uint16_t still() const { return uint16_t(rom8(data + 3) * 257); }                      // the moment that looks best on its own
};

// Movements that suit any icon.
enum class Motion : uint8_t { None, Spin, SpinBack, Tick, Pulse, Beat, Bounce, Float, Shake, Swing, Wiggle, Nod, Fade, Blink, Flip, Celebrate, Rise, Fall, Pass, Reveal, Pop };

// Reads the packed numbers fonts and icons are made of.
struct Reader {
  const uint8_t* p;
  uint32_t num() { uint32_t v = 0; uint8_t s = 0, b; do { b = rom8(p++); v |= uint32_t(b & 127) << s; s = uint8_t(s + 7); } while (b & 128); return v; }
  int32_t whole() { uint32_t v = num(); return v & 1 ? -int32_t(v >> 1) - 1 : int32_t(v >> 1); }
};

// Reads packed loops and hands every point, put in place, to the pen.
template <class F> void follow(const uint8_t* data, Pen& pen, const F& place, bool closed = true) {
  Reader r{data};
  int32_t gx = 0, gy = 0;
  while (int n = int(r.num())) {
    int32_t cx = 0, cy = 0, sx = 0, sy = 0;
    bool bend = false;
    for (int i = 0; i < n; i++) {
      uint32_t v = r.num(), dx = v >> 1;
      gx += dx & 1 ? -int32_t(dx >> 1) - 1 : int32_t(dx >> 1);
      gy += r.whole();
      int32_t px = gx, py = gy;
      place(px, py);
      if (!i) { pen.move(Fix::raw(px), Fix::raw(py)); sx = px; sy = py; }
      else if (v & 1) { if (bend) pen.quad(Fix::raw(cx), Fix::raw(cy), Fix::raw(px), Fix::raw(py)); else pen.line(Fix::raw(px), Fix::raw(py)); bend = false; }
      else { if (bend) pen.quad(Fix::raw(cx), Fix::raw(cy), Fix::raw((cx + px) / 2), Fix::raw((cy + py) / 2)); cx = px; cy = py; bend = true; }
    }
    if (bend) pen.quad(Fix::raw(cx), Fix::raw(cy), Fix::raw(sx), Fix::raw(sy));
    if (closed) pen.close(); else pen.finish();
  }
}

// Reads one letter of UTF-8 text and moves on.
uint32_t letter(const char*& s);

}  // namespace epx
