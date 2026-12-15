---
title: "Structure on the canvas: containers, lanes, the lock, the layers and Space"
type: record
area: verification
date: 2026-12-15
---

# Structure on the canvas: containers, lanes, the lock, the layers and Space

The sixth wave of [the brief of 2026-12-13](../project/briefs/2026-12-13-the-owner-asks-for-the-best-of-the-drawing-tools.md)
gives the studio the structure of a diagram that the BPMN modelers, draw.io and Excalidraw
offer: containers and lanes that carry what they hold, a lock, a panel of the layers and a tool
that makes room ([design 11](../architecture/designs/11-structure-on-the-canvas.md)). This
note records a session that used each one in a browser, checked in the file, and how long the
panel of the layers and a new frame take to show.

## What was run

**The session.** The studio built from the branch `feature/structure`, served by
`lonely-chart serve` on an Apple M3 Max with macOS 26.7, in Google Chrome without a window at
1440 by 900 pixels, driven by real pointer and keyboard events of the Chrome DevTools
Protocol, on 2026-12-15. The document was a copy of fixture 125,
`tests/fixtures/valid/125-containers-lanes-and-a-lock/`, the company with its two lanes and a
locked legend. For the images, the copy left out the last `move` of the scene, which moves the
warehouse 40 units down at the end of the scene, over the lane added under it.

The session dragged Take the payment from the shop into the warehouse; chose **Frame** with
**F** and dragged around Take the order; selected the warehouse by its title and pressed
**Add a lane** in its pad; chose **Space** and dragged 200 units to the right from x 1000;
selected Ship the parcel and pressed Cmd Shift L, then clicked it and opened its menu of the
right button; opened **Layers** and pressed the eye of the legend. After each step it read
the status line and the file.

**The time to show.** In the same page, the time from the click on **Layers** to the first
animation frame with a row of the panel, 10 times with the panel closed between; and the time
from the release of a drag of **Frame** to the frame entering the canvas, seen by a
`MutationObserver`, 5 times with Cmd Z between.

## What was found

| Step | The status line said | The file |
|---|---|---|
| Drop in the warehouse | "Moved Take the payment to 360, 600. Moved Take the payment into The warehouse." | `members="pick ship pay"` on the warehouse, `members="order"` on the shop |
| Frame | "Added Frame around Take the order. Press Enter to write its title." | `<appearance id="frame" members="order" shape="rectangle" at="330, 220" size="340, 190" text="Frame"/>` before Take the order; the shop holds `frame` |
| Add a lane | "Added a lane under The warehouse. The view is now 1920 by 1380." | The lane at 160, 800, 1600 by 300; the company 1020 high and holding `lane`; the legend at 120, 1200; the view `1920, 1380` |
| Space | "Made 200 units of room across: moved 1 thing and widened 4 containers. The view is now 2120 by 1380." | Ship the parcel at 1360, 600; the company, the shop, the warehouse and the lane 200 wider |
| Cmd Shift L | "Locked Ship the parcel: a click passes it by. The right button on it unlocks it." | `locked="true"` on Ship the parcel |
| A click on it | "Nothing is selected." | No outline drawn |
| The right button on it | A menu of one item, Unlock | |
| The eye of the legend | "Each lane is one team. is hidden on the canvas while you work. The story still shows it." | Unchanged, byte for byte; the legend no longer drawn |

The panel of the layers listed, front first: the three connectors, The company, then Lane and
The warehouse one step in, Ship the parcel, Pick the items and Take the payment two steps in,
The shop, Frame and Take the order three steps in, and the legend; the locks of Ship the
parcel and of the legend pressed. The top bar said **No problems** at every step.

| Measure | Values, in milliseconds | Median |
|---|---|---|
| Layers drawn after its button | 8.8, 6.2, 5.6, 5.3, 4.9, 4.7, 4.9, 5.5, 5.0, 5.4 | 5.4 |
| A frame on the canvas after the release | 28.4, 19.5, 18.5, 17.2, 18.4 | 18.5 |

Two first runs failed for the session, not for the studio, and the session was changed:
**F** typed before the canvas had the focus chose no tool, and a press at the left of the
canvas while a box was selected fell on the style panel, which stands there while something
is selected, as in Excalidraw. The first images showed the title of a frame drawn close
around its box covered by the box; the tool now grows the frame upward, so that its title
stands 60 units above the highest box it holds.

## What was not covered

*   Only one size of document. The panel of the layers lists every part of the view, and a
    view of hundreds of parts was not measured.
*   The dark theme was seen in the showroom only, not in this session.
*   A screen reader was not used; the rows of the panel are buttons with names, and the eye
    and the lock are toggles named "Hide" and "Lock" with the title of the part.
*   Space was used across only in the browser; down, and taking room away, are covered by the
    tests of `apps/studio/test/structure.test.ts`.
