// Drawing without components: shapes, gradients, light, paths, clipping and text.
#include <Epixo.h>
#include <epixo/displays/SpiBus.h>
#include <epixo/displays/ST7789.h>
#include <epixo/fonts/Inter.h>
#include <epixo/icons/Solid.h>

#define PIN_CS 5
#define PIN_DC 16
#define PIN_RST 17

epx::SpiBus bus(PIN_CS, PIN_DC, PIN_RST);
epx::ST7789 display(bus, 240, 320);
epx::Screen<> screen(display, epx::lightTheme(epx::font::Inter, epx::font::InterSemiBold));

// It runs once for every strip of the screen, so it should only draw. Do sums and sensor readings in loop().
void picture(epx::Canvas& c) {
  using namespace epx;
  float t = millis() / 1000.0f;
  c.fill(linear(0, 0, 0, 320, 0xFFFFFF, 0xE8ECF4));

  // Shapes with gradients and a shadow
  c.shadow(16, 20, 96, 64, 16, 14, Paint(0x000000).fade(40));
  c.rect(16, 16, 96, 64, 16, linear(16, 16, 112, 80, 0x0A84FF, 0x5AC8FA));
  c.circle(176, 48, 32, radial(166, 38, 44, 0xFFE08A, 0xFF7A3C));
  c.star(176, 48, 18, 8, 5, Paint(0xFFFFFF).fade(210), t * 40);

  // Arcs and light
  c.glowArc(64, 144, 40, 10, 135, 340, 10, 0x30D5C8);
  c.arc(64, 144, 40, 10, 135, 405, 0xDCE1E9);
  c.arc(64, 144, 40, 10, 135, 340, sweep(64, 144, 135, 405, 0x30B85A, 0x30D5C8));

  // Any outline, as a line that draws itself
  auto wave = [&](Pen& p) { p.move(124, 150); p.cubic(150, 90, 170, 210, 196, 150); p.quad(208, 122, 226, 140); };
  c.stroke(wave, 5, 0xDCE1E9);
  c.stroke(wave, 5, linear(124, 0, 226, 0, 0xBF5AF2, 0xFF375F), Cap::Round, 0, uint8_t(127 + 127 * sinf(t)));

  // SVG path data works as it is
  c.svg("M12 2 L22 20 H2 Z", 20, 204, 2.6f, 0xFF9F0A);
  c.icon(epx::iconSolid::Heart, Motion::Beat, phase(millis(), 1400), 92, 206, 48, 0xFF3B5C);

  // Text that leans, spaced out, in a gradient
  c.text("Epixo", 156, 246, TextStyle(epx::font::InterBold, 28, linear(156, 0, 232, 0, 0x5E5CE6, 0xFF375F)).lean(10));

  // Turned and clipped
  Canvas::State before = c.save();
  c.clip(Rect(16, 270, 208, 36));
  for (int i = -1; i < 14; i++) c.line(20 + i * 18 + int(t * 12) % 18, 310, 44 + i * 18 + int(t * 12) % 18, 264, 7, Paint(0x0A84FF).fade(60));
  c.restore(before);
  c.text("Clipped to a box", Rect(16, 270, 208, 36), TextStyle(epx::font::InterSemiBold, 15, 0x1D1D1F, Align::Center));
}

void setup() {
  screen.begin();
}

void loop() {
  screen.draw(picture);
}
