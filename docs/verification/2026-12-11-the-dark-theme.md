---
title: "The dark theme: its contrast, a page that follows the system, and the size it adds"
type: record
area: verification
date: 2026-12-11
---

# The dark theme: its contrast, a page that follows the system, and the size it adds

**Date:** 2026-12-11.

**What was run:** a script that computes the contrast of WCAG 2.2 for every pair of both
themes, the test `packages/player/test/theme.test.ts` that computes them again from the
tokens and compares them with `libraries/themes/README.md`, `pnpm test`, `pnpm offline`, and
the player of `pnpm player` in Chrome, on the branch `feature/dark-theme`, cut from
`develop` at `a7e2ae8`.

**On what:** the tokens of `libraries/themes/light/` and `libraries/themes/dark/`; the OSI
Model; the owner's laptop, an Apple M3 Max, with its system set to a dark appearance;
Chrome 158.

**The result: every pair of the dark theme passes what it needs, the closest being the
border on the panel at 3.74:1 against 3:1 and the label a spotlight dims at 4.09:1 against
3:1 for large text. In Chrome, with the system dark, the page loaded the dark theme by
itself, and the OSI Model read clearly in it. Both themes add 2,222 bytes to the template
of the offline file, 456 with gzip.**

**What it does not cover:** Firefox, Safari and phones; a viewer's change of the system's
appearance while the page is open, which a test covers with a simulated media query but
which was not done by hand in a browser; the forced colors of Windows (high contrast), which
the page does not handle yet; and the opinion of a person with low vision.

## The contrast

The relative luminance and the ratio of WCAG 2.2, with each channel linear below 0.04045.
The label a spotlight dims is the text and the node each at half opacity over the canvas,
each channel the mean of the two colors rounded down.

| Pair | Light | Dark | Needs |
|---|---|---|---|
| `color.text.default` on `color.node.fill` | 15.93:1 | 11.85:1 | 4.5:1 |
| `color.text.default` on `color.canvas` | 14.71:1 | 14.63:1 | 4.5:1 |
| `color.text.default` on `color.panel` | 15.93:1 | 13.12:1 | 4.5:1 |
| `color.text.muted` on `color.canvas` | 6.05:1 | 7.97:1 | 4.5:1 |
| `color.text.muted` on `color.panel` | 6.55:1 | 7.15:1 | 4.5:1 |
| `color.node.stroke` on `color.canvas` | 7.24:1 | 7.00:1 | 3:1 |
| `color.focus` on `color.canvas` | 5.59:1 | 7.63:1 | 3:1 |
| `color.focus` on `color.panel` | 6.05:1 | 6.84:1 | 3:1 |
| `color.connector` on `color.canvas` | 6.05:1 | 7.97:1 | 3:1 |
| `color.text.on-accent` on `color.accent` | 6.05:1 | 7.90:1 | 4.5:1 |
| `color.accent` on `color.panel` | 6.05:1 | 6.84:1 | 3:1 |
| `color.border` on `color.panel` | 3.13:1 | 3.74:1 | 3:1 |
| A label a spotlight dims | 3.24:1 | 4.09:1 | 3:1 for large text |

The dark theme lowers the saturation of the accent, `#82aaf5` against `#1d5bd1` in the light
one, and writes dark text on it, `#0f1420`. A panel, `#1e222a`, is lighter than the canvas,
`#15181e`, so the controls stand apart without a shadow. A node, `#252a34`, differs from the
canvas by 1.24:1 only, so its stroke, at 7.00:1, is what shows its edge.

The light table gains three pairs it did not record: text, focus and accent on the panel.
Computing the dimmed label in the test showed that the README wrote its text as `#888c92`,
from a rounding to the nearest even number, where the mean rounded down is `#888c91`; the
ratio is 3.24:1 either way, and the README now writes `#888c91`.

## In Chrome

With the system set to a dark appearance, `matchMedia("(prefers-color-scheme: dark)")` was
true in the page, and the player of `pnpm player` loaded the OSI Model in the dark theme
with no other step. In the scene "Down the sender" at 2.6 seconds, seen on a screenshot:
the layers that the spotlight dims were readable, the named layer and the packet kept their
light blue focus stroke, the packet read `TCP | DATA`, the button **Play** showed dark text
on the light accent, and the slider and the list of speeds were drawn dark by the browser,
from `color-scheme: dark`.

## The size

| File | Before | After | With gzip, before | With gzip, after |
|---|---|---|---|---|
| `apps/cli/assets/offline-player.html` | 31,083 bytes | 33,305 bytes | 11,199 bytes | 11,655 bytes |

The difference is the second token file, the module `theme.ts` and the listener of the
media query.

## The tests

`pnpm test` passed with 59 tests, 7 more than before, of which these are new or changed:

*   `theme.test.ts`: both themes have the same 17 tokens; each theme has the 13 pairs of its
    README at the figure written, each passing what it needs; the preference chooses the
    theme and the page gets its tokens.
*   `renderer.test.ts`: the same frame drawn again in the dark theme keeps its elements and
    takes the dark fill, stroke, text, background and arrow.
*   `player.test.ts`: a theme change while the story plays keeps the position, the speed and
    the clock running.
*   `offline.test.ts`: with the media query matching, the page draws in the dark theme; when
    it stops matching, the variables, `color-scheme` and the canvas change to the light
    theme at once, and the player keeps its scenes.
