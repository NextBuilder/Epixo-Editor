# Epixo runtime

`epixo_rt.c` builds LVGL screens from a short text script. It compiles on LVGL 8.4 and 9.x, and it is what the Epixo canvas, Live Mirror firmware and exported projects use to draw your design.

```c
#include "epixo_rt.h"

epixo_rt_init();
epixo_rt_exec(script);              // run a whole script

char cmd[] = "L\t2\tfade";          // or one command at a time
epixo_rt_line(cmd);                 // the buffer may be modified
```

## Script format

One command per line, with fields separated by tabs.

| Command | Meaning |
|---|---|
| `X` | Reset everything |
| `S <screen> <RRGGBB>` | Create or replace a screen |
| `W <type> <id> <x> <y> <w> <h>` | Start a widget |
| `P <key> <value>` | Set a property of that widget |
| `E` | Build the widget |
| `L <screen> [animation]` | Load a screen |
| `K <screen>` | Delete a screen |
| `V <widget> <value>` | Show a new value: the text of a label, the points of a chart, or a number |

Widget types are `label`, `button`, `panel`, `tabs`, `icon`, `image`, `switch`, `slider`, `checkbox`, `dropdown`, `roller`, `textarea`, `keyboard`, `arc`, `bar`, `chart`, `table`, `spinner` and `led`. Properties a widget does not use are ignored.

| Property | Value |
|---|---|
| `text`, `options`, `data`, `icon` | Text, with `\n` for a new line |
| `fg`, `bg`, `bg2`, `accent`, `borderColor` | Colour as `RRGGBB` |
| `face` | Name of a font you registered, such as `inter`. Leave it out for Montserrat. |
| `font`, `align`, `pad`, `padb`, `radius`, `thick`, `border`, `value`, `min`, `max`, `opacity` | Whole numbers |
| `checked`, `showValue`, `flat`, `shadow`, `hidden`, `oneLine`, `password`, `scroll`, `bottom` | `0` or `1` |
| `tabs`, `page` | Puts a widget on a tab: the id of the `tabs` widget, and the tab counted from 0. Its position is then measured from the page. |
| `tapTo`, `tapAnim` | Screen to open when tapped, and the animation |
| `img` | Picture size and format: `<width>,<height>,<1 if it has an alpha plane>` |
| `imgd` | The next piece of the picture in base64: LVGL's RGB565 plane, then the alpha plane. Repeat until it is all sent. |

A `panel` or `button` with `bg2` fades from `bg` at the top to `bg2` at the bottom. `flat` gives an `arc` straight ends and a `chart` a plain line without dots. `thick` sets the width of that line.

For `tabs`, `options` holds the names, `value` the open tab, `thick` the height of the bar, and `bottom` puts the bar below. For a `table`, `options` holds one row per line with `|` between the cells, `data` the column widths, `pad` and `padb` the space above and below the text, and `scroll` lets it scroll.

A keyboard types into the first text field on its screen, and into any other text field that gets focus.

## Fonts

Text uses the Montserrat sizes switched on in `lv_conf.h`. For other fonts, give the runtime a function that finds them. Return `NULL` for a font you do not have, and Montserrat is used. Epixo exports this function as `epixo_fonts.c`.

```c
const lv_font_t * epixo_fonts(const char * face, int size);

epixo_rt_set_fonts(epixo_fonts);
```

Licence: [LICENSE](LICENSE). You may ship these files inside firmware that shows screens designed with Epixo.
