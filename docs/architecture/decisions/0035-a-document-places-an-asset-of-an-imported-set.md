---
title: "0035: A document places an asset of an imported set"
type: decision
area: architecture
number: 35
status: accepted
date: 2026-12-12
---

# 0035: A document places an asset of an imported set

Status: accepted on 2026-12-12 by an agent, under the owner's instruction to build the
whole roadmap and decide with experts
([the brief](../../project/briefs/2026-12-12-the-owner-asks-to-build-everything.md)), after
an independent review by an expert in language and file formats, who read the asset sets,
decision record 12, the schema, the plan and the renderer without a recommendation. It
amends [decision record 12](0012-an-import-resolves-to-an-official-library-compiled-into-the-compiler.md)
for asset sets. The owner may reverse it.

**Context.** The asset bank holds three sets, `lonely-chart/annotations`,
`lonely-chart/infrastructure` and `lonely-chart/shapes`, each a manifest and SVG files
checked by `make assets` ([the asset sets](../../reference/assets.md)). Build step 10 of
[design 10](../designs/10-the-studio.md) is the asset drawer, where an author searches the
bank and drags a drawing onto the canvas, and design 2, decision 3, lists "drag from the asset
drawer" in the first editor. No document could place an asset: the language had no key for
one, so the drawer had nothing to write.

**Problem.** How a document names a drawing of a set and places it in a view, how the
drawing reaches the player offline and with the same frame every time, and what stays safe
when a plan comes from someone else.

**Decision.**

1.  **A document imports the set, as it imports a library.** An entry of `imports` writes
    `assets: lonely-chart/<set>` with the `version` it was written for and an optional `as`;
    the alias is the last part of the name. The version is matched as a library's is: the
    same major number, and the same minor number while the major is 0.
2.  **An appearance of a canvas view draws an asset with `asset: <alias>.<identifier>`.** It
    is a box: `at`, `size`, `text`, `stroke`, `stroke-width` and `rotate` keep their meaning;
    the drawing replaces `shape`, decides what it fills, and has no `from`, `to` or
    `connector` (`LCL-S017`). It may show an entity or be a shape of its own.
3.  **The official sets are compiled into the compiler**, as the official libraries are, so
    an import reads no file and gives the same answer on the command line and in a browser.
4.  **The plan carries each drawing once, as paths.** A top-level `assets` lists every asset
    the appearances place, under the name they write, with its set, version, title, license
    and attribution, and its drawing: the `viewBox`, the width of its strokes, and paths of
    the absolute commands `M`, `L`, `C` and `Z` only, each filled or stroked. The compiler
    turns rectangles, ellipses, polygons and arcs into those commands.
5.  **The renderer draws paths and nothing else.** It refuses path data of another form,
    moves the coordinates into the box with the proportions kept, and colors every path with
    the stroke of the appearance or of the theme, filling the paths the drawing fills. No
    markup of a file and no address ever reaches a page.
6.  **Each import names one thing** (`LCL-S018`), a set that does not exist is `LCL-R060`, and
    a name its set does not hold is `LCL-R001` with the nearest one.

**Alternatives.**

*   **A new word of `shape`.** Refused: the words of `shape` are drawn by the renderer's own
    code, have no version, and `ellipse` would exist twice.
*   **A name without an import, such as `lonely-chart/shapes/cylinder`.** Refused: it pins no
    version, so the next breaking version of a set would change stories silently.
*   **A copy of the SVG in the story's folder, named by path.** Refused for the official
    sets: the story would stop receiving corrections, and the license would leave the
    manifest. It stays open for an author's own drawings, with the rule of decision record 31.
*   **The SVG markup in the plan, or a `data:` address in an `image`.** Refused: markup in a
    plan must be sanitized again by every player, and the color of the theme does not reach
    inside an image, so the bank could not follow the theme.

**Consequences.**

*   The compiler and its WebAssembly module grow with the bank, by the size of its SVG text
    (about 11 KB for 28 drawings); a large set such as `technology/` will need a second look.
*   `shapes.rectangle` and `shape: rectangle` draw much the same box. The drawer offers the
    sets; the inspector keeps `shape` for the boxes of the model.
*   An asset under CC BY 4.0 will need the player to show its attribution, which the plan
    already carries; none of the official sets holds one yet.
*   The PDF export draws the paths of an asset as it draws any path, its curves as curves.
*   A one-way door: the keys `assets` and `asset`, the form `alias.identifier`, and the rule
    that a drawing takes its color from `stroke` and the theme. Two-way: that the sets are
    compiled in, the exact form of `assets` in the plan until plan version 1, the place of a
    label under its drawing, and the default size of a box.

## History

| Date | Change |
|---|---|
| 2026-12-12 | Accepted, with fixtures 60 to 63. |
