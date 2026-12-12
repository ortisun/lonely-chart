---
title: "Export a frame"
type: guide
area: player
date: 2026-12-12
summary: "Save the frame on screen as an SVG, a PNG or a PDF with Export frame, read the name of the file, and know what each format keeps and refuses."
---

# Export a frame

**Export frame** saves what the canvas shows now as a file: an SVG to edit or put on a web
page, a PNG to paste into a slide or a chat, or a PDF to print. This page exports the last
scene of the OSI Model in the three formats, explains the name each file gets, and says what
each format keeps, what it refuses and why.

## What it does

The menu is at the end of the header of the player, in the page of `pnpm player`, in the
pages of [`serve`](preview-a-folder-with-serve.md), in the
[offline file](share-a-story-as-one-file.md), and in a story opened from the
[showroom](browse-the-showroom.md). It saves the frame on screen: the story at its current
time, or what you explore. Opening the menu pauses the story, so the frame you choose is the
frame you see.

| Item | What you get | Theme |
|---|---|---|
| **SVG, vector** | A drawing of shapes and text, sharp at any size, which a vector editor opens | The one on screen |
| **PNG, image** | A picture of 2 pixels a unit of the scene: 3,840 by 2,160 pixels for a camera of 1,920 by 1,080 | The one on screen |
| **PDF, light, for printing** | One page of the size of the camera, drawn as vectors, with fonts every PDF reader holds | Always light |

Every format draws each label, even one too small to draw on a small screen, and none draws
the ring of the keyboard cursor. A spotlight and its dimming are kept: they are part of what
the scene says.

## How it works

The player asks the renderer to draw the frame again into an `<svg>` element of its own, out
of the page. The SVG file is that element. The PNG is the browser's drawing of the same SVG
on a canvas. The PDF is written from the elements of that SVG, drawn again in the light
theme, by a small writer of PDF in the renderer that reads only the shapes the renderer
makes ([exporting a frame](../../architecture/runtime-and-player.md#exporting-a-frame)).
Nothing leaves the browser: the file goes from the page to the browser's downloads.

## Export the last scene of the OSI Model

1.  Start the player and open the OSI Model, or open its offline file:

    ```bash
    pnpm player
    ```

    Then open `http://127.0.0.1:5173/play.html?plan=/plans/examples/golden/osi-model/document.plan.json`.

2.  Choose **What TCP/IP implements** in the list of scenes and let it play to its end, or
    drag the time slider to the end.

3.  Press **Export frame**. The menu opens on **SVG, vector**, and the story pauses if it
    was playing. With the keyboard: Tab to the button, then Enter, Space or Down arrow.

4.  Choose **PNG, image**: click it, or press Down arrow and Enter. The line beside the
    button says what was made, and the browser saves the file, or asks where to save it:

    ```text
    Made the-osi-model-and-what-tcp-ip-implements-what-tcp-ip-implements.png. Your browser saves it.
    ```

    ![The player in the light theme at the end of the last scene of the OSI Model, the TCP/IP transport and internet layers in focus. At the top right the line Made the-osi-model-and-what-tcp-ip-implements-what-tcp-ip-implements.png. Your browser saves it., the button Export frame, and its menu open below it with SVG, vector, then PNG, image highlighted, then PDF, light, for printing.](../../assets/player/export-frame-light.jpg)

5.  Do the same with **SVG, vector** and **PDF, light, for printing**. The three files of
    this scene, from a run in Chrome 158 on 2026-12-12
    ([the note](../../verification/2026-12-12-scene-export.md)):

    | File | Size | Time to make |
    |---|---|---|
    | `the-osi-model-and-what-tcp-ip-implements-what-tcp-ip-implements.svg` | 8,018 bytes | under 1 millisecond |
    | `the-osi-model-and-what-tcp-ip-implements-what-tcp-ip-implements.png` | 415,328 bytes | 132 milliseconds |
    | `the-osi-model-and-what-tcp-ip-implements-what-tcp-ip-implements.pdf` | 10,300 bytes | 2 milliseconds |

    A reader of PDF shows the title of the scene, and the page is the scene at 0.75 point a
    unit. Poppler's `pdfinfo` on the PDF:

    ```bash
    pdfinfo the-osi-model-and-what-tcp-ip-implements-what-tcp-ip-implements.pdf
    ```

    ```text
    Title:           The OSI model, and what TCP/IP implements: What TCP/IP implements
    Producer:        lonely-chart
    Tagged:          no
    Form:            none
    JavaScript:      no
    Pages:           1
    Page size:       1440 x 810 pts
    File size:       10300 bytes
    PDF version:     1.7
    ```

    (`pdfinfo` prints a few more lines, all `no`.) The page, as Poppler draws it:

    ![The PDF of the last scene of the OSI Model as Poppler draws it: the seven OSI layers on the left in rounded boxes, the four TCP/IP layers on the right, gray arrows labeled covers from each TCP/IP layer to the layers it covers, and the transport and internet layers drawn with a blue border, the others dimmed.](../../assets/player/osi-model-pdf-light.jpg)

## Read the name of a file

The name says which frame the file holds, so two exports of one story never take the same
name by accident:

| Part | When | Example |
|---|---|---|
| The title of the document | Always, in lowercase words joined by hyphens, cut after its last whole word within 60 characters | `the-osi-model-and-what-tcp-ip-implements` |
| The scene | Always, by its identifier | `-seven-layers` |
| `-at-<seconds>s` | Before the end of the scene | `-at-1-2s`, at 1.2 seconds |
| `-exploring-<entity>` | While exploring an entity | `-exploring-transport` |
| `-dark` | An SVG or a PNG in the dark theme; never a PDF, which is always light | `-dark` |

So an SVG at 1.2 seconds into the first scene is
`the-osi-model-and-what-tcp-ip-implements-seven-layers-at-1-2s.svg`.

## What each file holds

| Format | Holds | Does not hold |
|---|---|---|
| SVG | The shapes and labels as elements, text as text, a `<title>` with the document and the scene and a `<desc>` with what the outline says is shown, for a screen reader | A script, a link, an embedded font, the cursor ring |
| PNG | The pixels of the SVG, in sRGB, as the browser draws them | Words a screen reader reads: give it a text yourself where you paste it |
| PDF | Vector shapes, text in Helvetica that a reader can select and search, the title, the language | An embedded font, a link, an action, a form, a script, tags for a screen reader |

## When it goes wrong

| What you see | Why, and what to do |
|---|---|
| `The PDF was not made. The text "Δ latency" holds "Δ" (U+0394), which the fonts of a PDF without embedded fonts do not hold. Export the scene as SVG or PNG.` | The PDF uses the standard fonts every reader holds, which have only the characters of Windows-1252. A Greek letter, an arrow or an emoji in a label cannot be drawn there, and the export refuses rather than draw a wrong character. Export SVG or PNG, which draw every character the browser draws |
| `The PDF was not made. The scene holds an image, which the PDF export does not draw. Export it as SVG or PNG.` | An image of a timeline is not drawn into a PDF. Export SVG or PNG |
| `<file>.png was not made. The PNG would be 5000 by 4000 pixels, more than a browser draws on one canvas. Export it as SVG, or at a smaller scale.` | The camera is so large that its PNG would pass 16,777,216 pixels. Export SVG, which has no size limit |
| `Making <file>…` stays | The browser is drawing a large PNG. It ends by itself; nothing else waits on it |
| Nothing is saved | The browser may block downloads from a page, or ask first. Allow downloads for the page, then choose again |

## Limits

*   **The browser chooses where the file goes.** The page cannot know whether it was saved,
    so the line says "Your browser saves it", never "Saved".
*   **No command draws a picture.** The command line has no export: open the story in the
    player, from `serve` or the offline file, and use **Export frame**.
*   **One frame at a time.** A handout of every scene, and a video, are not built.
*   **A PNG differs between systems.** The browser draws its text with the fonts of the
    machine, so two machines give different bytes.
*   **An SVG names fonts, it does not carry them.** It asks for the families of the theme,
    such as `system-ui`, so another machine may draw its text with another font.
*   **The PDF is not tagged, and not PDF/A.** A screen reader reads its text without its
    structure, and an archive that requires PDF/A refuses it.
*   **Tried in Chrome 158 only.** Firefox and Safari have not been tried.

## Related pages

*   [The player, Export frame](../../reference/player.md#export-frame): every rule of the
    menu, its keys and its messages.
*   [The runtime and the player](../../architecture/runtime-and-player.md#exporting-a-frame):
    how the three formats come from one drawing.
*   [Design 22](../../architecture/designs/22-scene-export.md) and
    [decision record 28](../../architecture/decisions/0028-a-frame-exports-from-the-renderers-svg-and-the-pdf-is-written-by-hand.md):
    what was decided and why.

## History

| Date | What changed |
|---|---|
| 2026-12-12 | First written, with **Export frame** ([design 22](../../architecture/designs/22-scene-export.md)). |
