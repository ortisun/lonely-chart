---
title: "Draw a view from a Draw.io file"
type: guide
area: language
date: 2026-12-13
summary: "Make a view from a Draw.io drawing you already have, tag its shapes in Draw.io, bind them to the model, tell a story over it, and correct what the compiler reports."
---

# Draw a view from a Draw.io file

If you already keep a drawing in Draw.io, you can tell a story over it without drawing it
again. You put the `.drawio` file beside the document, tag the shapes your story tells in
Draw.io, make a view of kind `drawio` that names the file, and bind each tagged shape to an
entity or a relation of the model. The compiler reads the file, keeps the places you gave
every shape, and writes the drawing into the plan; Draw.io itself never runs. This page
builds a story over a drawing of the services behind a checkout, shows what the plan holds,
and explains what the compiler reports when a file or a binding is wrong.

## What it does

A view of kind `drawio` has a `source`, the path of a Draw.io file relative to the
document, an optional `page`, and appearances that each name a part of the drawing with
`tag` or `part`. The compiler reads the page, places every shape where the file puts it,
routes its lines, and writes each part into the plan as an appearance. The parts you name
start hidden until a scene reveals them, like any appearance. The parts you do not name are
the **backdrop**: drawn from the first frame of the view, so the drawing reads whole, and out
of reach of actions.

```mermaid
flowchart LR
    drawio["drawings/checkout.drawio<br/>your file, with its tags"] -- "read, at most 8 MiB" --> reader["the compiler's<br/>Draw.io reader"]
    doc["document.lcl.xml<br/>tag= and part="] -- "bindings" --> reader
    reader -- "placed parts,<br/>named and backdrop" --> plan["document.plan.json"]
    plan --> player["the player draws it,<br/>reveals and morphs it"]
```

The diagram shows where each part of a Draw.io view comes from: the file gives the shapes,
their places, labels and lines; the document says which of them are things of the story; the
plan holds the drawing, so the player, the offline file and the export draw it with no Draw.io
code.

## Tag the shapes in Draw.io

A tag is a word you write on a shape in Draw.io, which the document names it by. Tag each
shape your story tells:

1.  In Draw.io, select the shape and choose Edit Data, or press Control-M.
2.  In the field **Tags**, write one or more words separated by spaces, such as `gateway`.
    Write them in lowercase, with `-` between words: a tag is an identifier of LCL.
3.  Choose Apply, and save the file.

Draw.io keeps the tags in the file, on the shape's `<UserObject>`:

```xml
<UserObject label="API gateway" tags="gateway" id="gateway">
  <mxCell style="rounded=1;whiteSpace=wrap;html=1;" vertex="1" parent="1">
    <mxGeometry x="280" y="160" width="160" height="70" as="geometry" />
  </mxCell>
</UserObject>
```

A shape can also be named by its id, which Draw.io shows at the top of Edit Data. A tag is
the better name: it is yours, it survives a copy and paste that changes the id, and it reads
in the document. Save the file uncompressed: in Draw.io, choose File, then Properties, and
turn off Compressed. The desktop app and recent versions of the web app save uncompressed by
default.

## Write the view

1.  Put the Draw.io file in the document's folder or a folder under it. This one is
    `drawings/checkout.drawio`: a shopper, an API gateway, a payments service and a ledger,
    with the gateway tagged `gateway`, the service `payments money` and the ledger
    `ledger money`.

2.  Make a view of kind `drawio` whose `source` is its path, and give it an appearance for
    each part the story tells:

    ```xml
    <drawio id="services" source="drawings/checkout.drawio" page="Services">
      <appearances>
        <appearance entity="gateway" tag="gateway"/>
        <appearance entity="payments" tag="payments"/>
        <appearance entity="ledger" part="ledger-db"/>
        <appearance relation="routes-payments" part="routes"/>
        <appearance relation="records" part="records"/>
      </appearances>
    </drawio>
    ```

3.  Tell the story with the names of the appearances, as on any view:

    ```xml
    <scene id="the-path" view="services" covers="follow-a-payment">
      <actions>
        <reveal target="gateway"/>
        <reveal target="routes-payments payments"/>
        <reveal target="records ledger"/>
        <spotlight target="ledger"/>
      </actions>
    </scene>
    ```

The whole document is [fixture 120](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/valid/120-drawio-view).
For a larger drawing to start from, with lanes, a group and every line and end, copy
[the reference `drawio` of the diagram gallery](../libraries/start-from-a-diagram-reference.md).

## Bind the parts to the model

An appearance of a Draw.io view writes one of `tag` or `part`, and one of `entity`,
`relation` or `id`.

| Key | What it names | Example |
|---|---|---|
| `tag` | The one shape or line that carries the tag. A tag on several parts marks a region, which an appearance cannot draw | `tag="gateway"` |
| `part` | A shape or a line by the id of its cell | `part="ledger-db"` |
| `entity` | The entity the shape draws. A morph carries it to and from another view that shows it | `entity="ledger"` |
| `relation` | The relation the line draws. Its two ends must be the shapes of the relation's two entities, either way round | `relation="records"` |
| `id` | A name for a part that is not in the model, so a scene can reveal it or point at it | `id="stock-check"` |

The label shown is always the drawing's label, even when the part draws an entity whose
title differs.

## Check it and read the plan

Run `validate`, then `build`, from the folder above the story:

```bash
lonely-chart validate checkout
lonely-chart build checkout
```

From a run on 2026-12-13:

```text
Checked 1 file: no problems.
Wrote `checkout/document.plan.json`.
Checked 1 file: no problems. Built 1 plan.
```

The plan holds every part of the page as an appearance of the view `services`, at twice the
size of the file and centered in the view. Its parts, read from `document.plan.json`:

| Name in the plan | Kind | | Shape or line | Text | Tags | `placed.at` |
|---|---|---|---|---|---|---|
| `~shopper` | node | backdrop | ellipse | Shopper | | 280, 270 |
| `gateway` | node | named | rounded | API gateway | `gateway` | 760, 270 |
| `payments` | node | named | rectangle | Payments | `payments`, `money` | 1320, 270 |
| `ledger` | node | named | cylinder | Ledger | `ledger`, `money` | 1360, 630 |
| `~calls` | edge | backdrop | solid arrow | HTTPS | | |
| `routes-payments` | edge | named | solid arrow | | | |
| `records` | edge | named | dashed arrow | writes | | |

A backdrop part is named `~` and its id, and its `part` has `backdrop: true`. A line has its
`route`, the points it passes through, and the box of its `label` where the drawing puts it.
[The plan reference](../../reference/plan.md#a-part-of-a-diagram) lists every key. In the
player, `routes-payments` and `payments` appear with the second reveal, and the shopper and
its call stand from the first frame.

## What the reader draws

| In the file | In the view |
|---|---|
| `rounded=0` or no shape, `rounded=1`, `ellipse`, `rhombus` | A rectangle, a box with rounded corners, an ellipse, a diamond |
| `shape=cylinder3`, `cylinder` or `datastore`; `shape=note`; `text` | A store, a note, a text with no box |
| `swimlane`, `container=1` | A frame, with its label at its top |
| `group` | No part: it places its children |
| A child of a shape, `relative="1"`, `visible="0"`, `collapsed="1"` | Placed from its parent's corner or at fractions of its size; hidden; hidden with its children |
| `edgeStyle=orthogonalEdgeStyle`, `elbowEdgeStyle` or `segmentEdgeStyle`, `points`, `exitX`, `entryY` | A line at right angles through its points, from and to the sides the file fixes |
| Any other line | A straight line through its points, cut at the outline of the shapes it joins |
| `dashed=1`, `dashPattern` of dots, `strokeWidth` of 3 or more | A dashed, a dotted, a thick line |
| `endArrow` and `startArrow`: `classic`, `block`, `open`, `diamond`, `oval`, `dash`, `cross`, `none`, filled or not | An arrow, a triangle, an open arrow, a diamond, a circle, a bar, a cross, nothing; hollow with `endFill=0` |
| A line's `value`, or an `edgeLabel` cell on it | A label on the line, where the drawing puts it |
| A label in HTML, with `<br>`, `<div>` and `&nbsp;` | Plain text with its line breaks, wrapped to its box |
| `tags` of a `UserObject` | The part's tags |

The player draws every view in the theme, so the colors and fonts of the file are dropped,
as are shadows, rotations, flips and curves, with one warning for each kind
([design 30](../../architecture/designs/30-drawings-with-hooks.md), decision 5).

## When it goes wrong

Every message about the file names its line, and points at the view's `source`, or at its
`page` when the page is not found. Here the tag `payments` is written `payment` and the tag
`ledger` is written with `part`:

```text
error[LCL-R088]: `drawings/checkout.drawio` has no part tagged `payment`. Write `payments`.
  --> misnamed/document.lcl.xml:27:44
   |
27 |         <appearance entity="payments" tag="payment"/>
   |                                            ^^^^^^^
   = fix: replace it with `payments`

error[LCL-R088]: `drawings/checkout.drawio` has no part `ledger`. `ledger` is a tag of the drawing, which is named with `tag`: write `tag` in place of `part`.
  --> misnamed/document.lcl.xml:28:43
   |
28 |         <appearance entity="ledger" part="ledger"/>
   |                                           ^^^^^^

Checked 1 file: 2 errors, 0 warnings, 0 info.
```

| What you see | Why | What to do |
|---|---|---|
| `` error[LCL-R004]: The package has no file `drawings/checkout.drawio`. `` | The path is wrong, or the file is not in the folder | Correct the path, which is relative to the document |
| `` error[LCL-R080]: The Draw.io file `drawings/latin1.drawio` cannot be read: it is not UTF-8 from byte 26 on; save it as UTF-8. `` | The file is not UTF-8, is past 8 MiB, holds a NUL byte, or is a link | Save it from Draw.io, and put the file itself in place of a link |
| `` error[LCL-R081]: Line 2 of `drawings/compressed.drawio` holds a compressed page, ... `` | The page was saved compressed | In Draw.io, choose File, then Properties, turn off Compressed, and save |
| `` error[LCL-R082]: `drawings/pages.drawio` cannot be read: it has no page `Overview`; its pages are ... `` | The `page` names no page, or two pages share the name; or the XML is broken or declares a document type | Name a page the message lists, by its id when two share a name |
| `` warning[LCL-R083]: Line 28 of `drawings/checkout.drawio`: two cells have the `id` `routes`, ... `` | A part's id is shared or has characters a document cannot write, or a tag is not an identifier | Give the shape another id or a tag in Edit Data |
| `` error[LCL-R084]: Line 3 of `drawings/long-label.drawio`: the label of the cell `policy` has 512 characters, ... `` | A limit is passed: 2,000 parts a page, 500 characters a label, cells nested 32 deep, a number past 1,000,000 | Split the drawing into pages, each a view |
| `` warning[LCL-R085]: The parts `support-lane` and `finance-lane` of `drawings/refunds.drawio` have colors written in the file: ... `` | The file has colors, fonts, shadows, rotations, curves, or a shape or an end the reader does not draw | Nothing, if the view reads well in the theme |
| `` warning[LCL-R087]: The Draw.io file `services.drawio` was not read here: ... `` | A browser's compiler was given the path without the text | Give it the text ([Compile in the browser](compile-in-the-browser.md)), or run `lonely-chart validate` |
| `` error[LCL-R088]: `drawings/checkout.drawio` has no part tagged `ledgr`. Write `ledger`. `` | A `tag` or a `part` names nothing in the drawing | Accept the fix, or write a tag or an id the drawing has |
| `` error[LCL-R089]: The tag `money` marks 2 parts of `drawings/checkout.drawio`, ... `` | A tag of several parts, an entity on a line, a relation on a box, a part drawn twice, or a relation whose ends are not its entities | Name one part, draw entities with boxes and relations with lines, once each |

[Diagnostics](../../reference/diagnostics.md#lcl-r080-the-file-of-a-drawn-view-cannot-be-read-as-text)
explains each code with an example.

## Limits

*   **One page a view.** A view draws one page of the file, the first when it writes no
    `page`. Make a view for each page a story shows.
*   **Uncompressed files only.** A compressed page is refused rather than inflated in the
    compiler.
*   **The theme's look.** Colors, fonts, shadows, rotations and curves are dropped; a line
    with `curved=1` is drawn with straight segments.
*   **Eight shapes.** A shape the reader does not draw, such as an icon of a stencil, is
    drawn as a rectangle with its label, with a warning.
*   **A routing of its own.** An orthogonal line is routed by a fixed rule through the points
    the file holds, which can differ from Draw.io's route by a turn where Draw.io would route
    around a shape.
*   **No hooks yet.** A tag of several parts marks a region for the hooks of
    [design 30](../../architecture/designs/30-drawings-with-hooks.md), which open an image,
    a view or a sub-diagram from a drawing; they are not built yet, and neither are
    Excalidraw and BPMN views.

## What was verified

On 2026-12-13 ([the note](../../verification/2026-12-13-drawio-views.md)): the reader's tests
and fixtures 120 to 125, the player's drawing of fixtures 120 and 121 and of the gallery's
reference in Chrome, and what was not verified, a file saved by Draw.io itself.

## Related pages

*   [Start from a reference of the diagram gallery](../libraries/start-from-a-diagram-reference.md):
    the reference `drawio`, a drawing that uses every shape, line and end the reader draws.
*   [Draw a view from a Mermaid file](draw-a-view-from-a-mermaid-file.md): the same for a
    Mermaid flowchart or sequence diagram, whose layout the compiler makes.
*   [Diagnostics](../../reference/diagnostics.md): `LCL-R080` to `LCL-R089`.
*   [The plan](../../reference/plan.md#a-part-of-a-diagram): what a part of a diagram holds.
*   [Design 30](../../architecture/designs/30-drawings-with-hooks.md) and
    [decision record 47](../../architecture/decisions/0047-drawings-are-read-by-readers-in-the-compiler-and-open-hooks.md):
    what is drawn, dropped and refused, and why Draw.io itself never runs.

## History

| Date | What changed |
|---|---|
| 2026-12-13 | First written, with Draw.io views ([design 30](../../architecture/designs/30-drawings-with-hooks.md), build step 1). |
