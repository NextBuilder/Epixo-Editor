// Epixo on top of GxEPD2, for e-paper displays Epixo does not know itself.
#include <GxEPD2_BW.h>
#include <Epixo.h>
#include <epixo/bridges/GxEPD2.h>
#include <epixo/fonts/Inter.h>

GxEPD2_290_GDEY029T94 paper(5 /* CS */, 16 /* DC */, 17 /* RST */, 4 /* BUSY */);
epx::OnGxEPD2 display(paper);
epx::Screen<> screen(display, epx::paperTheme(epx::font::Inter, epx::font::InterSemiBold));

epx::Page home(screen);
epx::Label title(home, 12, 16, 100, 24, "Bedroom");
epx::Number number(home, 12, 60, 104, 50, "°", 1);

void setup() {
  paper.init();
  screen.begin();
}

void loop() {
  static uint32_t next = 0;
  if (millis() >= next) {
    next = millis() + 60000;
    number.set(20 + random(50) / 10.0f);
  }
  screen.update();
}
