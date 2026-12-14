---
title: "Open a document in the studio"
type: guide
area: studio
date: 2026-12-12
summary: "Start lonely-chart serve, open a document in the studio, watch it follow the file as another editor saves it, read its problems, move between regions with F6, and know each state."
---

# Open a document in the studio

The studio is the page where a story is seen while it is written. `lonely-chart serve`
carries it inside the binary, so it needs nothing installed and nothing from the network.
Today it opens one document of the folder, shows its code beside the end of a scene,
counts its problems, offers Play, saves what you type, and follows the file each time another
editor saves it. This page opens the OSI Model in the studio, changes the file under it, and
lists every state the studio can be in. Editing in the studio's own code is
[Edit a document in code](edit-a-document-in-code.md).

## What it does

```mermaid
flowchart LR
    editor["a text editor"] -- "saves" --> folder["the folder<br/>*.lcl"]
    folder -- "read every 1.5 s,<br/>304 when unchanged" --> serve["lonely-chart serve"]
    serve -- "the text, its version,<br/>the files of its folder,<br/>the texts it reads" --> page["the studio's page"]
    page -- "the text and<br/>the texts it reads" --> worker["the compiler<br/>in a worker"]
    worker -- "diagnostics, plan" --> page
```

The diagram shows the loop. The page asks `serve` for the document every 1.5 seconds, naming
the version it last read, so an unchanged file costs an empty answer. With the document come
the texts of the files it reads, such as the Mermaid file of a view. A change goes to the
compiler, the same code as `lonely-chart validate`, running in a worker of the page, and the
canvas and the count of problems show its answer. What you type in the studio's code goes
the other way, written through `serve`
([Edit a document in code](edit-a-document-in-code.md)).

## Open a document

Start the server on the folder of your documents. From a clone of the repository, run it as
`cargo run -q -p lonely-chart -- serve <folder>`. This run, on 2026-12-12, served a folder
`follow` holding a copy of the OSI Model as `osi/document.lcl`:

```bash
lonely-chart serve follow --port 4790
```

```text
Serving `follow` at http://127.0.0.1:4790/e7a7b9e0a68881ac4871ff0a37e5d8b4/
Open http://127.0.0.1:4790/e7a7b9e0a68881ac4871ff0a37e5d8b4/studio/ to start a story or edit one in the studio, or the first address to play the documents. Both work for this session only. Press Control-C to stop.
```

Open the first address. Each document of the list has a link **Open in the studio** beside
the link that plays it; the second address, which ends with `studio/`, opens the studio's
home page, which lists the same documents and starts a new story from a template
([Start a story from the home page](start-a-story-from-the-home-page.md)):

```text
The OSI model, and what TCP/IP implements    osi/document.lcl · Open in the studio
```

The link leads to `/<secret>/studio/?path=osi/document.lcl`. The studio reads the document,
compiles it, shows its code on the left and draws the end of its first scene on the right,
with the inspector beside it and the storyboard under it:

![The studio with the OSI Model open: the top bar names All documents, the title of the document and the scene Seven layers, says Saved and No problems, with the Code button pressed and Play; the code of the document is on the left and the canvas on the right shows the seven layers, from 7 Application at the top to 1 Physical at the bottom](../../assets/studio/shell-light.jpg)

The top bar holds, from the left:

| Part | What it does |
|---|---|
| **All documents** | Goes back to the list of the folder |
| The title of the document, then the scene | Where you are: the title of the plan and the scene the canvas shows, the first scene of the first story until another card is chosen in the storyboard, named by the story's title too when it has one |
| The save state | "Saved", "Saving" or "Not saved" ([Edit a document in code](edit-a-document-in-code.md)) |
| The count of problems | "No problems", or the number of errors and warnings with an icon for each; pressed, it opens the list of problems, each with its severity, code, line, column, message and **Show in the code** |
| **Code**, **Inspector**, **Storyboard** | Show or hide the code, the inspector and the storyboard |
| **Play** | Opens the document in the player of `serve`. Shown only while the document compiles without an error, because the player compiles the same file |

## Edit the file elsewhere, and see the studio follow

Keep the studio open, edit the document in another text editor and save. Within 1.5 seconds
the studio reads the new text, puts it in its code and redraws. In this run the title of the copy was changed to "The
OSI model, edited on disk" and saved: the top bar named it at the next read.

Then the title was opened with `[` and never closed, and saved. The text no longer parses, so
the studio keeps the last plan that compiled on the canvas, says which line breaks it, counts
one error, underlines the place in its code and hides Play. The same happens when the break
is typed in the studio, as in this screenshot from
[Edit a document in code](edit-a-document-in-code.md):

![The studio with the text broken: a banner says The text does not parse at line 4, with the compiler's message, and The canvas shows the last plan that compiled; the code underlines line 4 and shows the message in a tooltip; the count of problems shows 1 error and Play is gone; the canvas still shows the seven layers](../../assets/studio/last-plan-light.jpg)

The message is the one `lonely-chart validate` prints for the same file:

```text
error[LCL-P010]: This collection continues on the next line. Close it on its line, or write it as a block with one item a line.
  --> follow/osi/document.lcl:4:10
```

While the studio has text it has not saved, it does not take a change from disk: it says
"Not saved" and asks whose text to keep
([When the file changes on disk](edit-a-document-in-code.md#when-the-file-changes-on-disk)).

Saving the corrected file removed the banner and gave back "No problems" and Play at the
next read.

## Open a document with a Mermaid view

A view of kind `mermaid` draws its parts from a Mermaid file beside the document
([Draw a view from a Mermaid file](../language/draw-a-view-from-a-mermaid-file.md)). The
studio draws it as the player does: `serve` reads the file with the document and gives its
text to the studio, and the studio follows that file too. This run, on 2026-12-12, served a
folder `order` holding fixture 82, `document.lcl` and `diagrams/order.mmd`, and opened
`document.lcl` in the studio:

![The studio with How an order is paid open: the top bar names the scene the-steps and says Saved and No problems, with Play; the code of document.lcl is on the left, and the canvas shows the flowchart of diagrams/order.mmd, Cart, the diamond In stock? with yes and no, Take the payment, Back order and Mail](../../assets/studio/mermaid-view-light.jpg)

Then `diagrams/order.mmd` alone was saved as a flowchart of two boxes, `cart` and `pay`,
which no longer holds the box `check` and the edge `check>pay` that the document binds. At
the next read the count of problems said "2 errors", the same two errors `lonely-chart
validate` prints for the folder. Restoring the file gave back "No problems". A change of the
Mermaid file opens the document again with the new text, once the studio's own text is
saved, and the history of undo starts over.

## Move between the regions

The studio's regions are the top bar, the code, the canvas, the inspector and the
storyboard. **F6** moves the focus to the next region and **Shift F6** to the one before,
wrapping, as in a browser's window, and skipping a region while it is folded; a screen reader
names each region, "Top bar", "Code", "Canvas", "Inspector" and "Storyboard", when it takes
the focus. **Tab** moves
between the controls inside a region.

## The states of the studio

Each surface of the studio has a state that says what to do
([design 2](../../architecture/designs/02-the-studio-and-the-player.md), contract 4). The
showroom shows each of them in both themes, in its section
[Studio controls](../player/browse-the-showroom.md#see-the-controls-of-the-studio).

| State | What the canvas says | When |
|---|---|---|
| No document | "No document is open. Choose one in the list of documents of this folder." with **Choose a document** | The address has no `?path=` |
| Opening | "Opening osi/document.lcl…" | Only after 300 milliseconds, so a quick open shows no flash |
| Could not be opened | "The document could not be opened." with what failed and **Choose a document** | The path is not a document of the folder, the file is not UTF-8, or the module of the compiler could not be loaded |
| Does not compile | "The document does not compile yet." with its first error and "Correct it in the code; the studio saves it." | The document was opened with an error, so there is no plan to show |
| No scene | "This document has no scene to show yet." | It compiles, but has no story with a scene |
| On the canvas | The end of the scene chosen in the storyboard, the first at first | It compiles |
| Last plan kept | The banner of the screenshot above | The text stopped parsing after a plan was shown |
| Not saved | A banner, "Not saved:" and why, with **Retry** beside the save state | A write through `serve` failed |
| Changed on disk | A banner, "The file changed on disk since the studio read it. Nothing is written until you choose." with **Keep my version** and **Take the file's version** | The file changed on disk while the studio had text it had not saved |

When `serve` stops, a banner says "lonely-chart serve does not answer. Start it again; the
studio reads the file as soon as it answers." The studio keeps polling and removes the banner
when the server answers. A server started again has a new secret, so its studio is at the new
address it prints.

## When it goes wrong

| What you see | Why, and what to do |
|---|---|
| "There is no document drafts/payment.lcl in the folder that lonely-chart serve serves." | The path of the address is not a document of the folder: it was moved, renamed or misspelled. Choose it again from the list |
| "The studio cannot reach lonely-chart serve. Start it again, then reload this page." | The server stopped before the studio first read the document. Start it, and open the new address it prints |
| `There is nothing at this address.` | The address is from an earlier run of `serve`, whose secret is gone. Copy the address again |
| `LCL-R042` in the studio for a Mermaid view that `validate` draws | The Mermaid file is not one the compiler reads as text: past 1 MiB, not UTF-8, or holding a NUL character. `validate` says which with `LCL-R033` ([Diagnostics](../../reference/diagnostics.md#lcl-r042-the-mermaid-file-of-a-view-was-not-read-here)) |
| `LCL-R004` in the studio for a file the command line finds | The file is under a folder whose name starts with a dot, or past the first 10,000 files of the document's folder, which the studio is not told of ([Commands, `serve`](../../reference/commands.md#serve)) |

## Limits

*   **It edits in code, on the canvas and in the inspector.** The canvas has the tools of
    [Add, select, move, resize, turn, delete, copy, connect and type on the canvas](select-and-move-on-the-canvas.md),
    and the inspector changes properties
    ([Change properties in the inspector](change-properties-in-the-inspector.md)); the
    storyboard chooses and orders the scenes
    ([Tell the story in the storyboard](tell-the-story-in-the-storyboard.md)), and adds actions
    and choices; the asset drawer places drawings
    ([Place an asset from the drawer](place-an-asset-from-the-drawer.md)); the home page
    starts a story from a template ([Start a story from the home page](start-a-story-from-the-home-page.md)).
*   **One scene at a time.** The canvas shows the end of the scene chosen in the storyboard.
    Play shows the whole story.
*   **Served only.** The studio works under `serve`, which gives it the document; it is not
    a file to open alone, as [the offline file](../player/share-a-story-as-one-file.md) is.

## What was measured

On 2026-12-12, in Google Chrome, the studio opened the OSI Model with no message in the
console, under the content security policy of the page, followed an edit of the file and a
break of its text within one read, and moved the focus with F6
([the note](../../verification/2026-12-12-the-shell-of-the-studio.md)).

## Related pages

*   [Edit a document in code](edit-a-document-in-code.md): type in the studio, undo, and
    settle a change on disk.
*   [The studio](../../reference/studio.md): its addresses, files, policy, states and keys.
*   [The shell of the studio](../../architecture/studio.md): how the page, the worker and
    `serve` fit together.
*   [Preview a folder with serve](../player/preview-a-folder-with-serve.md): the server the
    studio runs under, and what it refuses.

## History

| Date | What changed |
|---|---|
| 2026-12-12 | `serve` prints the address of the home page, and the home page starts a story from a template. |
| 2026-12-12 | The asset drawer is built; the home page and the templates are next. |
| 2026-12-12 | The storyboard chooses the scene the canvas shows, and F6 reaches the inspector and the storyboard ([Tell the story in the storyboard](tell-the-story-in-the-storyboard.md)). |
| 2026-12-12 | The inspector changes properties ([Change properties in the inspector](change-properties-in-the-inspector.md)). |
| 2026-12-12 | The canvas moves what is selected ([Select, move, resize, turn, delete, copy and type on the canvas](select-and-move-on-the-canvas.md)). |
| 2026-12-12 | The canvas selects, as the code does ([the note](../../verification/2026-12-12-the-selection-in-the-studio.md)). |
| 2026-12-12 | The studio shows the code beside the canvas and saves what is typed, so the screenshots, the top bar, the regions, the states and the limits are rewritten ([the note](../../verification/2026-12-12-the-code-editor-of-the-studio.md)). |
| 2026-12-12 | The studio draws a Mermaid view from its file and follows that file, with a run on fixture 82 ([the note](../../verification/2026-12-12-mermaid-views-in-the-studio.md)). |
| 2026-12-12 | First written, with the shell of the studio ([the note](../../verification/2026-12-12-the-shell-of-the-studio.md)). |
