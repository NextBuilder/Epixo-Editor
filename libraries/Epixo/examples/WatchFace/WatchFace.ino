// A watch on a round AMOLED with a QSPI connection. For ESP32-S3 boards.
#include <Epixo.h>
#if !defined(ESP32)
#error "This example needs an ESP32-S3 with an AMOLED display"
#endif
#include <epixo/displays/CO5300.h>
#include <epixo/displays/DmaBus.h>
#include <epixo/fonts/Inter.h>
#include <epixo/fonts/Numbers.h>
#include <epixo/icons/Solid.h>

#define PIN_CS 12
#define PIN_SCK 38
#define PIN_D0 4
#define PIN_D1 5
#define PIN_D2 6
#define PIN_D3 7
#define PIN_RST 39

epx::QspiBus bus(PIN_CS, PIN_SCK, PIN_D0, PIN_D1, PIN_D2, PIN_D3, PIN_RST);
epx::CO5300 display(bus, 466, 466);
epx::Screen<466 * 24> screen(display, epx::midnightTheme(epx::font::Inter, epx::font::InterSemiBold, epx::font::VoltBold));

epx::Page face(screen);
epx::Ring move(face, 23, 23, 420);
epx::Ring stand(face, 57, 57, 352);
epx::Label day(face, 133, 118, 200, 30, "Thursday 25", epx::Align::Center);
epx::Number clock1(face, 83, 160, 300, 110);
epx::IconView heart(face, 158, 300, 34, epx::iconSolid::Heart);
epx::Number beats(face, 200, 296, 140, 42, "bpm", 0, epx::Align::Left);

void setup() {
  screen.begin();
  move.thick(26);
  move.colors(0xFF2D6B, 0xFF7A9C);
  stand.thick(26);
  stand.colors(0x00C8FF, 0x7CF5FF);
  day.color(0x8A919C).size(24);
  clock1.time().size(108).lean(6);
  heart.color(0xFF2D6B).motion(epx::Motion::Beat, 1000);
  beats.size(40, 20);
  move.set(76, 1400);
  stand.set(58, 1400);
}

void loop() {
  static uint32_t next = 0;
  if (millis() >= next) {
    next = millis() + 1000;
    // Read your own clock and pulse sensor here.
    clock1.set(long(10 * 60 + 9 + millis() / 60000));
    beats.set(68 + random(6));
  }
  screen.update();
}
