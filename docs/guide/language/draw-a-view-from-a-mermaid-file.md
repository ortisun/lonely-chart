---
title: "Draw a view from a Mermaid file"
type: guide
area: language
date: 2026-12-12
summary: "Make a view from a Mermaid flowchart or sequence diagram you already have, bind the model to its nodes and edges, tell a story over it, and correct what the compiler reports."
---

# Draw a view from a Mermaid file

If you already have a Mermaid flowchart or sequence diagram, you can tell a story over it
without drawing it again. You put the `.mmd` file beside the document, make a view of kind
`mermaid` that names it, and bind the parts your story tells to the entities and relations
of the model. The compiler reads the file, lays it out and writes it into the plan; Mermaid
itself never runs. This page builds a story over a flowchart of an order, shows what the
plan holds, and explains what the compiler reports when a file or a binding is wrong.

## What it does

A view of kind `mermaid` has a `source`, the path of a Mermaid file relative to the
document, and appearances that each name a part of the file with `node` or `edge`. The
compiler reads a strict subset of the flowchart and sequence syntax, places every part, and
writes each one into the plan as an appearance. The parts you name start hidden until a
scene reveals them, like any appearance. The parts you do not name are the **backdrop**:
drawn from the first frame of the view, so the diagram reads whole, and out of reach of
actions.

```mermaid
flowchart LR
    mmd["diagrams/order.mmd<br/>your file, unchanged"] -- "read, at most 1 MiB" --> reader["the compiler's<br/>Mermaid reader"]
    doc["document.lcl<br/>node: and edge:"] -- "bindings" --> reader
    reader -- "placed parts,<br/>named and backdrop" --> plan["document.plan.json"]
    plan --> player["the player draws it,<br/>reveals and morphs it"]
```

The diagram shows where each part of a Mermaid view comes from: the file gives the shapes,
labels and links; the document says which of them are things of the story; the plan holds
the drawing, so the player, the offline file and the export draw it with no Mermaid code.

## Write the file and the view

1.  Put the Mermaid file in the document's folder or a folder under it. This one is
    `diagrams/order.mmd`:

    ```text
    ---
    title: An order
    ---
    flowchart TD
      %% The parts the document names start hidden; the others are the backdrop.
      cart([Cart]) --> check{In stock?}
      check -->|yes| pay[Take the payment]
      check -->|no| wait[Back order]
      pay -.-> mail((Mail))
      wait ==> mail
    ```

2.  Make a view of kind `mermaid` whose `source` is its path, and give it an appearance for
    each part the story tells:

    ```yaml
    views:
      - id: order
        kind: mermaid
        source: diagrams/order.mmd
        appearances:
          - {entity: cart, node: cart}
          - {entity: payment, node: pay}
          - {id: stock-check, node: check}
          - {id: paid, edge: "check>pay"}
    ```

3.  Tell the story with the names of the appearances, as on any view:

    ```yaml
    scenes:
      - id: the-steps
        view: order
        covers: [follow-the-order]
        actions:
          - reveal: [cart, stock-check]
          - reveal: [paid, payment]
          - spotlight: stock-check
    ```

The whole document is [fixture 82](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/valid/82-mermaid-flowchart-and-canvas).
It also has a canvas view of the cart and the payment, and a second scene that morphs the two
entities from the flowchart to the canvas and back.

## Bind the parts to the model

An appearance of a Mermaid view writes one of `node` or `edge`, and one of `entity`,
`relation` or `id`.

| Key | What it names | Example |
|---|---|---|
| `node` | A node of a flowchart, or a participant of a sequence diagram, by its name in the file | `node: check` |
| `edge` | An edge or a message, by its address `from>to`. When the same two parts have several links, `from>to#n` is the n-th in the order of the file | `edge: check>pay`, `edge: kubelet>api#2` |
| `entity` | The entity the node or participant draws. A morph carries it to and from another view that shows it | `entity: cart` |
| `relation` | The relation the edge or message draws. Its two ends must draw the relation's two entities, either way round, so a reply draws it too | `relation: asks` |
| `id` | A name for a part that is not in the model, so a scene can reveal it or point at it | `id: stock-check` |

An address may be written with or without quotes: `edge: check>pay` and
`edge: "check>pay"` are the same. The label shown is always the file's label, even when the
part draws an entity whose title differs.

## Check it and read the plan

Run `validate`, then `build`, from the folder above the story:

```bash
lonely-chart validate an-order
lonely-chart build an-order
```

From a run on 2026-12-12:

```text
Checked 1 file: no problems.
Wrote `an-order/document.plan.json`.
Checked 1 file: no problems. Built 1 plan.
```

The plan holds every part of the file as an appearance of the view `order`. Its boxes, read
from `document.plan.json`:

| Name in the plan | Kind | | Shape | Text | `placed.at` |
|---|---|---|---|---|---|
| `cart` | node | named | rounded | Cart | 905, 103 |
| `stock-check` | node | named | diamond | In stock? | 845, 341 |
| `payment` | node | named | rectangle | Take the payment | 690, 639 |
| `~wait` | node | backdrop | rectangle | Back order | 1030, 639 |
| `~mail` | node | backdrop | ellipse | Mail | 895, 877 |

A backdrop part is named `~` and its address, and its `part` has `backdrop: true`. The edges
follow the boxes with their `line` (`solid`, `dashed` or `thick`), their `head` and their
label: `~check>wait` is solid with the label `no`, `~pay>mail` dashed, `~wait>mail` thick.
[The plan reference](../../reference/plan.md#a-part-of-a-diagram) lists every key. In the
player, `paid` and `payment` appear with the second reveal, while the backdrop edges appear
as soon as both their boxes are drawn.

## What the reader draws

| In the file | In the view |
|---|---|
| `flowchart` or `graph`, with `TD`, `TB`, `BT`, `LR` or `RL` | A flowchart laid out in that direction by [automatic layout](build-a-plan.md#let-the-compiler-lay-out-a-view) |
| `a[text]`, `a(text)` or `a([text])`, `a((text))`, `a{text}` | A rectangle, a pill, an ellipse, a diamond |
| `-->`, `---`, `-.->`, `==>`, `-- text -->`, `-->|text|`, `a & b --> c` | Solid, dashed and thick edges, with or without an arrow and a label |
| `sequenceDiagram` with `participant a as Text` and `actor a` | Boxes in a row, an ellipse for an actor, each with its lifeline |
| `->>`, `-->>`, `-x`, `--x`, `-)`, `--)`, `->`, `-->` | Solid and dashed messages with an arrow, a cross, an open arrow or no tip |
| `a->>a: text`, `Note over a,b: text`, `autonumber` | A loop to the same lifeline, a note, numbered labels |
| `title`, `accTitle`, `accDescr`, front matter `title` | The title and description of the diagram |

A label is plain text: `<br>` becomes a space, `<b>`, `<i>`, `<strong>`, `<em>` and `<u>`
are removed, entities such as `#quot;` are decoded, and any other tag is shown as the letters
it is written with. [Design 23](../../architecture/designs/23-mermaid-views.md) has the full
lists.

## When it goes wrong

Every message about the file names its line, and points at the view's `source`.

| What you see | Why | What to do |
|---|---|---|
| `` error[LCL-R004]: The package has no file `diagrams/order.mmd`. `` | The path is wrong, or the file is not in the folder | Correct the path, which is relative to the document |
| `` error[LCL-R033]: The Mermaid file `diagrams/flow.mmd` cannot be read: it is not UTF-8 from byte 20 on; save it as UTF-8. `` | The file is not UTF-8, is past 1 MiB, holds a NUL byte, or is a symbolic link | Save it as UTF-8, keep it under 1 MiB, and put the file itself in place of a link |
| `` error[LCL-R034]: Line 2 of `diagrams/flow.mmd` uses a subgraph: the player does not lay out the groups of a Mermaid file yet; draw the nodes without it. `` | The file uses Mermaid that a view does not draw: a subgraph, `loop` or `alt`, `~~~`, another diagram kind | Draw it without, and tell the frame with scenes |
| `` error[LCL-R035]: Line 2 of `diagrams/flow.mmd` cannot be read: the label of `ask` holds a bracket, a quote or `|`, ... `` | A bracket is never closed, or a label needs quotes | Correct the line; put such a label in double quotes |
| `` error[LCL-R036]: Line 2 of `diagrams/flow.mmd`: the name `api-server` has a character other than an ASCII letter, a digit or `_`; ... `` | A name has a hyphen or a letter outside ASCII, or differs from another only in case | Give it an ASCII name and put the text in its label: `api_server[API server]` |
| `` error[LCL-R037]: Line 2 of `diagrams/flow.mmd`: a label has 519 characters, more than the 500 a label may have. `` | A limit is passed: 500 nodes, 2,000 edges, 64 participants, 500 characters a label | Split the diagram into several views |
| `` warning[LCL-R038]: Line 4 of `diagrams/flow.mmd`: `click` is dropped, and on 1 more line. ... `` | A `click`, a directive, a style or an icon is dropped | Nothing, if the drawing reads well; remove the line to silence it |
| `` error[LCL-R040]: `diagrams/order.mmd` has no node `payment`. Its nodes are `cart`, `check`, `pay`, `wait` and `mail`. `` | A `node` names no node | Write a name from the list |
| `` error[LCL-R040]: `diagrams/order.mmd` has no link `pay>check`: its link goes from `check` to `pay`. Write `check>pay`. `` | An `edge` is written the other way round, and the fix gives the right one | Accept the fix |
| `` error[LCL-R041]: An entity is drawn by a node, and `request>validation` is an edge: ... `` | An entity on an edge, a relation on a node, a part drawn twice, or a relation whose ends are not its entities | Draw entities with `node` and relations with `edge`, once each |
| `` warning[LCL-R042]: The Mermaid file `flow.mmd` was not read here: ... `` | A browser's compiler was given the path without the text. In the studio, the file is past 1 MiB, not UTF-8 or holds a NUL character, so `serve` gives no text for it | Give it the text ([Compile in the browser](compile-in-the-browser.md)); in the studio, run `lonely-chart validate`, whose `LCL-R033` says what is wrong with the file |

[Diagnostics](../../reference/diagnostics.md#lcl-r033-a-file-a-view-draws-cannot-be-read)
explains each code with an example.

## Limits

*   **Two diagram kinds.** Flowcharts and sequence diagrams; every other kind is refused.
*   **No subgraphs, frames or activations yet.** A subgraph and a sequence frame are errors,
    and `activate` is dropped, until a golden presentation needs them.
*   **One line a label.** `<br>` becomes a space.
*   **Five shapes.** The other bracket shapes are drawn as rectangles, with a warning.
*   **A note cannot be bound.** It is always part of the backdrop.
*   **The layout is the compiler's.** A flowchart is laid out by automatic layout and a
    sequence diagram by its own rows, so the drawing can differ from Mermaid's, while every
    node, edge and label is the same.

## What was measured

On 2026-12-12 ([the note](../../verification/2026-12-12-mermaid-views.md)): reading and
placing the two Mermaid files of the Kubernetes golden presentation, and files at the limits
of 500 nodes with 1,000 edges and of 64 participants with 2,000 messages.

## Related pages

*   [Start from a reference of the diagram gallery](../libraries/start-from-a-diagram-reference.md):
    a flowchart and a sequence diagram that use every construct the reader draws, to copy.
*   [Diagnostics](../../reference/diagnostics.md): `LCL-R033` to `LCL-R042`.
*   [The plan](../../reference/plan.md#a-part-of-a-diagram): what a part of a diagram holds.
*   [Build a plan](build-a-plan.md): automatic layout, which places a flowchart.
*   [Compile in the browser](compile-in-the-browser.md): giving the compiler a file's text.
*   [Design 23](../../architecture/designs/23-mermaid-views.md) and
    [decision record 29](../../architecture/decisions/0029-a-mermaid-file-is-read-by-a-subset-reader-in-the-compiler.md):
    what is drawn, dropped and refused, and why Mermaid itself never runs.

## History

| Date | What changed |
|---|---|
| 2026-12-12 | Links the references of the diagram gallery. |
| 2026-12-12 | The studio draws a Mermaid view from its file; `LCL-R042` there means a file the compiler refuses ([the note](../../verification/2026-12-12-mermaid-views-in-the-studio.md)). |
| 2026-12-12 | First written, with Mermaid views ([design 23](../../architecture/designs/23-mermaid-views.md)). |
