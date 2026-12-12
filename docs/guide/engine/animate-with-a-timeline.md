---
title: "Animate with a timeline"
type: guide
area: engine
date: 2026-12-11
summary: "Write a timeline with the animation engine: put objects on a stage, play animations, name sections, give each step its words, write updaters that can be sought, and see it in the page of timelines."
---

# Animate with a timeline

The animation engine draws and moves shapes, text, plots and formulas from a program, in the
manner of Manim. You write what a viewer sees in order, the engine records it into a
timeline, and the player plays it with the same controls as a story. This page writes a
first timeline, reads what it gives, adds it to the gallery, and lists the mistakes the
engine refuses. Why it works this way is in
[the animation engine](../../architecture/animation-engine.md); every object and animation
is in [the reference](../../reference/engine.md).

## What it does

A timeline is a program in TypeScript. `record` runs it once and keeps each `play` and each
`wait` as a step. The timeline then gives the frame at any time, and that frame is always the
same for the same time, so the player can pause, seek, go backward and change the speed.

```mermaid
flowchart LR
    program["your program:<br/>add, play, wait"] -- "record, once" --> timeline["a timeline:<br/>steps, sections, words"]
    timeline -- "frameAt(time)" --> frame["a frame:<br/>paths and texts"]
    frame -- "the SVG renderer,<br/>in the theme" --> canvas["the canvas"]
```

The diagram shows the two moments of a timeline: the program runs once, and then each frame
is asked for by its time.

## Write a first timeline

The engine is exported by `@lonely-chart/visual-runtime`. A program receives a stage, puts
objects on it and plays animations:

```ts
import { BLUE, Circle, DOWN, ORANGE, Square, create, fadeOut, record, transform } from "@lonely-chart/visual-runtime";

const timeline = record((stage) => {
  const square = new Square({ color: BLUE });
  square.name = "shape";
  stage.nextSection("Draw");
  stage.play(create(square), { caption: "A square is drawn." });
  stage.play(transform(square, new Circle({ color: ORANGE, fillOpacity: 0.5 })), { caption: "It turns into a circle." });
  stage.wait(0.5);
  stage.play(fadeOut(square, { shift: DOWN }));
});
```

Read it line by line:

*   `new Square({ color: BLUE })` makes a square of side 2, in the middle of the frame. The
    frame is 14.2 units wide and 8 high, with the origin at its center and y going up, as
    in Manim.
*   `square.name = "shape"` gives the square the key of its mark, so a test or a page finds
    it. Without a name, the stage gives one in the order the objects arrive.
*   `create(square)` draws the outline from its start, in one second. A `play` puts an object
    that is not yet on the stage there.
*   `transform(square, circle)` turns the square into the circle: its points, its colors and
    its fill. The square stays the object on the stage; the circle is only the target.
*   `stage.wait(0.5)` holds the picture for half a second.
*   `fadeOut(square, { shift: DOWN })` fades the shape while it moves down, and takes it off
    the stage at the end.

## Read what it gives

The timeline lasts three and a half seconds, in four steps:

```ts
timeline.durationMs; // 3500
timeline.steps;
```

```json
[
  { "startMs": 0, "durationMs": 1000, "animations": 1 },
  { "startMs": 1000, "durationMs": 1000, "animations": 1 },
  { "startMs": 2000, "durationMs": 500, "animations": 0 },
  { "startMs": 2500, "durationMs": 1000, "animations": 1 }
]
```

The words of a step stay through the wait after it, so at 2.2 seconds they are those of the
transform:

```ts
timeline.sections; // [{ name: "Draw", startMs: 0 }]
timeline.captionAt(2200); // "It turns into a circle."
```

Halfway through the transform, the frame holds one path, between the square and the circle:

```ts
timeline.frameAt(1500).marks[0];
```

```json
{
  "kind": "path",
  "key": "shape",
  "d": "M1095 472.5C1050 435.22 974.78 405 892.5 405C855.22 450 825 …",
  "fill": "token:category.orange",
  "fillOpacity": 0.25,
  "stroke": { "mix": ["token:category.blue", "token:category.orange", 0.5] },
  "strokeOpacity": 1,
  "strokeWidth": 5.4,
  "dash": null
}
```

The coordinates are those of the frame, 1920 by 1080 units, with y going down as in SVG.
The colors are not values but tokens of the theme: the stroke is half blue and half orange,
and the renderer gives the value of each token in the light or the dark theme when it draws.
The stroke width 4 of Manim is 0.04 scene units, which is 5.4 units of the frame. At 3.5
seconds the square has left, and the frame has no mark: `timeline.frameAt(3500).marks` is
`[]`. These outputs are those of `packages/visual-runtime/test/engine-guide.test.ts`, which
runs every example of this page.

## Make one object follow another

An **updater** is a function that sets an object at every frame, from other objects or from
the time. Here a label stays over a dot that moves:

```ts
const timeline = record((stage) => {
  const dot = new Dot();
  const label = new Text("here", { fontSize: 36 });
  label.name = "label";
  label.addUpdater((text) => text.nextTo(dot, UP));
  stage.add(dot, label);
  stage.play(dot.animate.shift([3, 0, 0]), { rateFunc: rate.linear });
});
timeline.frameAt(500).marks.find((mark) => mark.key === "label");
```

```json
{
  "kind": "text", "key": "label", "text": "here",
  "matrix": [0.486, 0, 0, 0.486, 1162.5, 483.3],
  "fontSize": 100, "family": "sans", "weight": "normal", "italic": false,
  "fill": "token:text.default", "opacity": 1, "drawn": 1
}
```

Halfway, the dot is 1.5 units right of the center, and the label is over it: 960 + 1.5 × 135
is 1162.5. `dot.animate.shift(...)` turns the methods called after `animate` into one
animation, as in Manim.

> **Important.** An updater sets, it does not add. The engine calls it after it puts the
> object back to the state of the step, at any time a viewer asks for, in any order. Write
> `(m, clock) => m.setX(clock.elapsed)`, never `(m) => m.shift(RIGHT.times(0.01))`: the
> second moves the object by a step each frame, which has no meaning when frames are asked
> for out of order. `clock.time` is the time of the timeline and `clock.elapsed` the time
> since the updater was added, both in seconds.

## Typeset a formula

A formula is TeX, typeset by MathJax into outlines whose parts can be matched from one
formula to the next. MathJax is given to `record` as a port, `tex`, because it is large and
starts once, asynchronously; the program itself stays synchronous:

```ts
import { BLUE, MathTex, ORANGE, record, transformMatchingTex, write } from "@lonely-chart/visual-runtime";
import { createMathJaxRenderer } from "@lonely-chart/visual-runtime/mathjax";

const tex = await createMathJaxRenderer();
const timeline = record(
  (stage) => {
    const colors = { a: BLUE, b: ORANGE };
    const square = new MathTex("(", "a", "+", "b", ")^2", { texToColorMap: colors });
    const expanded = new MathTex("a^2", "+", "2", "a", "b", "+", "b^2", { texToColorMap: colors });
    stage.play(write(square));
    stage.play(transformMatchingTex(square, expanded), { runTime: 2 });
  },
  { tex },
);

timeline.durationMs; // 3000
timeline.frameAt(3000).marks.length; // 9: one for each glyph
```

Each string given to `MathTex` is a part, and `texToColorMap` paints each a and each b,
isolating it as a part of its own, as Manim does: `a^2` becomes the parts `a` and `^2`. `transformMatchingTex` moves the glyphs that appear in both formulas, the a and the b,
to their new places, and fades the brackets and the exponent out and the new terms in. A
formula made without `tex` is refused, with the line to add. In the gallery, an entry that
typesets TeX says so with `tex: true`, and the page of timelines loads MathJax for it.

## Add it to the gallery and play it

The page of timelines plays the timelines of `packages/player/src/gallery/`. Add one in two
steps:

1.  Write a file beside the others, such as `packages/player/src/gallery/my-timeline.ts`,
    that exports a `GalleryEntry`: an `id` for the address, a `title`, a `description` for
    a person who does not see the canvas, and the program as `construct(stage)`.
2.  Add it to the list `GALLERY` of `packages/player/src/gallery/index.ts`.

Then start the player and open the page:

```bash
pnpm player
```

```text
http://127.0.0.1:5173/timelines.html?timeline=my-timeline
```

The tests of the player record every timeline of the gallery
(`packages/player/test/gallery.test.ts`). They check that it gives the same frame forward and
backward and when recorded again, that it is drawn in both themes with paints the theme has,
that its numbers are finite, and that every step that plays for a second or more has words.
Run them with `pnpm test`. How to use the page is in
[Play a timeline](../player/play-a-timeline.md).

![The page of timelines in the light theme, at the end of the theorem of Pythagoras: two squares labeled a squared and b squared, the four triangles as two shaded rectangles beside them, and the formula a squared plus b squared equals c squared over them.](../../assets/engine/pythagoras-light.jpg)

## When it goes wrong

The engine refuses what it cannot record, with a sentence that says what to do:

| What you wrote | What the engine says |
|---|---|
| `stage.play(transform(text, circle))` | A text cannot turn into a shape, nor a shape into a text: use fadeTransform, or TeX for letters that morph. |
| `stage.play()` | play needs an animation: use wait to let time pass. |
| `stage.wait(-1)` | wait takes a time of 0 or more seconds. |
| `new Text("two\nlines")` | A Text holds one line: use Paragraph for several lines. |
| `new MathTex("x^2")` in a recording without `tex` | This recording has no TeX renderer to typeset "x^2": give record a TeX renderer: `record(construct, { tex: await createMathJaxRenderer() })`, with createMathJaxRenderer from `@lonely-chart/visual-runtime/mathjax`. |
| Two objects named `"same"` on one stage | Two objects on the stage are named "same": a name is the key of one object. |
| `record` inside a program given to `record` | A timeline is already being recorded: record one at a time. |
| A color token the theme does not have, such as `token("category.pink")` | The theme has no color token `category.pink`. (when the renderer draws) |

A mistake the engine cannot see is to change a field of an object in place. The timeline
keeps the state of each step by keeping the fields of each object, so a change in place
changes the past as well. The types refuse the common case, since the points of a path are
read only (`square.points[0] = point` does not compile); use the methods of the objects,
which replace their fields.

## Limits

*   **A program, not a document.** A timeline is written in TypeScript and built into a page.
    LCL cannot hold one yet, and a plan cannot carry one
    ([decision record 13](../../architecture/decisions/0013-one-engine-records-timelines-after-manim-in-the-runtime.md)).
    When milestone 5 builds it, a document will write a timeline in LCL, not as this
    program: a `ValueTracker` becomes a signal, an updater a binding, and each object an
    entity or an appearance with its identifier
    ([design 9](../../architecture/designs/09-timelines-in-a-document.md)).
*   **One line of text a `Text`.** Text is drawn by the browser in the font of the theme. A
    text cannot morph letter by letter into another; TeX can, through its outlines.
*   **Measured by the page.** The width of a text is measured with the measure the page
    gives to `record`, or estimated from its characters in a test, when it is made and again
    when `setText` changes it.
*   **TeX in a page, not in a story.** MathJax is loaded by the page of timelines when a
    timeline asks for it; the player of a story and its offline file do not carry it.
*   What each name of Manim became, and what is not built, is in
    [Coming from Manim](coming-from-manim.md).

## Related pages

*   [The animation engine, reference](../../reference/engine.md): every object, animation,
    rate function, paint and error.
*   [Play a timeline](../player/play-a-timeline.md): the page that plays the gallery.
*   [The animation engine](../../architecture/animation-engine.md): how a frame is made and
    the rules behind it.

## History

| Date | What changed |
|---|---|
| 2026-12-12 | The limit says how a timeline will enter a document. |
| 2026-12-11 | Typeset a formula with MathJax; the points are read only; a text is measured again by `setText`. |
| 2026-12-11 | First written, with the engine ([the note](../../verification/2026-12-11-the-animation-engine.md)). |
