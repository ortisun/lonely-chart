---
title: "Scene export: the last scene of the OSI Model exports as an SVG of 8 KB in under 1 ms, a PNG of 3,840 by 2,160 pixels in 132 ms and a PDF of 10 KB in 2 ms, and Poppler and Ghostscript read the PDF"
type: record
area: verification
date: 2026-12-12
---

# Scene export: the last scene of the OSI Model exports as an SVG of 8 KB in under 1 ms, a PNG of 3,840 by 2,160 pixels in 132 ms and a PDF of 10 KB in 2 ms, and Poppler and Ghostscript read the PDF

**Date:** 2026-12-12.

**What was run:** `Player.exportFrame` in Chrome 158, in the page of `pnpm player` with
`?theme=light`, 11 times a format at the end of the last scene of each golden presentation,
keeping the median, with the link that hands the file to the browser caught so nothing was
saved; the files of the same frames written by the player under jsdom, read with Poppler's
`pdfinfo`, `pdftotext` and `pdftoppm` 26.11.0 and Ghostscript 10.08.0 (`gs -sDEVICE=nullpage`);
the export test in Chrome of `packages/player/test/browser.test.ts`, on the offline file of
the OSI Model; the tests of `packages/renderer-svg/test/export.test.ts`, all on the branch
`feature/scene-export`.

**On what:** `examples/golden/osi-model` at the end of "What TCP/IP implements" and
`examples/golden/kubernetes-internals` at the end of "Every part is a loop", both with a
camera of 1,920 by 1,080 units; the owner's laptop, an Apple M3 Max, with a screen of 2
device pixels a CSS pixel.

**The result: the SVG of the OSI Model is 8,018 bytes and takes 0.5 ms, its PNG of 3,840 by
2,160 pixels is 415,328 bytes and takes 132 ms, and its PDF is 10,300 bytes and takes 1.5 ms.
Kubernetes Internals gives 4,850, 345,024 and 5,470 bytes in 0.8, 142 and 1.3 ms. Poppler and
Ghostscript read both PDFs without a warning, Poppler draws them as the screen shows them, and
the PNG is drawn under the policy of the offline file with no violation.**

**What it does not cover:** Firefox and Safari; a screen of 1 device pixel a CSS pixel, which
changes nothing of the PNG, drawn at 2 pixels a unit whatever the screen; Adobe Acrobat and
the readers of phones; a frame with a mark of a timeline, which no story has; the time the
browser takes to save the file.

## The cost

The median of 11 exports, in milliseconds, with the size of the file in bytes.

| Frame | SVG | PNG | PDF |
|---|---|---|---|
| OSI Model, last scene | 0.5 ms, 8,018 B | 131.5 ms, 415,328 B | 1.5 ms, 10,300 B |
| Kubernetes Internals, last scene | 0.8 ms, 4,850 B | 142.0 ms, 345,024 B | 1.3 ms, 5,470 B |

The PNG is the only export that passes the 100 milliseconds a person reads as instant, which
is why the status line says "Making <file>…" when the work passes 300 milliseconds
([design 2, contract 4](../architecture/designs/02-the-studio-and-the-player.md)). Its time is
the browser decoding the SVG as an image and encoding 8.3 million pixels; the slowest of the
11 PNGs of the OSI Model took 158.7 ms.

## The PDF in two readers

`pdfinfo` on the PDF of the OSI Model that the player makes:

```text
Title:           The OSI model, and what TCP/IP implements: What TCP/IP implements
Producer:        lonely-chart
Custom Metadata: no
Metadata Stream: no
Tagged:          no
UserProperties:  no
Suspects:        no
Form:            none
JavaScript:      no
Pages:           1
Encrypted:       no
Page size:       1440 x 810 pts
Page rot:        0
File size:       10300 bytes
Optimized:       no
PDF version:     1.7
```

`pdftotext` gives the labels in their order on the page, starting
`OSI: a reference model`, `TCP/IP: the protocols that run`, `Application`, `covers`, so the
text of a PDF can be selected and searched. For Kubernetes Internals it starts
`reads the desired state`, `counts the Pods`, `ReplicaSet controller`. Ghostscript drew both
files to its null device without a message. `pdftoppm -r 72` drew the pages; the one of the
OSI Model is in [Export a frame](../guide/player/export-a-frame.md). It shows the rounded
boxes, the arrows of the connectors with their tips, the blue border of the spotlight on the
transport and internet layers, the dimmed boxes, and labels centered in their boxes.

## In Chrome, under the policy of the offline file

The test "exports the frame on screen as SVG, PNG and PDF under the policy of the offline
file" opens the offline file of the OSI Model, which has the policy
`default-src 'none'; script-src 'sha256-…'; style-src 'sha256-…'; img-src blob:; base-uri 'none'; form-action 'none'`,
exports the three formats and reads each file: the SVG starts with the XML declaration, the
PNG with its signature and a header of 3,840 by 2,160, the PDF with `%PDF-1.7`. Chrome logged
no error and no warning, so the `blob:` image of the PNG passed the policy. The test reads
each Blob directly, because the same policy refuses a `fetch` of a `blob:` address, which is
what it should do.

## What it changed

*   **jsdom wrote `xmlns` twice.** The first `exportSvg` set the attribute itself, and the
    serializer wrote the namespace again. Chrome removed the repeat, so its file was 8,018
    bytes where jsdom's was 8,053. A file with a repeated attribute is not XML; the test now
    parses the file as XML, and the attribute is left to the serializer.
*   **A title cut in a word.** The first name of the Kubernetes export ended
    `...-to-a-running-containe-...`; a title is now cut after its last whole word.
