---
title: "Excalidraw libraries: eight drawings import into a set of 5,573 bytes in 6 ms, a library at the limits of 500 items and 20,000 elements in 390 ms, and every hostile file is refused"
type: record
area: verification
date: 2026-12-12
---

# Excalidraw libraries: eight drawings import into a set of 5,573 bytes in 6 ms, a library at the limits of 500 items and 20,000 elements in 390 ms, and every hostile file is refused

**Date:** 2026-12-12.

**What was run:** `tools/import_excalidrawlib.py` on the branch
`feature/excalidraw-library`, called from Python 3.14.3 through `import_library`, timed with
`time.perf_counter` around the whole import, the check of the set included; the tests of
`tools/test_import_excalidrawlib.py`; the showroom in Chrome through `pnpm player`.

**On what:** the libraries of `tests/conformance/excalidraw-library/`: `every-case`, ten
items of every case of [design 24](../architecture/designs/24-excalidraw-libraries.md) in
10,701 bytes, and the same elements in version 1, 8,444 bytes; `infrastructure`, eight
drawings made for the project in 20,210 bytes. Generated files at the limits. The owner's
laptop, an Apple M3 Max, on macOS 26.7.

## The cost

| Library | Items | Time | What it wrote |
|---|---|---|---|
| `infrastructure.excalidrawlib` | 8 | 5.9 ms | 8 SVG files of 409 to 1,077 bytes, 5,573 in all |
| `every-case.excalidrawlib` | 10 | 18.2 ms | 9 SVG files; "Picture" refused, as meant |
| 500 items of 40 rectangles, 1,371,947 bytes | 500 | 390 ms | 500 SVG files |
| One item of 4 free drawings of 5,000 points each | 1 | 1,087 ms | Refused: its SVG would have 45,450 bytes |
| A nesting of 100,000 brackets | | 3 ms | Refused: nested deeper than 32 levels |

The simplification of a free drawing is the slowest step, about 1 second for the 20,000
points an item may hold. A file of 4 MiB holds about 500,000 points at most, so the worst
library costs some 25 seconds, once, on a maintainer's machine; nothing in the product runs
the importer.

## The tests

`uv run --with pytest --with ruamel.yaml python -m pytest tools/test_import_excalidrawlib.py`
passes its 39 tests:

*   `every-case` gives, byte for byte, the set kept beside it, and that set passes
    `tools/check_content.py`;
*   version 1 gives the drawings of version 2; two imports give the same bytes;
*   11 broken or hostile files are each refused whole with their message, and nothing is
    written: not UTF-8, not JSON, a wrong `type` or `version`, a key twice, `NaN`, no item,
    a nesting of 40, a string over 64 KiB, 501 items, 21,000 elements; also a file of 4 MiB
    and one byte, and a symbolic link;
*   9 items past a limit or with nothing to draw are refused and the others kept;
    `--strict` writes nothing;
*   a stroke color written as markup, a link to `javascript:`, `customData` and a name
    written as HTML reach no SVG: the words `script`, `javascript`, `alert` and `onload` are
    in none, and a link is counted, never quoted;
*   names such as `../../etc/passwd`, `CON`, `42`, an empty name and one with a character
    that reverses text become `etc-passwd`, `con-asset`, `item-42`, `item-5` and
    `unicode-evil`;
*   a folder that exists, a license outside the policy, a library from outside without its
    source, and a tag that is not lowercase are refused before anything is read;
*   `libraries/assets/infrastructure/` is the import of `infrastructure.excalidrawlib`, byte
    for byte.

## The drawings

The eight assets of `lonely-chart/infrastructure`, drawn by Chrome from their files in the
light theme:

![The eight assets of lonely-chart/infrastructure in the light theme: cable, cloud, computer, container, lock, queue, server and user, each a clean outline in one color in a pale square with its id below.](../assets/libraries/infrastructure-light.png)

The same drawings in the dark theme were checked on a sheet beside these, every one in the
theme's light stroke; the pale fill of the diamond of `every-case` stays visible in both. In
the showroom, the section Assets counts 28 assets and shows the new set beside `shapes`:

![The section Assets of the showroom in the light theme: the set infrastructure, eight tiles in a row with cable, cloud, computer, container, lock, queue, server and user, above the set shapes.](../assets/libraries/infrastructure-in-the-showroom.jpg)

## What it does not cover

*   **A library from the Excalidraw community.** None was downloaded: the drawings are the
    project's own, under `CC0-1.0`. A real library may use a case the fixture does not, which
    the importer would draw or report.
*   **Placing an asset in a document,** which the language does not do yet.
*   **Windows.** The ids are checked against its reserved names, but the import was not run
    there.
