---
title: "Coming from Manim"
type: guide
area: engine
date: 2026-12-11
summary: "For a person who writes Manim: how a scene becomes a timeline, what each name became, what works differently and why, and the capabilities that are built, built differently, or not built."
---

# Coming from Manim

This page is for a person who already writes scenes in Manim, the library 3Blue1Brown made
and the community edition grew, and wants to write the same scene with the animation
engine of lonely-chart. It shows one scene in both, then the names that changed, the four
things that work differently and why, and every capability of Manim with its state here.
The first steps are in [Animate with a timeline](animate-with-a-timeline.md), and every
item in [the reference](../../reference/engine.md).

## The same scene in both

A scene of Manim, Community Edition:

```python
class SquareToCircle(Scene):
    def construct(self):
        square = Square(color=BLUE)
        circle = Circle(color=ORANGE, fill_opacity=0.25)
        self.play(Create(square))
        self.play(Transform(square, circle), run_time=2)
        self.wait()
```

The same scene as a timeline:

```ts
import { BLUE, Circle, ORANGE, Square, create, record, transform } from "@lonely-chart/visual-runtime";

const timeline = record((stage) => {
  const square = new Square({ color: BLUE });
  const circle = new Circle({ color: ORANGE, fillOpacity: 0.25 });
  stage.play(create(square));
  stage.play(transform(square, circle), { runTime: 2 });
  stage.wait();
});

timeline.durationMs; // 4000
```

Three things differ on the surface. `construct` is a function given to `record`, and `self`
is the `stage` it receives. Classes of objects are made with `new`, and animations are
functions in lower camel case, so `Create(square)` is `create(square)`. Options are an
object in camel case, so `run_time=2` is `{ runTime: 2 }`. The scene is not rendered to a
video: `record` gives a timeline, and the player plays it at any time, forward or backward
([Play a timeline](../player/play-a-timeline.md)).

## The names that changed

| Manim | Here | Why |
|---|---|---|
| `Scene`, `self` | `record(construct)`, the `stage` | "Scene" is a part of a story in lonely-chart ([the glossary](../../reference/glossary.md)) |
| `self.play(..., run_time=2, rate_func=linear)` | `stage.play(..., { runTime: 2, rateFunc: rate.linear })` | Options are one object; rate functions are under `rate`, beside the runtime's own easing |
| `self.add_subcaption(text)`, `subcaption=` | `stage.caption(text, seconds)`, `{ caption }` | Words are what a viewer who cannot see the canvas follows, so every step should have them |
| `self.next_section(name)` | `stage.nextSection(name)` | The same; a section is a place in the page's list, not a separate video file |
| `mobject.animate.shift(RIGHT)` | `mobject.animate.shift(RIGHT)` | The same |
| `always_redraw(lambda: ...)` | `mobject.addUpdater((m, clock) => m.become(...))` | One mechanism for both |
| `add_updater(lambda m, dt: ...)` | `addUpdater((m, { time, elapsed }) => ...)` | An updater is told the time, not the step; see below |
| `self.camera.frame` (`MovingCameraScene`) | `stage.camera` | Every stage has a camera that moves; no special scene |
| `ThreeDScene.set_camera_orientation(phi, theta)` | `stage.camera.setOrientation({ phi, theta })` | The same camera turns |
| Colors `BLUE`, `RED_E`, `#ff0000` | `BLUE`, `ORANGE`, ... tokens of the theme, or any CSS color | A token draws in both themes with the contrast checked; see below |
| `config.frame_width`, `pixel_height` | Fixed: 14.22 by 8 units, drawn in a view of 1920 by 1080 | The SVG scales to any size |
| `manim render -pql` | No command: the page of timelines plays what the gallery lists | A timeline is not a video |

## What works differently, and why

### A timeline is recorded once and then sought

Manim runs `construct` and writes frames as it goes. Here `record` runs `construct` once and
keeps, for each `play` and each `wait`, the state of every object at its start. The frame at
any time is that state with the animations of the step applied at their progress. So the
player can jump to a time, play backward, and change speed, and the frame at a time is the
same whatever was shown before ([the animation engine](../../architecture/animation-engine.md)).

The price is one rule a scene of Manim does not have: **a field of an object is replaced,
never changed in place.** Methods do this already, and the types help: the points of a path
are read only, so TypeScript refuses the first line below. Code that gets around the types
must keep the rule too:

```ts
// Refused by TypeScript. Run anyway, it changes the points the step before shares,
// and every earlier frame changes too.
square.points[0] = [2, 2, 0];
// Replaces them: the step before keeps its own.
square.setPoints([[2, 2, 0], ...square.points.slice(1)]);
```

### Updaters are told the time

Manim's updater with `dt` adds a little change each frame: a dot that moves `dt` to the right
each frame ends where the frames took it, and a frame cannot be sought without the frames
before. An updater here is told `clock.time`, the time of the timeline, and
`clock.elapsed`, the seconds since it was added, and sets the object from them:

```ts
dot.addUpdater((m, { elapsed }) => m.moveTo([elapsed - 3, 0, 0]));
```

What truly needs the past, the trail a moving point leaves, is a `TracedPath`: the stage
shows it every moment of the finished timeline once, in order, sixty times a second.

### Text is drawn by the browser

Manim draws `Text` with Pango and `Tex` with LaTeX, both as outlines. Here a `Text` is a line
of the page's font, drawn by the browser, so it can be selected and read by a screen reader,
and it uses the font of the theme. It is placed and scaled like any object, and it can fade,
be written letter by letter and move, but it cannot morph into a shape:
`transform(text, circle)` throws and says to use `fadeTransform`. A formula is TeX, typeset
by MathJax into outlines whose parts can be matched from one formula to the next.

### Colors follow the theme

`BLUE` here is a token, `token:category.blue`, which the renderer turns into the blue of the
light or the dark theme. The eight colors of the categorical palette are those of Okabe and
Ito, which people with each common kind of color blindness tell apart, and each has a
contrast of 3:1 or more on the canvas of both themes. A CSS color such as `"#ff0000"` is
drawn as it is in both themes; prefer a token.

## What is built

<!-- capabilities:start -->
<!-- capabilities:end -->

## History

| Date | What changed |
|---|---|
| 2026-12-11 | First written, with the engine. |
