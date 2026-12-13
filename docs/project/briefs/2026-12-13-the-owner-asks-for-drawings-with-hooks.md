---
title: "The owner asks for drawings with hooks"
type: brief
area: project
date: 2026-12-13
summary: "The owner asks that Excalidraw, Draw.io and BPMN drawings be views of a story, with tags in the drawings that pull images, diagrams and sub-diagrams as the story moves over them, as Prezi does."
---

# The owner asks for drawings with hooks

The owner opened the showroom and asked to see an example of Excalidraw or Draw.io. The
agent answered that no story could show one yet: a library of Excalidraw imports as an
asset set ([design 24](../../architecture/designs/24-excalidraw-libraries.md)), and drawings
in stories waited for milestone 7. The owner answered with this request. This page keeps it
as given and says how it is read.

## The request, as received

> Planeje e implemente a utilizacao de draw.io e excalidraw. Também implemente e planeje a
> utilizacao de bpmn. Conforme afirmei no master prompt do projeto, a ideia é termos tags
> nos desenhos excalidraw, draw.io e bpmn que a medida que avançamos sobre o desenho ele
> puxe ganchos mostrando imagens, diagramas e sub diagramas. Algo como o pretz faz. Por ser
> bastante utilizado, acredito que seria um baita diferencial ter esses diagramas
> iterativos.

In English: plan and build the use of Draw.io and Excalidraw, and plan and build the use of
BPMN. As the master prompt says, the drawings of Excalidraw, Draw.io and BPMN carry tags,
and as the story moves over a drawing, the tags pull hooks that show images, diagrams and
sub-diagrams, as Prezi does. These tools are widely used, so interactive diagrams of them
would set the product apart.

## How it is read

*   **"Pretz" is Prezi**, which [the master prompt](2026-12-10-the-master-product-and-engineering-prompt.md)
    names for its spatial presentation: one large canvas, a path of stops, and a zoom into
    a frame that opens on the detail inside it.
*   **The three formats are views of a story**, as a Mermaid file is since
    [design 23](../../architecture/designs/23-mermaid-views.md): the file stays the author's,
    edited in its own tool, and the story is told over it. The master prompt asks for this
    in its section on adapters ("Excalidraw: native scene import, element IDs and custom
    data. Draw.io: native XML preservation, stable element mapping") and in its notations
    ("BPMN 2.0 pools, lanes, events, tasks, gateways, subprocesses and message flows").
*   **A tag is written in the drawing's own tool**, so an author who draws in Draw.io marks
    a shape there, and the story finds it by that mark.
*   **A hook is what a tagged part opens:** an image, another diagram, or a sub-diagram
    entered by a zoom into the part. A story opens hooks as it plays, and a viewer opens
    them by hand, which is what "interactive" asks.
*   **It moves milestone 7's drawings forward.** The roadmap kept Excalidraw, Draw.io and
    BPMN for milestone 7. The owner's request puts them first, before the rest of
    milestone 5, and the roadmap says so.
*   **It is planned and built under the instruction of 2026-12-12**
    ([the brief](2026-12-12-the-owner-asks-to-build-everything.md)): the agent decides
    with independent expert reviews, records the decisions in
    [design 30](../../architecture/designs/30-drawings-with-hooks.md) and its decision
    record, and builds the steps without asking.

## What it changed

*   [Design 30](../../architecture/designs/30-drawings-with-hooks.md) plans the three
    readers, tags, hooks and the player's interactive drawings.
*   [Decision record 47](../../architecture/decisions/0047-drawings-are-read-by-readers-in-the-compiler-and-open-hooks.md)
    records the one-way doors: three new kinds of view, and hooks in the language and the
    plan.
*   [The roadmap](../roadmap.md) moves the drawings of milestone 7 into the current work.
