# Displays, touch and knobs

A display needs two lines: the wires, and the chip.

```cpp
#include <epixo/displays/SpiBus.h>
#include <epixo/displays/ST7789.h>

epx::SpiBus bus(5, 16, 17);            // CS, DC, RST. Use -1 for a pin your display does not have
epx::ST7789 display(bus, 240, 280);    // the size printed in the shop, held upright
```

## The wires

| | |
|---|---|
| `SpiBus(cs, dc, rst)` | SPI on every board. `.pins(sck, mosi)` picks other pins on chips that can move them |
| `I2cBus(address)` | four-wire OLED displays. The address is `0x3C` or `0x3D` |
| `DmaBus(cs, dc, rst, sck, mosi)` | fast SPI on the ESP32 family. One strip is sent while the next is drawn |
| `QspiBus(cs, sck, d0, d1, d2, d3, rst)` | four data lines on the ESP32 family, for AMOLED and ST77916 |

A display picks its own speed. Add one as the last value when the wires are long: `SpiBus bus(5, 16, 17, 20000000);`

## The chips

| Header | Displays | Size when you give none |
|---|---|---|
| `ST7789.h` | 1.14 to 2.8 inch IPS | 240 × 320 |
| `ST7735.h` | 0.96 to 1.8 inch | 128 × 160 |
| `ILI9341.h` | 2.2 to 3.2 inch | 240 × 320 |
| `ILI9488.h` | 3.5 to 4 inch, also ILI9486. Slow over SPI, because it takes three bytes for each pixel | 320 × 480 |
| `ST7796.h` | 3.5 to 4 inch | 320 × 480 |
| `GC9A01.h` | round 1.28 inch | 240 × 240 |
| `GC9107.h` | 0.85 to 1.1 inch | 128 × 128 |
| `ST77916.h` | round 1.5 to 1.85 inch, four data lines | 360 × 360 |
| `CO5300.h` `SH8601.h` `RM67162.h` `RM690B0.h` | AMOLED, four data lines | 466 × 466, 368 × 448, 240 × 536, 450 × 600 |
| `SSD1306.h` `SH1106.h` `SH1107.h` | one-colour OLED | 128 × 64, 128 × 64, 128 × 128 |
| `SSD1327.h` `SSD1322.h` | OLED with sixteen shades | 128 × 128, 256 × 64 |
| `SSD1351.h` | colour OLED | 128 × 128 |
| `EPaper.h` | e-paper, see below | |

## When the picture looks wrong

| What you see | What to try before `screen.begin()` |
|---|---|
| Black shows as white | `display.invert()` |
| Red and blue are swapped | `display.bgr()` |
| The picture is shifted or has a noisy edge | `display.offset(x, y)` |
| It reads backwards | `display.mirror(true, false)` |
| Nothing, but the light is on | Check DC and RST. Try a lower speed |
| Nothing, and no light | `display.light(pin)` for boards that switch the light with a pin |

`screen.rotate(1)` turns the screen with the clock in quarter turns, and touch turns with it. `screen.brightness(120)` sets the light, `screen.sleep(true)` turns the display off. `screen.idle()` tells how long nobody touched it.

## E-paper

```cpp
#include <epixo/displays/EPaper.h>
epx::SpiBus bus(5, 17, 16);
epx::EPaper290 display(bus, 4);        // the last pin is BUSY
```

`EPaper154`, `EPaper213`, `EPaper290`, `EPaper420`, `EPaper426` and `EPaper750` are the usual black and white displays. For a third colour use `SSD1680(bus, BUSY, 128, 296, true)`, for four inks `FourInks` and for six inks `Spectra6`. Quick updates change only a part. Now and then the display redraws everything with a flash, which wipes away what was left behind. `display.quick(0)` always does so, which older displays need. Displays with more inks have no quick update and take 15 to 30 seconds.

E-paper wears a little with every update, so change it when there is something new and not in every loop.

## RGB, MIPI-DSI and other large panels

On the ESP32 family the library draws on every panel of Espressif's `esp_lcd`: `epx::EspLcd display(panel, 800, 480);`

## On top of another library

Keep the display settings you already have and add Epixo on top. There is an example for each in `examples/OtherLibraries`.

| Library | Header | |
|---|---|---|
| TFT_eSPI | `bridges/TFT_eSPI.h` | `epx::OnTFT_eSPI display(tft);` |
| ESP32_Display_Panel | `bridges/ESP32_Display_Panel.h` | `epx::OnDisplayPanel<esp_panel::board::Board> display(board, w, h);` |
| LovyanGFX, M5GFX | `bridges/LovyanGFX.h` | `epx::OnLovyan<LGFX> display(lcd);` |
| Arduino_GFX | `bridges/Arduino_GFX.h` | `epx::OnArduino_GFX display(*gfx, w, h);` |
| Adafruit GFX | `bridges/Adafruit_GFX.h` | `epx::OnAdafruit<Adafruit_ST7789> display(tft, w, h);` |
| U8g2 | `bridges/U8g2.h` | `epx::OnU8g2 display(u8g2, w, h);` |
| GxEPD2 | `bridges/GxEPD2.h` | `epx::OnGxEPD2 display(paper);` |

TFT_eSPI 2.5 does not compile with version 4 of the ESP32 core. Use version 3 of the core with it, or the library's own drivers.

Anything else: take `epx::Display` and write one function, `push(const Rect& area, uint16_t* pixels)`.

## Touch

```cpp
#include <epixo/touch/CST816.h>
epx::CST816 touch(240, 280, 21, 14);   // size of the display, RST, INT
screen.input(touch);                   // in setup()
```

`CST816` is on most small and round displays, `FT6236` also reads FT6336, FT5x06 and FT3168, `GT911` is on larger ones, and `XPT2046` is on displays you press. When a touch lands in the wrong place, try `touch.swapXY()` or `touch.mirror(true, false)`. `AnyTouch` takes the point from your own code.

## Buttons and knobs

```cpp
epx::PushButton next(0, epx::Press::Next, epx::Press::Enter);   // short press, long press
epx::Knob knob(32, 33, 25);                                     // A, B, button
screen.input(next);
screen.input(knob);
```

An outline shows where you are. Turning the knob moves on, pressing picks, and turning then changes the value.
