// A thermostat on a round display, set with a knob. Press the knob to change between heating, cooling and off.
#include <Epixo.h>
#include <epixo/displays/GC9A01.h>
#include <epixo/displays/SpiBus.h>
#include <epixo/fonts/Inter.h>
#include <epixo/icons/Solid.h>
#include <epixo/inputs/Knob.h>

#define PIN_CS 5
#define PIN_DC 16
#define PIN_RST 17
#define KNOB_A 25
#define KNOB_B 26
#define KNOB_BUTTON 27

epx::SpiBus bus(PIN_CS, PIN_DC, PIN_RST);
epx::GC9A01 display(bus);
epx::Screen<> screen(display, epx::lightTheme(epx::font::Inter, epx::font::InterSemiBold, epx::font::InterLight));
epx::Knob knob(KNOB_A, KNOB_B, KNOB_BUTTON);

epx::Page home(screen);
epx::Gauge dial(home, 12, 12, 216);
epx::IconView mark(home, 108, 48, 24, epx::iconSolid::Fire);
epx::Number target(home, 40, 76, 160, 68, "°", 1);
epx::Label room(home, 50, 152, 140, 18, "Room 21.4°", epx::Align::Center);
epx::Label mode(home, 60, 192, 120, 20, "Heating", epx::Align::Center);

void changeMode() {
  static int i = 0;
  static const char* const names[] = {"Heating", "Cooling", "Off"};
  static const epx::Icon* const icons[] = {&epx::iconSolid::Fire, &epx::iconSolid::Snowflake, &epx::iconSolid::Power};
  static const uint32_t from[] = {0xFFB340, 0x5AC8FA, 0xC7C7CC}, to[] = {0xFF5A36, 0x0A84FF, 0x98989F};
  i = (i + 1) % 3;
  mode.set(names[i]);
  mark.set(*icons[i]);
  mark.color(epx::Color(to[i]));
  dial.colors(epx::Color(from[i]), epx::Color(to[i]));
}

void setup() {
  screen.input(knob);
  screen.begin();
  dial.range(10, 30);
  dial.thick(16).ticks(41, 10).knob();
  dial.colors(0xFFB340, 0xFF5A36);
  dial.set(22);
  target.size(54, 30);
  target.set(22);
  mark.color(0xFF5A36);
  room.soft().size(14);
  mode.strong();
  dial.on([](epx::Widget&) { target.set(dial.value(), 0); });
  mode.on([](epx::Widget&) { changeMode(); });
  screen.focus(&dial);
}

void loop() {
  screen.update();
}
