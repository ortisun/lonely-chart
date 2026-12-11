---
title: "The renderer spike: SVG at 2,000 nodes in Chrome"
type: record
area: verification
date: 2026-12-11
---

# The renderer spike: SVG at 2,000 nodes in Chrome

**Date:** 2026-12-11.

**What was run:** a page of plain SVG and JavaScript, with no dependency, written for the
spike and not kept in the repository. It draws 2,000 entities, each a rounded rectangle
with a label, in two views: a grid, and a ring of 20 clusters, where the same identifier
names the same entity. One clock drives everything: a frame is a function of the time
alone. The timeline pans and zooms over the grid for 3 seconds, morphs to the clusters by
identifier for 1 second, and pans and zooms over the clusters for 3 seconds. The page was
served from the loopback address and played in Chrome 158 through the Claude in Chrome
extension, measuring the time between frames with `requestAnimationFrame`.

**On what:** an Apple M3 Max with macOS, a window of 1,728 by 879 points at a device pixel
ratio of 2, on a display that refreshes 120 times a second. The tab was visible and had the
focus.

**The result: a seek gives the same frame every time, but SVG does not pan and zoom 2,000
labeled nodes at 60 frames a second, even on this machine: 24 to 36 frames a second, and
12.5 to 14 for the morph. The labels are the cost. With labels shown only when they are
large enough to read and only for the nodes in view, panning runs at 93 to 104 frames a
second, and a morph written as one transform for each node, with labels hidden while it
runs, at 56.**

**What it does not cover:** a mid-range laptop, which the budget names, and Safari and
Firefox, whose engines differ; a device pixel ratio of 1; connectors between nodes;
shapes other than rectangles; and a real story, whose scenes rarely show 2,000 nodes at
once. The page is a spike: its code is thrown away, and its findings go to the renderer of
milestone 1.

## The figures

Frames a second are the frames drawn divided by the time they took. The 95th percentile is
of the time between two frames. The display draws a frame every 8.3 milliseconds at most.

| Variant | Pan and zoom, frames a second | Time between frames, 95th percentile | Morph, frames a second |
|---|---|---|---|
| Every node with its label, three runs | 24.2 to 35.8 | 58.3 to 99.3 ms | 12.5 to 14.0 |
| Labels hidden | 119.0 | 9.1 ms | 28.8 |
| The camera moved by a CSS transform instead of an SVG attribute | 26.3 | 74.8 ms | 12.1 |
| The morph as one `transform` a node instead of five attributes | 29.2 | 65.7 ms | 17.5 |
| Labels shown only at a zoom of 0.9 or more | 67.1 | 50.0 ms | 21.6 |
| The same, labels hidden while morphing | 65.2 | 50.1 ms | 29.7 |
| The same, the morph as one `transform` a node | 66.8 | 50.0 ms | 56.2 |
| Labels at a zoom of 0.9 or more and only for nodes in view, three runs | 93.0 to 104.3 | 16.9 to 25.0 ms | not run |

The page has 6,001 SVG elements. Writing the attributes of the 2,000 nodes for one frame
of the morph took a median of 10.5 milliseconds of script and layout, and a frame of pan,
which changes only the camera, under 0.1 millisecond: the rest of each frame is the
browser's painting. In the culled variant, at most 750 labels were in view at once, and
9,110 labels were shown or hidden over three runs.

**Seek.** The frame at 3,500 milliseconds was reached from the start, from the end going
backward, and after jumping to 1,234 and 6,000 milliseconds. The scene serialized to the
same text each time, and its SHA-256 began with `c10fd26b93d718b1` in all three runs.

## How it was done

Every frame writes attributes rounded to two decimals, so that the same time writes the
same text. A frame that changes only the camera writes only the camera's `transform`. The
variants were run one after another on the same page, by replacing the function that draws
a frame; each starts from the frame at time zero.

## What follows

*   **SVG can carry the canvas, with three rules for the renderer of milestone 1.** Labels
    have a level of detail: a label too small to read is not drawn. Labels outside the view
    are not drawn. A node moves by one `transform`, not by several attributes. Rule 3 of
    [the architecture](../architecture/architecture.md#the-rules), one clock, holds: the
    seek gives the same frame.
*   **The budget's machine is not measured.** The budget names a mid-range laptop, and
    this is a fast one, so the figures are an upper bound. The renderer measures the same
    scene on a slower machine before milestone 1 closes.
*   **The morph is the hardest case.** At 56 frames a second at best, it is just under the
    budget with every node moving at once. A morph in a story moves the entities two views
    share, usually far fewer than 2,000.
