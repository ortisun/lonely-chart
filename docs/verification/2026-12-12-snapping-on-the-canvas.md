---
title: "Snapping on the canvas"
type: record
area: verification
date: 2026-12-12
---

# Snapping on the canvas

**Date:** 2026-12-12.

**What was measured:** whether a drag on the studio's canvas snaps to the edges, centers and
equal gaps of the other boxes and to the grid, with guides, as
[design 10, decision 16](../architecture/designs/10-the-studio.md) asks; whether Ctrl drags
freely; and what a frame of such a drag costs.

**What was run:** the tests of `apps/studio` (125 tests: six of the snap itself, one of the
shell that drags with and without Ctrl), `packages/renderer-svg` (40) and `packages/player`
(the showroom's state "Snapping"). Then a script of Playwright 1.58.0 drove Chrome 158
through the studio served by a debug build of `lonely-chart` from the branch
`feature/studio-snap`, with the studio built from the same tree.

**On what:** a copy of the OSI Model as `osi/document.lcl`, at 1280 by 800 pixels, 2.424
scene units a pixel, in the light theme, then the dark one. An Apple M3 Max.

**The result:** a drag of 4 Transport 84 pixels to the right and 2 down, its left edge
reaching 963 and its top 494, drew dots of the grid behind the layers and two lines in
`#b8237a`: one down the center of the title and the left of Transport at 960, one down the
right edges of the layers and the center of Transport at 1160, with ticks across the equal
gaps of 30 units above and below it. The release wrote `at: [960, 490]` and said "Moved
Transport to 960, 490."; the guides and the grid went. A frame of the drag took 0.30 ms of
work, median of 43, the slowest 2.2 ms. The same drag with Ctrl held drew neither grid nor
guides and wrote `at: [777, 497]`. In the dark theme the guides were `#f07bc6`. Undo gave
back the golden file byte for byte, and the console stayed empty. The studio's script grew
by 4,705 bytes, 1,585 with gzip; the offline player's template by 1,386, 479 with gzip, for
the grid and the guides the renderer draws.

**What it does not cover:** a resize, which does not snap; a drag by touch or by pen; a
browser other than Chrome; a view with hundreds of boxes, where the search of every pair of
boxes for equal gaps grows with the square of their number.

## The figures

| Measure | Result |
|---|---|
| A frame of a drag that snaps, composing, snapping and drawing | 0.30 ms median of 43, 2.2 ms the slowest |
| Where the drag left Transport, and where it was written | Left 963, top 494; `at: [960, 490]` |
| With Ctrl | `at: [777, 497]`, no grid, no guide |
| The guide color, light and dark | `rgb(184, 35, 122)`, `rgb(240, 123, 198)` |

| What the run saw while dragging | Why |
|---|---|
| A line at x 960 from the title down to the last layer | The left of Transport on the center of the title |
| A line at x 1160 from the first layer to the last | The center of Transport on the right edges of the layers |
| Gaps 330 to 360, 460 to 490, 590 to 620, 720 to 750, each with two ticks | Its top keeps the gap of 30 between its neighbors, the same as between Presentation and Session and between Network and Data link |

The first run of the branch drew a gap for every pair of layers with equal gaps, 26 lines
in all, among them gaps with other layers standing in them. The branch counts a gap between
neighbors only, a test of the snap holds it, and the run above drew 14.

## How it was done

The script read the scale of the canvas, pressed on Transport and moved the pointer in 40
steps, timed each frame by wrapping `requestAnimationFrame`, read the lines of
`[data-guides]` and the display of `[data-grid]`, took the screenshot, released, and read
the code and the status line. It did the same with Ctrl held, undid both moves, and dragged
Network in the dark theme.

## What follows

Align and distribute, the next branch of the canvas tools, uses the same boxes.
[Select, move, resize, turn, delete, copy and type on the canvas](../guide/studio/select-and-move-on-the-canvas.md)
and [the studio](../reference/studio.md#the-snap) state these figures.
