# File formats

For people who write their own converters. `extras/tools/epixo.js` writes all of these. Numbers of two and three bytes start with the low byte.

## Outlines

Fonts and icons are closed loops of straight lines and quadratic curves. Coordinates are steps from the point before, and the first point of the first loop starts from 0, 0.

- A *number* takes seven bits from each byte, low bits first. The highest bit says that more bytes follow.
- A *signed number* `v` is stored as `2v`, or `-2v - 1` when it is below zero.

```
for every loop:   number of points
  for every point:  signed step in x, times 2, plus 1 when the point is on the line
                    signed step in y
0 at the end
```

A point that is not on the line pulls the curve towards it. Between two such points lies one on the line, half way.

## Icon

A byte `1`, then outlines on a grid of 512 × 512 with y pointing down.

## Font

| Bytes | |
|---|---|
| 1 | `1` for outlines, `2` for dots |
| 1 | `0` |
| 2 | grid: units to the size of the font |
| 2 × 3 | room above and below the baseline, and the gap between lines |
| 2 × 2 | height of capitals and of small letters |
| 2 | number of letters |
| 2 | number of runs |
| 3 | where the kerning table starts, or 0 |
| 7 for each run | first letter (3), how many follow each other (2), place in the list below (2) |
| 5 for each letter | width (2), where its outline starts (3), or 0 when it is empty |

The kerning table has the number of left and right classes, the step, the left class and then the right class of every letter, and a signed byte for every pair of classes.

An outline starts with its box: signed left and top, then width and height. A letter of dots has width, height, left and top as bytes, then its rows without gaps, highest bit first.

## Picture

| Format | |
|---|---|
| `Rgb565` | two bytes for each pixel |
| `Rgb565Alpha` | the same, and after all pixels one byte of opacity for each |
| `Shape8`, `Shape4`, `Shape1` | only opacity, with 8, 4 or 1 bit. Rows start at a whole byte, highest bits first |
| `Color8`, `Color4`, `Color2` | a place in the palette. A palette colour has two bytes of RGB565 and one of opacity |

`Rgb565`, `Shape8` and `Color8` can be packed. First comes the start of every row in three bytes, counted from the beginning of the data. A row is a list of runs: a byte `n` below 128 is followed by `n + 1` pixels, and from 128 on by one pixel that is repeated `n - 126` times.

## Film

A list of pictures in the same format, and how many milliseconds each one stays. Frames that look the same point to the same data.

## Moving icon

A byte `1`, the length of one round in milliseconds (2), the moment that looks best on its own (1) and the number of parts. Every part is an outline whose place, size, angle, opacity or points change along tracks of 33 samples. `packMotion` in `extras/tools/epixo.js` and `icon.cpp` show the details.
