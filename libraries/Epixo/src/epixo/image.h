// Pictures and frame animations.
#pragma once
#include "base.h"

namespace epx {

enum class Pixels : uint8_t {
  Rgb565,       // 2 bytes for each pixel, low byte first
  Rgb565Alpha,  // the same, followed by one byte of opacity for each pixel
  Shape8,       // only a shape, drawn in the tint. 256 levels
  Shape4,       // 16 levels, two pixels in a byte
  Shape1,       // on or off, eight pixels in a byte
  Color8,       // up to 256 colours from a palette
  Color4,       // up to 16 colours
  Color2        // up to 4 colours
};

struct Image {
  uint16_t w, h;
  Pixels kind;
  bool packed;             // repeated pixels are stored once. For Rgb565, Shape8 and Color8
  const uint8_t* data;
  const uint8_t* palette;  // 3 bytes for each colour: RGB565, then opacity
};

struct Film {
  uint16_t w, h;
  Pixels kind;
  bool packed;
  uint8_t loops;                 // 0 plays for ever
  uint16_t count;
  const uint8_t* const* frames;
  const uint16_t* times;         // milliseconds for each frame
  const uint8_t* palette;
  Image frame(uint16_t i) const { return Image{w, h, kind, packed, frames[i < count ? i : count - 1], palette}; }
  uint32_t duration() const { uint32_t t = 0; for (uint16_t i = 0; i < count; i++) t += times[i]; return t; }
  // The frame to show 'ms' after the start.
  uint16_t at(uint32_t ms) const {
    uint32_t all = duration();
    if (!all) return 0;
    if (loops && ms >= all * loops) return uint16_t(count - 1);
    ms %= all;
    uint16_t i = 0;
    while (i + 1 < count && ms >= times[i]) ms -= times[i++];
    return i;
  }
};

}  // namespace epx
