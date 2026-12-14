---
title: "Start a story from the home page"
type: guide
area: studio
date: 2026-12-12
summary: "Open the studio's home page, start a story from a template or from a blank canvas with a title of your own, find it again among your documents, and see what can go wrong."
---

# Start a story from the home page

The home page is the studio with no document open. It starts a story from one of four
templates: a blank canvas, "An order on the web" (a flow), "Parts of a whole" (layers and a
zoom) and "A process with a decision" (a choice that returns). Under them it lists the
documents of the folder, the most recently changed first, each with a link to open it in the
studio and, when it compiles, a link to play it. You type a title, the studio writes the
template under that title into a new file of the folder, then opens it. This page starts a
story about a café from "An order on the web" and lists what can go wrong.

## How a story starts

```mermaid
flowchart LR
    home["the home page"] -- "press a template" --> dialog["the dialog:<br/>Title, and the file it names"]
    dialog -- "Create, or Enter" --> made["the compiler writes the title<br/>into the template"]
    made --> written["serve writes a new file,<br/>at a name no file has"]
    written --> studio["the studio opens it"]
    studio -- "All documents" --> home
```

The diagram shows the loop: the home page, the dialog, the file, the studio, and the link
**All documents** in the studio's top bar, which leads back to the home page.

## Open the home page

1.  Serve a folder you can write in, here a folder that holds the OSI Model. An empty
    folder is served too, and the page then starts the first story in it:

    ```console
    $ lonely-chart serve stories
    Serving `stories` at http://127.0.0.1:58564/10080cc233f1517d8d3c31d41f5d2e56/
    Open http://127.0.0.1:58564/10080cc233f1517d8d3c31d41f5d2e56/studio/ to start a story or edit one in the studio, or the first address to play the documents. Both work for this session only. Press Control-C to stop.
    ```

2.  Open the second address, which ends with `studio/`. The first one is the list of
    `serve`, which plays the documents without the studio and links to this page.

The page shows four cards, each with the end of one of its scenes drawn as the studio draws
it, its pattern and its number of scenes, then **Your documents**:

![The studio's home page in the light theme: the title Start a story, four cards named Blank, An order on the web with three boxes joined by lines, Parts of a whole with three layers, and A process with a decision with a choice, each with its pattern and number of scenes, then Your documents with the OSI Model, its path golden/osi-model/document.lcl, changed 1 minute ago, and Play](../../assets/studio/home-light.jpg)

## Start from a template

1.  Press **An order on the web**, or move to it with Tab and press Enter. A dialog asks for
    the title, with the template's own title in the field and the focus in it.
2.  Type the title of your story, here `How a café takes an order`. Under the field the
    studio says the file it will write: "Saved as how-a-cafe-takes-an-order.lcl.xml in stories."
3.  Press **Create**, or Enter.

![The dialog Start from An order on the web over the home page: the field Title holds How a café takes an order, and under it Saved as how-a-cafe-takes-an-order.lcl in home-site, with Cancel and Create](../../assets/studio/home-dialog-light.jpg)

In the run of this page, the studio opened the new document 161 milliseconds after Enter,
with "How a café takes an order" in its top bar. The pictures were taken before the
templates were written in XML, on 2026-12-12, and show the name `.lcl` of that day; a new
document is now `.lcl.xml`, in XML, the primary spelling of LCL
([decision record 39](../../architecture/decisions/0039-xml-is-the-primary-syntax-of-lcl-and-its-xsd-the-normative-contract.md)). The file begins with the template under the new title, its
comments kept, as the test "is the template with the title as the document's title" of
`apps/studio/test/templates.test.ts` checks:

```xml
<?xml version="1.0" encoding="UTF-8"?>
<lcl xmlns="https://github.com/ortisun/lonely-chart/lcl/1.0"
     xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
     xsi:schemaLocation="https://github.com/ortisun/lonely-chart/lcl/1.0 https://raw.githubusercontent.com/ortisun/lonely-chart/main/packages/contracts/lcl-1.0.xsd"
     version="1.0">
  <document id="how-a-cafe-takes-an-order" title="How a café takes an order" language="en"/>

  <!-- A template of lonely-chart: a flow from left to right. Rename the boxes, change the words,
       and add a scene for each step you want to explain. -->
  <imports>
    <import assets="lonely-chart/shapes" version="0.1.0"/>
  </imports>
```

The document names its XSD by its address on GitHub, which answers 404 until the repository
is public, so an editor of XML checks it as it is typed once its files are associated with the
XSD ([Write a document in XML](../language/write-a-document-in-xml.md#have-an-editor-check-it-as-you-type)).

The title is the document's `title`, its `id` and the story's `title`. The rest is the
template: rename the boxes on the canvas, change the words in the inspector, and play it.
**All documents** in the top bar leads back to the home page, where the new story now stands
first, "changed just now".

## How a title names its file

| Title | File | Why |
|---|---|---|
| `How a café takes an order` | `how-a-cafe-takes-an-order.lcl.xml` | Letters without their accents and digits, in lowercase, joined by hyphens |
| `2026 plan` | `story-2026-plan.lcl.xml` | A name starts with a letter, as an identifier must |
| `Ωμέγα` | `story.lcl.xml` | A title with no letter from a to z or digit |
| `Payments`, when `payments.lcl.xml` or `payments.lcl` exists | `payments-2.lcl.xml` | The first name no document of the folder has, in either spelling |

A name is cut at a hyphen to at most 60 characters. The file goes in the folder `serve` was
given, never in a folder under it. If a file appears at the name between the list and
**Create**, `serve` refuses to replace it, and the studio writes the next name.

## Start from a blank canvas

Press **Blank**. Its field is empty, and **Create** waits for a title; a field emptied again
says "A story needs a title." The document has one canvas view, one story and one scene, with
nothing in them yet. Place drawings on it from the
[asset drawer](place-an-asset-from-the-drawer.md), or write it in the code.

## Draw on the blank canvas

A blank story has one scene and nothing in it. Over the top right of the canvas, the
studio lists its first steps: add your first thing, connect it to another, make it appear in
a scene. Each step ticks itself when the document has it, and the next one says how:

![The studio over How tea is made with one box: the checklist First steps over the top right of the canvas says 1 of 3 done, Add your first thing ticked, Connect it to another with how to do it under it, Make it appear in a scene, and Fold](../../assets/studio/first-steps-light.jpg)

Two commands, and the connection of A, fill it:

1.  Choose **Box** in the tools over the canvas, or press R, then press Enter. A box titled
    Box stands in the middle of the canvas, selected, and the studio says "Added Box at 800, 440. Press Enter to write its
    words, or A to connect it." Press Enter, type Kettle and press Enter: the thing is
    called Kettle in every view, in the player and in the list of A, and the status line
    says "Renamed Box to Kettle in every view."
2.  With the focus on the canvas, press R and Enter for the next box, Box 2, which goes to
    the free place nearest the middle, here above the first. With the pointer, choose **Box**
    and click where the box goes instead.
3.  With Box 2 selected, press A, then Enter: the studio connects Box 2 to Box, and the
    second step ticks.
4.  Press **Add a scene** in the storyboard. Scene 2 follows First scene and shows where it
    ends; a box added now arrives in Scene 2, and the third step ticks. The list says "Your
    story has a thing, a connection and a scene of its own. Press Play to watch it."; press
    **Close** to put it away for good, or **Fold** earlier to keep it on one line.

![The studio over How tea is made: the code shows three entities, Box, Box 2 and Box 3, and the scenes First scene and Scene 2; the canvas shows the three boxes in a column, Box 3 selected with its handles; the inspector shows Box 3; the storyboard shows First scene and Scene 2, chosen, with Add a scene at its head](../../assets/studio/add-a-box-and-a-scene-light.jpg)

In the run of this page, on a story titled How tea is made, each command was said 19 to 147
milliseconds after it was pressed, and the file stayed in the canonical form. That run was
in YAML. From the blank template of today, in XML, the first box writes the entity,
its box and its reveal, as the test "the tool Box and Enter put a box in the middle of a blank canvas" of
`apps/studio/test/shell.test.tsx` checks:

```xml
    <entities>
      <entity id="box" title="Box"/>
    </entities>
```

The box is an entity of the model, so A connects it to another box
([Connect two boxes](select-and-move-on-the-canvas.md#connect-two-boxes)), and the inspector changes its
shape, its words and its colors ([Change properties in the inspector](change-properties-in-the-inspector.md)).
Every command is one step of undo.

## Open a bundle someone sent you

A bundle, a `.lcpkg` file, carries a story with every file it reads
([Move a story to another machine](../language/move-a-story-to-another-machine.md)). The
home page opens one into a new folder of the folder `serve` serves, so nothing of yours is
changed.

1.  Press **Open a bundle…**, under the templates, and choose the file. While it is sent
    the page says "Importing `<file>`…".
2.  `serve` checks the bundle whole, every file against the SHA-256 its manifest gives,
    before it writes a byte. Then it writes the files into a folder named after the bundle,
    `kubernetes-internals` for `Kubernetes internals.lcpkg`, or `kubernetes-internals-2`
    when that name is taken.
3.  The report says what came in, the files and their folder, and what did not: nothing,
    or a warning such as a library the bundle was written with at another version. When the
    story has errors as this version of lonely-chart reads it, the report says how many.
4.  Press **Open in the studio**, or **Close** to stay on the home page, where the story is
    now listed.

From the run of 2026-12-12, the bundle of Kubernetes Internals, 5,400 bytes written by
`lonely-chart build --package`, came in 113 to 141 milliseconds after it was chosen:

![The report of an import over the home page: Imported Kubernetes internals, from a Deployment to a running container; What came in: 3 files, into the new folder kubernetes-internals, diagrams/apply.mmd, diagrams/scheduling.mmd and document.lcl; What did not: Nothing was left out, every file the bundle lists came in, checked against its SHA-256; Written by lonely-chart 0.0.0; Close and Open in the studio](../../assets/studio/import-a-bundle-light.jpg)

A bundle that fails a check is refused whole, and the report says why, such as
"`LCL-R020` The archive is not a bundle that this version reads: entry 4: its local header
and the central directory disagree." for one changed after it was written; nothing is
written. The codes are in [the diagnostics](../../reference/diagnostics.md).

## When it goes wrong

| What you see | Why, and what to do |
|---|---|
| "Nothing was imported from `<file>`" and a code `LCL-R020` to `LCL-R031` | The bundle failed a check, so nothing was written. Ask for the bundle again, written with `lonely-chart build --package` |
| "This is the bundle of the library …, not of a story." | A library goes into the folder of the story that imports it. Run `lonely-chart unpack <bundle> <story folder>` |
| "`<file>` has more than 8 MiB, the most the studio imports." | Unpack it with `lonely-chart unpack <bundle> <new folder>`, then open the document from the list |
| "A story needs a title." | The field is empty or holds only spaces. Type a title |
| "A title has at most 120 characters." | Shorten the title; the file's name is cut at 60 characters anyway |
| "lonely-chart serve does not make … in this folder. Serve a folder you can write in, then press Create." | `serve` refused the path, as for a folder it cannot write in. Serve another folder |
| "The studio cannot reach lonely-chart serve, so the story was not made." | `serve` stopped. Start it again, then press **Create** |
| "The documents could not be listed." and **Try again** | `serve` stopped or answered with an error. Start it again, then press **Try again** |
| "lonely-chart serve was given one file, so the studio makes no new document here." | `serve` serves one file, not a folder. Serve the folder to start a story in it |
| "No document in … yet. Start from a template above." | The folder has no document, `.lcl.xml` or `.lcl`. Start one from a template |
| "There is no view on screen to add a box to. …" | No scene is on screen. Choose one in the storyboard |

## Limits

*   A story is made in the folder `serve` was given; the studio neither renames nor moves a
    file, so the title chooses the name once. Rename the file outside the studio.
*   The list shows the 500 most recently changed documents of the folder.
*   The home page reads the list again when it comes back into view, not while you look at
    it.
*   A story from a prompt, the fourth way into the studio of design 2, contract 1, is not
    built.
*   The studio imports a bundle of at most 8 MiB, the most `serve` reads of a request, and
    only the bundle of a story; a library is unpacked into its story's folder with
    `lonely-chart unpack`.
*   The tool **Box** adds a rectangle; another shape is chosen in the inspector, or a drawing
    placed from the asset drawer. The tool **Text** adds words of their own.
*   The first steps are offered only to a document blank when first opened in this
    browser, and are kept in this browser alone.

## What was measured

[The note](../../verification/2026-12-12-the-home-page.md): in Chrome, light and dark, the
home page showed its four pictures 177 to 181 milliseconds after it was opened, a keyboard
reached a card, the dialog put the focus in its field, Escape gave the focus back to the
card, and a story opened 151 to 161 milliseconds after Enter, with no message in the console.

## Related pages

*   [The studio](../../reference/studio.md#the-home-page), every part of the home page and
    what it sends to `serve`.
*   [The templates](../../reference/studio.md#the-templates), the library the cards come
    from.
*   [Open a document in the studio](open-a-document-in-the-studio.md), the studio over a
    document.
*   [Place an asset from the drawer](place-an-asset-from-the-drawer.md), the next step on a
    blank canvas.

## History

| Date | Change |
|---|---|
| 2026-12-13 | The tool **Box** of the tools over the canvas, with R and Enter, in place of **Add a box**. |
| 2026-12-12 | An editor checks a new document once its files are associated with the XSD, since the address answers 404 ([the note](../../verification/2026-12-12-editor-checks-from-the-xsd.md)). |
| 2026-12-12 | A new document is in XML and named `.lcl.xml`; the examples show the XML of the templates ([decision record 39](../../architecture/decisions/0039-xml-is-the-primary-syntax-of-lcl-and-its-xsd-the-normative-contract.md)). |
| 2026-12-12 | Open a bundle someone sent you, with its report ([the note](../../verification/2026-12-12-a-bundle-opened-in-the-studio.md)). |
| 2026-12-12 | The words typed on a new box name its thing. |
| 2026-12-12 | The first steps of a blank canvas ([the note](../../verification/2026-12-12-the-first-steps.md)). |
| 2026-12-12 | Draw on the blank canvas with **Add a box**, R and **Add a scene** ([the note](../../verification/2026-12-12-add-a-box-and-a-scene.md)). |
| 2026-12-12 | `serve` serves an empty folder, so the first story starts on this page. |
| 2026-12-12 | Written, with the home page ([the note](../../verification/2026-12-12-the-home-page.md)). |
