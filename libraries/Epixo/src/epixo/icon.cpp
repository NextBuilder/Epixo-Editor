#include "canvas.h"
#include "font.h"

namespace epx {

struct IconOutline : Outline {
  const uint8_t* p;
  void trace(Pen& pen) const override { follow(p, pen, [](int32_t& x, int32_t& y) { x *= 128; y *= 128; }); }
};
void Canvas::icon(const Icon& i, Fix x, Fix y, Fix size, const Paint& p, Fix turn) {
  if (!i.data || !sees(Rect(x.floor() - 1, y.floor() - 1, size.ceil() + 2, size.ceil() + 2).grown(turn.v ? size.ceil() / 4 : 0))) return;
  IconOutline o;
  o.p = i.data + 1;
  // Gradients keep the place they were given, so the paint moves the other way.
  State s = save();
  Matrix m(size.v, 0, 0, size.v, x, y);  // 256 units are as wide as the icon
  if (turn.v) { Fix c = Fix::raw(size.v / 2); m = Matrix::turn(turn, x + c, y + c) * m; }
  Shader sh(p, s);
  transform(m);
  BoundsPen find;
  find.set(&s_.m);
  o.trace(find);
  Rect area = shown().both(find.box());
  if (!area.empty()) cover(o, nullptr, area, sh, Rule::Solid, nullptr);
  restore(s);
}

/* ---- movements for any icon ---- */
static int32_t swell(uint16_t t) { return (65536 - cosine(Fix::raw(int32_t(t) * 45 / 32))) / 2; }  // 0 to 65536 and back
static int32_t wave(uint16_t t, int32_t rounds = 1) { return sine(Fix::raw(int32_t(t) * rounds % 65536 * 45 / 32)); }
static int32_t part(uint16_t t, int32_t from, int32_t to) {  // eases from 0 to 65536 between two moments
  if (t <= from) return 0;
  if (t >= to) return 65536;
  int32_t u = int32_t((int64_t(t - from) << 16) / (to - from));
  return mul16(mul16(u, u), 3 * 65536 - 2 * u);
}
static constexpr int32_t AT(int percent) { return percent * 65536L / 100; }

void Canvas::icon(const Icon& i, Motion motion, uint16_t t, Fix x, Fix y, Fix size, const Paint& p) {
  // One unit is 1/256 of the icon.
  int32_t dx = 0, dy = 0, kx = 65536, ky = 65536, alpha = 65536, turn = 0;
  Fix px = 128, py = 128;
  bool reveal = false;
  switch (motion) {
    case Motion::Spin: turn = int32_t(t) * 45 / 32; break;
    case Motion::SpinBack: turn = -int32_t(t) * 45 / 32; break;
    case Motion::Tick: turn = (int32_t(t >> 14) * 65536 + part(uint16_t(t << 2), AT(50), 65535)) / 4 * 45 / 32; break;
    case Motion::Pulse: kx = ky = 53740 + mul16(11796, swell(t)); break;
    case Motion::Beat: {
      int32_t a = t < AT(22) ? sine(Fix::raw(int32_t(int64_t(t) * 180 * 256L / AT(22)))) : 0, b = t > AT(28) && t < AT(50) ? sine(Fix::raw(int32_t(int64_t(t - AT(28)) * 180 * 256L / AT(22)))) : 0;
      kx = ky = 53740 + mul16(11796, a + mul16(45875, b));
      break;
    }
    case Motion::Bounce: dy = 26 * 65536 - 60 * sine(Fix::raw(int32_t(t) * 45 / 64)); kx = ky = 51118; break;
    case Motion::Float: dy = 14 * wave(t); kx = ky = 56361; break;
    case Motion::Shake: if (t < AT(60)) dx = mul16(16 * 65536, mul16(sine(Fix::raw(int32_t(int64_t(t) * 1080 * 256L / AT(60)))), 65536 - int32_t(int64_t(t) * 65536 / AT(60)))); kx = ky = 56361; break;
    case Motion::Swing: turn = wave(t) * 20 / 256; py = 20; kx = ky = 55050; break;
    case Motion::Wiggle: if (t < AT(60)) turn = mul16(14 * 256L, mul16(sine(Fix::raw(int32_t(int64_t(t) * 1080 * 256L / AT(60)))), 65536 - int32_t(int64_t(t) * 65536 / AT(60)))); kx = ky = 57672; break;
    case Motion::Nod: dx = 18 * swell(t); kx = ky = 56361; px = 118; break;
    case Motion::Fade: alpha = 9830 + mul16(55706, swell(uint16_t(t + 32768))); break;
    case Motion::Blink: alpha = t < 32768 ? 65536 : 0; break;
    case Motion::Flip: kx = cosine(Fix::raw(int32_t(t) * 45 / 32)); if ((kx < 0 ? -kx : kx) < 700) kx = 700; break;
    case Motion::Celebrate: if (t > AT(20) && t < AT(80)) turn = 8 * sine(Fix::raw(int32_t(int64_t(t - AT(20)) * 1080 * 256L / AT(60)))) / 256; kx = ky = 52429 + mul16(13107, part(t, 0, AT(20)) - part(t, AT(80), 65535)); break;
    case Motion::Rise: dy = 90 * (65536 - 2 * int32_t(t)); kx = ky = 52429; alpha = sine(Fix::raw(int32_t(t) * 45 / 64)); break;
    case Motion::Fall: dy = -90 * (65536 - 2 * int32_t(t)); kx = ky = 52429; alpha = sine(Fix::raw(int32_t(t) * 45 / 64)); break;
    case Motion::Pass: dx = 260 * (t < 32768 ? part(uint16_t(t * 2), 0, 65535) : part(uint16_t(t * 2), 0, 65535) - 65536); break;
    case Motion::Reveal: reveal = true; break;
    case Motion::Pop: {
      int32_t k = t < AT(30) ? mul16(72090, part(t, 0, AT(30))) : t < AT(42) ? 72090 - mul16(6554, part(t, AT(30), AT(42))) : 65536 - part(t, AT(88), 65535);
      kx = ky = most<int32_t>(700, mul16(58982, k));
      break;
    }
    default: break;
  }
  State s = save();
  Rect box(x.floor(), y.floor(), size.ceil() + 1, size.ceil() + 1);
  if (motion == Motion::Pass || motion == Motion::Rise || motion == Motion::Fall) clip(box);
  Matrix m = Matrix::move(x, y) * Matrix(size.v, 0, 0, size.v, 0, 0) * Matrix::move(Fix::raw(dx >> 8) + px, Fix::raw(dy >> 8) + py) * Matrix::turn(Fix::raw(turn)) * Matrix(kx, 0, 0, ky, 0, 0) * Matrix::move(-px, -py);
  auto draw = [&](uint8_t a) {
    State at = save();
    Shader sh(p.fade(a), at);
    transform(m);
    IconOutline o;
    o.p = i.data + 1;
    BoundsPen find;
    find.set(&s_.m);
    o.trace(find);
    Rect area = shown().both(find.box());
    if (!area.empty()) cover(o, nullptr, area, sh, Rule::Solid, nullptr);
    restore(at);
  };
  if (reveal) {
    int32_t up = mul16(part(t, 0, AT(75)), size.v);
    int cut = (y.v + size.v - up + 128) >> 8;
    clip(Rect(box.x, box.y, box.w, cut - box.y));
    draw(46);
    restore(s);
    clip(Rect(box.x, cut, box.w, box.bottom() - cut));
    draw(255);
  } else draw(uint8_t(least<int32_t>(255, alpha >> 8)));
  restore(s);
}

/* ---- drawings that move ---- */
namespace {

const int SAMPLES = 33;

struct Moment { int at; int32_t part; };  // between which two samples, and how far from 0 to 65536

// One number: written once, or as 33 samples that are blended. A sample can be marked as a jump.
int32_t track(Reader& r, const Moment& m) {
  int32_t v = r.whole();
  bool moves = v & 1;
  v >>= 1;
  if (!moves) return v;
  int32_t was = v, res = v;
  for (int i = 1; i < SAMPLES; i++) {
    uint32_t d = r.num(), z = d >> 1;
    int32_t next = was + (z & 1 ? -int32_t(z >> 1) - 1 : int32_t(z >> 1));
    if (i == m.at + 1) res = d & 1 ? was : was + mul16(next - was, m.part);
    was = next;
  }
  return res;
}

struct Loops : Outline {
  Reader r;
  uint8_t kind;  // 1: a fixed outline, moved as a whole. 2: every point moves
  bool closed;
  bool placed;
  Matrix m;
  Moment t;
  void trace(Pen& pen) const override {
    if (kind == 1) {
      follow(r.p, pen, [this](int32_t& x, int32_t& y) { x *= 16; y *= 16; if (placed) { int32_t a = m.x(x, y), b = m.y(x, y); x = a; y = b; } }, closed);
      return;
    }
    Reader q = r;
    for (int l = rom8(q.p++); l > 0; l--) {
      int n = int(q.num());
      Fix cx, cy, sx, sy;
      bool bend = false;
      for (int i = 0; i < n; i++) {
        bool on = rom8(q.p++);
        Fix x = Fix::raw(track(q, t) * 16), y = Fix::raw(track(q, t) * 16);
        if (!i) { pen.move(x, y); sx = x; sy = y; }
        else if (on) { if (bend) pen.quad(cx, cy, x, y); else pen.line(x, y); bend = false; }
        else { if (bend) pen.quad(cx, cy, Fix::raw((cx.v + x.v) / 2), Fix::raw((cy.v + y.v) / 2)); cx = x; cy = y; bend = true; }
      }
      if (bend) pen.quad(cx, cy, sx, sy);
      if (closed) pen.close(); else pen.finish();
    }
  }
  void skip(Reader& q) const {
    if (kind == 1) { while (uint32_t n = q.num()) while (n--) { q.num(); q.num(); } return; }
    for (int l = rom8(q.p++); l > 0; l--) for (uint32_t n = q.num(); n; n--) { q.p++; track(q, t); track(q, t); }
  }
};

}  // namespace

void Canvas::icon(const MovingIcon& i, Fix x, Fix y, Fix size, uint16_t time, Color ink, Color accent) {
  if (!i.data || !sees(Rect(x.floor() - 1, y.floor() - 1, size.ceil() + 3, size.ceil() + 3))) return;
  State s = save();
  Moment t;
  t.at = int(uint32_t(time) * (SAMPLES - 1) >> 16);
  t.part = int32_t(uint32_t(time) * (SAMPLES - 1) & 65535);
  transform(Matrix(size.v, 0, 0, size.v, x, y));
  bool cuts = layer();  // parts of the drawing can clear room around themselves
  Reader r{i.data + 4};
  // Lines thinner than six pixels take a whole number of pixels, so small icons stay crisp.
  auto thick = [&](int32_t w) { int32_t q = mul16(w * 256L, size.v); if (q < 6 * 256L) q = most<int32_t>(256, (q + 153) & ~255); return Fix::raw(int32_t((int64_t(q) << 16) / size.v)); };
  Matrix last;
  for (int n = rom8(r.p++); n > 0; n--) {
    uint8_t op = rom8(r.p++), has = rom8(r.p++), w = rom8(r.p++);
    int32_t alpha = within<int32_t>(track(r, t), 0, 255);
    if (has & 4) {
      int32_t v[6];
      for (int k = 0; k < 6; k++) v[k] = track(r, t);
      last = Matrix(v[0] * 64, v[1] * 64, v[2] * 64, v[3] * 64, Fix::raw(v[4] * 16), Fix::raw(v[5] * 16));
    }
    int32_t v[5] = {0, 0, 0, 0, 0};
    if (has & 16) { int c = rom8(r.p++); for (int k = 0; k < c; k++) { int32_t q = track(r, t); if (k < 5) v[k] = q; } }
    Loops a, b;
    a.kind = has & 3; a.closed = op & 32; a.placed = has & 12; a.m = last; a.t = t; a.r = r;
    if (a.kind) a.skip(r);
    if (has & 32) { b.kind = 2; b.closed = true; b.placed = false; b.t = t; b.r = r; b.skip(r); }
    op &= 31;
    Paint p = Paint(op & 16 ? accent : ink).fade(uint8_t(alpha));
    op &= 15;
    if (op == 7 || op == 8) { if (!cuts) continue; p = behind().fade(uint8_t(alpha)); }
    if (alpha < 2) continue;
    Fix f[5];
    for (int k = 0; k < 5; k++) f[k] = Fix::raw(v[k] * 16);
    switch (op) {
      case 0: along(a, thick(w), p, Cap::Round, uint8_t(has & 16 ? within<int32_t>(v[0], 0, 255) : 0), uint8_t(has & 16 ? within<int32_t>(v[1], 0, 255) : 255)); break;
      case 1: fill(a, p); break;
      case 2: arc(f[0], f[1], f[2] + Fix::raw(thick(w).v / 2), thick(w), f[3], f[4], p); break;
      case 3: circle(f[0], f[1], f[2], p); break;
      case 4: rect(f[0], f[1], f[2], f[3], f[4], p); break;
      case 5: { Fix h = Fix::raw(thick(12).v / 2); frame(f[0] - h, f[1] - h, f[2] + h + h, f[3] + h + h, f[4] + h, h + h, p); break; }
      case 6: both(a, b, p); break;
      case 7: if (a.kind) fill(a, p); else rect(f[0], f[1], f[2], f[3], f[4], p); break;
      case 8: along(a, w, p); break;
      default: break;
    }
  }
  flatten();
  restore(s);
}

}  // namespace epx
