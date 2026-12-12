---
title: "The turn on the canvas"
type: record
area: verification
date: 2026-12-12
---

# The turn on the canvas

**Date:** 2026-12-12.

**What was run:** the tests of `apps/studio`, `packages/player` and `packages/renderer-svg`
(`pnpm vitest run apps/studio packages/player packages/renderer-svg`, 636 tests). Then a
script of Playwright 1.58.0 drove Chrome 158 through the studio served by a debug build of
`lonely-chart` from the branch `feature/studio-rotate`, with the studio built from the same
tree.

**On what:** a copy of the OSI Model as `osi/document.lcl`, at 1280 by 800 pixels, in the
light and the dark theme. An Apple M3 Max.

**The result: one box selected shows a round handle of 9 pixels on screen, its center 27.6
pixels above the box, 24 above the outline that stands 4 outside it; a drag of a twelfth of a
turn wrote `rotate: 30deg`; the work of a frame of a turn takes 0.20 ms (median of 30, the
slowest 1.10 ms); the outline turned with the box and the square handles went; and a turn
back with Shift snapped to 0 and removed `rotate`, bringing the square handles back. The
console stayed empty. The studio's script grew by 3,794 bytes, 1,133 with gzip, and the
offline player's template by 1,262 bytes, the renderer's code of the round handle.**

**What it does not cover:** a browser other than Chrome. A person: the pointer came from
Playwright. A resize of a turned box, which the canvas does not offer.

## The figures

| Measure | Median | Slowest | Runs |
|---|---|---|---|
| The work of each frame of a turn: the callback the canvas gives `requestAnimationFrame`, timed in the page | 0.20 ms | 1.10 ms | 30 frames |

| What the run did | What it saw |
|---|---|
| Clicked **4 Transport** | One round handle, 9 pixels wide on screen, above the middle of the outline |
| Dragged it a twelfth of a turn clockwise around the box's center | "Turned Transport to 30 degrees."; the code and, 1.4 seconds later, the file ended the line with `rotate: 30deg`; the outline's transform `rotate(30 960 540)`; no square handle |
| Dragged it back 28 degrees with Shift | The line without `rotate`; "Turned Transport to 0 degrees."; the 16 elements of the square handles back |

## How it was done

The script, `rotate-run.py`, clicked a box, read the round handle's box against the box's,
wrapped `requestAnimationFrame` in the page to time each callback of the canvas, moved the
pointer along a circle around the box's center, and read the code, the status line, the file
and the outline's transform.

## What follows

[Select, move, resize and turn on the canvas](../guide/studio/select-and-move-on-the-canvas.md),
[the studio](../reference/studio.md#the-turn) and [the player](../reference/player.md) state
these figures. The third branch of build step 7 of
[design 10](../architecture/designs/10-the-studio.md) is done; the next adds delete,
duplicate, and copy and paste.
