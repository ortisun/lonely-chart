---
title: "The spotlight keeps its labels readable: every label of the OSI Model at 6.05:1 or more, the context behind a spotlight included"
type: record
area: verification
date: 2026-12-11
---

# The spotlight keeps its labels readable: every label of the OSI Model at 6.05:1 or more, the context behind a spotlight included

**Date:** 2026-12-11.

**What was run:** the browser playthrough, `packages/player/test/browser.test.ts`, with the
contrast check counting every label, and the tests of the runtime, the renderer and the
showroom, on the branch `feature/outline-reads-a-group`, cut from `develop` at `27b7ff7`.

**On what:** the offline file of the OSI Model, as `build --html` writes it, in Google
Chrome headless at 1280 by 800 pixels, at the end of each of its 6 scenes, in the light and
the dark theme; the owner's laptop, an Apple M3 Max.

**The result: a spotlight now dims the shape of what it does not name to half its opacity
and turns its label to the muted color at full opacity. The lowest contrast of a label of
the canvas is 6.05:1 in the light theme and 7.23:1 in the dark one, with all 95 labels
measured and none left out, where the whole node dimmed by opacity gave 2.16:1 and 2.95:1.
The outline reads a group in the list of its action, each member once.**

**What it does not cover:** how strongly the spotlight still reads as focus to a person,
which the usability sessions of design 2 judge; the dark theme, where the gap between a
named label (11.85:1) and a dimmed one (7.23:1) is smaller than in light (15.93:1 against
6.32:1), and the dimmed shapes and the focus stroke carry more of the signal; a projector,
whose stray light lowers every contrast and was not measured.

## The figures

| Measure | Light | Dark |
|---|---|---|
| Labels of the canvas measured, at the ends of the 6 scenes | 95 | 95 |
| Labels left out of the check | 0 | 0 |
| Lowest contrast of a label of the canvas | 6.05:1 ("Sender", a text dimmed over the canvas) | 7.23:1 ("Application", on a dimmed node) |
| Lowest contrast of a text of the page | 6.05:1 (**Play**) | 7.15:1 (the scene counter) |
| Muted text on a node dimmed to half, from the tokens (`dimmedLabel`) | 6.32:1 | 7.23:1 |
| Before: lowest dimmed label, the node at half opacity | 2.16:1 ("covers") | 2.95:1 |

The figures before the change are those of
[the browser playthrough](2026-12-11-the-browser-playthrough.md). The snapshot of the OSI
Model changed in one way only: 90 nodes went from `opacity: 0.5` to `opacity: 1` with
`dimmed: 1`, and every other node gained `dimmed: 0`.

## How it was done

The runtime no longer folds the spotlight into a node's opacity. `NodeFrame` carries
`dimmed`, the spotlight's weight times what the node lacks of emphasis, and the renderer
sets the shape's opacity to `1 - 0.5 × dimmed` and the label's fill to the text color mixed
toward the muted color by `dimmed`. Every point of that mix lies between the two colors, so
a label never falls below the muted color's contrast during the transition. The contrast
check of the browser test reads a label against its shape at the shape's own opacity, and
its line that skipped dimmed labels was removed. The figures came from logging every
measured pair once and taking the lowest of each theme.

The order was decided by an independent review of accessibility, which weighed keeping the
dimming (WCAG 2.2, success criterion 1.4.3, has no exception for context dimmed on purpose),
raising the opacity (a connector label passes 4.5:1 only at 0.87, which leaves almost no
spotlight), and dimming the shape alone. The dimmed shapes stay at 2.31:1 and 2.73:1
against the canvas, which success criterion 1.4.11 allows because the labels, which pass,
carry the same information.

## What follows

[The runtime and the player](../architecture/runtime-and-player.md) and
[the player's reference](../reference/player.md) describe the spotlight as it is now. The
showroom gives the contrast of a dimmed label under each theme's colors. The decision is
recorded in
[the brief of the two questions](../project/briefs/2026-12-11-the-dimmed-labels-and-the-scene-titles-are-decided.md).
