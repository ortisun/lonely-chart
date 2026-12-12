---
title: "0013: One engine: the runtime records timelines of objects after Manim, and D3 enters as mathematics only"
type: decision
area: architecture
number: 13
status: accepted
date: 2026-12-11
---

# 0013: One engine: the runtime records timelines of objects after Manim, and D3 enters as mathematics only

Status: proposed on 2026-12-11 by an agent, on the owner's request of the same day
([the brief](../../project/briefs/2026-12-11-the-owner-asks-for-an-animation-engine-after-manim.md)).
The owner chose one engine over a package apart, in their own words: "Deixe uma engine só...
quero que tenhamos uma engine que crie animacoes, svg etc...". The rest of this record was
accepted the same day with the changes below, by the owner's delegation of the pending
decisions ([the brief](../../project/briefs/2026-12-11-the-owner-delegates-the-pending-decisions.md)). It changes one sentence of
[the runtime and the player](../runtime-and-player.md), "not a general animation library",
and brings forward two rows of the technology choices of
[the architecture](../architecture.md#the-technology-choices): the D3 modules, planned for
Phase 1, and MathJax, planned for Phase 3.

**Context.** The runtime computes the frame of a story from a compiled plan and a time, and
the renderer draws it as SVG. A plan holds boxes, labels and connectors laid out by the
compiler. It does not hold a curve that is drawn along its length, a shape that turns into
another, a function plotted over axes, a formula whose terms move, or a solid seen by a
camera: what the videos of 3Blue1Brown are made of, with Manim. Milestone 5 of
[the roadmap](../../project/roadmap.md), Mathematics, needs these. Manim is a Python library
that renders video files through Cairo or OpenGL, with LaTeX installed on the machine: it
does not run in a browser, and its output cannot be paused on a frame, sought or read by a
screen reader. Its model is sound and well known: objects made of cubic Bézier curves,
animations that are functions of a progress from 0 to 1, and a scene that plays them in
order.

**Problem.** Where the capabilities of Manim live, how a program that calls `play` in order
is made to obey rule 3 (one clock, and the same frame for the same time), what the engine
depends on, and how it stays one with the themes, the renderer and the player. Authors will
write timelines against its names, so the names and the shape of the frame are kept once
written.

**Decision.**

*   **One engine.** The objects, the animations, the camera and the timeline live in
    `packages/visual-runtime`, which stays pure: no DOM, no clock, no randomness. A frame has
    one type for a story and for a timeline: `nodes`, placed where the document puts them, and `marks`,
    the paths, texts and images of a timeline. `packages/renderer-svg` draws both, and
    `packages/player` plays both with one clock.
*   **A timeline is recorded, then asked.** `record` runs the author's program once. Each
    `play` and each `wait` is a step that keeps the state of every object at its start, and
    an animation, once begun, is a function of its progress alone. The frame at a time is
    made by putting the objects back to the state of the step and applying its animations at
    that time. Nothing is replayed, so seeking costs the same at any time, and going backward,
    changing the speed and reduced motion need no code of their own.
*   **The model and the names of Manim are kept**, where they do not clash with the words of
    the product: `Mobject`, `VMobject`, `VGroup`, `Circle`, `Axes`, `MathTex`, `Transform`,
    rate functions, updaters, `animate`. What Manim calls a scene is here a stage (`Stage`),
    because a scene is a part of a story in this product. Animations are functions in lower
    camel case (`create(circle)`), and the classes behind them are exported for extension.
*   **A color is a paint, not a value.** An object names a token of the theme
    (`token("category.blue")`), a CSS color, or a mix of two paints. The runtime never knows
    the theme, and the renderer resolves a paint when it draws, so one frame is drawn in the
    light and in the dark theme. The themes gain a categorical palette of eight colors,
    `color.category`, each 3:1 or more on the canvas.
*   **D3 enters as mathematics only.** `d3-color`, `d3-ease`, `d3-shape`, `d3-scale`,
    `d3-interpolate`, `d3-contour`, `d3-force` and `d3-hierarchy` are dependencies of the
    runtime (ISC, and BSD-3-Clause for `d3-ease`). `d3-selection`, `d3-transition` and
    `d3-timer` are not: they draw and keep time, which the renderer and the player do.
*   **Mathematics is typeset by MathJax behind a port.** The runtime declares the interface
    of a TeX renderer and never imports MathJax. An adapter, exported apart as
    `@lonely-chart/visual-runtime/mathjax`, turns TeX into outlines before a recording, so a
    formula is made of the same curves as a circle and its terms can be drawn and matched.
*   **Three dimensions are projected, not rendered by a graphics card.** A solid is faces of
    cubic curves, projected by the camera, ordered by depth and lit by their direction, as
    the Cairo renderer of Manim did. Three.js stays postponed.

**Alternatives.**

*   **A package apart, `packages/animation-engine`**, with a frame type and a renderer of its
    own. It was started and removed on the owner's instruction: two engines mean two frame
    types, two ways to draw text, two sets of tests of determinism, and a player that hosts
    two things that do not know each other.
*   **D3 as the foundation**: `d3-selection` to draw and `d3-transition` to move. A
    transition runs on a timer of its own and cannot be asked for its frame at a time, which
    breaks rule 3; and a selection binds the engine to the DOM, which the runtime does not
    touch.
*   **Replay from the start to reach a time**, as a naive port of `Scene.play` would. The
    cost of a seek grows with the time sought, and going backward replays everything.
*   **Compile Manim's Python to the browser** (Pyodide with Cairo), or play videos that Manim
    rendered. The first carries tens of megabytes and still needs LaTeX; the second gives a
    video, which has no objects to explore, no theme and no text alternative.
*   **Motion Canvas or another animation runtime.** Already refused as runtime by the
    architecture: it brings its own clock, renderer and project format.
*   **WebGL through Three.js for solids.** A second renderer, which cannot share the themes,
    the keys of marks or the tests of the first. It stays the way out if the frame rate
    budget fails for solids.
*   **Timelines written in LCL.** The right end, and not the first step: the vocabulary must
    be proven by programs before it is frozen in a language that authors store. This record
    leaves it open ([design 7, question 1](../designs/07-the-animation-engine.md#6-open-questions)).

**Consequences.**

*   A timeline is a program in TypeScript. A document still contains no code (rule 4): a
    timeline is not a document, it is not loaded from a package, and the player plays only
    the timelines built into its page. Bringing timelines into LCL or into a plan is a later
    decision.
*   Milestone 5 has its drawing and its motion before it has its language: axes, plots,
    formulas and derivation steps exist as objects.
*   The runtime grows from one concern to two that share a frame. The concept page
    [the animation engine](../animation-engine.md) holds the second, and the rule "the
    runtime is pure" covers both.
*   Every frame of a story gains an empty `marks` list. The golden frames were recorded
    again with that one change.
*   The offline file does not grow: the player it carries draws no timeline, and the
    template stayed at 61,219 bytes
    ([the verification note](../../verification/2026-12-11-the-animation-engine.md)).
*   The engine's interface stays internal: the packages are private, at version 0.0.0, and
    no user can load a timeline. Its names become names users store only when
    [design 7](../designs/07-the-animation-engine.md), question 1, decides how a
    document holds a timeline; until then a name may change freely.
*   Updaters must set, not add: a function that moves an object by a small step each frame
    cannot be sought. The engine gives each updater the time since it was added, and the
    guide says how to write one.
*   MathJax and the D3 modules are now dependencies before a golden presentation needs them
    ([decision record 7](0007-a-dependency-enters-when-a-golden-presentation-needs-it.md)).
    They entered by the provisional fixtures that record 7 allows: the gallery's timelines
    `derivative` and `formula` for MathJax, `d3-shape`, `d3-scale`, `d3-ease` and `d3-color`,
    bound to Essence of Derivatives of milestone 5; and the timeline `network` for `d3-force`
    and `d3-hierarchy`, bound to the automatic layout of milestone 2. `d3-contour` draws the
    implicit curves of Manim, which the owner asked for with every capability of Manim
    ([the brief](../../project/briefs/2026-12-11-the-owner-asks-for-an-animation-engine-after-manim.md)).
*   `d3-force` and `d3-hierarchy` overlap ELK, which [the architecture](../architecture.md)
    plans under EPL-2.0 for automatic layout. Milestone 2 chooses one engine of graph layout
    for the studio, not two.
