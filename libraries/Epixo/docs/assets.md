# Fonts, icons and pictures

Only what your sketch uses ends up on the chip, so include as many headers as you like.

## Fonts

```cpp
#include <epixo/fonts/Inter.h>
epx::Label title(home, 20, 20, 200, 24, "Hello");
void style() { title.font(epx::font::InterSemiBold).size(22); }
```

Fonts are stored as outlines, so one font draws at every size, also between whole pixels. A family with western letters takes 15 to 25 KB for each weight.

| | |
|---|---|
| Everyday | Inter, Roboto, RobotoCondensed, Poppins, Montserrat, Outfit, Manrope, Rubik, Nunito, DMSans, SpaceGrotesk, PlusJakartaSans, Geist, Lexend, Figtree, Urbanist, Sora, Barlow, BarlowCondensed |
| Technical | JetBrainsMono, SpaceMono, Oxanium, Orbitron, Exo2, Rajdhani, ChakraPetch, BebasNeue, Teko, Oswald |
| With serifs | Fraunces, InstrumentSerif |
| Slanted | Exo2Italic |
| Numbers | `Numbers.h` with Volt in three weights and Segment. They hold digits and signs only |
| Very small | `Pixel.h` with ten fonts made of dots, from 4 × 6 to 10 × 20 |

Weights add to the name: `InterLight`, `Inter`, `InterMedium`, `InterSemiBold`, `InterBold`, `InterExtraBold`. Names that end in `Digits`, such as `InterBoldDigits`, hold only numbers and take about 1.5 KB.

### Other alphabets

Headers such as `InterGreek.h`, `RobotoCyrillic.h`, `ManropeVietnamese.h`, `Cairo.h` for Arabic, `NotoSansHebrew.h` and `NotoSansThai.h` hold more letters. Chain them, and text finds the right one:

```cpp
#include <epixo/fonts/InterGreek.h>
static const epx::Font text = epx::font::Inter.with(epx::font::InterGreek);
```

Arabic letters join, and Arabic and Hebrew run from right to left. Languages that need a word list to break lines, such as Thai, break at spaces.

## Icons

```cpp
#include <epixo/icons/Line.h>      // epx::icon::Bell
#include <epixo/icons/Bold.h>      // epx::iconBold::Bell, better below 24 pixels
#include <epixo/icons/Solid.h>     // epx::iconSolid::Bell
#include <epixo/icons/Moving.h>    // epx::moving::Bell
```

An icon takes about 250 bytes. Find names in the [icon library](https://epixo.nextbuilderdiy.workers.dev/library) or in the headers.

## Your own

The Epixo editor turns fonts, SVG files, pictures, GIFs and videos into headers, and keeps them in folders for your next project. The same converter works without the editor. It needs [Node.js](https://nodejs.org) and nothing else:

```
node extras/tools/convert.js font Title.ttf --name Title
node extras/tools/convert.js icon bell.svg lamp.svg
node extras/tools/convert.js picture photo.png
node extras/tools/convert.js film walk-*.png --ms 80
```

Keep fonts small by leaving out letters you do not need. `--from` reads the texts of your sketch and takes only their letters:

```
node extras/tools/convert.js font Title.ttf --from MySketch.ino --also "0123456789"
```

For pictures the converter picks the smallest format that keeps every colour. `--shape` keeps only the shape, which you then draw in any colour.

Check the licence of a font or picture before you use it in a product.
