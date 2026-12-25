// Three pages with a bar to switch between them, for a display with touch.
#include <Epixo.h>
#include <epixo/displays/ILI9341.h>
#include <epixo/displays/SpiBus.h>
#include <epixo/fonts/Inter.h>
#include <epixo/icons/Moving.h>
#include <epixo/icons/Solid.h>
#include <epixo/touch/FT6236.h>

#define PIN_CS 5
#define PIN_DC 16
#define PIN_RST 17

epx::SpiBus bus(PIN_CS, PIN_DC, PIN_RST);
epx::ILI9341 display(bus);
epx::FT6236 touch(240, 320);
epx::Screen<> screen(display, epx::lightTheme(epx::font::Inter, epx::font::InterSemiBold));

const epx::TabBar::Tab TABS[] = {{&epx::iconSolid::House, "Home"}, {&epx::iconSolid::Lamp, "Lights"}, {&epx::iconSolid::Gear, "Settings"}};
const char* const SCENES[] = {"Day", "Evening", "Night"};

// Home
epx::Page home(screen);
epx::Label hello(home, 16, 18, 200, 28, "Good evening");
epx::Card climate(home, 16, 60, 208, 86);
epx::Label climateName(home, 32, 72, 120, 18, "Living room");
epx::Number temperature(home, 30, 94, 110, 42, "°", 1, epx::Align::Left);
epx::MovingView weather(home, 154, 72, 58, epx::moving::Partly);
epx::Card door(home, 16, 158, 98, 86);
epx::IconView lock(home, 32, 172, 26, epx::iconSolid::Lock);
epx::Label doorState(home, 32, 210, 76, 20, "Locked");
epx::Card power(home, 126, 158, 98, 86);
epx::IconView bolt(home, 142, 172, 26, epx::iconSolid::Lightning);
epx::Label powerNow(home, 142, 210, 76, 20, "340 W");

// Lights
epx::Page lights(screen);
epx::Label lightsTitle(lights, 16, 18, 200, 28, "Lights");
epx::Segmented scene(lights, 16, 58, 208, 34, SCENES, 1);
epx::Card lamps(lights, 16, 106, 208, 132);
epx::Row ceiling(lights, 24, 110, 192, 40, "Ceiling", "", &epx::iconSolid::Lightbulb);
epx::Switch ceilingOn(lights, 160, 115, true);
epx::Row desk(lights, 24, 152, 192, 40, "Desk", "", &epx::iconSolid::Lamp);
epx::Switch deskOn(lights, 160, 157);
epx::Slider level(lights, 32, 206, 176, 20, 0, 100, 60);

// Settings
epx::Page settings(screen);
epx::Label settingsTitle(settings, 16, 18, 200, 28, "Settings");
epx::Card list(settings, 16, 58, 208, 138);
epx::Row wifi(settings, 24, 60, 192, 44, "Wi-Fi", "Home", &epx::iconSolid::WifiHigh);
epx::Row sound(settings, 24, 105, 192, 44, "Sound", "On", &epx::iconSolid::SpeakerHigh);
epx::Row about(settings, 24, 150, 192, 44, "Version", "1.0", &epx::iconSolid::Info);

epx::Page footer(screen, true);  // stays above every page
epx::TabBar tabs(footer, 0, 262, 240, 58, TABS);
epx::Toast toast(screen);

void setup() {
  screen.input(touch);
  screen.begin();
  for (epx::Label* l : {&hello, &lightsTitle, &settingsTitle}) l->strong().size(22);
  climateName.soft().size(13);
  temperature.size(36, 24);
  temperature.set(21.5);
  lock.color(0x30B85A);
  bolt.color(0xFF9F0A);
  doorState.strong();
  powerNow.strong();
  ceiling.tile(0xFF9F0A);
  desk.tile(0x5E5CE6);
  wifi.line();
  sound.tile(0xFF453A).line();
  about.tile(0x98989F);

  tabs.on([](epx::Widget&) {
    static epx::Page* const pages[] = {&home, &lights, &settings};
    static int was = 0;
    int i = tabs.chosen();
    screen.show(*pages[i], i > was ? epx::Go::Left : epx::Go::Right);
    was = i;
  });
  door.on([](epx::Widget&) {
    static bool open = false;
    open = !open;
    lock.set(open ? epx::iconSolid::LockOpen : epx::iconSolid::Lock);
    doorState.set(open ? "Open" : "Locked");
    toast.say(open ? "Front door unlocked" : "Front door locked", &epx::iconSolid::CheckCircle);
  });
  // Switch your own lights here.
  ceilingOn.on([](epx::Widget&) { toast.say(ceilingOn.isOn() ? "Ceiling on" : "Ceiling off"); });
  deskOn.on([](epx::Widget&) { toast.say(deskOn.isOn() ? "Desk on" : "Desk off"); });
}

void loop() {
  screen.update();
}
