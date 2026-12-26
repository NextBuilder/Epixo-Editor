# Components

A component lives on a page. Create it with its page, its place and its size, and the screen does the rest.

```cpp
epx::Page home(screen);
epx::Button lamp(home, 20, 40, 120, 48, epx::iconSolid::Lamp, "Lamp");

void setup() {
  screen.begin();
  lamp.toggles();
  lamp.on([](epx::Widget&) { digitalWrite(LED_BUILTIN, lamp.isOn()); });
}
```

Settings return the component, so they chain: `title.strong().size(20).color(0x0A84FF);`

## What every component can do

| | |
|---|---|
| `on(function)` | runs when it is pressed or changed |
| `place(x, y)`, `resize(w, h)` | moves and resizes it |
| `show()`, `hide()`, `enable(false)` | shows, hides or greys it out |
| `theme(t)` | gives it its own colours and fonts |
| `tag` | a number for you, handy when several components share one function |

## Text and pictures

| Component | What it is | Useful settings |
|---|---|---|
| `Label(page, x, y, w, h, "text", Align::Left)` | Words | `set` `print("%d of %d", 3, 8)` `size` `strong` `soft` `color` `wrap(lines)` `glide` for text that is too long |
| `Number(page, x, y, w, h, "W", decimals)` | A big number with a small unit. It counts to each new value | `set(value)` `font` `color` `lean` `time` for clocks and countdowns, `empty("--")` |
| `IconView(page, x, y, size, icon::Bell)` | An icon | `color` `motion(Motion::Swing)` |
| `MovingView(page, x, y, size, moving::Rain)` | An icon that was drawn to move | `colors` `speed` `play` `stop` |
| `Picture(page, x, y, image)` | A picture | `tint` |
| `FilmView(page, x, y, film)` | Frames that play | `play` `stop` |
| `Pill(page, x, y, w, h, "Optimal", colour)` | A word on a coloured lozenge | `set` `solid` |
| `Card(page, x, y, w, h)` | A surface behind other components | `color` `corners` `shadow` `outline` `glow` |
| `QrCode(page, x, y, size, "text")` | A code to scan | `wifi("name", "password")` |
| `Led(page, x, y, size, colour)` | A small light | `set(true)` `color` |
| `Backdrop(page, Backdrop::Aurora, a, b)` | Light behind a page: `Aurora`, `Streaks`, `Sparks`, `Rays`, `Grid`, `Waves` | `strength` `drift` |

## Things to press

| Component | What it is | Useful settings |
|---|---|---|
| `Button(page, x, y, w, h, "Start")` | A button. With an icon: `Button(page, x, y, w, h, icon::Play, "Start")` | `look` with `Filled`, `Soft`, `Outline`, `toggles` `isOn` `stacked` `corners` `color` |
| `Switch(page, x, y, on)` | On or off | `set` `isOn` |
| `Checkbox(page, x, y, w, h, "text")` | A mark to set | `radio` for one of several |
| `Segmented(page, x, y, w, h, names)` | Two to five choices side by side | `chosen` |
| `Slider(page, x, y, w, h, from, to, value)` | Drag to choose. Taller than wide makes it stand up | `step` `colors` `bar(&icon)` for a thick bar |
| `Stepper(page, x, y, w, h, from, to, value, step, "°")` | A number with minus and plus | `value` |
| `Roller(page, x, y, w, h, names)` or `Roller(…, 0, 59)` | A wheel to roll through | `chosen` `number` `solid` for a filled band |
| `Dropdown(page, x, y, w, h, names)` | Shows one choice and opens a list of all | `chosen` `corners` |
| `TextField(page, x, y, w, h, "hint")` and `Keyboard(page, x, y, w, h, field)` | A line to type in, and its keys | `secret` `digits` `text` `keys(keyboard)` for several fields |

## Values at a glance

| Component | What it is | Useful settings |
|---|---|---|
| `Progress(page, x, y, w, h)` | A bar | `busy` `pieces(8)` `corners(4)` |
| `Gauge(page, x, y, size, from, to)` | An arc that fills | `thick` `flat` `glow` `ticks(20, 5)` `needle` `through(stops)` and `knob()` to turn it into a dial |
| `Ring(page, x, y, size)` | A full ring | the same |
| `Donut(page, x, y, size)` | Several values in one ring | `set(slices)` |
| `LevelBar(page, x, y, w, h)` | Zones with a marker, such as battery health | `zones` `through` |
| `Battery(page, x, y, w, h)` | A battery | `charging` |
| `Signal(page, x, y, w, h)` | Bars | `rssi(WiFi.RSSI())` |
| `Chart<60>(page, x, y, w, h)` | The last sixty points as `Line`, `Area`, `Bars` or `Dots` | `add` `range` `grid` `tip` |
| `Clock(page, x, y, size)` | A clock with hands | `set(h, m, s)` `numbers` |
| `PortRow(page, x, y, w, h, "C1")` | A charging port | `set(45.5)` gives power, `set(-20)` takes it, `set(0)` is off, `color` and `font` change its look |
| `Spinner(page, x, y, size)` | Something is going on | `Arc` `Dots` `Rays` |

`range(from, to)`, `set(value)` and `colors(a, b)` work on every bar, gauge and ring.

## Lists, pages and messages

| Component | What it is | Useful settings |
|---|---|---|
| `Scroll(page, x, y, w, h)` | Content taller than its box. Create the components inside it | `to` |
| `Carousel(page, x, y, w, h, pages)` and `PageDots` | Pages to swipe. Place things from `left(i)` | `to` `page` |
| `Row(list, x, y, w, h, "Wi-Fi", "Home", &icon)` | A line of a settings page | `arrow` `line` `tile` |
| `TabBar(page, x, y, w, h, tabs)` | Buttons along the bottom | `chosen` |
| `Tabs(page, x, y, w, h, names)` | Names with a line under the chosen one | `holds(0, group)` shows a group for each name, `low` |
| `Table(page, x, y, w, h, cells, 2)` | Rows and columns of words. It scrolls when there are many | `set(row, column, text)` `head` `widths` `rowHeight` |
| `Menu(page, x, y, w, h, items)` | A list for screens with buttons or a knob | `chosen` |
| `Toast(screen)` | A message that comes and goes: `toast.say("Saved")` | `color` |
| `Dialog(screen, "Erase?", "You cannot undo it.", "Erase", "Keep")` | A question over everything | `open([](bool yes) { … })` |

A `Group(page, x, y, w, h)` holds components that move, hide and fade together.

`Toast` and `Dialog` belong to the screen, so create them once for all pages. Create them after the pages.

## Pages

```cpp
screen.show(settings, epx::Go::Left);      // Cut, Left, Right, Up, Down, Cover, Uncover, Fade, Zoom
home.back(0xFFFFFF);                       // the colour or gradient behind it
home.onSwipe([](epx::Press way) { if (way == epx::Press::Left) screen.show(settings, epx::Go::Left); });
```

## Themes

```cpp
epx::Theme look = epx::midnightTheme(epx::font::Inter, epx::font::InterSemiBold, epx::font::VoltBold)
                    .colors(0x1C8CFF, 0x45F0FF).rounded(20).sized(18);
```

The three fonts are for text, for titles and buttons, and for big numbers. `lightTheme` suits most screens. `darkTheme` and `midnightTheme` suit dim rooms, chargers and AMOLED. `monoTheme` is for one-colour OLED and `paperTheme` for e-paper. `.glowing()` lights up gauges and numbers.

## The same page on a sharper display

```cpp
void setup() {
  screen.scale(2);   // a page made for 240 x 240 fills 480 x 480
  screen.begin();
}
```

Everything is drawn again at the new size, so text, curves and glow stay sharp. Positions, sizes and touch keep the numbers you wrote, and `screen.width()` gives the size of the page.
