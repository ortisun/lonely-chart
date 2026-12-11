---
title: "The animation engine: eight timelines recorded, sought and drawn the same way twice, a frame in under 7 ms, and the offline file unchanged"
type: record
area: verification
date: 2026-12-11
---

# The animation engine: eight timelines recorded, sought and drawn the same way twice, a frame in under 7 ms, and the offline file unchanged

**Date:** 2026-12-11.

**What was run:** `pnpm test`, a measurement of each timeline of the gallery in Node with
Vitest, `pnpm player:build`, `pnpm offline`, and the page of timelines with `pnpm player` in
Chrome, on the branch `feature/animation-engine` at `1b96559`.

**On what:** the eight timelines of the gallery (`packages/player/src/gallery/`), Node 26.13.1
and Chrome on the owner's laptop, an Apple M3 Max with a window 1,542 pixels wide.

**The result: every timeline of the gallery gives the same frame at the same time forward,
backward and when recorded again, in both themes, with no token left unresolved. The
slowest frame of the gallery took 6.8 ms in Node, in the timeline of solids, and every other
frame under 0.8 ms. The offline file of a story stays at 61,219 bytes: the engine and
MathJax do not enter it. 396 tests pass in the runtime, the renderer and the player.**

**What it does not cover:** frame times in a browser while playing (the figures are the
runtime's, in Node, without the renderer), a mid-range laptop or a phone, a screen reader on
the page of timelines, Firefox and Safari, and a timeline written in a document of LCL, which
does not exist ([design 7, question 1](../architecture/designs/07-the-animation-engine.md#6-open-questions)).

## The figures

**The cost of each timeline,** measured by recording it five times and then asking for 600
frames at evenly spaced times after 60 to warm up. Text is measured by the estimate, as in a
test; TeX is typeset by MathJax 4.1.3 with its twelve default files of glyphs.

| Timeline | Length | Steps | Marks at most | Recording (ms) | Frame, median (ms) | Frame, 95th percentile (ms) | Frame, slowest (ms) |
|---|---|---|---|---|---|---|---|
| `shapes` | 5.5 s | 6 | 2 | 0.6 | 0.010 | 0.019 | 0.151 |
| `pythagoras` | 11.5 s | 10 | 8 | 0.5 | 0.020 | 0.026 | 0.179 |
| `camera` | 10.5 s | 8 | 13 | 1.0 | 0.044 | 0.056 | 0.231 |
| `follow` | 9.5 s | 6 | 6 | 0.4 | 0.017 | 0.024 | 0.170 |
| `derivative` | 9.5 s | 6 | 40 | 2.2 | 0.123 | 0.155 | 0.719 |
| `formula` | 9.5 s | 8 | 24 | 5.4 | 0.196 | 0.346 | 0.610 |
| `solids` | 11.5 s | 6 | 479 | 37.7 | 4.021 | 4.968 | 6.834 |
| `network` | 10.5 s | 9 | 33 | 1.5 | 0.066 | 0.087 | 0.399 |

A frame at 60 frames a second has 16.7 ms. The timeline of solids, with a sphere of 24 by 12
faces, a torus of 24 by 24 and a cone, is the one that spends a quarter of it, because each
face is a mark lit and sorted by depth. The engineer of the solids measured larger surfaces
the same way: 3.4 ms a frame for an open surface of 32 by 32 faces and 15.6 ms for 64 by 64,
which is at the edge of a frame.

**The same frame at the same time.** `packages/player/test/gallery.test.ts` records each of
the eight timelines and, at the start and the middle of every step and at the end, compares
the frames as JSON:

| Test | What it proves |
|---|---|
| Forward and backward | The frames asked for from the end to the start equal those asked for from the start to the end |
| Recorded again | A second recording gives frames equal to the first |
| Words | Every step that animates for a second or more has a caption |
| Both themes | Drawn by the SVG renderer in the light and the dark theme, the page holds no `token:`, no `style` attribute, no `script` and no `foreignObject` |

**The tests of the engine,** in `packages/visual-runtime/test/`:

| File | Tests | What they cover |
|---|---|---|
| `engine.test.ts` | 42 | The core: objects, animations, steps, seeking, updaters, traced paths, captions, the text measure of a recording |
| `engine-guide.test.ts` | 7 | The examples of [Animate with a timeline](../guide/engine/animate-with-a-timeline.md) and [Coming from Manim](../guide/engine/coming-from-manim.md), with their exact output |
| `engine-reference.test.ts` | 5 or more | The examples of [the reference](../reference/engine.md), and that every name it lists is exported |
| `engine-plotting.test.ts` | 23 | Axes, plots, areas, secants, numbers, charts, vector fields |
| `engine-tex.test.ts` | 23 | TeX through MathJax, parts, matching transforms, braces, matrices, tables, and the errors of TeX |
| `engine-three-d.test.ts` | 27 | The projection, the light, the order of faces, the solids, the moves of the camera |
| `engine-indication.test.ts` | 25 | The animations that point at something, and the limit of three flashes a second |
| `engine-objects.test.ts` | 38 | Graphs and their layouts, the reader of SVG files on the 20 SVG files of the asset sets, images, labels, tips |

**The weight.**

| What | Bytes | With gzip |
|---|---|---|
| The offline file of a story, before and after the engine | 61,219 | |
| The page of a story, its script | 32,583 | 11,069 |
| The page of timelines, its script with the whole engine | 178,886 | 59,817 |
| MathJax and its default glyphs, loaded only by a timeline that typesets TeX | 987,340 | 363,011 |
| Each further file of glyphs | up to 696,990 | up to 243,090 |

The offline file is the same size because the story player imports none of the engine's
objects: the runtime declares `"sideEffects": false`, and MathJax is a module of its own,
`@lonely-chart/visual-runtime/mathjax`, imported only by the page of timelines when a
timeline asks for TeX. The math spike measured `tex-svg.js`, the whole of MathJax, at 614,946
bytes with gzip ([the math spike](2026-12-11-the-math-spike.md)); the engine's adapter loads
the parts it uses, 363,011 bytes. MathJax takes about 74 ms to start in Node, and a formula
of 35 glyphs about 1 ms to typeset.

**In Chrome.** Each of the eight timelines was opened in the light theme and sought with its
slider. Two faults were found and corrected before this note: the curve of `derivative` left
the frame at its top, because it was drawn past the range of the y axis, and the tree of
`network` covered its title. The pictures of the guide come from this run.

## Faults found while building

| Fault | Found by | Correction |
|---|---|---|
| A text rewritten by an updater while the timeline played was measured by the estimate, not by the measure of its recording | The engineer of the plotting area | A text keeps the measure of its recording, with a test that failed before |
| The slider of the story player paused at the time it had, not the time chosen | Building the same control for timelines | The value is read before the pause, in both players, with a test |
| The words of a step vanished during the wait after it | Watching the gallery | The caption of a step runs through the waits after it |
| The description of an image did not reach the frame | The engineer of the indication area | The mark of an image carries its `alt`; the page does not read it yet, and the reference says so |

## What changed with it

*   Design 7 records the engine and its open questions
    ([design 7](../architecture/designs/07-the-animation-engine.md)), and decision record 13
    proposes it to the owner
    ([decision record 13](../architecture/decisions/0013-one-engine-records-timelines-after-manim-in-the-runtime.md)).
*   The pages that describe it: [the animation engine](../architecture/animation-engine.md),
    [Animate with a timeline](../guide/engine/animate-with-a-timeline.md),
    [Coming from Manim](../guide/engine/coming-from-manim.md),
    [Play a timeline](../guide/player/play-a-timeline.md) and
    [the reference](../reference/engine.md).
*   The offline file was generated again with `pnpm offline`.
