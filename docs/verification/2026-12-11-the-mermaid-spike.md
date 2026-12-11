---
title: "The Mermaid spike: nodes, edges, labels, participants and messages of Mermaid 12.4.1 can be addressed, with two rules an adapter must add"
type: record
area: verification
date: 2026-12-11
---

# The Mermaid spike: nodes, edges, labels, participants and messages of Mermaid 12.4.1 can be addressed, with two rules an adapter must add

**Date:** 2026-12-11.

**What was run:** a throwaway page in the scratchpad that loads Mermaid 12.4.1 from npm
(MIT, installed with `--ignore-scripts`), renders diagrams with `mermaid.render` under
`securityLevel: "strict"`, and reads the attributes of the SVG it returns. It was served on
`127.0.0.1` and run in Chrome. Its code was thrown away, as a spike's is, on the branch
`feature/mermaid-spike` cut from `develop` at `b55fdbb`.

**On what:** a flowchart of five nodes and four labeled edges (a payment checked, valid or
invalid), the same flowchart edited (a node added before the others, a label changed, an
edge added), a sequence diagram of three participants and four messages, the same with a
message inserted, and small diagrams for the edge cases below.

**The result: yes, under a pinned version, with two rules an adapter adds. Every node,
edge, edge label and participant carries its name from the source, and the same source
gives the same addresses on every render. After the edit, the five nodes and the four edges
kept their addresses. A message carries only its position, so an inserted message moves
every later one: 1 of 4 kept its `data-id`; an address made of its sender, its receiver and
its count between them kept 4 of 4. And two edges whose names join to the same text, such as
`a_b --> c` and `a --> b_c`, get one identifier, and Mermaid 12.4.1 then fails to render the
diagram.**

**What it does not cover:** the other kinds of diagram (class, state, entity, Gantt);
another version of Mermaid; how long a render takes; and the sanitizing of the SVG, which
the threat model plans for the adapter.

## What the SVG carries

| Thing | Where its address is | Example | Survives the edit |
|---|---|---|---|
| A flowchart node | `id` of its `g.node`: the render's id, `flowchart`, the name, a counter | `dF1a-flowchart-request-0` | The name, yes; the counter, no (`request-0` became `request-1`) |
| A flowchart edge | `data-id` of its `path.flowchart-link`: `L`, the two names, the number of the edge between them | `L_request_validation_0` | Yes, 4 of 4 |
| An edge's label | `data-id` of an element inside its `g.edgeLabel`, the edge's own | `L_x_y_0` | As its edge |
| A participant | `data-et="participant"` and `data-id`, the name | `data-id="db"` | Yes |
| A message | `data-et="message"`, `data-id` its position, `data-from`, `data-to`; its text is the `text.messageText` of the same rank | `data-id="i1" data-from="api" data-to="db"` | The position, no; sender, receiver and rank, yes |

## The two rules

1.  **A node is named by the part of its `id` between `flowchart-` and the last `-<n>`,**
    never by the whole `id`, which holds the render's id and a counter that depends on what
    comes before it.
2.  **A message is named by its sender, its receiver and its count among the messages
    between them,** as `api>db#1`, never by its position. Inserting a message between two
    others then moves no address.

And an adapter that reads a foreign file refuses, with a diagnostic, two edges whose names
join to the same `data-id`, or gives them names of its own before rendering: Mermaid renders
nothing in that case. A name taken from LCL cannot cause it, since an identifier of LCL has
no underscore.

## The weight

`mermaid.min.js` of 12.4.1 is 5,757,583 bytes, 1,657,432 with gzip and 1,250,698 with
Brotli: with gzip, about 108 times the offline file of the player, which is 15,378 bytes
([exploring](2026-12-11-exploring.md)). Rendering at import time, in the
studio or the command line, and keeping the sanitized SVG with the map of its addresses in
the project would keep Mermaid out of the player. That is a question for the design of the
adapter in milestone 3, not decided here.
