#pragma once
#include <Arduino.h>
struct TwoWire {
  std::vector<uint8_t> out;
  uint8_t to = 0, reg = 0;
  uint8_t memory[256] = {};
  size_t at = 0;
  void begin() {}
  void setClock(uint32_t) {}
  void beginTransmission(uint8_t a) { to = a; out.clear(); }
  size_t write(uint8_t v) { out.push_back(v); return 1; }
  size_t write(const uint8_t* b, size_t n) { out.insert(out.end(), b, b + n); return n; }
  uint8_t endTransmission(bool = true);
  uint8_t requestFrom(uint8_t, uint8_t n) { at = 0; return n; }
  int read() { return memory[uint8_t(reg + at++)]; }
};
extern TwoWire Wire;
