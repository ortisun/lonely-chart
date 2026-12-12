---
title: "The diagram gallery"
type: reference
area: reference
date: 2026-12-12
summary: "Every reference of libraries/diagrams/: the files of a reference, the keys of its fidelity report, and each appearance of the three references with the part it maps."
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
| `diagrams/<name>.mmd` | For a Mermaid notation | The native file. Every file of `diagrams/` is the `source` of a view of the document |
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
| `kind` | `mermaid` or `canvas` |
| `source` | For a Mermaid view, the path of its file |
| `appearances` | Each appearance of the view, in the order of the plan, as below |

An appearance:

| Key | What it holds |
|---|---|
| `name` | Its name in the plan: its `id`, its entity or its relation; `~` and the address for a backdrop part |
| `draws` | `entity <id>`, `relation <id>`, or `its own` for a part with a name of its own or a backdrop part |
| `part` | For a Mermaid view, the part of the file it maps: `kind` (`node`, `edge`, `participant`, `message` or `note`), `address`, `backdrop` when no appearance names it, and the `shape`, `text`, `line` and `head` the reader read |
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
| 2026-12-12 | Each reference is written in XML, `document.lcl.xml` ([decision record 42](../architecture/decisions/0042-every-file-of-lcl-is-written-in-xml-and-checked-by-a-generated-xsd.md)). |
| 2026-12-12 | First written, with the references `block-diagram`, `flowchart` and `sequence`. |
