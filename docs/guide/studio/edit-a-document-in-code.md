---
title: "Edit a document in code"
type: guide
area: studio
date: 2026-12-12
summary: "Type in the code beside the studio's canvas, select in either, read each problem where it is, undo with the keys, let the studio save, and choose when the file changed on disk."
---

# Edit a document in code

The studio shows the text of the open document beside its canvas. You type LCL there, the
canvas and the count of problems follow, each problem is underlined where it is, and the
studio writes the file through `lonely-chart serve` one second after you stop. This page
edits the OSI Model in the code, breaks it and undoes the break, settles a change made on
disk at the same time, and lists what can go wrong. It starts where
[Open a document in the studio](open-a-document-in-the-studio.md) ends: `serve` running and
a document open.

## What happens when you type

```mermaid
flowchart LR
    code["the code<br/>CodeMirror"] -- "each change,<br/>as splices" --> core["the editor's core<br/>one history"]
    core -- "a transaction" --> worker["the compiler<br/>in a worker"]
    worker -- "diagnostics, plan" --> core
    core -- "the plan" --> canvas["the canvas"]
    core -- "the diagnostics" --> code
    core -- "the text, 1 s<br/>after the last edit" --> serve["lonely-chart serve"]
    serve -- "PUT with If-Match:<br/>written, or 412" --> disk[("the file")]
```

The diagram shows one edit. The code sends each change to [the editor's core](../../architecture/editor.md),
which keeps the one history of the document and sends the change to the compiler as a
transaction, even when the text no longer parses. The canvas draws the plan that comes back,
and the code underlines the diagnostics. One second after the last edit the studio sends the
text to `serve`, naming the version of the file it last saw, so a file that changed on disk
in the meantime is never written over.

## Open the code

A document opens with the canvas alone: the code is hidden until you ask for it, since most
of the work is done on the canvas. Press **Code** in the top bar, the button with `<>`, and
the code appears on the left, 480 pixels wide, beside the canvas:

![The studio with the OSI Model open: on the left the code, with line numbers, the keys in bold and the comments in italic, a long line wrapped under its content; on the right the canvas with the seven layers; the top bar says Saved and No problems, with the Code button pressed and Play](../../assets/studio/shell-light.jpg)

| Part | What it does |
|---|---|
| The save state, in the top bar | "Saved", "Saving" while a write waits or runs, or "Not saved" when a write failed or the file changed on disk |
| **Code**, in the top bar | Shows or hides the code. Pressed while the code is shown |
| The code | The text of the document, with the line numbers, a mark in the gutter for each line with a problem, and the problems underlined |
| The divider between the code and the canvas | Drag it, or give it the focus and press the arrows, to resize the code from 280 to 960 pixels; **Enter** folds the code |

The studio keeps the width of the code in the browser's storage for the page, under
`lonely-chart:studio:code`, so the code comes back as wide as you left it. It does not keep
whether the code was shown: each document opens with it hidden.

## Type, and see the canvas follow

Click in the code and type. This run, on 2026-12-12, served a folder `studio-run` holding a
copy of the OSI Model as `osi/document.lcl`, opened it in the studio, and replaced ", and
what TCP/IP implements" in the title, line 4, by ", edited in the studio". The save state
said "Saving", then "Saved" one second after the last key, and the top bar named the new
title. The file on disk had it:

```bash
sed -n 4p studio-run/osi/document.lcl
```

```text
  title: The OSI model, edited in the studio
```

The studio writes only the text you typed: every other byte of the file, its comments and
its spaces included, stays as it was.

## Read a problem where it is

Then an opening bracket `[` was typed before the title, and never closed. The text no longer
parses. The canvas keeps the last plan that compiled, the banner says which line breaks it,
the count of problems says "1 error", Play is gone, and the code underlines the place with a
mark in the gutter. Hovering over the underline shows the compiler's message and code:

![The studio with the title broken: the banner says The text does not parse at line 4 and The canvas shows the last plan that compiled; in the code, line 4 has a red mark in the gutter and a wavy underline, with a tooltip This collection continues on the next line, LCL-P010; the count of problems shows 1 error; the canvas still shows the seven layers](../../assets/studio/last-plan-light.jpg)

The studio saves a text that does not parse too, as a text editor would; the file on disk
said `  title: [The OSI model, edited in the studio` one second later. The message is the one
`lonely-chart validate` prints for that file:

```text
error[LCL-P010]: This collection continues on the next line. Close it on its line, or write it as a block with one item a line.
  --> studio-run/osi/document.lcl:4:10
  |
4 |   title: [The OSI model, edited in the studio
  |          ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
```

The count of problems opens the list of problems. Each one has **Show in the code**, which
shows the code if it was hidden, puts the cursor on the problem and gives the code the focus.

## Select in the code or on the canvas

The code and the canvas show one selection. Where you put the cursor in the code, the canvas
outlines the thing the cursor is in; where you click on the canvas, the code selects its
text. In this run, a click on **4 Transport** on the canvas outlined it, and the code
scrolled to line 47 and selected the item that draws it, `{entity: transport, shape:
rectangle, at: [760, 490], size: [400, 100], text: 4 Transport}`, while the focus stayed on
the canvas:

![The studio with Transport selected: on the canvas, a thin blue square outline 4 pixels outside the box 4 Transport; in the code, line 47, the item with entity transport, is selected and centered](../../assets/studio/selection-light.jpg)

The outline is one pixel wide and square, 4 pixels outside the shape, in the color of the
selection. A spotlight is a thick border on the shape, and the cursor of the player a dashed,
rounded ring, so the three never look alike, even to someone who does not see the blue.

| Where | What it selects |
|---|---|
| The cursor in an item of `appearances` | That appearance: its box is outlined |
| The cursor in an entity or a relation of `model` | That entity or relation: each box that shows it is outlined |
| The cursor anywhere else, such as `document` or a scene | Nothing |
| A click on a box or a connector of the canvas | The appearance that draws it, in the view on screen; its text is selected in the code |
| A click with **Shift** on a box, or **Tab** while the canvas has the focus | More boxes, or the next one: [Add, select, move, resize, turn, delete, copy, connect and type on the canvas](select-and-move-on-the-canvas.md) |
| A click on the empty canvas, or **Escape** while the canvas has the focus | Nothing |

After a click, a screen reader says what was selected, such as "Transport is selected.", or
"Nothing is selected." The cursor of the code says nothing more: the code is read as you
move in it. A part of a Mermaid drawing that the document does not name, such as the
diamond of a flowchart, is drawn by no appearance, so a click on it selects nothing.

## Undo with the keys

**Ctrl Z** (**Cmd Z** on a Mac) undid the bracket: the count said "No problems" again, Play
came back, and the file on disk was saved with the title as it was before the bracket.
**Ctrl Shift Z** or **Ctrl Y** redoes. Typing within half a second is one step of undo, so
one Ctrl Z takes back a word typed quickly, not one letter.

The code has no history of its own. Its changes enter the one history of the document,
which later holds the changes of the canvas and the inspector too, so Ctrl Z undoes the last
change whichever part of the studio made it. While an undo runs, the code takes no typing
for that instant, so a key pressed then cannot be lost between the two.

**Ctrl S** saves at once instead of after one second.

## When the file changes on disk

The studio reads the file every 1.5 seconds, as it did before it could edit. What it does
with a change depends on whether the studio has text it has not saved yet:

| The studio's text | The file changed on disk | What the studio does |
|---|---|---|
| Saved | Yes | Takes the file's text, as one step of undo, so Ctrl Z gives back the text before it |
| Not saved yet | Yes | Writes nothing, says "Not saved", and asks you to choose |
| Being written at that moment | Any | Reads again once its write has ended, so its own write is not taken for someone else's |

In this run a comment was typed at the end of the code, and before the second passed the
file was changed on disk, its `language: en` made `en-US`. The studio found the change at its
next read and stopped:

![The studio in a conflict: the save state says Not saved; a banner says The file changed on disk since the studio read it. Nothing is written until you choose, with the buttons Keep my version and Take the file's version; the code and the canvas are unchanged](../../assets/studio/conflict-light.jpg)

*   **Keep my version** writes the studio's text over the file. In this run the comment was
    written and `en-US` was gone.
*   **Take the file's version** puts the file's text in the code, as one step of undo. Ctrl Z
    then gives back your text, and the studio saves it again, so neither choice loses
    anything for good while the studio is open.

## Fold the code

Give the divider the focus with **Tab** and press the arrows: each moves it by 8 pixels, and
a screen reader says the width. In this run two presses of the right arrow made the code 496
pixels wide. **Enter** folds the code; the **Code** button is then not pressed, and pressing
it shows the code again at 496 pixels. **F6** and **Shift F6** move the focus between the
top bar, the code and the canvas, skipping the code while it is folded.

## Write what the canvas makes

The canvas writes ordinary code, in the canonical form, so a story can be started on the
canvas and finished in code, or the other way. How tea is made, made on the canvas from the
blank template with the tool **Box**, **Add a scene**, A and the inspector, is this file, but
for the template's comment:

```xml
<?xml version="1.0" encoding="UTF-8"?>
<lcl xmlns="https://github.com/ortisun/lonely-chart/lcl/1.0"
     xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
     xsi:schemaLocation="https://github.com/ortisun/lonely-chart/lcl/1.0 https://raw.githubusercontent.com/ortisun/lonely-chart/main/packages/contracts/lcl-1.0.xsd"
     version="1.0">
  <document id="how-tea-is-made" title="How tea is made" language="en"/>

  <model>
    <entities>
      <entity id="kettle" title="Kettle"/>
      <entity id="teapot" title="Teapot"/>
      <entity id="cup" title="Cup"/>
    </entities>
    <relations>
      <relation id="kettle-to-teapot" from="kettle" to="teapot"/>
      <relation id="teapot-to-cup" from="teapot" to="cup"/>
    </relations>
  </model>

  <views>
    <canvas id="canvas" size="1920, 1080">
      <appearances>
        <appearance entity="kettle" shape="rectangle" at="200, 440" size="320, 200"/>
        <appearance entity="teapot" shape="rectangle" at="800, 440" size="320, 200"/>
        <appearance relation="kettle-to-teapot" connector="elbow"/>
        <appearance entity="cup" shape="rectangle" at="1400, 440" size="320, 200"/>
        <appearance relation="teapot-to-cup" connector="elbow"/>
      </appearances>
    </canvas>
  </views>

  <stories>
    <story id="main" title="How tea is made">
      <scenes>
        <scene id="boil" title="Boil the water" view="canvas">
          <actions>
            <reveal target="kettle"/>
          </actions>
        </scene>
        <scene id="brew" title="Brew the tea" view="canvas">
          <actions>
            <reveal target="teapot"/>
            <reveal target="kettle-to-teapot"/>
          </actions>
        </scene>
        <scene id="pour" title="Pour a cup" view="canvas">
          <actions>
            <reveal target="cup"/>
            <reveal target="teapot-to-cup"/>
          </actions>
        </scene>
      </scenes>
    </story>
  </stories>
</lcl>
```

The canvas writes XML, the spelling of the blank template; a document of YAML gets the same
story in YAML. The same file written by hand compiles to the same plan, byte for byte:
`apps/studio/test/same-story.test.tsx` makes the story on the canvas and compares the two
plans at every run, and on 2026-12-12, in YAML, `lonely-chart build` gave both 5,012 bytes
with the same SHA-256 ([the note](../../verification/2026-12-12-the-same-story-twice.md)).
A box keeps the words of its thing when its **Text** is empty, so the code above writes no
`text`.

![The studio over How tea is made after the story was made on the canvas: Kettle, Teapot and Cup on one line with a connector between each, the code at the left with the three entities, the two relations and the appearances, the storyboard with Boil the water, Brew the tea and Pour a cup, and the first steps 3 of 3 done](../../assets/studio/the-same-story-twice-light.jpg)

## When it goes wrong

| What you see | Why, and what to do |
|---|---|
| "Not saved: The studio cannot reach lonely-chart serve. Start it again; the studio saves when it answers." | `serve` stopped. Start it again and open the address it prints; the text you typed is in the page until you leave it. **Retry**, beside the save state, tries again, and so does the next edit |
| "Not saved: " and a message of `serve` | `serve` refused the write, for example a text past 8 MiB ([Commands, `serve`](../../reference/commands.md#serve)). Retry after correcting what it names |
| "The file changed on disk since the studio read it. Nothing is written until you choose." | Another program saved the file while the studio had text it had not saved. Choose whose text to keep, as above |
| The browser asks whether to leave the page | You are closing or reloading the studio while a write waits, runs or failed. Stay, and leave when the save state says "Saved" |

## Limits

*   **The cursor of the code selects one thing.** The canvas selects several, with Shift,
    and moves them ([Add, select, move, resize, turn, delete, copy, connect and type on the canvas](select-and-move-on-the-canvas.md)).
*   **A change of a file the document reads opens the document again.** When a Mermaid file
    of a view changes on disk, the studio waits until its own text is saved, then opens the
    document again with the new file, and the history of undo starts over.
*   **No completion, no search and no folding of the text.** The code is a plain editor of
    XML or YAML, highlighted in the spelling of the document, with the diagnostics of the
    compiler.
*   **Tab does not indent.** It moves the focus, as everywhere on the page, so the keyboard
    can always leave the code; type spaces to indent.
*   **One document at a time**, in one tab. Two tabs of the studio on the same file each
    see the other's writes as a change on disk.

## What was measured

On 2026-12-12, in Google Chrome, under the content security policy of the page and with no
message in its console: a key changed the count of problems 15.9 milliseconds later
(median of 20), and the text reached the file on disk 1.04 seconds after the last key
(median of 5). A click in the code outlined the box 15.9 milliseconds later (median of 21),
and a click on the canvas outlined it within 28 milliseconds, as Playwright measured it
([the selection](../../verification/2026-12-12-the-selection-in-the-studio.md)). The studio's script grew by 389,374 bytes, 120,650 with gzip, for CodeMirror
([the note](../../verification/2026-12-12-the-code-editor-of-the-studio.md)).

## Related pages

*   [Open a document in the studio](open-a-document-in-the-studio.md): `serve`, the top bar,
    and the states of the canvas.
*   [Add, select, move, resize, turn, delete, copy, connect and type on the canvas](select-and-move-on-the-canvas.md): the canvas as a tool,
    and the code that follows it.
*   [The studio](../../reference/studio.md): the code region, the save states, the keys and
    the key of the browser's storage.
*   [The shell of the studio](../../architecture/studio.md): how the code, the editor's core
    and `serve` keep one text.
*   [The editor's core](../../architecture/editor.md): the history the code writes into.

## History

| Date | What changed |
|---|---|
| 2026-12-13 | How tea is made is drawn with the tool **Box**. |
| 2026-12-13 | The code is hidden when a document opens, and **Code** shows it; a connector the canvas makes is an elbow. |
| 2026-12-13 | Write what the canvas makes: How tea is made in XML, the spelling the canvas writes from the blank template. |
| 2026-12-12 | The code is highlighted as XML or as YAML, by the spelling of the document ([decision record 39](../../architecture/decisions/0039-xml-is-the-primary-syntax-of-lcl-and-its-xsd-the-normative-contract.md)). |
| 2026-12-12 | Write what the canvas makes: How tea is made, the same plan from the canvas and from code ([the note](../../verification/2026-12-12-the-same-story-twice.md)). |
| 2026-12-12 | The canvas selects several things and moves them, on its own page ([Select, move, resize, turn, delete, copy and type on the canvas](select-and-move-on-the-canvas.md)). |
| 2026-12-12 | The code and the canvas show one selection ([the note](../../verification/2026-12-12-the-selection-in-the-studio.md)). |
| 2026-12-12 | First written, with the code editor of the studio ([the note](../../verification/2026-12-12-the-code-editor-of-the-studio.md)). |
