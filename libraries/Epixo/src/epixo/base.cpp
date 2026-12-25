#include "base.h"

#if !defined(ARDUINO) && !defined(ESP_PLATFORM)
extern "C" uint32_t epx_millis();
#endif

namespace epx {

uint32_t now() {
#if defined(ARDUINO)
  return millis();
#elif defined(ESP_PLATFORM)
  return uint32_t(esp_timer_get_time() / 1000);
#else
  return epx_millis();
#endif
}

// A quarter of a sine wave in 64 steps.
static const uint8_t WAVE[] EPX_ROM = {
    0x00, 0x00, 0x48, 0x06, 0x90, 0x0C, 0xD5, 0x12, 0x18, 0x19, 0x56, 0x1F, 0x90, 0x25, 0xC4, 0x2B, 0xF1, 0x31, 0x17, 0x38, 0x34, 0x3E, 0x47, 0x44, 0x50, 0x4A,
    0x4D, 0x50, 0x3E, 0x56, 0x22, 0x5C, 0xF8, 0x61, 0xBE, 0x67, 0x74, 0x6D, 0x1A, 0x73, 0xAD, 0x78, 0x2F, 0x7E, 0x9C, 0x83, 0xF6, 0x88, 0x3A, 0x8E, 0x68, 0x93,
    0x80, 0x98, 0x80, 0x9D, 0x68, 0xA2, 0x36, 0xA7, 0xEB, 0xAB, 0x86, 0xB0, 0x05, 0xB5, 0x68, 0xB9, 0xAF, 0xBD, 0xD8, 0xC1, 0xE4, 0xC5, 0xD1, 0xC9, 0x9F, 0xCD,
    0x4D, 0xD1, 0xDB, 0xD4, 0x48, 0xD8, 0x94, 0xDB, 0xBE, 0xDE, 0xC6, 0xE1, 0xAA, 0xE4, 0x6C, 0xE7, 0x0A, 0xEA, 0x83, 0xEC, 0xD9, 0xEE, 0x09, 0xF1, 0x14, 0xF3,
    0xFA, 0xF4, 0xBA, 0xF6, 0x54, 0xF8, 0xC8, 0xF9, 0x15, 0xFB, 0x3B, 0xFC, 0x3B, 0xFD, 0x13, 0xFE, 0xC4, 0xFE, 0x4E, 0xFF, 0xB1, 0xFF, 0xEC, 0xFF};

static uint32_t wave(int i) { return i >= 64 ? 65536u : rom16(WAVE + 2 * i); }

int32_t sine(Fix degrees) {
  int32_t a = degrees.v % (360L * 256L);
  if (a < 0) a += 360L * 256L;
  bool down = a >= 180L * 256L;
  if (down) a -= 180L * 256L;
  if (a > 90L * 256L) a = 180L * 256L - a;
  uint32_t p = uint32_t(a) * 128L / 45;  // 0 to 65536 over a quarter turn
  int i = int(p >> 10);
  uint32_t lo = wave(i), hi = wave(i + 1);
  int32_t s = int32_t(lo + ((hi - lo) * (p & 1023) >> 10));
  return down ? -s : s;
}

uint32_t root(uint32_t v) {
#if defined(__XTENSA__) || defined(__ARM_FP) || !defined(ARDUINO)
  return uint32_t(__builtin_sqrtf(float(v)));
#else
  uint32_t r = 0, bit = 1UL << 30;
  while (bit > v) bit >>= 2;
  while (bit) {
    if (v >= r + bit) { v -= r + bit; r = (r >> 1) + bit; } else r >>= 1;
    bit >>= 2;
  }
  return r;
#endif
}

uint16_t bearing(int32_t x, int32_t y) {
  uint32_t ax = uint32_t(x < 0 ? -x : x), ay = uint32_t(y < 0 ? -y : y);
  if (!ax && !ay) return 0;
  bool steep = ay > ax;
  uint32_t lo = steep ? ax : ay, hi = steep ? ay : ax;
  while (hi >= 65536) { hi >>= 1; lo >>= 1; }
  uint32_t t = (lo << 15) / hi;  // 0 to 32768
  // atan(t) is close to t * (8192 + (1 - t) * (2560 + 680t)), within 0.09 degrees.
  uint32_t k = 8192 + (((32768 - t) * (2560 + ((t * 680) >> 15))) >> 15);
  uint32_t a = (t * k) >> 15;
  if (steep) a = 16384 - a;
  if (x < 0) a = 32768 - a;
  if (y < 0) a = 65536 - a;
  return uint16_t(a);
}

Matrix Matrix::scale(float kx, float ky, Fix cx, Fix cy) {
  Matrix m(int32_t(kx * 65536), 0, 0, int32_t(ky * 65536), 0, 0);
  m.e = Fix::raw(cx.v - mul16(m.a, cx.v));
  m.f = Fix::raw(cy.v - mul16(m.d, cy.v));
  return m;
}
Matrix Matrix::turn(Fix degrees, Fix cx, Fix cy) {
  int32_t s = sine(degrees), c = cosine(degrees);
  return Matrix(c, s, -s, c, Fix::raw(cx.v - mul16(c, cx.v) + mul16(s, cy.v)), Fix::raw(cy.v - mul16(s, cx.v) - mul16(c, cy.v)));
}
Matrix Matrix::operator*(const Matrix& o) const {
  return Matrix(mul16(a, o.a) + mul16(c, o.b), mul16(b, o.a) + mul16(d, o.b), mul16(a, o.c) + mul16(c, o.d), mul16(b, o.c) + mul16(d, o.d), Fix::raw(x(o.e.v, o.f.v)), Fix::raw(y(o.e.v, o.f.v)));
}

}  // namespace epx
