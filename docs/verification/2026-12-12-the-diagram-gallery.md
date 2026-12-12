---
title: "The diagram gallery: three references compile with no diagnostic, give their fidelity reports, and play to their last scene in the showroom"
type: record
area: verification
date: 2026-12-12
---

# The diagram gallery: three references compile with no diagnostic, give their fidelity reports, and play to their last scene in the showroom

**Date:** 2026-12-12.

**What was run:** `cargo test -p lcl --test gallery` and `make test-typescript` on the branch
`feature/diagram-gallery`, after merging `develop` at the code editor of the studio; the
showroom in Chrome through `pnpm player`, each reference opened with Open and moved to the
end of its last scene.

**On what:** the three references of [design 25](../architecture/designs/25-the-diagram-gallery.md):
`flowchart` (`diagrams/request.mmd`, 9 nodes and 9 edges), `sequence`
(`diagrams/payment.mmd`, 4 participants, 13 messages and a note) and `block-diagram`
(8 boxes and 8 connectors). The owner's laptop, an Apple M3 Max.

## The tests

| Check | Result |
|---|---|
| Each reference compiles in its folder with no diagnostic | Passes, for all three |
| Each gives its `fidelity.json`: 18, 18 and 16 appearances | Passes |
| Every file of `diagrams/` is the source of a view, and each folder has its README | Passes |
| The reference page lists every appearance of every reference | Passes |
| The showroom compiles the gallery, skips a linked folder and refuses a linked document | Passes, in `packages/player/test/pages.test.ts` |
| The TypeScript suite, with the showroom built | 933 tests pass |

Writing the references found one fault, corrected in the same branch: `LCL-R040` offered
`issuer>processor` as the fix for `processor>issuer`, which names two messages, because the
file had one message the other way round. Fixture 90 now holds that case, and failed before
the correction.

## In the showroom

The section Diagram gallery, between Automatic layout and Edits, with each reference at the
end of its first scene:

![The section Diagram gallery of the showroom in the light theme: three tiles, The parts of a web application, A request to a web service and A payment by card, each with its folder under libraries/diagrams, the features it uses, and Open the story.](../assets/gallery/gallery-in-the-showroom.jpg)

Each reference at the end of its last scene, in the player the showroom opens:

![The flowchart reference at the end of The cache: User, Load balancer, two web servers, the diamond In the cache? with a blue spotlight, then Send the page on yes and Read the database on a thick no edge, with the dashed edge every request to Write the access log and a line to Audit trail.](../assets/gallery/flowchart.jpg)

![The sequence reference at the end of The settlement: Customer, Card terminal, Payment processor and Card issuer with dashed lifelines, thirteen numbered messages with arrows, open tips, crosses and no tips, a call of the issuer to itself, the note The shop never stores the card number, and 11. Refused in blue.](../assets/gallery/sequence.jpg)

![The block diagram reference at the end of Later: Browser, Content delivery network, Load balancer, Application, Cache, Database, Worker with a blue spotlight, and Queue, laid out from left to right with routed connectors.](../assets/gallery/block-diagram.jpg)

The flowchart was first written from the top down: in seven layers, its labels were too
small to read in the frame of the player. From left to right in five layers they read.

## What it does not cover

*   **The tiles of the section** show the end of the first scene, where a reference has
    revealed only part of its story, and their labels are small at the size of a tile.
*   **The dark theme** was not captured; the references use no color of their own.
*   **A copy made by an author** was run once, for the guide; no usability session was held.
