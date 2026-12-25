// Epixo graphics library. See LICENSE. https://epixo.nextbuilderdiy.workers.dev
// Numbers, colours and rectangles, and the few places where one chip differs from another.
#pragma once
#include <stddef.h>
#include <stdint.h>
#include <string.h>

#if defined(ARDUINO)
#include <Arduino.h>
#elif defined(ESP_PLATFORM)
#include "esp_timer.h"
#endif

#if defined(__AVR__)
#include <avr/pgmspace.h>
#if defined(FLASHEND) && FLASHEND < 0xFFFF
#error "Epixo needs at least 64 KB of program memory: an Arduino Mega 2560 or any 32-bit board. The Uno R3 and Nano have 32 KB."
#endif
#define EPX_ROM PROGMEM
#define EPX_SMALL 1
#elif defined(ESP8266)
#include <pgmspace.h>
#define EPX_ROM PROGMEM
#else
#define EPX_ROM
#endif

// How many pixels are drawn at a time, and how much work space shapes use. Define either before the build to change it.
#ifndef EPX_BAND_PIXELS
#if defined(__AVR__)
#define EPX_BAND_PIXELS 64
#elif defined(ESP8266)
#define EPX_BAND_PIXELS (240 * 16)
#elif defined(STM32F1xx) || defined(STM32F0xx) || defined(STM32G0xx) || defined(STM32L0xx) || defined(ARDUINO_ARCH_SAMD)
#define EPX_BAND_PIXELS (240 * 8)
#else
#define EPX_BAND_PIXELS (240 * 40)
#endif
#endif
#ifndef EPX_CELLS
#if defined(__AVR__)
#define EPX_CELLS 96
#elif defined(ESP8266) || defined(STM32F1xx) || defined(STM32F0xx) || defined(STM32G0xx) || defined(STM32L0xx) || defined(ARDUINO_ARCH_SAMD)
#define EPX_CELLS 512
#else
#define EPX_CELLS 1024
#endif
#endif

namespace epx {

inline uint8_t rom8(const void* p) {
#if defined(__AVR__) || defined(ESP8266)
  return pgm_read_byte(p);
#else
  return *static_cast<const uint8_t*>(p);
#endif
}
// Two bytes, low one first, at any address.
inline uint16_t rom16(const void* p) { const uint8_t* b = static_cast<const uint8_t*>(p); return uint16_t(rom8(b) | rom8(b + 1) << 8); }
inline uint32_t rom32(const void* p) { const uint8_t* b = static_cast<const uint8_t*>(p); return uint32_t(rom16(b)) | uint32_t(rom16(b + 2)) << 16; }

uint32_t now();

template <class T> constexpr T least(T a, T b) { return b < a ? b : a; }
template <class T> constexpr T most(T a, T b) { return a < b ? b : a; }
template <class T> constexpr T within(T v, T lo, T hi) { return v < lo ? lo : hi < v ? hi : v; }
constexpr int32_t size(int32_t v) { return v < 0 ? -v : v; }
template <class T> inline void swap(T& a, T& b) { T t = a; a = b; b = t; }

// A length, a position or an angle in degrees, in steps of 1/256. Whole numbers and decimals both turn into one, and a
// number written in the code is worked out while it compiles.
struct Fix {
  int32_t v;
  constexpr Fix() : v(0) {}
  constexpr Fix(int i) : v(int32_t(i) * 256) {}
  constexpr Fix(long i) : v(int32_t(i) * 256) {}
  constexpr Fix(unsigned i) : v(int32_t(i) * 256) {}
  constexpr Fix(unsigned long i) : v(int32_t(i) * 256) {}
  constexpr Fix(float f) : v(int32_t(f * 256.0f + (f < 0 ? -0.5f : 0.5f))) {}
  constexpr Fix(double f) : v(int32_t(f * 256.0 + (f < 0 ? -0.5 : 0.5))) {}
  static constexpr Fix raw(int32_t r) { return Fix(r, 0); }
  constexpr int floor() const { return int(v >> 8); }
  constexpr int ceil() const { return int((v + 255) >> 8); }
  constexpr int nearest() const { return int((v + 128) >> 8); }
  constexpr float real() const { return float(v) / 256.0f; }
  constexpr Fix operator-() const { return raw(-v); }
  Fix& operator+=(Fix o) { v += o.v; return *this; }
  Fix& operator-=(Fix o) { v -= o.v; return *this; }
 private:
  constexpr Fix(int32_t r, int) : v(r) {}
};
constexpr Fix operator+(Fix a, Fix b) { return Fix::raw(a.v + b.v); }
constexpr Fix operator-(Fix a, Fix b) { return Fix::raw(a.v - b.v); }
constexpr Fix operator*(Fix a, Fix b) { return Fix::raw(int32_t((int64_t(a.v) * b.v) >> 8)); }
constexpr Fix operator/(Fix a, Fix b) { return Fix::raw(int32_t((int64_t(a.v) * 256) / b.v)); }
constexpr bool operator<(Fix a, Fix b) { return a.v < b.v; }
constexpr bool operator>(Fix a, Fix b) { return a.v > b.v; }
constexpr bool operator<=(Fix a, Fix b) { return a.v <= b.v; }
constexpr bool operator>=(Fix a, Fix b) { return a.v >= b.v; }
constexpr bool operator==(Fix a, Fix b) { return a.v == b.v; }
constexpr bool operator!=(Fix a, Fix b) { return a.v != b.v; }

constexpr int32_t mul16(int32_t a, int32_t b) { return int32_t((int64_t(a) * b) >> 16); }

// Sine and cosine of an angle in degrees, where 65536 stands for 1. 0 points right and 90 points down.
int32_t sine(Fix degrees);
inline int32_t cosine(Fix degrees) { return sine(Fix::raw(degrees.v + 90 * 256)); }
uint32_t root(uint32_t v);
// The angle of a direction, where 65536 is a full turn.
uint16_t bearing(int32_t x, int32_t y);

// A colour written the way designers write it: 0x0A84FF.
struct Color {
  uint8_t r, g, b;
  constexpr Color() : r(0), g(0), b(0) {}
  constexpr Color(unsigned long hex) : r(uint8_t(hex >> 16)), g(uint8_t(hex >> 8)), b(uint8_t(hex)) {}
  constexpr Color(long hex) : Color((unsigned long)(hex)) {}
  constexpr Color(unsigned hex) : Color((unsigned long)(hex)) {}
  constexpr Color(int hex) : Color((unsigned long)(hex)) {}
  constexpr Color(uint8_t red, uint8_t green, uint8_t blue) : r(red), g(green), b(blue) {}
  constexpr uint16_t rgb565() const { return uint16_t((r & 0xF8) << 8 | (g & 0xFC) << 3 | b >> 3); }
  constexpr uint8_t light() const { return uint8_t((uint16_t(r) * 77 + uint16_t(g) * 150 + uint16_t(b) * 29) >> 8); }
  constexpr bool operator==(Color o) const { return r == o.r && g == o.g && b == o.b; }
  constexpr bool operator!=(Color o) const { return !(*this == o); }
};
constexpr uint8_t blend8(uint8_t a, uint8_t b, uint8_t t) { return uint8_t((a * uint16_t(255 - t) + b * uint16_t(t) + 127) / 255); }
constexpr Color mix(Color a, Color b, uint8_t t) { return Color(blend8(a.r, b.r, t), blend8(a.g, b.g, t), blend8(a.b, b.b, t)); }
constexpr Color from565(uint16_t c) { return Color(uint8_t((c >> 8 & 0xF8) | c >> 13), uint8_t((c >> 3 & 0xFC) | (c >> 9 & 3)), uint8_t((c << 3 & 0xF8) | (c >> 2 & 7))); }

struct Rect {
  int16_t x, y, w, h;
  constexpr Rect() : x(0), y(0), w(0), h(0) {}
  constexpr Rect(int X, int Y, int W, int H) : x(int16_t(X)), y(int16_t(Y)), w(int16_t(W)), h(int16_t(H)) {}
  constexpr int right() const { return x + w; }
  constexpr int bottom() const { return y + h; }
  constexpr bool empty() const { return w <= 0 || h <= 0; }
  constexpr bool has(int px, int py) const { return px >= x && py >= y && px < x + w && py < y + h; }
  constexpr bool meets(const Rect& o) const { return x < o.x + o.w && o.x < x + w && y < o.y + o.h && o.y < y + h; }
  constexpr Rect grown(int by) const { return Rect(x - by, y - by, w + 2 * by, h + 2 * by); }
  constexpr Rect moved(int dx, int dy) const { return Rect(x + dx, y + dy, w, h); }
  Rect both(const Rect& o) const {
    int l = most(x, o.x), t = most(y, o.y), r = least(right(), o.right()), b = least(bottom(), o.bottom());
    return r > l && b > t ? Rect(l, t, r - l, b - t) : Rect();
  }
  Rect around(const Rect& o) const {
    if (empty()) return o;
    if (o.empty()) return *this;
    int l = least(x, o.x), t = least(y, o.y), r = most(right(), o.right()), b = most(bottom(), o.bottom());
    return Rect(l, t, r - l, b - t);
  }
};

// Moves, turns and sizes a drawing. a, b, c and d are in steps of 1/65536.
struct Matrix {
  int32_t a, b, c, d;
  Fix e, f;
  constexpr Matrix() : a(65536), b(0), c(0), d(65536), e(0), f(0) {}
  constexpr Matrix(int32_t A, int32_t B, int32_t C, int32_t D, Fix E, Fix F) : a(A), b(B), c(C), d(D), e(E), f(F) {}
  static Matrix move(Fix x, Fix y) { return Matrix(65536, 0, 0, 65536, x, y); }
  static Matrix scale(float kx, float ky, Fix cx = 0, Fix cy = 0);
  static Matrix turn(Fix degrees, Fix cx = 0, Fix cy = 0);
  bool plain() const { return a == 65536 && !b && !c && d == 65536; }
  int32_t x(int32_t px, int32_t py) const { return mul16(a, px) + mul16(c, py) + e.v; }
  int32_t y(int32_t px, int32_t py) const { return mul16(b, px) + mul16(d, py) + f.v; }
  // First the other one, then this one.
  Matrix operator*(const Matrix& o) const;
};

}  // namespace epx
