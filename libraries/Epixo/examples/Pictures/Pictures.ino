// A picture and a film. Hills.h and Buddy.h were made from PNG files with
//   node extras/tools/convert.js picture Hills.png
//   node extras/tools/convert.js film Buddy-*.png --ms 55
// The Epixo editor makes the same files from pictures, GIFs and videos.
#include <Epixo.h>
#include <epixo/displays/SpiBus.h>
#include <epixo/displays/ST7789.h>
#include <epixo/fonts/Inter.h>

#include "Buddy.h"
#include "Hills.h"

#define PIN_CS 5
#define PIN_DC 16
#define PIN_RST 17

epx::SpiBus bus(PIN_CS, PIN_DC, PIN_RST);
epx::ST7789 display(bus, 240, 320);
epx::Screen<> screen(display, epx::lightTheme(epx::font::Inter, epx::font::InterSemiBold));

epx::Page home(screen);
epx::Card card(home, 12, 20, 216, 180);
epx::Picture hills(home, 20, 28, Hills);
epx::Label title(home, 24, 154, 190, 20, "Evening walk");
epx::Label text(home, 24, 174, 190, 18, "Clear, 19° and no wind");
epx::FilmView buddy(home, 20, 218, Buddy);

// Pictures can also be drawn at any size and angle, and faded.
void small(epx::Canvas& c, epx::Sketch&) {
  epx::ImageStyle style;
  style.scale = 0.4;
  style.angle = 8 * sinf(millis() / 700.0f);
  c.image(Hills, 60, 40, style);
}
epx::Sketch tilted(home, 104, 218, 120, 80, small, 33);

void setup() {
  screen.begin();
  card.shadow();
  title.strong();
  text.soft().size(13);
}

void loop() {
  screen.update();
}
