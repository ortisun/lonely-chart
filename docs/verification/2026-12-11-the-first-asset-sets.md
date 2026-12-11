---
title: "The first asset sets: shapes and annotations, drawn in both themes and checked"
type: record
area: verification
date: 2026-12-11
---

# The first asset sets: shapes and annotations, drawn in both themes and checked

**Date:** 2026-12-11.

**What was run:** `tools/check_content.py` on `libraries/assets/`, its tests in
`tools/test_check_content.py`, and a page that drew every asset of both sets in the colors
of the light and the dark theme, opened in Chrome, on the branch `feature/asset-sets`, cut
from `develop` at `5cda407`.

**On what:** the sets `lonely-chart/shapes` 0.1.0, with 11 shapes, and
`lonely-chart/annotations` 0.1.0, with 9 annotations, all drawn for the project as SVG; the
tokens of `libraries/themes/light/` and `libraries/themes/dark/`; the owner's laptop, an
Apple M3 Max; Chrome 158.

**The result: both sets pass the check, with 20 assets and no problem, and the 25 tests of
the check pass, one for each problem it reports. Every asset read clearly in both themes
once the ring was redrawn: its first drawing let its two ends overlap into a thick blot,
which only looking at it showed.**

**What it does not cover:** an asset placed in a story, which the language cannot do yet;
Firefox and Safari; sizes other than the preview's, about 84 by 64 pixels; and the opinion
of an author who searches the sets, which waits for the asset drawer of milestone 2.

## The check

```text
$ uv run --with ruamel.yaml==0.19.1 python tools/check_content.py --reference docs/reference/assets.md
Checked 2 asset sets with 20 assets: no problems.
```

The tests write a set in a temporary folder and break one rule each: a file without an
entry, an entry without a file, a checksum that differs, three licenses that decision record
9 refuses (`CC-BY-SA-4.0`, `CC-BY-NC-4.0`, `GPL-3.0-only`), an asset under CC BY 4.0 without
its source, author and attribution, a set named after another folder, an unknown key, two
assets with one id, a version that is not semantic, a `script` element, an `onclick`
attribute, an `href` to a tracking address, a written color, an entity declaration, a
missing `viewBox`, a file that is not XML, a file of 20,204 bytes, and a reference page that
misses a row, has one too many or names another version. Each gives the one message the
reference lists, and the real sets give none.

A license that is refused is reported once: the first run of the tests showed that it also
asked for a `source` and an `author`, which says nothing useful about a license that cannot
enter at all.

## In both themes

Each asset was drawn with `color` set to a token of the theme, on its canvas: the shapes in
`color.node.stroke`, the annotations in `color.focus`, the color the player uses to point at
something. The page is not part of the repository; it existed to look at the assets.

| Colors | Light | Dark | Needs |
|---|---|---|---|
| `color.node.stroke` on `color.canvas` | `#4a5263` on `#f6f6f3`, 7.24:1 | `#9aa3b3` on `#15181e`, 7.00:1 | 3:1 for a shape a person must see |
| `color.focus` on `color.canvas` | `#1d5bd1` on `#f6f6f3`, 5.59:1 | `#82aaf5` on `#15181e`, 7.63:1 | 3:1 |

Seen on the screenshot: the shapes kept a thin, even line at every size, because of
`vector-effect="non-scaling-stroke"`; the cylinder's front rim and the page's folded corner
were distinct; the block arrows were closed outlines; the annotations' round ends and the
wavy underline read as drawn by hand. The ring's first path ended on top of its start, so
the stroke was drawn twice over about 30 units and looked like a blot. It now ends 10 units
below its start, and reads as a loop drawn in one motion.

## What the sets hold

| Set | Assets |
|---|---|
| `lonely-chart/shapes` 0.1.0 | rectangle, rounded-rectangle, ellipse, diamond, triangle, hexagon, parallelogram, cylinder, page, arrow-right, arrow-left-right |
| `lonely-chart/annotations` 0.1.0 | callout-rounded, callout-square, brace, bracket, ring, underline, arrow-curved, check, cross |

The largest file, the cylinder, is 338 bytes. Every file is under CC0 1.0 and carries no color of its own.
