---
title: "Design 23: Mermaid views"
type: design
area: architecture
number: 23
status: built
date: 2026-12-12
summary: "A view drawn from a Mermaid flowchart or sequence diagram by a subset reader in the compiler: no Mermaid library, an allowlist, labels as text, limits, and parts named by node and edge."
---

# Design 23: Mermaid views

*   **Status:** Drafted and built on 2026-12-12, in Build steps 1 to 7.
*   **What works:** a view `kind: mermaid` whose `source` is a flowchart or a sequence
    diagram is drawn by the player: boxes in the file's shapes, edges and messages with
    their lines and tips, lifelines and notes. Appearances bind entities, relations and
    identifiers to the parts of the file with `node` and `edge`; the parts nobody names are
    the backdrop. The Kubernetes golden presentation tells how the scheduler chooses a node
    with a flowchart and the whole path of `kubectl apply` with a sequence diagram, and
    morphs a Pod from the cluster into the flowchart and back.
*   **Owner's request:** milestone 3 of [the roadmap](../../project/roadmap.md#milestone-3-diagrams-come-in-packages-go-out):
    "A Mermaid flowchart and a sequence diagram are views of a story, with entities bound to
    their nodes and messages", and "A Mermaid source with a callback or unsafe markup is
    sanitized, with a diagnostic." The decisions below were taken with two independent
    expert reviews, one of diagram notations and layout and one of application security,
    under [the owner's instruction](../../project/briefs/2026-12-12-the-owner-asks-to-build-everything.md).
*   **The page for a user:** [Draw a view from a Mermaid file](../../guide/language/draw-a-view-from-a-mermaid-file.md).
*   **The decision:** [decision record 29](../decisions/0029-a-mermaid-file-is-read-by-a-subset-reader-in-the-compiler.md).

## 1. Goals

*   **Goal 1.** An author who already has a Mermaid flowchart or sequence diagram tells a
    story over it without redrawing it: the file stays theirs, unchanged, beside the
    document.
*   **Goal 2.** The parts of the file are things of the story: an entity of the model can be
    a node or a participant, a relation can be an edge or a message, and the actions of a
    scene reveal, point at and morph them like any appearance.
*   **Goal 3.** A hostile file cannot run code, load anything, or slow the compiler past a
    limit, in the command line, the studio or the offline file.
*   **Goal 4.** The same file gives the same plan, byte for byte, in the command line and in
    the browser.

Out of scope for version 1: subgraphs, the `@{shape}` syntax and the shapes beyond five,
sequence frames (`loop`, `alt`, `opt`, `par`, `critical`, `break`), activations, other
diagram kinds, Markdown in labels, labels on several lines, and binding a note.

## 2. Decisions

*   **Decision 1. A subset reader in the compiler, no Mermaid library.** The compiler reads
    the text of the file with a reader of its own (`crates/lcl/src/mermaid/`), places the
    parts, and writes them into the plan as appearances. Mermaid itself never runs: not in
    the command line, not in the player, not in the offline file. The spike of 2026-12-11
    found that Mermaid is 1.66 megabytes with gzip, gives messages no identifier, and stops
    rendering when two edge names join to one identifier
    ([the note](../../verification/2026-12-11-the-mermaid-spike.md)); a reader of the source
    gives every part its address from the text, which survives an upgrade of nothing.
*   **Decision 2. An allowlist of statements.** What the reader knows is drawn; what is on
    its list of things to drop is dropped with a warning (`LCL-R038`); anything else is an
    error with its line (`LCL-R034` when it is Mermaid the reader does not draw, `LCL-R035`
    when the line cannot be read). Nothing outside the list is rewritten into something
    close to it. The rule sentence, in [the threat model](../threat-model.md): a foreign
    source is lowered from an allowlist; what is outside it is dropped and reported, never
    rewritten.
*   **Decision 3. What is drawn.** Flowcharts (`flowchart` or `graph`, with `TD`, `TB`, `BT`,
    `LR` or `RL`) and sequence diagrams (`sequenceDiagram`).

    | Mermaid | Drawn as |
    |---|---|
    | `a[text]` | a rectangle |
    | `a(text)`, `a([text])` | a rounded box, a pill |
    | `a((text))` | an ellipse |
    | `a{text}` | a diamond |
    | `a[[text]]`, `a[(text)]`, `a{{text}}`, `a>text]`, `a[/text/]` and the other bracket shapes | a rectangle, with the warning `LCL-R038` |
    | `-->`, `---` | a solid line, with or without an arrow |
    | `-.->`, `-.-` | a dashed line |
    | `==>`, `===` | a thick line |
    | `-- text -->`, `-->|text|` | a line with a label |
    | `a & b --> c` | one edge from each of `a` and `b` to `c` |
    | `participant a as Text`, `actor a` | a box, an ellipse for an actor, with a lifeline |
    | `->>`, `-->>` | a solid or dashed message with an arrow |
    | `-x`, `--x` | a message with a cross |
    | `-)`, `--)` | a message with an open arrow |
    | `->`, `-->` | a message with no tip |
    | `a->>a: text` | a loop of a row and a half back to the same lifeline |
    | `Note left of`, `right of`, `over a` or `over a,b` | a note, one row high |
    | `autonumber` | a number before each message's label |
    | `title`, `accTitle`, `accDescr`, front matter `title` | the title and the description of the diagram |

*   **Decision 4. What is dropped, with a warning (`LCL-R038`), each kind once with its first
    line and a count:** every form of `click` (a callback, `call`, `href`), `link` and
    `links` in a sequence diagram, `%%{init}%%` and every directive, front matter other than
    `title`, `classDef`, `style` and `linkStyle`, `fa:` icons, Markdown strings, the shapes a
    view does not draw, `activate` and `deactivate` with the `+` and `-` of a message, and
    the frames `rect` and `box`. **Ignored without a word:** `class`, `:::` and `%%`
    comments, which change only a look the player sets itself.
*   **Decision 5. What is refused, as an error (`LCL-R034`):** subgraphs, the sequence
    frames `loop`, `alt`, `opt`, `par`, `critical` and `break`, the invisible link `~~~`,
    the links with two heads (`<-->`) or a circle or cross head in a flowchart (`--o`,
    `--x`), the `@{}` syntax, `create` and `destroy`, the message `<<->>`, and every diagram
    kind other than the two. Each would change what the diagram means if it were dropped.
*   **Decision 6. A label is text, never markup.** The reader strips the quotes, turns
    `<br>` into a space, removes the exact tags `<b>`, `<i>`, `<strong>`, `<em>` and `<u>`,
    and leaves any other tag as the letters it is written with, with the warning `LCL-R039`.
    It decodes the entities `#quot;`, `#amp;`, `#lt;`, `#gt;`, `#apos;`, `#nbsp;`, `#num;`
    and `#<digits>;` once, and in the same pass removes the characters that hide or reorder
    text: the controls C0 and C1, U+202A to U+202E, U+2066 to U+2069, U+200B, U+200E,
    U+200F, U+061C, U+2060, U+FEFF and the tags U+E0000 to U+E007F. The joiners U+200C and
    U+200D are kept, because scripts and emoji need them. The renderer writes a label with
    `textContent`, so even a tag left as letters is shown, never parsed.
*   **Decision 7. Names are ASCII.** A node or a participant is named with `[A-Za-z0-9_]`
    and at most 64 bytes; a name with another character, a reserved word (`end`,
    `subgraph`, `graph`, `flowchart`, `class`, `style`, `click`) as a name, and two names
    that differ only in case are refused (`LCL-R036`), so a letter that looks like another
    cannot make a document name the wrong part.
*   **Decision 8. Limits, each an error (`LCL-R037`) and never a fallback.**

    | Limit | Value | Why |
    |---|---|---|
    | File | 1 MiB, checked before it is read, and read up to the limit and one byte | No file is held whole past the limit |
    | Lines | 10,000 | A flowchart past this is not read on a slide |
    | A line | 8 KiB | |
    | Nodes | 500, the most boxes of [automatic layout](08-automatic-layout.md) | The layout's own limit, so a file never falls back to a grid |
    | Edges | 2,000, with the product of each `&` checked before it is expanded | `a & b & … --> c & d & …` multiplies |
    | A label | 500 characters | |
    | A name | 64 bytes | |
    | Participants | 64 | |
    | Messages and notes | 2,000 | |

*   **Decision 9. A part's address comes from the source.** A node or a participant is its
    name. An edge or a message is `from>to`, and `from>to#n` for the n-th when the same pair
    has several, counted in the order of the file. A note is `note-n` and cannot be bound in
    version 1. The spike found that these survive an edit where a position does not.
*   **Decision 10. Appearances name parts; the rest is the backdrop.** An appearance of a
    Mermaid view writes `node` (a node or a participant) or `edge` (an edge or a message),
    and one of `entity`, `relation` or `id`. An entity is drawn by a node, a relation by an
    edge whose two ends draw its entities, either way round so a reply draws it too. The
    parts no appearance names are the **backdrop**: drawn from the first frame of the view,
    out of reach of actions, and not counted by the didactic pass. A backdrop link is
    drawn as soon as both its ends are, so a message appears with its participants. A
    bound part starts hidden until a scene reveals it.
*   **Decision 11. The label of the file wins.** A part shows its label from the file, even
    when it draws an entity with another title, so the view says what the author drew.
*   **Decision 12. The sequence layout.** Participants stand in a row in the order they are
    declared, then of their first mention, spaced for their boxes with a gap of 80 and for
    the longest label between two neighbors. Rows are 70 apart below the boxes; a
    self-message takes a row and a half; a note takes a row. The lifeline is part of its
    participant and moves with it.
*   **Decision 13. The flowchart layout** is [automatic layout](08-automatic-layout.md) in
    the file's direction, with the gap between two layers widened to twice the longest edge
    label plus 80, from 120 to 400, so a label stands on the last segment of its edge, where
    the edge enters its box, as Mermaid places it.
*   **Decision 14. A drawing larger than a view grows the view.** The parts are centered in
    1920 by 1080 when they fit with a margin of 40; otherwise the view takes the size of the
    drawing and its margins at 16:9, written in the plan as `View.size`.
*   **Decision 15. Where the file comes from.** The compiler asks its package for the text
    of the file through `Package::text(path, limit)`. The command line reads the folder
    without following a symbolic link and refuses anything but a regular file; a bundle
    gives the bytes it holds; the browser's compiler takes texts by path from the page.
    When a package gives no text, the view is drawn as a note that says so and keeps its
    written appearances in a row, with the warning `LCL-R042`, so a studio that has not read
    the file still shows a plan.
*   **Decision 16. Messages point at the view.** A finding of the reader cannot point into
    the Mermaid file, because a diagnostic has no file of its own: its span is the view's
    `source` value, and its message begins "Line N of `path`".

## 3. Contracts

*   **Contract 1. The language.** The appearance of a Mermaid view takes `entity`,
    `relation`, `id`, `node` and `edge`, documented in
    [the guide](../../guide/language/draw-a-view-from-a-mermaid-file.md#bind-the-parts-to-the-model).
*   **Contract 2. The plan.** `View.size`, when the drawing does not fit 1920 by 1080, and
    `Appearance.part`, a `DiagramPart` with `kind`, `address`, `backdrop`, `text`, `shape`,
    `joins`, `line`, `head` and `lifeline`; boxes write `placed` and links write `route`
    ([the plan reference](../../reference/plan.md#a-part-of-a-diagram)).
*   **Contract 3. The codes** `LCL-R033` to `LCL-R042`
    ([the reference](../../reference/diagnostics.md#lcl-r033-a-file-a-view-draws-cannot-be-read)).
*   **Contract 4. The compiler's crate.** `lcl::mermaid` with `read`, `place`, `address` and
    the limits; `lcl::resolution::Package::text` and `lcl::resolution::Text`;
    `lcl::lowering::lower_with`; `lcl::layout::arrange_spaced`.
*   **Contract 5. The browser's compiler.** `lcl_wasm::compile_with`,
    `lcl_wasm::Editing::open_with`, the third length of `lcl_compile` and `lcl_open`, and
    `compile(source, files?, texts?)` and `open(source, files?, texts?)` of
    `@lonely-chart/compiler` ([the guide](../../guide/language/compile-in-the-browser.md)).
*   **Contract 6. The runtime and the renderer.** `NodeFrame.shape` adds `rounded`,
    `diamond` and `note`; `NodeFrame` gains `line`, `head`, `lifeline` and `backdrop`; the
    renderer draws the tips `lc-arrow`, `lc-open` and `lc-cross`, dashed lines with `DASH`,
    thick lines at twice the stroke, and lifelines
    ([the player reference](../../reference/player.md#lonely-chartrenderer-svg)).

## 4. Build steps

*   **Build step 1.** The reader, its limits and its tests of hostile input
    (`crates/lcl/src/mermaid/`). Built.
*   **Build step 2.** `Package::text` for a folder, a bundle and the browser, with the
    refusal of links and of files past the limit. Built.
*   **Build step 3.** The binding and its codes, in the resolution pass. Built.
*   **Build step 4.** The placement and the lowering into appearances. Built.
*   **Build step 5.** The runtime's frames and the renderer's shapes, lines, tips and
    lifelines, with the PDF of the export. Built.
*   **Build step 6.** The fixtures 82 to 91, the Kubernetes scenes, the showroom. Built.
*   **Build step 7.** The guide, the references, the concepts, this design, the decision and
    the note. Built.

## 5. Verifications

*   **Verification 1.** The reader's unit tests: every statement of the table, every limit,
    names, the `&` product, a header with statements on its line, the addresses of pairs,
    and the same placement twice (`crates/lcl/src/mermaid/tests.rs`).
*   **Verification 2.** The fixtures: two valid stories, the warnings of a hostile file, and
    one invalid fixture for each error code (`tests/fixtures/`, run by
    `crates/lcl/tests/fixtures.rs`).
*   **Verification 3.** The browser and the command line give the same answer on every
    fixture, with the texts of the Mermaid files (`packages/compiler/test/compiler.test.ts`).
*   **Verification 4.** The PDF reads the diamond, the dashed lines and the tips
    (`packages/renderer-svg/test/export.test.ts`), and both golden presentations export.
*   **Verification 5.** In Chrome: the two Kubernetes scenes, the morph into the flowchart
    and back, and the showroom's tiles ([the note](../../verification/2026-12-12-mermaid-views.md)).
*   **Verification 6.** The cost of reading and placing files at the limits
    ([the note](../../verification/2026-12-12-mermaid-views.md)).

## 6. Open questions

*   **Question 1.** Subgraphs, as groups of the view. Answered when a golden presentation
    needs one (decision record 7).
*   **Question 2.** Sequence frames and activations, which need a layout of nested boxes.
*   **Question 3.** Binding a note, by `note-n` or by its text.
*   **Question 4.** A plugin contract for other notations, extracted from this reader with
    the second one (BPMN, Excalidraw or Draw.io), as [the architecture](../architecture.md)
    plans.

## 7. What the build changed

*   **A header with statements on its line.** `flowchart LR; a --> b` read `LR;` as the
    direction. The header is split at the first `;` and the rest read as a body line.
*   **Labels on the turn of an edge.** The first build put an edge's label at its middle
    point, on the turn of the route between two layers, where the labels of two edges from a
    diamond overlapped their lines. The label now stands on the last segment, and the gap
    between layers grows with the longest label (Decision 13).
*   **The showroom copied the document alone.** Its compiler of golden presentations copied
    `document.lcl` into a scratch folder, so a Mermaid file was missing. It now copies the
    regular files of the folder, never a link, as the runtime's tests do.
*   **A fix that was a guess.** An edge written `a>b` where the file has two such links first
    offered `a>b#1` as a fix. A fix is offered only when it is certain; the message now
    names both and offers none.
*   **A message cannot point into the file.** The first messages of the reader pointed at a
    span of the Mermaid file, which a diagnostic of the document cannot hold; they now
    point at the view's `source` and name the line (Decision 16).
