---
title: "0029: A Mermaid file is read by a subset reader in the compiler"
type: decision
area: architecture
number: 29
status: accepted
date: 2026-12-12
---

# 0029: A Mermaid file is read by a subset reader in the compiler

Status: accepted on 2026-12-12 by an agent, under the owner's delegation of the pending
decisions ([the brief](../../project/briefs/2026-12-11-the-owner-delegates-the-pending-decisions.md))
and the owner's instruction to build the whole roadmap and decide with experts
([the brief](../../project/briefs/2026-12-12-the-owner-asks-to-build-everything.md)). Two
independent reviews informed it: one by an expert in diagram notations and layout, one by an
expert in application security. They agreed on where the file is read and that Mermaid
itself never runs; where they differed, this record says which was taken. The owner may
reverse it.

**Context.** Milestone 3 of [the roadmap](../../project/roadmap.md#milestone-3-diagrams-come-in-packages-go-out)
asks that a Mermaid flowchart and a sequence diagram be views of a story, with entities
bound to their nodes and messages, and that a source with a callback or unsafe markup be
sanitized with a diagnostic. [The architecture](../architecture.md) planned Mermaid as an
"ingested" adapter that renders the foreign source and maps its identifiers. The spike of
2026-12-11 ran Mermaid 12.4.1 in Chrome
([the note](../../verification/2026-12-11-the-mermaid-spike.md)): nodes and edges keep their
names from the source, a message carries only its position, two edge names that join to one
identifier stop the render, and Mermaid is 1.66 megabytes with gzip. The offline file of a
story loads nothing (`default-src 'none'`), and the compiler is one Rust crate for the
command line and the browser ([decision record 2](0002-one-compiler-in-rust-for-native-and-browser.md)).
Fixture 11 and the Kubernetes golden presentation need a flowchart and a sequence diagram.

**Problem.** Authors store Mermaid files and documents that name their parts; once shipped,
what a file may hold, how a part is addressed and where the file is read are expectations.
Three choices are hard to reverse: whether the player runs Mermaid, which statements are
honored, and what an appearance writes to name a part.

**Decision.**

1.  **The compiler reads the file with a reader of its own**, `lcl::mermaid`, about 2,200
    lines of Rust with their comments and no dependency, and 450 lines of its tests. It reads a strict subset of the flowchart and
    sequence syntax, places the parts with [automatic layout](../designs/08-automatic-layout.md)
    or a sequence layout of its own, and writes them into the plan as appearances with a
    `part`. Mermaid is not a dependency of any crate or package, and no JavaScript of
    Mermaid reaches a page.
2.  **An allowlist.** What the reader draws is listed in
    [design 23](../designs/23-mermaid-views.md); a listed statement that would run, link
    or style (`click`, `link`, `%%{init}%%`, `classDef`, `style`, icons) is dropped with a
    warning; anything else is an error with its line. A label is plain text: tags other
    than five of emphasis are kept as their letters, and the characters that hide or
    reorder text are removed. Names are ASCII, and every count has a limit that is an
    error.
3.  **Appearances name parts by the source**: `node` with a node's or a participant's name,
    `edge` with `from>to`, or `from>to#n` when the pair has several links. The parts no
    appearance names are the backdrop, drawn from the first frame and out of reach of
    actions.
4.  **The file reaches the compiler through its package**, `Package::text(path, limit)`: a
    folder that follows no link and refuses anything but a regular file, a bundle, or the
    texts a page gives the browser's compiler. A package that gives no text yields a note
    in place of the drawing and a warning.

**Alternatives.**

| Alternative | Why it was not taken |
|---|---|
| Run Mermaid in the player and map its SVG, the plan of the architecture | It adds 1.66 megabytes to every player and offline file, runs a foreign renderer on author content inside the page, gives messages no identifier, and makes the drawing depend on Mermaid's version; the spike found a render that stops on two names that join |
| Run Mermaid at build time in the command line | The command line would need a JavaScript engine and a DOM, and the browser's compiler would give another answer than the command line, against decision record 2 |
| Parse with a third-party Mermaid parser in Rust | None covers both kinds with the limits and refusals a hostile file needs; the subset is small enough to own, and owning it keeps the allowlist in one place |
| Accept the whole syntax and draw what is close | A subgraph drawn without its box, or a `loop` drawn without its frame, says something else than the author drew. The security reviewer asked that nothing outside the list be rewritten |
| Drop unknown statements with a warning | A misspelled arrow would vanish from the drawing with only a warning; an error with the line is clearer and cheap to correct |
| Address a message by its position in the file | The spike found that a position changes with every edit above it, where sender, receiver and rank do not |
| Make every unnamed part an error | An author would have to name every part to tell a story about two; the backdrop lets them name only what the story tells |

**Consequences.**

*   The plan carries the drawing (`placed`, `route`, `part`, `View.size`), so the player,
    the offline file and the export draw a Mermaid view with no new code path beyond its
    shapes, lines and tips.
*   The reader is a surface of untrusted input: it has its limits, its refusals and the
    fixtures that prove them ([the threat model](../threat-model.md)).
*   What Mermaid draws that the reader does not (subgraphs, frames, activations, other
    kinds) is refused until a golden presentation needs it, by decision record 7.
*   A file that renders in Mermaid may be refused here; the message names the line and
    what to write instead.
*   The plugin contract for foreign notations is extracted from this reader when the second
    notation arrives, as the architecture's rule on interfaces asks.
