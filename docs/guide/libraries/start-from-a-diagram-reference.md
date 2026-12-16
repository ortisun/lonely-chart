---
title: "Start from a reference of the diagram gallery"
type: guide
area: libraries
date: 2026-12-12
summary: "Copy a reference of libraries/diagrams/ to start a story in a notation: a flowchart, a sequence diagram, a Draw.io drawing, an Excalidraw sketch, a BPMN process or a block diagram, then change it."
---

# Start from a reference of the diagram gallery

The diagram gallery, `libraries/diagrams/`, holds one small, correct story for each notation
the compiler reads: a Mermaid flowchart, a Mermaid sequence diagram, a Draw.io drawing, an
Excalidraw sketch, a BPMN process, and a block diagram that the compiler lays out. This page copies a reference into a story of your own, changes it,
and checks it. Each reference already passes `validate` with no diagnostic, so whatever goes
wrong after the copy comes from your change.

## What it does

```mermaid
flowchart LR
    gallery["libraries/diagrams/flowchart/<br/>document.lcl.xml, diagrams/request.mmd"] -- copy --> story["your-story/<br/>document.lcl.xml, diagrams/*.mmd"]
    story -- "edit the file<br/>and the bindings" --> check["lonely-chart validate"]
    check -- "no problems" --> build["lonely-chart build"]
    check -- "LCL-R040 with a fix" --> story
```

The diagram reads left to right: you copy a folder, edit its Mermaid file and the
appearances that bind its parts, and validate until it passes; then `build` writes the plan
the player plays. Each reference also holds a `fidelity.json` and a `README.md`, which you
leave behind: they describe the reference, not your story.

## Choose a reference

| Reference | Choose it to | It shows |
|---|---|---|
| `flowchart` | Tell a process, a decision or a path through a system | Every shape and line of a flowchart, parts bound to entities, relations and names of their own, and a backdrop |
| `sequence` | Tell who sends what to whom, in order | An actor and participants, every tip, a call to oneself, a note, numbered messages, and `#n` for several messages between the same two |
| `drawio` | Tell a drawing you keep in Draw.io, with the places you gave it | Every shape, line and end the reader draws, lanes, a group, labels on lines, and parts bound by a tag written in Draw.io or by a cell's id |
| `excalidraw` | Tell a sketch you keep in Excalidraw, as you drew it | Every shape, line and arrowhead the reader draws, a frame, a stroke drawn by hand, labels on shapes and arrows, and parts bound by a tag written as a link or by an element's id |
| `bpmn` | Tell a business process you model in BPMN 2.0, in its notation | Two pools and two lanes, events with their markers, exclusive and parallel gateways, tasks of four kinds and a call activity, data, an annotation, every kind of flow, and parts bound by a tag written in an element's documentation or by its id |
| `block-diagram` | Show the parts of a system and how they connect, with no foreign file | A canvas of LCL whose boxes the compiler places in layers and whose connectors it routes |

Each reference's README lists what it shows and what its notation leaves out, and
[the reference of the gallery](../../reference/diagram-gallery.md) lists every part of each.

## Copy it

Copy the folder, leave out the two files that describe the reference, and give the document
an identifier and a title of its own. This run starts a story about a checkout from the
flowchart:

```bash
cp -R libraries/diagrams/flowchart checkout
rm checkout/fidelity.json checkout/README.md
```

Each reference is written in XML ([decision record 43](../../architecture/decisions/0043-every-file-of-lcl-is-written-in-xml-and-checked-by-a-generated-xsd.md)). Change the sixth line of
`checkout/document.lcl.xml`, the element `<document>`:

```xml
  <document id="checkout" title="How a checkout reaches the shop" language="en"/>
```

The fourth line names the XSD by its place in the repository, `../../../packages/contracts/lcl-1.0.xsd`.
For your editor to find it from your folder, write the address
`https://raw.githubusercontent.com/ortisun/lonely-chart/main/packages/contracts/lcl-1.0.xsd`
in its place ([Write a document in XML](../language/write-a-document-in-xml.md)); the
compiler does not read it. To write the story in YAML instead, run
`lonely-chart convert --to yaml checkout/document.lcl.xml` and remove the XML file.

Check it and build it:

```bash
lonely-chart validate checkout
lonely-chart build checkout
```

From a run on 2026-12-12:

```text
Checked 1 file: no problems.
Wrote `checkout/document.plan.json`.
Checked 1 file: no problems. Built 1 plan.
```

Open `checkout/document.plan.json` in the player, by dropping it on the page or with
`lonely-chart serve`, to see the two scenes of the reference under your title.

## Make it yours

1.  **Change the Mermaid file.** Rename the nodes and write your own edges in
    `diagrams/request.mmd`, or put another file beside it and name it in the view's
    `source`. The parts nobody binds stay on screen as the backdrop.
2.  **Change the model.** Write the entities and relations your story is about.
3.  **Bind the parts the story tells.** Each appearance writes `node="<name>"` for a node or
    a participant, or `edge="<from>><to>"` for an edge or a message, and one of `entity`,
    `relation` or `id`
    ([Bind the parts to the model](../language/draw-a-view-from-a-mermaid-file.md#bind-the-parts-to-the-model)).
4.  **Write the scenes** with the names of the appearances, and validate after each change.

For `block-diagram` there is no file to change: change the entities and relations, and the
boxes and connectors follow them.

## When it goes wrong

| What you see | Why | What to do |
|---|---|---|
| ``error[LCL-R040]: `diagrams/request.mmd` has no node `cach`. Write `cache`.`` | The appearance names a node the file does not have, here after a typo | Apply the fix, or write the name as the file writes it |
| ``error[LCL-R040]: `diagrams/payment.mmd` has 3 links from `terminal` to `processor`, so `terminal>processor` does not say which: write `terminal>processor#1`, `terminal>processor#2` or `terminal>processor#3`.`` | Several messages go from the same participant to the same one | Write the `#n` of the one you mean, counted in the order of the file |
| `warning[LCL-D004]: The scene ... shows 11 new things, more than the 7 a viewer can take in at once.` | A scene reveals too much at once | Split the scene, as the block diagram's first two scenes are split |
| `error[LCL-R034]` | The file uses Mermaid a view does not draw, such as a subgraph or a `loop` | Draw it without, or leave that part out of the file |

Every code is in [the diagnostics reference](../../reference/diagnostics.md).

## Limits

*   **Two notations.** C4 diagrams and state machines enter the gallery with their readers,
    when a golden presentation needs them.
*   **A copy, not a link.** Your story does not follow later changes of the reference.
*   **No command copies a reference yet.** The studio will offer the gallery when it can
    create a document; today the copy is made by hand.

## Related pages

*   [The diagram gallery](../../reference/diagram-gallery.md): every reference, its files and
    its fidelity report.
*   [Draw a view from a Mermaid file](../language/draw-a-view-from-a-mermaid-file.md): what the
    reader draws and how parts are bound.
*   [Draw a view from a Draw.io file](../language/draw-a-view-from-a-drawio-file.md): what the
    reader draws, how a part is tagged in Draw.io, and how it is bound.
*   [Draw a view from an Excalidraw file](../language/draw-a-view-from-an-excalidraw-file.md):
    what the reader draws, how a shape is tagged in Excalidraw, and how it is bound.
*   [Draw a view from a BPMN file](../language/draw-a-view-from-a-bpmn-file.md): what the
    reader draws, how an element is tagged in a modeler, and how it is bound.
*   [Let the compiler lay out a view](../language/build-a-plan.md#let-the-compiler-lay-out-a-view):
    the rules of the block diagram's layout.
*   [Design 25](../../architecture/designs/25-the-diagram-gallery.md): why the gallery works
    this way.

## History

| Date | What changed |
|---|---|
| 2026-12-13 | The reference `bpmn`, a BPMN process. |
| 2026-12-13 | The reference `excalidraw`, an Excalidraw sketch. |
| 2026-12-13 | The reference `drawio`, a Draw.io drawing. |
| 2026-12-12 | The references are written in XML, and the run was made again ([decision record 43](../../architecture/decisions/0043-every-file-of-lcl-is-written-in-xml-and-checked-by-a-generated-xsd.md)). |
| 2026-12-12 | First written, with the references `flowchart`, `sequence` and `block-diagram`. |
