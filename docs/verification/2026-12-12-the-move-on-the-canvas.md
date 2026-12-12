---
title: "The move on the canvas"
type: record
area: verification
date: 2026-12-12
---

# The move on the canvas

**Date:** 2026-12-12.

**What was run:** the tests of `apps/studio` and `packages/player`
(`pnpm vitest run apps/studio packages/player`, 585 tests). Then two scripts of Playwright
1.58.0 drove Chrome 158 through the studio served by a debug build of `lonely-chart` from
the branch `feature/studio-select-move`, on top of commit `7f64715`, with the studio built
from the same tree.

**On what:** a copy of the OSI Model as `osi/document.lcl`, at 1280 by 800 pixels, in the
light and the dark theme. An Apple M3 Max.

**The result: the work of a frame of a drag, composing the moved plan and drawing it, takes
0.10 ms (median of 189 frames, the slowest 2.4 ms), far inside the 16.7 ms of a frame at 60
hertz; the code shows the new place 16.2 ms after the release (median of 10); and the file
holds it when read 1.4 seconds later. A drag of 80 pixels moved Transport 194 scene units,
as the scale of 2.42 units a pixel says. The console stayed empty. The studio's script grew
by 6,573 bytes, 2,161 with gzip, with the two corrections of the branch.**

**What it does not cover:** a browser other than Chrome. A person: the pointer and the keys
came from Playwright. A screen reader: the text of the status line was read from the page,
not heard. A touch screen or a pen. A document larger than the OSI Model.

## The figures

| Measure | Median | 95th percentile | Slowest | Runs |
|---|---|---|---|---|
| The work of each frame of a drag: the callback the canvas gives `requestAnimationFrame`, timed in the page | 0.10 ms | 0.30 ms | 2.40 ms | 189 frames of 3 drags of 60 moves |
| From the release of a drag to the change of the code, timed in the page with a `MutationObserver` | 16.2 ms | | 18.0 ms | 10 |

| What the run did | What it saw |
|---|---|
| Dragged **4 Transport** 80 pixels to the right | The box followed; on release the code said `at: [954, 490]` and the status line "Moved Transport to 954, 490."; the file held the line when read 1.4 seconds later |
| Pressed Ctrl Z | The code and the file gave back `at: [760, 490]` |
| Clicked Transport, then Session with Shift | Two outlines; "Transport and Session are selected." |
| Pressed Shift Right on the canvas | Both at 770; "Moved Transport to 770, 490; Session to 770, 360." |
| Pressed Escape, Tab, Tab | "The seven layers of the OSI model is selected.", then "Application is selected." |
| Pressed Escape twice, then Tab | The focus left the canvas |
| Dragged Transport and Session together after a reload | Both at 920, as in the guide's picture |
| Turned the system dark with a selection | Before the correction: no outline, the code at its top, and a new editor; after it, the same editor, its place and its selection |

## How it was done

The first script, `move-run.py`, drove the gestures above and read the code, the status line
and the file. It first timed each `pointermove` to the next change of the drawing, which gave
0.3 ms: that measured the drawing scheduled by the move before, not the work. The second
script, `move-measure.py`, wrapped `requestAnimationFrame` in the page so that each callback
of the canvas was timed from its start to its end, and timed the release with a
`MutationObserver` on the code.

The run found two faults that the branch corrects. The help of `serve` still said that it
writes nothing, which stopped being true when the studio began to save through it. And a
change of the system's theme opened the document again, because the page gave the studio a
new function to fetch with at each render: the history, the selection and the place in the
code were lost. A test of the shell now renders the studio again with the dark tokens and a
new fetcher, and finds the same editor and an undo that still works.

## What follows

[Select and move on the canvas](../guide/studio/select-and-move-on-the-canvas.md),
[the studio](../reference/studio.md#the-move) and
[the shell of the studio](../architecture/studio.md) state these figures. The first branch
of build step 7 of [design 10](../architecture/designs/10-the-studio.md) is done; the next
adds the handles, snapping and guides.
