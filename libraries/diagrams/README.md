# The diagram gallery

One small, correct reference for each notation the compiler reads. A reference is a folder an
author copies to start a story in that notation: a document, the native file when the
notation has one, and the fidelity report that says how the compiler maps each part.

| Reference | Notation | What it shows |
|---|---|---|
| [`flowchart/`](flowchart/README.md) | A Mermaid flowchart | A request through a load balancer, two servers and a cache: every shape and line the reader draws, parts bound to entities and relations, and a backdrop |
| [`sequence/`](sequence/README.md) | A Mermaid sequence diagram | A payment by card: an actor, participants, every tip of a message, a call to oneself, a note, numbered messages, and `#n` for several messages between the same two |
| [`block-diagram/`](block-diagram/README.md) | A canvas of LCL laid out by the compiler | The parts of a web application in layers from left to right, with no position written |

Each folder holds:

| File | What it is |
|---|---|
| `document.lcl.xml` | The story: its model, its view and two or three scenes, valid with no diagnostic |
| `diagrams/<name>.mmd` | The native file, for a notation that has one |
| `fidelity.json` | Every appearance of the view: what it draws and the part of the file it maps, or the box or connector the layout made of it |
| `README.md` | What the reference shows, how to start from it, and what the notation leaves out |

`crates/lcl/tests/gallery.rs` compiles each reference and compares its report, so a reader
that maps a reference differently fails the build. `make check` also validates and formats
every document of `libraries/`, and the showroom shows each reference in its section
Diagram gallery.

To start a story, copy a folder, rename the document's `id` and `title`, and change the file
and the bindings: [Start from a reference of the diagram gallery](../../docs/guide/libraries/start-from-a-diagram-reference.md).

C4 diagrams, state machines and BPMN enter the gallery with their readers, when a golden
presentation needs them
([decision record 7](../../docs/architecture/decisions/0007-a-dependency-enters-when-a-golden-presentation-needs-it.md)).

## License

[CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/), as all the project's
own content is.
