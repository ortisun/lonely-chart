---
title: "The selection in the studio"
type: record
area: verification
date: 2026-12-12
---

# The selection in the studio

**Date:** 2026-12-12.

**What was run:** the tests of `apps/studio`, `packages/player` and `packages/renderer-svg`
(`pnpm vitest run apps/studio packages/player packages/renderer-svg`, 607 tests). Then a
script of Playwright 1.58.0 drove Chrome 158 through the studio served by the release build
of `lonely-chart` from the branch `feature/studio-selection`, at commit `28dcc45`, and
another looked at the showroom built from it.

**On what:** a copy of the OSI Model as `osi/document.lcl`, at 1280 by 800 pixels, in the
light and the dark theme. An Apple M3 Max.

**The result: a click in the code outlines the box it is in 15.9 ms later (median of 21),
and a click on the canvas outlines the box and selects its text in the code, leaving the
focus on the canvas. The outline is 1 pixel wide and 4.1 pixels outside the box on screen,
in `#1d5bd1` in the light theme and `#82aaf5` in the dark one. The console stayed empty. The
studio's script grew by 3,854 bytes, 1,257 with gzip, and the offline player's template by
931 bytes, the renderer's code of the outline, which the player never calls.**

**What it does not cover:** a browser other than Chrome. A person: the clicks came from
Playwright. A screen reader: the text of the status line was read from the page, not heard.
A selection by keyboard on the canvas, which is not built.

## The figures

| Measure | Median | Slowest | Runs |
|---|---|---|---|
| A click on a line of the code, from its `mouseup`, to the outline changing, timed in the page with a `MutationObserver` | 15.9 ms | 18.1 ms | 21 |
| A click on a box of the canvas to the outline, as Playwright saw it, its own overhead included | 28 ms | | 1 |

| What the run did | What it saw |
|---|---|
| Clicked **4 Transport** on the canvas | One outline; the code selected line 47, `{entity: transport, ...}`, centered; the focus on `main`; the status line "Transport is selected." |
| Pressed Escape with the focus on the canvas | No outline |
| Clicked in the line of Session in the code | The outline around 5 Session |
| Clicked the lines of the seven layers in turn, three times | Each outlined in its turn |
| Clicked **3 Network** in the dark theme | The outline in `#82aaf5` |

## How it was done

The script, `select-run.py`, opened the studio, clicked on the canvas, read the outline's
box against the node's, the code's drawn selection and the status line, pressed Escape, and
clicked lines of the code. For the timing it armed, before each click, a listener of
`mouseup` on the code and a `MutationObserver` on the layer of the outline, and took the
time between them. A first version started the clock before Playwright's click and gave 49
ms, most of it Playwright's.

The first run found the code's selection invisible: CodeMirror draws a selection in a layer
under the lines, and the active line was painted opaque over it. The active line is now
translucent, and the second run found the selection drawn. The same run centered the
selected span, which had stopped at the bottom edge of the code.

The second script took the top of the showroom, which counts the shell in 10 states, and
the row "A selection", whose canvas outlines Transport and whose code selects its item, in
both themes.

## What follows

[Edit a document in code](../guide/studio/edit-a-document-in-code.md),
[the studio](../reference/studio.md) and [the shell of the studio](../architecture/studio.md)
state these figures. Build step 6 of [design 10](../architecture/designs/10-the-studio.md)
is done; the canvas tools of step 7 add Tab between objects, the handles of a selection and
the drag.
