// Simulated display chips. They follow their data sheets: windows, address order, memory layout and colour formats.
#pragma once
#include <Arduino.h>
#include <SPI.h>
#include <Wire.h>
#include <driver/spi_master.h>
#include <epixo/base.h>

#include <cstdio>
#include <cstdlib>

using epx::Color;
using epx::from565;

Chip* chip;
int pins[64];
uint32_t clockMs = 1000;
void (*edges[64])();
SPIClass SPI;
TwoWire Wire;
SerialPort Serial;
void SPIClass::bad(const char* what) { printf("FAIL %s\n", what); exit(1); }
uint8_t TwoWire::endTransmission(bool) {
  if (chip && to == 0x3C) for (size_t i = 1; i < out.size(); i++) chip->byte(out[i], out[0] == 0x40);
  else if (!out.empty()) reg = out.back();
  return 0;
}

// The ESP32's SPI driver. A queued piece leaves only when it is waited for, so a buffer used again too early shows.
static spi_transaction_t* waiting = nullptr;
inline void leave(spi_transaction_t* t) {
  bool four = t->flags & SPI_TRANS_MODE_QIO || t->cmd == 0x02;
  if (pins[chip->cs]) SPIClass::bad("sent while the chip was not selected");
  if (four && !(t->flags & SPI_TRANS_VARIABLE_CMD)) chip->byte(uint8_t(t->addr >> 8), false);
  for (size_t i = 0; i < t->length / 8; i++) chip->byte(static_cast<const uint8_t*>(t->tx_buffer)[i], four || pins[chip->dc]);
}
esp_err_t spi_device_queue_trans(spi_device_handle_t, spi_transaction_t* t, uint32_t) { if (waiting) SPIClass::bad("queued twice"); waiting = t; return ESP_OK; }
esp_err_t spi_device_get_trans_result(spi_device_handle_t, spi_transaction_t** t, uint32_t) { leave(waiting); *t = waiting; waiting = nullptr; return ESP_OK; }
esp_err_t spi_device_polling_transmit(spi_device_handle_t, spi_transaction_t* t) { if (waiting) SPIClass::bad("sent before the last piece had left"); leave(t); return ESP_OK; }

// Everything with commands 2A, 2B, 2C and 36.
struct Mipi : Chip {
  int w, h, c = -1, bytes = 0, x0 = 0, x1 = 0, y0 = 0, y1 = 0, x = 0, y = 0, mad = 0, outside = 0;
  uint8_t v[16];
  bool on = false, awake = false;
  int format = 0;
  std::vector<uint32_t> px;
  Mipi(int W, int H) : w(W), h(H), px(size_t(W * H), 0x123456) {}
  void byte(uint8_t b, bool data) override {
    if (!data) { c = b; bytes = 0; if (b == 0x2C) { x = x0; y = y0; } if (b == 0x29) on = true; if (b == 0x11) awake = true; return; }
    if (c == 0x2C) {
      v[bytes++] = b;
      int need = (format & 7) == 6 ? 3 : 2;
      if (bytes < need) return;
      bytes = 0;
      uint32_t rgb = need == 3 ? uint32_t(v[0]) << 16 | v[1] << 8 | v[2] : [&] { Color k = from565(uint16_t(v[0] << 8 | v[1])); return uint32_t(k.r) << 16 | k.g << 8 | k.b; }();
      int cx = x, cy = y;
      if (mad & 0x20) std::swap(cx, cy);
      if (mad & 0x40) cx = w - 1 - cx;
      if (mad & 0x80) cy = h - 1 - cy;
      if (cx >= 0 && cy >= 0 && cx < w && cy < h) px[size_t(cy * w + cx)] = rgb; else outside++;
      if (++x > x1) { x = x0; if (++y > y1) y = y0; }
      return;
    }
    if (bytes < 16) v[bytes] = b;
    bytes++;
    if (c == 0x36) mad = b;
    if (c == 0x3A) format = b;
    if (c == 0x2A && bytes == 4) { x0 = v[0] << 8 | v[1]; x1 = v[2] << 8 | v[3]; }
    if (c == 0x2B && bytes == 4) { y0 = v[0] << 8 | v[1]; y1 = v[2] << 8 | v[3]; }
  }
};

struct Chip1351 : Chip {
  int c = -1, bytes = 0, x0 = 0, x1 = 0, y0 = 0, y1 = 0, x = 0, y = 0, remap = 0, line = 0;
  uint8_t v[4];
  std::vector<uint32_t> ram = std::vector<uint32_t>(128 * 128);
  void byte(uint8_t b, bool data) override {
    if (!data) { c = b; bytes = 0; if (b == 0x5C) { x = x0; y = y0; } return; }
    if (c == 0x5C) {
      v[bytes++] = b;
      if (bytes < 2) return;
      bytes = 0;
      Color k = from565(uint16_t(v[0] << 8 | v[1]));
      ram[size_t(y * 128 + ((remap & 2) ? 127 - x : x))] = uint32_t(k.r) << 16 | k.g << 8 | k.b;
      if (remap & 1) { if (++y > y1) { y = y0; if (++x > x1) x = x0; } } else if (++x > x1) { x = x0; if (++y > y1) y = y0; }
      return;
    }
    if (bytes < 4) v[bytes] = b;
    bytes++;
    if (c == 0xA0) remap = b;
    if (c == 0xA1) line = b & 127;
    if (c == 0x15 && bytes == 2) { x0 = v[0]; x1 = v[1]; }
    if (c == 0x75 && bytes == 2) { y0 = v[0]; y1 = v[1]; }
  }
  // With the usual remap of 0x74 the first memory row is at the top.
  uint32_t seen(int X, int Y) const { return ram[size_t(((remap & 16) ? Y : 127 - Y) * 128 + X)]; }
};

struct PageOled : Chip {
  int page = 0, col = 0, skip = 0, need = 0, order = 0;
  bool columnsTurned = false, rowsTurned = false, on = false;
  int memory;
  std::vector<uint8_t> ram;
  explicit PageOled(int m) : memory(m), ram(size_t(m * 16), 0x55) {}
  void byte(uint8_t b, bool data) override {
    if (data) { if (col < memory) ram[size_t(page * memory + col)] = b; col++; return; }
    if (need) { need--; return; }
    if (b >= 0xB0 && b < 0xC0) page = b & 15;
    else if (b < 0x10) col = (col & 0xF0) | b;
    else if (b < 0x20) col = (col & 15) | (b & 15) << 4;
    else if (b == 0xA0 || b == 0xA1) columnsTurned = b & 1;
    else if (b == 0xC0 || b == 0xC8) rowsTurned = b & 8;
    else if (b == 0xAF) on = true;
    // SH1107 sets its page mode with 20 alone, SSD1306 with one more byte.
    else if (b == 0x81 || b == 0xD5 || b == 0xA8 || b == 0xD3 || b == 0x8D || b == 0xDA || b == 0xD9 || b == 0xDB || b == 0xAD || b == 0xDC) need = 1;
  }
  bool dot(int c, int r) const { return ram[size_t(r / 8 * memory + c)] >> (r & 7) & 1; }
};

struct Grey1327 : Chip {
  int need = 0, c = 0, n = 0, x0 = 0, x1 = 63, y0 = 0, y1 = 127, x = 0, y = 0;
  std::vector<uint8_t> px = std::vector<uint8_t>(128 * 128);
  void byte(uint8_t b, bool data) override {
    if (data) { px[size_t(y * 128 + x * 2)] = b >> 4; px[size_t(y * 128 + x * 2 + 1)] = b & 15; if (++x > x1) { x = x0; if (++y > y1) y = y0; } return; }
    if (need) {
      if (c == 0x15) { if (n++ == 0) x = x0 = b; else x1 = b; }
      if (c == 0x75) { if (n++ == 0) y = y0 = b; else y1 = b; }
      need--;
      return;
    }
    c = b; n = 0;
    need = b == 0x15 || b == 0x75 ? 2 : b == 0xAE || b == 0xAF || b == 0xA4 || b == 0xB9 ? 0 : 1;
  }
};

struct Grey1322 : Chip {
  int c = 0, n = 0, x0 = 0, x1 = 0, y0 = 0, y1 = 0, x = 0, y = 0;
  std::vector<uint8_t> px = std::vector<uint8_t>(480 * 128);
  void byte(uint8_t b, bool data) override {
    if (!data) { c = b; n = 0; if (b == 0x5C) { x = x0 * 4; y = y0; } return; }
    if (c == 0x15) { if (n++) x1 = b; else x0 = b; }
    if (c == 0x75) { if (n++) y1 = b; else y0 = b; }
    if (c == 0x5C) { px[size_t(y * 480 + x)] = b >> 4; px[size_t(y * 480 + x + 1)] = b & 15; x += 2; if (x > x1 * 4 + 3) { x = x0 * 4; if (++y > y1) y = y0; } }
  }
};

// SSD1680 and SSD1677: two memories of one bit, shown when asked.
struct Paper1680 : Chip {
  int w, h, c = -1, n = 0, xs = 0, xe = 0, ys = 0, ye = 0, x = 0, y = 0, entry = 3, updates = 0, quick = 0, bypass = 0, wait = 0;
  bool large;
  uint8_t v[8], mode = 0;
  std::vector<uint8_t> a, b, glass;
  Paper1680(int W, int H) : w((W + 7) / 8), h(H), large(W > 400), a(size_t(w * H), 0x3C), b(size_t(w * H), 0x3C), glass(size_t(w * H * 8), 9) { busyPin = 7; }
  bool busy() override { return wait > 0 ? wait-- : 0; }
  void byte(uint8_t d, bool data) override {
    if (!data) {
      c = d; n = 0;
      if (d == 0x12) { entry = 3; wait = 2; }
      if (d == 0x20) {
        updates++;
        wait = 5;
        for (int i = 0; i < w * h * 8; i++) {
          bool now = a[size_t(i / 8)] >> (7 - i % 8) & 1, old = !(bypass & 0x40) && (b[size_t(i / 8)] >> (7 - i % 8) & 1);
          if (mode == 0xF7) glass[size_t(i)] = b.empty() ? now : uint8_t(now | (!(bypass & 0x40) && old ? 2 : 0));
          else if (now != (b[size_t(i / 8)] >> (7 - i % 8) & 1)) glass[size_t(i)] = now;  // a quick update moves only what changed
        }
        if (mode != 0xF7) quick++;
      }
      return;
    }
    if (c == 0x24 || c == 0x26) {
      if (x < 0 || x >= w || y < 0 || y >= h) { printf("FAIL e-paper written outside its memory %d %d\n", x, y); exit(1); }
      (c == 0x24 ? a : b)[size_t(y * w + x)] = d;
      if (++x > xe) { x = xs; y += entry & 2 ? 1 : -1; }
      return;
    }
    if (n < 8) v[n] = d;
    n++;
    if (c == 0x11) entry = d;
    if (c == 0x22) mode = d;
    if (c == 0x21 && n == 1) bypass = d;
    if (c == 0x44) { if (large) { if (n == 4) { xs = (v[0] | v[1] << 8) / 8; xe = (v[2] | v[3] << 8) / 8; } } else if (n == 2) { xs = v[0]; xe = v[1]; } }
    if (c == 0x45 && n == 4) { ys = v[0] | v[1] << 8; ye = v[2] | v[3] << 8; }
    if (c == 0x4E && n == (large ? 2 : 1)) x = large ? (v[0] | v[1] << 8) / 8 : v[0];
    if (c == 0x4F && n == 2) y = v[0] | v[1] << 8;
  }
  // The large panel hangs upside down in its chip.
  uint8_t seen(int X, int Y) const { return glass[size_t((large ? h - 1 - Y : Y) * w * 8 + X)]; }
};

struct Paper8179 : Chip {
  int c = -1, n = 0, x0 = 0, x1 = 0, y0 = 0, y1 = 0, x = 0, y = 0;
  uint8_t v[16];
  std::vector<uint8_t> ram = std::vector<uint8_t>(100 * 480), glass = std::vector<uint8_t>(800 * 480, 9);
  Paper8179() { busyPin = 7; }
  bool busy() override { return true; }
  void byte(uint8_t d, bool data) override {
    if (!data) { c = d; n = 0; if (d == 0x13) { x = x0; y = y0; } if (d == 0x12) for (int i = 0; i < 800 * 480; i++) glass[size_t(i)] = ram[size_t(i / 8)] >> (7 - i % 8) & 1; return; }
    if (c == 0x13) { ram[size_t(y * 100 + x)] = d; if (++x > x1) { x = x0; y++; } return; }
    if (n < 16) v[n] = d;
    n++;
    if (c == 0x90 && n == 9) { x0 = (v[0] << 8 | v[1]) / 8; x1 = (v[2] << 8 | v[3]) / 8; y0 = v[4] << 8 | v[5]; y1 = v[6] << 8 | v[7]; }
  }
};

struct PaperInks : Chip {
  int w, h, bits, c = -1;
  std::vector<uint8_t> in;
  PaperInks(int W, int H, int b) : w(W), h(H), bits(b) { busyPin = 7; }
  bool busy() override { return true; }
  void byte(uint8_t d, bool data) override { if (!data) { c = d; if (d == 0x10) in.clear(); } else if (c == 0x10) for (int s = 8 - bits; s >= 0; s -= bits) in.push_back(uint8_t(d >> s & ((1 << bits) - 1))); }
};
