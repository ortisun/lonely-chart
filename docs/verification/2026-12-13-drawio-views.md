---
title: "Draw.io views"
type: record
area: verification
date: 2026-12-13
---

# Draw.io views

**Date:** 2026-12-13.

**What was measured:**

*   Whether a Draw.io file becomes a view that plays as the drawing reads in Draw.io, with
    the parts a document names bound by tag or by id, under Build step 1 of
    [design 30](../architecture/designs/30-drawings-with-hooks.md).
*   Whether every way a file or a binding can be wrong gives its code, at the place to
    correct, with words that say what to do.
*   How long the reader takes on the fixtures, on the gallery's reference and on a page at
    the limit of parts.
*   Whether the player, the showroom and the PDF export draw the new shapes, lines, tips and
    labels.

**What was run:**

*   The tests of the reader, `cargo test -p lcl --lib drawing` (32 tests), the language
    fixtures 120 to 125, the reference of the diagnostics, the gallery's test, and the
    tests of the renderer and of the export, on the branch `feature/drawio-views`.
*   `lonely-chart`, built for release, `validate` eleven times on fixture 121, on the
    gallery's reference `drawio`, and on a page of 1,999 parts, 1,000 tagged boxes and 999
    orthogonal lines, written by [`large.py`](2026-12-13-drawio-views/large.py); the median
    time.
*   `build --html` on fixtures 120 and 121 and on the gallery's reference, then
    [`play.py`](2026-12-13-drawio-views/play.py) in headless Chrome 158 at 1,600 by 900
    pixels, which plays each story to its end and takes a picture.
*   `pnpm showroom`, then the file in headless Chrome, at the section Diagram gallery.
*   The worked example of [the guide](../guide/language/draw-a-view-from-a-drawio-file.md),
    run as the guide shows it, with its two wrong bindings.
*   All on an Apple M3 Max with macOS 25.6.

**What was seen:**

| What | Measure |
|---|---|
| Fixtures | 102 language fixtures, 89 in XML, with the six of Draw.io views: two valid and four invalid, which give 9 codes, `LCL-R080` to `LCL-R085` and `LCL-R087` to `LCL-R089` |
| `validate` on fixture 121, two pages, two lanes, seven parts | 4.3 ms, median of eleven |
| `validate` on the gallery's reference, 24 parts | 4.3 ms |
| `validate` on a page of 1,999 parts, 375,661 bytes, 100 of them bound by tag | 43.3 ms |
| The plan of the gallery's reference | 21,938 bytes |
| The plan of the page of 1,999 parts | 1,120,357 bytes |
| The command line's binary for release | 30,454,384 bytes |
| Errors of the page while playing the three stories | None |

*   Each story plays as its drawing reads in Draw.io. In fixture 121, the lanes Support and
    Finance have their titles at their top, the request is an ellipse and the check a
    diamond whose labels wrap between words, the note is joined by a dashed line with no
    tip, the line labeled `yes` has its label on a halo where the drawing puts it, and the
    line `records` to the ledger is dotted, with a filled circle at its start and a hollow
    diamond at its end ([the figure](../assets/drawings/drawio-refunds.jpg)).
*   In the gallery's reference, every shape, line and tip of the README is drawn: the store
    is a cylinder, the rounded boxes have Draw.io's corners of 15% rather than a pill's, the
    group Metrics and Logs places its children and draws nothing, Staging stands at
    fractions of its lane, and the lines `reject` and `deploy` turn at right angles through
    their points ([the figure](../assets/drawings/drawio-pipeline.jpg)).
*   The backdrop, the lanes, the note, the release text, Logs and the lines no appearance
    names, stands from the first frame; the scenes reveal the rest.
*   The showroom's Diagram gallery holds a fourth tile, "A delivery pipeline, drawn in
    Draw.io", which names "Draw.io views" and not automatic layout
    ([the figure](../assets/drawings/drawio-in-the-showroom.jpg)).
*   The PDF export draws the store, a dotted line, a filled tip at its start and a hollow
    tip at its end; its test checks the curves and the hollow tip filled and outlined.
*   The two wrong bindings of the guide give `LCL-R088` twice: a tag written `payment`, with
    the fix `payments`, and a tag written with `part`, whose message says to write `tag`.

Three faults were found while looking, and corrected on the branch:

*   A drawing at its own size filled a fifth of the view, with labels shrunk to fit, so the
    reader places it at twice its size (design 30, section 9).
*   The renderer drew a rounded box of Draw.io as a pill, and one-line labels too small to
    read in a narrow box; rounded corners are 15% and labels wrap.
*   The PDF export drew no tip at the start of a line, and refused the arcs of the circle tip
    and of the store; both are now cubic curves, which it reads.

**What it means:**

*   A Draw.io drawing can be told as a story without being drawn again, and the author
    names its parts with tags written in Draw.io.
*   The reader adds about 40 ms to a check of a page at its limit of parts, so it does not
    slow the studio's compiler at the sizes of real drawings, which are far smaller.
*   A plan grows by about 560 bytes a part of a drawing, so a page at the limit gives a plan
    of about 1.1 MB, within what the player and the offline file carry.

**What was not measured:**

*   **A file saved by Draw.io itself.** The fixtures and the reference are written by hand
    in Draw.io's format, after its documentation and the files of its repository; Draw.io
    was not installed, and the browser extension that would open its web app was not
    connected. The first file saved by the tool that the reader refuses or draws wrongly
    becomes a fixture.
*   The dark theme, the studio's canvas showing a Draw.io view, and a screen reader on it.
*   Excalidraw and BPMN views, and the hooks, which are not built.

## Related pages

*   [Draw a view from a Draw.io file](../guide/language/draw-a-view-from-a-drawio-file.md)
*   [Design 30](../architecture/designs/30-drawings-with-hooks.md)
*   [The diagram gallery](../reference/diagram-gallery.md#drawio)
*   [Diagnostics](../reference/diagnostics.md): `LCL-R080` to `LCL-R089`
