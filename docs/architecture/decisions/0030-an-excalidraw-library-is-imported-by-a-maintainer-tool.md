---
title: "0030: An Excalidraw library is imported by a maintainer tool"
type: decision
area: architecture
number: 30
status: accepted
date: 2026-12-12
---

# 0030: An Excalidraw library is imported by a maintainer tool

Status: accepted on 2026-12-12 by an agent, under the owner's delegation of the pending
decisions ([the brief](../../project/briefs/2026-12-11-the-owner-delegates-the-pending-decisions.md))
and the owner's instruction to build the whole roadmap and decide with experts
([the brief](../../project/briefs/2026-12-12-the-owner-asks-to-build-everything.md)). Two
independent reviews informed it: one by an expert in software architecture and file
formats, one by an expert in application security and the visual design of icon sets. They
agreed on where the importer lives and what it draws; where they differed, this record says
which was taken. The owner may reverse it.

**Context.** Milestone 3 of [the roadmap](../../project/roadmap.md#milestone-3-diagrams-come-in-packages-go-out)
asks that "an `.excalidrawlib` file imports as an asset set". An asset set is a folder of
`libraries/assets/` whose SVG files hold only shapes in the theme's color
([the asset sets](../../reference/assets.md)). An Excalidraw library is JSON whose items hold
rectangles, ellipses, lines, arrows, free drawing, text and images, in colors and in a
hand-drawn style. No document can place an asset yet, and the studio's asset drawer is not
built.

**Problem.** Once a set is imported its ids are a contract: a renamed asset is a breaking
change of its set. What an import keeps, approximates and refuses decides what every
imported set looks like. And the architecture planned Excalidraw as "hosted adapter and
library import", which could bring Excalidraw's code into the product.

**Decision.**

1.  **The importer is a maintainer tool,** `tools/import_excalidrawlib.py`, beside the check
    of the sets, which it calls before it moves a set into place. It is not a command of
    `lonely-chart` while nothing in the product reads a set it would write.
2.  **It writes a new set for each import,** and never writes into a folder that exists.
3.  **Each item is drawn clean in `currentColor`:** paths with their rotation turned into
    their points, the set's stroke, a pale shape under a filled one, no hand-drawn wobble.
4.  **What an asset cannot hold is dropped and reported:** words, quoted; images, frames and
    unknown types, named; links, counted. An item is refused only when nothing is left to
    draw or it passes a limit; a file is refused whole when it is broken or passes a limit
    of the file.
5.  **Ids come from the names,** folded to ASCII, and a license is given for every import.
6.  **No Excalidraw code enters** for this ([decision record 7](0007-a-dependency-enters-when-a-golden-presentation-needs-it.md)):
    the format is read with Python's own JSON reader.

The reviews differed on words: one would refuse an item that holds text, the other drop the
text. The text is dropped and quoted, because the shape is still of use and the words belong
in the story.

**Alternatives.**

*   *A command of the command line in Rust.* The product would gain a command whose output
    nothing in it reads. Kept for later: the conversion is pure, and moves to
    `crates/lcl-package` with the same fixtures when the asset drawer needs it.
*   *Running Excalidraw's own export to SVG.* It needs a browser and the npm package, draws
    text with its own font, and writes colors and `style`, which the check refuses.
*   *Reproducing the hand-drawn style.* rough.js draws from a random seed: the same library
    would give other bytes each time, and the strokes would not match the clean sets.
*   *Refusing every item that holds what an asset cannot.* Most community libraries label
    their drawings, so few items would come in.

**Consequences.**

*   `lonely-chart/infrastructure` is the first imported set, from a library drawn for the
    project and kept as a fixture; a test imports it again and compares the bytes.
*   The architecture's row for Excalidraw reads "library import built without Excalidraw
    code; the hosted adapter waits for milestone 7".
*   An imported set looks like the sets drawn by hand, and loses what its colors told apart;
    the README says so for each item.
*   When the drawer comes, the importer is ported, and the two allowlists of SVG, the check's
    and the bundles', become one.
