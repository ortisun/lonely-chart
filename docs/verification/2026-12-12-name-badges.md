---
title: "The name badges of 3,537 products"
type: record
area: verification
date: 2026-12-12
---

# The name badges of 3,537 products

**Date:** 2026-12-12.

**What was measured:**

*   Whether the 3,537 badges of `lonely-chart/badges` pass `make assets` and draw as
    [decision record 41](../architecture/decisions/0041-a-product-without-a-licensed-logo-is-named-by-a-badge.md)
    says: the name in white or black, whichever reads on the color, and an outline where the
    color would not stand out from the canvas.
*   What they cost: the size of the compiler's WebAssembly module, against the budget that
    [decision record 40](../architecture/decisions/0040-the-technology-icons-are-tablers-compiled-into-the-compiler.md)
    keeps; the time to compile; the showroom; and the studio's asset drawer.

**What was run:**

*   `tools/import_badges.py` on the package `simple-icons` 16.40.0, then `make assets`, the
    tests of `crates/lcl`, `crates/lcl-wasm`, `apps/cli`, `packages/visual-runtime`,
    `packages/renderer-svg`, `packages/player` and `apps/studio`, and
    `tools/test_import_badges.py`.
*   A script that computed, by the formula of WCAG 2.2, the contrast of every badge's color
    with white, with black and with the canvas of each theme.
*   `pnpm studio` and `pnpm showroom` on the branch `feature/name-badges`, cut from
    `develop` at 63e862b, and the module of `develop` for comparison.
*   `lonely-chart validate`, built for release, 15 times on each of four fixtures, on an
    Apple computer with macOS 25.6.
*   The player, the showroom and the studio in headless Chrome, served on 127.0.0.1, at
    1,280 pixels wide.

**On what:**

*   The data file `data/simple-icons.json` of Simple Icons 16.40.0, whose sha256 is
    `be4d99b111f7d012e481b571b9b37ac45077b20a5853e5b20f11c6294482a63f`, in the tarball of
    npm whose sha256 is
    `c7293ec016844f821821714be22baf8e081a70f90fb39dab03913dd7850ee2b6`.
*   Fixtures 01, 60, 102 and 103 of `tests/fixtures/valid/`, and fixture 104 of
    `tests/fixtures/invalid/`.

**The result: the 3,537 badges pass every check. Every name reads on its color, with
4.58:1 at the least and 7.6:1 at the median. The badges add 54 KB in gzip to the compiler's
module, from 495 KB to 549 KB, which leaves 24 KB of the budget of about 200 KB. A document
that imports them compiles in 37 ms on the command line, 34 ms more than a small one. The
drawer opens in 110 to 130 ms with 156 tiles, and finds the badges of `apache` in 34 ms.**

**What it does not cover:**

*   No lawyer read the reasoning on nominative use. It is the project's own, from the
    practice of shields.io and of the documentation of cloud providers.
*   The module was measured on one platform; its bytes differ on another.
*   No person who uses a screen reader heard a badge in the drawer or on the canvas.
*   The licensed logos, the third step of
    [the brief](../project/briefs/2026-12-12-the-owner-asks-for-a-thousand-icons-and-logos.md),
    are not built.

## The figures

### The set

| What | Badges |
|---|---|
| From Simple Icons 16.40.0, with its color | 3,477 |
| Added by the project, without a color | 60 |
| **Total** | **3,537** |
| Products whose name another one has, named by the words of their slug | 7 |

`make assets`, with the three pages that list sets, gives:

```text
Checked 6 asset sets with 5003 assets: no problems.
```

The manifest is 210,569 bytes, 53,216 in gzip. It holds no file.

### The contrast of the names and the badges

| What | Value |
|---|---|
| Badges whose name is white | 1,654 |
| Badges whose name is black | 1,823 |
| The lowest contrast of a name with its color | 4.58:1 |
| The median contrast of a name with its color | 7.6:1 |
| Badges outlined on the light canvas, `#F6F6F3`, under 3:1 | 1,108 |
| Badges outlined on the dark canvas, `#15181E`, under 3:1 | 1,203 |
| Badges outlined in both themes | 0 |

The lowest contrast is a property of the formula: for any color, either white or black has
4.58:1 or more, so every name reaches the 4.5:1 of WCAG 1.4.3. A test of
`packages/visual-runtime` checks it on every color of the manifest. No badge needs an outline
in both themes: a color too light for the light canvas stands out on the dark one.

### The compiler's module

The module `apps/cli/assets/studio/lcl_wasm.wasm`, in bytes:

| Build | Raw | gzip -9 | brotli -q 11 |
|---|---|---|---|
| `develop` at 63e862b | 2,031,877 | 494,953 | 383,114 |
| With the badges | 2,246,864 | 549,309 | 426,673 |

The growth is 54,356 bytes in gzip, about the size of the manifest. With the icons' 122 KB,
the asset sets have added 176 KB of the budget of about 200 KB.

### The time to compile

`lonely-chart validate`, built for release, the median of 15 runs:

| Fixture | Imports | Time |
|---|---|---|
| 01-minimal | Nothing | 3.5 ms |
| 60-asset-on-a-canvas | `lonely-chart/infrastructure` | 3.9 ms |
| 102-technology-icons | `lonely-chart/icons` | 63.0 ms |
| 103-name-badges | `lonely-chart/badges` | 37.4 ms |

The compiler reads a set the first time a document asks for it, so the badges cost a
document that does not import them nothing. Reading the manifest of 3,537 entries takes about
34 ms, once a process.

### The showroom and the drawer

| What | Value |
|---|---|
| `showroom.html` | 14,613,574 bytes |
| Badges in its section "badges" | 3,537 |
| Tiles the drawer shows when it opens, of 5,003 drawings | 156 |
| From a press on **Assets** to the tiles drawn, three runs | 110, 121 and 130 ms |
| From typing `postgres` to the tiles drawn | 34 ms |

Without the sample of 60 drawings for a set of more than 200, the drawer would draw 5,003
tiles when it opens; with it, it draws the 96 drawings of the four small sets and 60 of each
large one, and a word finds any of the others.

## The pictures

Fixture 103 played in the light theme: Python, PostgreSQL and Apache Kafka on their colors,
with the name in white, and AWS, without a color, as a box of the theme.

![An orders service drawn as the blue badge of Python, with an arrow INSERT to the blue badge of PostgreSQL and an arrow OrderPlaced to the near-black badge of Apache Kafka, and the white badge of AWS, outlined, labeled The cloud it runs in.](../assets/libraries/badges-canvas-light.jpg)

The same canvas in the dark theme: Kafka's near-black has less than 3:1 against the canvas,
so its badge takes an outline of the theme's line.

![The same four badges on a dark canvas: Kafka's black badge has a light outline, and AWS is a dark box with a light outline.](../assets/libraries/badges-canvas-dark.jpg)

The section "badges" of the showroom, in the light theme: the badges of Amazon, without a
color, are outlined boxes of the theme.

![Rows of pills, each a product's name on its color, from A-Frame to AutoCannon, with Amazon, Amazon API Gateway and the other services of Amazon as white pills with a dark outline.](../assets/libraries/badges-showroom-light.jpg)

The same section in the dark theme.

![The same rows of pills on a dark page, the dark ones outlined in light.](../assets/libraries/badges-showroom-dark.jpg)

The studio's drawer after typing `apache`: the badges of Apache, each its name on its color
at the drawer's size, the dark ones outlined.

![The asset drawer in the dark theme with the word apache in its search, showing the badges of Apache, Apache Airflow, Apache Ant, Apache Arrow and more.](../assets/libraries/badges-drawer-search.jpg)

## How it was done

1.  Download `simple-icons` 16.40.0 from npm into a scratch folder, and check the tarball
    against the integrity npm records.
2.  Run `uv run --with ruamel.yaml python tools/import_badges.py <package> --version
    16.40.0`, then `make assets`.
3.  Compute the contrasts with a script over the colors of the manifest and the canvas
    tokens of `libraries/themes/`.
4.  Build the module with `pnpm studio`, and compress it and the module of `develop` with
    `gzip -9` and `brotli -q 11`.
5.  Time `lonely-chart validate` with a script that runs it 15 times and keeps the median.
6.  Serve the player and the showroom with `python3 -m http.server`, and the studio with
    `lonely-chart serve`, and capture them in headless Chrome over its debugging protocol.
    In the studio, read `performance.now()` around a press on **Assets** until the tiles
    are drawn, and around a word typed in its search.

## What follows

*   [Decision record 41](../architecture/decisions/0041-a-product-without-a-licensed-logo-is-named-by-a-badge.md)
    states what a badge is and why it needs no license.
*   [The asset sets](../reference/assets.md), [the badge catalog](../reference/badge-catalog.md)
    and [Place an asset on a canvas](../guide/language/place-an-asset.md) state the figures
    and link here.
*   The licensed logos follow, counted against the 24 KB in gzip left of the budget; past it,
    a set moves to a bundle.
