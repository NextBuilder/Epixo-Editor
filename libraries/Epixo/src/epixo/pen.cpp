#include "pen.h"

namespace epx {

// The length of a line, at any size.
static int32_t span(int32_t dx, int32_t dy) {
  uint32_t a = uint32_t(size(dx)), b = uint32_t(size(dy)), m = most(a, b);
  if (!m) return 0;
  int up = 0, down = 0;
  while (m >= 32768) { m >>= 1; down++; }
  while (m < 16384) { m <<= 1; up++; }
  a = (a >> down) << up; b = (b >> down) << up;
  return int32_t(((root(a * a + b * b) << down) + ((1UL << up) >> 1)) >> up);
}
// Makes (dx, dy) as long as 'to'.
static void stretch(int32_t& dx, int32_t& dy, int32_t to) {
  uint32_t m = uint32_t(most(size(dx), size(dy)));
  if (!m) return;
  while (m >= 32768) { m >>= 1; dx /= 2; dy /= 2; }
  while (m < 16384) { m <<= 1; dx *= 2; dy *= 2; }
  int32_t l = int32_t(root(uint32_t(dx * dx) + uint32_t(dy * dy)));
  dx = dx * 4 / ((l + 128) >> 8 ? (l + 128) >> 8 : 1);  // now 1024 long
  dy = dy * 4 / ((l + 128) >> 8 ? (l + 128) >> 8 : 1);
  dx = (dx * to + 512) >> 10;
  dy = (dy * to + 512) >> 10;
}

void Pen::moveTo(int32_t x, int32_t y) {
  finish();
  x_ = sx_ = x; y_ = sy_ = y;
  open_ = true;
  begin(x, y);
}
void Pen::lineTo(int32_t x, int32_t y) {
  if (!open_) moveTo(x_, y_);
  if (x == x_ && y == y_) return;
  int32_t ox = x_, oy = y_;
  x_ = x; y_ = y;
  piece(ox, oy, x, y);
}
void Pen::quadTo(int32_t cx, int32_t cy, int32_t x, int32_t y) {
  int32_t off = (size(x_ - 2 * cx + x) + size(y_ - 2 * cy + y)) >> 2;
  uint8_t deep = 0;
  while (off > 24 && deep < 6) { off >>= 2; deep++; }
  bend(x_, y_, cx, cy, x, y, deep);
}
void Pen::bend(int32_t x0, int32_t y0, int32_t cx, int32_t cy, int32_t x1, int32_t y1, uint8_t deep) {
  if (!deep) return lineTo(x1, y1);
  int32_t ax = (x0 + cx) >> 1, ay = (y0 + cy) >> 1, bx = (cx + x1) >> 1, by = (cy + y1) >> 1, mx = (ax + bx) >> 1, my = (ay + by) >> 1;
  bend(x0, y0, ax, ay, mx, my, uint8_t(deep - 1));
  bend(mx, my, bx, by, x1, y1, uint8_t(deep - 1));
}
void Pen::curve(int32_t x0, int32_t y0, int32_t ax, int32_t ay, int32_t bx, int32_t by, int32_t x1, int32_t y1, uint8_t deep) {
  if (!deep) return lineTo(x1, y1);
  int32_t px = (x0 + ax) >> 1, py = (y0 + ay) >> 1, qx = (ax + bx) >> 1, qy = (ay + by) >> 1, rx = (bx + x1) >> 1, ry = (by + y1) >> 1;
  int32_t sx = (px + qx) >> 1, sy = (py + qy) >> 1, tx = (qx + rx) >> 1, ty = (qy + ry) >> 1, mx = (sx + tx) >> 1, my = (sy + ty) >> 1;
  curve(x0, y0, px, py, sx, sy, mx, my, uint8_t(deep - 1));
  curve(mx, my, tx, ty, rx, ry, x1, y1, uint8_t(deep - 1));
}

void Pen::move(Fix x, Fix y) { place(x, y); moveTo(x.v, y.v); }
void Pen::line(Fix x, Fix y) { place(x, y); lineTo(x.v, y.v); }
void Pen::quad(Fix cx, Fix cy, Fix x, Fix y) { place(cx, cy); place(x, y); quadTo(cx.v, cy.v, x.v, y.v); }
void Pen::cubic(Fix ax, Fix ay, Fix bx, Fix by, Fix x, Fix y) {
  place(ax, ay); place(bx, by); place(x, y);
  int32_t off = most(size(x_ - 2 * ax.v + bx.v) + size(y_ - 2 * ay.v + by.v), size(ax.v - 2 * bx.v + x.v) + size(ay.v - 2 * by.v + y.v));
  uint8_t deep = 0;
  while (off > 32 && deep < 6) { off >>= 2; deep++; }
  curve(x_, y_, ax.v, ay.v, bx.v, by.v, x.v, y.v, deep);
}
void Pen::arc(Fix cx, Fix cy, Fix r, Fix from, Fix to) {
  int32_t turn = to.v - from.v, big = r.v;
  if (m_) big = most(big, most(size(mul16(m_->a, r.v)) + size(mul16(m_->c, r.v)), size(mul16(m_->b, r.v)) + size(mul16(m_->d, r.v))));
  // Enough straight pieces to stay within a twelfth of a pixel of the circle. They always meet at the same angles, so an arc
  // that grows keeps every pixel of the part it already had.
  const int32_t all = 360 * 256L, n = int32_t(root(uint32_t(big) * 6)) / 4 + 6;
  auto point = [&](int32_t v, bool first) {
    Fix a = Fix::raw(v), x = Fix::raw(cx.v + mul16(cosine(a), r.v)), y = Fix::raw(cy.v + mul16(sine(a), r.v));
    if (first && !open_) move(x, y); else line(x, y);
  };
  point(from.v, true);
  int32_t i = int32_t(int64_t(from.v) * n / all);
  if (turn > 0) { for (i--; i * all / n <= from.v; i++) {} for (; i * all / n < to.v; i++) point(i * all / n, false); }
  else { for (i++; i * all / n >= from.v; i--) {} for (; i * all / n > to.v; i--) point(i * all / n, false); }
  point(to.v, false);
}
void Pen::close() {
  if (!open_) return;
  open_ = false;
  end(true);
  x_ = sx_; y_ = sy_;
}
void Pen::circle(Fix cx, Fix cy, Fix r, bool backwards) {
  finish();
  if (backwards) arc(cx, cy, r, 360, 0); else arc(cx, cy, r, 0, 360);
  close();
}
void Pen::rect(Fix x, Fix y, Fix w, Fix h, Fix r, bool backwards) {
  r = most(Fix(0), least(r, Fix::raw(least(w.v, h.v) / 2)));
  finish();
  if (backwards) {
    if (r.v <= 0) { move(x, y); line(x, y + h); line(x + w, y + h); line(x + w, y); }
    else { arc(x + r, y + r, r, 270, 180); arc(x + r, y + h - r, r, 180, 90); arc(x + w - r, y + h - r, r, 90, 0); arc(x + w - r, y + r, r, 0, -90); }
    return close();
  }
  Fix same[4] = {r, r, r, r};
  rect(x, y, w, h, same);
}
// Corners start at the top left and go round with the clock.
void Pen::rect(Fix x, Fix y, Fix w, Fix h, const Fix r[4]) {
  finish();
  for (int i = 0; i < 4; i++) {
    Fix cx = i == 1 || i == 2 ? x + w - r[i] : x + r[i], cy = i > 1 ? y + h - r[i] : y + r[i];
    if (r[i].v > 0) arc(cx, cy, r[i], 180 + 90 * i, 270 + 90 * i);
    else if (open_) line(cx, cy); else move(cx, cy);
  }
  close();
}

static int32_t number(const char*& p, bool& ok) {
  while (*p == ' ' || *p == ',' || *p == '\n' || *p == '\t' || *p == '\r') p++;
  bool minus = *p == '-', any = false;
  if (*p == '-' || *p == '+') p++;
  int32_t v = 0, part = 0, of = 1;
  while (*p >= '0' && *p <= '9') { v = v * 10 + (*p++ - '0'); any = true; }
  if (*p == '.') { p++; while (*p >= '0' && *p <= '9') { if (of < 10000) { part = part * 10 + (*p - '0'); of *= 10; } p++; any = true; } }
  if (!any) ok = false;
  v = v * 256L + (part * 256L + of / 2) / of;
  return minus ? -v : v;
}
static bool flag(const char*& p) { while (*p == ' ' || *p == ',') p++; return *p && *p++ == '1'; }

bool Pen::svg(const char* p) {
  char c = 0;
  Fix x, y, sx, sy, kx, ky;
  char last = 0;
  bool ok = true;
  while (true) {
    while (*p == ' ' || *p == ',' || *p == '\n' || *p == '\t' || *p == '\r') p++;
    if (!*p) break;
    if ((*p >= 'A' && *p <= 'Z') || (*p >= 'a' && *p <= 'z')) c = *p++;
    else if (!c || c == 'Z' || c == 'z') return false;
    bool rel = c >= 'a';
    char C = rel ? char(c - 32) : c;
    Fix ox = rel ? x : Fix(0), oy = rel ? y : Fix(0);
    auto n = [&]() { return Fix::raw(number(p, ok)); };
    if (C == 'Z') { close(); x = sx; y = sy; }
    else if (C == 'M') { x = ox + n(); y = oy + n(); sx = x; sy = y; move(x, y); c = rel ? 'l' : 'L'; }
    else if (C == 'L') { x = ox + n(); y = oy + n(); line(x, y); }
    else if (C == 'H') { x = ox + n(); line(x, y); }
    else if (C == 'V') { y = oy + n(); line(x, y); }
    else if (C == 'C' || C == 'S') {
      Fix ax = last == 'C' || last == 'S' ? x + x - kx : x, ay = last == 'C' || last == 'S' ? y + y - ky : y;
      if (C == 'C') { ax = ox + n(); ay = oy + n(); }
      kx = ox + n(); ky = oy + n(); x = ox + n(); y = oy + n();
      cubic(ax, ay, kx, ky, x, y);
    } else if (C == 'Q' || C == 'T') {
      if (C == 'Q') { kx = ox + n(); ky = oy + n(); }
      else if (last == 'Q' || last == 'T') { kx = x + x - kx; ky = y + y - ky; }
      else { kx = x; ky = y; }
      x = ox + n(); y = oy + n();
      quad(kx, ky, x, y);
    } else if (C == 'A') {
      float rx = n().real(), ry = n().real(), tilt = n().real();
      bool big = flag(p), sweep = flag(p);
      Fix ex = ox + n(), ey = oy + n();
      if (rx < 0) rx = -rx;
      if (ry < 0) ry = -ry;
      if (rx > 0 && ry > 0 && (ex != x || ey != y)) {
        // The usual sums that turn an SVG arc into a centre and two angles.
        float s = sine(Fix(tilt)) / 65536.0f, k = cosine(Fix(tilt)) / 65536.0f, hx = (x - ex).real() / 2, hy = (y - ey).real() / 2;
        float u = (k * hx + s * hy) / rx, v = (k * hy - s * hx) / ry, l = u * u + v * v;
        if (l > 1) { float g = __builtin_sqrtf(l); rx *= g; ry *= g; u /= g; v /= g; l = 1; }
        float q = l > 0 ? __builtin_sqrtf((1 - l) / l) : 0;
        if (big == sweep) q = -q;
        float cu = q * v, cv = -q * u, mx = k * rx * cu - s * ry * cv + (x + ex).real() / 2, my = s * rx * cu + k * ry * cv + (y + ey).real() / 2;
        int32_t a = bearing(int32_t((u - cu) * 8192), int32_t((v - cv) * 8192)), b = bearing(int32_t((-u - cu) * 8192), int32_t((-v - cv) * 8192)), d = b - a;
        if (sweep && d < 0) d += 65536;
        if (!sweep && d > 0) d -= 65536;
        int steps = int(size(d) / 4096) + 1;
        steps *= 1 + (most(rx, ry) > 24);
        for (int i = 1; i < steps; i++) {
          Fix t = Fix::raw(int32_t((int64_t(a) + int64_t(d) * i / steps) * 45 / 32));
          float ax = rx * cosine(t) / 65536.0f, ay = ry * sine(t) / 65536.0f;
          line(Fix(mx + k * ax - s * ay), Fix(my + s * ax + k * ay));
        }
      }
      x = ex; y = ey;
      line(x, y);
    } else return false;
    if (!ok) return false;
    last = C;
  }
  return true;
}

void LengthPen::piece(int32_t x0, int32_t y0, int32_t x1, int32_t y1) { length += span(x1 - x0, y1 - y0); }

/* ---- coverage ---- */
// 'tall' is how much of the row's height the line passes and 'in' how far into the pixel it sits, both out of 256.
inline void CoverPen::put(Cell* row, int col, int32_t tall, int32_t in) {
  if (col >= w_) return;
  if (col < 0) { col = 0; in = 0; }
#ifdef EPX_SMALL
  row[col] += Cell((tall * (256 - in)) >> 4);
  row[col + 1] += Cell((tall * in) >> 4);
#else
  row[col] += tall * (256 - in);
  row[col + 1] += tall * in;
#endif
}

void CoverPen::piece(int32_t x0, int32_t y0, int32_t x1, int32_t y1) {
  if (y0 == y1) return;
  x0 -= left_; x1 -= left_; y0 -= top_; y1 -= top_;
  int32_t sign = 1;
  if (y0 > y1) { swap(x0, x1); swap(y0, y1); sign = -1; }
  int32_t low = int32_t(h_) * 256L;
  if (y1 <= 0 || y0 >= low || (x0 >= int32_t(w_) * 256L && x1 >= int32_t(w_) * 256L)) return;
  // Long lines are halved until the sums below fit in 32 bits.
  if (size(x1 - x0) > 32000) {
    int32_t mx = (x0 + x1) >> 1, my = (y0 + y1) >> 1;
    x0 += left_; x1 += left_; mx += left_; y0 += top_; y1 += top_; my += top_;
    if (sign > 0) { piece(x0, y0, mx, my); piece(mx, my, x1, y1); } else { piece(x1, y1, mx, my); piece(mx, my, x0, y0); }
    return;
  }
  int32_t slope = ((x1 - x0) * 65536) / (y1 - y0);  // pixels across for each pixel down, in steps of 1/65536
  int32_t y = most<int32_t>(y0, 0), stop = least(y1, low), at = x0 * 256L;
  if (y0 < 0) at += int32_t((int64_t(slope) * -y0) >> 8);
  Cell* row = cells_ + (y >> 8) * (w_ + 1);
  while (y < stop) {
    int32_t next = least((y & ~255) + 256, stop), dy = next - y, to = dy == 256 ? at + slope : at + int32_t((int64_t(slope) * dy) >> 8);
    int32_t l = at >> 8, r = to >> 8;
    if (l > r) swap(l, r);
    int32_t c0 = l >> 8, c1 = r >> 8, tall = sign * dy;
    if (r <= 0) put(row, -1, tall, 0);
    else if (c0 == c1 || r == l) put(row, int(c0), tall, ((l & 255) + (r - c0 * 256L)) >> 1);
    else if (l < int32_t(w_) * 256L) {
      int32_t k = (dy << 16) / (r - l), done = 0, x = l;
      for (int32_t c = c0; c <= c1; c++) {
        int32_t edge = c == c1 ? r : (c + 1) * 256L, sum = c == c1 ? dy : (k * (edge - l)) >> 16;
        put(row, int(c), sign * (sum - done), ((x - c * 256L) + (edge - c * 256L)) >> 1);
        done = sum; x = edge;
        if (c >= w_) break;
      }
    }
    at = to; y = next; row += w_ + 1;
  }
}
void CoverPen::end(bool) { piece(x_, y_, sx_, sy_); }

/* ---- lines ---- */
void LinePen::begin(int32_t, int32_t) { going_ = false; whole_ = true; at_ = 0; }

// Fills the wedge between two directions around a point, halving it until each side is as good as round.
void LinePen::fan(int32_t x, int32_t y, int32_t ax, int32_t ay, int32_t bx, int32_t by, int32_t mx, int32_t my, uint8_t deep) {
  int32_t cx = size(ax - bx), cy = size(ay - by), chord = most(cx, cy);
  if (deep && (chord > 4096 || chord * chord > half_ * 96)) {
    int32_t px = ax + mx, py = ay + my, qx = mx + bx, qy = my + by;
    stretch(px, py, half_);
    stretch(qx, qy, half_);
    fan(x, y, ax, ay, mx, my, px, py, uint8_t(deep - 1));
    fan(x, y, mx, my, bx, by, qx, qy, uint8_t(deep - 1));
    return;
  }
  edge(x + ax, y + ay, x + mx, y + my);
  edge(x + mx, y + my, x + bx, y + by);
}
void LinePen::join(int32_t x, int32_t y, int32_t ax, int32_t ay, int32_t bx, int32_t by) {
  int32_t k = most<int32_t>(1, half_ >> 10), turn = (ax / k) * (by / k) - (ay / k) * (bx / k), same = (ax / k) * (bx / k) + (ay / k) * (by / k);
  if (!turn && same >= 0) return;
  // The gap opens on the outside of the turn. The two spokes belong to the straight pieces and close the wedge.
  int32_t s = turn > 0 ? -1 : 1;
  int32_t px = s * ax, py = s * ay, qx = s * bx, qy = s * by, mx = px + qx, my = py + qy;
  if (same < 0 && size(mx) + size(my) < half_ / 8) { mx = ay; my = -ax; }
  stretch(mx, my, half_);
  if (s < 0) { swap(px, qx); swap(py, qy); }
  edge(x, y, x + px, y + py);
  fan(x, y, px, py, qx, qy, mx, my, 5);
  edge(x + qx, y + qy, x, y);
}
void LinePen::cap(int32_t x, int32_t y, int32_t nx, int32_t ny, bool front) {
  if (cap_ != Cap::Round) return;
  if (front) { nx = -nx; ny = -ny; }
  // Half a circle from +n round to -n, away from the line.
  edge(x - nx, y - ny, x + nx, y + ny);
  fan(x, y, nx, ny, -nx, -ny, ny, -nx, 6);
}
void LinePen::solid(int32_t x0, int32_t y0, int32_t x1, int32_t y1) {
  int32_t dx = x1 - x0, dy = y1 - y0;
  stretch(dx, dy, half_);
  int32_t nx = -dy, ny = dx;
  if (going_) join(x0, y0, nx_, ny_, nx, ny);
  else { fx_ = x0; fy_ = y0; fnx_ = nx; fny_ = ny; going_ = true; }
  edge(x0 + nx, y0 + ny, x1 + nx, y1 + ny);
  edge(x1 + nx, y1 + ny, x1 - nx, y1 - ny);
  edge(x1 - nx, y1 - ny, x0 - nx, y0 - ny);
  edge(x0 - nx, y0 - ny, x0 + nx, y0 + ny);
  nx_ = nx; ny_ = ny; lx_ = x1; ly_ = y1;
}
void LinePen::stop() {
  if (!going_) return;
  cap(fx_, fy_, fnx_, fny_, true);
  cap(lx_, ly_, nx_, ny_, false);
  going_ = false;
}
void LinePen::piece(int32_t x0, int32_t y0, int32_t x1, int32_t y1) {
  if (!trimmed_ && on_ <= 0) {
    // Pieces far shorter than a pixel only add noise to the direction.
    if (going_) { x0 = lx_; y0 = ly_; }
    if (size(x1 - x0) + size(y1 - y0) >= 12) solid(x0, y0, x1, y1);
    return;
  }
  int32_t len = span(x1 - x0, y1 - y0), a = at_, b = at_ + len, x = x1 - x0, y = y1 - y0;
  at_ = b;
  if (!len) return;
  auto part = [&](int32_t from, int32_t to) {
    if (trimmed_) { from = most(from, from_); to = least(to, to_); }
    if (to <= from) { return; }
    if (from > a) stop();
    if (from != 0) whole_ = false;
    solid(x0 + int32_t(int64_t(x) * (from - a) / len), y0 + int32_t(int64_t(y) * (from - a) / len), x0 + int32_t(int64_t(x) * (to - a) / len), y0 + int32_t(int64_t(y) * (to - a) / len));
    if (to < b) { stop(); whole_ = false; }
  };
  if (on_ <= 0) return part(a, b);
  int32_t both = on_ + most<int32_t>(off_, 1);
  for (int32_t k = a / both * both; k < b; k += both) if (k + on_ > a) part(most(a, k), least(b, k + on_));
}
void LinePen::end(bool closed) {
  if (closed && (x_ != sx_ || y_ != sy_)) piece(x_, y_, sx_, sy_);
  if (closed && whole_ && going_ && !(trimmed_ && at_ > to_)) { join(fx_, fy_, nx_, ny_, fnx_, fny_); going_ = false; }
  else if (going_) stop();
  else if (!trimmed_ && on_ <= 0 && cap_ == Cap::Round) {
    // A line with no length is a dot.
    cap(x_, y_, 0, half_, true);
    cap(x_, y_, 0, half_, false);
  }
}

}  // namespace epx
