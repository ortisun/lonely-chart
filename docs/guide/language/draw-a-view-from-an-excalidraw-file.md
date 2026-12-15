---
title: "Draw a view from an Excalidraw file"
type: guide
area: language
date: 2026-12-13
summary: "Make a view from an Excalidraw sketch you already have, tag its shapes with a link in Excalidraw, bind them to the model, tell a story over it, and correct what the compiler reports."
---

# Draw a view from an Excalidraw file

If you sketch in Excalidraw, you can tell a story over the sketch without drawing it again.
You put the `.excalidraw` file beside the document, tag the shapes your story tells with a
link in Excalidraw, make a view of kind `excalidraw` that names the file, and bind each
tagged shape to an entity or a relation of the model. The compiler reads the file, keeps the
place of every element, and writes the sketch into the plan; Excalidraw itself never runs.
This page builds a story over a sketch of how a refund is decided, shows what the plan holds,
and explains what the compiler reports when a file or a binding is wrong.

## What it does

A view of kind `excalidraw` has a `source`, the path of an Excalidraw file relative to the
document, and appearances that each name a part of the sketch with `tag` or `part`. The
compiler reads every element of the file, keeps each where the file puts it, and writes each
into the plan as an appearance. The parts you name start hidden until a scene reveals them.
The parts you do not name are the **backdrop**: drawn from the first frame of the view, so
the sketch reads whole, and out of reach of actions.

```mermaid
flowchart LR
    file["drawings/refund.excalidraw<br/>your sketch, with its links #tag"] -- "read, at most 16 MiB" --> reader["the compiler's<br/>Excalidraw reader"]
    doc["document.lcl.xml<br/>tag= and part="] -- "bindings" --> reader
    reader -- "placed parts,<br/>named and backdrop" --> plan["document.plan.json"]
    plan --> player["the player draws it,<br/>reveals and morphs it"]
```

The diagram shows where each part of an Excalidraw view comes from: the file gives the
shapes, their places, their texts and arrows; the document says which of them are things of
the story; the plan holds the sketch, so the player, the offline file and the export draw it
with no Excalidraw code.

## Tag the shapes in Excalidraw

A tag is a word you write as the link of a shape in Excalidraw, after `#`. Tag each shape
your story tells:

1.  In Excalidraw, select the shape and choose Link, or press Control-K (Command-K on a Mac).
2.  Write `#` and the tag, such as `#refund`. Write several tags apart by spaces, as
    `#refund #money`. A tag is read in lowercase, and must then be an identifier of LCL:
    letters, digits and hyphens, from a letter.
3.  Save with Save to, which writes a `.excalidraw` file.

Excalidraw keeps the link in the file, on the element:

```json
{"id": "pay", "type": "rectangle", "x": 880, "y": 120, "width": 180, "height": 90,
 "roundness": {"type": 3}, "link": "#refund #money"}
```

A link on the text inside a shape counts for the shape. A frame takes its tags from its
name, as `Refund journey #journey`, and its title leaves them out. A shape keeps one link, so
a link used for tags is no longer a link to a page; a link that is more than tags, such as an
address, is dropped with a warning. An element can also be named by its `id`, which
Excalidraw writes into the file; a tag is the better name, since an `id` is 21 random
characters for a shape Excalidraw made.

## Write the view

1.  Put the Excalidraw file in the document's folder or a folder under it. This one is
    `drawings/refund.excalidraw`: a customer, a request, a check of the date and a payment
    back, tagged `#customer`, `#request`, `#check` and `#refund #money`, with arrows between
    them and a frame named `Refund journey #journey`.

2.  Make a view of kind `excalidraw` whose `source` is its path, and give it an appearance
    for each part the story tells:

    ```xml
    <excalidraw id="journey" source="drawings/refund.excalidraw">
      <appearances>
        <appearance entity="customer" tag="customer"/>
        <appearance entity="request" tag="request"/>
        <appearance entity="check" tag="check"/>
        <appearance entity="payment" tag="refund"/>
        <appearance relation="asks" part="asks"/>
        <appearance relation="checks" part="checks"/>
        <appearance relation="approves" part="approves"/>
      </appearances>
    </excalidraw>
    ```

3.  Tell the story with the names of the appearances, as on any view:

    ```xml
    <scene id="the-decision" covers="decide-a-refund">
      <actions>
        <reveal target="checks check"/>
        <reveal target="approves payment"/>
        <spotlight target="payment"/>
      </actions>
    </scene>
    ```

The whole document is [fixture 126](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/valid/126-excalidraw-view).
For a larger sketch to start from, with every arrowhead, a stroke drawn by hand and labels on
arrows, copy [the reference `excalidraw` of the diagram gallery](../libraries/start-from-a-diagram-reference.md).

## Bind the parts to the model

An appearance of an Excalidraw view writes one of `tag` or `part`, and one of `entity`,
`relation` or `id`, as an appearance of a Draw.io view does.

| Key | What it names | Example |
|---|---|---|
| `tag` | The one element whose link, or whose frame's name, holds `#` and the tag. A tag on several elements marks a region, which an appearance cannot draw | `tag="refund"` |
| `part` | An element by its `id` | `part="approves"` |
| `entity` | The entity the shape draws | `entity="payment"` |
| `relation` | The relation the arrow draws. Its two ends must be bound to the shapes of the relation's two entities, either way round | `relation="approves"` |
| `id` | A name for a part that is not in the model, so a scene can reveal it or point at it | `id="triage"` |

## Check it and read the plan

Run `validate`, then `build`, from the folder above the story:

```bash
lonely-chart validate refund
lonely-chart build refund
```

From a run on 2026-12-13:

```text
Checked 1 file: no problems.
Wrote `refund/document.plan.json`.
Checked 1 file: no problems. Built 1 plan.
```

The plan holds every element of the sketch as an appearance of the view `journey`, at the
size of the file and centered in the view. Its parts, read from `document.plan.json`:

| Name in the plan | Kind | | Shape or line | Text | Tags | `placed.at` |
|---|---|---|---|---|---|---|
| `customer` | node | named | ellipse | Customer | `customer` | 440, 460 |
| `request` | node | named | rounded | Ask for a refund | `request` | 700, 460 |
| `check` | node | named | diamond | Within / 30 days? | `check` | 980, 440 |
| `payment` | node | named | rounded | Pay back | `refund`, `money` | 1280, 460 |
| `~decline` | node | backdrop | rectangle | Explain why not | | 980, 670 |
| `~title` | node | backdrop | text | How a refund is decided | | 440, 360 |
| `~journey` | node | backdrop | frame | Refund journey | `journey` | 420, 300 |
| `asks` | edge | named | solid open arrow | | | |
| `checks` | edge | named | solid open arrow | | | |
| `approves` | edge | named | solid triangle | yes | | |
| `~declines` | edge | backdrop | dashed open arrow | no | | |
| `~underline` | edge | backdrop | solid, no head | | | |

A line break the author typed is kept, written ` / ` here. The text inside a shape is its
label and is no part of its own; so is the text on an arrow, which stands where the file puts
it. [The plan reference](../../reference/plan.md#a-part-of-a-diagram) lists every key.

## What the reader draws

| In the file | In the view |
|---|---|
| `rectangle`, with `roundness` or without; `ellipse`; `diamond` | A box with rounded corners, a quarter of its shorter side, or a rectangle; an ellipse; a diamond |
| `text` alone | A text with no box |
| `text` with a `containerId` of a shape or an arrow | The label of the shape or the arrow, from `originalText`, the text as typed, before Excalidraw wrapped it |
| `frame`, `magicframe` | A frame, its name as its title in a band of 40 above it, without its tags |
| `arrow`, `line` | A line through its points; an end bound with `startBinding` or `endBinding` joins that shape; `strokeStyle` `dashed` or `dotted`, and `strokeWidth` of 4, make a dashed, a dotted or a thick line |
| `startArrowhead`, `endArrowhead`: `arrow`, `triangle`, `triangle_outline`, `circle`, `dot`, `circle_outline`, `diamond`, `diamond_outline`, `bar`, `null` | An open arrow, a triangle, a hollow triangle, a circle, a circle, a hollow circle, a diamond, a hollow diamond, a bar, nothing |
| `freedraw` | A stroke through its points, thinned to 500 |
| `isDeleted: true`, `appState`, `files` | Skipped without a word |
| The hand-drawn look: `roughness`, `fillStyle`, `fontFamily` | Drawn clean in the theme, without a word: it is the tool's style, as the theme is the player's |
| Colors other than Excalidraw's black and transparent, an `opacity` below 100, an `angle`, a curved arrow of three points or more, an arrowhead such as `crowfoot_one`, a link that is not tags | Drawn in the theme's colors, upright, with straight segments, with no head, and without the link, with one warning for each kind |
| `image`, `embeddable`, `iframe` | An empty box where it stands, with a warning: the player opens no image or page of a sketch |

The player draws every view in the theme's colors and font
([design 30](../../architecture/designs/30-drawings-with-hooks.md), decision 5).

## When it goes wrong

Every message about the file names the line of the element, and points at the view's
`source`. Here the tag `refund` is written `refunds` and the arrow `approves` is written
`approve`:

```text
error[LCL-R088]: `drawings/refund.excalidraw` has no part tagged `refunds`. Write `refund`.
  --> misnamed/document.lcl.xml:31:43
   |
31 |         <appearance entity="payment" tag="refunds"/>
   |                                           ^^^^^^^
   = fix: replace it with `refund`

error[LCL-R088]: `drawings/refund.excalidraw` has no part `approve`. Write `approves`.
  --> misnamed/document.lcl.xml:34:47
   |
34 |         <appearance relation="approves" part="approve"/>
   |                                               ^^^^^^^
   = fix: replace it with `approves`

Checked 1 file: 2 errors, 0 warnings, 0 info.
```

| What you see | Why | What to do |
|---|---|---|
| `` error[LCL-R082]: Line 5 of `drawings/broken.excalidraw` cannot be read: its JSON is broken: expected `,` or `}`. `` | The file is not JSON, or writes a key twice in one object | Save it again from Excalidraw |
| `` error[LCL-R081]: `drawings/library.excalidraw` holds a library of Excalidraw, ... `` | The file is a library, `.excalidrawlib`, renamed | Draw with the library in Excalidraw, and save the drawing |
| `` error[LCL-R081]: `drawings/old.excalidraw` holds version 1 of Excalidraw's format, ... `` | The file is not version 2 | Open it in Excalidraw and save it again |
| `` error[LCL-R081]: Line 76 of `drawings/selection.excalidraw` holds an element of type `selection`, ... `` | An element of a type the reader does not draw | Remove it, or draw it with a shape the reader draws |
| `` error[LCL-R084]: Line 6 of `drawings/far.excalidraw`: the element `there` stands farther than 1000000 from the origin. `` | A limit is passed: 2,000 elements, 500 characters a label, 500 points a line, 10,000 points a stroke, 20,000 points in all, 32 groups inside one another, a number past 1,000,000 | Split the sketch into files, each a view |
| `` warning[LCL-R083]: Line 6 of `drawings/payment.excalidraw`: two elements have the `id` `shop`, ... `` | Two elements share an `id`, as after a paste between files | Tag the one you mean |
| `` warning[LCL-R085]: The part `bank` of `drawings/payment.excalidraw` has colors written in the file: ... `` | Colors, a rotation, a curve, an image, an embedded page, an unknown arrowhead or a link that is not tags | Nothing, if the view reads well in the theme |
| `` error[LCL-R088]: `drawings/refund.excalidraw` has no part tagged `refunds`. Write `refund`. `` | A `tag` or a `part` names nothing in the sketch | Accept the fix, or write a tag or an id the sketch has |
| `` error[LCL-R089]: The tag `money` marks 2 parts of `drawings/services.excalidraw`, ... `` | A tag of several elements, an entity on an arrow, a relation on a shape, or a relation whose ends are not its entities | Name one part, draw entities with shapes and relations with arrows |

[Diagnostics](../../reference/diagnostics.md#lcl-r080-the-file-of-a-drawn-view-cannot-be-read-as-text)
explains each code with an example.

## Limits

*   **The theme's look, not the hand-drawn one.** The player draws clean lines in the
    theme's font; the sketchiness of Excalidraw is its style and is not kept.
*   **Straight arrows.** A curved arrow is drawn through its points with straight segments.
*   **The size of the file.** A sketch is drawn at its own size, which suits Excalidraw's
    text of 20 pixels; a small sketch stands small in the middle of the view.
*   **No images.** An image or an embedded page is an empty box until the hooks of
    [design 30](../../architecture/designs/30-drawings-with-hooks.md) open images; they are
    not built yet, and neither are BPMN views.

## What was verified

On 2026-12-13 ([the note](../../verification/2026-12-13-excalidraw-views.md)): the reader's
tests and fixtures 126 to 129, the player's drawing of fixtures 126 and 127 and of the
gallery's reference in Chrome, and what was not verified, a file saved by Excalidraw itself.

## Related pages

*   [Start from a reference of the diagram gallery](../libraries/start-from-a-diagram-reference.md):
    the reference `excalidraw`, a sketch that uses every shape, line and arrowhead the reader
    draws.
*   [Draw a view from a Draw.io file](draw-a-view-from-a-drawio-file.md): the same for a
    Draw.io drawing, whose shapes are tagged in Edit Data.
*   [Diagnostics](../../reference/diagnostics.md): `LCL-R080` to `LCL-R089`.
*   [The plan](../../reference/plan.md#a-part-of-a-diagram): what a part of a diagram holds.
*   [Design 30](../../architecture/designs/30-drawings-with-hooks.md): what is drawn, dropped
    and refused, and why Excalidraw itself never runs.

## History

| Date | What changed |
|---|---|
| 2026-12-13 | First written, with Excalidraw views ([design 30](../../architecture/designs/30-drawings-with-hooks.md), build step 2). |
