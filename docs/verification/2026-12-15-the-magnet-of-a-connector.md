---
title: "The magnet of a connector"
type: record
area: verification
date: 2026-12-15
---

# The magnet of a connector

**Date:** 2026-12-15.

**What was run:** the same drags in Excalidraw (excalidraw.com), in draw.io
(app.diagrams.net) and in the studio of the branch `feature/magnetic-connectors`, built with
`pnpm studio` into `lonely-chart` built for debugging and served by `lonely-chart serve
--port 0` from a scratch folder. Each was driven in Google Chrome 159 without a window through
playwright-core 1.66, the two tools at 1400 by 860 pixels, the studio at 1600 by 960 in the
light and the dark scheme of the system and at 1440 by 900 for the figures. The machine was an
Apple M3 Max with macOS 26.7.3.

**On what:** two rectangles in Excalidraw, one in draw.io, and in the studio a canvas with
Client at 200, 240 and Server at 1200, 540, both 320 by 160, then fixture 123.

**The result: the studio took an arrow only when the pointer was inside the box, drew a
straight line that became an elbow at the release, and did nothing on the empty canvas. Now a
box pulls the connector from 24 pixels outside it, the line drawn is its route, a drop on no
box adds a connected box, and Cmd with an arrow adds the next one; each was checked in the
file, and undone to the first text.**

**What it does not cover:** nobody but the author of the change used it, so whether it feels
like the two tools is for the owner to say. No touch screen, pen or screen reader was run. In
draw.io, dropping a hover arrow on another shape and its connection points were not driven;
they are from what is known of the tool. Linux and Windows were not run by hand.

## The three tools, side by side

| Drag | Excalidraw | draw.io | The studio before | The studio now |
|---|---|---|---|---|
| An arrow stopped 12 pixels outside a box | The box is outlined, the end goes to its outline | Not driven | Nothing is joined | The box is outlined, the end goes to it |
| The line during the drag | The arrow itself | The elbow, with its turns | A straight dashed line from the port | The elbow, with its turns, dashed |
| An end near the middle of a side | A point on the outline | Not driven | Free, until the end is dragged again | Fixed to that side, its point filled |
| A drop on the empty canvas | An arrow with a loose end | An edge with a loose end | Nothing | A copy of the box, connected |
| The next box by the keyboard | Cmd with an arrow, by the hint over its canvas | Not driven | None | Cmd or Ctrl with an arrow |

## The figures

| What | Figure |
|---|---|
| The box pulls the end, 12 pixels under the top of its left side | At 23 pixels outside and nearer; not at 24, 25, 26 or 30, measured in whole pixels of the pointer |
| The middle of the side fixes the end | At 10 and 19 pixels from it; not at 22 or 26 |
| From the event of the pointer to the route changed in the page | 0.3 milliseconds, median of the 23 moves of 60 that changed it, 0.4 at most; the frame that paints it is not in the figure |

A copy over no box moves by steps of the grid, so a move of the pointer by 5 pixels does not
always change the line.

## What each step wrote

| Step | In the file |
|---|---|
| A drag from the right port of Client, let go 12 pixels before the left side of Server | `{relation: client-to-server, connector: elbow, to-side: left}` |
| A drag from the bottom port of Client, let go over the empty canvas, 7 pixels right of straight below | `{entity: client-2, shape: rectangle, at: [200, 640], size: [320, 160], fill: pale-blue}`, level with Client at 200, and its relation and connector |
| Cmd with the right arrow | `client-3` at 640, 640, connected from `client-2` |
| In another run, Cmd Z four times | The first text, with no difference |

## What the browser showed that the tests did not

*   **A crushed arrowhead.** An end fixed to the side its elbow took anyway was routed around,
    turning 24 units before the box, where the head had no room. The router now keeps the
    elbow that turns halfway when it already meets the fixed sides
    (`packages/visual-runtime/test/runtime.test.ts`).
*   **Ports over the line.** The dashed line ran over the arrow of the port, and the ports of
    the box under a dragged end covered its tip. The line now runs under the ports, and the
    box shows the points of its sides instead.
*   **A row not quite straight.** A copy dropped by hand stood up to half a step of the grid
    from its box, which bent the connector. It now stands level within 12 pixels.
*   **Hidden tiles.** The showroom drew the studio 240 pixels tall, where its panels covered
    the canvas in every state. It now shows a window of 1440 by 900, reduced.

## What is still different

*   An arrow has no loose end, since a connector draws a relation between two things.
*   An end is fixed to the middle of a side, not to any point of the outline, as Excalidraw
    does with Option held.
*   A drop on the empty canvas adds a copy of the box, with no choice of another shape first;
    the pad's **Change the shape** does it after.
*   One press adds one box; Excalidraw is known to add several at once while Cmd is held, which
    was not driven.
