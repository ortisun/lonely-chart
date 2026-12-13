---
title: "The icons of the clouds and the logos in color"
type: record
area: verification
date: 2026-12-13
---

# The icons of the clouds and the logos in color

**Date:** 2026-12-13.

**What was measured:**

*   Whether the official icons of AWS, Azure and Google Cloud and the logos of
    gilbarbara/logos enter as the sets `aws`, `azure`, `gcp` and `brands`, keeping their
    colors, and pass `make assets` and the compiler, under
    [decision record 46](../architecture/decisions/0046-the-icons-of-the-clouds-and-the-logos-in-color-keep-their-owners-colors.md).
*   What the import left out, and what it changed in the drawings.
*   What the sets weigh on disk, as bundles and in the command line's binary, and how long
    the command line, the WebAssembly module and the studio's drawer take to read them.
*   Whether the drawings are drawn in their colors on the light and the dark canvas.

**What was run:**

*   `tools/import_cloud.py` on the four packages, downloaded with the owner's leave: the AWS
    Architecture Icons of 2026-07-31 (13,988,918 bytes), the Azure Public Service Icons V25
    (1,045,239 bytes), the Google Cloud icons served at `cloud.google.com/icons`, last
    changed on 2021-10-15 (2,268,104 bytes), and the branch `main` of gilbarbara/logos on
    2026-12-13 (6,423,224 bytes); then `make assets`.
*   A test of the compiler that read every drawing of the four sets with `colored_drawing` and
    summed the length of its paths.
*   `lonely-chart`, built for release on the branch `feature/cloud-icons`; `validate` five
    times on fixture 116, which imports the four sets; `build --html` on it.
*   A script in Node 26.13.1 that made a new compiler from the module nine times for each set,
    gave it the set's bundle, and took the median time of `provideSet`, with the size of the
    bundle through `gzip -9`.
*   The studio of `serve` in headless Chrome 158 at 1,440 by 900 pixels, three times on
    fixture 116 and three times on fixture 60: the time from a press of Assets to the 456
    tiles drawn, then again after closing the drawer.
*   `pnpm showroom`, then the file in headless Chrome, scrolled to the set `aws`, with the times of its navigation.
*   The player of `serve` on fixture 116 in the light and the dark theme, at the end of its
    second scene, and the drawer searching `functions`.
*   All on an Apple M3 Max with macOS 25.6.

**What was seen:**

| What | Measure |
|---|---|
| Drawings imported | 763 of AWS, 644 of Azure, 216 of Google Cloud, 2,085 of `brands`: 3,708, each passing `make assets` and read by the compiler |
| Files left out | 12 of gilbarbara/logos: 10 larger than 100 KiB once their shapes are written out, and the 2 of Microsoft Copilot, which hold an image |
| The files and the manifests | AWS 1,852,580 bytes of SVG and a manifest of 266,005; Azure 1,060,474 and 202,966; Google Cloud 226,613 and 58,080; `brands` 8,265,797 and 478,452 |
| Largest file | AWS 13,548 bytes (Route 53 route table); Azure 36,733; Google Cloud 5,122; `brands` 74,512 (Apache Flink) |
| Longest path data as the compiler reads it | AWS 11,482 bytes; Azure 66,799; Google Cloud 5,118; `brands` 69,518, under the bound of 128 KiB |
| Bundles | AWS 2,171,729 bytes, 690,024 in gzip; Azure 1,321,533 and 376,998; Google Cloud 303,612 and 80,365; `brands` 8,882,696 and 3,089,221 |
| `provideSet` in the module, median of nine | AWS 76.2 ms; Azure 59.9 ms; Google Cloud 12.6 ms; `brands` 276.3 ms; `logos`, for comparison, 220.2 ms |
| The command line's binary | 30,022,752 bytes, from 17,603,344 with the logos |
| `validate` on fixture 116 | 0.29 s each of five times |
| The editable offline file of fixture 116 | 14,565,129 bytes |
| The drawer's first opening, fixture 116, whose four sets are already read | 450 to 463 ms |
| The drawer's first opening, fixture 60, which imports only the shapes | 860 to 870 ms, from about 400 ms with the logos alone |
| The drawer's next opening | 19 ms |
| The offline showroom, `pnpm showroom` | 33.8 MiB; in headless Chrome its `load` event came after 116.8 s with every logo decoded at once, and after 2.2 s with the logos loaded as they come into view, the page ready (`DOMContentLoaded`) after 1.3 s |

*   Every drawing is drawn in its own colors on both canvases: Lambda in the orange of the
    compute services of AWS with its white lambda, API Gateway in purple, DynamoDB in
    magenta, Event Hubs in the green and grey of Azure, BigQuery in its blues, Python in its
    blue and yellow.
*   None of them stands on a plate on either canvas. The rule of a logo in one color, 3:1,
    would have set a dark plate behind the orange of AWS on the light canvas (2.8:1); the
    rule of a drawing in color, a plate only where every color has less than 1.5:1, sets
    none.
*   The icons of Azure are flatter than in Azure's pages: each gradient is drawn in the mean
    color of its stops.
*   In the showroom, none of the 763 icons of AWS stands on a plate in the light theme
    ([the figure](../assets/libraries/cloud-showroom-aws.jpg)).
*   A search of `functions` in the drawer finds AWS Step Functions, the Azure Functions, the
    badges, and the logos of `brands`, each in its colors.

**What it means:**

*   The sets weigh nothing on a page whose document does not import them, until its drawer
    opens: the WebAssembly module did not grow.
*   The drawer's first opening now waits about 865 ms when it reads every set, `brands` and
    `logos` most of it. It stays under a second, and the next openings are as fast as
    before; showing each set as it arrives is the next branch.
*   The command line's binary grew by 12.4 MB, most of it the logos of `brands`. A document
    that imports none of the four pays nothing at run time.

**What was not measured:**

*   A page reached over a slower network than the loopback of one computer.
*   How close each drawing in color is to its owner's file where the import changed it: a
    gradient, a clip, a mask or a filter. The three figures of the guide were looked at; the
    other 3,705 were not.
*   Whether a story that shows a drawing meets its owner's terms: each set's `LICENSE` says
    what they are, and the author reads them.
