---
title: "Assets on a canvas"
type: record
area: verification
date: 2026-12-12
---

# Assets on a canvas

**Date:** 2026-12-12.

**What was measured:** whether a document places drawings of an imported asset set
([decision record 35](../architecture/decisions/0035-a-document-places-an-asset-of-an-imported-set.md)):
that the compiler reads every drawing of every set into paths of `M`, `L`, `C` and `Z`, gives
the expected diagnostics for wrong imports and names, carries each drawing once in the plan,
and that the player and the PDF export draw them in both themes; and what the compiler's
WebAssembly module grows by.

**What was run:** the tests of `crates/lcl` (four of the module `assets`: every set reads,
the compiled files are the files of the folders, an arc becomes curves that end where it
ends, a colored or unknown element is refused; the fixtures 60 to 63 against their
`expected.json`; the examples of `LCL-S017`, `LCL-S018` and `LCL-R060` in the reference of
diagnostics; the schema of the plan), of `packages/renderer-svg` (the server of fixture 60
drawn as nine paths in the line color, its dots filled, its label under it, the padlock in
the accent color, path data of another form refused, and the PDF of the scene) and of
`packages/player` (the fixture of the section Assets). Then `lonely-chart build --html` on a
copy of fixture 60, played to its end in Chrome 158 by Playwright 1.58.0 at 1280 by 720
pixels, and the offline showroom built with `pnpm showroom`, its section Assets captured.

**On what:** fixture 60, `tests/fixtures/valid/60-asset-on-a-canvas/`, which imports
`lonely-chart/infrastructure` 0.1.0 and draws a user, a server and a padlock; the 28 drawings
of the three sets. An Apple M3 Max.

**The result:**

*   All 28 drawings read; the 49 arcs, 3 `S` curves, 11 `H` and 9 `V` of their files became
    `C` and `L`, and no plan holds another command.
*   Fixture 60 checks with no problem. Its plan is 8,081 bytes, of which the three drawings
    are 4,423, listed once each in the order first used: `infrastructure.user`,
    `infrastructure.server`, `infrastructure.lock`.
*   Fixtures 61 to 63 give exactly their expected diagnostics: `LCL-R060` with the fix
    `lonely-chart/infrastructure`, `LCL-R001` with `shapes.cylinder`, four `LCL-S017`, one
    `LCL-S018`, `LCL-R006` for version 0.2.0, and four `LCL-R001` that tell a set from a
    library and give the alias.
*   Played, the page drew the user and the server in the line color of each theme, their
    labels under them, the connector GET / between their boxes, and the padlock written
    `stroke: accent` in the accent color of each theme. The console stayed empty in both.
*   The PDF of the scene holds more than 20 cubic curves and the label Server as text.
*   The compiler's WebAssembly module grew from 919,555 to 994,833 bytes (75,278 more): the
    11,011 bytes of SVG text of the sets, and the reader of drawings and the conversion of
    arcs.

**What it means:** a story can draw a server as a server from the bank, offline, in the
colors of the theme, and the asset drawer of the studio has a key to write.

**What it does not show:** the drawer itself, an author's own set, a drawing in two colors,
a timing of the renderer with many assets, and a reading by a screen reader, which reads the
labels and not the drawing.

**Reproduce:** `cargo test -p lcl`, then `pnpm exec vitest run packages/renderer-svg
packages/player`; copy `tests/fixtures/valid/60-asset-on-a-canvas/document.lcl` into an empty
folder, run `lonely-chart build --html document.lcl`, open `document.html` and press Play.
