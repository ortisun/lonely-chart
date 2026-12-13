---
title: "0047: Drawings are read by readers in the compiler, and their tags open hooks"
type: decision
area: architecture
number: 47
status: accepted
date: 2026-12-13
---

# 0047: Drawings are read by readers in the compiler, and their tags open hooks

Status: accepted on 2026-12-13 by an agent, under the owner's instruction to build the
whole roadmap and decide with experts
([the brief](../../project/briefs/2026-12-12-the-owner-asks-to-build-everything.md)), for
the owner's request of the same day
([the brief](../../project/briefs/2026-12-13-the-owner-asks-for-drawings-with-hooks.md)).
Three independent reviews informed it: one of interaction design and learning, one of the
three notations and their files, one of application security and architecture. Design 30
records what each changed. The owner may reverse it.

**Context.** The owner asks that Excalidraw, Draw.io and BPMN drawings be views of a story,
with tags in the drawings that pull hooks showing images, diagrams and sub-diagrams as the
story moves over them, as Prezi does. [Decision record 29](0029-a-mermaid-file-is-read-by-a-subset-reader-in-the-compiler.md)
already reads Mermaid files with a subset reader in the compiler. The compiler is one Rust
crate, built for the command line and for the browser, with its own reader of XML
([decision record 43](0043-every-file-of-lcl-is-written-in-xml-and-checked-by-a-generated-xsd.md)).
The offline file loads nothing (`default-src 'none'`, `img-src blob:`).

**Problem.** How do three foreign formats become views without running their tools, where
does an author write a tag, and what shape do hooks take in the language and the plan,
which people store?

**Decision.**

1.  Each format is read by a reader of its own in `crates/lcl`, from an allowlist: what is
    known is drawn, what is listed to drop is dropped with a warning, anything else is an
    error. No library of Excalidraw, Draw.io or BPMN enters the compiler, the player or the
    offline file, and nothing in a drawing runs or is loaded.
2.  `excalidraw`, `drawio` and `bpmn` are kinds of view with a `source`; their appearances
    name a part by `part`, the file's own identifier, or by `tag`.
3.  A tag is written in each tool's own interface: Draw.io's native tags, an Excalidraw
    element's link or a frame's name written `#tag`, a BPMN element's documentation
    written `#tag`.
4.  A view lists hooks. A hook hangs on a tag, a part or an appearance and opens an image
    or a view in a callout beside it, or dives into a view as a sub-diagram. A story opens
    and closes them with the actions `open` and `close`; a viewer opens them by hand.
5.  The compiler works out every place: a callout's box, a dive's anchor. The runtime only
    draws, as it does for every other step.
6.  The images of hooks travel beside the plan: the plan holds each image's path, type and
    size; the compiler checks each image's kind, size and motion, removes its metadata,
    and gives the cleaned bytes, which the offline file, `serve` and a bundle carry. The
    player shows them from `blob:` addresses it makes itself.

**Alternatives.**

*   **Run the tools.** Excalidraw's renderer in the player, Draw.io's viewer, bpmn-js. Each
    is a large library that renders markup from the file, loads fonts or images, and gives
    no place the compiler can reason about, so a callout or a dive could not be placed when
    compiling, and the offline file would carry three renderers. Refused for the reasons of
    decision record 29.
*   **Convert the files into LCL once.** An importer that writes canvas views. The drawing
    would stop being the author's: a change made in Draw.io would not reach the story.
    Refused by goal 1 of design 30.
*   **Tags only in the document.** A sidecar that names parts by machine identifiers alone.
    Workable, and kept as `part`, but an author cannot see an identifier in Excalidraw, so a
    tag written in the tool is offered beside it.
*   **Images inside the plan, in base64.** One file would carry everything, and `?plan=`
    would show the images too. But a plan with 16 MiB of images is 21 MiB of JSON, which
    the studio would carry between its compiler and its page on every keystroke, past the
    budgets of [the architecture](../architecture.md). Refused; `?plan=` shows a caption in
    place of an image.

**Consequences.**

*   Each format's reader is code the project maintains against the format's changes, with
    conformance files written by the tools themselves.
*   A drawing is drawn in the theme's colors and without hand-drawn strokes; what a reader
    drops is reported, so the author knows what the story does not show.
*   The plan's contract grows: three kinds of view, hooks, images, two actions and two
    effects. They are stored by people from the first release that holds them.
*   The images of a story are public wherever the story goes; the compiler removes their
    metadata so a screenshot does not carry where and with what it was taken.
*   An editable offline file carries the drawings whole, with what the readers drop, for
    its editor; `build --html` says so, and `--play-only` carries none.
