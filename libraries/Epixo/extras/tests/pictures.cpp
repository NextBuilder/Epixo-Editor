// Draws pictures in every format, whole and clipped, and compares every pixel with the original.
#include "host.h"
#include "pictures.h"
#include <epixo/fonts/Pixel.h>
using namespace epx;

int main() {
  int bad = 0;
  for (const Case& t : CASES) {
    const Image& i = *t.image;
    for (Rect clip : {Rect(0, 0, 320, 40), Rect(9, 6, 23, 5), Rect(200, 5, 60, 4)}) {
      MemoryDisplay d(320, 40);
      Screen<700, 0> s(d, monoTheme(font::Pixel6x10));
      s.begin();
      Color back(0x204060);
      s.draw([&](Canvas& c) { c.fill(back); c.clip(clip); c.image(i, 5, 3, 255, 0xFFFFFF); });
      for (int y = 0; y < 40; y++) for (int x = 0; x < 320; x++) {
        uint32_t a = 0, v = 0;
        if (clip.has(x, y) && x >= 5 && y >= 3 && x < 5 + i.w && y < 3 + i.h) { v = t.want[(y - 3) * i.w + x - 5]; a = v >> 16; v = t.shape ? 0xFFFF : v & 0xFFFF; }
        Color got = from565(d.px[size_t(y * 320 + x)]), over = from565(uint16_t(v)), under = from565(back.rgb565());
        // See-through pixels are mixed in steps of a 32nd.
        auto far = [&](int g, int o, int u) { return size(g - (u + (o - u) * int(a) / 255)) > (a == 0 || a == 255 ? 0 : 14); };
        if (far(got.r, over.r, under.r) || far(got.g, over.g, under.g) || far(got.b, over.b, under.b)) { printf("FAIL %s at %d, %d: %02X%02X%02X\n", t.name, x, y, got.r, got.g, got.b); bad++; y = 40; break; }
      }
    }
  }
  for (auto& pair : PAIRS) for (int turn = 0; turn < 360; turn += 30) for (bool smooth : {true, false}) {
    MemoryDisplay d[2] = {MemoryDisplay(160, 160), MemoryDisplay(160, 160)};
    for (int k = 0; k < 2; k++) {
      Screen<900, 0> s(d[k], monoTheme(font::Pixel6x10));
      s.begin();
      ImageStyle st(0x0A84FF);
      st.angle = turn; st.scale = 1.3; st.smooth = smooth;
      s.draw([&](Canvas& c) { c.fill(0x204060); c.image(*pair[k], 80, 80, st); });
    }
    size_t drawn = 0;
    for (uint16_t v : d[0].px) drawn += v != Color(0x204060).rgb565();
    if (d[0].px != d[1].px || drawn < 2000) { printf("FAIL turned by %d\n", turn); bad++; }
  }
  if (!bad) printf("All %d pictures are right\n", int(sizeof CASES / sizeof *CASES));
  return bad != 0;
}
