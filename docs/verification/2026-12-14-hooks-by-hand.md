---
title: "Hooks opened by hand"
type: record
area: verification
date: 2026-12-14
---

# Hooks opened by hand

**Date:** 2026-12-14.

**What was measured:**

*   Whether a viewer opens every hook of a drawing by hand, with the mouse, with the keyboard
    alone and on a touch screen 375 pixels wide, under Build step 5 of
    [design 30](../architecture/designs/30-drawings-with-hooks.md) (decision 16): the marks,
    a callout, a dive two levels deep and the rise back by Escape and by the breadcrumb,
    focus, what is said, the outline's **In this view**, the slide show, and the sheet of a
    small stage.
*   Whether the story's position stays where the viewer left it.
*   What a frame costs while a callout or a dive opened by hand plays.

**What was run:**

*   The 15 tests of `packages/visual-runtime/test/hand.test.ts` (the hooks of a view in
    reading order, opening, Escape and the breadcrumb, the motions, the sheet, and the
    story's frame unchanged), the 12 tests of `packages/player/test/hooks-by-hand.test.ts`
    (the marks, a callout by a click, a dive and its breadcrumb, the story's own dives, the
    keyboard, the panel, the slide show and the small stage), and every test of the
    workspace, on the branch `feature/hooks-by-hand`.
*   `lonely-chart build --html` on fixtures 134 and 139, then
    [`capture.py`](2026-12-14-hooks-by-hand/capture.py) in headless Chrome 158 at 1,600 by
    900 pixels, in the light theme, in the dark theme with reduced motion, and at 375 by 740
    pixels with touch: it clicks the marks, presses the keys, reads the status line, the
    breadcrumb and the size of the marks, takes a picture at each moment, and collects the
    errors of the page.
*   The cost of `exploreFrame` on fixture 134, 2,000 frames after 200 to warm up, at
    progresses from 0 to 0.99, for a callout, a dive, and a callout as a sheet.
*   The offline showroom, built with `pnpm showroom` and opened in Chrome, for the tile of
    hooks opened by hand.
*   All on an Apple M3 Max with macOS 25.6 and Node 26.13.

**What was seen:**

| What | Measure |
|---|---|
| The marks of the sketch, paused at the start | "Diagram: The refund policy" and "Zoom into: Process", 32 by 32 pixels; the same in **In this view** |
| The marks on a touch screen | 44 by 44 pixels |
| A click on the mark of the check | "Opened The refund policy.", the policy in its callout, the mark ringed twice with a tick |
| A click on the mark of the refund, then on the return's check | "Entered Process, inside Journey. Escape returns.", then "Entered Check the return, inside Process. Escape returns."; the breadcrumb "Journey › Process › Check the return" |
| **Journey** of the breadcrumb | "Back in Journey."; the keyboard's ring on the mark of the refund |
| The keyboard alone: Tab, Right twice, Enter, Escape twice | "Nothing further to the right. Zoom into: Process.", then "Entered Process, inside Journey. Escape returns.", "Back in Journey.", "Back in the story: The request, at 0.0 seconds." |
| Fixture 139 at the end of "Inside the check" | The breadcrumb of the story's own dives, "Process › Check the return › Compare the photos" |
| The dark theme with reduced motion | The callout fades in place, the dive is a crossfade, "Entered Process, inside Journey. Escape returns." |
| 375 by 740 pixels | The callout in a sheet over the lower half of the stage, the check outlined above it, "Opened The refund policy." |
| A frame while a callout opens by hand | 0.013 ms, mean of 2,000 |
| A frame while a dive plays by hand | 0.045 ms |
| A frame with the callout as a sheet | 0.010 ms |
| Errors of the page | None, in every run |

*   The figures of [the guide](../guide/player/play-a-story.md#open-the-hooks-of-a-drawing)
    are pictures of these runs: [the marks](../assets/player/hooks-by-hand-marks.jpg),
    [the callout](../assets/player/hooks-by-hand-callout.jpg),
    [two levels down](../assets/player/hooks-by-hand-two-levels.jpg),
    [the sheet](../assets/player/hooks-by-hand-small-sheet.jpg) and
    [the callout in the dark theme](../assets/player/hooks-by-hand-dark-callout.jpg).
*   On the sheet of a phone, the boxes of the policy are drawn without their words: a label
    under 6 pixels on the screen is not drawn. The caption is.

Three faults were found while building, and corrected on the branch:

*   The first run at 375 pixels found no stage: on a screen narrower than 800 pixels the
    player's grid gave the stage no height and drew the controls over the outline, so a
    phone showed no canvas at all, before this branch too. The page now scrolls, and the
    stage keeps 62% of the screen's height.
*   A mark was 40 pixels high and 32 wide: it took the height every button of the player
    has. It is round now.
*   After a rise by the breadcrumb, the canvas took the focus and moved the ring to its
    first object, over the mark the viewer came back to; the player now keeps the object
    it chose when it moves the focus itself.

**What it means:**

*   Every hook of a drawing is reachable without the story: by a pointer, by a finger, by
    the keyboard alone, and by a screen reader through the outline, and the story waits
    where it was.
*   A motion by hand costs a frame about what the story's own costs, far under the 16 ms of
    a frame at 60 per second.

**What was not measured:**

*   **VoiceOver.** The names of the marks, the breadcrumb and the status line were read
    from the page; no screen reader spoke them.
*   **A real phone.** The touch screen was Chrome's emulation at 375 by 740 pixels with a
    coarse pointer.
*   **A mark over a label.** Marks move aside from each other; whether one covers a label
    was looked at in the pictures only.

## Related pages

*   [Play a story: open the hooks of a drawing](../guide/player/play-a-story.md#open-the-hooks-of-a-drawing)
*   [The player: a hook opened by hand](../reference/player.md#a-hook-opened-by-hand)
*   [Design 30](../architecture/designs/30-drawings-with-hooks.md), decision 16
*   [The drill-downs of a BPMN view](2026-12-14-bpmn-drill-downs.md)
