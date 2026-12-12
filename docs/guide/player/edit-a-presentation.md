---
title: "Edit a presentation"
type: guide
area: player
date: 2026-12-12
summary: "Open the source of a story beside its stage with Edit or E, in serve or an offline file, see each change at the same moment, save it to the folder or a new copy, and go on."
---

# Edit a presentation

Every presentation edits its own source. In the page that `lonely-chart serve` sends for a
document, and in the offline file that `build --html` writes, **Edit** opens the text of the
document in LCL beside the stage. Each change compiles in the page and shows in the story
at the scene and the moment you were watching. A save writes the text back to the file of
the folder, or writes a new copy of the offline file. This page edits the OSI Model both
ways, then says what fails and why.

## What it does

```mermaid
flowchart LR
    key["Edit or E"] --> panel["the source,<br/>beside the stage"]
    panel -- "500 ms after the typing stops" --> compiler["the compiler,<br/>in the page"]
    compiler -- "a plan" --> story["the story, at the<br/>same scene and moment"]
    compiler -- "errors" --> marks["underlined, listed;<br/>the story keeps the<br/>last version that worked"]
    panel -- "serve: a second later,<br/>Ctrl or Cmd S" --> disk["the file of the folder"]
    panel -- "offline file: Save a copy…" --> copy["a new HTML file,<br/>with the new text and plan"]
```

The diagram shows the loop: the text goes to the compiler in the page, the compiler's plan
goes to the story, and a save goes to the folder or to a new file. The compiler is the one of
the command line, built as WebAssembly, so a diagnostic in the page is the one `validate`
prints ([the compiler](../../reference/compiler.md)).

| | In `serve` | In an offline file |
|---|---|---|
| The text comes from | The file of the folder, read when **Edit** is first pressed | The file itself, which carries it |
| A save writes | The file of the folder, one second after the last key, or at once on Control-S, Command-S or **Save** | A new HTML file you choose, on **Save a copy…**, Control-S or Command-S; then the same file on each **Save** |
| A change on disk meanwhile | Held for you: **Keep my version** or **Take the file's version** | Not possible: the page is its own copy |
| Network | Only to `serve`, on this computer | None |

## Edit a document in serve

1.  Start the server on the folder of the document. This run used a copy of the OSI Model
    alone in a folder `edit-demo`:

    ```bash
    lonely-chart serve edit-demo
    ```

    ```text
    Serving `edit-demo` at http://127.0.0.1:4747/<secret>/
    Open http://127.0.0.1:4747/<secret>/studio/ to start a story or edit one in the studio, or the first address to play the documents. Both work for this session only. Press Control-C to stop.
    ```

2.  Open the first address and choose the document. The player plays it, as in
    [Play a story](play-a-story.md). Go to the scene you want to change: here
    **Down the sender**, the third.

3.  Press **Edit**, beside **Export frame**, or press E. The story pauses, the source opens
    on the left with the cursor on the definition of the current scene,
    `<scene id="down-the-sender"`, and the focus moves into it. The text is highlighted in
    its spelling: XML here, as for every golden presentation, and YAML for a `.lcl` file
    ([Write a document in XML](../language/write-a-document-in-xml.md)).

4.  Change the text. This run added ", layer by layer" to the title of the scene:

    ```xml
            <scene id="down-the-sender" title="Down the sender, layer by layer" covers="follow-encapsulation">
    ```

    Half a second after the last key, the list of scenes reads "Down the sender, layer by
    layer", still at scene 3 and 1.5 seconds, paused. The line under the title of the panel
    reads "Not saved", then "Saved to document.lcl.xml." a second later.

5.  Check the file. It holds the new title, and the rest of its bytes, comments included,
    are as they were:

    ```bash
    grep -n "Down the sender" edit-demo/document.lcl.xml
    ```

    ```text
    165:        <scene id="down-the-sender" title="Down the sender, layer by layer" covers="follow-encapsulation">
    ```

6.  Press Control-Enter or Command-Enter to play the scene from its start, or close the
    source with **Close** or Escape: the story stays paused where it is, and the focus
    returns to **Edit**.

A document that has an error opens the same way: its page shows "This document cannot be
played", "Correct the errors in the source, beside: the story plays as soon as it compiles."
and the source already open. The story starts as soon as the text compiles.

## Edit an offline file

1.  Write the offline file:

    ```bash
    lonely-chart build --html examples/golden/osi-model
    ```

    ```text
    Wrote `examples/golden/osi-model/document.plan.json`.
    Wrote `examples/golden/osi-model/document.html`.
    Each offline file carries the text of its document, comments included, to edit it. Write one without it for an audience with `--play-only`.
    Checked 1 file: no problems. Built 1 plan.
    ```

2.  Open `document.html` in a browser, from the disk. Press **Edit** or E. The first time,
    the page decodes the compiler it carries, which takes a moment.

3.  Change the text, as in `serve`. The story shows each change that compiles at once. The
    line under the title stays "Not saved": an offline file cannot write itself.

4.  Press **Save a copy…**, or Control-S or Command-S. In Chrome and Edge, the browser asks
    where to save, offering `document.html`; choose a new name, such as `copy.html`. The line
    reads "Saved to copy.html.", and **Save** then writes to that same file, without asking
    again.

    In Firefox and Safari, which have no such dialog, the button reads **Download a copy**,
    and the browser downloads the file. The line reads "Downloaded a copy, document.html.
    This page is unchanged: open the new file to keep editing it."

5.  Open the copy. It plays the edited story and carries the edited text, so you can edit it
    and save it again. It is the file `build --html` would write from the same text.

While the text has errors, a copy is saved with the last version of the story that
compiled; with no such version, the copy is refused with "Not saved: a copy needs a version
of the story that compiles. Correct the errors first."

## Write a file only to show

The offline file carries the text of its document, comments included, so anyone who has
the file can read them. To send a story to an audience, write it without the text and the
compiler:

```bash
lonely-chart build --html --play-only payment.lcl
```

```text
Wrote `payment.plan.json`.
Wrote `payment.html`.
Checked 1 file: no problems. Built 1 plan.
```

That file has no **Edit**, makes no request, and does not hold the comment
`# Draft: ask the payments team before sharing.` that the document holds. For the OSI
Model it is 587,887 bytes, against 1,946,901 for the editable file
([the note](../../verification/2026-12-12-editing-a-presentation.md)).

## Read the panel

| Part | What it does |
|---|---|
| **Source of the story** and the file name | The document being edited, by its path in `serve` or its name in the file |
| **Save** / **Save a copy…** / **Download a copy** | Saves now. The primary button of the panel |
| **Close** | Closes the source, as Escape does inside it, and leaves the story paused |
| The line of state | Empty while nothing changed; "Not saved", "Saving…", "Saved to …", or "Not saved." and why, with **Retry** |
| The problems | "1 error: the story shows the last version that worked." and one button for each of the first five errors, "Line 153: …", which puts the cursor there |
| The source | CodeMirror, with the colors of the page's theme, each error underlined and marked in the gutter |
| The help | The keys, and in an offline file the reminder that the text travels with the file |
| The splitter | Drag it, or focus it and press Left and Right arrow (16 pixels a step), Home or End. Below 800 pixels the source stacks under the stage |

A screen reader hears "No problems. The story shows your change." or "1 error, line 153.
The story shows the last version that worked." after each compile, and each save.

## When it goes wrong

| What you see | Why, and what to do |
|---|---|
| "The file changed on disk since this page read it. Keep your version, or take the file's." with **Keep my version** and **Take the file's version** | Another editor saved the file after this page read it. **Keep my version** writes your text over it; **Take the file's version** loads the file and plays it |
| "Not saved. The page cannot reach lonely-chart serve. Start it again, then save again." | `serve` stopped. Start it again; the address changes with each start, so open it again from the new address, after copying your text if the page was closed |
| "The source cannot be opened. …" | The page could not read the document or load the compiler; the message says which. Reload the page |
| "This file does not carry the compiler, so it cannot be edited." | The file was built with `--play-only`. Build it again without it |
| The browser asks to confirm leaving the page | The source has changes not saved. Save, or leave and lose them |
| The underline stays after a fix | The page compiles 500 milliseconds after the last key. Stop typing a moment |

## Limits

*   **One document.** The source of the document opens, not the libraries it imports nor the
    Mermaid files it reads, which the page reads but does not save.
*   **The page of serve does not follow the file.** A change made in another editor is seen
    at the next save, as a conflict; reload the page to start from the file. The studio
    follows it ([Open a document in the studio](../studio/open-a-document-in-the-studio.md)).
*   **No canvas editing here.** Moving a box, the inspector and the storyboard are in
    [the studio](../studio/edit-a-document-in-code.md).
*   **Tried in Chrome only.** The dialog to save a file is driven by a test in Chrome; the
    download of Firefox and Safari is tested in a simulated page, not in those browsers
    ([the note](../../verification/2026-12-12-editing-a-presentation.md)).
*   **The page of `pnpm player` has no editor:** it plays a plan of the repository.

## Related pages

*   [Share a story as one file](share-a-story-as-one-file.md): the offline file and what it
    carries.
*   [Preview a folder with serve](preview-a-folder-with-serve.md): the server and its
    refusals.
*   [The player](../../reference/player.md#the-editor-of-the-source): every part of the panel.
*   [The commands](../../reference/commands.md#build): `build --html --play-only`.
*   [Design 28](../../architecture/designs/28-edit-a-presentation.md) and
    [decision record 37](../../architecture/decisions/0037-an-offline-file-carries-its-source-and-the-compiler.md):
    why it is built this way.

## History

| Date | What changed |
|---|---|
| 2026-12-12 | First written, with the editor of a presentation ([the note](../../verification/2026-12-12-editing-a-presentation.md)). |
| 2026-12-12 | The OSI Model is edited in XML, its primary spelling, which the source is highlighted in ([decision record 39](../../architecture/decisions/0039-xml-is-the-primary-syntax-of-lcl-and-its-xsd-the-normative-contract.md)); the line of the file was checked on a copy, the page in the browser was not run again. |
