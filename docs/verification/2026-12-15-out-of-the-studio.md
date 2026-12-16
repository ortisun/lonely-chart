---
title: "Out of the studio: a picture of what is selected, the panels hidden, and only viewing"
type: record
area: verification
date: 2026-12-15
---

# Out of the studio: a picture of what is selected, the panels hidden, and only viewing

The eighth wave of [the brief of 2026-12-13](../project/briefs/2026-12-13-the-owner-asks-for-the-best-of-the-drawing-tools.md)
lets an author take a part of a drawing out of the studio as a picture, and step out of
editing ([design 13](../architecture/designs/13-out-of-the-studio.md)). This note records the
sessions that used each one in a browser, checked in the files made, and what they corrected.

## What was run

**The sessions.** The studio built from the branch `feature/out`, served by
`lonely-chart serve` on an Apple M3 Max with macOS 26.7, in Google Chrome without a window at
1440 by 900 pixels, driven by real pointer and keyboard events of the Chrome DevTools
Protocol, on 2026-12-15. The folder held three copies: the golden OSI model,
`examples/golden/osi-model/`; fixture 60, `tests/fixtures/valid/60-asset-on-a-canvas/`, with
drawings; and fixture 147, an order that crosses two lanes, which had the number 127 that day. The page recorded each error and
each violation of its policy.

The build changed between the sessions, as each corrected what the one before found. The
saves, the copy and the edits tried while only viewing ran on the second build; the pad after
a mode, the selected container, the time to show and the light theme on the third; the small
windows on the last. After the merge of the BPMN views of `develop`, one more session opened the
dialog on the lanes of fixture 147, on fixture 130, a BPMN diagram, and on fixture 60, and
asked the browser for the rectangle of each word and shape of the picture.

**The time to show.** In the OSI model, with two layers selected, the time from Ctrl Shift E
to the frame after the picture entered the dialog, 5 times with Escape between.

## What was found

| Step | Result |
|---|---|
| 4 Transport and 5 Session selected, **Save PNG** | A PNG of 864 by 524 pixels with the two layers alone |
| **3×**, **Save PNG** | A PNG of 1296 by 786 pixels |
| **Save SVG** | A file that `xmllint` reads as well formed |
| **Copy PNG** | "Copied the PNG. Paste it where you want it." |
| Server of fixture 60 | The drawing with its word under it, 152 by 201 units, a PNG of 304 by 402 pixels |
| The shop, a container of fixture 147 | The container with Take the order, Take the payment and the connector between them, 1632 by 332 units; the connector that leaves for the warehouse is not in it |
| The whole scene of fixture 147 at 3× | A PNG of 5136 by 2736 pixels |
| The BPMN diagram of fixture 130, the lanes and the drawings, each in the dialog | No word and no shape outside the picture; 14 words in the diagram |
| Alt R, then a drag over a layer | The view moved; nothing was selected |
| Delete, Ctrl Z, an arrow, a double click and the letters of the tools, while only viewing | The file unchanged, byte for byte |
| An arrow right, while only viewing | The view from 0 to 192 units, a tenth of 1920 |
| Tab, while only viewing | The focus on **Zoom out** |
| Alt Z, then a click on Transport | The top bar and the panels gone, the tools and the pad there, no style panel |
| **Show the panels** | The panels back; the pad 52 pixels from its box, as before |

| Measure | Values, in milliseconds | Median |
|---|---|---|
| The dialog Export image after its key | 13.5, 8.3, 8.0, 7.2, 8.2 | 8.2 |

No error and no violation of the policy was recorded on the first, the third and the last
builds. They were not read on the second.

## What was corrected

The first was met while building and the region of a picture while merging; the sessions
found the rest.

| Found | Correction |
|---|---|
| The policy of the page refused `blob:` pictures, so no PNG could be made | `img-src` allows `blob:`, for the address the page makes |
| The dialog's content was wider than its frame | Its fixed width was removed |
| What the last press said stayed after another choice | A choice clears it |
| A mode hid what had the focus, and the keys stopped answering | The canvas takes the focus |
| Tab stayed in the canvas while only viewing | Tab goes to the next control |
| The pad stayed where it was when the canvas changed size, far from its box | It is placed again on each change of size, with a test |
| At 360 by 640 pixels the dialog was wider and taller than the window, and **Save PNG** could not be reached | A dialog of the design system stays inside the window and scrolls; at 360 and at 320 pixels of width it has 15 pixels of room on each side |
| The region of a picture counted the words under a drawing only, so the label beside a vertical line, the label under a BPMN event and a lifeline could be cut; met while merging | The region asks the renderer where it draws each label (`labelRegion`), with a test |
| The dialog **Keys** was 918 pixels tall in a window of 900 | A column for each group: 602 pixels |

## What was not covered

*   A paste of the copied PNG into another program: the session read only what the dialog said.
*   The refusal of a PNG of more than 16,777,216 pixels: the largest scene tried stays under it
    at 3×.
*   Another browser than Chrome. **Copy PNG** shows only where the browser offers the clipboard
    for pictures.
*   A screen reader was not used. The picture of the dialog is an image named "The picture",
    and the modes are said in the status line.
