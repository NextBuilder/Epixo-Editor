#include "canvas.h"

namespace epx {

static Cell cells[EPX_CELLS];

// Ordered dots, for smooth gradients in few colours and for greys on one-colour screens.
static const uint8_t DOTS[] EPX_ROM = {0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5};
static inline uint8_t dots(int x, int y) { return rom8(DOTS + ((y & 3) << 2 | (x & 3))); }

static inline uint16_t lay(uint16_t under, uint16_t over, uint32_t a32) {
  uint32_t u = (under | uint32_t(under) << 16) & 0x07E0F81FUL, o = (over | uint32_t(over) << 16) & 0x07E0F81FUL;
  u = (u + (((o - u) * a32) >> 5)) & 0x07E0F81FUL;
  return uint16_t(u | u >> 16);
}
static inline uint16_t brighten(uint16_t under, Color c, uint8_t a) {
  Color u = from565(under);
  return Color(uint8_t(least<uint16_t>(255, u.r + uint16_t(c.r) * a / 255)), uint8_t(least<uint16_t>(255, u.g + uint16_t(c.g) * a / 255)), uint8_t(least<uint16_t>(255, u.b + uint16_t(c.b) * a / 255))).rgb565();
}

Color Paint::at(uint8_t t) const {
  if (stops) {
    uint8_t i = 1;
    while (i < count - 1 && stops[i].at < t) i++;
    const Stop &l = stops[i - 1], &r = stops[i];
    if (t <= l.at) return l.color;
    return t >= r.at ? r.color : mix(l.color, r.color, uint8_t((t - l.at) * 255L / (r.at - l.at)));
  }
  if (count == 3) return t < 128 ? mix(a, m, uint8_t(t * 2)) : mix(m, b, uint8_t((t - 128) * 2 + 1));
  return mix(a, b, t);
}

Canvas::Shader::Shader(const Paint& paint, const State& s) : p(paint), alpha(uint8_t(uint16_t(paint.alpha) * s.alpha / 255)), solid(paint.a.rgb565()), t0(0), tx(0), ty(0), cx(0), cy(0), k(0) {
  if (p.kind == Paint::Solid || p.kind == Paint::Behind) return;
  int32_t x0 = s.m.x(p.x0.v, p.y0.v), y0 = s.m.y(p.x0.v, p.y0.v);
  if (p.kind == Paint::Linear) {
    float dx = Fix::raw(s.m.x(p.x1.v, p.y1.v) - x0).real(), dy = Fix::raw(s.m.y(p.x1.v, p.y1.v) - y0).real(), l = dx * dx + dy * dy;
    if (l < 0.01f) l = 0.01f;
    tx = int32_t(dx / l * 65536); ty = int32_t(dy / l * 65536);
    t0 = int32_t(-((x0 / 256.0f - 0.5f) * dx + (y0 / 256.0f - 0.5f) * dy) / l * 65536);
    return;
  }
  cx = x0 - 128; cy = y0 - 128;
  if (p.kind == Paint::Radial) {
    uint32_t r = s.moved ? uint32_t(mul16(int32_t(root(uint32_t(mul16(s.m.a, s.m.a) / 4) + uint32_t(mul16(s.m.b, s.m.b) / 4)) * 512), p.x1.v)) : uint32_t(p.x1.v);
    k = (65536UL << 8) / most<uint32_t>(16, r) << 0;  // t for each 1/256 pixel, in steps of 1/256
  } else {
    int32_t turn = p.y1.v - p.x1.v;
    if (turn < 0) turn = -turn;
    k = turn >= 360L * 256L ? 256 : (360UL * 65536) / most<uint32_t>(1, uint32_t(turn));
    t0 = int32_t(int64_t(least(p.x1.v, p.y1.v)) * 65536 / (360L * 256L));
    if (s.moved) t0 += bearing(s.m.a, s.m.b);
  }
}

uint16_t Canvas::Shader::t(int x, int y) const {
  if (p.kind == Paint::Linear) return uint16_t(within<int32_t>(t0 + x * tx + y * ty, 0, 65535));
  int32_t dx = int32_t(x) * 256L - cx, dy = int32_t(y) * 256L - cy;
  if (p.kind == Paint::Radial) {
    dx >>= 3; dy >>= 3;
    uint32_t d = root(uint32_t(dx * dx) + uint32_t(dy * dy)) << 3;
    return uint16_t(least<uint32_t>(65535, d < 65536 ? (d * k) >> 8 : (d >> 4) * k >> 4));
  }
  uint32_t a = uint16_t(bearing(dx, dy) - t0), all = 65536UL * 256L / k;
  // Past the end, the nearer end's colour goes on.
  uint32_t v = a <= all ? (a * k) >> 8 : a - all > (65536 - all) / 2 ? 0 : 65535;
  v = least<uint32_t>(v, 65535);
  return uint16_t(p.y1.v < p.x1.v ? 65535 - v : v);
}
Color Canvas::Shader::color(uint16_t t) const { return p.at(uint8_t(t >> 8)); }

void Canvas::aim(uint16_t* pixels, const Rect& band, uint16_t* spare, size_t spareSize) {
  px_ = pixels; bits_ = nullptr; band_ = band; spare_ = spare; spareSize_ = spareSize; deep_ = missed_ = 0;
  s_ = State{band, Matrix(), false, 255};
}
void Canvas::aim(uint8_t* bits, const Rect& band) {
  bits_ = bits; px_ = nullptr; band_ = band; spare_ = nullptr; spareSize_ = 0; deep_ = missed_ = 0;
  s_ = State{band, Matrix(), false, 255};
}

void Canvas::spot(int x, int y, uint16_t c, uint8_t alpha) {
  if (!bits_) {
    uint16_t* q = at(x, y);
    *q = alpha >= 252 ? c : lay(*q, c, uint32_t(alpha + 4) >> 3);
    return;
  }
  uint8_t d = uint8_t(dots(x, y) * 16 + 8);
  if (alpha < d) return;
  uint8_t* b = bits_ + (y - band_.y) / 8 * band_.w + (x - band_.x);
  uint8_t bit = uint8_t(1 << ((y - band_.y) & 7));
  if (from565(c).light() >= d) *b |= bit; else *b &= uint8_t(~bit);
}

void Canvas::row(int x, int y, int n, const uint8_t* cover, const Shader& s) {
  if (n <= 0 || !s.alpha) return;
  const Paint& p = s.p;
  if (bits_) {
    // One-colour screens: an edge pixel is on or off, and only real transparency and greys use dots.
    uint8_t* b = bits_ + (y - band_.y) / 8 * band_.w + (x - band_.x);
    const uint8_t bit = uint8_t(1 << ((y - band_.y) & 7));
    uint8_t light = p.a.light();
    if (p.kind == Paint::Behind) return;
    for (int i = 0; i < n; i++, b++) {
      if (cover && cover[i] < 128) continue;
      uint8_t d = uint8_t(dots(x + i, y) * 16 + 8);
      if (s.alpha < d) continue;
      if (p.kind != Paint::Solid) light = s.color(s.t(x + i, y)).light();
      if (light >= d) *b |= bit; else if (!p.glow) *b &= uint8_t(~bit);
    }
    return;
  }
  uint16_t* q = at(x, y);
  if (p.kind == Paint::Behind) {
    if (!deep_) return;
    const uint16_t* under = spare_ + size_t(deep_ - 1) * band_.w * band_.h + (q - px_);
    for (int i = 0; i < n; i++) q[i] = lay(q[i], under[i], cover ? uint32_t(cover[i] + 4) >> 3 : 32);
    return;
  }
  if (p.kind == Paint::Solid && !p.glow) {
    const uint16_t c = s.solid;
    if (s.alpha == 255) {
      if (!cover) { for (int i = 0; i < n; i++) q[i] = c; return; }
      for (int i = 0; i < n; i++) {
        uint8_t a = cover[i];
        if (a >= 252) q[i] = c; else if (a > 3) q[i] = lay(q[i], c, uint32_t(a + 4) >> 3);
      }
      return;
    }
    for (int i = 0; i < n; i++) {
      uint32_t a = cover ? uint32_t(cover[i]) * s.alpha / 255 : s.alpha;
      q[i] = lay(q[i], c, least<uint32_t>(32, (a + (dots(x + i, y) >> 1)) >> 3));
    }
    return;
  }
  Color c = p.a;
  for (int i = 0; i < n; i++) {
    uint32_t a = cover ? (uint32_t(cover[i]) * (s.alpha + 1)) >> 8 : s.alpha;
    if (!a) continue;
    if (p.kind != Paint::Solid) c = s.color(s.t(x + i, y));
    uint8_t d = dots(x + i, y);
    if (p.glow) { q[i] = brighten(q[i], Color(uint8_t(least(255, c.r + (d >> 1))), uint8_t(least(255, c.g + (d >> 2))), uint8_t(least(255, c.b + (d >> 1)))), uint8_t(a)); continue; }
    uint16_t v = uint16_t((least(255, c.r + (d >> 1)) & 0xF8) << 8 | (least(255, c.g + (d >> 2)) & 0xFC) << 3 | least(255, c.b + (d >> 1)) >> 3);
    q[i] = a >= 252 ? v : lay(q[i], v, (a + (d >> 1)) >> 3);
  }
}

void Canvas::block(int x, int y, int w, int h, const Shader& s) {
  Rect r = Rect(x, y, w, h).both(shown());
  for (int i = 0; i < r.h; i++) row(r.x, r.y + i, r.w, nullptr, s);
}

// Goes over the area in windows that fit the work space, adds up the coverage and hands on finished rows.
void Canvas::cover(const Outline& a, const Outline* b, const Rect& area, const Shader& s, Rule rule, LinePen* via) {
#ifdef EPX_SMALL
  const int32_t FULL = 4096, SHIFT = 4;
#else
  const int32_t FULL = 65536, SHIFT = 8;
#endif
  const int room = b ? EPX_CELLS / 2 : EPX_CELLS;
  uint8_t line[64];
  for (int x = area.x; x < area.right();) {
    int w = least(area.right() - x, room - 1), tall = least<int>(room / (w + 1), area.h);
    for (int y = area.y; y < area.bottom(); y += tall) {
      int h = least(tall, area.bottom() - y);
      memset(cells, 0, sizeof(Cell) * size_t(w + 1) * h);
      CoverPen pen(cells, x, y, w, h);
      if (via) { LinePen thick = *via; thick.aim(&pen); thick.set(s_.moved ? &s_.m : nullptr); a.trace(thick); thick.finish(); }
      else { pen.set(s_.moved ? &s_.m : nullptr); a.trace(pen); pen.finish(); }
      if (b) {
        memset(cells + room, 0, sizeof(Cell) * size_t(w + 1) * h);
        CoverPen other(cells + room, x, y, w, h);
        other.set(s_.moved ? &s_.m : nullptr);
        b->trace(other);
        other.finish();
      }
      for (int r = 0; r < h; r++) {
        const Cell *c = cells + size_t(r) * (w + 1), *d = b ? c + room : nullptr;
        int32_t sum = 0, sum2 = 0;
        int from = 0, n = 0;
        for (int i = 0; i < w;) {
          sum += c[i];
          if (d) sum2 += d[i];
          int32_t v = sum < 0 ? -sum : sum;
          if (rule == Rule::EvenOdd) { v %= 2 * FULL; if (v > FULL) v = 2 * FULL - v; }
          else if (v > FULL) v = FULL;
          if (d) { int32_t v2 = least(sum2 < 0 ? -sum2 : sum2, FULL); v = (v >> 4) * (v2 >> 4) / (FULL >> 8); }
          i++;
          // Long runs that are empty or full go straight on.
          if (!d && (v < 64 || v >= FULL - 128)) {
            int j = i;
            while (j < w && !c[j]) j++;
            if (j - i > 6) {
              if (n) row(x + from, y + r, n, line, s);
              n = 0;
              if (v >= 64) row(x + i - 1, y + r, j - i + 1, nullptr, s);
              i = j;
              continue;
            }
          }
          if (!n) from = i - 1;
          line[n++] = uint8_t(least<int32_t>(255, v >> SHIFT));
          if (n == 64) { row(x + from, y + r, n, line, s); n = 0; }
        }
        if (n) row(x + from, y + r, n, line, s);
      }
    }
    x += w;
  }
}

void Canvas::run(const Outline& a, const Outline* b, const Rect* box, const Paint& p, Rule rule) {
  Rect area = shown();
  if (area.empty()) return;
  if (box && !s_.moved) area = area.both(*box);
  else {
    BoundsPen find;
    find.set(s_.moved ? &s_.m : nullptr);
    a.trace(find);
    area = area.both(find.box());
  }
  if (!area.empty()) cover(a, b, area, Shader(p, s_), rule, nullptr);
}

void Canvas::along(const Outline& o, Fix thick, const Paint& p, Cap cap, uint8_t from, uint8_t to, Fix on, Fix off) {
  Rect area = shown();
  if (area.empty() || to <= from) return;
  int32_t w = s_.moved ? mul16(int32_t(root(uint32_t(mul16(s_.m.a, s_.m.a) / 4) + uint32_t(mul16(s_.m.b, s_.m.b) / 4)) * 512), thick.v) : thick.v;
  BoundsPen find;
  find.set(s_.moved ? &s_.m : nullptr);
  o.trace(find);
  area = area.both(find.box().grown(int(w >> 9) + 2));
  if (area.empty()) return;
  LinePen pen(nullptr, w, cap);
  pen.dash(on, off);
  if (from > 0 || to < 255) {
    LengthPen size;
    size.set(s_.moved ? &s_.m : nullptr);
    o.trace(size);
    size.finish();
    pen.trim(int32_t(int64_t(size.length) * from / 255), int32_t(int64_t(size.length) * to / 255));
  }
  cover(o, nullptr, area, Shader(p, s_), Rule::Solid, &pen);
}

/* ---- shapes ---- */
void Canvas::fill(const Paint& p) { Rect r = shown(); block(r.x, r.y, r.w, r.h, Shader(p, s_)); }

void Canvas::rect(Fix x, Fix y, Fix w, Fix h, Fix r, const Paint& p) {
  if (w.v <= 0 || h.v <= 0) return;
  if (r.v <= 0 && s_.m.plain() && !((x.v + s_.m.e.v) & 255) && !((y.v + s_.m.f.v) & 255) && !(w.v & 255) && !(h.v & 255))
    return block((x + s_.m.e).floor(), (y + s_.m.f).floor(), w.floor(), h.floor(), Shader(p, s_));
  path([&](Pen& q) { q.rect(x, y, w, h, r); }, p);
}
void Canvas::rect(Fix x, Fix y, Fix w, Fix h, Fix tl, Fix tr, Fix br, Fix bl, const Paint& p) {
  const Fix r[4] = {tl, tr, br, bl};
  path([&](Pen& q) { q.rect(x, y, w, h, r); }, p);
}
void Canvas::frame(Fix x, Fix y, Fix w, Fix h, Fix r, Fix t, const Paint& p) {
  if (w.v <= 0 || h.v <= 0) return;
  bool open = w.v > 2 * t.v && h.v > 2 * t.v;
  path([&](Pen& q) {
    q.rect(x, y, w, h, r);
    if (open) q.rect(x + t, y + t, w - t - t, h - t - t, r - t, true);
  }, p);
}
void Canvas::circle(Fix cx, Fix cy, Fix r, const Paint& p) { if (r.v > 0) path([&](Pen& q) { q.circle(cx, cy, r); }, p); }
void Canvas::ring(Fix cx, Fix cy, Fix r, Fix t, const Paint& p) {
  if (r.v > 0) path([&](Pen& q) { q.circle(cx, cy, r); if (r.v > t.v) q.circle(cx, cy, r - t, true); }, p);
}
void Canvas::ellipse(Fix cx, Fix cy, Fix rx, Fix ry, const Paint& p) {
  if (rx.v <= 0 || ry.v <= 0) return;
  State s = save();
  transform(Matrix(65536, 0, 0, int32_t(int64_t(ry.v) * 65536 / rx.v), 0, Fix::raw(cy.v - int32_t(int64_t(cy.v) * ry.v / rx.v))));
  circle(cx, cy, rx, p);
  restore(s);
}
void Canvas::arc(Fix cx, Fix cy, Fix r, Fix t, Fix from, Fix to, const Paint& p, Cap cap) {
  if (to.v < from.v) swap(from, to);
  if (r.v <= 0) return;
  t = least(t, r);
  if (to.v - from.v >= 360L * 256L) return ring(cx, cy, r, t, p);
  Fix mid = Fix::raw(r.v - t.v / 2), half = Fix::raw(t.v / 2);
  path([&](Pen& q) {
    q.arc(cx, cy, r, from, to);
    if (cap == Cap::Round) q.arc(Fix::raw(cx.v + mul16(cosine(to), mid.v)), Fix::raw(cy.v + mul16(sine(to), mid.v)), half, to, to + 180);
    q.arc(cx, cy, r - t, to, from);
    if (cap == Cap::Round) q.arc(Fix::raw(cx.v + mul16(cosine(from), mid.v)), Fix::raw(cy.v + mul16(sine(from), mid.v)), half, from + 180, from + 360);
    q.close();
  }, p);
}
void Canvas::slice(Fix cx, Fix cy, Fix r, Fix from, Fix to, const Paint& p) { path([&](Pen& q) { q.move(cx, cy); q.arc(cx, cy, r, from, to); q.close(); }, p); }
void Canvas::triangle(Fix x0, Fix y0, Fix x1, Fix y1, Fix x2, Fix y2, const Paint& p) { path([&](Pen& q) { q.move(x0, y0); q.line(x1, y1); q.line(x2, y2); q.close(); }, p); }
void Canvas::line(Fix x0, Fix y0, Fix x1, Fix y1, Fix t, const Paint& p, Cap cap) {
  // Straight lines on whole pixels stay sharp.
  if (cap == Cap::Flat && s_.m.plain() && (x0 == x1 || y0 == y1)) {
    if (x0 == x1) return rect(x0 - Fix::raw(t.v / 2), least(y0, y1), t, Fix::raw(size(y1.v - y0.v)), 0, p);
    return rect(least(x0, x1), y0 - Fix::raw(t.v / 2), Fix::raw(size(x1.v - x0.v)), t, 0, p);
  }
  stroke([&](Pen& q) { q.move(x0, y0); q.line(x1, y1); }, t, p, cap);
}
void Canvas::star(Fix cx, Fix cy, Fix outer, Fix inner, int points, const Paint& p, Fix turn) {
  path([&](Pen& q) {
    for (int i = 0; i < 2 * points; i++) {
      Fix a = Fix::raw(turn.v - 90 * 256L + int32_t(i) * 180 * 256L / points), r = i & 1 ? inner : outer;
      Fix x = Fix::raw(cx.v + mul16(cosine(a), r.v)), y = Fix::raw(cy.v + mul16(sine(a), r.v));
      if (i) q.line(x, y); else q.move(x, y);
    }
    q.close();
  }, p);
}
bool Canvas::svg(const char* data, Fix x, Fix y, float scale, const Paint& p, Fix thick) {
  State s = save();
  move(x, y);
  transform(Matrix::scale(scale, scale));
  bool ok = true;
  auto trace = [&](Pen& q) { ok = q.svg(data) && ok; };
  if (thick.v > 0) stroke(trace, thick, p); else path(trace, p);
  restore(s);
  return ok;
}

/* ---- light and depth ---- */
// How strong a blurred edge is, from 'blur' outside to 'blur' inside it. t runs from 0 to 256.
static uint8_t soft(int32_t t) {
  if (t <= 0) return 0;
  if (t >= 256) return 255;
  // A smooth curve close to a real blur: 6t^5 - 15t^4 + 10t^3
  int32_t cube = (t * t * t) >> 16;
  return uint8_t(least<int32_t>(255, cube * ((t * (6 * t - 3840) >> 8) + 2560) >> 8));
}

template <class F> static void field(Canvas& c, const Rect& area, const Canvas::Shader& s, const F& strength) {
  uint8_t line[64];
  for (int y = area.y; y < area.bottom(); y++) {
    for (int x = area.x; x < area.right();) {
      int n = least(64, area.right() - x);
      uint8_t any = 0;
      for (int i = 0; i < n; i++) any |= line[i] = strength(x + i, y);
      if (any) c.row(x, y, n, line, s);
      x += n;
    }
  }
}

// How much larger things become.
static Fix growth(const Matrix& m) {
  if (m.plain()) return 1;
  int32_t a = m.a >> 8, b = m.b >> 8;
  return Fix::raw(int32_t(root(uint32_t(a * a) + uint32_t(b * b))));
}
// How far a point is from the edge of a rounded box, in steps of 1/16 of a pixel. Inside is below zero.
struct BoxDistance {
  int32_t cx, cy, hw, hh, r;
  BoxDistance(const Matrix& m, Fix x, Fix y, Fix w, Fix h, Fix rr) {
    Fix k = growth(m), W = w * k, H = h * k;
    r = most<int32_t>(0, least((rr * k).v, least(W.v, H.v) / 2)) >> 4;
    cx = (m.x(x.v + w.v / 2, y.v + h.v / 2) - 128) >> 4; cy = (m.y(x.v + w.v / 2, y.v + h.v / 2) - 128) >> 4; hw = (W.v >> 5) - r; hh = (H.v >> 5) - r;
  }
  int32_t operator()(int x, int y) const {
    int32_t qx = x * 16L - cx, qy = y * 16L - cy;
    qx = (qx < 0 ? -qx : qx) - hw; qy = (qy < 0 ? -qy : qy) - hh;
    if (qx <= 0) return (qy <= 0 ? most(qx, qy) : qy) - r;
    return (qy <= 0 ? qx : int32_t(root(uint32_t(qx * qx) + uint32_t(qy * qy)))) - r;
  }
};

void Canvas::shadow(Fix x, Fix y, Fix w, Fix h, Fix r, Fix blur, const Paint& p) {
  int g = blur.ceil() + 1;
  Rect area = place(Rect(x.floor() - g, y.floor() - g, w.ceil() + 2 * g + 1, h.ceil() + 2 * g + 1)).both(shown());
  if (area.empty() || bits_) return;
  // A blurred corner is rounder than the box it belongs to.
  BoxDistance d(s_.m, x, y, w, h, r + Fix::raw(blur.v / 2));
  blur = blur * growth(s_.m);
  int32_t b = most<int32_t>(1, blur.v >> 4), k = 65536 / (2 * b);
  field(*this, area, Shader(p, s_), [&](int px, int py) { return soft((within(b - d(px, py), int32_t(0), 2 * b) * k) >> 8); });
}

// Light fades quickly at first and then slowly.
static uint8_t halo(int32_t away, int32_t k) {
  int32_t t = 256 - ((away * k) >> 8);
  return t <= 0 ? 0 : uint8_t(least<int32_t>(255, (t * t >> 8) * (t + 64) / 320));
}
void Canvas::glow(Fix x, Fix y, Fix w, Fix h, Fix r, Fix blur, const Paint& p) {
  int g = blur.ceil() + 1;
  Rect area = place(Rect(x.floor() - g, y.floor() - g, w.ceil() + 2 * g + 1, h.ceil() + 2 * g + 1)).both(shown());
  if (area.empty() || bits_) return;
  BoxDistance d(s_.m, x, y, w, h, r);
  blur = blur * growth(s_.m);
  int32_t k = 65536 / most<int32_t>(1, blur.v >> 4);
  field(*this, area, Shader(p, s_), [&](int px, int py) { int32_t e = d(px, py); return halo(e < 0 ? -e : e, k); });
}
void Canvas::glowArc(Fix cx, Fix cy, Fix r, Fix t, Fix from, Fix to, Fix blur, const Paint& p) {
  if (bits_) return;
  if (to.v < from.v) swap(from, to);
  Fix x = Fix::raw(s_.m.x(cx.v, cy.v)), y = Fix::raw(s_.m.y(cx.v, cy.v));
  if (!s_.m.plain()) {
    // The arc turns and grows with everything else.
    Fix k = growth(s_.m), more = Fix::raw(int32_t(bearing(s_.m.a >> 8, s_.m.b >> 8)) * 45 / 32);
    r = r * k; t = t * k; blur = blur * k; from += more; to += more;
  }
  int g = r.ceil() + blur.ceil() + 1;
  Rect area = Rect(x.floor() - g, y.floor() - g, 2 * g + 1, 2 * g + 1).both(shown());
  if (area.empty()) return;
  int32_t mid = (r.v - t.v / 2) >> 4, half = t.v >> 5, ox = (x.v - 128) >> 4, oy = (y.v - 128) >> 4, k = 65536 / most<int32_t>(1, blur.v >> 4), out = mid + half + (blur.v >> 4), in = mid - half - (blur.v >> 4);
  uint32_t turn = uint32_t(most<int32_t>(0, least<int32_t>(to.v - from.v, 360L * 256L))) * 32 / 45;
  uint16_t start = uint16_t(int64_t(from.v) * 32 / 45);
  int32_t ax = mul16(cosine(from), mid), ay = mul16(sine(from), mid), bx = mul16(cosine(to), mid), by = mul16(sine(to), mid);
  field(*this, area, Shader(p, s_), [&](int px, int py) -> uint8_t {
    int32_t dx = px * 16L - ox, dy = py * 16L - oy, l = int32_t(root(uint32_t(dx * dx) + uint32_t(dy * dy))), e;
    if (l > out || l < in) return 0;
    if (turn >= 65535 || uint16_t(bearing(dx, dy) - start) <= turn) e = size(l - mid);
    else {
      int32_t e0 = int32_t(root(uint32_t((dx - ax) * (dx - ax)) + uint32_t((dy - ay) * (dy - ay)))), e1 = int32_t(root(uint32_t((dx - bx) * (dx - bx)) + uint32_t((dy - by) * (dy - by))));
      e = least(e0, e1);
    }
    return halo(most<int32_t>(0, e - half), k);
  });
}

/* ---- placing and layers ---- */
void Canvas::clip(const Rect& r) { s_.clip = s_.clip.both(s_.m.plain() ? r.moved(s_.m.e.nearest(), s_.m.f.nearest()) : place(r)); }
Rect Canvas::place(const Rect& r) const {
  BoundsPen q;
  q.set(&s_.m);
  q.rect(r.x, r.y, r.w, r.h);
  return q.box();
}
bool Canvas::sees(const Rect& r) const { return (s_.m.plain() ? r.moved(s_.m.e.floor(), s_.m.f.floor()).grown(1) : place(r)).meets(shown()); }
void Canvas::transform(const Matrix& m) {
  s_.m = s_.m * m;
  s_.moved = !s_.m.plain() || s_.m.e.v || s_.m.f.v;
}

bool Canvas::layer() {
  size_t n = size_t(band_.w) * band_.h;
  if (!px_ || !spare_ || n * (deep_ + 1u) > spareSize_) { missed_++; return false; }
  memcpy(spare_ + n * deep_, px_, n * 2);
  deep_++;
  return true;
}
void Canvas::flatten(uint8_t alpha) {
  if (missed_) { missed_--; return; }
  if (!deep_) return;
  alpha = uint8_t(uint16_t(alpha) * s_.alpha / 255);
  if (alpha < 252) {
    size_t n = size_t(band_.w) * band_.h;
    const uint16_t* under = spare_ + n * (deep_ - 1);
    uint32_t a = uint32_t(alpha + 4) >> 3;
    for (size_t i = 0; i < n; i++) if (px_[i] != under[i]) px_[i] = lay(under[i], px_[i], a);
  }
  deep_--;
}
void Canvas::flatten(uint8_t alpha, Fix x, Fix y, Fix w, Fix h, Fix r) {
  if (!missed_ && deep_) {
    Rect b = shown();
    State s = save();
    Fix bx = b.x - s_.m.e, by = b.y - s_.m.f;
    s_.alpha = 255;
    path([&](Pen& q) { q.rect(bx - 1, by - 1, b.w + 2, b.h + 2); q.rect(x, y, w, h, r, true); }, behind());
    restore(s);
  }
  flatten(alpha);
}

}  // namespace epx
