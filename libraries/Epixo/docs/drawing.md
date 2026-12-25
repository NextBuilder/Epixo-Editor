# Drawing

Draw on the whole screen with `screen.draw`, or inside a page with a `Sketch` or a component of your own.

```cpp
screen.draw([](epx::Canvas& c) {
  using namespace epx;
  c.fill(0xF5F5F7);
  c.shadow(20, 24, 120, 80, 18, 14, Paint(0x000000).fade(40));
  c.rect(20, 20, 120, 80, 18, linear(20, 20, 140, 100, 0x0A84FF, 0x5AC8FA));
  c.arc(200, 60, 40, 10, 135, 340, 0x30B85A);
  c.text("Hello", 20, 140, TextStyle(font::InterBold, 28, 0x1D1D1F));
});
```

The screen is drawn in strips, so this function runs several times for one picture. Only draw in it. Read sensors and do sums in `loop()`.

## Shapes

| | |
|---|---|
| `fill(paint)` | everything |
| `rect(x, y, w, h, radius, paint)` | a box. Give four radii for four different corners |
| `frame(x, y, w, h, radius, thick, paint)` | its outline |
| `circle(cx, cy, r, paint)`, `ellipse`, `ring(cx, cy, r, thick, paint)` | round shapes |
| `arc(cx, cy, r, thick, from, to, paint)` | part of a ring. 0° points right and 90° points down |
| `slice(cx, cy, r, from, to, paint)`, `triangle`, `star`, `line(x0, y0, x1, y1, thick, paint)` | more shapes |
| `path(trace, paint)` | any outline: `c.path([](Pen& p) { p.move(10, 10); p.line(40, 60); p.quad(0, 60, 10, 10); }, colour)` |
| `stroke(trace, thick, paint, Cap::Round, from, to)` | a line along it. `from` and `to` run from 0 to 255, so a line can draw itself |
| `svg("M12 2 L22 20 H2 Z", x, y, scale, paint)` | path data from any drawing program |
| `shadow` `glow` `glowArc` | soft shadows and light |

Places and sizes can be fractions of a pixel, such as `10.5`, and every edge is smooth. On one-colour displays edges are sharp and shades become dots.

## Colours

A colour is `0xRRGGBB`. A `Paint` is a colour or a gradient:

```cpp
Paint sky = linear(0, 0, 0, 240, 0x5AC8FA, 0xFFFFFF);        // from one point to another
Paint sun = radial(120, 120, 60, 0xFFE08A, 0xFF7A3C);         // from the middle to the edge
Paint dial = sweep(120, 120, 135, 405, 0x0A84FF, 0x45F0FF);   // round a point, between two angles
```

`.via(colour)` adds a middle, `.through(stops)` takes any number of colours, `.fade(128)` makes it see-through and `.light()` adds light instead of covering what is there.

## Text

```cpp
TextStyle style(font::Inter, 16, 0x1D1D1F, Align::Center);
c.text("One line", 120, 40, style);                          // the baseline is at y
c.text("Text in the middle of a box", Rect(20, 60, 200, 80), style.wrap());
TextSize size = Canvas::measure("How wide?", style);
```

`wrap(width, lines)` breaks lines and ends in dots, `space` spreads letters, `line` sets the distance between lines and `lean(8)` slants them.

## Placing

`save` and `restore` keep the settings. `clip(rect)` limits where things show, `move(x, y)` shifts, `transform(Matrix::turn(30))` turns, `Matrix::scale` resizes and `fade(128)` makes everything after it see-through. Between `layer()` and `flatten(alpha)` things are drawn together and laid down as one, faded or cut to a rounded box.

## Your own component

Take `Widget`, and write `draw`. The example `OwnComponent` is a thermometer in twenty lines.

```cpp
class Dot : public epx::Widget {
 public:
  Dot(epx::Group& in, int x, int y, int size) : Widget(in, x, y, size, size) {}
  void draw(epx::Canvas& c) override { c.circle(r_.w / 2, r_.h / 2, r_.w / 2, theme().accent); }
};
```

- Call `dirty()` when it should be drawn again. In `tick(t)` you can move values on, as in `if (level_.step(t)) dirty();`
- Override `spread()` when it draws outside its box, for example a shadow.
- Return true from `takes()` to make it something people can press, and answer in `touch` and `press`. `fire()` calls the function given to `on`.
