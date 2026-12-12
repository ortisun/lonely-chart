---
title: "Design 24: Excalidraw libraries"
type: design
area: architecture
number: 24
status: built
date: 2026-12-12
summary: "An Excalidraw library imports as a new asset set through a maintainer tool: each item drawn clean in the theme's color, what an asset cannot hold dropped and reported, limits on every count."
---

# Design 24: Excalidraw libraries

*   **Status:** Drafted and built on 2026-12-12, in Build steps 1 to 5.
*   **What works:** `tools/import_excalidrawlib.py` turns an Excalidraw library of version 1
    or 2 into a new folder of `libraries/assets/`: one SVG for each item that
    `tools/check_content.py` accepts, the manifest, and a README whose table says what the
    import changed. The set `lonely-chart/infrastructure` is the import of a library drawn
    for the project, and a test imports it again and compares the bytes.
*   **Owner's request:** milestone 3 of [the roadmap](../../project/roadmap.md#milestone-3-diagrams-come-in-packages-go-out):
    "An `.excalidrawlib` file imports as an asset set." The decisions below were taken with
    two independent expert reviews, one of software architecture and file formats and one
    of application security and the visual design of icon sets, under
    [the owner's instruction](../../project/briefs/2026-12-12-the-owner-asks-to-build-everything.md).
*   **The page for a user:** [Import an Excalidraw library](../../guide/libraries/import-an-excalidraw-library.md).
*   **The decision:** [decision record 30](../decisions/0030-an-excalidraw-library-is-imported-by-a-maintainer-tool.md).

## 1. Goals

*   **A library someone drew in Excalidraw becomes assets the product can place,** under
    the rules every set already follows ([the asset sets](../../reference/assets.md)): shapes
    only, the theme's color, a license recorded for each asset.
*   **The import says what it changed.** An SVG of a set cannot hold text, colors or the
    hand-drawn wobble, so the result differs from the library; the maintainer reads each
    difference before committing the set.
*   **A hostile file cannot reach further than a refusal.** A library comes from people the
    project does not control (rule 5 of [the architecture](../architecture.md#the-rules)).
*   **The same file gives the same bytes,** so a set can be rebuilt from its library and
    checked.

Not a goal: placing an asset in a document, which the language does not do yet; editing
Excalidraw drawings, which the hosted adapter of milestone 7 will do; importing a library
into the studio, which waits for the asset drawer.

## 2. Decisions

*   **Decision 1. A maintainer tool in Python, beside the check.** The importer is
    `tools/import_excalidrawlib.py`. Today's user is a maintainer adding an official set,
    and the rules of a set already live in `tools/check_content.py`, which the importer
    calls, so what it writes passes `make assets` by construction. A command of
    `lonely-chart` would write a folder nothing in the product reads, which the rule against
    commands that do nothing forbids. The conversion is pure, bytes in and text out, so it
    can move to `crates/lcl-package` when the asset drawer needs it in the browser, with the
    same fixtures.
*   **Decision 2. A new set for each import.** It writes `libraries/assets/<folder>/` with
    its manifest, README and SVG files, and refuses a folder that exists. Adding to a set
    mixes the origins of its assets and raises its version by hand; that is left to a person
    with `add-an-asset`.
*   **Decision 3. Clean outlines in `currentColor`.** Every element becomes a path: its
    rotation turned into its points, its stroke the set's 2 with
    `vector-effect="non-scaling-stroke"`, its color the theme's. The hand-drawn wobble of
    rough.js is not reproduced: it depends on a random seed, doubles the strokes, multiplies
    the bytes and does not match the clean sets that morph beside it.
*   **Decision 4. A fill is the same shape, pale.** A background in the stroke's color with a
    solid fill becomes a fill in `currentColor`; any other background, hachure and
    cross-hatch included, becomes the same shape in `currentColor` at an opacity of 0.15
    under the stroked one. The check allows neither `fill-opacity` nor a pattern, and a pale
    fill keeps the silhouette in both themes.
*   **Decision 5. Words are dropped, and quoted.** A text element is dropped and its words
    are quoted in the report: an asset holds no text, outlining the letters would bring in
    Excalidraw's font under a license that needs a review, and words in a story are labels
    a viewer reads and a translator translates. The two reviews differed here: one would
    refuse an item with text, the other drop the text. The text is dropped, because the
    shape is still of use, and the item is refused only when nothing is left to draw.
*   **Decision 6. What could load, link or run is dropped, never copied.** Images, frames,
    embeddables and unknown types are dropped and reported; links, `customData` and
    bindings are never read into the SVG, and a link is counted, never quoted. Nothing from
    the file reaches an SVG but numbers, and the README escapes the names it shows.
*   **Decision 7. Limits refuse the file or the item.** Past a limit of the file (4 MiB, a
    nesting of 32, a string of 64 KiB, 500 items, 20,000 elements), or when it is not UTF-8,
    not JSON, holds a key twice, `NaN` or `Infinity`, or is a symbolic link, the file is
    refused whole, because a partial import would hide that it is broken. Past a limit of an
    item (1,000 elements, 5,000 points in an element, 20,000 in the item, a coordinate beyond
    1,000,000) the item is refused and the others are kept; `--strict` writes nothing then.
*   **Decision 8. Ids from names, safe as file names.** An item's name is folded to ASCII and
    made lowercase words joined by `-`, 48 characters at most, prefixed with `item-` when it
    starts with a digit, suffixed when it is a name Windows reserves, and given `-2` when it
    is taken, in the order of the file. The file is always `<id>.svg`. A title keeps the
    name, without characters that hide or reorder text.
*   **Decision 9. A license for every import.** `--license` is required and checked against
    the policy of decision record 9; a library from outside also needs `--source` and
    `--author`, written into every entry, as the check asks.
*   **Decision 10. One size and one precision.** The drawing is scaled so its longer side is
    116 units, with 2 around it, and coordinates keep one decimal, with no `-0`, so files stay
    small and the same library gives the same bytes.
*   **Decision 11. A fidelity report, three times.** Each change is a line of the command's
    output, a row of the set's README, and an entry of the JSON of `--report`, with the
    library's sha256, as [the architecture](../architecture.md#adapters) asks of every
    adapter.

## 3. Contracts

*   **Contract 1. The command.** `tools/import_excalidrawlib.py <file> --set --license
    [--source --author --attribution --tag --root --report --strict]`, which ends with 0
    when it wrote a set and 1 otherwise ([the reference](../../reference/assets.md#the-importer-of-excalidraw-libraries)).
*   **Contract 2. What it writes.** A set that passes `tools/check_content.py`, and a README
    with the tables "What the import changed" and "Items not imported".
*   **Contract 3. The messages,** `<file>: refused: …`, `<file>: item <n> "<title>": refused:
    …` and `<file>: not imported: …`, each a test.

## 4. Build steps

*   **Build step 1.** The fixtures of `tests/conformance/excalidraw-library/`: a library with
    one item of each case, the same in version 1, and the set it must give. Built.
*   **Build step 2.** The reader, the limits and their tests of hostile input. Built.
*   **Build step 3.** The drawing of each element, the fills, the heads, the ids, and the
    writing of the set through the check. Built.
*   **Build step 4.** The library `infrastructure.excalidrawlib`, drawn for the project, and
    the set `lonely-chart/infrastructure` imported from it. Built.
*   **Build step 5.** The guide, the reference, this design, the decision and the note.
    Built.

## 5. Verifications

*   **Verification 1.** The tests of `tools/test_import_excalidrawlib.py`: the fixture gives
    its set byte for byte, version 1 gives the drawings of version 2, two imports give the
    same bytes, each refusal of a file, an item and the command, and that nothing from the
    file reaches an SVG as text.
*   **Verification 2.** `make assets` checks the imported set, and a test imports
    `infrastructure.excalidrawlib` again and compares it with the committed set.
*   **Verification 3.** The drawings of both libraries in the light and the dark theme, and
    the showroom's section of assets ([the note](../../verification/2026-12-12-excalidraw-libraries.md)).

## 6. Open questions

*   **Question 1.** The importer in the studio's asset drawer, ported to
    `crates/lcl-package` with the same fixtures, and joined with the allowlist of SVG that
    `crates/lcl-package/src/content.rs` already holds for bundles.
*   **Question 2.** A real library of the Excalidraw community, under its own license, once
    a golden presentation needs one of its drawings (decision record 7).
*   **Question 3.** Text drawn as outlines, if a story needs words inside an asset.

## 7. What the build changed

*   The reference said an asset may hold "the `stroke-` attributes"; the check allows four of
    them. The reference now names those four.
*   A rounded line is drawn through its points as a Catmull-Rom curve, as Excalidraw draws
    it, rather than as straight segments, so a cloud keeps its lobes.
