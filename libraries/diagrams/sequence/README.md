# sequence

A Mermaid sequence diagram drawn as a view of a story: a payment by card at a shop, from the
tap to the receipt, with the issuer's approval and the settlement at the end of the day.

| File | What it is |
|---|---|
| `diagrams/payment.mmd` | The sequence diagram, with a title, a description and numbered messages |
| `document.lcl.xml` | Four entities and two relations bound to its participants and messages, and two scenes |
| `fidelity.json` | The 18 parts of the file and what each appearance draws |

## What it shows

*   **Participants:** `actor customer as Customer`, drawn as an ellipse, and three
    `participant ... as ...`, drawn as boxes, each with its lifeline.
*   **Every tip:** `->>` and `-->>` with an arrow, `-)` and `--)` with an open arrow, `-x`
    and `--x` with a cross, `->` and `-->` with none; the dashed forms are replies.
*   **A call to oneself,** `issuer->>issuer`, drawn as a loop on the lifeline; a `Note over`
    two participants; `autonumber`, which numbers the labels; and `title` and `accDescr`.
*   **Several messages between the same two,** addressed `terminal>processor#1`,
    `terminal>processor#2` and so on in the order of the file. A message between two
    participants that draw the two entities of a relation can draw that relation, as
    `authorizes` does.

## Start from it

Copy the folder, write your messages in `diagrams/payment.mmd`, and bind the participants and
the messages your story tells. When two participants exchange several messages, write the
`#n` of the one you mean: `terminal>processor` alone is `LCL-R040`, which lists the
addresses to choose from.

## What it leaves out

The frames `loop`, `alt` and the others that hold a branch are refused with `LCL-R034`,
since a branch drawn without its frame would say something else; `activate`, `deactivate`
and the frames `rect` and `box` are dropped with the warning `LCL-R038`, and `create` and
`destroy` are refused. The whole table is in
[Draw a view from a Mermaid file](../../../docs/guide/language/draw-a-view-from-a-mermaid-file.md#what-the-reader-draws).
