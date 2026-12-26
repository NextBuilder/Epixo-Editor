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
epx::Screen<> screen(display, epx::lightTheme(epx::font::Inter, epx::font::InterSemiBold, epx::font::InterLight));

const epx::TabBar::Tab TABS[] = {{&epx::iconSolid::House, "Home"}, {&epx::iconSolid::Lamp, "Lights"}, {&epx::iconSolid::Gear, "Settings"}};
const char* const SCENES[] = {"Day", "Evening", "Night"};

// One thing in the house. It is white while it is on.
struct Tile : epx::Widget {
  const epx::Icon& icon;
  const char *name, *yes, *no;
  epx::Color color;
  bool lit;
  Tile(epx::Group& in, int x, int y, const epx::Icon& i, uint32_t k, const char* n, const char* a, const char* b, bool start) : Widget(in, x, y, 100, 60), icon(i), name(n), yes(a), no(b), color(k), lit(start) {}
  bool touch(const epx::Touch& t) override { if (t.kind == epx::Touch::Click) { lit = !lit; fire(); } dirty(); return true; }
  bool takes() const override { return true; }
  void draw(epx::Canvas& c) override {
    c.rect(0, 0, r_.w, r_.h, 14, pressed() ? 0xD9DBE0 : lit ? 0xFFFFFF : 0xE6E7EB);
    c.circle(24, 19, 13, lit ? epx::Paint(color) : epx::Paint(0xCFD1D7));
    c.icon(icon, 16, 11, 16, 0xFFFFFF);
    c.text(lit ? yes : no, epx::Rect(44, 10, 46, 18), epx::TextStyle(epx::font::Inter, 12, 0x86868B, epx::Align::Right));
    c.text(name, 12, 50, epx::TextStyle(epx::font::InterSemiBold, 13, lit ? 0x1D1D1F : 0x6E6E73));
  }
};

// Home
epx::Page home(screen);
epx::Label hello(home, 16, 14, 160, 28, "Living room");
epx::Battery phone(home, 200, 22, 24, 12);
epx::Card climate(home, 16, 50, 208, 74);
epx::Number temperature(home, 28, 60, 100, 52, "°", 1, epx::Align::Left);
epx::MovingView weather(home, 164, 58, 46, epx::moving::Partly);
epx::Label outside(home, 124, 102, 88, 14, "Outside 17°", epx::Align::Right);
Tile lamp(home, 16, 132, epx::iconSolid::Lightbulb, 0xFF9F0A, "Ceiling", "80%", "Off", true);
Tile door(home, 124, 132, epx::iconSolid::Lock, 0x30B85A, "Front door", "Locked", "Open", true);
Tile fan(home, 16, 200, epx::iconSolid::Fan, 0x0A84FF, "Fan", "Low", "Off", false);
Tile blinds(home, 124, 200, epx::iconSolid::SunHorizon, 0x5E5CE6, "Blinds", "Open", "Closed", true);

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
epx::TabBar tabs(footer, 0, 268, 240, 52, TABS);
epx::Toast toast(screen);

void setup() {
  screen.input(touch);
  screen.begin();
  for (epx::Label* l : {&hello, &lightsTitle, &settingsTitle}) l->strong().size(22);
  temperature.size(44, 28);
  temperature.set(21.5);
  phone.set(90);
  outside.soft().size(12);
  climate.corners(16);
  ceiling.tile(0xFF9F0A);
  desk.tile(0x5E5CE6);
  wifi.tile(0x0A84FF).line();
  sound.tile(0xFF453A).line();
  about.tile(0x98989F);

  tabs.on([](epx::Widget&) {
    static epx::Page* const pages[] = {&home, &lights, &settings};
    static int was = 0;
    int i = tabs.chosen();
    screen.show(*pages[i], i > was ? epx::Go::Left : epx::Go::Right);
    was = i;
  });
  door.on([](epx::Widget&) { toast.say(door.lit ? "Front door locked" : "Front door unlocked", &epx::iconSolid::CheckCircle); });
  lamp.on([](epx::Widget&) { ceilingOn.set(lamp.lit); });
  // Switch your own lights here.
  ceilingOn.on([](epx::Widget&) { toast.say(ceilingOn.isOn() ? "Ceiling on" : "Ceiling off"); });
  deskOn.on([](epx::Widget&) { toast.say(deskOn.isOn() ? "Desk on" : "Desk off"); });
}

void loop() {
  screen.update();
}
