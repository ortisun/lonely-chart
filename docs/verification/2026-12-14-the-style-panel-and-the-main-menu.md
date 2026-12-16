---
title: "The style panel and the main menu"
type: record
area: verification
date: 2026-12-14
---

# The style panel and the main menu

The owner asked for the arrows and the menu of Excalidraw, with the many options it gives, as
the first wave of [the brief of 2026-12-13](../project/briefs/2026-12-13-the-owner-asks-for-the-best-of-the-drawing-tools.md).
This note records the session that used the style panel and the main menu in a browser, the
two defects it found and their corrections, and the time a choice takes to reach the canvas.

## What was run

The studio built from the branch `feature/style-panel`, served by `lonely-chart serve` on the
same computer, in Chrome without a window at 1440 by 900 pixels and then 1280 by 800, driven
by real pointer and keyboard events of the Chrome DevTools Protocol, on 2026-12-14. The
document was a copy of fixture 120, `tests/fixtures/valid/140-style-of-a-box/document.lcl.xml`.

| Step | What the studio said | What the file then held |
|---|---|---|
| Queue selected, Stroke style **Dotted** | "Stroke style: Dotted." | `line="dotted"` on Queue |
| Background **Pale vermilion** | "Background: Pale vermilion." | `fill="pale-vermilion"` in place of `pale-blue` |
| Font size **L** | "Font size: Large, 48." | `font-size="48"` |
| The connector selected, Arrow type **Elbow** | "Arrow type: Elbow." | `connector="elbow"` in place of `curved` |
| More arrowheads for the end, **Many** | "End: Many." | `head="crowfoot-many"`; the button More then showed the crow's foot, pressed |
| Main menu, Theme **Dark** | | The page had the class `lc-dark`, and the canvas the dark tokens |
| Main menu, Canvas background **Pale yellow** | "Canvas background: pale-yellow." | `<canvas id="page" size="1920, 1080" background="pale-yellow">` |

Queue and Worker selected together showed the rows of a box and the row **Align**, with no
stroke pressed, since Queue writes `blue` and Worker `orange`. The screenshots of the guide,
[Style what is selected](../guide/studio/select-and-move-on-the-canvas.md#style-what-is-selected),
come from this session.

## What was found and corrected

*   **A background named by a word of the theme was drawn black.** The runtime passed the
    word `pale-yellow` to the renderer as a color, which SVG does not read; the same held for
    every word, such as `blue`, written as the `background` of a view before this branch. The
    runtime now turns the word into the token it names, as it does for the colors of a box,
    and `packages/visual-runtime/test/runtime.test.ts` checks a word, a hexadecimal and none.
*   **A press on a connector selected the area under it.** A connector took the pointer only
    where its line of 2 or 3 pixels passed. It now takes it on a band `LINE_HIT_WIDTH`, 12
    pixels, wide at every zoom, which draws nothing and which an exported picture leaves out.
    The same press then said "Sends jobs is selected."
*   **Two rules shared the class `ds-choice`.** The new rows took the class of the button of
    `ChoiceField`, whose later rule laid them out as a select. They are `ds-option` now.

## The time of a choice

Ten choices of Stroke style, Dashed and Solid in turn, on Queue selected, at 1280 by 800:
from the press to the frame in which the canvas drew the new dashes.

| Measure | Time |
|---|---|
| Median of 10 | 14.9 ms |
| Slowest | 20.6 ms |
| All, in order of time | 11.4, 12.7, 12.8, 14.0, 14.8, 14.9, 15.3, 16.3, 19.2, 20.6 ms |

The tenth choice, Solid, removed the key the first had written, and the file on disk was then
the same as fixture 120, byte for byte. The console had no error.

## What was not covered

*   A person, not a script, has not used the panel yet; the owner's session is the next one.
*   A screen reader was not run; the rows are React Aria radio groups, named by their labels,
    and each option by its name, as `apps/studio/test/shell.test.tsx` reads them.
*   The dark theme was checked on one screenshot, not measured for contrast; the pale fills
    were measured when they were added, from 4.68:1 to 6.93:1 for the text of the dark theme.
