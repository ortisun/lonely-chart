---
title: "Product marks in their owner's color"
type: record
area: verification
date: 2026-12-12
---

# Product marks in their owner's color

**Date:** 2026-12-12.

**What was measured:** whether the first product mark of the asset bank, the official logo
of Apache Kafka, is the ASF's own drawing, unchanged. Also, whether the player, the studio's
drawer and the showroom draw it in its owner's color in both themes. Where that color fails
against the background, the mark should stand on a plate inside its box. Verification 1 and
Verification 2 of
[design 27](../architecture/designs/27-technology-icons-and-brand-marks.md) ask for this,
under [decision record 38](../architecture/decisions/0038-a-product-mark-is-drawn-as-its-owner-draws-it.md).

**What was run:**

*   The two scripts beside this note:
    *   `pdf_to_svg.py` wrote the paths of the ASF's `kafka.pdf` as SVG.
    *   `compare.py` compared that SVG, drawn by `rsvg-convert` 2.63.4 at 1200 by 600 pixels,
        with the ASF's own `kafka.png`.
*   The tests of `crates/lcl`, `crates/lcl-wasm`, `packages/renderer-svg`,
    `packages/player` and `apps/studio`.
*   `lonely-chart build` on a copy of fixture 100.
*   The offline showroom, built by `pnpm showroom` from the branch `feature/brand-marks`,
    cut from 0ea2879. It was served on 127.0.0.1 and captured in Chrome 158 in the light and
    the dark theme.

**On what:**

*   The files of [apache.org/logos](https://apache.org/logos/), read on 2026-12-12:
    `res/kafka/kafka.pdf`, `res/kafka/kafka.png` and `res/pulsar/pulsar.pdf`, with the sums
    in the first table below.
*   The ASF trademark policy and its FAQ.
*   Fixtures 100 and 101 of `tests/fixtures/`.
*   The light and dark themes of `libraries/themes/`.

**The result: the logo of Kafka in the set is the ASF's drawing with nothing changed. Drawn
from the SVG, it covers the same pixels as the ASF's PNG, with a mean difference of 0.027 of
255 and no pixel off by more than a quarter. The black of the mark has 15.05:1 against the
light canvas and 1.09:1 against the dark one. So the player puts it on a plate of the dark
theme's text color there, which gives 13.42:1, and keeps the plate inside the box. Apache
Pulsar is left out: its official logo is in two colors, and the ASF publishes no symbol
alone.**

**What it does not cover:**

*   No lawyer read the ASF's terms. The reading here is the project's own.
*   The trademark notice in the credits of a story and on export, which the ASF policy and
    the Apache License ask for, is Build step 8 of design 27 and is not built.
*   A mark on a filled group frame is measured against the view's background, not the frame.
*   No person who uses a screen reader heard the drawer or the showroom.

## The figures

The files read at the ASF, on 2026-12-12:

| File | What it holds | SHA-256 |
|---|---|---|
| `res/kafka/kafka.pdf` | One page of 90 by 45 points: six filled paths of one color, `#231F20` (0.137, 0.122, 0.125), with the nonzero rule. The first is the symbol and the five others are the letters of "kafka" | `6905190d5b81edb361897a44fa111332ff370adce1cd352f9934be04e2194d0b` |
| `res/kafka/kafka.png` | The same logo, 1200 by 600 pixels | `70002140766843e39dcb488fcac8f77dd4ba01cee3791f08395e07d6dd67ff60` |
| `res/pulsar/pulsar.pdf` | Seven filled paths in two colors: the symbol in `#188FFF` (0.094, 0.561, 1.0) and the word "PULSAR" in `#464E56` (0.275, 0.306, 0.337) | `02d246fba04ebf770dfdf39108350db399cdade6e91bbed1cb322893d43e573d` |

The folders `res/kafka/` and `res/pulsar/` offer `default.png`, `default_hr.png`, `<name>.pdf`,
`<name>.png` and `<name>_highres.png`, and nothing else. The ASF publishes no symbol without
the word for either project.

The logo of the set against the ASF's picture:

| Measure | Value |
|---|---|
| `libraries/assets/messaging/kafka.svg` | 5,737 bytes, SHA-256 `a19cef4e31fcd15f19f340275cb94a2e4b08ddb1f2a2274c120c0a29ae417c9e`, written again by `pdf_to_svg.py` byte for byte |
| Mean difference of coverage against `kafka.png`, 1200 by 600 pixels | 0.027 of 255 |
| Pixels whose coverage differs by more than a quarter | 0.000% |

The contrast of the mark's `#231F20` with what it stands on (WCAG 2.2; a mark needs 3:1,
success criterion 1.4.11):

| Theme | Behind the mark | Contrast | Plate | Contrast on the plate |
|---|---|---|---|---|
| Light | Canvas `#f6f6f3` | 15.05:1 | None | |
| Light | Drawer `#ffffff`, `#eef0f3` under the pointer | 16.30:1, 14.28:1 | None | |
| Light | A view with `background: "#1A1A1A"` | 1.07:1 | The canvas, `#f6f6f3` | 15.05:1 |
| Dark | Canvas `#15181e` | 1.09:1 | The text, `#e7e9ee` | 13.42:1 |
| Dark | Drawer `#2a2f38`, `#2a2f39` under the pointer | 1.21:1, 1.21:1 | The text, `#e7e9ee` | 13.42:1 |

What the tests check, each named in its file:

| Test | What it holds |
|---|---|
| `renderer.test.ts`, the mark of a product | The mark's paths are `#231F20` in both themes. The light theme draws no plate. The dark theme draws a plate of `#e7e9ee` inside the box of 200 by 100. The mark has the same path in both themes |
| `renderer.test.ts`, the background of its view | A view of `#1A1A1A` in the light theme gives the plate of the canvas color. In the spotlight the mark keeps its color, and a ring of the spotlight color shows it |
| Fixture 101 | `stroke: accent` and `stroke-width: 4` on the mark are `LCL-R061`. The same keys on a concept beside it are accepted |
| `drawer.test.ts`, `shell.test.tsx` | The drawer offers the mark with its owner and color. Its tile draws `#231F20`, and its tooltip names the owner |
| `showroom.test.ts` | The showroom shows the mark in `#231F20` and a concept in the theme's color. It refuses a manifest whose mark gives no color in the checked form |

## The pictures

Fixture 100 in the showroom, in the light theme: the mark is black on the canvas, with no
plate.

![A checkout drawn as a producer sends OrderPlaced to an Orders topic drawn in blue, beside the black Kafka logo, the symbol and the word kafka, on the pale canvas.](../assets/libraries/product-mark-light.png)

The same scene in the dark theme: the concepts follow the theme, and the black logo stands
on a light plate inside its box.

![The same scene on the dark canvas: the checkout and the topic in light lines, and the black Kafka logo on a rounded light plate.](../assets/libraries/product-mark-dark.png)

The section Assets of the showroom, in the dark theme. The concepts are drawn in the theme's
text color through a mask, and the mark is drawn on its plate, with its owner named under
it.

![Eight tiles of lonely-chart/messaging on a dark page: consumer, event, partition, producer, queue, stream and topic in light lines, and kafka on a light plate with the caption A mark of The Apache Software Foundation.](../assets/libraries/messaging-dark.png)

## How it was done

1.  Read the folders `https://apache.org/logos/res/kafka/` and `.../pulsar/`, and download
    `kafka.pdf`, `kafka.png` and `pulsar.pdf` into a scratch folder.
2.  List the paths of each PDF with PyMuPDF (`page.get_drawings()`): their kind, fill rule,
    color and box.
3.  Run `uv run --with pymupdf python pdf_to_svg.py kafka.pdf "Apache Kafka" kafka.svg`.
    The script writes each subpath as `M`, `L`, `C` and `Z` in the PDF's own coordinates,
    rounded to a thousandth of a point. It keeps the page as the `viewBox` and fills in
    `currentColor`. It refuses an even-odd fill and any command but a line and a cubic curve.
4.  Replace `currentColor` with `#231F20`, draw the file at 1200 by 600 pixels with
    `rsvg-convert`, and run `uv run --with pillow python compare.py kafka.png ours.png`.
5.  Compute each contrast with the WCAG 2.2 formula, from the tokens of
    `libraries/themes/light/tokens.json` and `libraries/themes/dark/tokens.json`.
6.  Run `pnpm showroom`, serve the folder with `python3 -m http.server`, open
    `showroom.html?theme=light#assets` and `?theme=dark#assets`, and capture the tile of
    fixture 100 and the set `messaging`.

## What follows

*   [Decision record 38](../architecture/decisions/0038-a-product-mark-is-drawn-as-its-owner-draws-it.md)
    states the rule. [Design 27](../architecture/designs/27-technology-icons-and-brand-marks.md),
    section 7, records what the build changed from the plan. That includes the official logo
    in place of the symbol of Simple Icons, and Pulsar left out.
*   [The asset sets](../reference/assets.md), [the plan](../reference/plan.md),
    [the diagnostics](../reference/diagnostics.md) and
    [Place an asset on a canvas](../guide/language/place-an-asset.md) state the figures and
    the rule.
*   Before the `ai` set takes a mark, its owner's files and rules are read the same way, and a
    mark enters only as its owner publishes it.
