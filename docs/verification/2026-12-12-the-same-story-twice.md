---
title: "The same story twice"
type: record
area: verification
date: 2026-12-12
---

# The same story twice

**Date:** 2026-12-12.

**What was measured:** whether a story made on the canvas of the studio, with the commands
a person uses, and the same story written in code compile to the same plan (design 2,
verification 2; design 10, build step 12).

**The story:** How tea is made, three scenes on one canvas view. Boil the water reveals a
Kettle; Brew the tea reveals a Teapot and the connector from the Kettle; Pour a cup reveals
a Cup and the connector from the Teapot. The boxes stand at 200, 800 and 1400 on one line at
440. The version in code is
[`apps/studio/test/same-story/how-tea-is-made.lcl`](https://github.com/ortisun/lonely-chart/blob/develop/apps/studio/test/same-story/how-tea-is-made.lcl),
written by hand before the canvas version was looked at.

**What was run:**

1.  `apps/studio/test/same-story.test.tsx`, in continuous integration: the studio over the
    real compiler makes the story from the blank template under the title How tea is made,
    as the home page does, then names the first scene in the inspector, presses **Add a
    box**, names the box (its identifier and title under "Box, in every view", its text
    emptied, X and Y), presses **Add a scene**, names it, adds and names the Teapot,
    selects the Kettle, presses A and chooses Teapot, and does the same for the third
    scene. It compares the plan of what the studio saved with the plan of the code, and
    the two texts without their comments.
2.  The same gestures in Google Chrome by Playwright 1.58.0, at 1440 by 900 pixels, light
    and dark, on an empty folder served by `lonely-chart serve`; then
    `lonely-chart build` on the saved file and on the file in code, and `cmp` and
    `shasum -a 256` on the two plans.

**On what:** an Apple M3 Max; the branch `feature/same-story-twice`.

**The result:**

| Check | Result |
|---|---|
| The plan of the canvas and the plan of the code, in the test | Equal |
| The two texts | Equal but for the comment lines: the canvas keeps the blank template's two lines of comment |
| `lonely-chart build`, light | Both plans 5,012 bytes, SHA-256 `33f15cae9948bb4646e75cf5488ffa1fd19f18a4141d8b3bb7bf53a8faca27f9`, `cmp` finds no difference |
| `lonely-chart build`, dark | The same SHA-256 |
| The story made in Chrome, from the home page to the last connection | 8.9 seconds light, 8.7 dark, by a script that waits for each answer |
| The first steps at the end | 3 of 3 done |
| Messages in the console | None |

**Two faults found and corrected** in the same branch, by
`fix(studio): keep the selection and the scene through a rename`:

*   The **Identifier** of "In this view", under **Advanced**, gave the box a name of its
    own in the view, and the selection stayed on the old name: the inspector said "This part
    is not in the document as it is now."
*   A scene renamed while on screen was lost: the canvas went back to the first scene, so
    the next **Add a box** revealed its box there, and the next **Add a scene** put its
    scene after the first. The test first wrote every reveal into Boil the water.

**The tasks of the sessions, walked by a script:** the six tasks of
[Run the usability sessions](../operations/run-the-usability-sessions.md) in Chrome, on a
folder set as that page says, with the gestures a person would most likely try: **Add a
box** then Enter to write its words, R, A, **Add a scene**, a title typed in the code, Play
and Next, a click on the teapot in the player, Escape, then Kubernetes Internals from the
home page. Each task reached its "done when"; the console stayed clean. The walk found two
more faults, corrected in `fix(studio): name the thing a new box shows`:

*   After **Add a box** in the top bar the focus stayed on the button, so the Enter the
    status line asks for added a second box instead of opening the words of the first.
*   **Add a box** wrote `text: Box`, so the words typed on the box changed that text and
    not the thing: the list of A, the player and its panel **Exploring** still said Box 2,
    and "Box leads to Box 2". The box now writes no text, and its words name the thing in
    every view, as decision 18 does for any box that writes none. After the correction the
    panel said "Teapot", with "Kettle leads to Teapot" and "Teapot leads to Cup".

**What it means:** a person who makes a story on the canvas writes the same document a
person writing code would, and the plan does not depend on the way it was made.

**What it does not show:** that a person finds these gestures; the usability sessions
answer that ([Run the usability sessions](../operations/run-the-usability-sessions.md)).
The story uses no group, choice, move, spotlight or asset, each tested on its own.

**Reproduce:** `pnpm exec vitest run apps/studio/test/same-story.test.tsx`. For the binary:
`pnpm studio`, `cargo build --bin lonely-chart`, `lonely-chart serve` on an empty folder,
make the story as above, then `lonely-chart build` on both files and compare the plans.
