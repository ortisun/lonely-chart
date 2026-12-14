# A refund, from the sketch to the process

The golden presentation of drawings with hooks
([design 30, decision 23](../../../docs/architecture/designs/30-drawings-with-hooks.md)).
A support agent sees the journey of a refund as a sketch on a whiteboard. Then the tags of
the sketch open what lies behind each part: a picture of the refund page the customer fills
in, a drawing of the services behind it, and the process of the refund in BPMN, two levels
deep. The last scene rises back to the sketch. The drawings stay in the files of the tools
the team keeps them in, so the story is told over the drawings people already have.

| Scene | What it shows | Length |
|---|---|---|
| `the-journey` | The Excalidraw sketch: the customer fills in the refund page, which sends the request to the shop services, which start the check of the return | 1.0 s |
| `two-endings` | The check approves the payment back, which becomes money back, or refuses with the reason why not | 1.0 s |
| `the-refund-page` | The tag `#page` opens a picture of the refund page in a callout beside the sketch | 1.3 s |
| `the-services` | The tag `#services` opens the Draw.io drawing of the services: storefront, returns, warehouse, payments, ledger, email | 1.3 s |
| `into-the-process` | The tag `#check` dives into the BPMN process: the sketch's box grows into the whole process, and the check of the return is the subprocess "Check the return" | 2.2 s |
| `inside-the-check` | The collapsed subprocess "Check the return" dives into its own diagram, and its subprocess "Compare the photos" one level deeper | 2.2 s |
| `the-payment` | Two rises back to the process, where the payment back is written in the ledger | 3.4 s |
| `back-to-the-sketch` | The last rise returns to the whole sketch, the payment back and the money back pointed at | 2.2 s |

It uses one model for the three drawings. The sketch's part tagged `#check` and the BPMN
subprocess tagged `#return` are both the entity `check`, and the sketch's `#refund` and the
BPMN service task tagged `#payment` are both `payment`. Because of that, the outline names
each part the same way in every view, and the panel of an entity is the same whichever
drawing it was selected in.

The three hooks of the sketch are written in the document, on its tags
([Open a hook of a drawing](../../../docs/guide/language/open-a-hook-of-a-drawing.md)). The
two dives under the process are not: the BPMN file draws each collapsed subprocess in a
diagram of its own, so each one dives by itself
([Draw a view from a BPMN file](../../../docs/guide/language/draw-a-view-from-a-bpmn-file.md)).
Once the story is paused, every hook shows its mark, and a viewer can open the hooks in any
order, go deeper than the story did, and rise back by the breadcrumb
([Play a story](../../../docs/guide/player/play-a-story.md#open-the-hooks-of-a-drawing)).

## The files

| File | What it is |
|---|---|
| `document.lcl.xml` | The story: the model, the three views and the eight scenes |
| `drawings/journey.excalidraw` | The sketch of the journey, an Excalidraw scene. Each part a story names carries a tag in its link, such as `#customer` |
| `drawings/services.drawio` | The services, a Draw.io file. Each part a story names is a `UserObject` with a `tags` attribute |
| `diagrams/refund.bpmn` | The refund process, a BPMN 2.0 file with its diagram and one diagram for each collapsed subprocess. Each part a story names carries a tag in its documentation, such as `#payment` |
| `screens/refund-page.png` | The refund page of a plain shop, 960 by 600 pixels |

None of these files was saved by Excalidraw, Draw.io or a BPMN modeler, and the picture is
not a screenshot of a real shop. The sketch, the services drawing and the picture are
written by a script,
[`make.py`](../../../docs/verification/2026-12-14-the-refund-journey/make.py), from shapes
and words, in the form each tool saves; the BPMN file is the one of the language fixture
139, written by hand. Each file opens in its tool, and a change saved there is what the
story draws the next time it is compiled.

## What it simplifies

The story names what it leaves out, so that it teaches nothing false:

*   **One shop, one refund.** The story does not show a partial refund, a refund without a
    return, or a refund paid to another means than the card.
*   **The services** are named by what they do, with no protocol and no queue between them.
    The warehouse receives the parcel; the story shows it only in the drawing of the
    services.
*   **The check of the return** is two steps, inspecting the item and comparing it with the
    photos of the order. A real check may weigh the parcel, test the item or ask the
    customer.
*   **The reminder after two days** and the policy of 30 days are in the process, and the
    story does not stop on them.

## State

The document compiles without a diagnostic and is in the canonical form. The test
`golden.rs` of `crates/lcl` checks its plan: the scenes in order, one view of each kind of
drawing, the three hooks of the sketch and what each opens, the three dives and the three
rises in order, and the two callouts. It prints the lengths above. A test of
`packages/visual-runtime` plays it: the callouts of the page and the services, the
breadcrumb "Journey, Process, Check the return, Compare the photos" two levels under the
process, the outline's words, and the whole sketch in the last frame. The player plays it,
and the showroom shows it with the other golden presentations. The note
[The refund journey, played in Chrome](../../../docs/verification/2026-12-14-the-refund-journey.md)
records a playthrough, in both themes and on a phone.

The document is under CC0 1.0, as [the examples](../../README.md#license) are, and so are
its drawings and its picture.
