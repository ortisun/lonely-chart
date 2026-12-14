---
title: "Making from what is selected: the connected copy, the pad and the menu of the right button"
type: record
area: verification
date: 2026-12-14
---

# Making from what is selected: the connected copy, the pad and the menu of the right button

The second wave of [the brief of 2026-12-13](../project/briefs/2026-12-13-the-owner-asks-for-the-best-of-the-drawing-tools.md)
brings what draw.io and the BPMN modelers offer around a box: arrows on its ports that add a
connected copy, a pad beside it, and a menu on the right button. This note records the
session that used them in a browser, the two defects it found in the place of a copy and
their corrections, and the time a copy and a menu take.

## What was run

The studio built from the branch `feature/context-pad`, served by `lonely-chart serve` on the
same computer, in Chrome without a window at 1440 by 900 pixels, driven by real pointer and
keyboard events of the Chrome DevTools Protocol, on 2026-12-14. The document, written for the
session, held one box: `{entity: order, shape: rectangle, fill: pale-blue, at: [300, 400],
size: [320, 200], text: Order}` in a canvas of 1920 by 1080.

| Step | What the studio said | What the file then held |
|---|---|---|
| The pointer on Order | | Four ports, each with an arrow pointing away from the box |
| A click on the port on its right | "Added order-2 to the right of Order, connected." | An entity `order-2` titled Order, `{entity: order-2, shape: rectangle, fill: pale-blue, at: [740, 400], ...}`, a relation `order-to-order-2`, its elbow and `reveal: [order-2, order-to-order-2]` |
| The pad of order-2, **Add a connected box** | "Added order-3 to the right of Order, connected." | `order-3` at 1180, 400, joined from `order-2` |
| The pad, **Change the shape**, **Ellipse** | "Shape: ellipse." | `shape: ellipse` on `order-3` |
| The right button on Order | | The menu of eleven commands, Group and Ungroup disabled, at the pointer |
| The right button on the empty canvas, **Add a box here** | "Added Box at 1228, 772. ..." | A box whose middle stands where the menu was opened |
| Ctrl A | "Order, Order, Order, Box, order-to-order-2 and order-2-to-order-3 are selected." | |

Then, from a fresh copy of the document, ten clicks on ports, each on the copy the click
before made, in the directions below, right, above, right, below, left, below, right, right
and below, made `order-2` to `order-11`. The screenshots of the guide,
[Make from what is selected](../guide/studio/select-and-move-on-the-canvas.md#make-from-what-is-selected),
come from a third run with the box at 700, 380.

## What was found and corrected

*   **A copy could stand outside the view.** The first rule passed each taken place for the
    next on the same line, however far. The seventh click, to the left of `order-6` at 1180,
    720, passed `order-3` and `order-2` and wrote `at: [-140, 720]`, left of the view, which
    the canvas does not show. The line now stops at the edge of the view.
*   **A copy could stand on another box.** With the line stopped, the copy took the first
    place, on `order-3`. It now tries the lanes beside the line, the nearest first, then the
    free place of the 20-unit grid nearest to the first place, with half the gap of 120 clear
    around it, and takes the first place only when the view has no room. In the last run, the
    eleven boxes overlapped none and all stood inside the view; `apps/studio/test/pad.test.ts`
    checks each step of the rule.

The pad stood under the menu of the right button when both were open; it now gives way to
the menu.

## The time of a copy and of a menu

From the release of the pointer on a port to the change of the page that added the copy's
box to the canvas, for the ten clicks of the last run; and from the press of the right button
to the menu in the page, five times on the empty canvas.

| Measure | A copy | A menu |
|---|---|---|
| Median | 22.2 ms (of 10) | 3.7 ms (of 5) |
| Slowest | 23.3 ms | 8.2 ms |
| All, in order of time | 20.1, 20.2, 20.8, 21.4, 21.5, 22.2, 22.4, 22.8, 23.2, 23.3 ms | 3.5, 3.5, 3.7, 6.3, 8.2 ms |

A copy is one edit of the compiler with its relation, its connector and its reveal, which is
why it takes longer than a choice of the style panel, 14.9 ms
([the style panel](2026-12-14-the-style-panel-and-the-main-menu.md)). The console had no error.

## What was not covered

*   A person, not a script, has not used the pad and the menus yet.
*   Undo was checked in `apps/studio/test/shell.test.tsx`, where one Ctrl Z after a click on
    a port gives back the fixture byte for byte, not in this browser session.
*   A screen reader was not run. The pad is a toolbar named "Make from" and the words of the
    box, its buttons are named, and the menu is a React Aria menu whose commands the test
    reads by role.
*   The menu of the right button has no key of its own: Shift F10 and the context menu key
    do not open it yet.
