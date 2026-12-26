// The colours, fonts and shapes that all components share.
#pragma once
#include "font.h"

namespace epx {

struct Theme {
  Color back, card, ink, soft, line, track;  // page, cards, text, quiet text, thin lines, and the empty part of bars and rings
  Color accent, accent2;                     // the main colour and the colour gradients end in
  Color good, warn, bad;
  Color onAccent;                            // text on the main colour
  const Font *text, *strong, *digits;
  uint8_t size;                              // text size in pixels
  uint8_t round;                             // corner radius of cards
  bool glow;                                 // gauges and buttons give off light
  bool mono;                                 // one-colour displays: no shades

  Theme colors(Color a, Color b) const { Theme t = *this; t.accent = a; t.accent2 = b; return t; }
  Theme sized(int px) const { Theme t = *this; t.size = uint8_t(px); return t; }
  Theme rounded(int px) const { Theme t = *this; t.round = uint8_t(px); return t; }
  Theme glowing(bool on = true) const { Theme t = *this; t.glow = on; return t; }
};

// White and light grey, the everyday look.
inline Theme lightTheme(const Font& text, const Font& strong, const Font& digits) {
  return Theme{0xF5F5F7, 0xFFFFFF, 0x1D1D1F, 0x86868B, 0xE3E3E8, 0xE4E4E9, 0x0A84FF, 0x5AC8FA, 0x30B85A, 0xFF9F0A, 0xFF453A, 0xFFFFFF, &text, &strong, &digits, 16, 16, false, false};
}
inline Theme lightTheme(const Font& text, const Font& strong) { return lightTheme(text, strong, strong); }
// Dark grey, for rooms with little light.
inline Theme darkTheme(const Font& text, const Font& strong, const Font& digits) {
  return Theme{0x111113, 0x1E1E21, 0xF5F5F7, 0x98989F, 0x2E2E33, 0x303036, 0x0A84FF, 0x64D2FF, 0x32D74B, 0xFFB340, 0xFF6961, 0xFFFFFF, &text, &strong, &digits, 16, 16, false, false};
}
inline Theme darkTheme(const Font& text, const Font& strong) { return darkTheme(text, strong, strong); }
// Black with bright colours and crisp edges, for chargers, power banks and AMOLED.
inline Theme midnightTheme(const Font& text, const Font& strong, const Font& digits) {
  return Theme{0x000000, 0x14181E, 0xFFFFFF, 0x8E96A3, 0x252B34, 0x1B2129, 0x0A5CFF, 0x1FD0FF, 0x34E27A, 0xFFB020, 0xFF5A4F, 0x001018, &text, &strong, &digits, 16, 10, false, false};
}
inline Theme midnightTheme(const Font& text, const Font& strong) { return midnightTheme(text, strong, strong); }
// One colour on a dark display, such as SSD1306 and SH1106.
inline Theme monoTheme(const Font& text, const Font& strong, const Font& digits) {
  return Theme{0x000000, 0x000000, 0xFFFFFF, 0xFFFFFF, 0xFFFFFF, 0x000000, 0xFFFFFF, 0xFFFFFF, 0xFFFFFF, 0xFFFFFF, 0xFFFFFF, 0x000000, &text, &strong, &digits, 8, 3, false, true};
}
inline Theme monoTheme(const Font& text) { return monoTheme(text, text, text); }
// Black ink on white, for e-paper and reflective LCD.
inline Theme paperTheme(const Font& text, const Font& strong, const Font& digits) {
  return Theme{0xFFFFFF, 0xFFFFFF, 0x000000, 0x000000, 0x000000, 0xFFFFFF, 0x000000, 0x000000, 0x000000, 0x000000, 0x000000, 0xFFFFFF, &text, &strong, &digits, 16, 8, false, true};
}
inline Theme paperTheme(const Font& text, const Font& strong) { return paperTheme(text, strong, strong); }

}  // namespace epx
