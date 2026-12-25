// I2C on any Arduino board: epx::I2cBus bus; or epx::I2cBus bus(0x3D);
#pragma once
#include <Wire.h>

#include "Bus.h"

namespace epx {

// How many bytes one I2C message can carry.
#ifndef EPX_WIRE
#if defined(ARDUINO_ARCH_ESP32) || defined(ARDUINO_ARCH_ESP8266) || defined(ARDUINO_ARCH_RP2040)
#define EPX_WIRE 128
#else
#define EPX_WIRE 32
#endif
#endif

class I2cBus : public Bus {
 public:
  I2cBus(int address = 0x3C, int rst = -1, uint32_t hz = 0, TwoWire& wire = Wire) : Bus(rst), wire_(wire), hz_(hz), address_(uint8_t(address)) {}
  // Other pins than the board's own, on chips that can move them.
  I2cBus& pins(int sda, int scl) { sda_ = int16_t(sda); scl_ = int16_t(scl); return *this; }

  bool begin(uint32_t hz) override {
    if (!hz_) hz_ = least(hz, uint32_t(400000));
#if defined(ARDUINO_ARCH_ESP32) || defined(ARDUINO_ARCH_ESP8266)
    if (sda_ >= 0) wire_.begin(int(sda_), int(scl_)); else wire_.begin();
#else
#if (defined(ARDUINO_ARCH_RP2040) && !defined(ARDUINO_ARCH_MBED)) || defined(ARDUINO_ARCH_STM32)
    if (sda_ >= 0) { wire_.setSDA(sda_); wire_.setSCL(scl_); }
#endif
    wire_.begin();
#endif
    wire_.setClock(hz_);
    wire_.beginTransmission(address_);
    return wire_.endTransmission() == 0;
  }
  void send(uint8_t command, const uint8_t* values, size_t n) override {
    wire_.beginTransmission(address_);
    wire_.write(uint8_t(0x00));
    wire_.write(command);
    for (size_t i = 0; i < n; i++) wire_.write(values[i]);
    wire_.endTransmission();
  }
  void orders(const uint8_t* bytes, size_t n) override { parts(0x00, bytes, n); }
  void data(uint8_t* bytes, size_t n) override { parts(0x40, bytes, n); }

 private:
  void parts(uint8_t kind, const uint8_t* bytes, size_t n) {
    while (n) {
      size_t k = least(n, size_t(EPX_WIRE - 1));
      wire_.beginTransmission(address_);
      wire_.write(kind);
      wire_.write(bytes, k);
      wire_.endTransmission();
      bytes += k; n -= k;
    }
  }
  TwoWire& wire_;
  uint32_t hz_;
  int16_t sda_ = -1, scl_ = -1;
  uint8_t address_;
};

}  // namespace epx
