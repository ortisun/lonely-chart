---
title: "The color picker, the edges and the opacity of the style panel"
type: record
area: verification
date: 2026-12-15
---

# The color picker, the edges and the opacity of the style panel

**Date:** 2026-12-15.

**What was run:** the studio of the branch `feature/style-picker`, built with `pnpm studio`
into `lonely-chart` built for debugging, served by `lonely-chart serve --port 0` from a scratch
folder that held one document of four shapes, and driven in Google Chrome 159 without a window
through playwright-core 1.66, at 1600 by 960 pixels, in the light and the dark scheme of the
system. The machine was an Apple M3 Max with macOS 26.7.3. The same flows run in
`apps/studio/test/shell.test.tsx`, and the measures of contrast in
`apps/studio/test/colors.test.ts`.

**On what:** a canvas view with Idea (`fill="faint-blue" stroke="deep-blue"`), Draft
(`fill="pale-orange" stroke="deep-orange" opacity="40"`), the diamond Review?
(`fill="soft-yellow"`) and Plan (`fill="soft-teal" stroke="deep-teal" edges="sharp"`), joined
by three connectors, the second at `opacity="40"`.

**The result: the picker took a color with a letter and a shade with a digit, and each choice
was written into the file at once; the diamond of a canvas is drawn with round corners until
it writes `edges="sharp"`, and a thing at 40 is drawn faint and selected like any other. The
first run found that the keys did nothing in a browser, where the dialog holds the focus,
though the test passed: the test now presses them on the dialog, as a browser does.**

**What it does not cover:** the shades were measured against the canvas and the text of each
theme, not against a fill under a line. No screen reader was run. The drag of the thumb was
not recorded; the arrow keys were, in the test of the shell.

## The figures

### What each step wrote

| Step | The line of Review? afterwards | Seen on the canvas |
|---|---|---|
| Open | `fill="soft-yellow"` | A diamond with round corners, as Excalidraw draws one |
| The swatch of the stroke, then **S** | `stroke="orange"` | The grid with orange pressed, and the row Shades of orange |
| **5** | `stroke="deep-orange"` | The strongest of the five shades pressed; the outline of the diamond dark orange |
| **Sharp** in **Edges** | `stroke="deep-orange" edges="sharp"` | Sharp corners |

The first run closed the browser while the top bar said "Saving", and the file then held no
`edges`; a run that waited 2.5 seconds found it written. The studio saves a change after it is
drawn, as [the saving of the studio](../reference/studio.md) says.

### The contrast of the shades

The contrast of each shade against the canvas, for a line, and against the text of the theme,
for words on a background, the lowest and the highest of the eight hues:

| Shade | Line, light | Line, dark | Words, light | Words, dark |
|---|---|---|---|---|
| `faint-` | 1.1 | 1.5 to 1.8 | 13.5 to 13.8 | 8.3 to 9.5 |
| `pale-` | 1.3 to 1.4 | 2.1 to 3.1 | 10.3 to 10.9 | 4.7 to 6.9 |
| `soft-` | 2.2 to 2.5 | 3.1 to 3.2 | 5.9 to 6.7 | 4.6 to 4.8 |
| the hue | 3.9 to 4.8 | 6.2 to 13.4 | 3.1 to 3.8 | 1.1 to 2.3 |
| `deep-` | 6.4 to 7.3 | 8.6 to 13.9 | 2.0 to 2.3 | 1.1 to 1.7 |

So a stroke of `faint-`, `pale-` or `soft-` is under 3:1 in one theme at least, and a
background of the hue or `deep-` under 4.5:1 with the text: their tooltips say so. Every
shade a background takes first, `pale-`, keeps 4.5:1 with the text in both themes.

### The pictures

![The light theme: the picker open beside the style panel, orange pressed in the grid, the strongest of its shades pressed](../assets/studio/color-picker-light.jpg)

![The dark theme: the same picker, its shades drawn from the dark tokens](../assets/studio/color-picker-dark.jpg)

![Draft selected at an opacity of 40, drawn faint, with the slider at 40; Review? and Plan with sharp corners](../assets/studio/edges-and-opacity-light.jpg)

## How it was done

A script in the scratch folder opened `/studio/?path=document.lcl.xml`, clicked the middle of
the diamond, clicked the swatch after the quick swatches of **Stroke**, pressed `s` and `5`,
took a picture, then clicked **Sharp** and the middle of Draft. The file was read after each
run. The contrast is the ratio of WCAG 2.2 between the tokens of `libraries/themes/light` and
`libraries/themes/dark`, computed by the test of the colors and, for this table, by a script.

## What follows

The second wave of the request adds the drawn look of Excalidraw: a fill of hatching or
cross-hatching, the sloppiness of a line, and the family of the font
([the brief](../project/briefs/2026-12-14-the-owner-asks-for-the-style-menu-of-excalidraw.md)).
