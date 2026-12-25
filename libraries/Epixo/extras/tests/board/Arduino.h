// Just enough of Arduino for the drivers to run on a computer, with every byte going to a simulated display chip.
#pragma once
#include <math.h>
#include <stddef.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <algorithm>
#include <functional>
#include <string>
#include <vector>

#define HIGH 1
#define A0 36
#define LED_BUILTIN 2
inline int analogRead(int) { return 2048; }
#define LOW 0
#define OUTPUT 1
#define INPUT 0
#define INPUT_PULLUP 2
#define MSBFIRST 1
#define CHANGE 1
#define digitalPinToInterrupt(p) (p)

typedef std::string String;

// Names that Arduino takes for itself as macros on some boards. The library has to live with them.
#define bit(b) (1UL << (b))
#define abs(x) ((x) > 0 ? (x) : -(x))
#define round(x) ((x) >= 0 ? (long)((x) + 0.5) : (long)((x) - 0.5))
#define constrain(v, lo, hi) ((v) < (lo) ? (lo) : ((v) > (hi) ? (hi) : (v)))
#define radians(d) ((d) * DEG_TO_RAD)
#define degrees(r) ((r) * RAD_TO_DEG)
#define sq(x) ((x) * (x))
#define lowByte(w) ((uint8_t)((w) & 0xff))
#define highByte(w) ((uint8_t)((w) >> 8))
#define bitRead(v, b) (((v) >> (b)) & 0x01)
#define word(...) makeWord(__VA_ARGS__)
#define DEG_TO_RAD 0.017453292519943295
#define RAD_TO_DEG 57.29577951308232
#define PI 3.1415926535897932384626433832795
#define IRAM_ATTR
#define DEC 10
#define HEX 16
#define DEFAULT 1
#define EXTERNAL 0
#define INTERNAL 2
#define F(s) (s)

struct Chip {
  virtual void byte(uint8_t v, bool data) = 0;
  virtual bool busy() { return false; }
  int cs = 5, dc = 6, busyPin = -1;
};
extern Chip* chip;
extern int pins[64];
extern uint32_t clockMs;
extern void (*edges[64])();

inline uint32_t millis() { return ++clockMs; }
inline uint32_t micros() { return millis() * 1000; }
inline void delay(uint32_t ms) { clockMs += ms; }
inline void pinMode(int p, int mode) { if (mode == INPUT_PULLUP) pins[p] = 1; }
inline void digitalWrite(int p, int v) { pins[p] = v; }
inline int digitalRead(int p) { return chip && p == chip->busyPin ? chip->busy() : pins[p]; }
inline void analogWrite(int p, int v) { pins[p] = v; }
inline long random(long n) { return n > 0 ? rand() % n : 0; }
inline long random(long a, long b) { return a + random(b - a); }
inline void noInterrupts() {}
inline void interrupts() {}
inline void attachInterrupt(int p, void (*f)(), int) { edges[p] = f; }

struct SerialPort {
  void begin(long) {}
  void print(const char* s) { fputs(s, stdout); }
  void print(double v, int decimals = 2) { printf("%.*f", decimals, v); }
  void println(const char* s = "") { puts(s); }
};
extern SerialPort Serial;
