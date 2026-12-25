// Turns strips for displays that cannot turn the picture themselves.
#pragma once
#include "../display.h"

namespace epx {

// Where a strip lands on a display that hangs in its own direction. 0, 0 is the display's own first pixel.
struct Turned {
  Rect box;            // the strip, seen by the display
  int32_t first;       // the pixel of the strip that comes first
  int32_t next, line;  // from one pixel to the next, and from one row to the next
  Turned(const Rect& r, uint8_t turn, int w, int h) {
    int32_t k = r.w;
    switch (turn & 3) {
      case 1: box = Rect(w - r.bottom(), r.x, r.h, r.w); first = (r.h - 1) * k; next = -k; line = 1; break;
      case 2: box = Rect(w - r.right(), h - r.bottom(), r.w, r.h); first = r.h * k - 1; next = -1; line = -k; break;
      case 3: box = Rect(r.y, h - r.right(), r.h, r.w); first = k - 1; next = k; line = -1; break;
      default: box = r; first = 0; next = 1; line = k;
    }
  }
};

}  // namespace epx
