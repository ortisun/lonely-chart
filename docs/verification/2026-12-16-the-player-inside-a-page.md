---
title: "The player inside a page"
type: record
area: verification
date: 2026-12-16
---

# The player inside a page

**Date:** 2026-12-16.

**What was run:** the offline file of the OSI Model, written by `lonely-chart build --html
--play-only` on the branch `feature/embedded-player`, opened with and without `?embed` at four
sizes; then a page with that file in a frame, and the tests
`packages/player/test/embedded.test.ts` and `browser.test.ts`.

**On what:** Google Chrome 159.0.8154.60 without a window, driven through playwright-core, on
macOS 26.

**The result: the controls of the whole player ended below the frame at three of the four
sizes, and it drew nothing before Play at any of them. With `?embed` the stage
takes 79 to 92 percent of the height, every control is inside the frame, and the first scene
is drawn.**

**What it does not cover:** Firefox, Safari and a phone in the hand were not run; no screen
reader was. Only one story was measured. Nobody but the author of the change used it.

## The figures

Sizes in CSS pixels. "Bottom" is where the line of controls ends; more than the height of the
frame means that it is cut.

| Frame | Whole player: stage | Bottom | Drawn | With `?embed`: stage | Bottom | Drawn |
|---|---|---|---|---|---|---|
| 1120 by 700 | 800 by 518 | 700 | 0 objects | 1120 by 641 | 700 | 8 objects |
| 720 by 480 | 720 by 298 | 526 | 0 objects | 720 by 421 | 480 | 8 objects |
| 390 by 300 | 390 by 186 | 584 | 0 objects | 390 by 247 | 300 | 8 objects |
| 320 by 260 | 320 by 161 | 595 | 0 objects | 320 by 207 | 260 | 8 objects |

## How it was done

The boxes were read with `getBoundingClientRect`, and the objects counted as the elements with
`data-key` of the canvas. The browser test repeats the four sizes in a frame with
`sandbox="allow-scripts"`: every control inside the frame, 24 pixels high or more, none over
another or over the outline, no scroll bar, the stage at least three fifths of the height, and
**Present** showing the stage alone.

**Present** was pressed in the frame of the page of
[the guide](../guide/player/put-a-story-in-a-page.md): with `allow="fullscreen"` it took the
whole screen, and without it in a sandboxed frame it filled the frame. Escape ended the first
and gave the frame back.

## What it found

*   The time slider was 16 pixels high, under the 24 of WCAG 2.5.8, in the whole player too. It
    is 24 now.
*   The line of the choices kept 12 pixels of empty room above the controls while it offered
    none, in the whole player too. It takes none now.

## What follows

[Put a story in a page](../guide/player/put-a-story-in-a-page.md) and
[the reference of the player](../reference/player.md#inside-another-page) describe it.
