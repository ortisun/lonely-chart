---
title: "A library and a replaced shape: boxes kept for any document, and a drawing put in place"
type: record
area: verification
date: 2026-12-15
---

# A library and a replaced shape: boxes kept for any document, and a drawing put in place

The seventh wave of [the brief of 2026-12-13](../project/briefs/2026-12-13-the-owner-asks-for-the-best-of-the-drawing-tools.md)
gives the studio what Excalidraw and the BPMN modelers offer for reuse: a library of the
author's own boxes, placed in any document, and a box whose drawing is replaced while its
connections stay ([design 12](../architecture/designs/12-a-library-and-a-replaced-shape.md)).
This note records a session that used each one in a browser, checked in the files, and how
long an entry takes to reach the canvas.

## What was run

**The session.** The studio built from the branch `feature/library`, served by
`lonely-chart serve` on an Apple M3 Max with macOS 26.7, in Google Chrome without a window at
1440 by 900 pixels, driven by real pointer and keyboard events of the Chrome DevTools
Protocol, on 2026-12-15. The folder held two copies: the golden OSI model,
`examples/golden/osi-model/`, and fixture 60, `tests/fixtures/valid/60-asset-on-a-canvas/`,
a user asking a server, drawn by assets, in a view of 960 by 400.

In the OSI model, the session clicked 4 Transport, Shift clicked 5 Session, opened the menu of
the right button on Transport and chose **Add to library**. It then opened fixture 60 in the
same page, pressed **Assets** and pressed the entry; dropped the entry on the canvas, right of
the middle; pressed Cmd Z; pressed the cross on the tile; pressed Escape; clicked Server,
pressed **Replace with an asset…** in its pad, typed `cylinder` and pressed the drawing; then
pressed **Change the shape** and **Rectangle**. After each step it read the status line and
the file.

The drop was sent as a `DragEvent` with a `DataTransfer` that the page built, carrying
`application/x-lonely-chart-library` and the entry's identifier, at a point of the canvas: the
DevTools Protocol drives a pointer, not a drag between two elements of a page.

**The time to show.** In fixture 60, with the drawer open, the time from the press on the
entry to its box entering the canvas, seen by a `MutationObserver`, 5 times with Cmd Z
between.

## What was found

| Step | The status line said | The file |
|---|---|---|
| Add to library | "Kept Transport and Session in your library. Open Assets to place it in any document." | Unchanged; the browser kept one entry, Transport and Session, of 2 boxes |
| **Assets** in fixture 60 | | **Your library** first, one tile of two stacked rectangles, Transport and Session |
| A press on the entry | "Placed Transport and Session as transport and session." | The entities `transport` and `session` added to the model, with their descriptions; the boxes at 280, 215 and 280, 85, 400 by 100; `<reveal target="transport session"/>` at the end of the scene |
| The drop | "Placed Transport and Session as transport-2 and session-2." | `transport-2` at 449, 296 and `session-2` at 449, 166, the names taken being numbered |
| Cmd Z | | The copies of the drop gone |
| The cross | "Removed Transport and Session from your library." | The library empty: `[]` |
| **Replace with an asset…** | "Choose a drawing for Server in the drawer. Escape keeps it as it is." | The drawer titled Replace Server, without the library |
| A press on Cylinder | "Replaced Server with Cylinder and imported lonely-chart/shapes. Its connections stay." | `<appearance entity="server" asset="shapes.cylinder" at="690, 120" size="100, 120" text="Server"/>`, the import of `lonely-chart/shapes` added, `<appearance relation="asks"/>` unchanged |
| **Rectangle** | "Shape: rectangle." | `<appearance entity="server" shape="rectangle" at="690, 120" size="100, 120" text="Server"/>` |

The menu of the right button on two boxes offered **Add to library** and **Replace with an
asset…** disabled, since that one replaces a single box; the pad of Server held Add a
connected box, Connect to…, Change the shape, Replace with an asset… and Delete. The top bar
said **No problems** at every step, and no alert was shown.

| Measure | Values, in milliseconds | Median |
|---|---|---|
| An entry on the canvas after its press | 22.2, 15.1, 12.5, 11.2, 11.2 | 12.5 |

The first run replaced Session instead of Server: the dropped copy of Session covered Server,
and the click at the middle of Server fell on it. The session undid the drop before the
click. The view of fixture 60 has no free place for two boxes of 400 by 100 among its user,
lock and server, so the press put them in the middle of the view, over the lock, as a press on
a drawing of the drawer does; the guide and the reference say so in their limits.

## What was not covered

*   A real drag with the pointer from a tile to the canvas; the drop event carried what a
    tile's `dragstart` writes, which the test of the shell also checks.
*   A full storage: the message for a library the browser refuses is covered by
    `apps/studio/test/library.test.ts`, not seen in the browser.
*   The dark theme was seen in the showroom only, not in this session.
*   A screen reader was not used; the tiles of the library are buttons named by their title,
    and each cross is a button named "Remove <title> from your library".
