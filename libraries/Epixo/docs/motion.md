# Movement

Components move on their own: a gauge glides to a new value, a switch slides, a page swipes in. These are the parts for movement of your own.

## A value that glides

```cpp
epx::Value level;
level.to(80, 600, epx::Ease::InOut);       // to 80 in 0.6 seconds
if (level.step(epx::now())) redraw();      // in every frame
```

The ways to get there are `Linear`, `In`, `Out`, `InOut`, `Back`, `Spring`, `Bounce` and `Step`. For things that follow a finger use `Spring`, which keeps its speed when the goal changes.

## Any component

```cpp
epx::Mover entrance(card);
entrance.from(0, 40, 0.9, 0);              // starts 40 pixels lower, a little smaller and invisible
entrance.enter(500, epx::Ease::Back, 120); // arrives in half a second, after a short wait
```

`dx`, `dy`, `scale`, `turn` and `alpha` are values you can also move one by one.

## Icons

`IconView.motion(...)` gives any icon a movement: `Spin`, `SpinBack`, `Tick`, `Pulse`, `Beat`, `Bounce`, `Float`, `Shake`, `Swing`, `Wiggle`, `Nod`, `Fade`, `Blink`, `Flip`, `Celebrate`, `Rise`, `Fall`, `Pass`, `Reveal` and `Pop`.

The icons in `epixo/icons/Moving.h` have moving parts: rain falls, a battery fills, a gear turns. They are stored as shapes, not frames, so they are sharp at every size and smooth at every speed.

## Keyframes

```cpp
static const epx::Key HOP[] = {{0, 0, epx::Ease::Linear}, {200, -30, epx::Ease::Out}, {420, 0, epx::Ease::Bounce}, {1500, 0, epx::Ease::Linear}};
epx::Track hop(HOP);
int y = hop.at(millis()).nearest();
```

## A whole scene

```cpp
static const epx::Cue OPENING[] = {{0, showLogo}, {900, showTitle}, {1600, showHome}};
epx::Timeline opening(OPENING);
screen.play(opening);
```

## Less movement

`epx::still = true;` sends everything straight to its end. E-paper displays turn it on themselves.
