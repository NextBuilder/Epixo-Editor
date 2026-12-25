// Fast SPI for the ESP32 family, on Arduino and on ESP-IDF. One strip is sent while the next one is being drawn.
//   epx::DmaBus bus(CS, DC, RST, SCK, MOSI);                 ordinary SPI
//   epx::QspiBus bus(CS, SCK, D0, D1, D2, D3, RST);          four data lines, for most AMOLED displays
#pragma once
#if !defined(ESP_PLATFORM)
#error "DmaBus and QspiBus are for the ESP32 family. Use SpiBus on other boards."
#endif
#include "driver/spi_master.h"
#include "esp_heap_caps.h"

#include "Bus.h"

namespace epx {

class DmaBus : public Bus {
 public:
  DmaBus(int cs, int dc, int rst, int sck, int mosi, uint32_t hz = 0, spi_host_device_t host = SPI2_HOST) : Bus(rst), hz_(hz), host_(host), cs_(int16_t(cs)), dc_(int16_t(dc)), sck_(int16_t(sck)) { d_[0] = int16_t(mosi); }
  // Shares the wires with something that set them up already, such as an SD card.
  DmaBus& shared() { shared_ = true; return *this; }

  bool begin(uint32_t hz) override {
    if (dev_) return true;
    if (!hz_) hz_ = hz;
    pinOut(cs_, true);
    pinOut(dc_, true);
    if (!shared_) {
      spi_bus_config_t b = {};
      b.mosi_io_num = d_[0];
      b.miso_io_num = d_[1];
      b.sclk_io_num = sck_;
      b.quadwp_io_num = d_[2];
      b.quadhd_io_num = d_[3];
      b.max_transfer_sz = ROOM + 16;
      b.flags = SPICOMMON_BUSFLAG_MASTER | (four() ? SPICOMMON_BUSFLAG_QUAD : 0);
      if (spi_bus_initialize(host_, &b, SPI_DMA_CH_AUTO) != ESP_OK) return false;
    }
    spi_device_interface_config_t c = {};
    c.command_bits = four() ? 8 : 0;
    c.address_bits = four() ? 24 : 0;
    c.mode = cs_ < 0 ? 3 : 0;
    c.clock_speed_hz = int(hz_);
    c.spics_io_num = -1;
    c.queue_size = 1;
    c.flags = SPI_DEVICE_HALFDUPLEX | SPI_DEVICE_NO_DUMMY;
    if (spi_bus_add_device(host_, &c, &dev_) != ESP_OK) return false;
    for (uint8_t*& r : room_) if (!(r = static_cast<uint8_t*>(heap_caps_malloc(ROOM, MALLOC_CAP_DMA | MALLOC_CAP_INTERNAL)))) return false;
    return true;
  }
  void start() override { spi_device_acquire_bus(dev_, portMAX_DELAY); open_ = true; }
  void stop() override { if (!open_) return; settle(); pinSet(cs_, true); open_ = false; spi_device_release_bus(dev_); }

  void send(uint8_t command, const uint8_t* values, size_t n) override {
    settle();
    pinSet(cs_, true);
    first_ = true;
    if (four() && command == RAM) return;  // goes out with the picture itself
    pinSet(cs_, false);
    if (four()) small(0x02, uint32_t(command) << 8, values, n);
    else { pinSet(dc_, false); small(0, 0, &command, 1); pinSet(dc_, true); if (n) small(0, 0, values, n); }
    if (!open_) pinSet(cs_, true);
  }
  void orders(const uint8_t* bytes, size_t n) override {
    settle();
    pinSet(cs_, false);
    pinSet(dc_, false);
    small(0, 0, bytes, n);
    pinSet(dc_, true);
    if (!open_) pinSet(cs_, true);
  }
  void data(uint8_t* bytes, size_t n) override { flow(bytes, n, false); }
  void pixels(uint16_t* p, size_t n) override { flow(reinterpret_cast<uint8_t*>(p), n * 2, true); }

 protected:
  static const size_t ROOM = 8 * 1024;
  static const uint8_t RAM = 0x2C;
  bool four() const { return d_[1] >= 0; }
  void small(uint8_t cmd, uint32_t addr, const uint8_t* bytes, size_t n) {
    do {
      size_t k = least(n, size_t(64));
      spi_transaction_t t = {};
      t.cmd = cmd;
      t.addr = addr;
      t.length = k * 8;
      if (k) { memcpy(room_[turn_], bytes, k); t.tx_buffer = room_[turn_]; bytes += k; }
      spi_device_polling_transmit(dev_, &t);
      n -= k;
    } while (n);
  }
  // Waits for the piece that is still on its way.
  void settle() {
    if (!busy_) return;
    spi_transaction_t* t;
    spi_device_get_trans_result(dev_, &t, portMAX_DELAY);
    busy_ = false;
  }
  void flow(const uint8_t* bytes, size_t n, bool turn) {
    while (n) {
      size_t k = least(n, ROOM);
      uint8_t* to = room_[turn_];
      memcpy(to, bytes, k);
      if (turn) for (size_t i = 0; i < k; i += 4) { uint32_t& v = *reinterpret_cast<uint32_t*>(to + i); v = (v >> 8 & 0x00FF00FF) | (v << 8 & 0xFF00FF00); }
      settle();
      job_ = {};
      job_.base.length = k * 8;
      job_.base.tx_buffer = to;
      if (four()) {
        job_.base.flags = SPI_TRANS_MODE_QIO;
        if (first_) { job_.base.cmd = 0x32; job_.base.addr = uint32_t(RAM) << 8; }
        // The rest follows without a new command, while the display stays selected.
        else job_.base.flags |= SPI_TRANS_VARIABLE_CMD | SPI_TRANS_VARIABLE_ADDR | SPI_TRANS_VARIABLE_DUMMY;
      }
      first_ = false;
      pinSet(cs_, false);
      spi_device_queue_trans(dev_, &job_.base, portMAX_DELAY);
      busy_ = true;
      turn_ ^= 1;
      bytes += k; n -= k;
    }
    if (!open_) { settle(); pinSet(cs_, true); }
  }
  DmaBus(int cs, int rst, int sck, uint32_t hz, spi_host_device_t host) : Bus(rst), hz_(hz), host_(host), cs_(int16_t(cs)), sck_(int16_t(sck)) {}
  spi_device_handle_t dev_ = nullptr;
  spi_transaction_ext_t job_ = {};
  uint8_t* room_[2] = {nullptr, nullptr};
  uint32_t hz_;
  spi_host_device_t host_;
  int16_t cs_, dc_ = -1, sck_, d_[4] = {-1, -1, -1, -1};
  uint8_t turn_ = 0;
  bool first_ = true, shared_ = false, open_ = false, busy_ = false;
};

class QspiBus : public DmaBus {
 public:
  QspiBus(int cs, int sck, int d0, int d1, int d2, int d3, int rst = -1, uint32_t hz = 0, spi_host_device_t host = SPI2_HOST) : DmaBus(cs, rst, sck, hz, host) {
    d_[0] = int16_t(d0); d_[1] = int16_t(d1); d_[2] = int16_t(d2); d_[3] = int16_t(d3);
  }
};

}  // namespace epx
