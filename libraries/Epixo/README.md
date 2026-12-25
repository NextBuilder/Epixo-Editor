# Epixo library

Graphics, components, icons, fonts and animation for small displays. One library for a 0.96 inch OLED, a round AMOLED watch, a 3.5 inch touch screen and an e-paper badge.

```cpp
#include <Epixo.h>
#include <epixo/displays/SpiBus.h>
#include <epixo/displays/ST7789.h>
#include <epixo/fonts/Inter.h>

epx::SpiBus bus(5, 16, 17);                       // CS, DC, RST
epx::ST7789 display(bus, 240, 280);
epx::Screen<> screen(display, epx::lightTheme(epx::font::Inter, epx::font::InterSemiBold));

epx::Page home(screen);
epx::Gauge gauge(home, 40, 60, 160);              // x, y, size
epx::Number watts(home, 60, 110, 120, 60, "W");

void setup() { screen.begin(); }

void loop() {
  int value = analogRead(A0) / 41;
  gauge.set(value);
  watts.set(value);
  screen.update();
}
```

That is a complete sketch. The gauge and the number glide to every new value, and only what changed is sent to the display.

## What is inside

- **Drawing**: smooth shapes, arcs, curves and SVG paths, gradients with any number of colours, transparency, shadows, light, clipping, turning and layers.
- **39 components**: buttons, sliders, dials, gauges, rings, charts, batteries, charging ports, menus, lists, tabs, dialogs, a keyboard, QR codes and more. See [components](docs/components.md).
- **Fonts**: 27 families in up to six weights, two number faces and ten pixel fonts. Every font draws at every size. Latin, Greek, Cyrillic, Vietnamese, Hebrew, Arabic and Thai, with right-to-left text.
- **Icons**: 1,431 icons as thin lines, thick lines or solid, and 77 icons that were drawn to move.
- **Movement**: easing, springs, keyframes, timelines, page transitions, and 20 movements that suit any icon.
- **Input**: touch, buttons and rotary knobs. Every component works with all three.
- **Themes**: light, dark, midnight, one colour and paper. Change the colours, sizes and corners in one place.

## Displays

| Kind | Chips |
|---|---|
| TFT and IPS | ST7789, ST7735, ILI9341, ILI9488, ILI9486, ST7796, GC9A01, GC9107, ST77916 |
| AMOLED | CO5300, SH8601, RM67162, RM690B0 |
| OLED, one colour | SSD1306, SSD1309, SSD1315, SH1106, SH1107 |
| OLED, grey and colour | SSD1327, SSD1322, SSD1351 |
| E-paper | 1.54 to 7.5 inch, black and white, three, four and six inks |
| RGB, MIPI-DSI and 8080 | through Espressif's `esp_lcd` |
| Anything else | on top of TFT_eSPI, LovyanGFX, Arduino_GFX, Adafruit GFX, U8g2 or GxEPD2 |

Touch: CST816, FT6236, GT911 and XPT2046. More in [displays](docs/displays.md).

## Boards

| Board | Memory for the screen |
|---|---|
| ESP32, S2, S3, C3, C6, P4 | about 64 KB |
| Raspberry Pi Pico and Pico 2 | about 53 KB |
| STM32 F4 and others with 64 KB or more | about 45 KB |
| ESP8266 | about 14 KB |
| STM32F103 | about 8 KB |
| Arduino Mega 2560 | about 2 KB |

The numbers are what a whole sketch uses, and [you can change them](docs/memory.md). The Uno R3 and Nano have too little program memory.

## Install

- **Arduino IDE**: download `Epixo.zip` from the [library page](https://epixo.nextbuilderdiy.workers.dev/library), then Sketch → Include Library → Add .ZIP Library.
- **PlatformIO**: unpack the zip into the `lib` folder of your project.
- **ESP-IDF 5**: unpack it into `components`. There is an example in `extras/esp-idf-example`.

Then open File → Examples → Epixo → Hello and set your pins.

## Learn

- [Components](docs/components.md): everything you can put on a page
- [Drawing](docs/drawing.md): shapes, colours, text and your own components
- [Movement](docs/motion.md): values, springs, keyframes and pages
- [Displays, touch and knobs](docs/displays.md): wiring, settings and what to try when the picture looks wrong
- [Fonts, icons and pictures](docs/assets.md): the collection, and how to add your own
- [Memory and speed](docs/memory.md): make it smaller or faster
- [File formats](docs/formats.md): how fonts, icons and pictures are stored

Prefer to design with a mouse? The [Epixo editor](https://epixo.nextbuilderdiy.workers.dev/editor) exports whole projects for this library.

## Tests

`extras/tests/run.sh` draws every component, picture format, display driver and example on a computer and checks the result pixel by pixel. `extras/tests/emulate.sh` compares the drawing with an emulated 8-bit ATmega2560 and a 32-bit Cortex-M3. Both have to agree with the computer to the last pixel.

## Licence

Free in personal and commercial devices. See [LICENSE](LICENSE), and [what this library builds on](extras/licenses/README.md).
