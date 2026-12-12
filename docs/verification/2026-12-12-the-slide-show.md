---
title: "The slide show: F5 puts the OSI Model in full screen in Chrome 158, letterboxed between two black bands of 40 pixels, every key of the map answers, and Escape ends the show and full screen together"
type: record
area: verification
date: 2026-12-12
---

# The slide show: F5 puts the OSI Model in full screen in Chrome 158, letterboxed between two black bands of 40 pixels, every key of the map answers, and Escape ends the show and full screen together

**Date:** 2026-12-12.

**What was run:** the test "presents in full screen on F5, letterboxed on black, and ends on
Escape" of `packages/player/test/browser.test.ts`, which sends the keys through the Chrome
DevTools Protocol as the keyboard sends them (`Input.dispatchKeyEvent`), so the browser grants
full screen as it does to a person; the 16 tests of `packages/player/test/presentation.test.ts`
and the state "the slide show" of `packages/player/test/accessibility.test.ts` under jsdom; a
script that drove the same offline file through every state of a show in the light and the
dark theme and took a picture of each, all on the branch `feature/presentation-mode`.

**On what:** the offline file of `examples/golden/osi-model`, written by
`lonely-chart build --html`, whose camera is 1,920 by 1,080 units; headless Google Chrome
158.0.8127.108 in a window of 1,280 by 800 pixels, on the owner's laptop, an Apple M3 Max.

**The result: F5 made the root of the player the element in full screen
(`document.fullscreenElement`), hid the header, the controls and the side, and drew the
canvas 1,280 by 720 pixels, centered between two bands of 40 pixels of `rgb(0, 0, 0)`. B
covered the stage with black, Right lifted it without moving the story, and Escape left full
screen and the show at once, giving the header back. Under jsdom, which has no Fullscreen API,
the same show filled the window and said so; a refused request did the same; and every key of
the map, the toolbar, the overlay of the shortcuts and the pointer behaved as the guide says.
The page passed the automatic checks of WCAG 2.2 in each state of a show.**

**What it does not cover:** Firefox and Safari, and an iPhone, where only the fallback to the
window can work; a real pager, whose keys were sent as the protocol's key events instead; a
second screen; a screen reader reading the live region, which was read from the DOM; a
person presenting, since no usability session was run.

## The figures

| What | Value |
|---|---|
| Window | 1,280 by 800 pixels |
| Canvas in the show | 1,280 by 720 pixels, the camera's 16 by 9 |
| Black bands | 40 pixels above and 40 below |
| Color of the stage and of the black screen | `rgb(0, 0, 0)`, `color.presentation.black` |
| `lonelyChart.presentation.screen` after F5 | `"fullscreen"` |
| After Escape | `lonelyChart.presentation` is `null`, `document.fullscreenElement` is `null`, the header's `display` is `flex` |
| Live region after 3, Enter, Right | "Scene 3 of 6: Down the sender." |

## How it was done

1.  Build the offline file and run the test in Chrome:

    ```bash
    pnpm offline
    pnpm vitest run packages/player/test/browser.test.ts -t presents
    ```

2.  Run the jsdom tests of the show and of accessibility:

    ```bash
    pnpm vitest run packages/player/test/presentation.test.ts packages/player/test/accessibility.test.ts
    ```

3.  For the pictures, open the offline file with `?theme=light` and `?theme=dark` in headless
    Chrome at 1,280 by 800, send F5, 3, Enter and Right, wait for the scene to end, move the
    pointer, then F1, B, W, End and Next twice, and capture the page after each.

## What follows

[Present a story](../guide/player/present-a-story.md) and
[the player](../reference/player.md#the-slide-show) state these figures; the tile The slide
show of [the showroom](../guide/player/browse-the-showroom.md) shows each state in both
themes.
