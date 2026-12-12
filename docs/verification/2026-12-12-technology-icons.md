---
title: "A thousand technology icons, and the licenses of logos"
type: record
area: verification
date: 2026-12-12
---

# A thousand technology icons, and the licenses of logos

**Date:** 2026-12-12.

**What was measured:**

*   Which logos and icons of the two open catalogs may enter the repository under
    [decision record 9](../architecture/decisions/0009-the-product-is-open-source-under-the-mit-license.md).
*   Whether the 1,430 icons of Tabler imported as `lonely-chart/icons` pass `make assets`
    and draw as Tabler draws them.
*   What they cost: the size of the compiler's WebAssembly module, against the budget of
    Question 1 of [design 27](../architecture/designs/27-technology-icons-and-brand-marks.md)
    (its Verification 4); the time to compile; the showroom; and the studio's asset drawer.

**What was run:**

*   A script that read the license field of every icon of Simple Icons 16.40.0, from its
    `data/simple-icons.json`.
*   `tools/import_tabler_icons.py` on the package `@tabler/icons` 3.57.0, then
    `make assets`, the tests of `crates/lcl`, `crates/lcl-wasm`, `apps/cli`,
    `packages/player` and `apps/studio`, and `tools/test_import_tabler_icons.py`.
*   `pnpm studio`, `pnpm offline` and `pnpm showroom`, on the branch
    `feature/technology-icons`, cut from `develop` at f2df4bd, and the same builds of
    `develop` for comparison.
*   `lonely-chart validate`, 30 times on each of three fixtures, after 3 runs to warm up,
    on an Apple computer with macOS 25.6.
*   The showroom and the studio in Chrome, served on 127.0.0.1, at 1,440 by 723 pixels.

**On what:**

*   The tarball `icons-3.57.0.tgz` of npm, whose sha512 matches the integrity npm records,
    and whose sha256 is `2f8ece2bc721a92e5211f614dd1f14aed18e54627a0f285efc98ed2971b23d0f`.
*   Simple Icons 16.40.0, as npm serves it.
*   Fixtures 01, 60 and 102 of `tests/fixtures/valid/`.

**The result: 116 of the 3,477 logos of Simple Icons carry a license the project allows,
and Tabler gives 1,430 technology icons under MIT. The icons pass every check and add 122 KB
in gzip to the compiler's module, from 337 KB to 459 KB, under the budget of about 200 KB.
The showroom loads in 941 ms where it loaded in 806 ms, and the drawer opens 1,439
drawings in one task of 64 ms. A document that imports the icons compiles in 63 ms on the
command line, 57 ms more than one with a small set.**

**What it does not cover:**

*   No lawyer read the licenses. The reading here is the project's own.
*   The module was measured on one platform; its bytes differ on another.
*   No person who uses a screen reader heard the titles of the icons.
*   The name badges and the licensed logos, the next two steps of
    [the brief](../project/briefs/2026-12-12-the-owner-asks-for-a-thousand-icons-and-logos.md),
    are not built.

## The figures

### The licenses of Simple Icons 16.40.0

Of 3,477 icons, these carry a license field:

| License | Icons | Allowed by decision record 9 |
|---|---|---|
| Apache-2.0 | 49 | Yes |
| MIT | 30 | Yes |
| CC-BY-4.0 | 19 | Yes, with the attribution |
| CC0-1.0 | 12 | Yes |
| BSD-3-Clause | 5 | Yes |
| Unlicense | 1 | Yes |
| CC-BY-SA, every version | 44 | No: share-alike |
| The owner's own terms | 23 | No |
| GPL and AGPL | 18 | No |
| Non-commercial or no-derivatives | 13 | No |
| MPL-2.0 | 7 | Not before a license review |
| CC-BY-3.0 and CC-BY-2.5 | 5 | No: decision record 9 names CC BY 4.0 |

The other icons carry no license field. Simple Icons says in its disclaimer that such an
icon is not under CC0 for that: the logo stays its owner's. Of the 116 allowed, 37 are of the
Apache Software Foundation, whose logos come from its own files, since Simple Icons crops
them ([the note on product marks](2026-12-12-product-marks.md)). The guidelines of the other
79 were read the same day: 47 allow the logo, 25 allow it with conditions, such as an
attribution or a trademark notice, 4 refuse a logo in one color (Bootstrap, GNU Bash, NixOS,
Solidity) and 3 are unclear (Vega, Vivaldi, Vuetify).

### The icons of Tabler Icons 3.57.0

| Category of Tabler | Icons taken |
|---|---|
| System | 737 |
| Devices | 392 |
| Development | 74 |
| Database | 65 |
| Computers | 44 |
| Charts | 40 |
| Document, the files of a type and of code only | 27 |
| Electrical | 23 |
| Version control | 20 |
| Logic | 8 |
| **Total** | **1,430** |
| Brand, not taken | 388 |

Every file holds only `path` elements, in the commands `M`, `a`, `v`, `h`, `l`, `c`, `H`,
`z`, `m`, `s`, `q` and `t`, which the compiler's reader turns into `M`, `L`, `C` and `Z`.
Every name is an identifier of a set, and none holds the word `brand`. `make assets` gives:

```text
Checked 5 asset sets with 1466 assets: no problems.
```

### The compiler's module

The module `apps/cli/assets/studio/lcl_wasm.wasm`, in bytes:

| Build | Raw | gzip -9 | brotli -q 11 |
|---|---|---|---|
| `develop` at f2df4bd | 1,028,710 | 337,203 | 262,996 |
| With the icons, the whole manifest compiled in | 2,200,870 | 530,016 | 412,228 |
| With the icons, the manifest without `sha256`, `source` and `author` | 1,931,510 | 458,973 | 356,107 |

The manifest of the icons is 545,045 bytes, 113,416 in gzip, more than its 1,430 drawings,
which are 581,289 bytes and 74,954 in gzip: a checksum of 64 hexadecimal digits does not
compress. Leaving out the three keys only `make assets` reads saves 71 KB in gzip. The
growth that remains is 121,770 bytes in gzip, under the budget of about 200 KB.

An editable offline file of fixture 102 is 3,128,605 bytes, 836,455 in gzip, since it carries
the module in base 64. Written with `--play-only` it carries no compiler and is 574,626 bytes.

### The time to compile

`lonely-chart validate`, the median of 30 runs:

| Fixture | Imports | All sets read at once | Each set read when asked for |
|---|---|---|---|
| 01-minimal | Nothing | 4.6 ms | 4.4 ms |
| 60-asset-on-a-canvas | `lonely-chart/infrastructure` | 35.1 ms | 6.1 ms |
| 102-technology-icons | `lonely-chart/icons` | 68.0 ms | 63.0 ms |

The compiler first read every official set when a document imported any, so the icons
slowed every document with an asset. It now reads a set the first time a document asks for
it. Reading the 1,430 drawings takes about 57 ms, once a process; the studio's worker pays
it once a session. In a debug build it takes about 3 s, so the fuzz test of `crates/lcl`,
whose budget is 2 s a document, reads the official sets before its clock starts.

### The showroom and the drawer

| What | Without the icons | With the icons |
|---|---|---|
| `showroom.html` | 14,443,150 bytes | 15,720,548 bytes |
| Load of the showroom, median of three warm loads | 806 ms | 941 ms |
| Tiles of the section Assets | 36 | 1,466 |
| Drawings the drawer offers | 36 | 1,466 |
| The longest task when the drawer opens, with 1,439 drawings | Not measured | 64 ms |
| The longest task while typing `database` in its search, with 1,439 drawings | Not measured | None over 50 ms |

The drawer was timed before the 27 files of the category Document entered, with 1,439
drawings. The showroom was timed with 1,403 icons, the same way. The showroom carries each icon once, as the text of its SVG. Most of its bytes are the fonts
of MathJax, which were there before.

## The pictures

Fixture 102 played in the light theme: four icons of the set, the gateway in the accent
color of its `stroke`, the others in the theme's line color, with lines of the width of the
boxes.

![A phone, the letters API in blue, a server of two rounded racks and a database cylinder, left to right, joined by arrows labeled HTTPS and INSERT, each named under its drawing.](../assets/libraries/technology-icons-light.jpg)

The files of a type and of code in the section Assets of the showroom, in the light theme.

![Twenty-eight tiles: three files of code with braces, then a page with the letters of each type, BMP, CSS, CSV, DOC, DOCX, HTML, JPG, JS, JSX, PDF, PHP, PNG, PPT, RS, SQL, SVG, TS, TSX, TXT, VUE, XLS, XML and ZIP, each with its identifier, such as icons.file-type-ts, then two filters.](../assets/libraries/icons-files-light.jpg)

The databases in the dark theme: the icons follow the theme's text color.

![Rows of tiles on a dark page: a database cylinder alone, then cylinders with a bolt, a cancel sign, a check, code brackets, a cog, a dollar, an arrow down, a pencil, an exclamation mark, an export arrow, a heart, an import arrow, a leak and a minus.](../assets/libraries/icons-databases-dark.jpg)

The studio's drawer after typing `database`: the icon Database first, then the icons named
by the word, before those only tagged with it.

![The asset drawer with the word database in its search, and the set lonely-chart/icons 0.1.0 showing Database, Database bolt, Database cancel, Database check, Database code, Database cog, Database dollar, Database down and Database edit.](../assets/libraries/icons-drawer-search.jpg)

## How it was done

1.  Download `simple-icons` 16.40.0 and `@tabler/icons` 3.57.0 from npm into a scratch
    folder, and check each tarball against the integrity npm records.
2.  Count the license fields of `simple-icons.json`, and the categories of Tabler's
    `icons.json`.
3.  Run `uv run --with ruamel.yaml python tools/import_tabler_icons.py <package> --version
    3.57.0`, then `make assets`.
4.  Build the module with `pnpm studio`, and compress it and the module of `develop` with
    `gzip -9` and `brotli -q 11`.
5.  Time `lonely-chart validate` with a script that runs it 33 times and keeps the median of
    the last 30.
6.  Build the showroom with and without the folder `libraries/assets/icons`, serve both with
    `python3 -m http.server`, and read `loadEventEnd` of three loads each.
7.  Open the drawer of the studio, served by `lonely-chart serve`, with a
    `PerformanceObserver` of long tasks, and type `database` in its search.

## What follows

*   [Decision record 39](../architecture/decisions/0039-the-technology-icons-are-tablers-compiled-into-the-compiler.md)
    states the source, the way the set ships and the budget.
*   [The asset sets](../reference/assets.md), [the icon catalog](../reference/icon-catalog.md)
    and [Place an asset on a canvas](../guide/language/place-an-asset.md) state the figures
    and link here.
*   The name badges and the licensed logos follow, counted against the 78 KB in gzip left
    of the budget.
