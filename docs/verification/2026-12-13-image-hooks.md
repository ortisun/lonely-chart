---
title: "Hooks that show a picture"
type: record
area: verification
date: 2026-12-13
---

# Hooks that show a picture

**Date:** 2026-12-13.

**What was measured:**

*   Whether a story over an Excalidraw sketch opens a PNG, a JPEG and a WebP picture beside
    its tags, under Build step 4b of
    [design 30](../architecture/designs/30-drawings-with-hooks.md).
*   Whether the compiler refuses each picture decision 17 refuses, with words that say what
    to do, and whether the copy a page carries is without the metadata of the file.
*   Whether the browser's compiler gives the plan of the command line when it is given the
    pictures, and says so when it is not.
*   How long a check takes on the fixture and on a document at the limit of the bytes of
    pictures, and how large its page is.

**What was run:**

*   The language fixtures 137 and 138, the reference of the diagnostics, the 29 unit tests
    and 4 doctests of `lcl::image`, the 4 tests of `crates/lcl/tests/images.rs` (a picture
    read once, the limit of 16 MiB, the limit of pixels, a package that gives no bytes), the
    test of the command line that builds both offline files of fixture 137 with a JPEG that
    carries EXIF, and every test of the workspace, on the branch `feature/image-hooks`.
*   The tests of the runtime, `packages/visual-runtime/test/image-hooks.test.ts` (7 tests),
    of the page's pictures, `packages/player/test/images.test.ts` (6 tests), and of the
    browser's compiler on fixture 137 with and without its pictures.
*   `lonely-chart`, built for release, `validate` 21 times on fixture 137 and on a document
    of 8 hooks whose pictures hold 16,000,456 bytes, written by
    [`large.py`](2026-12-13-image-hooks/large.py); the median time. `build --html
    --play-only` 7 times on that document.
*   `build --html` and `build --html --play-only` on fixture 137, then
    [`capture.py`](2026-12-13-image-hooks/capture.py) in headless Chrome at 1,600 by 900
    pixels, which seeks the story to five moments and takes a picture of each; and, at the
    open callout of the form, the size Chrome decodes the picture to and what the outline
    says.
*   `pnpm showroom`, then the file in headless Chrome, at the tile of fixture 137.
*   The worked example of
    [the guide](../guide/language/open-a-hook-of-a-drawing.md#show-a-picture-beside-the-drawing)
    and three wrong versions: an SVG drawing, a hook without a caption, and a JPEG with EXIF.
*   The pictures of the fixtures are drawn from shapes by
    [`images.py`](2026-12-13-image-hooks/images.py), with Pillow 11.3.0; none is a
    photograph or a screenshot of a real product.
*   All on an Apple M3 Max with macOS 25.6.

**What was seen:**

| What | Measure |
|---|---|
| Fixtures | 115 language fixtures, 102 in XML; fixture 137 gives no diagnostic, and fixture 138 gives 6 errors and 2 warnings: `LCL-R094` for an SVG, an animated PNG, a JPEG of orientation 6, a JPEG named `.png` and a PNG of 30,000 by 30,000 pixels, `LCL-R095` for EXIF and for a text chunk, and `LCL-R092` for a hook without a caption |
| `validate` on fixture 137, three pictures of 20,209 bytes | 3.8 ms, median of 21; 3.8 ms on fixture 134, which shows no picture |
| `validate` on 8 pictures of 2,000,057 bytes each | 8.1 ms |
| `build --html --play-only` on the same | 73.6 ms, and a page of 21,960,032 bytes |
| The plan of fixture 137 | 13,418 bytes, with no byte of a picture |
| The file of fixture 137 that only plays | 652,951 bytes: the template's 612,526, the plan, and the three pictures in 26,948 characters of base 64 |
| The receipt with EXIF that holds a location, 8,494 bytes | A copy of 8,322 bytes in both offline files, without `Exif` and without the location's text |
| The picture of the form in Chrome | Decoded at 800 by 520 pixels, drawn at 960 by 624 units |
| The command line's binary for release | 31,424,768 bytes, 301,664 more than with hooks alone |
| Errors of the page while seeking the story | None |

*   The callout of the form grows out of the box "Ask for a refund", the picture half
    transparent at 0.4 seconds
    ([the figure](../assets/drawings/hooks-image-form-growing.jpg)), and stands open at 0.8,
    the region outlined, the leader line, and the caption centered under it
    ([the figure](../assets/drawings/hooks-image-form.jpg)). The receipt opens on the left
    of the decision, where there is room, and the ledger, a WebP picture, beside the payment
    ([the figure](../assets/drawings/hooks-image-ledger.jpg)).
*   The outline says "Opens The form the customer fills in."
*   The file that only plays carries the three pictures in `lc-images` and no text of the
    document; the editable file carries them among its texts and `{}` in `lc-images`.
*   The browser's compiler, given the three pictures as `data:` addresses, lists the same
    `images` as the command line and places the form's callout at `[920, 193, 960, 624]`, as
    the command line does; without them, it gives `LCL-R096` three times and lists none.
*   The showroom's section Hooks holds the tile of fixture 137 with the picture of the form
    open ([the figure](../assets/drawings/hooks-image-in-the-showroom.jpg)).

Two faults were found while looking, and corrected on the branch:

*   The caption stood with its middle on the panel's left edge, half outside it, since a
    text mark stands on the middle of its baseline; it is now centered under the panel, for
    a view's callout too.
*   The browser's compiler said nothing of a picture it was not given, where decision 20
    asks for a warning; `LCL-R096` is that warning.

**What it means:**

*   A tag of a drawing can show what a step looks like, a screen or a document, beside it,
    as it shows another view, with nothing of the picture's file leaving with the story but
    its pixels.
*   Pictures cost the check little: reading and cleaning 16 MB adds 4.3 ms. They cost the
    page what they weigh, a third more in base 64; the limits of decision 17 keep a page
    under about 22 MB.

**What was not measured:**

*   **A file saved by a tool itself.** The sketch is the file of fixture 126, written by
    hand; the pictures are drawn by Pillow. No file saved by Excalidraw, by a camera or by a
    screenshot tool was read.
*   A page of 22 MB played in Chrome: the pictures of `large.py` are not decodable, since
    their image data is zeros.
*   The dark theme, the studio, which carries no picture yet, a bundle, and a screen reader.

## Related pages

*   [Open a hook of a drawing](../guide/language/open-a-hook-of-a-drawing.md#show-a-picture-beside-the-drawing)
*   [Design 30](../architecture/designs/30-drawings-with-hooks.md), decisions 17 and 18
*   [The plan: an image](../reference/plan.md#an-image)
*   [Diagnostics](../reference/diagnostics.md): `LCL-R094` to `LCL-R096`
*   [Hooks that open a view and dive](2026-12-13-hooks.md)
