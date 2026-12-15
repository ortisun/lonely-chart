---
title: "The route of a connector: bends, fixed sides, an end moved, and a route around"
type: record
area: verification
date: 2026-12-14
---

# The route of a connector: bends, fixed sides, an end moved, and a route around

The fourth wave of [the brief of 2026-12-13](../project/briefs/2026-12-13-the-owner-asks-for-the-best-of-the-drawing-tools.md)
gives a connector what the arrows of Excalidraw and the edges of draw.io have: points it
passes through, ends held to a side of a box, ends dragged onto another box, and an elbow that
goes around what stands in its way. The language gains `via`, `from-side` and `to-side`
(fixtures 123 and 124). This note records the time the search of a route takes, and a
session that changed routes in a browser.

## What was run

**The search of a route.** A script called `connect` of `@lonely-chart/visual-runtime` with
`elbow` and a grid of boxes of 160 by 90 units, 260 units apart across and 180 down, to be gone
around, from a box 400 units left of the grid to a box beyond its last column and row, so
that the plain elbow crosses the grid and the route goes around it. Each count of boxes ran 60
times; each run shifted the first box by a thousandth of a unit, so the 512 routes the runtime
remembers never answered. Node.js 26.13.1 on an Apple M3 Max, macOS 26.7, on 2026-12-14.

**The session.** The studio built from the branch `feature/bound-arrows`, served by
`lonely-chart serve` on the same computer, in Google Chrome without a window at 1440 by 900
pixels, driven by real pointer and keyboard events of the Chrome DevTools Protocol, on
2026-12-14. The document was fixture 123: a client, a firewall and a server in a row, a
monitor above, the request an elbow from the client to the server, the reply a dashed elbow
from the bottom of the server to the bottom of the client, and the watch a dotted line from
the monitor through one bend.

## What was found

| Boxes to go around | Median | 95th percentile |
|---|---|---|
| 10 | 0.30 ms | 0.95 ms |
| 40 | 1.16 ms | 1.35 ms |
| 100 | 3.71 ms | 4.28 ms |

A view of the golden presentations holds fewer than 40 boxes, and a frame that moves nothing
searches no route again, so a drag of a box beside an elbow stays within one frame of 16.7
milliseconds.

| Step | What the studio said | What the file then held |
|---|---|---|
| A click on the request | "request is selected." | Unchanged; the request showed a handle on each end and one in the middle of its top run, over the firewall, where the runtime routed it |
| A drag of the middle handle to 960, 860, under the firewall | "Added a bend to request." | `<appearance relation="request" connector="elbow" via="960,860"/>`; the elbow left the bottom of the client and entered the bottom of the server, never through the firewall |
| Ten drags of the bend, between 860 and 900 | "Moved bend 1 of request." | `via="960,900"` and back, each in turn |
| A double click on the bend | "Removed bend 1 of request." | The appearance without `via` |
| A drag of the start of the reply onto the middle of the right side of the monitor | "Connected the start of reply to Monitor at the middle of its right side." | `<relation id="reply" from="monitor" to="client" label="reply"/>` and `from-side="right" to-side="bottom"` on its appearance; during the drag the monitor showed its ports and its outline as the place to drop |
| Ctrl Z | | Both lines as they were: `from="server"`, `from-side="bottom"` |
| A drop of an end on the empty canvas, in an earlier session | "An end of a connector stays on a box. Drop it on a box to connect it there." | Unchanged |

The page reported no error to its console. The screenshots of the guide come from this
session ([Change the route of a connector](../guide/studio/select-and-move-on-the-canvas.md#change-the-route-of-a-connector)).

## The time of a bend moved

For each of the ten drags of the bend, the page measured the time from the event of the
release to the moment the panel of code held the new `via`, by a `MutationObserver` on the
panel, and watched each frame of the 600 milliseconds after the release for the route drawn
where it was before the drag.

| Run | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---|---|---|---|---|---|---|---|---|---|
| Release to code (ms) | 14.1 | 12.9 | 12.7 | 13.8 | 12.9 | 12.5 | 13.4 | 13.6 | 13.4 | 13.0 |

The median is 13.4 milliseconds, and no frame drew the route back where it was. A first
build repainted the last frame at the release, which drew the route as it was until the edit
landed; the canvas now keeps the route of the drag drawn until then, as a resize does, and
repaints at once only when the release asks for no edit.

## What was not covered

*   **A person.** No one but the session's script used the handles; their size, 10 pixels for
    an end and 8 for the handle that adds a bend, follows Excalidraw and was not tried with
    people.
*   **The dark theme in a browser.** The showroom draws the handles in both themes; the
    session ran in the light theme only.
*   **Curved connectors with bends.** The runtime rounds the turns of an elbow through bends
    into a curve as it does without them; no session dragged a bend of a curved connector.
*   **Routes among many boxes on the canvas.** The search was timed in Node.js, not in the
    browser during a drag; a view of 100 boxes with many elbows was not dragged.
