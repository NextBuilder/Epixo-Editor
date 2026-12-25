#include "canvas.h"
#include "font.h"

namespace epx {

uint32_t letter(const char*& s) {
  uint8_t a = uint8_t(*s++);
  if (a < 0x80) return a;
  int n = a >= 0xF0 ? 3 : a >= 0xE0 ? 2 : a >= 0xC0 ? 1 : 0;
  if (!n) return 0xFFFD;
  uint32_t c = a & (0x3F >> n);
  while (n--) { if ((uint8_t(*s) & 0xC0) != 0x80) return 0xFFFD; c = c << 6 | (uint8_t(*s++) & 0x3F); }
  return c;
}

namespace {

struct Glyph { const Font* font; int index; uint16_t wide; uint32_t at; };

struct Face {
  const uint8_t* d;
  uint8_t kind;
  uint16_t grid;
  int16_t up, down, gap, cap, low;
  explicit Face(const Font& f) : d(f.data), kind(rom8(d)), grid(rom16(d + 2)), up(int16_t(rom16(d + 4))), down(int16_t(rom16(d + 6))), gap(int16_t(rom16(d + 8))), cap(int16_t(rom16(d + 10))), low(int16_t(rom16(d + 12))) {}
  // Pixels for each unit, in steps of 1/65536. Pixel fonts grow in whole steps.
  int32_t scale(Fix size) const { return kind == 2 ? most<int32_t>(1, (size.nearest() + grid / 3) / grid) * 65536 : int32_t((int64_t(size.v) << 8) / grid); }
};

bool find(const Font& font, uint32_t c, Glyph& g) {
  for (const Font* f = &font; f; f = f->next) {
    const uint8_t* d = f->data;
    int runs = rom16(d + 16), lo = 0, hi = runs - 1;
    while (lo <= hi) {
      int mid = (lo + hi) / 2;
      const uint8_t* r = d + 21 + 7 * mid;
      uint32_t first = rom16(r) | uint32_t(rom8(r + 2)) << 16;
      if (c < first) hi = mid - 1;
      else if (c >= first + rom16(r + 3)) lo = mid + 1;
      else {
        g.font = f;
        g.index = int(c - first) + rom16(r + 5);
        const uint8_t* t = d + 21 + 7 * runs + 5L * g.index;
        g.wide = rom16(t);
        g.at = rom16(t + 2) | uint32_t(rom8(t + 4)) << 16;
        return true;
      }
    }
  }
  return false;
}

int kerning(const Font* f, int a, int b) {
  const uint8_t* d = f->data;
  uint32_t at = rom16(d + 18) | uint32_t(rom8(d + 20)) << 16;
  if (!at) return 0;
  const uint8_t* k = d + at;
  int n = rom16(d + 14), r = rom8(k + 1), step = rom8(k + 2), x = rom8(k + 3 + a), y = rom8(k + 3 + n + b);
  if (!x || !y) return 0;
  return int8_t(rom8(k + 3 + 2 * n + int32_t(x) * r + y)) * step;
}

// Letters of one line, read straight from the text or from a line that was put in another order first.
struct Line {
  const char *p, *e;
  const uint16_t* a;
  int n;
  bool more() const { return a ? n > 0 : p < e; }
  uint32_t take() { if (a) { n--; return *a++; } return letter(p); }
};

bool mark(uint32_t c) { return (c >= 0x300 && c < 0x370) || c == 0xE31 || (c >= 0xE34 && c <= 0xE3A) || (c >= 0xE47 && c <= 0xE4E) || (c >= 0x64B && c <= 0x65F) || (c >= 0x591 && c <= 0x5C7) || c == 0x200B || c == 0x200D || c == 0xFE0F; }

template <class F> int32_t walk(Line l, const TextStyle& st, const F& each) {
  int32_t x = 0;
  Glyph g, was = {nullptr, 0, 0, 0};
  while (l.more()) {
    uint32_t c = l.take();
    if (c == '\r') continue;
    if (!find(*st.font, c, g) && !find(*st.font, c == 0xA0 || c == 0x202F ? ' ' : c == 0x2026 ? '.' : c == 0x2212 ? '-' : '?', g)) continue;
    int32_t k = Face(*g.font).scale(st.size);
    if (was.font == g.font) x += (int64_t(kerning(g.font, was.index, g.index)) * k) >> 8;
    int32_t w = mark(c) ? 0 : int32_t((int64_t(g.wide) * k) >> 8) + st.gap.v;
    each(g, x);
    x += w;
    was = g;
  }
  return x - (x ? st.gap.v : 0);
}

int32_t wide(const Line& l, const TextStyle& st) { return walk(l, st, [](const Glyph&, int32_t) {}); }

/* ---- languages written from right to left ---- */
#ifndef EPX_SMALL
struct Join { uint16_t base, form; uint8_t n; };
const Join JOINS[] = {
    {0x621, 0xFE80, 1}, {0x622, 0xFE81, 2}, {0x623, 0xFE83, 2}, {0x624, 0xFE85, 2}, {0x625, 0xFE87, 2}, {0x626, 0xFE89, 4}, {0x627, 0xFE8D, 2}, {0x628, 0xFE8F, 4}, {0x629, 0xFE93, 2}, {0x62A, 0xFE95, 4}, {0x62B, 0xFE99, 4},
    {0x62C, 0xFE9D, 4}, {0x62D, 0xFEA1, 4}, {0x62E, 0xFEA5, 4}, {0x62F, 0xFEA9, 2}, {0x630, 0xFEAB, 2}, {0x631, 0xFEAD, 2}, {0x632, 0xFEAF, 2}, {0x633, 0xFEB1, 4}, {0x634, 0xFEB5, 4}, {0x635, 0xFEB9, 4}, {0x636, 0xFEBD, 4},
    {0x637, 0xFEC1, 4}, {0x638, 0xFEC5, 4}, {0x639, 0xFEC9, 4}, {0x63A, 0xFECD, 4}, {0x641, 0xFED1, 4}, {0x642, 0xFED5, 4}, {0x643, 0xFED9, 4}, {0x644, 0xFEDD, 4}, {0x645, 0xFEE1, 4}, {0x646, 0xFEE5, 4}, {0x647, 0xFEE9, 4},
    {0x648, 0xFEED, 2}, {0x649, 0xFEEF, 2}, {0x64A, 0xFEF1, 4}, {0x67E, 0xFB56, 4}, {0x686, 0xFB7A, 4}, {0x698, 0xFB8A, 2}, {0x6A9, 0xFB8E, 4}, {0x6AF, 0xFB92, 4}, {0x6CC, 0xFBFC, 4}};
const Join* joins(uint32_t c) { for (const Join& j : JOINS) if (j.base == c) return &j; return nullptr; }

bool rtl(uint32_t c) { return (c >= 0x590 && c < 0x900 && !(c >= 0x660 && c <= 0x669) && !(c >= 0x6F0 && c <= 0x6F9)) || (c >= 0xFB1D && c <= 0xFDFF) || (c >= 0xFE70 && c <= 0xFEFC); }
bool ltr(uint32_t c) { return (c >= 'A' && c <= 'Z') || (c >= 'a' && c <= 'z') || (c >= 0xC0 && c < 0x590) || (c >= 0x900 && c < 0x2000); }
bool digit(uint32_t c) { return (c >= '0' && c <= '9') || (c >= 0x660 && c <= 0x669) || (c >= 0x6F0 && c <= 0x6F9); }
uint16_t mirror(uint16_t c) { return c == '(' ? ')' : c == ')' ? '(' : c == '[' ? ']' : c == ']' ? '[' : c == '<' ? '>' : c == '>' ? '<' : c; }

const int LONGEST = 160;

// Joins Arabic letters and puts the line in the order it is drawn, from left to right. Returns 0 when nothing needs it.
int arrange(const char* p, const char* e, uint16_t* out) {
  const char* q = p;
  bool any = false;
  while (q < e && !any) any = rtl(letter(q));
  if (!any) return 0;
  uint16_t a[LONGEST];
  int n = 0;
  while (p < e && n < LONGEST) { uint32_t c = letter(p); a[n++] = c > 0xFFFF ? 0xFFFD : uint16_t(c); }
  int m = 0;
  bool before = false;  // whether the letter before reaches out to this one
  for (int i = 0; i < n; i++) {
    const Join* j = joins(a[i]);
    if (!j) { if (!mark(a[i])) before = a[i] == 0x640; a[m++] = a[i]; continue; }
    int k = i + 1;
    while (k < n && mark(a[k])) k++;
    if (a[i] == 0x644 && k == i + 1 && k < n && (a[k] == 0x622 || a[k] == 0x623 || a[k] == 0x625 || a[k] == 0x627)) {
      a[m++] = uint16_t((a[k] == 0x622 ? 0xFEF5 : a[k] == 0x623 ? 0xFEF7 : a[k] == 0x625 ? 0xFEF9 : 0xFEFB) + before);
      before = false;
      i++;
      continue;
    }
    const Join* after = k < n ? joins(a[k]) : nullptr;
    bool on = j->n == 4 && ((after && after->n > 1) || (k < n && a[k] == 0x640)), back = before && j->n > 1;
    a[m++] = uint16_t(j->form + (back && on ? 3 : on ? 2 : back ? 1 : 0));
    before = on;
  }
  // The first letter with a direction decides which way the line runs. Numbers always read from left to right.
  bool right = false;
  for (int i = 0; i < m; i++) { if (rtl(a[i])) { right = true; break; } if (ltr(a[i])) break; }
  int w = 0;
  auto way = [&](int i) -> bool {
    if (rtl(a[i])) return true;
    if (ltr(a[i]) || digit(a[i])) return false;
    int l = i, r = i;
    while (l >= 0 && !rtl(a[l]) && !ltr(a[l]) && !digit(a[l])) l--;
    while (r < m && !rtl(a[r]) && !ltr(a[r]) && !digit(a[r])) r++;
    bool lw = l < 0 ? right : rtl(a[l]), rw = r >= m ? right : rtl(a[r]);
    if (l >= 0 && r < m && digit(a[l]) && digit(a[r]) && l + 2 == r) return false;
    return lw == rw ? lw : right;
  };
  for (int i = right ? m - 1 : 0; i >= 0 && i < m;) {
    bool d = way(i);
    int s = i;
    while (i >= 0 && i < m && way(i) == d) i += right ? -1 : 1;
    int lo = right ? i + 1 : s, hi = right ? s : i - 1;
    if (d) for (int k = hi; k >= lo; k--) out[w++] = mirror(a[k]); else for (int k = lo; k <= hi; k++) out[w++] = a[k];
  }
  return w;
}
#endif

// Lines of text, one after the other, wrapped at the style's width.
struct Lines {
  const char* p;
  const TextStyle& st;
  int left;
  bool cut = false;
  Lines(const char* s, const TextStyle& style) : p(s), st(style), left(style.lines ? style.lines : 32767) {}
  bool next(Line& l) {
    if (!p || !*p || !left) return false;
    left--;
    const char *s = p, *q = p, *fit = nullptr, *go = nullptr;
    if (st.width <= 0) { while (*q && *q != '\n') q++; fit = q; go = *q ? q + 1 : q; }
    else {
      int32_t x = 0, room = int32_t(st.width) * 256L;
      Glyph g;
      while (true) {
        const char* here = q;
        uint32_t c = *q ? letter(q) : 0;
        if (!c || c == '\n') { fit = here; go = q; break; }
        if (c == ' ') { fit = here; go = q; }
        int32_t w = find(*st.font, c, g) && !mark(c) ? int32_t((int64_t(g.wide) * Face(*g.font).scale(st.size)) >> 8) + st.gap.v : 0;
        x += w;
        if (x > room + st.gap.v && c != ' ') { if (!fit) { fit = here > s ? here : q; go = fit; } break; }
        if (c >= 0x2E80 && c < 0xFE00 && !(c >= 0xFB00)) { fit = q; go = q; }
      }
    }
    if (!left && *go) cut = true;
    p = go;
    l = Line{s, fit, nullptr, 0};
    return true;
  }
};

struct GlyphOutline : Outline {
  const uint8_t* p;
  int32_t x, y, k, low, high, knee, lean;  // sizes in steps of 1/65536
  void trace(Pen& pen) const override { follow(p, pen, [this](int32_t& gx, int32_t& gy) { gy = down(gy); gx = x + ((gx * k) >> 8) - mul16(lean, gy - y); }); }
  // Small letters are fitted so that their tops end on whole pixels, which keeps them sharp.
  int32_t down(int32_t v) const {
    if (v >= 0) return y + ((v * k) >> 8);
    if (-v <= knee) return y + ((v * low) >> 8);
    return y - ((knee * low) >> 8) + (((v + knee) * high) >> 8);
  }
};

}  // namespace

static void drawLine(Canvas& c, const Line& l, int32_t x, int32_t y, const TextStyle& st) {
  Canvas::State s = c.save();
  bool level = s.m.plain();
  int32_t lean = st.slant ? int32_t(int64_t(sine(st.slant)) * 65536 / cosine(st.slant)) : 0;
  walk(l, st, [&](const Glyph& g, int32_t at) {
    Face f(*g.font);
    const uint8_t* d = f.d + g.at;
    int32_t k = f.scale(st.size);
    if (f.kind == 2) {
      int z = int(k >> 16), w = rom8(d), h = rom8(d + 1);
      int gx = ((x + at + s.m.e.v + 128) >> 8) + int8_t(rom8(d + 2)) * z, gy = ((y + s.m.f.v + 128) >> 8) + int8_t(rom8(d + 3)) * z;
      Rect r = Rect(gx, gy, w * z, h * z).both(s.clip).both(c.band());
      if (r.empty()) return;
      Canvas::Shader sh(st.paint, s);
      const uint8_t* bits = d + 4;
      uint8_t line[64];
      for (int py = r.y; py < r.bottom(); py++) for (int px = r.x; px < r.right();) {
        int n = least(64, r.right() - px);
        for (int i = 0; i < n; i++) { int32_t b = int32_t((py - gy) / z) * w + (px + i - gx) / z; line[i] = rom8(bits + (b >> 3)) & (128 >> (b & 7)) ? 255 : 0; }
        c.row(px, py, n, line, sh);
        px += n;
      }
      return;
    }
    if (!g.at) return;
    Reader r{d};
    int32_t bx = r.whole(), by = r.whole(), bw = int32_t(r.num()), bh = int32_t(r.num());
    GlyphOutline o;
    o.p = r.p;
    o.x = x + at; o.y = y; o.k = o.low = o.high = k; o.knee = 0; o.lean = lean;
    if (level && st.size.v <= 40 * 256L && f.low > 0 && f.cap > f.low) {
      int32_t a = (int32_t(f.low) * k + 32768) >> 16, b = (int32_t(f.cap) * k + 32768) >> 16;
      if (a > 0 && b > a) { o.knee = f.low; o.low = (a << 16) / f.low; o.high = ((b - a) << 16) / (f.cap - f.low); o.y = ((y + s.m.f.v + 128) & ~255) - s.m.f.v; }
    }
    int32_t l0 = o.x + ((bx * k) >> 8), r0 = o.x + (((bx + bw) * k) >> 8), t0 = o.down(by), b0 = o.down(by + bh);
    if (lean) { int32_t a = mul16(lean, t0 - o.y), b = mul16(lean, b0 - o.y); l0 -= most(a, b); r0 -= least(a, b); }
    Rect box(int((l0 + s.m.e.v) >> 8) - 1, int((t0 + s.m.f.v) >> 8) - 1, int((r0 - l0) >> 8) + 3, int((b0 - t0) >> 8) + 3);
    if (level && !box.meets(c.band().both(s.clip))) return;
    c.fill(o, box, st.paint);
  });
}

static int32_t down(const TextStyle& st) {
  if (st.leading.v) return st.leading.v;
  Face f(*st.font);
  return ((int32_t(f.up) + f.down + f.gap) * (f.scale(st.size) >> 8) + 128) & ~255;
}

static void lines(Canvas* c, const char* s, int32_t x, int32_t y, const TextStyle& st, TextSize& size) {
  Lines all(s, st);
  Line l{nullptr, nullptr, nullptr, 0};
  size = TextSize();
  while (all.next(l)) {
#ifndef EPX_SMALL
    uint16_t put[LONGEST];
    if (int n = arrange(l.p, l.e, put)) { l.a = put; l.n = n; }
#endif
    int32_t w = wide(l, st), dots = 0;
    const char* more = "\xE2\x80\xA6";
    Line tip{more, more + 3, nullptr, 0};
    if (all.cut && !l.a) {
      dots = wide(tip, st);
      while (l.e > l.p && st.width > 0 && w + dots > int32_t(st.width) * 256L) { do l.e--; while (l.e > l.p && (uint8_t(*l.e) & 0xC0) == 0x80); w = wide(l, st); }
      while (l.e > l.p && l.e[-1] == ' ') l.e--;
      w = wide(l, st);
    }
    size.w = most(size.w, Fix::raw(w + dots));
    if (c) {
      int32_t at = st.align == Align::Left ? x : st.align == Align::Center ? x - (w + dots) / 2 : x - w - dots;
      drawLine(*c, l, at, y, st);
      if (dots) drawLine(*c, tip, at + w, y, st);
    }
    y += down(st);
    size.lines++;
  }
  size.h = Fix::raw(size.lines * down(st));
}

TextSize Canvas::measure(const char* s, const TextStyle& style) { TextSize t; lines(nullptr, s, 0, 0, style, t); return t; }
Fix Canvas::text(const char* s, Fix x, Fix y, const TextStyle& style) { TextSize t; lines(this, s, x.v, y.v, style, t); return t.w; }
void Canvas::text(const char* s, const Rect& box, const TextStyle& style) {
  if (!sees(box.grown(box.h / 2))) return;
  TextStyle st = style;
  if (st.lines != 1 && st.width < 0) st.width = box.w;
  TextSize t;
  if (st.width) lines(nullptr, s, 0, 0, st, t);
  else { t.lines = 1; for (const char* p = s; p && *p; p++) t.lines += *p == '\n'; }
  Face f(*st.font);
  int32_t cap = int32_t((int64_t(f.cap) * f.scale(st.size)) >> 8), all = cap + (t.lines - 1) * down(st);
  int32_t x = st.align == Align::Left ? box.x * 256L : st.align == Align::Center ? box.x * 256L + box.w * 128L : box.right() * 256L;
  lines(this, s, x, (box.y * 256L + (box.h * 256L - all) / 2 + cap + 128) & ~255, st, t);
}

}  // namespace epx
