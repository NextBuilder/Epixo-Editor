// The wires between the board and a display.
#pragma once
#include "pins.h"

namespace epx {

class Bus {
 public:
  // 'hz' is the fastest speed the display allows. A speed you chose yourself wins.
  virtual bool begin(uint32_t hz) = 0;
  // Everything between these two belongs together, and nothing else may use the wires.
  virtual void start() {}
  virtual void stop() {}
  // One command with its values.
  virtual void send(uint8_t command, const uint8_t* values = nullptr, size_t n = 0) = 0;
  // Bytes that are all commands, the way small OLED chips want them.
  virtual void orders(const uint8_t* bytes, size_t n) = 0;
  // Picture data after a command. The bytes may be changed on the way.
  virtual void data(uint8_t* bytes, size_t n) = 0;
  virtual void pixels(uint16_t* p, size_t n) {
    for (size_t i = 0; i < n; i++) p[i] = uint16_t(p[i] >> 8 | p[i] << 8);
    data(reinterpret_cast<uint8_t*>(p), n * 2);
  }
  // Wakes the display with its reset pin. False when it has none.
  bool reset() {
    if (rst_ < 0) return false;
    pinOut(rst_, true); rest(5);
    pinSet(rst_, false); rest(15);
    pinSet(rst_, true); rest(120);
    return true;
  }
  template <class... V> void put(uint8_t command, V... values) { const uint8_t b[] = {uint8_t(values)...}; send(command, b, sizeof b); }

 protected:
  explicit Bus(int rst) : rst_(int16_t(rst)) {}
  int16_t rst_;
};

}  // namespace epx
