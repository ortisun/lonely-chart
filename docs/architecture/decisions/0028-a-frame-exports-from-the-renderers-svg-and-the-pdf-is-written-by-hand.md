---
title: "0028: A frame exports from the renderer's SVG, and the PDF is written by hand"
type: decision
area: architecture
number: 28
status: accepted
date: 2026-12-12
---

# 0028: A frame exports from the renderer's SVG, and the PDF is written by hand

Status: accepted on 2026-12-12 by an agent, under the owner's delegation of the pending
decisions ([the brief](../../project/briefs/2026-12-11-the-owner-delegates-the-pending-decisions.md))
and the owner's instruction to build the whole roadmap and decide with experts
([the brief](../../project/briefs/2026-12-12-the-owner-asks-to-build-everything.md)). Two
independent reviews informed it: one by an expert in the interaction design of media
players and accessibility, one by an expert in graphics formats and PDF. They agreed on what
is exported, where the control goes and how the three formats are made; where they differed,
this record says which was taken. The owner may reverse it.

**Context.** Milestone 3 of [the roadmap](../../project/roadmap.md#milestone-3-diagrams-come-in-packages-go-out)
asks that "a scene exports to SVG, PNG and PDF". The player draws a frame of the runtime
with the SVG renderer of `packages/renderer-svg`, into an element it keeps from frame to
frame. The offline file of a story has the content security policy `default-src 'none'`,
which lets it load nothing, and the architecture of the renderer already names "export"
among its duties. No golden presentation holds an image or a character outside Windows-1252
in a label.

**Problem.** People keep exported files, print them and paste them into other documents, so
the form of the files, the names they get and what a format refuses are expectations once
shipped. Three choices are hard to reverse: where the drawing of each format comes from, how
a PDF is written without a library (decision record 7 admits a dependency only for a golden
presentation, and the libraries that write PDF in a browser are large), and whether the
policy of the offline file may allow anything more.

**Decision.**

1.  **One drawing.** Each format starts from an SVG that the renderer draws for the export
    alone: `exportSvg` makes a detached element, renders the frame with a renderer of its
    own and no viewport, so every label is drawn, and removes what belongs to the screen:
    the ring of the cursor, the `data-` attributes, the background that reaches past the
    camera. The live canvas of the player is never serialized.
2.  **The SVG file** is that element, with its size, a `<title>` and a `<desc>`, in the
    theme on screen. Fonts are named, not embedded.
3.  **The PNG** is the browser's drawing of that SVG: an image at a `blob:` address drawn
    on a canvas at 2 pixels a unit, refused past 16,777,216 pixels. This needs
    `img-src blob:` in the policy of the player's pages and of the offline file. The page
    makes the address itself, from its own drawing, so it loads nothing it did not make.
4.  **The PDF is written by hand from the SVG**, by about 500 lines of
    `packages/renderer-svg/src/pdf.ts`. It reads only the elements and attributes the
    renderer writes and refuses anything else by name, so colors, label sizes and the
    dimming of a spotlight have one source, the renderer, and cannot drift from it. It is
    drawn in the light theme, for printing. Its text is in Helvetica and Courier, which
    every reader of PDF holds, in WinAnsiEncoding, centered with the widths of Adobe's font
    metrics kept in `core-fonts.ts` with Adobe's notice. A character outside Windows-1252,
    or an image, refuses the PDF with a sentence that points to SVG or PNG; nothing is
    replaced silently.
5.  **The control is a menu button "Export frame"** in the header of the player, after the
    WAI-ARIA Authoring Practices: opening it pauses the story, its keys never reach the
    player, the file gets a name that says which frame it holds, and a status line says
    "Made <file>. Your browser saves it."
6.  **The command line draws no picture.** Exporting is in the browser, where the fonts and
    the renderer are.

**Alternatives.**

| Alternative | Why it was not taken |
|---|---|
| Serialize the live canvas | Its attributes keep the order of earlier frames, it holds the cursor ring, and it hides labels too small for the screen: the same frame would give different files |
| Write the PDF from the frame, not from the SVG | It would repeat the renderer's rules for colors, label sizes and spotlights in a second place. The renderer is changing (its tokens of spotlight are being added), and two copies of its rules would drift |
| A library such as jsPDF or pdf-lib | No golden presentation needs what they add over the renderer's few shapes (decision record 7); they bring hundreds of kilobytes to the offline file, and jsPDF's drawing of SVG goes through its own model of SVG, a second renderer |
| The browser's print dialog | It needs a person at a dialog, prints the page and not the frame, and differs between browsers |
| A raster PDF, the PNG in a page | Text could not be selected or searched, and the file would be 40 times larger. Kept as an open question, as a fallback for a label the standard fonts cannot draw |
| Embedding a font in the PDF | It needs a font file under a license that allows embedding, a subsetter, and tens of kilobytes a file; no golden presentation needs a character the standard fonts lack |
| PNG through `data:` instead of `blob:` | A `data:` address of a large SVG is a second copy as text, and the policy would allow every `data:` image. A `blob:` address exists only while the page holds it |
| The control in the Playback toolbar | The reviewer of interaction placed it with what acts on the document: the toolbar holds what moves the clock, and its roving focus would carry an item that opens a menu |
| A command `export` of the command line | It would need a browser engine or a second renderer in Rust. The reviewers agreed it is out of this milestone; the commands reference says where to export instead |

**Consequences.**

*   `exportSvg`, `svgFile`, `pngOf` and `pdfFromSvg` are public items of
    `@lonely-chart/renderer-svg`, and **Export frame** is a control of the player
    ([the reference](../../reference/player.md#export-frame)).
*   The policy of the offline file is
    `default-src 'none'; script-src 'sha256-…'; style-src 'sha256-…'; img-src blob:; base-uri 'none'; form-action 'none'`,
    and the pages of the player and the offline showroom allow `blob:` images too. A
    `blob:` address can only be made by a script of the page, which the policy already
    limits to the page's own ([the threat model](../threat-model.md)).
*   The offline files carry Adobe's notice of the font metrics beside the notices of the
    bundled packages.
*   A new element in the renderer must be read by the PDF writer, or the PDF refuses frames
    that hold it: `export.test.ts` exports both golden presentations, so such a change fails
    a test before it ships.
*   A handout of every scene, an export from the command line, a tagged PDF and PDF/A are
    not built. The details, the steps and what was measured are in
    [design 22](../designs/22-scene-export.md) and
    [the note](../../verification/2026-12-12-scene-export.md).
