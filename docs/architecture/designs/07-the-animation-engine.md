---
title: "Design 7: The animation engine"
type: design
area: architecture
number: 7
status: built
date: 2026-12-11
summary: "The specification of the animation engine: Manim's model of objects and animations, recorded into timelines that the runtime evaluates at any time and the renderer draws as SVG."
---

# Design 7: The animation engine

*   **Status:** Drafted and built on 2026-12-11, in one branch, `feature/animation-engine`.
*   **What works:** every build step of [section 4](#4-build-steps): the core, coordinates
    and plots, TeX through MathJax, solids, graphs, SVG files, images and indication, drawn
    by the SVG renderer in both themes and played by the page of timelines, whose gallery has
    a timeline for each area. What is not built, and why, is in
    [Coming from Manim](../../guide/engine/coming-from-manim.md#what-is-built).
*   **Owner's request:** [the brief](../../project/briefs/2026-12-11-the-owner-asks-for-an-animation-engine-after-manim.md):
    "refaçam todas as capacidades em algo nativo do browser/d3", then "Deixe uma engine só".
*   **The page for a user:** [Animate with a timeline](../../guide/engine/animate-with-a-timeline.md).

## 1. Goals

*   **Goal 1.** Every capability of Manim that explains something on a screen exists in the
    browser: objects of geometry, text and mathematics, coordinate systems and plots, the
    animations of creation, transformation, indication and motion, updaters, the camera,
    solids, graphs, tables and matrices.
*   **Goal 2.** One engine with the rest of the product: the frame, the renderer, the themes,
    the clock and the controls of the player are those of a story.
*   **Goal 3.** Rule 3 of the architecture holds for a program written in the order of time:
    the frame at a time does not depend on the frames asked for before.
*   **Goal 4.** A person who knows Manim recognizes the names and the model.
*   **Goal 5.** What a viewer cannot see is still given: the words of each step, the reduced
    form, contrast in both themes.
*   **Out of scope:** timelines written in LCL or carried by a plan; video export; Manim's
    OpenGL renderer and its shaders; sound; interactive scenes with a mouse
    (`interactive_embed`); the Python API itself.

## 2. Decisions

*   **Decision 1. The engine lives in the runtime package.** The owner refused a package
    apart. Objects, animations and timeline in `packages/visual-runtime`; drawing in
    `packages/renderer-svg`; hosting in `packages/player`
    ([decision record 13](../decisions/0013-one-engine-records-timelines-after-manim-in-the-runtime.md),
    proposed).
*   **Decision 2. Record once, then evaluate.** `record` runs the program; each `play` and
    `wait` is a step with a snapshot of every object. Refused: replaying from the start for
    each frame, whose cost grows with the time sought.
*   **Decision 3. A snapshot is the fields of each object, by reference.** `freeze` copies the
    own fields of an object; `thaw` puts them back. A step that does not touch an object
    shares the frozen fields of the step before (`matches`). The price is rule 1 of the
    engine: a field is replaced, never changed in place. Refused: deep copies at each step,
    whose memory grows with every object times every step.
*   **Decision 4. Animations are stateless after `begin`.** `begin` captures the start and
    the end of what changes, during the recording; `interpolate(alpha)` sets the object
    from those alone. A succession begins each animation in turn and then rewinds them in
    reverse, so each captures the state the one before leaves.
*   **Decision 5. Updaters are absolute.** An updater receives the time of the timeline and
    the time since it was added, and runs after the animations of the step. Manim's `dt`
    updaters, which add a small change each frame, are not offered: they cannot be sought.
*   **Decision 6. What needs the past is given it once.** An object that implements `trace`
    is shown every moment of the finished timeline in order, sixty times a second, and keeps
    what it needs outside its fields. `TracedPath` is the first.
*   **Decision 7. Colors are paints.** A token of the theme, a CSS color, or a mix. The
    runtime never knows the theme; the renderer resolves paints. A categorical palette of
    eight tokens, after Okabe and Ito, is added to both themes, each 3:1 or more on the
    canvas. Refused: concrete colors in the frame, which would bind a timeline to a theme.
*   **Decision 8. One frame type.** `Frame.marks` beside `Frame.nodes`. Marks are paths,
    texts and images in the coordinates of a view of 1920 by 1080; one scene unit is 135 of
    them, so the frame of Manim, 8 units high, fills the view.
*   **Decision 9. Text is native.** A `Text` is one line drawn by the browser, anchored at the
    middle of its baseline and placed by a matrix, with a box measured at construction
    through a port. A text does not morph into a shape; TeX does, through MathJax outlines.
    Refused: outlines for every text, which would need a font file in the runtime and lose
    selection and the font of the theme.
*   **Decision 10. Ports for what is not pure.** `measureText` and `tex` are given to
    `record`. MathJax is imported by one adapter module only, exported apart.
*   **Decision 11. The camera is an object.** `stage.camera` is a `CameraFrame` whose three
    points give its center and its half sizes, and whose values give its angles. It is
    animated like any object (`stage.camera.animate.moveTo(...)`).
*   **Decision 12. Names.** Manim's names in camel case; `Stage` for Manim's `Scene`, since a
    scene is a part of a story here; animations as functions in lower camel case, with their
    classes exported; `vec`, `bezier` and `rate` as namespaces, so they do not clash with the
    runtime's `ease` and `lerp`.

## 3. Contracts

*   **Contract 1. `record(construct, options?) => Timeline`**, synchronous. Options:
    `measureText`, `tex`. Throws when a recording is already under way.
*   **Contract 2. `Timeline`.** `durationMs`, `steps` (`{ startMs, durationMs, animations }`),
    `sections` (`{ name, startMs }`), `captions`, `stepAt`, `captionAt`, `reducedTime`,
    `frameAt(timeMs, { reducedMotion? })`, `seek(timeMs)`. The same time gives a frame equal
    as JSON, whatever was asked before.
*   **Contract 3. `Frame.marks`.** `PathMark { kind: "path", key, d, fill, fillOpacity,
    stroke, strokeOpacity, strokeWidth, dash }`, `TextMark { kind: "text", key, text,
    matrix, fontSize: 100, family, weight, italic, fill, opacity, drawn }`, `ImageMark
    { kind: "image", key, href, matrix, width, height, opacity }`. Keys are unique in a frame.
*   **Contract 4. `Paint`.** A string (a CSS color or `token:<path>`) or `{ mix: [a, b, t] }`.
    `resolvePaint(paint, colors)` throws for a token the theme lacks.
*   **Contract 5. The renderer** draws marks in a layer over the nodes, one element a key,
    and refuses an image address that is not `data:image/...` or relative.
*   **Contract 6. The page of timelines** reads `?timeline=<id>` and `?theme=light|dark`,
    and plays the entries of `GALLERY`.

## 4. Build steps

*   **Build step 1.** Vectors, cubic Bézier paths, SVG path data both ways, rate functions.
*   **Build step 2.** `Mobject`, `VMobject`, `VGroup`, geometry, text.
*   **Build step 3.** Animations: transform, creation, fading, growing, rotation, movement,
    composition; `animate`.
*   **Build step 4.** Stage, steps, timeline, camera; `Frame.marks`; paints; the categorical
    palette.
*   **Build step 5.** The renderer draws marks; the page of timelines and its gallery.
*   **Build step 6.** Coordinate systems, plots, numbers, vector fields.
*   **Build step 7.** TeX through MathJax, matching transforms, braces, matrices, tables.
*   **Build step 8.** Solids, the camera's angles and light.
*   **Build step 9.** Indication, graphs, SVG files, images, labeled objects, tips.

## 5. Verifications

*   **Verification 1.** Every timeline of the gallery gives the same frame forward, backward
    and when recorded again (`packages/player/test/gallery.test.ts`).
*   **Verification 2.** Every animation gives the same frame at a time after seeking
    elsewhere (the tests of each area).
*   **Verification 3.** The page of timelines passes the accessibility checks in each of its
    states (`packages/player/test/accessibility.test.ts`).
*   **Verification 4.** The cost of a frame of the gallery, and of a solid scene, in Node.
*   **Verification 5.** The size of the offline file before and after the engine.

The figures are in [the note](../../verification/2026-12-11-the-animation-engine.md).

## 6. Open questions

*   **Question 1.** How a timeline enters a document: a vocabulary of LCL for objects and
    animations, compiled into a plan, or a timeline kept as a program in a package with a
    declared interface (rule 4). Answered on 2026-12-12 by
    [design 9](09-timelines-in-a-document.md) under the owner's delegation: as LCL compiled
    into the plan, with kinds from official libraries and no code run in the player
    ([decision record 15](../decisions/0015-a-timeline-enters-a-document-as-lcl-and-runs-no-code.md)).
*   **Question 2.** Whether the gallery is the fixture that brings in MathJax and the D3
    modules ([decision record 7](../decisions/0007-a-dependency-enters-when-a-golden-presentation-needs-it.md)),
    or whether a golden presentation of Essence of Derivatives must exist first. The owner
    answers.
*   **Question 3.** "Stage" now means a step of the compiler and what a timeline is written
    on; the glossary qualifies both. Whether to rename one. The owner answers.

## 7. What the build changed

*   **Captions run through waits.** The words of a step stay through the wait after it,
    found when the gallery was first watched: words that vanished during a pause were not
    read in time.
*   **`Timeline.seek`** was added for objects that need the past (decision 6), and is
    useful to tests.
*   **The slider of the story player** was found to pause at the time it had instead of the
    time chosen, while the same control was built for timelines; the correction went to
    both players.
*   **A text keeps the measure of its recording.** A `Text` rewritten by an updater while
    the timeline played was measured by the estimate, not by the page's measure it was
    recorded with, so its width could differ from the recording's. Found by the engineer of
    the plotting area; a test in `test/engine.test.ts` holds it.
*   **`Label` is `BoxedLabel`.** Manim's text in a box clashed with `Label`, the type of the
    label of a node of a frame, which is public already.
*   **The `alt` of an image reaches its mark,** found missing by the engineer of the
    indication area. The page of timelines does not read it yet: the canvas is one image.
*   **Images are refused at the renderer as well**, not only where an image object is made:
    a frame is data, and the renderer is where it meets the page.

### Gaps the build found and left open

Each was found by the engineer of an area and worked around inside the area; each is a
change to the core that a later branch can make.

| Gap | Where | Proposed change |
|---|---|---|
| `copy` remaps a field that holds a member, or an array of members, but not a `Map` or an array of arrays | `src/mobject/mobject.ts`, `copy` | Remap them too, or keep the limit and say so in the code |
| A parent's updaters run before its children's | `src/mobject/mobject.ts`, `update` | A hook that runs after the children; `Graph` overrides `update` for now |
| A group with its own run time rescales its children, so `animationGroup([blink(x)], { runTime: 0.2 })` passes the limit of three flashes a second | `src/animation/composition.ts` | The group asks each child to check its timing at the scale it gets |
| A line between two circles stops at the corner of their boxes | `src/mobject/vmobject.ts`, `boundaryPoint` | The rim of a circle, as graphs use |
| The fill of a face is lit without the place of the face, and its stroke is never lit | `src/mobject/vmobject.ts`, `toMark` | Pass the center of the path, and light the stroke; solids do it themselves for now |
| A camera never turned does not sort by depth, so an open or translucent surface needs `setOrientation({})` first | `src/timeline/stage.ts`, `compose` | Decide it by the objects of the scene, or say so in the reference |
| A step freezes every object of the recording, so a formula adds one object a glyph to every step | `src/timeline/stage.ts`, `snapshot` | Freeze only what is on the stage or held by an animation, once that is shown safe |
