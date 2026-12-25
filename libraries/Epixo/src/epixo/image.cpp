#include "image.h"
#include "canvas.h"

namespace epx {

namespace {

struct Texels {
  const Image& i;
  uint16_t tint;
  int stride;
  explicit Texels(const Image& img, const Paint& p) : i(img), tint(p.a.rgb565()) {
    const uint8_t bits[] = {16, 16, 8, 4, 1, 8, 4, 2};
    stride = (int(img.w) * bits[int(img.kind)] + 7) / 8;
  }
  void color(uint8_t k, uint16_t& c, uint8_t& a) const { const uint8_t* p = i.palette + 3 * k; c = rom16(p); a = rom8(p + 2); }
  void get(int x, int y, uint16_t& c, uint8_t& a) const {
    const uint8_t* r = i.data + int32_t(y) * stride;
    c = tint; a = 255;
    switch (i.kind) {
      case Pixels::Rgb565: c = rom16(r + 2 * x); break;
      case Pixels::Rgb565Alpha: c = rom16(r + 2 * x); a = rom8(i.data + int32_t(i.h) * stride + int32_t(y) * i.w + x); break;
      case Pixels::Shape8: a = rom8(r + x); break;
      case Pixels::Shape4: a = uint8_t((x & 1 ? rom8(r + x / 2) & 15 : rom8(r + x / 2) >> 4) * 17); break;
      case Pixels::Shape1: a = rom8(r + x / 8) & (128 >> (x & 7)) ? 255 : 0; break;
      case Pixels::Color8: color(rom8(r + x), c, a); break;
      case Pixels::Color4: color(x & 1 ? rom8(r + x / 2) & 15 : rom8(r + x / 2) >> 4, c, a); break;
      case Pixels::Color2: color(rom8(r + x / 4) >> (6 - 2 * (x & 3)) & 3, c, a); break;
    }
  }
};

// Packed rows start with a count: below 128 that many different pixels follow and one more, and from 128 one pixel is repeated.
struct Runs {
  const uint8_t* p;
  int left = 0;
  bool same = false;
  int size;
  Runs(const Image& i, int y) : size(i.kind == Pixels::Rgb565 ? 2 : 1) { const uint8_t* o = i.data + 3L * y; p = i.data + (rom16(o) | uint32_t(rom8(o + 2)) << 16); }
  const uint8_t* next() {
    if (!left) { uint8_t n = rom8(p++); same = n > 127; left = same ? n - 126 : n + 1; }
    const uint8_t* at = p;
    left--;
    if (!same || !left) p += size;
    return at;
  }
};

// Any pixel of a picture, packed or not. It remembers its place in two neighbouring rows, so going on from there is quick.
struct Picker {
  const Texels& t;
  struct Place { const uint8_t* p; int32_t y, from; int n; bool same; } at[2];
  explicit Picker(const Texels& tx) : t(tx) { at[0].y = at[1].y = -1; }
  void get(int x, int y, uint16_t& c, uint8_t& a) {
    if (!t.i.packed) return t.get(x, y, c, a);
    const int size = t.i.kind == Pixels::Rgb565 ? 2 : 1;
    Place& s = at[y & 1];
    if (s.y != y || x < s.from) { const uint8_t* o = t.i.data + 3L * y; s.p = t.i.data + (rom16(o) | uint32_t(rom8(o + 2)) << 16); s.y = y; s.from = 0; run(s); }
    while (x >= s.from + s.n) { s.p += s.same ? size : s.n * size; s.from += s.n; run(s); }
    const uint8_t* q = s.p + (s.same ? 0 : (x - s.from) * size);
    c = t.tint; a = 255;
    if (size == 2) c = rom16(q); else if (t.i.kind == Pixels::Color8) t.color(rom8(q), c, a); else a = rom8(q);
  }
  static void run(Place& s) { uint8_t n = rom8(s.p++); s.same = n > 127; s.n = s.same ? n - 126 : n + 1; }
};

}  // namespace

void Canvas::image(const Image& i, int x, int y, uint8_t alpha, const Paint& tint) {
  if (!s_.m.plain()) { ImageStyle st(tint); st.alpha = alpha; return image(i, x + Fix::raw(i.w * 128L), y + Fix::raw(i.h * 128L), st); }
  x += s_.m.e.nearest(); y += s_.m.f.nearest();
  Rect r = Rect(x, y, i.w, i.h).both(shown());
  if (r.empty() || !i.data) return;
  uint32_t all = uint32_t(alpha) * s_.alpha / 255;
  Texels t(i, tint);
  Shader paint(tint, s_);
  const bool shape = i.kind == Pixels::Shape8 || i.kind == Pixels::Shape4 || i.kind == Pixels::Shape1;
  for (int py = r.y; py < r.bottom(); py++) {
    // Whole pictures without see-through parts are copied straight across.
    if (px_ && all == 255 && i.kind == Pixels::Rgb565 && !i.packed) {
      const uint8_t* s = i.data + int32_t(py - y) * t.stride + 2 * (r.x - x);
      uint16_t* q = at(r.x, py);
      for (int n = 0; n < r.w; n++, s += 2) q[n] = rom16(s);
      continue;
    }
    if (shape && !i.packed) {
      uint8_t line[64];
      for (int px = r.x; px < r.right();) {
        int n = least(64, r.right() - px);
        uint16_t c;
        for (int k = 0; k < n; k++) { t.get(px + k - x, py - y, c, line[k]); if (alpha < 255) line[k] = uint8_t(uint16_t(line[k]) * alpha / 255); }
        row(px, py, n, line, paint);
        px += n;
      }
      continue;
    }
    if (i.packed) {
      Runs runs(i, py - y);
      for (int k = x; k < r.x; k++) runs.next();
      for (int px = r.x; px < r.right(); px++) {
        const uint8_t* s = runs.next();
        uint16_t c = t.tint;
        uint8_t a = 255;
        if (i.kind == Pixels::Rgb565) c = rom16(s); else if (i.kind == Pixels::Shape8) a = rom8(s); else t.color(rom8(s), c, a);
        spot(px, py, c, uint8_t(uint32_t(a) * all / 255));
      }
      continue;
    }
    for (int px = r.x; px < r.right(); px++) {
      uint16_t c;
      uint8_t a;
      t.get(px - x, py - y, c, a);
      spot(px, py, c, uint8_t(uint32_t(a) * all / 255));
    }
  }
}

void Canvas::image(const Image& i, Fix cx, Fix cy, const ImageStyle& st) {
  if (!i.data || st.scale.v <= 0) return;
  Matrix m = s_.m * Matrix::move(cx, cy) * Matrix::turn(st.angle) * Matrix(st.scale.v * 256L, 0, 0, st.scale.v * 256L, 0, 0) * Matrix::move(Fix::raw(-int32_t(i.w) * 128L), Fix::raw(-int32_t(i.h) * 128L));
  BoundsPen find;
  find.set(&m);
  find.rect(0, 0, i.w, i.h);
  Rect r = find.box().both(shown());
  if (r.empty()) return;
  // The other way round: from a pixel on the screen to a place in the picture, in steps of 1/65536 of a pixel.
  float det = float(m.a) / 65536 * m.d / 65536 - float(m.b) / 65536 * m.c / 65536;
  if (det > -1e-6f && det < 1e-6f) return;
  int32_t a = int32_t(m.d / det), b = int32_t(-m.b / det), c = int32_t(-m.c / det), d = int32_t(m.a / det);
  uint32_t all = uint32_t(st.alpha) * s_.alpha / 255;
  Texels texels(i, st.tint);
  Picker t(texels);
  int32_t w = int32_t(i.w) << 16, h = int32_t(i.h) << 16;
  for (int py = r.y; py < r.bottom(); py++) {
    int32_t ox = r.x * 256L + 128 - m.e.v, oy = py * 256L + 128 - m.f.v;
    int32_t u = int32_t((int64_t(a) * ox + int64_t(c) * oy) >> 8), v = int32_t((int64_t(b) * ox + int64_t(d) * oy) >> 8);
    for (int px = r.x; px < r.right(); px++, u += a, v += b) {
      if (!st.smooth) {
        if (u < 0 || v < 0 || u >= w || v >= h) continue;
        uint16_t k; uint8_t o;
        t.get(u >> 16, v >> 16, k, o);
        spot(px, py, k, uint8_t(uint32_t(o) * all / 255));
        continue;
      }
      int32_t su = u - 32768, sv = v - 32768;
      if (su <= -65536 || sv <= -65536 || su >= w || sv >= h) continue;
      int x0 = int(su >> 16), y0 = int(sv >> 16);
      uint32_t fx = uint32_t(su >> 8) & 255, fy = uint32_t(sv >> 8) & 255, R = 0, G = 0, B = 0, A = 0;
      for (int k = 0; k < 4; k++) {
        int qx = x0 + (k & 1), qy = y0 + (k >> 1);
        if (qx < 0 || qy < 0 || qx >= int(i.w) || qy >= int(i.h)) continue;
        uint16_t p; uint8_t o;
        t.get(qx, qy, p, o);
        uint32_t f = (k & 1 ? fx : 256 - fx) * (k >> 1 ? fy : 256 - fy) >> 8;
        f *= o;
        A += f; R += (p >> 11) * f; G += (p >> 5 & 63) * f; B += (p & 31) * f;
      }
      if (A < 256) continue;
      spot(px, py, uint16_t((R / A) << 11 | (G / A) << 5 | (B / A)), uint8_t(least<uint32_t>(255, A >> 8) * all / 255));
    }
  }
}

}  // namespace epx
