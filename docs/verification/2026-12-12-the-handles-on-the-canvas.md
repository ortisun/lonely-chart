---
title: "The handles on the canvas"
type: record
area: verification
date: 2026-12-12
---

# The handles on the canvas

**Date:** 2026-12-12.

**What was run:** the tests of `apps/studio`, `packages/player` and `packages/renderer-svg`
(`pnpm vitest run apps/studio packages/player packages/renderer-svg`, 630 tests). Then a
script of Playwright 1.58.0 drove Chrome 158 through the studio served by a debug build of
`lonely-chart` from the branch `feature/studio-resize`, with the studio built from the same
tree, and another looked at the showroom built from it.

**On what:** a copy of the OSI Model as `osi/document.lcl`, at 1280 by 800 pixels, in the
light and the dark theme. An Apple M3 Max.

**The result: one box selected shows eight handles of 9 pixels on screen, its square of 8
and its stroke, each answering the pointer in 24; the work of a frame of a resize takes 0.20
ms (median of 40, the slowest 0.50 ms); the release writes `size`, with `at` when the top
left corner moves, and Shift keeps the proportions of 4 to 1. Two boxes selected show no
handles. The console stayed empty. The studio's script grew by 4,902 bytes, 1,364 with gzip,
and the offline player's template by 1,327 bytes, the renderer's code of the handles, which
the player never calls.**

**What it does not cover:** a browser other than Chrome. A person: the pointer came from
Playwright. A touch screen or a pen, though the canvas now asks the browser for no gesture of
its own. A turned box, which shows no handles.

## The figures

| Measure | Median | Slowest | Runs |
|---|---|---|---|
| The work of each frame of a resize: the callback the canvas gives `requestAnimationFrame`, timed in the page | 0.20 ms | 0.50 ms | 40 frames |

| What the run did | What it saw |
|---|---|
| Clicked **4 Transport** | 16 elements in the layer of the handles, 8 squares and 8 targets; the square at the bottom right 9 pixels wide on screen, its target 24, the cursor `nwse-resize` |
| Dragged the bottom right handle 40 pixels right and 20 down | "Resized Transport to 497 by 148."; the code and, 1.4 seconds later, the file said `at: [760, 490], size: [497, 148]` |
| Pressed Ctrl Z, then dragged the top left handle with Shift, 40 pixels left and 5 up | `at: [663, 466], size: [497, 124]`, the proportions of 400 by 100 kept |
| Clicked **5 Session** with Shift | No handles |
| Clicked **3 Network** in the dark theme | Handles filled with `#15181e`, the canvas, and stroked in `#82aaf5` |

## How it was done

The script, `resize-run.py`, clicked a box, read the handles' boxes on screen and their
attributes, wrapped `requestAnimationFrame` in the page to time each callback of the canvas,
dragged two handles, and read the code, the status line and the file.

The first run's screenshot showed the words "4 Transport" selected: Chrome selected the text
of the labels a drag passed over, which the move of the branch before also did. The canvas
now takes no selection of text and no touch gesture, and the second run found no text
selected after every drag.

The showroom's row "A selection" draws the eight handles on Transport, in both themes, as the
studio would: a test checks that the box the specimen gives handles is one the studio can
resize.

## What follows

[Select, move and resize on the canvas](../guide/studio/select-and-move-on-the-canvas.md),
[the studio](../reference/studio.md#the-resize) and [the player](../reference/player.md)
state these figures. The second branch of build step 7 of
[design 10](../architecture/designs/10-the-studio.md) is done; the next adds snapping and
guides (decision 16).
