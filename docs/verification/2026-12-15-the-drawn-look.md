---
title: "The drawn look: hatching, lines by hand and the family of the font"
type: record
area: verification
date: 2026-12-15
---

# The drawn look: hatching, lines by hand and the family of the font

The second wave of [the brief of 2026-12-14](../project/briefs/2026-12-14-the-owner-asks-for-the-style-menu-of-excalidraw.md)
adds three rows to the style panel ([design 14](../architecture/designs/14-the-drawn-look.md)).
This note records the sessions that used them in a browser, and what they corrected.

## What was run

The studio built from the branch `feature/hand-drawn-style`, served by `lonely-chart serve` on
an Apple M3 Max with macOS 26.7.3, in Google Chrome without a window at 1440 by 900 pixels,
driven by pointer and keyboard events of the Chrome DevTools Protocol, on 2026-12-15. The
folder held a copy of the golden OSI model and fixture 149. The binary was a development build, and
it changed between the sessions, as each corrected what the one before found: the choices, the
file and the undo ran on the second to last, and the two themes of fixture 149, the player and
the exports on the last.

**The time of a choice.** In the OSI model, with Transport selected, the time from a press on
**Artist** or **Cartoonist**, sent by the page, to the first change of the line on the canvas,
10 times.

**The contrast.** The text of each theme against each soft shade, computed from the tokens by
the formula of WCAG 2.2.

## What was found

| Step | Result |
|---|---|
| 4 Transport and 5 Session selected, no background | No row **Fill** |
| **Pale blue** in **Background** | The row **Fill** appears |
| **Cross-hatch**, **Cartoonist**, **Hand-drawn** | Both lines of the file end in `font-family="hand-drawn" fill="pale-blue" fill-style="cross-hatch" sloppiness="cartoonist"` |
| Enter on Transport | The field of text is in the handwriting of the canvas |
| Ctrl Z until nothing is left to undo | The file as it was, byte for byte |
| Fixture 149 in the light and the dark theme, and in the player | The same drawing in each |
| Everything selected, **Save PNG** and **Save SVG** | A PNG of 3424 by 664 pixels, and an SVG that `xmllint` reads as well formed, with both font families |

| Measure | Values | Result |
|---|---|---|
| A choice to the canvas, in milliseconds | 20.5, 19.2, 20.5, 17.4, 17.6, 19.0, 18.2, 18.9, 18.1, 18.4 | Median 18.7 |
| The text over the soft shades, light theme | 5.86 to 6.69 to 1 | Over 4.5 to 1 |
| The text over the soft shades, dark theme | 4.61 to 4.77 to 1 | Over 4.5 to 1 |

No error and no violation of the policy of the page was recorded in the studio.

## What the sessions corrected

*   **The corners of a round box ran past it.** The curve of a short corner took its handles
    from the long side beside it, so each side ended in a spur. The handles now follow the
    length of their own stretch, and a test holds it.
*   **The tip of a round diamond was cut flat,** because its small curve was taken as a corner
    where the pen lifts. The pen now lifts only at a sharper turn.

## What was not checked

*   The handwriting on Windows and Linux, where another font of the list is drawn.
*   A PDF opened in a reader: a test writes one from a connector drawn by hand, and its
    handwriting falls back to Helvetica.
*   The frame rate of a scene with many hatched boxes.
