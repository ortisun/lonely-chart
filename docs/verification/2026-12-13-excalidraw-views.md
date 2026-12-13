---
title: "Excalidraw views"
type: record
area: verification
date: 2026-12-13
---

# Excalidraw views

**Date:** 2026-12-13.

**What was measured:**

*   Whether an Excalidraw file becomes a view that plays as the sketch reads in Excalidraw,
    with the parts a document names bound by a tag written as a link or by id, under Build
    step 2 of [design 30](../architecture/designs/30-drawings-with-hooks.md).
*   Whether every way a file or a binding can be wrong gives its code, at the line of the
    element and at the place to correct, with words that say what to do.
*   How long the reader takes on a fixture, on the gallery's reference and on a sketch at
    the limit of elements.
*   Whether the player and the showroom draw the sketch: its shapes, arrows, arrowheads,
    labels, frames and strokes drawn by hand.

**What was run:**

*   The tests of the readers, `cargo test -p lcl --lib drawing` (50 tests, 18 of them of the
    Excalidraw reader), the language fixtures 126 to 129, the reference of the diagnostics,
    the gallery's test, and the tests of the renderer, of the player and of the showroom, on
    the branch `feature/excalidraw-views`.
*   `lonely-chart`, built for release, `validate` eleven times on fixture 126, on the
    gallery's reference `excalidraw`, and on a sketch of 1,999 elements, 1,000 tagged
    rectangles and 999 arrows bound to them, written by
    [`large.py`](2026-12-13-excalidraw-views/large.py); the median time.
*   `build --html` on fixtures 126 and 127 and on the gallery's reference, then
    [`play.py`](2026-12-13-excalidraw-views/play.py) in headless Chrome at 1,600 by 900
    pixels, which plays each story to its end and takes a picture.
*   `pnpm showroom`, then the file in headless Chrome, at the section Diagram gallery.
*   The worked example of [the guide](../guide/language/draw-a-view-from-an-excalidraw-file.md),
    run as the guide shows it, with its two wrong bindings.
*   All on an Apple M3 Max with macOS 25.6.

**What was seen:**

| What | Measure |
|---|---|
| Fixtures | 106 language fixtures, 93 in XML, with the four of Excalidraw views: two valid and two invalid, which give 7 codes, `LCL-R081` to `LCL-R085`, `LCL-R088` and `LCL-R089`, 19 diagnostics in all |
| `validate` on fixture 126, twelve elements | 7.2 ms, median of eleven |
| `validate` on the gallery's reference, 36 elements | 7.9 ms |
| `validate` on a sketch of 1,999 elements, 554,151 bytes, 100 of them bound by tag | 9.6 ms |
| The plan of the gallery's reference | 17,554 bytes |
| The plan of the sketch of 1,999 elements | 1,085,012 bytes |
| The command line's binary for release | 30,742,464 bytes, 288,080 more than with the Draw.io reader alone |
| Errors of the page while playing the three stories | None |

*   Each story plays as its sketch reads in Excalidraw. In fixture 126, the request and the
    payment are boxes with Excalidraw's round corners, the customer an ellipse, the check a
    diamond whose label keeps the line break its author typed, the arrow `yes` ends in a
    triangle and the arrow `no` is dashed with its label on it, and the title stands alone
    over its underline ([the figure](../assets/drawings/excalidraw-refund.jpg)).
*   In fixture 127, the arrow `charge` is dotted, with a dot at its start and a hollow
    triangle at its end; the curved arrow is drawn with straight segments, the image an
    empty box, the tilted box upright and the colored box in the theme's colors, each with
    its warning; the stroke drawn by hand is a line through its points; and of two shapes
    pasted with the same `id`, each has its own label, "Shop" and "Shop again"
    ([the figure](../assets/drawings/excalidraw-payment.jpg)).
*   In the gallery's reference, every arrowhead Excalidraw draws stands at its end, the
    thick and the dotted lines read as such, the check mark is a stroke, and the frame's
    title "Support" stands above its shapes, without its tag
    ([the figure](../assets/drawings/excalidraw-ticket.jpg)).
*   The showroom's Diagram gallery holds a fifth tile, "A support ticket, sketched in
    Excalidraw", which names "Excalidraw views" and not automatic layout
    ([the figure](../assets/drawings/excalidraw-in-the-showroom.jpg)).
*   The two wrong bindings of the guide give `LCL-R088` twice: the tag `refunds`, with the
    fix `refund`, and the part `approve`, with the fix `approves`.

Three faults were found while looking, and corrected on the branch:

*   The label of the second of two shapes that share an `id` went to the first; a text is
    now the label of the shape of that `id` that holds its middle.
*   A frame's title stood inside its top, over the shapes there, where Excalidraw writes it
    above the frame; the reader grows a frame upward by 40 for its title (design 30,
    section 9).
*   The first draft warned of the hand-drawn look of every sketch, so no sketch could pass
    without warnings; the look is drawn clean without a word (design 30, section 9).

**What it means:**

*   An Excalidraw sketch can be told as a story without being drawn again, and the author
    names its parts with links `#tag` written in Excalidraw.
*   A check of a sketch at its limit of elements takes 2.4 ms more than a check of twelve
    elements, where a Draw.io page at its limit took 39 ms more: the file is JSON read once
    into typed structures, and nothing is routed.
*   A plan grows by about 540 bytes an element of a sketch, so a sketch at the limit gives a
    plan of about 1.1 MB, within what the player and the offline file carry.

**What was not measured:**

*   **A file saved by Excalidraw itself.** The fixtures and the reference are written by a
    script in Excalidraw's format, after its documentation and the types of its repository;
    Excalidraw was not opened. The first file saved by the tool that the reader refuses or
    draws wrongly becomes a fixture.
*   A file with pasted images of several megabytes, near its limit of 16 MiB.
*   The dark theme, the PDF export of an Excalidraw view, the studio's canvas showing it,
    and a screen reader on it.
*   BPMN views and the hooks, which are not built.

## Related pages

*   [Draw a view from an Excalidraw file](../guide/language/draw-a-view-from-an-excalidraw-file.md)
*   [Design 30](../architecture/designs/30-drawings-with-hooks.md)
*   [The diagram gallery](../reference/diagram-gallery.md#excalidraw)
*   [Diagnostics](../reference/diagnostics.md): `LCL-R080` to `LCL-R089`
*   [Draw.io views](2026-12-13-drawio-views.md), the note of Build step 1
