#pragma once
#include <Arduino.h>
#define SPI_MODE0 0
#define SPI_MODE3 3
struct SPISettings { SPISettings(uint32_t, int, int) {} };
struct SPIClass {
  bool open = false;
  void begin() {}
  void beginTransaction(SPISettings) { if (open) bad("nested transaction"); open = true; }
  void endTransaction() { open = false; }
  uint8_t transfer(uint8_t v) { if (!open) bad("sent outside a transaction"); if (pins[chip->cs]) bad("sent while the chip was not selected"); chip->byte(v, pins[chip->dc]); return 0; }
  uint16_t transfer16(uint16_t v) { transfer(uint8_t(v >> 8)); transfer(uint8_t(v)); return 0; }
  void transfer(void* b, size_t n) { for (size_t i = 0; i < n; i++) transfer(static_cast<uint8_t*>(b)[i]); memset(b, 0xA5, n); }
  static void bad(const char* what);
};
extern SPIClass SPI;
