// A one-colour OLED on I2C with two buttons: a page of readings and a menu.
// Works on small boards too, down to an Arduino Mega 2560.
#include <Epixo.h>
#include <epixo/displays/I2cBus.h>
#include <epixo/displays/SSD1306.h>
#include <epixo/fonts/Pixel.h>
#include <epixo/inputs/PushButton.h>

epx::I2cBus bus;
epx::SSD1306 display(bus);
epx::Screen<> screen(display, epx::monoTheme(epx::font::Pixel6x10));

epx::PushButton next(2, epx::Press::Next);
epx::PushButton choose(3, epx::Press::Enter, epx::Press::Home);  // hold it to go back

epx::Page home(screen);
epx::Label title(home, 0, 0, 96, 10, "Greenhouse");
epx::Battery battery(home, 108, 0, 20, 9);
epx::Number temperature(home, 0, 18, 78, 22, "C", 1, epx::Align::Left);
epx::Gauge water(home, 88, 18, 40);
epx::Progress heater(home, 0, 52, 78, 8);

const epx::Menu::Item ITEMS[] = {{"Water now", nullptr}, {"Fan", nullptr}, {"Light", nullptr}, {"Sleep", nullptr}};
epx::Page menuPage(screen);
epx::Menu menu(menuPage, 0, 0, 128, 64, ITEMS, 16);

void setup() {
  screen.input(next);
  screen.input(choose);
  screen.begin();
  temperature.font(epx::font::Pixel10x20).size(20, 10);
  water.thick(5);
  battery.set(80);
  home.on([](epx::Widget&) { screen.show(menuPage); screen.focus(&menu); });
  menu.on([](epx::Widget&) { screen.show(home); });
}

void loop() {
  static uint32_t next = 0;
  if (millis() >= next) {
    next = millis() + 2000;
    temperature.set(22 + random(30) / 10.0f);
    water.set(40 + random(40));
    heater.set(random(101));
  }
  screen.update();
}
