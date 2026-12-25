# Memory and speed

The screen is drawn in strips. A bigger strip means fewer trips to the display, and a smaller one saves memory.

```cpp
epx::Screen<240 * 20> screen(display, look);          // 20 lines at a time
epx::Screen<240 * 20, 0> lean(display, look);       // and without layers, which halves the memory
```

A strip takes two bytes for each pixel, and layers take the same again. Without layers, whole groups cannot fade and a few moving icons lose their gaps. Everything else looks the same.

| Setting | Default | Notes |
|---|---|---|
| First number of `Screen` | 9,600 pixels. ESP8266 3,840, STM32F1 1,920, Arduino Mega 64 | Give it at least one full line of the display. For e-paper with more than two inks this is a must |
| Second number of `Screen` | 1 layer, or 0 on small chips | |
| `EPX_CELLS` | 1,024. Small chips 512, Arduino Mega 96 | Work space for shapes. Set it with a build flag such as `-DEPX_CELLS=512` |

## What takes time

Sending pixels takes longer than drawing them, so the library sends only what changed. To help:

- Use `DmaBus` or `QspiBus` on the ESP32 family. One strip is on its way while the next is drawn.
- Change small things. A number that counts redraws its own box, and a `Backdrop` that drifts redraws the whole screen.
- Call `screen.update()` often and never use `delay()` in `loop()`.
- Shadows and light with a big blur are the slowest shapes. Keep them out of things that move.

`screen.stats()` tells how many frames were drawn in the last second, how many milliseconds that took and how many pixels were sent. The example `Speed` prints it.

`screen.rate(30)` limits the frames in a second, which leaves more time for the rest of your sketch.

## What takes program memory

| | |
|---|---|
| The library with a few components | 60 to 110 KB |
| A font with western letters | 15 to 25 KB for each weight |
| A font with digits only | about 1.5 KB |
| An icon | about 250 bytes |
| A moving icon | 0.1 to 3 KB |

Components you do not use take nothing.
