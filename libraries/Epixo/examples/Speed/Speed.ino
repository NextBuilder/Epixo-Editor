// Measures how fast your board and display draw, and prints the result to the serial monitor.
#include <Epixo.h>
#include <epixo/displays/SpiBus.h>
#include <epixo/displays/ST7789.h>
#include <epixo/fonts/Inter.h>

#define PIN_CS 5
#define PIN_DC 16
#define PIN_RST 17

epx::SpiBus bus(PIN_CS, PIN_DC, PIN_RST);
epx::ST7789 display(bus, 240, 320);
epx::Screen<> screen(display, epx::midnightTheme(epx::font::Inter, epx::font::InterSemiBold));

template <class F> void measure(const char* name, const F& f) {
  uint32_t t = micros();
  for (int i = 0; i < 5; i++) screen.draw(f);
  t = (micros() - t) / 5;
  Serial.print(name);
  Serial.print(": ");
  Serial.print(t / 1000.0f, 1);
  Serial.println(" ms");
}

void setup() {
  Serial.begin(115200);
  screen.begin();
}

void loop() {
  using namespace epx;
  measure("Fill", [](Canvas& c) { c.fill(0x102030); });
  measure("Gradient", [](Canvas& c) { c.fill(linear(0, 0, 240, 320, 0x0A84FF, 0x5E5CE6)); });
  measure("50 circles", [](Canvas& c) { c.fill(0x000000); for (int i = 0; i < 50; i++) c.circle(20 + i * 37 % 200, 20 + i * 53 % 280, 16, Paint(0x45F0FF).fade(120)); });
  measure("Glowing gauge", [](Canvas& c) { c.fill(0x000000); c.glowArc(120, 160, 100, 16, 135, 380, 16, 0x1C8CFF); c.arc(120, 160, 100, 16, 135, 380, sweep(120, 160, 135, 405, 0x1C8CFF, 0x45F0FF)); });
  measure("Page of text", [](Canvas& c) { c.fill(0x000000); for (int i = 0; i < 14; i++) c.text("The quick brown fox jumps", 10, 24 + i * 21, TextStyle(epx::font::Inter, 16, 0xFFFFFF)); });
  measure("Big number", [](Canvas& c) { c.fill(0x000000); c.text("89.5", Rect(0, 100, 240, 100), TextStyle(epx::font::InterBold, 90, 0xFFFFFF, Align::Center)); });
  Serial.println();
  delay(3000);
}
