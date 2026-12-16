---
title: "The drill-downs of a BPMN view"
type: record
area: verification
date: 2026-12-14
---

# The drill-downs of a BPMN view

**Date:** 2026-12-14.

**What was measured:**

*   Whether a collapsed subprocess whose file has a diagram of its own dives into it with no
    line of the document, two levels deep, and rises back, under Build step 4c of
    [design 30](../architecture/designs/30-drawings-with-hooks.md) (decision 12).
*   Whether a hook the document writes on the subprocess takes its place, whether a drill-down
    too deep is reported, and whether a file whose diagrams draw each other ends.
*   How long a check takes on a file at the limit of diagrams, which the reader now follows
    where it read only the first.

**What was run:**

*   The language fixture 139, the 3 new tests of the BPMN reader (a drill-down and what is
    not one, three levels and the warning at the fourth, diagrams that draw each other), the
    5 tests of `crates/lcl/tests/drill_downs.rs` (two levels, a hook of the document in its
    place, a file not read, `open` in a document with a drill-down and in one with no hook),
    the 4 tests of the runtime in `packages/visual-runtime/test/drill-downs.test.ts`, and
    every test of the workspace, on the branch `feature/bpmn-drill-downs`.
*   The worked example of
    [the guide](../guide/language/draw-a-view-from-a-bpmn-file.md#dive-into-a-subprocess),
    the hook that takes the place of the drill-down on a copy of fixture 130, and a document
    over a file of four nested subprocesses for the warning of the guide's table.
*   `lonely-chart`, built for release, `validate` 21 times on fixtures 139 and 130, and on a
    document over a file of 698,166 bytes written by
    [`large.py`](2026-12-14-bpmn-drill-downs/large.py): 63 collapsed subprocesses, each with
    a diagram of 30 tasks and 29 flows, 64 diagrams, the most a file may have; the median
    time; and the same on `develop` before the branch. `build` 7 times on that document.
*   `build --html` on fixture 139, then
    [`capture.py`](2026-12-14-bpmn-drill-downs/capture.py) in headless Chrome at 1,600 by
    900 pixels, which seeks the story to seven moments, takes a picture of each, and reads
    the outline.
*   The BPMN files of fixture 139 and of the tests are written by hand, from the file of
    fixture 130, and by `large.py`; none was saved by a modeler.
*   All on an Apple M3 Max with macOS 25.6.

**What was seen:**

| What | Measure |
|---|---|
| Fixtures | 116 language fixtures, 103 in XML; fixture 139 gives no diagnostic |
| The plan of fixture 139 | Three views: `process`, with the hook `SubProcess_return` on the region 660, 740, 200 by 160; `process.SubProcess_return`, titled "Check the return", with the hook `SubProcess_photos`; `process.SubProcess_photos`, titled "Compare the photos" |
| `validate` on fixture 139 | 4.2 ms, median of 21 |
| `validate` on fixture 130, whose subprocess now dives by itself | 4.5 ms; 4.7 ms before the branch |
| `validate` on the file of 63 drill-downs | 20.0 ms; 14.7 ms before the branch, which read the first diagram only |
| `build` on the same | 28.2 ms, a plan of 64 views, 63 hooks and 3,780 appearances, 2,044,096 bytes |
| The command line's binary for release | 31,480,880 bytes, 56,112 more than before |
| Errors of the page while seeking the story | None |

*   The camera zooms into the box of "Check the return" while its diagram grows inside the
    outlined region ([the figure](../assets/drawings/drill-down-diving.jpg)); at 1.2 seconds
    the diagram fills the stage, the collapsed "Compare the photos" with its plus
    ([the figure](../assets/drawings/drill-down-check-the-return.jpg)); at 2.2 seconds the
    view is "Compare the photos", and the next scene rises through "Check the return" to the
    process.
*   The outline says "Dives into Check the return.", "Dives into Compare the photos.",
    "Rises to Check the return." and "Rises to process.".
*   On the copy of fixture 130, `<hook part="SubProcess_return" view="return" .../>` leaves
    the process one hook, the document's, and no view `process.SubProcess_return`.
*   The file of four nested subprocesses gives one warning `LCL-R085`, on `Pixels`, the
    fourth level, and the three levels above it dive.

Two faults were found while building, and corrected on the branch:

*   The check of hooks along a story stopped when no view of the document had a hook, so an
    `open` in such a document was not reported; it is `LCL-V023` now, with a test.
*   A test of the showroom named the features of fixture 130 without hooks; the fixture's
    subprocess now dives by itself, so its story has a hook, and the test says so.

**What it means:**

*   A BPMN file with drill-downs is a navigable presentation as soon as a view names it: a
    story opens the subprocesses by their `id`, with no hook written.
*   Following every drill-down of a file at the limit of 64 diagrams costs the check 5.3 ms,
    since the file is read once and each diagram placed from the same tree.

**What was not measured:**

*   **A file saved by a modeler itself.** bpmn.io and Camunda Modeler write a drill-down as
    a second `BPMNDiagram` whose plane names the subprocess, which is what the reader takes;
    no file saved by them was read.
*   The dark theme, a screen reader, the studio, and a hook opened by hand, which is not
    built (Build step 5).

## Related pages

*   [Draw a view from a BPMN file](../guide/language/draw-a-view-from-a-bpmn-file.md#dive-into-a-subprocess)
*   [Design 30](../architecture/designs/30-drawings-with-hooks.md), decision 12
*   [The plan: a hook](../reference/plan.md#a-hook)
*   [Hooks that open a view and dive](2026-12-13-hooks.md)
