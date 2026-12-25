#include "extras.h"

namespace epx {

/* ---- QR codes, as described in ISO/IEC 18004 ---- */

// Error correction for each size: bytes in a block and how many blocks, first the medium level and then the low one.
static const uint8_t FIX[2][10] EPX_ROM = {{10, 16, 26, 18, 24, 16, 18, 22, 22, 26}, {7, 10, 15, 20, 26, 18, 20, 24, 30, 18}};
static const uint8_t BLOCKS[2][10] EPX_ROM = {{1, 1, 1, 2, 2, 4, 4, 4, 5, 5}, {1, 1, 1, 1, 1, 2, 2, 2, 2, 4}};

static int allBytes(int v) { int n = (16 * v + 128) * v + 64; if (v > 1) { int a = v / 7 + 2; n -= (25 * a - 10) * a - 55; if (v > 6) n -= 36; } return n / 8; }
static uint8_t times(uint8_t a, uint8_t b) { int z = 0; for (int i = 7; i >= 0; i--) { z = z << 1 ^ (z >> 7) * 0x11D; z ^= (b >> i & 1) * a; } return uint8_t(z); }
static int mark(int v, int i) { if (!i) return 6; int n = v / 7 + 2, step = v == 1 ? 0 : (v * 8 + n * 3 + 5) / (n * 4 - 4) * 2; return v * 4 + 10 - (n - 1 - i) * step; }

// Whether a cell belongs to the pattern scanners look for, and not to the text.
bool QrCode::fixed(int x, int y) const {
  int n = n_, v = version_;
  if ((x < 9 && y < 9) || (x >= n - 8 && y < 9) || (x < 9 && y >= n - 8) || x == 6 || y == 6) return true;
  if (v > 6 && ((x >= n - 11 && y < 6) || (y >= n - 11 && x < 6))) return true;
  if (v > 1) {
    int k = v / 7 + 2;
    for (int i = 0; i < k; i++) for (int j = 0; j < k; j++) {
      if ((!i && !j) || (!i && j == k - 1) || (i == k - 1 && !j)) continue;
      int d = size(x - mark(v, i)), e = size(y - mark(v, j));
      if (d < 3 && e < 3) return true;
    }
  }
  return false;
}

void QrCode::frame(int mask, bool low) {
  int n = n_, v = version_;
  for (int i = 0; i < n; i++) { put(6, i, i % 2 == 0); put(i, 6, i % 2 == 0); }
  const int cx[] = {3, n - 4, 3}, cy[] = {3, 3, n - 4};
  for (int k = 0; k < 3; k++) for (int dy = -4; dy <= 4; dy++) for (int dx = -4; dx <= 4; dx++) { int x = cx[k] + dx, y = cy[k] + dy, d = int(most(size(dx), size(dy))); if (x >= 0 && y >= 0 && x < n && y < n) put(x, y, d != 2 && d != 4); }
  if (v > 1) {
    int k = v / 7 + 2;
    for (int i = 0; i < k; i++) for (int j = 0; j < k; j++) {
      if ((!i && !j) || (!i && j == k - 1) || (i == k - 1 && !j)) continue;
      for (int dy = -2; dy <= 2; dy++) for (int dx = -2; dx <= 2; dx++) put(mark(v, i) + dx, mark(v, j) + dy, most(size(dx), size(dy)) != 1);
    }
  }
  int data = (low ? 1 : 0) << 3 | mask, rest = data;
  for (int i = 0; i < 10; i++) rest = rest << 1 ^ (rest >> 9) * 0x537;
  int bits = (data << 10 | rest) ^ 0x5412;
  auto on = [&](int i) { return (bits >> i & 1) != 0; };
  for (int i = 0; i < 6; i++) put(8, i, on(i));
  put(8, 7, on(6)); put(8, 8, on(7)); put(7, 8, on(8));
  for (int i = 9; i < 15; i++) put(14 - i, 8, on(i));
  for (int i = 0; i < 8; i++) put(n - 1 - i, 8, on(i));
  for (int i = 8; i < 15; i++) put(8, n - 15 + i, on(i));
  put(8, n - 8, true);
  if (v > 6) {
    int32_t r = v;
    for (int i = 0; i < 12; i++) r = r << 1 ^ (r >> 11) * 0x1F25;
    int32_t b = int32_t(v) << 12 | r;
    for (int i = 0; i < 18; i++) { bool on = b >> i & 1; int a = n - 11 + i % 3, c = i / 3; put(a, c, on); put(c, a, on); }
  }
}

void QrCode::flip(int mask) {
  for (int y = 0; y < n_; y++) for (int x = 0; x < n_; x++) {
    if (fixed(x, y)) continue;
    bool f;
    switch (mask) {
      case 0: f = (x + y) % 2 == 0; break;
      case 1: f = y % 2 == 0; break;
      case 2: f = x % 3 == 0; break;
      case 3: f = (x + y) % 3 == 0; break;
      case 4: f = (x / 3 + y / 2) % 2 == 0; break;
      case 5: f = x * y % 2 + x * y % 3 == 0; break;
      case 6: f = (x * y % 2 + x * y % 3) % 2 == 0; break;
      default: f = ((x + y) % 2 + x * y % 3) % 2 == 0; break;
    }
    if (f) put(x, y, !cell(x, y));
  }
}

// Long runs, blocks and too much of one shade are harder to scan.
int32_t QrCode::cost() const {
  int32_t sum = 0;
  int dark = 0, n = n_;
  for (int k = 0; k < 2; k++) for (int y = 0; y < n; y++) {
    int run = 0;
    bool was = false;
    for (int x = 0; x < n; x++) {
      bool c = k ? cell(y, x) : cell(x, y);
      if (x && c == was) { if (++run == 5) sum += 3; else if (run > 5) sum++; } else { run = 1; was = c; }
      if (!k) { dark += c; if (x && y && c == cell(x - 1, y) && c == cell(x, y - 1) && c == cell(x - 1, y - 1)) sum += 3; }
    }
  }
  return sum + size(int32_t(dark) * 20 / (n * n) - 10) * 10;
}

bool QrCode::set(const char* text) {
  int len = int(strlen(text)), v = 1, low = 0;
  n_ = version_ = 0;
  dirty();
  // The smallest code that holds the text, with the better protection when it still fits.
  for (; v <= TOP; v++) {
    int room = allBytes(v) * 8 - 4 - (v < 10 ? 8 : 16);
    for (low = 0; low < 2; low++) if (len * 8 <= room - 8 * rom8(&FIX[low][v - 1]) * rom8(&BLOCKS[low][v - 1])) break;
    if (low < 2) break;
  }
  if (v > TOP || !len) return false;
  version_ = uint8_t(v);
  n_ = uint8_t(v * 4 + 17);
  memset(b_, 0, sizeof b_);
  const int all = allBytes(v), fix = rom8(&FIX[low][v - 1]), blocks = rom8(&BLOCKS[low][v - 1]), room = all - fix * blocks;
  const int brief = blocks - all % blocks, each = all / blocks;  // the first blocks are one byte shorter
  uint8_t div[30], rem[30];
  memset(div, 0, sizeof div);
  div[fix - 1] = 1;
  uint8_t root_ = 1;
  for (int i = 0; i < fix; i++) { for (int j = 0; j < fix; j++) { div[j] = times(div[j], root_); if (j + 1 < fix) div[j] ^= div[j + 1]; } root_ = times(root_, 2); }
  // Byte i of the data, worked out when it is needed, so no buffer is.
  const int wide = v < 10 ? 8 : 16;
  auto nibble = [&](int i) -> int {
    if (i == 0) return 4;
    i--;
    if (i < wide / 4) return len >> (4 * (wide / 4 - 1 - i)) & 15;
    i -= wide / 4;
    if (i < 2 * len) return i & 1 ? uint8_t(text[i / 2]) & 15 : uint8_t(text[i / 2]) >> 4;
    i -= 2 * len;
    if (!i) return 0;
    return (i - 1) / 2 % 2 ? (i & 1 ? 1 : 1) : (i & 1 ? 14 : 12);
  };
  auto byte = [&](int i) { return uint8_t(nibble(2 * i) << 4 | nibble(2 * i + 1)); };
  auto start = [&](int b) { return b * (each - fix) + most(0, b - brief); };
  // Fills the code in the zigzag order, taking one byte from every block in turn.
  int x = n_ - 1, y = n_ - 1, up = -1, side = 0;
  auto next = [&](uint8_t value) {
    for (int k = 7; k >= 0; k--) {
      while (fixed(x - side, y)) { if (side) { side = 0; y += up; if (y < 0 || y >= n_) { y -= up; up = -up; x -= 2; if (x == 6) x--; } } else side = 1; if (x < 0) return; }
      put(x - side, y, value >> k & 1);
      if (side) { side = 0; y += up; if (y < 0 || y >= n_) { y -= up; up = -up; x -= 2; if (x == 6) x--; } } else side = 1;
      if (x < 0) return;
    }
  };
  for (int i = 0; i <= each - fix; i++) for (int b = 0; b < blocks; b++) if (i < each - fix || b >= brief) next(byte(start(b) + i));
  for (int i = 0; i < fix; i++) for (int b = 0; b < blocks; b++) {
    memset(rem, 0, sizeof rem);
    int size_ = each - fix + (b >= brief);
    for (int k = 0; k < size_; k++) { uint8_t f = uint8_t(byte(start(b) + k) ^ rem[0]); memmove(rem, rem + 1, size_t(fix - 1)); rem[fix - 1] = 0; for (int j = 0; j < fix; j++) rem[j] ^= times(div[j], f); }
    next(rem[i]);
  }
  (void)room;
  int best = 0;
  int32_t least_ = INT32_MAX;
#ifndef EPX_SMALL
  for (int m = 0; m < 8; m++) { frame(m, low); flip(m); int32_t c = cost(); if (c < least_) { least_ = c; best = m; } flip(m); }
#else
  (void)least_;
#endif
  frame(best, low);
  flip(best);
  return true;
}

bool QrCode::wifi(const char* name, const char* password) {
  char b[160];
  char* p = b;
  auto add = [&](const char* s, bool guard) { for (; *s && p < b + sizeof b - 3; s++) { if (guard && strchr("\\;,:\"", *s)) *p++ = '\\'; *p++ = *s; } };
  add(*password ? "WIFI:T:WPA;S:" : "WIFI:T:nopass;S:", false);
  add(name, true);
  add(";P:", false);
  add(password, true);
  add(";;", false);
  *p = 0;
  return set(b);
}

void QrCode::draw(Canvas& c) {
  const Theme& t = theme();
  if (!n_) { c.frame(0, 0, r_.w, r_.h, 4, 1, t.line); return; }
  // Whole pixels for every cell, and the quiet edge that scanners need.
  int k = most(1, r_.w / (n_ + 4)), in = (r_.w - k * n_) / 2;
  bool dark = t.back.light() < 90;
  Color paper = 0xFFFFFF, ink = 0x000000;
  c.rect(0, 0, r_.w, r_.h, t.mono ? 0 : dark ? 10 : 6, paper);
  for (int y = 0; y < n_; y++) {
    if (!c.sees(Rect(0, in + y * k, r_.w, k))) continue;
    for (int x = 0, e; x < n_; x = e) { e = x + 1; if (!cell(x, y)) continue; while (e < n_ && cell(e, y)) e++; c.rect(in + x * k, in + y * k, (e - x) * k, k, ink); }
  }
}

/* ---- backdrops ---- */

static uint32_t dice(uint32_t& s) { s = s * 1664525u + 1013904223u; return s >> 16; }

void Backdrop::draw(Canvas& c) {
  const Theme& t = theme();
  if (t.mono) return;
  c.clip(Rect(0, 0, r_.w, r_.h));
  bool dark = t.back.light() < 90;
  int w = r_.w, h = r_.h, big = most(w, h);
  Fix turn = Fix::raw(int32_t(at_) * 45 / 32);
  // On dark screens light adds up. On light ones the colours are thin washes.
  auto shine = [&](Paint p, int k) { p = p.fade(uint8_t(uint16_t(strong_) * uint16_t(k) / 255)); return dark ? p.light() : p; };
  switch (look_) {
    case Aurora: {
      const int px[] = {15, 85, 60}, py[] = {10, 25, 95}, r[] = {60, 52, 58};
      for (int i = 0; i < 3; i++) {
        Fix a = turn + Fix(i * 120), x = Fix(w * px[i]) / Fix(100) + Fix(w) * Fix::raw(sine(a) >> 8) / Fix(9), y = Fix(h * py[i]) / Fix(100) + Fix(h) * Fix::raw(cosine(a) >> 8) / Fix(9), k = Fix(big * r[i]) / Fix(100);
        c.circle(x, y, k, shine(radial(x, y, k, i == 1 ? b_ : a_, dark ? Color(0) : t.back), i == 2 ? 120 : 170));
      }
      break;
    }
    case Streaks: {
      uint32_t s = 7;
      for (int i = 0; i < 16; i++) {
        int at = int(dice(s) % uint32_t(w + h)), len = big / 5 + int(dice(s) % uint32_t(big / 2 + 1)), k = 110 + int(dice(s) % 145), go = int(uint32_t(at_) * uint32_t(w + h) >> 16);
        Fix x = (at + go) % (w + h) - h / 3, y = int(dice(s) % uint32_t(h));
        Fix x1 = x + Fix(len) * Fix(0.5), y1 = y - Fix(len) * Fix(0.86);
        c.line(x, y, x1, y1, i % 4 ? 1 : 2.5, shine(linear(x, y, x1, y1, dark ? Color(0) : t.back, i & 1 ? b_ : a_), k));
      }
      break;
    }
    case Sparks: {
      uint32_t s = 3;
      int n = least(int32_t(w) * h / 900, int32_t(160));
      for (int i = 0; i < n; i++) {
        int x = int(dice(s) % uint32_t(w)), y = int(dice(s) % uint32_t(h)), k = int(dice(s) % 256);
        int32_t blink = 160 + sine(turn + Fix(k * 360 / 256)) / 700;
        c.circle(x, y, 0.5 + double(k % 5) * 0.28, shine(k & 1 ? a_ : b_, int(within<int32_t>(blink * k / 256, 0, 255))));
      }
      break;
    }
    case Rays: {
      Fix cx = Fix::raw(w * 128L), cy = Fix::raw(h * 128L);
      for (int i = 0; i < 24; i++) { Fix a = Fix(i * 15) + turn; c.slice(cx, cy, big, a, a + Fix(i & 1 ? 3 : 6), shine(radial(cx, cy, Fix(big) * Fix(0.62), i & 1 ? b_ : a_, dark ? Color(0) : t.back), i & 1 ? 90 : 60)); }
      break;
    }
    case Grid: {
      int k = most(12, big / 14);
      for (int y = k / 2; y < h; y += k) { if (!c.sees(Rect(0, y - 1, w, 3))) continue; for (int x = k / 2; x < w; x += k) c.circle(x, y, 1, shine(mix(a_, b_, uint8_t(x * 255L / w)), 150)); }
      break;
    }
    case Waves: {
      for (int i = 0; i < 3; i++) {
        Fix base = Fix(h) * Fix(0.62 + i * 0.12), up = Fix(h) * Fix(0.06);
        Fix a = turn * Fix(i + 1) + Fix(i * 80);
        c.path([&](Pen& p) {
          p.move(0, h);
          // Crests and dips take turns, half a wave apart, and all move along together.
          Fix half = Fix(w) * Fix(0.34 + 0.07 * i), x = Fix::raw(-int32_t(int64_t(half.v) * (a.v % (360 * 256L)) / (180 * 256L)));
          bool high = true;
          p.line(x, base - up);
          for (; x < Fix(w); high = !high) { Fix y = high ? base - up : base + up, z = high ? base + up : base - up, m = x + half / Fix(2); x += half; p.cubic(m, y, m, z, x, z); }
          p.line(x, h);
          p.close();
        }, shine(i & 1 ? b_ : a_, 30 + i * 18));
      }
      break;
    }
  }
}

}  // namespace epx
