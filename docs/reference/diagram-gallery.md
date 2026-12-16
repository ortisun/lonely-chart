---
title: "The diagram gallery"
type: reference
area: reference
date: 2026-12-12
summary: "Every reference of libraries/diagrams/: the files of a reference, the keys of its fidelity report, and each appearance of the six references with the part it maps."
---

# The diagram gallery

The diagram gallery, `libraries/diagrams/`, holds one small, correct story for each notation
the compiler reads, for an author to copy
([Start from a reference of the diagram gallery](../guide/libraries/start-from-a-diagram-reference.md)).
This page lists the files of a reference, the keys of its fidelity report, and every
appearance of each reference with what it draws.
[Design 25](../architecture/designs/25-the-diagram-gallery.md) says why it is built this way.

## The files of a reference

| File | Required | What it holds |
|---|---|---|
| `document.lcl.xml` | Yes | The story, in XML, which `make xml` validates against the XSD of LCL: a model, the view in the notation, and two or three scenes. It compiles in its folder with no diagnostic at all, not even an info |
| `diagrams/<name>.mmd`, `.drawio`, `.excalidraw` or `.bpmn` | For a notation of a foreign file | The native file: a Mermaid file, an uncompressed Draw.io file, an Excalidraw file or a BPMN 2.0 file. Every file of `diagrams/` is the `source` of a view of the document |
| `fidelity.json` | Yes | The fidelity report below, which `crates/lcl/tests/gallery.rs` compares with what the compiler gives |
| `README.md` | Yes | What the reference shows, how to start from it, and what the notation leaves out |

A reference is CC0 1.0, as all of the project's own content is, so a copy needs no
attribution.

## The fidelity report

`fidelity.json` is an object with one key, `views`: for each view of the plan, in the order
of the document, an object with these keys.

| Key | What it holds |
|---|---|
| `id` | The view's identifier |
| `kind` | `mermaid`, `drawio`, `excalidraw`, `bpmn` or `canvas` |
| `source` | For a Mermaid, a Draw.io, an Excalidraw or a BPMN view, the path of its file |
| `appearances` | Each appearance of the view, in the order of the plan, as below |

An appearance:

| Key | What it holds |
|---|---|
| `name` | Its name in the plan: its `id`, its entity or its relation; `~` and the address for a backdrop part |
| `draws` | `entity <id>`, `relation <id>`, or `its own` for a part with a name of its own or a backdrop part |
| `part` | For a Mermaid, a Draw.io, an Excalidraw or a BPMN view, the part of the file it maps: `kind` (`node`, `edge`, `participant`, `message` or `note`), `address`, `backdrop` when no appearance names it, and the `shape`, `text`, `line`, `head`, `tail`, `border`, `title`, `markers` and `tags` the reader read |
| `laid out` | For a canvas laid out by the compiler, `box` or `connector` |

Positions and routes are left out: they belong to automatic layout, whose own tests check
them, and a reference's report changes only when a reader maps the notation differently.
After such a change that is meant, write the reports again and read the difference:

```bash
LONELY_CHART_WRITE_GALLERY=1 cargo test -p lcl --test gallery
```

## The references

### `block-diagram`

The parts of a web application: eight entities and eight relations on a canvas laid out from
left to right with `layout: right`, in three scenes. No foreign file.

#### View `parts`

| Appearance | Draws | Laid out as |
|---|---|---|
| `browser` | entity browser | box |
| `cdn` | entity cdn | box |
| `balancer` | entity balancer | box |
| `app` | entity app | box |
| `cache` | entity cache | box |
| `database` | entity database | box |
| `queue` | entity queue | box |
| `worker` | entity worker | box |
| `loads` | relation loads | connector |
| `calls` | relation calls | connector |
| `forwards` | relation forwards | connector |
| `reads-cache` | relation reads-cache | connector |
| `stores` | relation stores | connector |
| `enqueues` | relation enqueues | connector |
| `takes` | relation takes | connector |
| `writes` | relation writes | connector |

### `bpmn`

An order, from `diagrams/order.bpmn`, a BPMN 2.0 collaboration as bpmn.io saves it: eight
entities and four relations bound to its elements, the tasks and events by a tag written in
their documentation and the flows by their ids, twenty-five parts in the backdrop, in three
scenes. It holds two pools, one closed, and two lanes titled along their left side; a message
start event, end events that throw a message or escalate, a boundary timer; an exclusive
gateway with its default flow and two parallel gateways; a user, a service, a manual and a
send task and a call activity; a data object, a data store and an annotation; and every kind
of flow: sequence, default, message, association and data association. The column "Outline,
markers and title" lists the `border`, the `markers` and the `title` of the part.

#### View `process`

| Appearance | Draws | Part | Address | Shape or line | Outline, markers and title | Tags | Text |
|---|---|---|---|---|---|---|---|
| `~Participant_customer` | its own | node (backdrop) | `Participant_customer` | rectangle |  |  | Customer |
| `~Participant_shop` | its own | node (backdrop) | `Participant_shop` | frame | title left |  | Shop |
| `~Lane_sales` | its own | node (backdrop) | `Lane_sales` | frame | title left |  | Sales |
| `~Lane_warehouse` | its own | node (backdrop) | `Lane_warehouse` | frame | title left |  | Warehouse |
| `order` | entity order | node | `Start_order` | circle | thin, message-catch | `order` | Order received |
| `check` | entity check | node | `Task_check` | rounded | user-task | `check` | Check the order |
| `stock` | entity stock | node | `Gateway_stock` | diamond | exclusive | `stock` | In stock? |
| `~End_sorry` | its own | node (backdrop) | `End_sorry` | circle | thick, message-throw |  | Out of stock |
| `~Gateway_split` | its own | node (backdrop) | `Gateway_split` | diamond | parallel |  |  |
| `payment` | entity payment | node | `Task_charge` | rounded | service-task | `payment` | Charge the card |
| `~Gateway_join` | its own | node (backdrop) | `Gateway_join` | diamond | parallel |  |  |
| `billing` | entity billing | node | `Call_bill` | rounded | thick | `billing` | Send the invoice |
| `shipping` | entity shipping | node | `Task_ship` | rounded | send-task | `shipping` | Ship the parcel |
| `delivery` | entity delivery | node | `End_delivered` | circle | thick | `delivered` | Delivered |
| `~Note_both` | its own | node (backdrop) | `Note_both` | bracket |  |  | Both happen at once |
| `packing` | entity packing | node | `Task_pack` | rounded | manual-task | `packing` | Pack the parcel |
| `~Timer_day` | its own | node (backdrop) | `Timer_day` | circle | double, timer-catch |  | 1 day |
| `~End_late` | its own | node (backdrop) | `End_late` | circle | thick, escalation-throw |  | Escalated |
| `~Store_stock` | its own | node (backdrop) | `Store_stock` | cylinder |  |  | Stock |
| `~Data_order` | its own | node (backdrop) | `Data_order` | page |  |  | Order |
| `starts` | relation starts | edge | `Flow_start` | solid arrow |  |  |  |
| `decides` | relation decides | edge | `Flow_checked` | solid arrow |  |  |  |
| `~Flow_yes` | its own | edge (backdrop) | `Flow_yes` | solid arrow |  |  | yes |
| `~Flow_no` | its own | edge (backdrop) | `Flow_no` | solid arrow from slash |  |  | no |
| `~Flow_to_charge` | its own | edge (backdrop) | `Flow_to_charge` | solid arrow |  |  |  |
| `~Flow_to_pack` | its own | edge (backdrop) | `Flow_to_pack` | solid arrow |  |  |  |
| `~Flow_charged` | its own | edge (backdrop) | `Flow_charged` | solid arrow |  |  |  |
| `~Flow_packed` | its own | edge (backdrop) | `Flow_packed` | solid arrow |  |  |  |
| `~Flow_late` | its own | edge (backdrop) | `Flow_late` | solid arrow |  |  |  |
| `~Flow_bill` | its own | edge (backdrop) | `Flow_bill` | solid arrow |  |  |  |
| `bills` | relation bills | edge | `Flow_ship` | solid arrow |  |  |  |
| `ends` | relation ends | edge | `Flow_done` | solid arrow |  |  |  |
| `~Input_order` | its own | edge (backdrop) | `Input_order` | dotted open |  |  |  |
| `~Output_stock` | its own | edge (backdrop) | `Output_stock` | dotted open |  |  |  |
| `~Association_both` | its own | edge (backdrop) | `Association_both` | dotted none |  |  |  |
| `~Message_order` | its own | edge (backdrop) | `Message_order` | dashed hollow-triangle from hollow-circle |  |  | order |
| `~Message_parcel` | its own | edge (backdrop) | `Message_parcel` | dashed hollow-triangle from hollow-circle |  |  | parcel |

### `drawio`

A delivery pipeline, from `diagrams/pipeline.drawio`, a Draw.io file of one page: seven
entities and five relations bound to its cells, most by a tag written in Draw.io and the lines
by the ids of their cells, eleven parts in the backdrop, in three scenes. It uses every shape
the reader draws (ellipse, rounded box, rectangle, diamond, store, note, text and two lanes),
a group, a box placed at fractions of its lane, orthogonal lines through points and from fixed
sides, labels of a line of its own and of a label cell, and the lines and ends Draw.io gives:
solid, dashed, dotted and thick; an arrow, a triangle filled and hollow, an open arrow, a cross,
a diamond filled and hollow, a circle filled and hollow, and a bar. A line's start is written
after "from"; a label's line break is written ` / `.

#### View `pipeline`

| Appearance | Draws | Part | Address | Shape or line | Tags | Text |
|---|---|---|---|---|---|---|
| `developer` | entity developer | node | `developer` | ellipse | `developer` | Developer |
| `repository` | entity repository | node | `repository` | rounded | `repository` | Repository |
| `~ci` | its own | node (backdrop) | `ci` | frame |  | Continuous integration |
| `build` | entity build | node | `build` | rectangle | `build` | Build the image |
| `tests` | its own | node | `tests` | diamond | `tests` | Tests pass? |
| `registry` | entity registry | node | `registry` | cylinder | `registry` | Image registry |
| `~cd` | its own | node (backdrop) | `cd` | frame |  | Delivery |
| `staging` | entity staging | node | `staging` | rounded | `staging` | Staging |
| `production` | entity production | node | `production` | rounded | `production` | Production |
| `~rule` | its own | node (backdrop) | `rule` | note |  | Only a green build / is shipped. |
| `~version` | its own | node (backdrop) | `version` | text |  | Release 2.4 |
| `metrics` | entity metrics | node | `metrics` | rectangle | `metrics` | Metrics |
| `~logs` | its own | node (backdrop) | `logs` | rectangle | `logs` | Logs |
| `pushes` | relation pushes | edge | `push` | solid arrow |  | push |
| `triggers` | relation triggers | edge | `trigger` | solid triangle |  | trigger |
| `~check` | its own | edge (backdrop) | `check` | solid open |  |  |
| `published` | its own | edge | `publish` | solid hollow-triangle |  | yes |
| `rejected` | its own | edge | `reject` | dashed cross |  | no |
| `deploys` | relation deploys | edge | `deploy` | solid arrow |  |  |
| `promotes` | relation promotes | edge | `promote` | thick arrow |  | promote |
| `observes` | relation observes | edge | `observe` | dotted hollow-diamond from circle |  |  |
| `~record` | its own | edge (backdrop) | `record` | solid diamond from bar |  |  |
| `~correlate` | its own | edge (backdrop) | `correlate` | solid hollow-circle from hollow-circle |  |  |
| `~remark` | its own | edge (backdrop) | `remark` | dashed none |  |  |

### `excalidraw`

A support ticket, from `diagrams/ticket.excalidraw`, a sketch saved from Excalidraw: five
entities and four relations bound to its elements, the shapes by a tag written as their link
and the arrows by their ids, eleven parts in the backdrop, in three scenes. It uses every
shape the reader draws (ellipse, rectangle, rounded rectangle, diamond, text and a frame), a
stroke drawn by hand, labels bound to shapes and to arrows, the lines solid, dashed, dotted
and thick, and every arrowhead Excalidraw draws. A line's start is written after "from"; a
label's line break is written ` / `.

#### View `support`

| Appearance | Draws | Part | Address | Shape or line | Tags | Text |
|---|---|---|---|---|---|---|
| `~title` | its own | node (backdrop) | `title` | text |  | A support ticket, sketched |
| `customer` | entity customer | node | `customer` | ellipse | `customer` | Customer |
| `ticket` | entity ticket | node | `ticket` | rounded | `ticket` | Open a ticket |
| `triage` | its own | node | `urgent` | diamond | `triage` | Urgent? |
| `on-call` | entity on-call | node | `oncall` | rectangle | `on-call` | On-call engineer |
| `queue` | entity queue | node | `queue` | rectangle | `queue` | Support queue |
| `fix` | entity fix | node | `fix` | rounded | `fix` | Fix and reply |
| `~customer-says` | its own | node (backdrop) | `customer-says` | rectangle |  | Customer / confirms |
| `~sla` | its own | node (backdrop) | `sla` | text |  | Within an hour, / day or night |
| `~support` | its own | node (backdrop) | `support` | frame | `support` | Support |
| `~underline` | its own | edge (backdrop) | `underline` | solid none |  |  |
| `opens` | relation opens | edge | `opens` | solid triangle |  |  |
| `triaged` | its own | edge | `triages` | solid open from circle |  |  |
| `paged` | its own | edge | `pages` | thick hollow-triangle |  | yes |
| `queued` | its own | edge | `queues` | dashed open |  | no |
| `fixes` | relation fixes | edge | `fixes` | solid hollow-circle |  |  |
| `picks` | relation picks | edge | `picks` | solid diamond from bar |  |  |
| `~replies` | its own | edge (backdrop) | `replies` | dotted hollow-diamond from hollow-circle |  |  |
| `~closes` | its own | edge (backdrop) | `closes` | solid circle |  |  |
| `~check-mark` | its own | edge (backdrop) | `check-mark` | solid none |  |  |

### `flowchart`

A request to a web service, from `diagrams/request.mmd`, a flowchart laid out left to right:
five entities and three relations bound to its nodes and edges, eight parts in the backdrop,
in two scenes. It uses every shape (ellipse, pill, rectangle, diamond) and every line
(solid, thick, dashed, and no arrow) the reader draws, with labels.

#### View `request`

| Appearance | Draws | Part | Address | Shape or line | Text |
|---|---|---|---|---|---|
| `user` | entity user | node | `user` | ellipse | User |
| `balancer` | entity balancer | node | `balancer` | rounded | Load balancer |
| `web-1` | entity web-1 | node | `web1` | rectangle | Web server 1 |
| `web-2` | entity web-2 | node | `web2` | rectangle | Web server 2 |
| `cache-check` | its own | node | `cache` | diamond | In the cache? |
| `~reply` | its own | node (backdrop) | `reply` | rounded | Send the page |
| `database` | entity database | node | `store` | rectangle | Read the database |
| `~log` | its own | node (backdrop) | `log` | rectangle | Write the access log |
| `~audit` | its own | node (backdrop) | `audit` | rectangle | Audit trail |
| `requests` | relation requests | edge | `user>balancer` | solid arrow | GET /page |
| `spreads-1` | relation spreads-1 | edge | `balancer>web1` | solid arrow |  |
| `spreads-2` | relation spreads-2 | edge | `balancer>web2` | solid arrow |  |
| `~web1>cache` | its own | edge (backdrop) | `web1>cache` | solid arrow |  |
| `~web2>cache` | its own | edge (backdrop) | `web2>cache` | solid arrow |  |
| `~cache>reply` | its own | edge (backdrop) | `cache>reply` | solid arrow | yes |
| `miss` | its own | edge | `cache>store` | thick arrow | no |
| `~balancer>log` | its own | edge (backdrop) | `balancer>log` | dashed arrow | every request |
| `~log>audit` | its own | edge (backdrop) | `log>audit` | solid none |  |

### `sequence`

A payment by card, from `diagrams/payment.mmd`, with `title`, `accDescr` and `autonumber`:
four participants bound to entities, two messages bound to relations, five to names of their
own, seven parts in the backdrop, in two scenes. It uses every tip the reader draws, a call
to oneself and a note, and addresses messages between the same two with `#n`.

#### View `payment`

| Appearance | Draws | Part | Address | Shape or line | Text |
|---|---|---|---|---|---|
| `customer` | entity customer | participant | `customer` | ellipse | Customer |
| `terminal` | entity terminal | participant | `terminal` | rectangle | Card terminal |
| `processor` | entity processor | participant | `processor` | rectangle | Payment processor |
| `issuer` | entity issuer | participant | `issuer` | rectangle | Card issuer |
| `~note-1` | its own | note (backdrop) | `note-1` | note | The shop never stores the card number |
| `tap` | its own | message | `customer>terminal#1` | solid arrow | 1. Tap the card |
| `authorizes` | relation authorizes | message | `terminal>processor#1` | solid arrow | 2. Authorize 42.00 |
| `asks-the-issuer` | relation asks-the-issuer | message | `processor>issuer#1` | solid arrow | 3. Is the card good for 42.00? |
| `check` | its own | message | `issuer>issuer` | solid arrow | 4. Check the balance and the fraud rules |
| `approved` | its own | message | `issuer>processor` | dashed arrow | 5. Approved |
| `~processor>terminal#1` | its own | message (backdrop) | `processor>terminal#1` | dashed arrow | 6. Approved, with a code |
| `~terminal>customer#1` | its own | message (backdrop) | `terminal>customer#1` | solid open | 7. Approved |
| `settle` | its own | message | `terminal>processor#2` | solid arrow | 8. Settle the day |
| `~processor>issuer#2` | its own | message (backdrop) | `processor>issuer#2` | dashed open | 9. The day's batch |
| `~terminal>processor#3` | its own | message (backdrop) | `terminal>processor#3` | solid cross | 10. The same code again |
| `refused` | its own | message | `processor>terminal#2` | dashed cross | 11. Refused |
| `~terminal>customer#2` | its own | message (backdrop) | `terminal>customer#2` | solid none | 12. The receipt |
| `~customer>terminal#2` | its own | message (backdrop) | `customer>terminal#2` | dashed none | 13. Takes the receipt |

## History

| Date | What changed |
|---|---|
| 2026-12-13 | The reference `bpmn`, a BPMN 2.0 collaboration ([design 30](../architecture/designs/30-drawings-with-hooks.md)); the report records the `border`, the `title` and the `markers` of a part. |
| 2026-12-13 | The reference `excalidraw`, an Excalidraw sketch ([design 30](../architecture/designs/30-drawings-with-hooks.md)). |
| 2026-12-13 | The reference `drawio`, a Draw.io file ([design 30](../architecture/designs/30-drawings-with-hooks.md)); the report records the `tail` and the `tags` of a part. |
| 2026-12-12 | Each reference is written in XML, `document.lcl.xml` ([decision record 43](../architecture/decisions/0043-every-file-of-lcl-is-written-in-xml-and-checked-by-a-generated-xsd.md)). |
| 2026-12-12 | First written, with the references `block-diagram`, `flowchart` and `sequence`. |
