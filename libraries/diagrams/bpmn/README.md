# bpmn

A BPMN 2.0 process told as a story: an order, from the customer who sends it, through a check
of the stock and two tasks done at once, payment and packing, to the invoice, the parcel and
its delivery.

| File | What it is |
|---|---|
| `diagrams/order.bpmn` | The process, in the BPMN 2.0 file a modeler such as bpmn.io or Camunda Modeler saves |
| `document.lcl.xml` | Eight entities and four relations bound to its elements, by tag and by id, and three scenes |
| `fidelity.json` | The parts of the diagram and what each appearance draws |

## What it shows

*   **A collaboration:** the pool Shop with its lanes Sales and Warehouse, titled along their
    left side, and the pool Customer drawn closed, a box that message flows reach.
*   **Events whose outline and marker say which:** a start event that catches a message, an
    end event that throws one, a plain end event with its thick outline, a boundary timer on
    the packing, and an end event that escalates.
*   **Gateways:** an exclusive gateway with its X and its default flow, `no`, slashed at its
    start, and a parallel split and join, each with its plus.
*   **Activities with their kind:** a user task, a service task, a manual task, a send task,
    and a call activity with its thick outline.
*   **Data and an annotation:** a data object read by the check, a data store the packing
    writes, and a text annotation in its open bracket, joined by a dotted association.
*   **Bindings of the two kinds:** `tag` for the tasks and events, each tagged with a word
    `#payment` in its documentation, and `part` for the flows, by their ids.

## Start from it

Copy the folder and open `diagrams/order.bpmn` in a BPMN modeler: bpmn.io in a browser, or
Camunda Modeler. To tag an element, select it, open the properties panel, and write `#` and
the tag in its documentation, such as `#payment`; several tags are written apart by spaces,
among other words. Save the diagram as a `.bpmn` file. Then bind each part your story tells
with `tag="<tag>"` or `part="<id>"`, where the id is the one the panel shows, and run
`lonely-chart validate` on the folder.

## What it leaves out

The player draws in the theme's colors and font, so the colors a modeler writes are dropped
with the warning `LCL-R085`; what a process engine reads, as conditions, scripts and the
properties of Camunda or Zeebe, is never read: a story over a process illustrates it and does
not run it. The whole table is in
[Draw a view from a BPMN file](../../../docs/guide/language/draw-a-view-from-a-bpmn-file.md#what-the-reader-draws).
