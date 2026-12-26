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
epx::Screen<> screen(display, epx::lightTheme(epx::font::InterMedium, epx::font::InterSemiBold, epx::font::InterLight));
epx::Knob knob(KNOB_A, KNOB_B, KNOB_BUTTON);

const uint32_t FROM[] = {0xFFB02E, 0x4CC9FF, 0xB9BEC7}, TO[] = {0xFF4A1C, 0x0A6CFF, 0x7C828D};
int way = 0;

// A ring of fine lines that light up to the temperature you set. Turn the knob or slide a finger around it.
struct Dial : epx::Gauge {
  explicit Dial(epx::Group& in) : Gauge(in, 0, 0, 240) {}
  void changed() override { dirty(); }
  void draw(epx::Canvas& c) override {
    const int N = 80;
    float at = (value().real() - 10) * N / 20;
    for (int i = 0; i <= N; i++) {
      bool on = i <= at + 0.01f, end = i == int(at + 0.5f);
      epx::Canvas::State s = c.save();
      c.transform(epx::Matrix::turn(epx::Fix(-135 + i * 270.0f / N), 120, 120));
      epx::Color ink = on ? epx::mix(FROM[way], TO[way], uint8_t(i * 255 / N)) : epx::Color(0xD5D8DE);
      if (c.sees(epx::Rect(116, 6, 8, 36))) c.rect(end ? 118 : 119, end ? 8 : 12, end ? 4 : 2, end ? 30 : 18, end ? 2 : 1, end ? epx::Color(TO[way]) : ink);
      c.restore(s);
    }
  }
};

epx::Page home(screen);
Dial dial(home);
epx::Label mode(home, 60, 58, 120, 18, "Heating", epx::Align::Center);
epx::Number target(home, 48, 82, 144, 72, "°", 1);
epx::Label room(home, 50, 162, 140, 18, "Inside 21.4°", epx::Align::Center);
epx::IconView mark(home, 107, 196, 26, epx::iconSolid::Fire);

void changeMode() {
  static const char* const names[] = {"Heating", "Cooling", "Off"};
  static const epx::Icon* const icons[] = {&epx::iconSolid::Fire, &epx::iconSolid::Snowflake, &epx::iconSolid::Power};
  way = (way + 1) % 3;
  mode.set(names[way]);
  mode.color(TO[way]);
  mark.set(*icons[way]);
  mark.color(epx::Color(TO[way]));
  dial.dirty();
}

void setup() {
  screen.input(knob);
  screen.begin();
  home.back(0xFFFFFF);
  dial.range(10, 30);
  dial.knob();
  dial.set(22);
  target.size(62, 32);
  target.set(22);
  mode.strong().size(15).color(TO[0]);
  room.soft().size(14);
  mark.color(TO[0]);
  dial.on([](epx::Widget&) { target.set(dial.value(), 0); });
  mark.on([](epx::Widget&) { changeMode(); });
  screen.focus(&dial);
}

void loop() {
  screen.update();
}
