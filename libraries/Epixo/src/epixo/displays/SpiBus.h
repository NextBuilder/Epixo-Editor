// SPI on any Arduino board: epx::SpiBus bus(CS, DC, RST);
#pragma once
#include <SPI.h>

#include "Bus.h"

namespace epx {

#if defined(ARDUINO_ARCH_RP2040) && !defined(ARDUINO_ARCH_MBED)
typedef SPIClassRP2040 Spi;
#else
typedef SPIClass Spi;
#endif

class SpiBus : public Bus {
 public:
  // Use -1 for a pin the display does not have. 'hz' of 0 picks the display's own speed.
  SpiBus(int cs, int dc, int rst = -1, uint32_t hz = 0, Spi& spi = SPI) : Bus(rst), spi_(spi), hz_(hz), cs_(int16_t(cs)), dc_(int16_t(dc)) {}
  // Other pins than the board's own, on chips that can move them: ESP32, Raspberry Pi Pico and STM32.
  SpiBus& pins(int sck, int mosi, int miso = -1) { sck_ = int16_t(sck); mosi_ = int16_t(mosi); miso_ = int16_t(miso); return *this; }

  bool begin(uint32_t hz) override {
    if (!hz_) hz_ = hz;
    pinOut(cs_, true);
    pinOut(dc_, true);
#if defined(ARDUINO_ARCH_ESP32)
    spi_.begin(sck_, miso_, mosi_, -1);
#elif defined(ARDUINO_ARCH_RP2040) && !defined(ARDUINO_ARCH_MBED)
    if (sck_ >= 0) spi_.setSCK(pin_size_t(sck_));
    if (mosi_ >= 0) spi_.setTX(pin_size_t(mosi_));
    if (miso_ >= 0) spi_.setRX(pin_size_t(miso_));
    spi_.begin();
#elif defined(ARDUINO_ARCH_STM32)
    if (sck_ >= 0) spi_.setSCLK(uint32_t(sck_));
    if (mosi_ >= 0) spi_.setMOSI(uint32_t(mosi_));
    if (miso_ >= 0) spi_.setMISO(uint32_t(miso_));
    spi_.begin();
#else
    spi_.begin();
#endif
    return true;
  }
  void start() override { open(); open_ = true; }
  void stop() override { if (open_) { open_ = false; shut(); } }
  void send(uint8_t command, const uint8_t* values, size_t n) override {
    if (!open_) open();
    pinSet(dc_, false);
    spi_.transfer(command);
    pinSet(dc_, true);
    for (size_t i = 0; i < n; i++) spi_.transfer(values[i]);
    if (!open_) shut();
  }
  void orders(const uint8_t* bytes, size_t n) override {
    if (!open_) open();
    pinSet(dc_, false);
    for (size_t i = 0; i < n; i++) spi_.transfer(bytes[i]);
    pinSet(dc_, true);
    if (!open_) shut();
  }
  void data(uint8_t* bytes, size_t n) override {
    if (!open_) open();
#if defined(ARDUINO_ARCH_ESP32) || defined(ARDUINO_ARCH_ESP8266)
    spi_.writeBytes(bytes, uint32_t(n));
#elif defined(ARDUINO_ARCH_RP2040) && !defined(ARDUINO_ARCH_MBED)
    spi_.transfer(bytes, nullptr, n);
#else
    // These chips take the size as 16 bits, and write what comes back over the bytes.
    while (n) { size_t k = least(n, size_t(4096)); spi_.transfer(bytes, k); bytes += k; n -= k; }
#endif
    if (!open_) shut();
  }
#if defined(ARDUINO_ARCH_ESP32)
  void pixels(uint16_t* p, size_t n) override {
    if (!open_) open();
    spi_.writePixels(p, uint32_t(n * 2));  // turns the bytes round by itself
    if (!open_) shut();
  }
#endif

 private:
  // A display without a CS pin listens only in mode 3.
  void open() { spi_.beginTransaction(SPISettings(hz_, MSBFIRST, cs_ < 0 ? SPI_MODE3 : SPI_MODE0)); pinSet(cs_, false); }
  void shut() { pinSet(cs_, true); spi_.endTransaction(); }
  Spi& spi_;
  uint32_t hz_;
  int16_t cs_, dc_, sck_ = -1, mosi_ = -1, miso_ = -1;
  bool open_ = false;
};

}  // namespace epx
