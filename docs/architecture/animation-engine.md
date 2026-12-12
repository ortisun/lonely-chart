---
title: "The animation engine"
type: concept
area: architecture
date: 2026-12-11
summary: "How the runtime records a program of objects and animations, after Manim, into a timeline that gives the same frame at the same time: steps, states, marks, paints and the camera."
---

# The animation engine

The animation engine is the part of the runtime that draws and moves what a plan cannot
hold: a curve drawn along its length, a shape that turns into another, a function plotted
over axes, a formula whose terms move, a solid seen by a camera. An author writes a program
that puts objects on a stage and plays animations, as in Manim, the library behind the
videos of 3Blue1Brown. The engine records that program once into a **timeline**, and the
timeline gives the frame at any time. This page explains the model, how a frame is made, the
rules that keep it deterministic, and what the engine is not. How to write a timeline is in
[Animate with a timeline](../guide/engine/animate-with-a-timeline.md); every object and
animation is in [the reference](../reference/engine.md).

## The idea

A program for the engine reads like a script of what a viewer sees:

```ts
const timeline = record((stage) => {
  const square = new Square({ color: BLUE });
  stage.play(create(square));
  stage.play(transform(square, new Circle({ color: ORANGE, fillOpacity: 0.5 })));
  stage.wait(0.5);
  stage.play(fadeOut(square));
});
timeline.frameAt(1500); // the shape halfway between the square and the circle
```

`record` runs the program one time, from its first line to its last. Nothing is drawn while
it runs. Each `play` and each `wait` becomes a **step** of the timeline, which keeps the
state of every object when the step starts and the animations it plays. After that the
program is gone, and the timeline answers one question, the same one the runtime answers
for a story: what does the canvas show at this time? It answers from the step that holds
the time and from nothing before it, so the frame at 1,500 milliseconds is the same whether
a viewer played to it, jumped to it, or came back to it from the end. This is
[rule 3 of the architecture](architecture.md#the-rules), one clock, kept by construction
for a program written in the order of time.

## The parts

```mermaid
flowchart LR
    program["the author's program<br/>(TypeScript)"] -- "record, once" --> stage
    subgraph runtime["@lonely-chart/visual-runtime (pure)"]
        stage["Stage<br/>add, play, wait"] --> steps["steps:<br/>the state of every object<br/>and the animations of each"]
        steps --> timeline["Timeline"]
        timeline -- "frameAt(time)" --> restore["put the objects back<br/>to the state of the step"]
        restore --> animate["apply each animation<br/>at its progress"]
        animate --> update["run the updaters"]
        update --> project["the camera projects<br/>each object"]
        project --> frame["Frame.marks:<br/>paths, texts, images"]
    end
    subgraph renderer["@lonely-chart/renderer-svg"]
        frame --> draw["render: one element<br/>for each mark, by its key;<br/>paints resolved with the theme"]
    end
    subgraph player["@lonely-chart/player"]
        clock["one clock<br/>requestAnimationFrame"] -- "time" --> timeline
    end
    draw --> svg["the canvas (SVG)"]
```

The diagram shows the way from a program to the canvas. The program runs once and leaves a
timeline; from then on the player gives a time, the runtime turns it into a frame, and the
renderer draws the frame. The three packages are the ones that play a story
([the runtime and the player](runtime-and-player.md)): there is one engine.

| Part | What it is | Where |
|---|---|---|
| **Object** (`Mobject`) | Something that can be on the stage: points in space, a look, and objects inside it. A `VMobject` is a path of cubic Bézier curves with a fill and a stroke; a `Text` is one line of native text; a `VGroup` holds others | `src/mobject/` |
| **Animation** | A change to objects over a time, as a function of a progress from 0 to 1, shaped by a **rate function** | `src/animation/` |
| **Stage** | What a recording writes on: `add`, `remove`, `play`, `wait`, sections and captions | `src/timeline/stage.ts` |
| **Step** | One `play` or one `wait`: when it starts, how long it lasts, the state of every object at its start, and its animations | `src/timeline/stage.ts` |
| **Timeline** | The steps of a recording, with `frameAt`, `seek`, `captionAt` and `reducedTime` | `src/timeline/stage.ts` |
| **Camera** (`CameraFrame`) | An object like the others: its frame is moved and scaled to pan and zoom, and its angles turn the view for a solid scene | `src/timeline/camera.ts` |
| **Mark** | What a frame holds for the renderer: a path, a text or an image, each with a key that is the same from frame to frame | `src/marks.ts` |
| **Paint** | A color as an object names it: a token of the theme, a CSS color, or a mix of two paints | `src/paint.ts` |

The objects and animations come in areas, each in its own files, all built on the parts
above and drawn as the same three kinds of mark:

| Area | What it holds | Where |
|---|---|---|
| Geometry and text | Shapes, arrows, polygons, native text | `src/mobject/geometry.ts`, `text.ts`, `polygram.ts`, `tips.ts` |
| Coordinates and plots | Number lines, axes, planes, plots, areas, secants, numbers that count, bar charts, vector fields | `src/mobject/coordinates.ts`, `functions.ts`, `numbers.ts`, `charts.ts`, `vector-field.ts` |
| TeX | Formulas as outlines of glyphs that know what they are, matching transforms, braces, matrices, tables | `src/mobject/tex.ts`, `brace.ts`, `matrix.ts`, `table.ts`, `src/animation/matching.ts`, `src/tex/mathjax.ts` |
| Solids | Surfaces and solids lit by a point of light, sorted by depth, and the moves of the camera in space | `src/mobject/three-d.ts`, `polyhedra.ts`, `src/timeline/solid.ts` |
| Graphs and files | Graphs and their layouts, SVG files read with limits, images, labeled objects | `src/mobject/graph.ts`, `svg.ts`, `image.ts`, `labeled.ts` |
| Indication | Animations that point at something: indicate, flash, circumscribe, wave, blink | `src/animation/indication.ts`, `extras.ts` |

## How a frame is made

`timeline.frameAt(timeMs)` does five things, in this order:

1.  **Find the step** that holds the time, by a binary search over the starts of the steps.
2.  **Put every object back** to the state it had when that step started. The state of an
    object is the values of its fields, kept by reference: a step that changes nothing of an
    object shares the state of the step before.
3.  **Apply each animation of the step** at its progress: the time since the step started,
    divided by the time the animation takes, passed through its rate function.
4.  **Run the updaters** of the objects on the stage, with the time of the timeline.
5.  **Compose the marks**: the camera projects the points of each object to the frame of
    1920 by 1080 units, one scene unit being 135 of them, and each object gives one mark.
    The marks are ordered by the order of the stage, then by `zIndex`, and by depth in a
    solid scene.

The cost of a frame does not depend on the time asked for, and a step is never replayed.

## The rules

*   **The runtime is pure.** The engine reads no page, no clock and no random number, like
    the rest of the runtime. A layout that needs randomness takes a seed. The width of a
    text and the outlines of a formula come from outside through a port
    ([the ports](#the-ports)), given to `record`.
*   **A field of an object is replaced, never changed in place.** `this.points = [...]`,
    never `this.points.push(...)`. The state of an object at a step is its fields, shared by
    reference, so a value changed in place would change the past. The tests of each object
    seek backward to prove it.
*   **An animation, once begun, depends on its progress alone.** `begin` runs during the
    recording and captures the start and the end; `interpolate(alpha)` then sets the object
    from those and from `alpha`, with nothing carried from one call to the next.
*   **An updater sets, it does not add.** An updater is called after the object is put back
    to the state of the step, at every frame, in any order of times. It receives the time of
    the timeline and the time since it was added, so motion that continues is written as a
    function of that time (`angle = rate * clock.elapsed`), never as a small step added to
    the last frame.
*   **What needs the past is given it once.** The path a point leaves behind
    (`TracedPath`) cannot be made from the state of one step. When the recording ends, the
    stage shows such an object every moment of the timeline in order, and the object keeps
    what it needs beside its fields.
*   **A color is a paint.** An object never holds a value of a theme. The constants `BLUE`,
    `ORANGE`, `FOREGROUND` and the others are tokens, such as `token("category.blue")`, and
    the renderer resolves them with the theme it draws with. The same frame is drawn in the
    light and in the dark theme, and a mix of two paints is resolved in each
    ([the themes](https://github.com/ortisun/lonely-chart/blob/develop/libraries/themes/README.md)).
*   **A mark keeps its key.** An object that has a `name` uses it as its key; another gets
    one in the order it first comes to the stage, and an object inside another adds its
    place (`axes/0/3`). The renderer keeps one element for each key, so an element moves
    instead of being made again, and a test finds an object by its name.
*   **Text is text.** A `Text` is drawn by the browser as an SVG text element, anchored at
    the middle of its baseline and placed by one matrix, so it stays selectable, readable by
    a screen reader, and in the font of the theme. Its box is measured when it is made, with
    the measure given to `record`.
*   **What comes from outside is refused, not repaired.** Path data, the text of an SVG
    file, a TeX string and the address of an image are read with limits, and anything the
    engine does not draw is an error that names it
    ([the threat model](threat-model.md)).
*   **Nothing flashes more than three times a second**, and every timeline has a reduced
    form: with reduced motion, a step that animates is shown as it ends and a wait as it
    starts, so the picture changes only between steps (`timeline.reducedTime`).

## The ports

The engine needs two things it cannot compute purely, and takes each through an interface
that `record` is given:

| Port | What it gives | Without it |
|---|---|---|
| `measureText` | The width of a line of text in a font, in ems | The width is estimated from the characters, the same on every machine. The tests use the estimate; a page gives a measure made with a canvas, so a label sits beside what the browser draws |
| `tex` | The outlines of a TeX string, one for each glyph, with the place and the identity of each | An object that typesets TeX throws an error that says how to give one |

The adapter for TeX is `@lonely-chart/visual-runtime/mathjax`. It is the only module that
imports MathJax, and it is loaded before a recording, because `record` is synchronous.

## What it is not

*   **Not a second engine.** It shares the frame, the renderer, the themes, the clock and
    the controls of the player with stories.
*   **Not Manim in the browser.** No Python runs, no video is rendered, and no LaTeX is
    installed. The names and the model are Manim's; the code is this project's
    ([Coming from Manim](../guide/engine/coming-from-manim.md) lists what each name became
    and what is not built).
*   **Not D3.** The modules of D3 that compute are used as mathematics: `d3-shape` for
    smooth curves, `d3-scale` for ticks, `d3-contour` for implicit curves, `d3-force` and
    `d3-hierarchy` for the layout of graphs, `d3-ease` for rate functions, `d3-color` to
    mix colors. Nothing of D3 touches the page or keeps time.
*   **Not part of the language yet.** A timeline is a program in TypeScript. A document of
    LCL cannot hold one, a plan cannot carry one, and the player plays only the timelines
    built into its page. A document contains no code
    ([rule 4](architecture.md#the-rules)), and a timeline is not a document. How one will
    enter is decided: as LCL compiled into the plan, with objects whose kinds come from
    official libraries, updaters written as bindings to signals, and the runtime recording
    the plan with this engine when it loads it. The program stays the engine's own
    interface and never travels in a story ([design 9](designs/09-timelines-in-a-document.md),
    built in milestone 5).
*   **Not a video exporter.** A timeline is played in a browser. It writes no file.

## Related pages

*   [Animate with a timeline](../guide/engine/animate-with-a-timeline.md): the engine in
    use, from the first shape.
*   [The animation engine, reference](../reference/engine.md): every object, animation,
    rate function and paint.
*   [Play a timeline](../guide/player/play-a-timeline.md): the page that plays the gallery.
*   [Design 7](designs/07-the-animation-engine.md) and
    [decision record 13](decisions/0013-one-engine-records-timelines-after-manim-in-the-runtime.md).
*   [The verification note](../verification/2026-12-11-the-animation-engine.md): what was
    run and measured.

## History

| Date | What changed |
|---|---|
| 2026-12-12 | How a timeline will enter a document is decided ([decision record 15](decisions/0015-a-timeline-enters-a-document-as-lcl-and-runs-no-code.md)). |
| 2026-12-11 | First written, with the engine. |
