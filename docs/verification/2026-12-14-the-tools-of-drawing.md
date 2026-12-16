---
title: "The tools of drawing: Hand, Diamond, Ellipse, Line, Draw, the Eraser and the lock"
type: record
area: verification
date: 2026-12-14
---

# The tools of drawing: Hand, Diamond, Ellipse, Line, Draw, the Eraser and the lock

The third wave of [the brief of 2026-12-13](../project/briefs/2026-12-13-the-owner-asks-for-the-best-of-the-drawing-tools.md)
brings the tools of Excalidraw's toolbar that the studio lacked: the lock, the Hand, the
Diamond, the Ellipse, the Line, Draw and the Eraser, in Excalidraw's order and keys, and the
two modifiers of a drag, Alt to copy and Shift to keep one axis. The language gains the shape
`diamond` and the `points` of a line drawn by hand (fixtures 141 and 142). This note records
the sessions that used them in a browser, and the time a line drawn by hand takes to reach
the canvas.

## What was run

The studio built from the branch `feature/canvas-tools`, served by `lonely-chart serve` on the
same computer, in Google Chrome 158 without a window at 1440 by 900 pixels, on macOS 26.7,
driven by real pointer and keyboard events of the Chrome DevTools Protocol, on 2026-12-14.
The document, written for the sessions, held one box: `{entity: order, shape: rectangle,
fill: pale-blue, at: [300, 400], size: [320, 200], text: Order}` in a canvas of 1920 by 1080.
The canvas drew the scene at 1.53 scene units a pixel.

| Step | What the studio said | What the file then held |
|---|---|---|
| D, then a drag of 100 by 50 pixels with Shift | "Added Box at 789, 184. ..." | `{entity: box, shape: diamond, at: [789, 184], size: [153, 153]}`: square, the longer side |
| O, then a click | "Added Box 2 at 1087, 206. ..." | `{entity: box-2, shape: ellipse, ..., size: [320, 200]}` |
| L, then a drag a little off the level with Shift | "Added a line from 331, 917 to 728, 917." | `{id: line, shape: line, from: [331, 917], to: [728, 917]}`; without Shift the same drag ended at `728, 938` |
| P, then a wave of 61 events of the pointer | "Added a line drawn by hand, of 31 points." | `{id: sketch, shape: line, at: [...], points: [...]}` with 31 points |
| V, then a drag of Order with Alt | "Duplicated Order as order-2." | Order kept at `[300, 400]`, and `order-2`, a new entity titled Order, where the drag ended |
| A drag mostly to the right with Shift | "Moved Order to 460, 706; Order to 400, 406." | Both boxes selected moved across only |
| E, then a drag across the line drawn by hand | "Deleted sketch. 1 action no longer names it." | The line and its reveal gone; during the drag the line was drawn at opacity 0.3; the Eraser stayed in use |
| Q, R and two clicks | "Added Box 4 at 1393, 847. ..." | Two rectangles, and Rectangle still in use with the lock |
| H, then a drag | | Nothing; the view moved: the `viewBox` of the canvas went from `0 0 1920 1080` to `-152.8 -76.4 1920 1080` |

A second session, from a fresh copy, made the screenshots of the guide
([Draw with the tools](../guide/studio/select-and-move-on-the-canvas.md#draw-with-the-tools)):
with the lock on, ten wavy strokes of 21 events each, kept as 14 points each; **E** and one
drag down through them, which drew all ten at opacity 0.3 and deleted them in one
transaction; then a diamond, an arrow from Order to it, an ellipse, and a loop drawn by hand
around the diamond, of 37 points from 37 events.

Fixture 121 was played in the player of `serve` to make the picture of
[Draw a decision and a line by hand](../guide/language/build-a-plan.md#draw-a-decision-and-a-line-by-hand).

## What was found

*   **A press on the style panel draws nothing.** In the first session, the press of the
    Line was at the left of the canvas while the ellipse just added was selected, so the
    style panel stood there and took the press. The line was drawn in a second run with
    nothing selected. Excalidraw's panel covers the canvas the same way.
*   **The first picture of fixture 141 put the loop beside the diamond.** The points of the
    fixture were wrong, not the player: `at` plus each point was drawn where it should be.
    The fixture now writes a loop whose middle is the middle of the diamond, which
    `packages/visual-runtime/test/runtime.test.ts` checks.

No defect of the studio was found. The console had no error and no warning.

## The time of a line drawn by hand

From the release of the pointer to the change of the page that added the line to the canvas,
for the ten strokes of the second session: one edit of the compiler with the line and its
reveal, then the drawing.

| Measure | Value |
|---|---|
| Median | 21.6 ms (of 10) |
| Slowest | 28.7 ms |
| All, in order of time | 9.5, 20.9, 20.9, 21.1, 21.3, 21.9, 22.1, 22.6, 24.1, 28.7 ms |

The fastest, 9.5 ms, is likely a change of the page that came before the edit, such as the
selection; the others are close to a connected copy, 22.2 ms
([making from what is selected](2026-12-14-making-from-what-is-selected.md)).

## What was not covered

*   A person, not a script, has not drawn with the tools yet; a stroke of a hand is less
    regular than these waves, so it may keep more points.
*   Undo was checked in `apps/studio/test/shell.test.tsx` for the move and the tools that
    add, not in these sessions.
*   The work of a frame while a line is drawn was not measured; it draws the frame with one
    more node, as a move draws the moved plan.
*   A pen or a touch screen was not used: the tools read pointer events, so they should
    answer them, but pressure is not read.
*   A screen reader was not run. Each tool is a toggle button named by its tool, and the
    lock is named "Keep the tool in use".
