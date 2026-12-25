// Runs one of the example sketches for a few seconds and saves what is on the glass.
// Built with -DSKETCH='"path.ino"' and the display it needs: see run.sh.
#include "board/chips.h"
#include SKETCH

// What the display chip has in its memory for each spot of the glass.
#if defined(TFT)
static const int G[] = {TFT};  // width, height, memory width, memory height, left, top, order
static Mipi device(G[2], G[3]);
static uint32_t seen(int x, int y) {
  int cx = G[4] + x, cy = G[5] + y;
  return device.px[size_t((G[6] & 0x80 ? G[3] - 1 - cy : cy) * G[2] + (G[6] & 0x40 ? G[2] - 1 - cx : cx))];
}
#elif defined(OLED)
static const int G[] = {128, 64};
static PageOled device(128);
static uint32_t seen(int x, int y) { return device.dot(device.columnsTurned ? x : 127 - x, device.rowsTurned ? y : 63 - y) ? 0xFFFFFF : 0x101010; }
#else
static const int G[] = {PAPER};
static Paper1680 device(G[0], G[1]);
static uint32_t seen(int x, int y) { return device.seen(x, y) & 1 ? 0xF4F4F0 : 0x181818; }
#endif

static void save(const char* name, int w, int h, const std::function<uint32_t(int, int)>& at) {
  FILE* f = fopen(name, "wb");
  fprintf(f, "P6 %d %d 255\n", w, h);
  for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) { uint32_t c = at(x, y); fputc(int(c >> 16), f); fputc(int(c >> 8 & 255), f); fputc(int(c & 255), f); }
  fclose(f);
}

int main(int argc, char** argv) {
  uint32_t ms = argc > 2 ? uint32_t(atoi(argv[2])) : 4000;
  chip = &device;
#ifdef PIN_CS
  chip->cs = PIN_CS;
#endif
#ifdef PIN_DC
  chip->dc = PIN_DC;
#endif
#ifdef PIN_BUSY
  chip->busyPin = PIN_BUSY;
#endif
  for (int& p : pins) p = 1;  // nobody presses anything
  Wire.memory[2] = 0;
  setup();
  for (uint32_t end = clockMs + ms; clockMs < end; clockMs += 8) loop();
  // The picture as it was drawn, whichever way the display hangs.
  int w = screen.width(), h = screen.height();
  save(argv[1], w, h, [&](int x, int y) { return w == G[0] ? seen(x, y) : seen(G[0] - 1 - y, x); });
}
