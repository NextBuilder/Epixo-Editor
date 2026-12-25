// A display and a finger in memory, so that the library can be tested on a computer.
#pragma once
#include <Epixo.h>

#include <algorithm>
#include <cstdio>
#include <cstdlib>
#include <vector>

inline uint32_t& clockNow() { static uint32_t t = 1000; return t; }
extern "C" uint32_t epx_millis() { return clockNow(); }

struct MemoryDisplay : epx::Display {
  std::vector<uint16_t> px;
  long sent = 0, strips = 0;
  MemoryDisplay(int w, int h, bool mono = false) : Display(w, h, mono), px(size_t(w * h)) {}
  void grid(int x, int y) { stepX_ = uint8_t(x); stepY_ = uint8_t(y); }
  void beSlow() { slow_ = true; }
  bool begin() override { return true; }
  void rotate(uint8_t q) override { if (q & 1) std::swap(w_, h_); }
  void check(const epx::Rect& r) {
    strips++;
    sent += long(r.w) * r.h;
    if (r.x < 0 || r.y < 0 || r.right() > w_ || r.bottom() > h_ || r.empty() || r.x % stepX_ || r.y % stepY_) { printf("bad strip %d %d %d %d\n", r.x, r.y, r.w, r.h); exit(1); }
  }
  void push(const epx::Rect& r, uint16_t* p) override { check(r); for (int y = 0; y < r.h; y++) std::copy(p + y * r.w, p + (y + 1) * r.w, px.begin() + (r.y + y) * w_ + r.x); }
  void push(const epx::Rect& r, const uint8_t* b) override { check(r); for (int y = 0; y < r.h; y++) for (int x = 0; x < r.w; x++) px[size_t((r.y + y) * w_ + r.x + x)] = b[y / 8 * r.w + x] >> (y & 7) & 1 ? 0xFFFF : 0; }
  void save(const char* path) const {
    FILE* f = fopen(path, "wb");
    fprintf(f, "P6 %d %d 255\n", w_, h_);
    for (uint16_t v : px) { epx::Color c = epx::from565(v); fputc(c.r, f); fputc(c.g, f); fputc(c.b, f); }
    fclose(f);
  }
};

struct Finger : epx::TouchInput {
  bool on = false;
  int x = 0, y = 0;
  bool read(int& tx, int& ty) override { if (on) { tx = x; ty = y; } return on; }
};

inline void run(epx::Stage& s, int ms) { for (int i = 0; i < ms; i += 16) { clockNow() += 16; s.update(); } }
inline void tap(epx::Stage& s, Finger& f, int x, int y) { f.on = true; f.x = x; f.y = y; run(s, 48); f.on = false; run(s, 48); }
inline void drag(epx::Stage& s, Finger& f, int x0, int y0, int x1, int y1, int ms = 160) { f.on = true; for (int t = 0; t <= ms; t += 16) { f.x = x0 + (x1 - x0) * t / ms; f.y = y0 + (y1 - y0) * t / ms; run(s, 16); } f.on = false; run(s, 32); }
