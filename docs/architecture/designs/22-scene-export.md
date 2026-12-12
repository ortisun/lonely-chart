---
title: "Design 22: Scene export"
type: design
area: architecture
number: 22
status: built
date: 2026-12-12
summary: "The frame on screen exports from the player as an SVG drawn by the renderer, a PNG drawn from it, and a PDF written by hand from its elements, from a menu button Export frame."
---

# Design 22: Scene export

*   **Status:** Drafted and built on 2026-12-12, in Build steps 1 to 5.
*   **What works:** **Export frame** in the header of the player saves the frame on screen as
    an SVG or a PNG in the theme on screen, or a PDF in the light theme, in the page of the
    player, the pages of `serve`, the offline file and a story of the showroom. Both golden
    presentations export in the three formats.
*   **Owner's request:** milestone 3 of [the roadmap](../../project/roadmap.md#milestone-3-diagrams-come-in-packages-go-out):
    "A scene exports to SVG, PNG and PDF." The decisions below were taken with two
    independent expert reviews, one of interaction and accessibility and one of graphics
    formats and PDF, under
    [the owner's instruction](../../project/briefs/2026-12-12-the-owner-asks-to-build-everything.md).
*   **The page for a user:** [Export a frame](../../guide/player/export-a-frame.md).

## 1. Goals

*   **Goal 1.** A viewer saves what the canvas shows as a file they can edit, paste or print,
    in two actions from the player, with the keyboard as well as the pointer.
*   **Goal 2.** The file looks like the screen: the same colors, labels and spotlight, because
    one renderer draws both.
*   **Goal 3.** The same frame gives the same SVG and PDF, byte for byte.
*   **Goal 4.** The offline file stays a page that loads nothing it did not make.

Out of scope: a handout of every scene, video, an export from the command line, a tagged PDF
and PDF/A.

## 2. Decisions

*   **Decision 1. What is exported is the frame on screen**: the story's at the current
    time, or the frame being explored. Opening the menu pauses the clock, so the frame
    chosen is the frame seen. The interaction reviewer weighed exporting the end of the
    scene instead; the frame on screen was taken because it is what the viewer points at,
    and the name of the file says when it is not the end.
*   **Decision 2. One drawing for every format**
    ([decision record 28](../decisions/0028-a-frame-exports-from-the-renderers-svg-and-the-pdf-is-written-by-hand.md)).
    `exportSvg` draws the frame with a renderer of its own into a detached `<svg>`, with no
    viewport, so a label is drawn whatever its size on a screen. Then it removes the ring of
    the cursor and every `data-` attribute, sizes the background to the camera, writes
    `dy="0.35em"` for `dominant-baseline="central"`, which some editors do not read, and adds
    `width`, `height`, `xml:lang`, `<title>` and `<desc>`.
*   **Decision 3. The SVG and the PNG are in the theme on screen; the PDF is light.** A
    picture pasted next to the screen should look like it; a page is printed on white paper.
    The `-dark` in a name says which theme a file has.
*   **Decision 4. The PNG is the browser's drawing of the SVG**, through an image at a
    `blob:` address and a canvas, at 2 pixels a unit, refused past 16,777,216 pixels, the
    area every common browser draws on one canvas. The policies of the player's pages, the
    offline file and the offline showroom allow `img-src blob:`.
*   **Decision 5. The PDF is written by hand from the exported SVG.** It reads a closed set:
    the `viewBox`; `g` with `transform` (`translate`, `rotate`, `scale`, `matrix`) and
    `opacity`; `rect` with `rx`; `ellipse`; `polyline` with `marker-end`; `path` in M, L, H,
    V, C and Z; `text` with `x`, `y`, `dy`, `font-size`, `font-family`, `font-weight`,
    `font-style`, `text-anchor` and `tspan` parts; fills and strokes as hexadecimal colors,
    with their opacities, widths, joins and dashes. Anything else is refused by name.
    *   The page is the camera at 0.75 point a unit, and the content starts with the matrix
        that turns the scene's downward y into the page's upward y.
    *   A rounded rectangle and an ellipse become four cubic curves each.
    *   An opacity becomes a graphics state; a node faded as a whole becomes a transparency
        group, so its label over its shape does not add up as two faded things would.
    *   The arrow of a connector is the path of the renderer's marker, scaled by the stroke
        width and turned along the last segment.
    *   Text is upright through a text matrix that flips y back, in Helvetica or Courier with
        their bold and oblique faces, encoded in WinAnsiEncoding and written in hexadecimal,
        so no character of a label can end a string.
    *   The file is PDF 1.7 with a cross-reference table, a title in UTF-16, the producer,
        the language, `DisplayDocTitle`, and an identifier from a hash of the file. It has
        no date, so it is the same each time.
*   **Decision 6. A label the standard fonts cannot draw refuses the PDF.** A character
    outside Windows-1252, or one whose width in Helvetica is 0, such as `²`, gives a
    `PdfRefusal` that names it and says to export SVG or PNG. The graphics reviewer
    proposed a raster page as a fallback; it is left as question 1, because a silent change
    of format surprises more than a refusal that says what to do.
*   **Decision 7. The widths of Helvetica come from Adobe's font metrics.**
    `tools/core_font_widths.py` reads the AFM files of Helvetica and Helvetica-Bold with
    fontTools' list of glyph names and writes `core-fonts.ts`: the advance widths of bytes
    32 to 255, Adobe's copyright line, a note of what was kept, and Adobe's paragraph of
    permission, read from the files' `readme.txt` byte for byte, since its terms forbid
    modifying it. The offline files carry that notice.
*   **Decision 8. The control.** A menu button **Export frame** at the end of the header,
    after the Authoring Practices of WAI-ARIA, with three items: "SVG, vector", "PNG,
    image", "PDF, light, for printing". The items say what each format is for, since a
    viewer may not know the letters. No key pressed in the open menu reaches the keys of the
    player. Targets are 40 pixels high. No single-key shortcut: the player's keys are
    already many, and a shortcut that writes a file needs a modifier it does not have.
*   **Decision 9. Feedback.** A status line (`role="status"`) beside the button: "Made
    <file>. Your browser saves it." The page cannot know whether the browser saved the
    file, so it never says "Saved". After 300 milliseconds of work, "Making <file>…". A
    failure says what and what to do.
*   **Decision 10. The name of a file** is the title of the document and the scene, in
    lowercase words joined by hyphens, with `-at-<seconds>s`, `-exploring-<entity>` and
    `-dark` when they apply. A title is cut after its last whole word within 60 characters.

## 3. Contracts

*   **Contract 1. The renderer's export** (`@lonely-chart/renderer-svg`): `exportSvg(frame,
    theme, text, document?)`, `svgFile(svg)`, `pngOf(svg, scale?)`, `pdfFromSvg(svg,
    options)`, `PdfRefusal`, `PNG_SCALE`, `MAX_PNG_PIXELS` and `POINTS_PER_UNIT`, in the new
    files `export.ts`, `pdf.ts` and `core-fonts.ts`, with one line of `index.ts` exporting
    them ([the reference](../../reference/player.md#lonely-chartrenderer-svg)).
*   **Contract 2. The player's control**: **Export frame** and `Player.exportFrame(format)`,
    and the module `export-menu.ts` with `exportMenu`, `exportName` and `saveFile`
    ([the reference](../../reference/player.md#export-frame)).
*   **Contract 3. The policies**: `img-src blob:` in the offline file, and `blob:` added to
    the `img-src` of `play.html`, `index.html` and the offline showroom.
*   **Contract 4. The notice**: `embeddedNotices` of `notices.ts` adds Adobe's notice to the
    notices of both offline files.

## 4. Build steps

*   **Build step 1.** The widths of Helvetica, `tools/core_font_widths.py` and
    `core-fonts.ts`. Built.
*   **Build step 2.** `exportSvg`, `svgFile` and `pngOf`, with the tests of
    `packages/renderer-svg/test/export.test.ts`. Built.
*   **Build step 3.** The PDF writer, with its tests. Built.
*   **Build step 4.** The menu, `exportFrame`, the policies and the notice, with the tests
    of the player, of accessibility, of the pages and in Chrome. Built.
*   **Build step 5.** The guide, the reference, the concept, this design, the decision and
    the note. Built.

## 5. Verifications

*   **Verification 1.** Determinism: the SVG of a frame is the same after the player drew
    other frames, and two PDFs of a frame are the same bytes (`export.test.ts`).
*   **Verification 2.** The structure of the PDF: every offset of the cross-reference table
    points at its object, every `/Length` ends at `endstream`, and a label's middle falls on
    its box's middle by the widths of Helvetica (`export.test.ts`). Poppler 26 and
    Ghostscript read the PDFs of both golden presentations, and Poppler draws them as the
    screen does ([the note](../../verification/2026-12-12-scene-export.md)).
*   **Verification 3.** In Chrome, under the policy of the offline file: the three formats
    of the OSI Model, a PNG of 3,840 by 2,160 pixels, and no violation of the policy
    (`packages/player/test/browser.test.ts`).
*   **Verification 4.** The menu by keyboard, no key reaching the player, and the checks of
    accessibility with the menu open (`player.test.ts`, `accessibility.test.ts`).
*   **Verification 5.** Cost in Chrome 158 for the last scene of each golden presentation
    ([the note](../../verification/2026-12-12-scene-export.md)).

## 6. Open questions

*   **Question 1.** A raster page in the PDF, or an embedded font, for a label the standard
    fonts cannot draw. Answered when a golden presentation needs one (decision record 7).
*   **Question 2.** A handout of every scene of a story as one PDF. Answered with the
    documentation mode of milestone 7.
*   **Question 3.** An export from the command line, which needs the renderer outside a
    browser.

## 7. What the build changed

*   **A repeated namespace.** The first `exportSvg` set the attribute `xmlns`, which the
    serializer also writes: jsdom wrote it twice, which XML forbids, while Chrome hid the
    repeat. The test that parses the file as XML caught it; the attribute is left to the
    serializer.
*   **The first notice lost trailing spaces.** The tool first copied Adobe's paragraph from
    the AFM comments, which drop the spaces at the ends of its lines; Adobe's terms forbid
    modifying the paragraph, so the tool now reads it from `readme.txt` and checks it is
    unmodified.
*   **A key escaped the menu.** A key the menu does not use, such as Right arrow, reached the
    player and moved the story. The test of the menu caught it; the menu now stops every key.
*   **A name cut in a word.** The 60 characters of a title first cut "container" to
    "containe"; a title is now cut after its last whole word.
*   **A test of `serve` read a page as text.** The new player moved where the chunks of a
    long reply of `serve` fall, and one boundary landed inside a character of UTF-8, which
    the test decoded as text and failed on. Browsers join the chunks first; the test now
    reads the reply as bytes.
