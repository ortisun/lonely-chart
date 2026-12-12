---
title: "0039: The technology icons are Tabler's, compiled into the compiler"
type: decision
area: architecture
number: 39
status: accepted
date: 2026-12-12
---

# 0039: The technology icons are Tabler's, compiled into the compiler

Status: accepted on 2026-12-12 by an agent. The owner had told agents to build the whole
roadmap and decide with experts
([the brief](../../project/briefs/2026-12-12-the-owner-asks-to-build-everything.md)), and
chose the icons of Tabler among three ways the same day
([the brief of the request](../../project/briefs/2026-12-12-the-owner-asks-for-a-thousand-icons-and-logos.md)).
The record answers Question 1 of
[design 27](../designs/27-technology-icons-and-brand-marks.md) with its Verification 4.

**Context.** The owner asked for at least a thousand icons of technologies. The asset bank
held 36 drawings. A source had to give a thousand drawings of servers, devices, databases,
code and charts under a license that
[decision record 9](0009-the-product-is-open-source-under-the-mit-license.md) allows, drawn
in lines of one color that the theme can paint, as every drawing of a set is. Design 27
asked whether such a set stays compiled into the compiler, like the other sets, or moves to
bundles the command line carries, once the WebAssembly module grows past about 200 KB.

**Problem.** The source and the way the set ships are expensive to reverse. Stories name the
icons by their identifiers, so a change of source renames what they wrote. And the size of
the compiler's module is paid by every page that carries it.

**Decision.**

*   **The source.** `lonely-chart/icons` holds the outline icons of
    [Tabler Icons](https://tabler.io/icons) 3.57.0, under MIT, in its technology categories:
    Development, Database, Computers, Devices, System, Version control, Charts, Electrical,
    Logic, and of Document the files of a type and of code. That is 1,430 icons. The category
    Brand is never imported: its 388 icons are other companies' logos, redrawn, which MIT
    cannot license and which stay their owners' trademarks.
*   **The identifiers.** An icon keeps Tabler's name, such as `database` or `file-type-ts`,
    so the catalog of Tabler finds it too. Its title spells the letters a person spells:
    `api` is "API".
*   **The drawing.** Each file keeps Tabler's paths unchanged. The import drops only the
    frame of the grid, drawn in `none`, and the attributes `class`, `width` and `height`. The
    renderer draws the icons as it draws every set: in the stroke's or the theme's color,
    with the drawing's own width of 2 in scene units, the width of the theme's boxes.
*   **The license.** Every set under a license that asks for its text, MIT and Apache 2.0
    among them, carries a `LICENSE`, and `make assets` refuses one without it. The offline
    file, the studio's worker and the showroom carry each set's `LICENSE` with their notices.
*   **The way it ships.** The set is compiled into the compiler with the others. The module
    grows by 122 KB in gzip, from 337 KB to 459 KB, under the budget of about 200 KB that
    design 27 set ([the note](../../verification/2026-12-12-technology-icons.md)). To keep
    it there, the compiled manifests leave out `sha256`, `source` and `author`, which only
    `make assets` reads. A build script writes the list of sets from the folders, so a set of
    a thousand files needs no list kept by hand. The compiler reads a set the first time a
    document asks for it, so a document without the icons does not pay for them.
*   **The catalog.** The 1,430 icons are listed in their own reference page,
    [the icon catalog](../../reference/icon-catalog.md), which the importer writes and
    `make assets` compares with the manifest.

**Alternatives.**

*   **Simple Icons, for its 3,477 logos.** Not taken for icons: only 116 of its logos carry a
    license that decision record 9 allows. The others are their owners' and remain theirs,
    as its own disclaimer says. Its names and colors are used for the name badges, and its
    licensed logos are taken one by one, under decision record 38.
*   **Lucide (ISC), a fork of Feather.** Close in style and license. Not taken: Tabler gives
    each icon a category, which the import selects by, and has more of technology.
*   **Material Symbols (Apache 2.0).** Not taken: filled and outlined styles in a font, whose
    shapes follow Material rather than the line drawings of the other sets.
*   **The icons of Tabler's category Brand.** Not taken: a logo redrawn by a third party is
    still its owner's logo, and decision record 38 takes a logo only from its owner's files.
*   **A bundle the command line carries, outside the compiler.** Not taken now: the module
    stays under the budget, and a bundle would add a format and a way of loading that no
    golden presentation needs yet. Taken when the module passes the budget.
*   **Scaling the width of an icon's lines with its box.** Not taken: a canvas keeps one
    weight of line, the theme's. An author who wants a bolder icon writes `stroke-width`.

**Consequences.**

*   A document writes `- {assets: lonely-chart/icons, version: 0.1.0}` and draws
    `asset: icons.database`. The drawer offers 1,466 drawings and finds an icon by its title
    before its tags.
*   The compiler's module is 902 KB larger before compression, and an editable offline file
    carries it in base 64. A file written with `--play-only` carries no compiler and only
    the drawings its plan uses.
*   The first document of a process that imports the icons reads 1,430 drawings, in about
    60 ms on the command line. The studio's worker does it once a session.
*   A new version of Tabler is imported again with the same command. An icon that Tabler
    renames or removes is a breaking change of the set, by its own Semantic Versioning.
*   78 KB in gzip are left of the budget. The name badges and the licensed logos are
    counted against it; past it, a set moves to a bundle.
