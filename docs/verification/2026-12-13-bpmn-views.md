---
title: "BPMN views"
type: record
area: verification
date: 2026-12-13
---

# BPMN views

**Date:** 2026-12-13.

**What was measured:**

*   Whether a BPMN 2.0 file becomes a view that plays in the notation of BPMN, as a modeler
    draws it, with the parts a document names bound by a tag written in an element's
    documentation or by id, under Build step 3 of
    [design 30](../architecture/designs/30-drawings-with-hooks.md).
*   Whether every way a file or a binding can be wrong gives its code, at the line of the
    element and at the place to correct, with words that say what to do.
*   How long the reader takes on a fixture, on the gallery's reference and on a process at
    the limit of parts.
*   Whether the player, the PDF export and the showroom draw the notation: events and their
    outlines, every marker, gateways, pools and lanes with their titles, data, annotations
    and every kind of flow.

**What was run:**

*   The tests of the readers, `cargo test -p lcl --lib drawing` (67 tests, 17 of them of the
    BPMN reader), the reader's doctest, the language fixtures 130 to 133, the reference of
    the diagnostics, the gallery's test, every test of the workspace, and the tests of the
    renderer (a BPMN view drawn, its PDF, and every marker as paths the PDF reads), of the
    player and of the showroom, on the branch `feature/bpmn-views`.
*   `lonely-chart`, built for release, `validate` eleven times on fixture 130, on the
    gallery's reference `bpmn`, and on a process of 1,999 parts, 1,000 tagged tasks and 999
    sequence flows between them, written by
    [`large.py`](2026-12-13-bpmn-views/large.py); the median time.
*   `build --html` on fixtures 130 and 131 and on the gallery's reference, then
    [`play.py`](2026-12-13-excalidraw-views/play.py), the script of the Excalidraw note, in
    headless Chrome at 1,600 by 900 pixels, which plays each story to its end and takes a
    picture.
*   `pnpm showroom`, then the file in headless Chrome, at the tile of the reference.
*   The worked example of [the guide](../guide/language/draw-a-view-from-a-bpmn-file.md),
    run as the guide shows it, with its two wrong bindings.
*   All on an Apple M3 Max with macOS 25.6.

**What was seen:**

| What | Measure |
|---|---|
| Fixtures | 110 language fixtures, 97 in XML, with the four of BPMN views: two valid and two invalid, which give 7 codes, `LCL-R081` to `LCL-R085`, `LCL-R088` and `LCL-R089`, 21 diagnostics in all |
| `validate` on fixture 130, two views of 25 and 5 parts | 4.5 ms, median of eleven |
| `validate` on the gallery's reference, 37 parts | 4.3 ms |
| `validate` on a process of 1,999 parts, 474,995 bytes, 100 of them bound by tag | 13.7 ms |
| The plan of fixture 130 | 26,528 bytes |
| The plan of the gallery's reference | 29,928 bytes |
| The plan of the process of 1,999 parts | 1,161,880 bytes |
| The command line's binary for release | 30,982,416 bytes, 239,952 more than with the Excalidraw reader |
| Errors of the page while playing the three stories | None |

*   Fixture 130 plays as a modeler draws it: the pools Shop, with the lanes Support and
    Finance titled along their left side, and Customer, closed, a box with square corners;
    the start event's envelope, the user task's figure, the service task's gear and the send
    task's filled envelope; the boundary timer, its two outlines dashed since it does not
    interrupt; the gateway's X; the default flow `no` with its slash; the collapsed
    subprocess with its plus; the end event's thick outline; the dashed message flows from a
    hollow circle to a hollow triangle; the dotted data association to the store, and the
    annotation in its bracket. Labels stand under the events, the gateway and the store,
    where the file puts them ([the figure](../assets/drawings/bpmn-refund.jpg)).
*   In fixture 131, every one of the 40 markers stands in its place: the definitions of
    events, outlined when they catch and filled when they throw; the five gateways, the
    exclusive one empty without `isMarkerVisible`; the seven kinds of task at their top left;
    the loop, the sequential and parallel instances and the compensation at the bottom; the
    transaction's double outline with its title under the inner line; the event
    subprocess's dotted frame; the ad hoc subprocess's tilde beside its plus; and the
    dashed group. The task colored in the file is drawn in the theme's colors, with its
    warning ([the figure](../assets/drawings/bpmn-notation.jpg)).
*   In the gallery's reference, the parallel split and join carry their plus, the call
    activity its thick outline, the manual task its hand, the timer on the packing its
    clock, and the escalation end event its filled chevron
    ([the figure](../assets/drawings/bpmn-order.jpg)).
*   The PDF of a BPMN frame holds the event's circles as curves, the inner circle dashed,
    the thrown envelope filled, and the pool's title turned a quarter, as the test of the
    export checks.
*   The showroom's Diagram gallery holds a sixth tile, "An order, from payment to delivery,
    in BPMN", which names "BPMN views" and not automatic layout
    ([the figure](../assets/drawings/bpmn-in-the-showroom.jpg)).
*   The two wrong bindings of the guide give `LCL-R088` twice: the tag `reviews`, with the
    fix `review`, and the part `Flow_Yes`, with the fix `Flow_yes`.
*   The same file read with the prefixes `bpmn:`, `bpmn2:`, `semantic:` and none gives the
    same parts, as the reader's test checks.

Five faults were found while looking, and corrected on the branch:

*   The closed pool was drawn with round corners, as a box of the drawing; a rectangle of a
    BPMN view now has square corners.
*   The titles of frames were drawn at the size of a box's label, 40, and those of nested
    frames covered one another; a title of a BPMN frame is now at most 24.
*   A transaction's title stood across its inner line; it now stands under it.
*   An element drawn twice was reported without a line; the warning now names the line of
    the second shape.
*   A message about broken XML ended with two periods, and one about a document type spoke
    of LCL; the readers of Draw.io and BPMN now share the words of these refusals.

**What it means:**

*   A business process modeled in BPMN can be told as a story without being drawn again,
    and keeps the notation a reader of BPMN knows. The author names its elements by a tag
    written in their documentation, a field every modeler shows.
*   A check of a process at its limit of parts takes 9.2 ms more than a check of the
    fixture, between Excalidraw's 2.4 ms and Draw.io's 39 ms: the file is read with the
    reader of XML once, and nothing is routed, since a BPMN edge holds its whole route.
*   A plan grows by about 580 bytes a part of a process, so a process at the limit gives a
    plan of about 1.2 MB, within what the player and the offline file carry.

**What was not measured:**

*   **A file saved by a modeler itself.** The fixtures and the reference are written by hand
    or by a script in the format of BPMN 2.0, after the standard and the files bpmn.io and
    Camunda Modeler write: fixture 130 by hand, with the attributes Camunda Modeler writes
    (`exporter`, `camunda:` extensions) so that the reader is seen to skip them, fixture 131
    by [`notation.py`](2026-12-13-bpmn-views/notation.py) and the reference by
    [`order.py`](2026-12-13-bpmn-views/order.py). No modeler was opened. The first file
    saved by a modeler that the reader refuses or draws wrongly becomes a fixture.
*   A file of Signavio, Bizagi or Enterprise Architect, which write other extensions.
*   The dark theme, the studio's canvas showing a BPMN view, and a screen reader on it.
*   The hooks, and a collapsed subprocess opened from its box, which are not built.

## Related pages

*   [Draw a view from a BPMN file](../guide/language/draw-a-view-from-a-bpmn-file.md)
*   [Design 30](../architecture/designs/30-drawings-with-hooks.md)
*   [The diagram gallery](../reference/diagram-gallery.md#bpmn)
*   [Diagnostics](../reference/diagnostics.md): `LCL-R080` to `LCL-R089`
*   [Excalidraw views](2026-12-13-excalidraw-views.md), the note of Build step 2
