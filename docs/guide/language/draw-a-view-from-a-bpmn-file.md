---
title: "Draw a view from a BPMN file"
type: guide
area: language
date: 2026-12-13
summary: "Make a view from a BPMN 2.0 process you modeled, tag its elements in their documentation, bind them to the model, dive into a subprocess's own diagram, and correct what the compiler reports."
---

# Draw a view from a BPMN file

If your process is modeled in BPMN 2.0, in bpmn.io, Camunda Modeler, Signavio, Bizagi or any
modeler that saves the standard's file, you can tell a story over it without drawing it
again. You put the `.bpmn` file beside the document, tag the elements your story tells in
their documentation, make a view of kind `bpmn` that names the file, and bind each tagged
element to an entity or a relation of the model. The compiler reads the file, keeps the place
of every shape the modeler laid out, and writes the process into the plan in the notation of
BPMN: events as circles, activities as rounded boxes, gateways as diamonds, each with its
marker. No modeler and no process engine ever runs. This page builds a story over a refund
process, shows what the plan holds, dives into the diagram of a collapsed subprocess, and
explains what the compiler reports when a file or a binding is wrong.

## What it does

A view of kind `bpmn` has a `source`, the path of a BPMN file relative to the document, an
optional `diagram`, and appearances that each name an element of the process with `tag` or
`part`. The compiler reads the model and one of its diagrams, keeps each shape where the
diagram puts it, at twice its size, and writes each shape and each flow into the plan as an
appearance. The parts you name start hidden until a scene reveals them. The parts you do not
name are the **backdrop**: drawn from the first frame of the view, so the process reads
whole, and out of reach of actions.

```mermaid
flowchart LR
    file["diagrams/refund.bpmn<br/>the model and its diagrams,<br/>tags in the documentation"] -- "read, at most 8 MiB" --> reader["the compiler's<br/>BPMN reader"]
    doc["document.lcl.xml<br/>tag= and part=,<br/>diagram="] -- "bindings" --> reader
    reader -- "placed parts in BPMN notation,<br/>named and backdrop" --> plan["document.plan.json"]
    plan --> player["the player draws it,<br/>reveals and morphs it"]
```

The diagram shows where each part of a BPMN view comes from: the file's model says what each
element is, its diagram says where each one stands, and the document says which of them are
things of the story. The plan holds the drawing, so the player, the offline file and the
export draw it with no BPMN code.

## Tag the elements in the modeler

A tag is a word you write in the documentation of an element, after `#`. Every modeler shows
the documentation of the selected element. Tag each element your story tells:

1.  In the modeler, select the task, the event, the gateway or the data element.
2.  In its properties, under Documentation (in bpmn.io and Camunda Modeler, the General tab,
    "Element documentation"), write `#` and the tag, such as `#payment`. Write several tags
    apart by spaces, as `#payment #money`, among other words if you like: `#payment Sends the
    money back.` A tag is read in lowercase, and must then be an identifier of LCL: letters,
    digits and hyphens, from a letter. `C#` and `#1` are not tags.
3.  Save the diagram as a `.bpmn` file.

The modeler keeps the documentation in the file, on the element:

```xml
<bpmn:serviceTask id="Task_pay" name="Pay back">
  <bpmn:documentation>#payment #money Sends the money back.</bpmn:documentation>
</bpmn:serviceTask>
```

An element can also be named by its `id`, which the modeler shows in the same panel. A flow
is usually named by its id, `Flow_yes`; a modeler writes an id such as `Activity_0x1fdq7` for
an element it made, which you can rename in the panel to something that reads.

## Write the view

1.  Put the BPMN file in the document's folder or a folder under it. This one is
    `diagrams/refund.bpmn`: a collaboration of the pool Shop, with the lanes Support and
    Finance, and the closed pool Customer. A message start event, a user task with a timer on
    its border, an exclusive gateway, a collapsed subprocess, a service task that writes to a
    data store, a send task and an end event, tagged `#request`, `#review`, `#decision`,
    `#return` and `#payment #money`.

2.  Make a view of kind `bpmn` whose `source` is its path, and give it an appearance for each
    part the story tells:

    ```xml
    <bpmn id="process" source="diagrams/refund.bpmn">
      <appearances>
        <appearance entity="request" tag="request"/>
        <appearance entity="review" tag="review"/>
        <appearance entity="decision" tag="decision"/>
        <appearance entity="return-check" tag="return"/>
        <appearance entity="payment" tag="payment"/>
        <appearance entity="ledger" part="DataStoreReference_ledger"/>
        <appearance relation="reviews" part="Flow_1"/>
        <appearance relation="decides" part="Flow_2"/>
        <appearance relation="approves" part="Flow_yes"/>
        <appearance relation="pays" part="Flow_3"/>
        <appearance relation="records" part="DataOutputAssociation_1"/>
      </appearances>
    </bpmn>
    ```

3.  Tell the story with the names of the appearances, as on any view:

    ```xml
    <scene id="the-decision" covers="follow-a-refund">
      <actions>
        <reveal target="decides decision"/>
        <spotlight target="decision"/>
      </actions>
    </scene>
    ```

The whole document is [fixture 130](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/valid/130-bpmn-view).
For a larger process to start from, with parallel gateways, a call activity, a data object
and an escalation, copy [the reference `bpmn` of the diagram gallery](../libraries/start-from-a-diagram-reference.md).

## Dive into a subprocess

A BPMN file can hold several diagrams: a modeler gives a collapsed subprocess a diagram of
its own, which you open in the modeler by drilling into it (bpmn.io and Camunda Modeler draw
the arrow at the subprocess's bottom-right corner). lonely-chart reads those diagrams too: a
collapsed subprocess whose file has a diagram for it is a **drill-down**, a hook of the view
that no line of the document writes. Its name is the subprocess's `id`, and it dives into a
view drawn from that diagram, named `<view>.<subprocess id>` and titled by the subprocess's
name, in which every part is backdrop. A diagram of a drill-down can hold drill-downs of its
own, down to three levels below the view.

1.  In the modeler, collapse the subprocess and drill into it, so the modeler writes its
    diagram, and save the file. Here `Check the return` holds a diagram with its own
    collapsed subprocess, `Compare the photos`, which holds one more.

2.  Write the view as usual. It needs no `<hooks>` for the drill-downs:

    ```xml
    <bpmn id="process" source="diagrams/refund.bpmn">
      <appearances>
        <appearance entity="request" tag="request"/>
        <appearance entity="return-check" tag="return"/>
        <appearance entity="payment" tag="payment"/>
        <appearance relation="pays" part="Flow_3"/>
      </appearances>
    </bpmn>
    ```

3.  Open them from a story with `open`, by the subprocess's `id`, and rise back with
    `close`, as any hook that dives
    ([Open a hook of a drawing](open-a-hook-of-a-drawing.md)):

    ```xml
    <scene id="inside-the-check" covers="check-a-return">
      <actions>
        <open hook="SubProcess_return"/>
        <open hook="SubProcess_photos" duration="1s"/>
      </actions>
    </scene>
    <scene id="the-payment" covers="check-a-return">
      <actions>
        <close/>
        <close/>
        <reveal target="pays payment"/>
      </actions>
    </scene>
    ```

The plan holds the hook on the box of the subprocess and the views it dives into, from
[fixture 139](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/valid/139-bpmn-subprocess-dives-by-itself)
built on 2026-12-14:

| View | Its `title` and `diagram` | Its hooks |
|---|---|---|
| `process` | none, the first diagram | `SubProcess_return`, a dive into `process.SubProcess_return`, on the region 660, 740, 200 by 160 |
| `process.SubProcess_return` | Check the return, `SubProcess_return` | `SubProcess_photos`, a dive into `process.SubProcess_photos` |
| `process.SubProcess_photos` | Compare the photos, `SubProcess_photos` | none |

The camera zooms into the box of the subprocess while its diagram grows out of it, then the
diagram fills the screen:

![The dive into "Check the return": the box of the collapsed subprocess outlined in the process, its diagram of four steps growing inside it](../../assets/drawings/drill-down-diving.jpg)

![The view of the subprocess's own diagram: "Parcel arrives", "Inspect the item", the collapsed "Compare the photos" with its plus, and "Checked"; the outline lists "Dives into Check the return." and "Dives into Compare the photos."](../../assets/drawings/drill-down-check-the-return.jpg)

The outline says "Dives into Check the return." and "Rises to Process.". A hook the document
writes on the subprocess, by its `part`, by a tag that marks it alone, or `on` the appearance
that draws it, takes the place of its drill-down, so you can open the subprocess's diagram
beside the process instead, or show a picture of it:

```xml
<hooks>
  <hook part="SubProcess_return" view="return" caption="What the warehouse checks"/>
</hooks>
```

A view can also draw a subprocess's diagram itself, with `diagram`, the `id` of its
`BPMNDiagram` or of the element its plane draws, and then name its parts in appearances,
which a drill-down's view cannot:

```xml
<bpmn id="return" source="diagrams/refund.bpmn" diagram="SubProcess_return">
  <appearances>
    <appearance entity="inspection" part="Task_inspect"/>
  </appearances>
</bpmn>
```

A name that is no diagram of the file is an error that lists the diagrams it has, each with
what it draws.

## Bind the parts to the model

An appearance of a BPMN view writes one of `tag` or `part`, and one of `entity`, `relation` or
`id`, as an appearance of a Draw.io view does.

| Key | What it names | Example |
|---|---|---|
| `tag` | The one element whose documentation holds `#` and the tag. A tag on several elements marks a region, which an appearance cannot draw | `tag="payment"` |
| `part` | An element by its `id` | `part="Flow_yes"` |
| `entity` | The entity the shape draws: an event, an activity, a gateway, a data element, a pool, a lane, a group or an annotation | `entity="payment"` |
| `relation` | The relation the flow draws: a sequence flow, a message flow, an association or a data association. Its two ends must be bound to the shapes of the relation's two entities, either way round | `relation="approves"` |
| `id` | A name for a part that is not in the model, so a scene can reveal it or point at it | `id="timer"` |

A data association joins its data element and the activity that holds it in the file: the
data output association `DataOutputAssociation_1` of the task `Task_pay` joins `Task_pay` to
the store `DataStoreReference_ledger`, so it can draw the relation `records` from `payment` to
`ledger`.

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

The plan holds every shape and flow of the diagram as an appearance of the view `process`, at
twice the size of the file and centered in the view. Its parts, read from
`document.plan.json`:

| Name in the plan | Kind | | Shape or line | Outline, markers, title | Text | `placed.at` |
|---|---|---|---|---|---|---|
| `~Participant_customer` | node | backdrop | rectangle | | Customer | 80, 80 |
| `~Participant_shop` | node | backdrop | frame | title `left` | Shop | 80, 280 |
| `~Lane_support` | node | backdrop | frame | title `left` | Support | 140, 280 |
| `~Lane_finance` | node | backdrop | frame | title `left` | Finance | 140, 640 |
| `request` | node | named | circle | `thin`, `message-catch` | Request received | 224, 424 |
| `review` | node | named | rounded | `user-task` | Review the request | 400, 380 |
| `decision` | node | named | diamond | `exclusive` | Eligible? | 710, 410 |
| `return-check` | node | named | rounded | `collapsed` | Check the return | 660, 740 |
| `payment` | node | named | rounded | `service-task` | Pay back | 1000, 740 |
| `~Task_notify` | node | backdrop | rounded | `send-task` | Tell the customer | 1320, 380 |
| `~EndEvent_closed` | node | backdrop | circle | `thick` | Closed | 1664, 424 |
| `ledger` | node | named | cylinder | | Ledger | 1470, 770 |
| `~TextAnnotation_policy` | node | backdrop | bracket | | Within 30 days of delivery | 880, 300 |
| `~Event_reminder` | node | backdrop | circle | `dashed-double`, `timer-catch` | 2 days | 504, 504 |
| `reviews`, `decides`, `pays` | edge | named | solid arrow | | | |
| `approves` | edge | named | solid arrow | | yes | |
| `~Flow_no` | edge | backdrop | solid arrow, from a slash | | no | |
| `~Flow_4`, `~Flow_5` | edge | backdrop | solid arrow | | | |
| `records` | edge | named | dotted open arrow | | | |
| `~Association_policy` | edge | backdrop | dotted, no head | | | |
| `~Flow_request`, `~Flow_notice` | edge | backdrop | dashed hollow triangle, from a hollow circle | | refund request, none | |

The label of an event, a gateway or a data element stands outside its shape, in the box
`label` where the diagram puts it, or centered under the shape when the diagram gives none.
[The plan reference](../../reference/plan.md#a-part-of-a-diagram) lists every key.

## What the reader draws

The player draws BPMN in its standard notation, in the theme's colors and font
([design 30](../../architecture/designs/30-drawings-with-hooks.md), decision 5).

| In the file | In the view |
|---|---|
| `startEvent`; with `isInterrupting="false"` | A circle with a thin outline; with a dashed outline |
| `endEvent` | A circle with a thick outline |
| `intermediateCatchEvent`, `intermediateThrowEvent`, `boundaryEvent`; a boundary event with `cancelActivity="false"` | A circle with a double outline; with a dashed double outline |
| An event's definition: message, timer, error, escalation, cancel, compensate, conditional, link, signal, terminate; several of them; several with `parallelMultiple` | Its marker inside, outlined when it catches and filled when it throws; a pentagon; a plus |
| `task`, `userTask`, `serviceTask`, `sendTask`, `receiveTask`, `manualTask`, `businessRuleTask`, `scriptTask` | A box with rounded corners, an eighth of its shorter side, with the marker of its kind at the top left |
| `callActivity` | A rounded box with a thick outline |
| `standardLoopCharacteristics`, `multiInstanceLoopCharacteristics` (sequential or parallel), `isForCompensation` | At the bottom of the box: a circling arrow; three bars lying down for sequential instances, standing up for parallel ones; the compensation's two triangles |
| `subProcess`, `transaction`, `adHocSubProcess` drawn with `isExpanded="true"` | A frame titled at its top; a transaction has a double outline, an event subprocess a dotted one, an ad hoc one a tilde |
| The same, collapsed | A rounded box with a plus at its bottom |
| `exclusiveGateway` with `isMarkerVisible="true"`, `parallelGateway`, `inclusiveGateway`, `eventBasedGateway`, `complexGateway` | A diamond with an X, a plus, a circle, a pentagon in two circles, an asterisk; an exclusive gateway without the attribute is empty |
| `dataObjectReference`, `dataInput`, `dataOutput`; `dataStoreReference` | A page with a folded corner, with a hollow arrow for an input and a filled one for an output; a cylinder |
| `textAnnotation` | An open bracket before its text, of at most 2,000 characters |
| `participant` with a process; without one, or drawn with `isExpanded="false"` | A frame titled along its left side, read from bottom to top (along its top with `isHorizontal="false"`); a box with square corners |
| `lane` | A frame titled along its left side |
| `group` | A dashed frame titled at its top, from its category value |
| `sequenceFlow`; the default flow of its source; one with a `conditionExpression` out of an activity | A solid line with an arrow; with a slash at its start; with a hollow diamond at its start |
| `messageFlow` | A dashed line from a hollow circle to a hollow triangle |
| `association`; with `associationDirection` `One` or `Both`; `dataInputAssociation`, `dataOutputAssociation` | A dotted line; with an open arrow at one end or both; a dotted line with an open arrow |
| `extensionElements`, attributes of other namespaces (Camunda, Zeebe, Signavio and the like), `conditionExpression`, `script`, `timeDuration` | Skipped without a word: what a process engine runs is not part of the drawing |
| Colors (`bioc:`, `color:` attributes) | Drawn in the theme's colors, with one warning |

A file whose root is not `definitions` in the namespace of BPMN 2.0 is refused, whatever
prefix it uses; the names of elements are matched by their namespace, so `bpmn:`, `bpmn2:`,
`semantic:` and no prefix at all read the same.

## When it goes wrong

Every message about the file names the line of the element, and points at the view's
`source`. Here the tag `review` is written `reviews` and the flow `Flow_yes` is written
`Flow_Yes`:

```text
error[LCL-R088]: `diagrams/refund.bpmn` has no part tagged `reviews`. Write `review`.
  --> misnamed/document.lcl.xml:35:42
   |
35 |         <appearance entity="review" tag="reviews"/>
   |                                          ^^^^^^^
   = fix: replace it with `review`

error[LCL-R088]: `diagrams/refund.bpmn` has no part `Flow_Yes`. Write `Flow_yes`.
  --> misnamed/document.lcl.xml:42:47
   |
42 |         <appearance relation="approves" part="Flow_Yes"/>
   |                                               ^^^^^^^^
   = fix: replace it with `Flow_yes`

Checked 1 file: 2 errors, 0 warnings, 0 info.
```

| What you see | Why | What to do |
|---|---|---|
| `` error[LCL-R082]: Line 6 of `diagrams/broken.bpmn` cannot be read: its XML is broken: ... `` | The file is not well-formed XML | Save it again from the modeler |
| `` error[LCL-R082]: Line 2 of `diagrams/doctype.bpmn` cannot be read: it declares a document type, ... `` | The file declares a document type, which can make a small file expand without bound | Save it again from the modeler, which writes none |
| `` error[LCL-R082]: Line 2 of `diagrams/prefix.bpmn` cannot be read: it is not a BPMN 2.0 file: ... `` | The root is not `definitions` in the namespace of BPMN 2.0, as for a file of BPMN 1 or a prefix bound to another namespace | Export it as BPMN 2.0 |
| `` error[LCL-R081]: `diagrams/placeless.bpmn` holds no diagram, ... `` | The file holds a model with no diagram, as a process engine or a generator writes it | Open it in a modeler, which lays it out, and save it |
| `` error[LCL-R081]: Line 3 of `diagrams/choreography.bpmn` holds a `<choreography>`, ... `` | A choreography or a conversation, which the reader does not draw | Draw the process as a collaboration of pools |
| `` error[LCL-R081]: Line 12 of `diagrams/message.bpmn` holds a shape of a `<message>`, ... `` | A shape of an element the reader does not draw | Remove the shape, or draw it with an element the reader draws |
| `` error[LCL-R082]: Line 11 of `diagrams/ghost.bpmn` cannot be read: the `<BPMNShape>` `Ghost_di` draws `Task_ghost`, ... `` | A shape draws an element that is not in the model | Save it again from the modeler |
| `` error[LCL-R082]: `diagrams/one.bpmn` cannot be read: it has no diagram `Diagram_2`; its diagrams are ... `` | The view's `diagram` names no diagram of the file | Write one of the diagrams listed |
| `` error[LCL-R084]: Line 9 of `diagrams/nan.bpmn`: the part `Task_1` has `x` = `NaN`, ... `` | A limit is passed: 8 MiB, 2,000 shapes and flows, 64 diagrams, 500 characters a label, 2,000 an annotation, 500 points a flow, 20,000 points in all, 32 subprocesses and lanes inside one another, a number that is not one or is past 1,000,000 | Split the process into files or diagrams, each a view |
| `` warning[LCL-R083]: Line 184 of `diagrams/notation.bpmn`: the element `Store_orders` is drawn twice, ... `` | An element has two shapes, or an `id` with letters an address does not take, as `Tâche_1` | Tag the shape you mean, or rename the element in the modeler |
| `` warning[LCL-R085]: The part `element~42` of `diagrams/notation.bpmn` has colors written in the file: ... `` | Colors written by the modeler | Nothing, if the view reads well in the theme |
| `` warning[LCL-R085]: The part `Pixels` of `diagrams/deep.bpmn` has a diagram of its own deeper than a viewer dives, three levels below the view: it is drawn collapsed, and opens nothing. `` | A drill-down four levels below the view: a viewer that deep has lost the overview | Draw the deeper diagram as a view of its own with `diagram`, and dive into it from a view higher up |
| `` error[LCL-R088]: `diagrams/refund.bpmn` has no part tagged `reviews`. Write `review`. `` | A `tag` or a `part` names nothing in the diagram | Accept the fix, or write a tag or an id the diagram has |
| `` error[LCL-R089]: The tag `money` marks 2 parts of `diagrams/money.bpmn`, ... `` | A tag of several elements, an id drawn twice, an entity on a flow, a relation on a shape, or a relation whose ends are not its entities | Name one part, draw entities with shapes and relations with flows |

[Diagnostics](../../reference/diagnostics.md#lcl-r080-the-file-of-a-drawn-view-cannot-be-read-as-text)
explains each code with an example.

## Limits

*   **The theme's look.** The player draws in the theme's colors and font; colors a modeler
    writes are dropped with a warning, and a label is wrapped by the player, not where the
    modeler wrapped it.
*   **Small titles and labels.** A pool's or a lane's title and the label outside an event
    are drawn small, at most 24 and 20, so they fit the band and the room the diagram leaves.
*   **No separator in a pool.** The line between a pool's title band and its lanes is the
    lanes' own outline; a pool without lanes is drawn with no line along its band.
*   **No choreography and no conversation.** These diagrams of BPMN are refused.
*   **A drill-down's view names nothing.** Its parts are all backdrop, so a story opens it
    and rises from it but cannot reveal or point at one of its parts; a view that writes
    `diagram` can. Three levels of drill-downs are read below a view.

## What was verified

On 2026-12-13 ([the note](../../verification/2026-12-13-bpmn-views.md)): the reader's tests
and fixtures 130 to 133, the player's drawing of fixtures 130 and 131 and of the gallery's
reference in Chrome, and what was not verified, a file saved by a modeler itself. On
2026-12-14 ([the note](../../verification/2026-12-14-bpmn-drill-downs.md)): the drill-downs
of fixture 139 played two levels deep and back in Chrome; a file saved by a modeler itself
was again not read.

## Related pages

*   [Start from a reference of the diagram gallery](../libraries/start-from-a-diagram-reference.md):
    the reference `bpmn`, an order process with pools, lanes and every kind of flow.
*   [Draw a view from a Draw.io file](draw-a-view-from-a-drawio-file.md) and
    [Draw a view from an Excalidraw file](draw-a-view-from-an-excalidraw-file.md): the same
    for a Draw.io drawing and an Excalidraw sketch.
*   [Open a hook of a drawing](open-a-hook-of-a-drawing.md): `open` and `close`, and hooks
    the document writes.
*   [Diagnostics](../../reference/diagnostics.md): `LCL-R080` to `LCL-R089`.
*   [The plan](../../reference/plan.md#a-part-of-a-diagram): what a part of a diagram holds,
    with its `border`, `markers` and `title`.
*   [Design 30](../../architecture/designs/30-drawings-with-hooks.md): what is drawn, dropped
    and refused, and why no modeler and no engine runs.

## History

| Date | What changed |
|---|---|
| 2026-12-13 | First written, with BPMN views ([design 30](../../architecture/designs/30-drawings-with-hooks.md), build step 3). |
| 2026-12-14 | "Dive into a subprocess": a collapsed subprocess with a diagram of its own dives into it by itself (design 30, build step 4c), with the warning of a drill-down too deep. |
| 2026-12-14 | A viewer dives into a subprocess by hand, from the mark of its hook, and rises back by Escape or the breadcrumb (build step 5): the limit "Opened by the story only" is gone. |
| 2026-12-14 | Corrected: the outline said "Rises to process." with the identifier of a view that writes no title; it says "Rises to Process.", as the breadcrumb does ([the note](../../verification/2026-12-14-the-refund-journey.md)). |
