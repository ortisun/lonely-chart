---
title: "The logos of 3,477 products"
type: record
area: verification
date: 2026-12-12
---

# The logos of 3,477 products

**Date:** 2026-12-12.

**What was measured:**

*   Whether the 3,477 logos of Simple Icons 16.40.0 enter as the set `lonely-chart/logos`
    and pass `make assets`, with the exception of
    [decision record 43](../architecture/decisions/0043-the-logos-of-products-are-held-as-trademarks-outside-the-projects-licenses.md).
*   How many carry terms the project's own content never carries.
*   What the set weighs on disk, as a bundle, and in the command line's binary, and how long
    the command line, the WebAssembly module and the studio's drawer take to read it.
*   Whether the logos are drawn in their colors on the light and the dark canvas.

**What was run:**

*   `tools/import_logos.py` on the package `simple-icons` 16.40.0 that npm serves, then
    `make assets`.
*   A count of the `license` of each entry of `data/simple-icons.json`.
*   `lonely-chart`, built for release on the branch `feature/brand-logos` and on `develop` at
    61a3125; `validate` five times on fixture 105, which imports the logos, and on fixture 60,
    which does not; `build --html` on fixture 105.
*   `lonely-chart serve` on a folder holding fixtures 105 and 60; `curl` of
    `studio/sets/logos.json`, and its size through `gzip -9`.
*   A script in Node 26.13.1 that made a new compiler from the module nine times, gave it the
    bundle of the logos, and took the median time of `provideSet`.
*   The studio in headless Chrome 158 at 1,440 by 900 pixels, five times on fixture 60: the
    time from a press of Assets to the 216 tiles drawn, then again after closing the drawer.
*   The player of `serve` on fixture 105 in the light and the dark theme, at the end of its
    scene.
*   A test of the compiler that read every logo and summed the length of its flattened paths.
*   All on an Apple M3 Max with macOS 25.6.

**What was seen:**

| What | Measure |
|---|---|
| Logos imported | 3,477, every one paths alone, passing `make assets` |
| Logos with a license Simple Icons records | 226; 3,251 with none, the owner's trademark alone |
| Logos under restrictive terms | 75: 48 share-alike, 7 non-commercial, 2 no-derivatives, 18 GPL or AGPL |
| Largest file | 54,166 bytes, Elsevier; 13 files over 16 KiB |
| Longest flattened path data | 70,635 bytes, Elsevier; then 54,809, Composer |
| The files and the manifest | 5,004,209 bytes of SVG, and a manifest of 925,656 bytes |
| The bundle from `serve` | 6,106,876 bytes, 2,299,773 in gzip |
| The command line's binary | 17,603,344 bytes, from 11,186,240 on `develop` |
| `validate` on fixture 105, which imports the logos | 0.17 s each of five times |
| `validate` on fixture 60, which does not | Under 0.01 s |
| The editable offline file of fixture 105 | 8,294,272 bytes |
| `provideSet` of the logos in the module | 245.5 ms median of nine, 239.3 to 261.1 |
| The drawer's first opening, fetching every set | 395 to 399 ms, from about 98 ms before the logos |
| The drawer's next opening | 10 to 15 ms |

*   Every logo is drawn in its brand color. Python is drawn in its blue alone, since Simple
    Icons draws each logo in one color. On the dark canvas the near-black logo of Apache
    Kafka stands on a light plate, as the mark of `messaging.kafka` does; PostgreSQL's blue
    and Kubernetes' blue stand on both canvases without one.
*   A search of `postgres` in the drawer finds the badge, the icon of SQL files and the logo,
    and the logo's tile says `logos.postgresql, a trademark of its owner`.
*   Fixture 106 gives `LCL-R061`, which calls the logo "the mark of a product", since its
    set records no owner.
*   The compiler's bound on the path data of one drawing, 64 KiB, refused the logo of
    Elsevier; it is 128 KiB now, about twice the largest. The renderer's bound follows it.

**What it means:**

*   The logos weigh nothing on a page whose document does not import them, until its drawer
    opens: the WebAssembly module did not grow.
*   The drawer's first opening is four times as slow, about 400 ms, most of it the 245 ms of
    reading the logos. It stays under a second, and the next openings are as fast as before.
    Showing each set as it arrives, instead of all at once, would make the first one feel
    faster; it is not built.
*   The command line pays 0.17 s the first time a document imports the logos, because it
    reads all 3,477 drawings at once; a document that does not import them pays nothing.

**What was not measured:**

*   A page reached over a slower network than the loopback of one computer.
*   Whether each logo matches its owner's current logo: Simple Icons keeps them, and the
    import takes them as it gives them.
*   Whether a story that shows a logo meets its owner's rules: the catalog points at the
    rules, and the author reads them.
