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

Every capability of Manim that explains something on a screen, by area, with its state
here. "Built" means under Manim's name, camel cased, and with its behavior; "built
differently" says what differs and why; "not built" says why not. The names are in
[the reference](../../reference/engine.md).

### Objects, animations and the scene

| State | Capabilities |
|---|---|
| Built | `Mobject`, `VMobject`, `Group`, `VGroup`, `VDict`; every shape of `geometry` (arcs, circles, dots, ellipses, annuli, sectors, lines, dashed lines, tangent lines, arrows, vectors, curved and double arrows, polygons, regular polygons, stars, rectangles, squares, rounded rectangles, cubic curves, elbows, angles, right angles, surrounding and background rectangles, crosses, underlines, screen rectangles); `Polygram`, `Cutout`, `ConvexHull`, `ArcPolygon`, `CurvesAsSubmobjects`; the six arrow tips and `StealthTip`; `Create`, `Uncreate`, `DrawBorderThenFill`, `Write`, `Unwrite`, `ShowIncreasingSubsets`, `ShowSubmobjectsOneByOne`, `AddTextLetterByLetter`, `RemoveTextLetterByLetter`; `FadeIn`, `FadeOut` with shift and scale; `GrowFromPoint`, `GrowFromCenter`, `GrowFromEdge`, `GrowArrow`, `SpinInFromNothing`; `Transform`, `ReplacementTransform`, `TransformFromCopy`, `ClockwiseTransform`, `CounterclockwiseTransform`, `FadeTransform`, `FadeTransformPieces`, `MoveToTarget`, `Restore`, `ApplyFunction`, `ApplyPointwiseFunction`, `ApplyMatrix`, `ApplyComplexFunction`, `FadeToColor`, `ScaleInPlace`, `ShrinkToCenter`, `CyclicReplace`, `Swap`, `SpiralIn`; `Rotate`, `Rotating`, `MoveAlongPath`, `Homotopy`, `MaintainPositionRelativeTo`, `UpdateFromFunc`, `UpdateFromAlphaFunc`; `AnimationGroup`, `LaggedStart`, `LaggedStartMap`, `Succession`; `.animate`; every rate function of Manim, and the easings of CSS; sections; subcaptions; `TracedPath`; the moving camera |
| Built differently | Updaters are told the time, not `dt` (above). `Text` and `Paragraph` are drawn by the browser and do not morph into shapes (above). Colors are tokens of the theme (above). A field is replaced, never changed in place (above). Manim's `Label` is `BoxedLabel`, since `Label` names the label of a node here |
| Not built | `MarkupText` and Pango markup: the words of a text are one style. `Code`, with its highlighting: no golden presentation needs it yet. `VectorizedPoint` as an object of its own: a `Dot` of radius 0 does its work. The interactive scene (`interactive_embed`), the OpenGL renderer, shaders, sound and the export of a video |

### Coordinates and plots

| State | Capabilities |
|---|---|
| Built | `ValueTracker`, `ComplexValueTracker`, `DecimalNumber`, `Integer`, `Variable`, `ChangeDecimalToValue`, `ChangingDecimal`; `ParametricFunction` with discontinuities, `FunctionGraph`, `ImplicitFunction`; `NumberLine` with ticks, numbers, labels, a tip and linear or logarithmic scaling, `UnitInterval`; `Axes` with `c2p` and `p2c`, labels and coordinates, `plot`, parametric, implicit, polar and line graphs, derivative and antiderivative graphs, graph labels, vertical and horizontal lines, `getArea` between two graphs, Riemann rectangles, the slope and angle of a tangent, `getSecantSlopeGroup`; `ThreeDAxes`, `NumberPlane`, `ComplexPlane`, `PolarPlane`; `BarChart` with `changeBarValues`; `ArrowVectorField`, `StreamLines` and their flow |
| Built differently | A logarithmic axis takes its range in the numbers themselves, `[1, 1000]`, not in exponents. Ticks of a range without a step come from `d3-scale`. An area and Riemann rectangles have one paint, not a gradient, and rectangles under the axis are vermilion. Stream lines are integrated by fourth-order Runge-Kutta from a seeded grid, and each line has one paint. A vector that is not finite is an error, where Manim warns and draws nothing |
| Not built | `plot_surface` over axes: draw a `Surface`. Gradients along a stroke. `VectorField.nudge` and `start_submobject_movement`, which move objects by small steps one after the other and so cannot be sought. The `@` operator, which TypeScript does not have: call `c2p` |

### TeX, braces, matrices and tables

| State | Capabilities |
|---|---|
| Built | `MathTex`, `SingleStringMathTex`, `Tex`, `Title`, `BulletedList`; parts by TeX, `set_color_by_tex`, `substrings_to_isolate`, `{{ }}`, `tex_to_color_map`; `TransformMatchingShapes`, `TransformMatchingTex` with a key map, and `TransformMatchingStrings` of 3Blue1Brown; `Brace`, `BraceLabel`, `BraceText`, `BraceBetweenPoints`; `Matrix`, `IntegerMatrix`, `DecimalMatrix`, `MobjectMatrix`; `Table`, `IntegerTable`, `DecimalTable`, `MathTable`, `MobjectTable` |
| Built differently | TeX is typeset by MathJax 4 in the browser, not by LaTeX, so there is no preamble and no template: a `macros` option gives what `\newcommand` would. Colors are set with `setColorByTex`, not `\color`, so they follow the theme. A glyph knows what it is, so a matching transform pairs glyphs by identity, not by the order of the source. A `BulletedList` is a stack of formulas |
| Not built | LaTeX packages outside MathJax's (TikZ, `\usepackage`), line breaks inside `Tex`, `ArcBrace`, and the background rectangles of matrices and tables. A notation drawn with strokes (`\enclose{circle}`) and a character the font lacks are refused with an error that names them |

### Solids and the camera in space

| State | Capabilities |
|---|---|
| Built | The camera of a solid scene, with `phi`, `theta`, `gamma`, `zoom` and a focal distance; `move_camera`, the ambient rotation and the illusion of depth; objects fixed in the frame and facing the camera; `Surface` with a checkerboard or colors by value, `Sphere`, `Dot3D`, `Cube`, `Prism`, `Cone`, `Cylinder`, `Torus`, `Line3D`, `Arrow3D`, `Tetrahedron`, `Octahedron`, `Icosahedron`, `Dodecahedron`, `Polyhedron`; the shading of Manim's point of light |
| Built differently | Each face has one lit paint, not a gradient. Lighting is two sided, so the side seen is the side lit. The faces of a closed opaque solid that look away are not drawn, which halves the marks. A `Line3D` is a stroke as wide as Manim's cylinder |
| Not built | `ConvexHull3D`, the exponential projection, a light that moves, and the updater that rebuilds a polyhedron from moved corners |

### Indication, graphs and files

| State | Capabilities |
|---|---|
| Built | `Indicate`, `Flash`, `FocusOn`, `Circumscribe`, `ShowPassingFlash`, `ShowPassingFlashWithThinningStrokeWidth`, `Wiggle`, `ApplyWave`, `Blink`, `Broadcast`, and the frame flashes of 3Blue1Brown; `Graph` and `DiGraph` with the circular, shell, spiral, partite, random, spring and tree layouts, labels, and vertices and edges added and removed; `LabeledDot`, `AnnotationDot`, `LabeledLine`, `LabeledArrow`; `SVGMobject` as `SvgMobject`; `ImageMobject` |
| Built differently | `Blink` refuses more than three flashes a second, the limit for content that may cause seizures. The spring layout runs the forces of `d3-force` for a fixed number of steps with a seeded generator, with no timer, and the tree layout is the tidy tree of `d3-hierarchy`. Edges run from rim to rim. An SVG file is read by the engine's own reader, which refuses a script, an external reference, a style sheet and any element it does not draw, by name. An image needs words that say what it shows, `alt`, and takes a `data:` or relative address only |
| Not built | The planar, spectral and Kamada-Kawai layouts, which need networkx; `WiggleOutThenIn`, `TurnInsideOut` and `FlashyFadeIn` of 3Blue1Brown; the filters and pixel arrays of an image, since the engine decodes no picture |

## History

| Date | What changed |
|---|---|
| 2026-12-11 | First written, with the engine. |
