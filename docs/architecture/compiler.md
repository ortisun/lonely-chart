---
title: "The compiler"
type: concept
area: architecture
date: 2026-12-11
summary: "How the compiler of LCL in crates/lcl is built: its two spellings, its six passes, the lossless syntax tree, the plan, transactions, how it runs in the browser, and its rules."
---

# The compiler

The compiler turns a document of LCL into the plan that the player runs, and says what is
wrong with a document in terms an author can act on. It lives in the crate `crates/lcl` and
is the only place where LCL is read, natively by the command line and in the browser through
WebAssembly
([decision record 2](decisions/0002-one-compiler-in-rust-for-native-and-browser.md)). This
page explains its passes, the syntax tree, how each pass works, the plan it gives, how a
transaction changes a document, how the same code runs in a browser, and the rules they
keep. All of it is built.

A document is written in XML, the primary spelling, or in the subset of YAML, also accepted
([decision record 39](decisions/0039-xml-is-the-primary-syntax-of-lcl-and-its-xsd-the-normative-contract.md)).
The parse pass reads either into the same syntax tree, so the five passes after it, the
formatter's rules of order, the transactions and the plan do not know the spelling.

## The idea

A document goes through six passes. Each pass reads what the previous one produced and adds
its own diagnostics, and a pass runs only when the passes before it reported no error, so an
author sees the first kind of problem first and is not buried under its consequences
([design 3, decision 2](designs/03-the-lcl-subset-of-yaml-and-the-language-fixtures.md)).

```mermaid
flowchart LR
    xmltext["document.lcl.xml<br/>bytes"] --> parse
    text["document.lcl<br/>bytes"] --> parse
    subgraph lcl["crates/lcl"]
        parse["Parse<br/>reader of XML or parser of YAML<br/>one syntax tree, LCL-P"] --> schema["Schema<br/>checked keys and types<br/>LCL-S"]
        schema --> resolution["Resolution<br/>identifiers and references bound<br/>LCL-R"]
        resolution --> semantic["Semantic<br/>states, cycles, reachable scenes<br/>LCL-V"]
        semantic --> didactic["Didactic<br/>what a story teaches<br/>LCL-D, never an error"]
        didactic --> lowering["Lowering<br/>scene description and plan<br/>LCL-L"]
    end
    lowering --> player["runtime and player"]
    parse -. "edits keep every byte" .-> studio["studio and formatter"]
    package["Package<br/>folder, bundle or browser files"] -. "does this file exist?<br/>the text of a Mermaid, Draw.io,<br/>Excalidraw or BPMN file" .-> resolution
```

The diagram shows the passes in the order they run, what each produces, and the letter of
its codes. The syntax tree also serves the studio and the formatter directly, because it
keeps every byte of the source. The resolution asks a package whether a file exists and,
for a Mermaid, a Draw.io, an Excalidraw or a BPMN view, for the text of its file; it opens no file itself. `lcl::PASSES` lists the passes, `lcl::check` runs them in order and
returns the diagnostics, `lcl::compile` also returns the plan of a document with no error,
and `lcl::check_in` and `lcl::compile_in` do the same with a package. The tests compare the
diagnostics of every pass with the fixtures.

The smallest use reads a text and looks at what the parser said. `lcl::check` runs every
pass and returns their diagnostics in the order of their spans.

```rust
let tree = lcl::parse("lcl: 1.0\ndocument:\n\tid: x\n");
let codes: Vec<&str> = tree.diagnostics.iter().map(|d| d.code).collect();
assert_eq!(codes, ["LCL-P008"]); // a tab in the indentation
assert_eq!(tree.to_text(), tree.source); // nothing is lost
```

This example is the one at the top of the crate's documentation, which `cargo test` runs.

## The parts

| Module | What it holds | Responsible for |
|---|---|---|
| `span` | `Span`, `Position`, `LineIndex` | Places in the source: a span is a range of bytes, a position is the line and the column a person reads, counted in characters |
| `diagnostic` | `Diagnostic`, `Severity`, `Related` | What the compiler reports, in the shape of [design 3, contract 5](designs/03-the-lcl-subset-of-yaml-and-the-language-fixtures.md#3-contracts) |
| `syntax` | `parse`, `parse_as`, `Syntax`, `SyntaxTree`, `Node`, `Token` | The parse pass: the subset of YAML read into a tree that keeps every byte, and the choice of the spelling, by the extension of a file or the first character of a text |
| `xml` | `xsd`, `format`, `NAMESPACE`, `SCHEMA_LOCATION` | The XML spelling: the reader, which refuses document types, entities and processing instructions and gives the same tree as YAML; the canonical writer; the table of where each field goes; and the generator of the XSD ([the XML spelling](../reference/xml.md)) |
| `convert` | `convert`, `convert_in` | A document written in the other spelling, with its comments, refused with `LCL-P026` when the two would not give the same diagnostics and plan |
| `schema` | `schema::check`, the schema of LCL 1.0 as data, and `schema::parts` and `schema::actions`, which list it | The schema pass: each key against its part of the document, each value against the type of its field. The two lists give every part and every action with their keys, in the words of one spelling, to a caller that teaches the language, as the tool `guide` of `lonely-chart mcp` does |
| `resolution` | `resolution::check`, `Package`, `Folder`, `Text`, `Bytes` | The resolution pass: imports, identifiers, references and paths, the files of a package, their text and their bytes, and the binding of the appearances of a Mermaid, a Draw.io, an Excalidraw or a BPMN view to the parts of its file, by address, by `part` or by `tag` |
| `image` | `check`, `Image`, `Kind` and the limits | The checker of the pictures hooks show: it reads the type from the first bytes, walks the header of a PNG, a JPEG or a WebP file for its size, refuses animation, a turned JPEG and what passes the limits, and copies the picture without its metadata, chunk by chunk, with no decoding and no dependency ([design 30](designs/30-drawings-with-hooks.md), decision 17) |
| `mermaid` | `read`, `place`, `address`, `Diagram`, `Placed`, `Part`, `Finding` and the limits | The reader of a strict subset of Mermaid flowcharts and sequence diagrams, and the placement of their parts, pure and with no dependency ([design 23](designs/23-mermaid-views.md)) |
| `drawing` | `drawio::read`, `drawio::pages`, `drawio::SCALE`, `excalidraw::read`, `excalidraw::SCALE`, `excalidraw::FRAME_TITLE`, `excalidraw::MAX_STROKE_POINTS`, `bpmn::read`, `bpmn::SCALE`, `bpmn::MAX_ANNOTATION_CHARS`, `bpmn::MAX_DRILL_DEPTH`, `Reading`, `DrillDown`, `Part`, `Placed`, `Shape`, `Border`, `Side`, `MARKERS`, `Line`, `Head`, `Finding`, `Problem` and the limits | The readers of drawings made in other tools, pure and with no new dependency: Draw.io, whose uncompressed page it reads with the reader of XML of LCL, places at twice its size and routes by a fixed rule; Excalidraw, whose JSON it reads with `serde_json` into typed structures, skipping its images and the editor's state unread; and BPMN 2.0, whose model and diagram it reads with the same reader of XML, matching names by their namespace, and draws at twice its size in the notation of BPMN, skipping what a process engine reads ([design 30](designs/30-drawings-with-hooks.md)) |
| `library` | `Library`, `OFFICIAL`, `find`, `satisfies` | The official libraries of components, compiled into the crate from `libraries/components/`, and the rule that matches a version ([decision record 12](decisions/0012-an-import-resolves-to-an-official-library-compiled-into-the-compiler.md)) |
| `semantic` | `semantic::check` | The semantic pass: state transitions along each story, cycles of derived signals, reachable scenes, the classes of evidence, one appearance of a thing in a view, groups |
| `didactic` | `didactic::check`, `NEW_ELEMENTS_LIMIT` | The didactic pass: objectives covered, new things in a scene, and what is shown before an action, a camera or a connector uses it ([design 20](designs/20-the-didactic-pass.md)) |
| `story` (private) | `walk`, `successors` | The paths of a story: which scene follows which, and the fixed point over the scenes that the semantic pass, the didactic pass and lowering share |
| `format` | `format`, `format_as`, `INDENT` | The canonical form: a document written back in its own spelling with its keys in the schema's order, its comments and its blank lines ([design 4](designs/04-the-canonical-form.md)) |
| `transaction` | `apply`, `Transaction`, `Operation`, `Value`, `Applied`, `Refusal`, `diff`, `Patch`, `Change` | Changing a document: operations named by path that become splices of its text, the inverse, and the patch of the plan ([design 5](designs/05-transactions.md)) |
| `lowering` | `lower`, `lower_with`, `Plan` and its parts, `Placed`, `DiagramPart`, `DEFAULT_DURATION_MS`, `DEFAULT_SIZE`, `LAYOUT_MARGIN` | The lowering pass: the scene description and the execution plan, the crossfade of a morph with nothing to move, the places of boxes no `at` positions, and the parts of a Mermaid, a Draw.io or an Excalidraw file as appearances |
| `layout` | `arrange`, `arrange_spaced`, `Direction`, `Places`, `MOST_BOXES` and the gaps | Automatic layout: a layered layout in integers with the routes of its edges, pure, that lowering calls for each canvas view ([design 8](designs/08-automatic-layout.md)) |
| the crate root | `check`, `compile`, `compile_as`, `Compilation`, `parse_bytes`, `PASSES` | Running the passes in order, and reading bytes that may not be UTF-8 |

### The syntax tree

The syntax tree holds the source, a list of tokens, a tree of nodes and the diagnostics of
the parse.

*   **The tokens cover every byte.** Each byte belongs to exactly one token: a key, a colon,
    a scalar, a comment, whitespace, a line break, or bytes skipped after an error. Writing
    the tokens back in order gives the source byte for byte, comments and layout included.
*   **The nodes give the structure.** A node is a mapping, a sequence, a scalar or empty, with
    the span of its text. A mapping keeps its entries in the order written, and an entry
    keeps a comment that follows an empty value, which lets the schema explain
    `fill: #1F6FEB` (`LCL-S012`).
*   **A scalar is text.** The parser applies quotes, escapes and folding and records the
    style, but types nothing: `title: no` holds the text `no` until the schema reads the
    field ([design 3, contract 3](designs/03-the-lcl-subset-of-yaml-and-the-language-fixtures.md#3-contracts)).

An edit replaces the bytes of one span and parses the result again
(`SyntaxTree::replace`). Every byte outside the span is kept, so changing one value in the
studio changes only that value in the file
([design 1, verification 1](designs/01-the-lonely-chart-language.md)).

```mermaid
sequenceDiagram
    participant Studio
    participant Tree as Syntax tree
    participant Parser
    Studio->>Tree: replace(span of title, "'New title'")
    Tree->>Tree: source before span + text + source after span
    Tree->>Parser: parse(new source)
    Parser-->>Studio: new tree, every other byte unchanged
```

The diagram shows an edit of one value: the tree splices the new text into its source and
parses it again, and the studio receives a new tree.

### How the parser reads

The parser is written by hand and reads the text once, by lines. Block mappings and
sequences are found by their indentation. Flow collections, quoted texts and block scalars
are read by their own small readers. When it meets something the subset refuses, it
records a diagnostic, passes over the smallest piece of text that makes sense, and goes on,
so one pass reports every problem of a file.

### How the schema checks

The schema of LCL 1.0 is data in `crates/lcl/src/schema/definition.rs`: for each part of a
document (the file, `document`, an entity, a view of each kind, an appearance, a scene, each
action), its keys, which are required, and the type of each. It holds the keys of
[design 3, contract 4](designs/03-the-lcl-subset-of-yaml-and-the-language-fixtures.md#3-contracts)
and no other. Since the schema is data, what teaches the language reads it instead of
repeating it: `schema::parts` and `schema::actions` walk it and give each part with the place
it is written at, the kinds of view or of evidence it is for, and its keys with their type,
their choices and an example, so the answer of the tool `guide` cannot name a key the
compiler refuses ([the tools for agents](../reference/agent-tools.md#guide)). The pass walks
the syntax tree with it:

*   **A key** is looked up in the part it is in. An unknown key is `LCL-S004`, with the
    nearest known key when one is at most two edits away, a swap of two letters counting as
    one; a missing required key is `LCL-S005`.
*   **A value** is read by the type of its field, so the same text is a different value in
    two fields: `title: no` is the text `no`, and `loop: no` is refused with a fix to
    `false`. A duration needs `ms` or `s`, an angle `deg`, an identifier lowercase letters,
    digits and hyphens, and a hexadecimal color quotes.
*   **A view** is checked by the schema of its `kind`, and **an action** by the schema of its
    name. An action written short, such as `reveal: pod` or `wait: 200ms`, fills the field
    its short form names.
*   **A group,** an appearance with `members`, keeps only `id`, `members` and the keys of
    its frame (`shape`, which is `rectangle`, `stroke`, `stroke-width` and `fill`). Any
    other key of an appearance, such as `at`, is `LCL-S013`, because a group takes its place
    and its size from its members; so is a `shape` other than `rectangle`, with the fix.
*   **An empty value** that YAML left empty because `#` started a comment, as in
    `fill: #1F6FEB`, is explained by the comment the parser kept (`LCL-S012`).
*   **Data under `ext:`** is kept unchecked, with the warning `LCL-S011` for each plugin
    name that no installed plugin declares. No plugin can be installed yet.

The pass reports every problem of a document at once, and the passes after it run only
when it reported no error.

```mermaid
flowchart TD
    entry["key: value"] --> known{"Is the key in<br/>this part's schema?"}
    known -- no --> s004["LCL-S004<br/>with the nearest key"]
    known -- yes --> empty{"Is the value empty?"}
    empty -- "yes, after a #color comment" --> s012["LCL-S012"]
    empty -- yes --> s006a["LCL-S006"]
    empty -- no --> type{"Does it fit<br/>the field's type?"}
    type -- yes --> next["next key"]
    type -- no --> code["S006, S007, S008,<br/>S009 or S010"]
```

The diagram shows how one entry is checked: the key first, then an empty value, then the
type of the value, each with the code it gives.

### How the resolution binds

The resolution pass works in three steps over the checked tree.

1.  **It collects the identifiers** of imports, components, entities, relations, signals,
    views, appearances with their own `id`, stories, objectives, scenes and explicit
    checkpoints. An identifier names one thing across all of these kinds, so a second use is
    `LCL-R002`, with the first place as a related span. The identifier of an import is its
    alias: its `as`, or the part of the library's name after the last `/`. Each import of a
    library is looked up among the official libraries: a name the compiler does not hold is
    `LCL-R005` with the closest name, and a version the library does not satisfy is
    `LCL-R006`.
2.  **It binds each reference** to what it names, and checks the kind: a scene's `view`
    names a view, `covers` names objectives, `reveal` names an entity, a relation or an
    appearance, `set` names a signal, `from-checkpoint` names a scene or a checkpoint. A
    reference to nothing is `LCL-R001` with the nearest identifier of the right kind; a
    reference to the wrong kind is `LCL-R001` with both kinds named. A reference written
    `cluster/pod` names the view first, then the thing. The `component` of an entity written
    `networking.packet` names an import's alias, then a component of its library; either
    part that names nothing is `LCL-R001`. Each member of a group names an appearance of
    the group's own view, by its `id`, entity or relation: a name that view does not show,
    or a `view/name` of another view, is `LCL-R007`.
3.  **It checks each path** of a view, its `source`. An absolute path, or one whose
    `..` climb above the document's folder, is `LCL-R003` before any file is read. With a
    package, a path to a file the package does not hold is `LCL-R004`.

```mermaid
flowchart LR
    tree["checked tree"] --> collect["1. collect identifiers<br/>and imports<br/>LCL-R002, R005, R006"]
    collect --> bind["2. bind references<br/>LCL-R001"]
    bind --> paths["3. check paths<br/>LCL-R003, LCL-R004"]
    official["lcl::library::OFFICIAL<br/>compiled in"] -. "name and version" .-> collect
    own["libraries/owner/name/library.lcl.xml<br/>read through the package"] -. "a library of the author's own" .-> collect
    package["Package"] -. contains .-> paths
```

The diagram shows the three steps in order, the libraries that the first step looks
imports up in, and the package that the third step asks. The official libraries are text
compiled into the crate, so their import reads no file. A library of the author's own,
named with an owner other than `lonely-chart`, is read before the first step from one path
of the package, `libraries/<owner>/<name>/library.lcl.xml` or `library.lcl`, never both, at most 1 MiB, and checked for the
form of a library (`LCL-R043`, `LCL-R044`); the semantic pass and the lowering take it from
there ([decision record 31](decisions/0031-a-library-of-the-authors-own-lives-in-the-storys-folder.md)).
Before these three steps, a document that names generated layers is composed with them
([decision record 34](decisions/0034-an-authors-document-reads-a-generated-layer-and-overrides-it-by-id.md)). The compiler reads each layer from
`generated/<repository>.lcl.xml` or `.lcl` of the package, never both, and checks it alone: an error of its own, a key
a layer does not hold, or no repository of that identifier is `LCL-R049`, a missing file
`LCL-R047`, a file not given `LCL-R048`. It then joins the texts, the author's first and
each layer after it, so that every span still points at text, adds the layer's objects to
each list, applies the `overrides` of the author's document by identifier (`LCL-R050`,
`LCL-R051`), and runs resolution, the semantic and didactic passes and the lowering on the
composed tree. A diagnostic whose place is inside a layer is moved to the item of
`generated` that names it, with the layer's file and line in its message, and loses its
fix. A step of a generated story gets no `source`, since its action is not written in the
author's file.

The semantic pass then follows the
transitions of a library's component as it does a component of the document, with the
import as the related place of `LCL-V001`, and the lowering puts the components of a library
that entities name into the plan under their qualified identifier
([Use a component from a library](../guide/language/use-a-library.md)).

The compiler reaches files only through the trait `Package`, which has two questions: does
the package hold this file, and what is its text, up to a limit? The command line answers
with `Folder`, the folder of the document, which follows no symbolic link and reads no more
than the limit and one byte; a bundle answers with the bytes it holds; a browser answers
with the paths and texts the page gave it, and a package that gives no text answers
`Text::NotGiven`. The compiler that runs in
the browser is then the same code as the one on the command line
([decision record 2](decisions/0002-one-compiler-in-rust-for-native-and-browser.md)), and a
hostile document cannot make it read a file outside its package.

Once the references are bound with no error, the pass reads the file of each Mermaid view
with `mermaid::read`, places its parts with `mermaid::place`, and checks that each appearance
names one part, as an entity on a node and a relation on an edge between its entities'
parts (`LCL-R033` to `LCL-R042`). The placed parts go to lowering, which writes each part as
an appearance: the document's appearance for a part it names, a backdrop appearance named
`~` and the address for the others ([design 23](designs/23-mermaid-views.md)).

```mermaid
flowchart LR
    text["the file's text,<br/>from the package"] --> read["mermaid::read<br/>allowlist, labels as text,<br/>names, limits"]
    read --> place["mermaid::place<br/>layout::arrange_spaced,<br/>or the rows of a sequence"]
    place --> bind["binding<br/>node and edge<br/>LCL-R040, R041"]
    bind --> lower["lowering<br/>appearances with part,<br/>placed, route, View.size"]
```

The diagram reads left to right: the text of the file is read and checked, its parts are
placed, the document's appearances are bound to them, and lowering writes the drawing into
the plan, so the player draws a Mermaid view with no Mermaid code.

**The hooks of a view** are checked after the drawings are read, by `resolution::hooks`,
since a hook's `tag` or `part` names a part of the drawing. Each hook hangs on one thing, a
tag or a part of the drawing or an appearance of the view, and opens one other view of the
document; a name that matches nothing is `LCL-R090` with the nearest name, a view that is
not another one `LCL-R091`, two anchors or targets, two hooks of one name or more than 64
`LCL-R092`, and an appearance that a `move` or a signal moves `LCL-R093`, since the place of
its hook would not be known when compiling
([Open a hook of a drawing](../guide/language/open-a-hook-of-a-drawing.md)). A hook's `id`,
and an `open` that names it, are occurrences of the hook's name, so a rename changes both.

**The drill-downs of a BPMN view** are found while its file is read. The BPMN reader reads
the file once and gives, beside the diagram the view draws, every collapsed subprocess of it
that another diagram of the file draws inside, with that diagram read, and so on down to
`bpmn::MAX_DRILL_DEPTH`, three levels; one deeper is a warning `LCL-R085`, and a diagram read
already is not followed again, so a file whose diagrams draw each other ends. The resolution
pass drops a drill-down that a hook of the document hangs on, then keeps each other one in
the sources as a `Drill`: the view it is drawn in, the subprocess, and the view it dives
into, `<view>.<subprocess id>`, whose parts are kept under that name. The semantic pass
counts each `Drill` as a hook that dives, and the lowering writes its view after the views of
the document and its hook after the view's own
([Draw a view from a BPMN file](../guide/language/draw-a-view-from-a-bpmn-file.md#dive-into-a-subprocess)).

```mermaid
flowchart LR
    file["diagrams/refund.bpmn<br/>three diagrams"] -- "read once" --> reader["bpmn::read"]
    reader -- "the view's diagram" --> parts["Placed"]
    reader -- "drill_downs: each collapsed subprocess<br/>with a diagram, read, three levels" --> drills["DrillDown"]
    drills -- "unless a hook of the document<br/>hangs on it" --> sources["Sources: a Drill and the parts<br/>of process.SubProcess_return"]
    sources --> semantic["semantic::hooks<br/>a hook that dives"]
    sources --> lowering["lowering: the view and its hook"]
```

The diagram shows where a drill-down comes from and who reads it: the reader finds it, the
resolution pass keeps it unless the document wrote a hook on it, and both later passes see it
as a hook no line writes.

**The pictures of hooks** are read in the same step. A hook with `image` names a file of the
package, which `Package::bytes` gives as bytes, at most 2 MiB; `lcl::image::check` checks
and cleans them, and the copy is kept with the sources for the lowering and for the
`Compilation`'s `images`. Each path is read once, whatever the number of hooks that show it.

```mermaid
flowchart LR
    hook["hook image=..."] --> bytes{"Package::bytes"}
    bytes -- "not given" --> r096["LCL-R096 warning<br/>callout of 16 by 9"]
    bytes -- "refused" --> r094a["LCL-R094"]
    bytes -- "read" --> check{"image::check"}
    check -- "a fault" --> r094b["LCL-R094"]
    check -- "an image" --> totals{"the plan's totals<br/>16 MiB, 67,108,864 pixels"}
    totals -- "passed" --> r094c["LCL-R094"]
    totals -- "within" --> kept["the copy without metadata<br/>LCL-R095 when some was removed"]
    kept --> plan["Plan.images: path, type, size<br/>Compilation.images: the bytes"]
```

The diagram shows each way a picture can end: refused with `LCL-R094`, missing with
`LCL-R096`, or kept, its metadata removed, its facts in the plan and its bytes beside it.
The command line and the browser's compiler give the same plan: the command line reads a
folder, and a page gives each picture among its texts as a `data:` address, which the
module decodes.

### How the semantic pass follows a story

The semantic pass checks what only shows across the whole document.

*   **States along a story.** A component declares its states and the transitions between
    them. The pass follows the state of each entity with a component through each story,
    as a data-flow analysis. The first scene starts at the initial state. A scene leads to
    its `next`, to the scenes of its choices, or, with neither, to the scene after it, and a
    scene with `from-checkpoint` starts where the scene it names ended. Where two paths
    give different states, the state is unknown. A `set-state` from a known state to a
    state the component does not allow is `LCL-V001`, and so is a state the component does
    not have.
*   **Signals.** A derived signal is an expression, and the names it reads are the words of
    lowercase letters, digits and hyphens in it, where a minus sign has spaces around it.
    Signals that read each other in a circle are `LCL-V002`, reported once for the circle.
*   **Reachable scenes.** A scene that no path from the first scene reaches is `LCL-V003`.
*   **Evidence.** A record whose class claims more than its kind can show, such as an
    interface description claimed as `source-backed`, is `LCL-V016`
    ([decision record 32](decisions/0032-a-story-cites-its-evidence-in-the-document.md)).
*   **One appearance of a thing in a view.** A view that shows one entity, or one
    relation, a second time is `LCL-V017`, with the first appearance as the related place.
    The runtime keys what it draws by the entity or the relation, so the second would never
    be drawn, and an action that names the entity could not say which it means.
*   **Hooks along a story.** `semantic::hooks` follows the view on screen along every path
    of each story, through each transition, dive and rise, as it follows states, and keeps
    whether a callout is open and how deep the story has dived. An `open` that names no hook
    of the view on screen is `LCL-V023`, and a `close` with nothing to close `LCL-V024`; where
    two paths disagree on the view, it says nothing. Across all hooks, since a viewer could
    dive along any of them, dives that go round are `LCL-V025`, reported once for the set of
    views of the cycle, and a chain of more than `MAX_DEPTH`, 3, dives is `LCL-V026`.
*   **Groups.** A member written twice in one group is `LCL-V005`, with the first as the
    related place. A group that holds itself, directly or through the groups it holds, is
    `LCL-V004`, found by a search from each group and reported once, at the first group of
    the cycle, with the group that closes it as the related place.

```mermaid
stateDiagram-v2
    direction LR
    [*] --> data: initial
    data --> segment
    segment --> datagram
    datagram --> frame
    frame --> datagram
    datagram --> segment
    segment --> data
```

The diagram shows the component `packet` of fixture 8: its initial state, its four states
and the six transitions it declares. A scene that asks for `frame` while the message is `data` is
refused, because no arrow goes from `data` to `frame`.

### How the didactic pass checks what a story teaches

The didactic pass reports what the research on learning from pictures and words asks of a
story, without a model, and never refuses a story: its findings are warnings and infos, so
a draft that teaches badly still compiles and plays
([decision record 26](decisions/0026-the-compiler-checks-what-a-story-teaches-and-never-refuses-it.md)).

*   **Objectives.** An objective no scene covers is `LCL-D001`. One that only scenes a viewer
    may skip cover is `LCL-D002`, an info. In a story with objectives, a scene that covers
    none is `LCL-D003`, an info. The pass carries, along every path, the objectives met on
    every path, and compares them at each end of the story.
*   **New things.** It carries what the viewer has met on every path, and counts what each
    scene shows for the first time: entities and relations of the model, the relations of
    one label once, the entities of one component revealed in one action once. Past seven,
    `NEW_ELEMENTS_LIMIT`, it is `LCL-D004`.
*   **Shown before used.** It carries what is shown on every path and on some. A
    `spotlight`, `move`, `set-state` or `fade` on something not shown is `LCL-D005`, unless a
    `reveal` of it comes later in the scene. A `zoom` or `pan` on something not shown is
    `LCL-D006`. A relation revealed with a hidden end is `LCL-D007`. What a `reveal` shows in
    the same step counts as shown for that step.

Each scene is read once into steps over numbered things, and what is seen is a set of bits,
so the fixed point over the paths costs 0.43 ms on a story of 500 entities and 100 scenes
([the note](../verification/2026-12-12-the-didactic-pass.md)). The walk is `story::walk`,
which the semantic pass and lowering use too: a value for a scene no path has reached, one
for the first scene, the change a scene makes, and how two paths meet. A transition with no
form for reduced motion has no code, because lowering gives every effect one, and a unit test
of lowering fails when an effect of the schema lacks one
([design 20, decision 7](designs/20-the-didactic-pass.md#2-decisions)).

### What the lowering gives the player

The lowering pass turns the checked document into a `Plan`. It carries the document (its
identifier, title and language) and its model (the entities, relations and components, so
that the player can draw a state and read an outline), and two halves.

*   **The scene description** is the views and their appearances in the order they are
    drawn. Each appearance has the name a reference gives it after the view and a slash
    (its own `id`, otherwise its entity, otherwise its relation). Its other fields, and the
    fields of the view such as `size`, are typed by the schema: a point is a list of
    numbers, an angle a number of degrees, a text a text. They take the order of the schema,
    the order of the canonical form, so a document and its formatted text give the same
    plan, byte for byte.
*   **The execution plan** is, for each story, its scenes. A scene has the view it starts
    in, its steps on a timeline that starts at zero, its checkpoints, its duration and the
    scenes it leads to. The view is followed through the story the way the semantic pass
    follows states: a scene's `view` sets it, a `transition` changes it, and where two paths
    disagree it is left to the player.

The timeline follows [design 1, decision 6](designs/01-the-lonely-chart-language.md):
actions run one after another, `together` starts its children at once and ends with the
longest, `then` runs a sequence inside a `together`, `wait` moves time on, and `checkpoint`
marks the time it is reached. An action that names no duration lasts
`DEFAULT_DURATION_MS`, 500 milliseconds, the `open` or `close` of a callout
`CALLOUT_DURATION_MS`, 800, and a dive or a rise `DIVE_DURATION_MS`, 1,200; its easing follows
its direction: ease-out for what enters, ease-in for what leaves, ease-in-out for what moves.

**Hooks become steps whose places are worked out.** For each hook the lowering writes into
the view its `region`, the bounds of the parts or the appearance it hangs on, and, for a hook
that opens a view or a picture beside, its `callout`: the view or the picture it shows scaled to at most half the width
and two thirds of the height of the view, keeping its proportions, at `CALLOUT_GAP`, 40,
from the region on the first side that holds it, in the order right, below, left, above, a
smaller callout tried on each side before the next, and otherwise to the right of the view.
`open` of such a hook is an `open-hook` step; `open` of a dive hook is a `transition` with
the effect `dive`, the entities both views show as `matched`, and the region as `anchor`;
`close` is a `close-hook` step while a callout is open, otherwise a `transition` with the
effect `rise` back to the view the story dived from, with the same `anchor`. The view a
scene starts in follows dives and rises as it follows transitions.

```mermaid
flowchart TD
    open["open hook=..."] --> kind{"the hook's kind"}
    kind -- "view or image" --> openhook["open-hook step<br/>the callout placed beside the region"]
    kind -- "dive" --> dive["transition, effect dive<br/>matched, anchor = region<br/>the stack of dives grows"]
    close["close"] --> what{"what is open"}
    what -- "a callout" --> closehook["close-hook step"]
    what -- "no callout, a dive" --> rise["transition, effect rise<br/>back to the view above<br/>the stack of dives shrinks"]
```

The diagram shows what the lowering writes for `open` and `close`: a callout's open and close
are steps of their own, and a dive and a rise are transitions that carry the region they pass
through.

The test `actions_run_one_after_another_and_together_at_once` in
`crates/lcl/tests/lowering.rs` lowers this scene:

```yaml
- id: one
  actions:
    - reveal: a
    - together:
        - hide: {target: a, duration: 1s}
        - then:
            - wait: 200ms
            - reveal: {target: b, duration: 300ms, easing: linear}
    - checkpoint: middle
    - spotlight: b
```

| Step | Starts at | Lasts | Easing | Why it starts then |
|---|---|---|---|---|
| reveal `a` | 0 ms | 500 ms | ease-out | The first action; no duration is written |
| hide `a` | 500 ms | 1,000 ms | ease-in | The `together` starts when the reveal ends |
| reveal `b` | 700 ms | 300 ms | linear | Inside the `then`, after the wait of 200 ms |
| checkpoint `middle` | 1,500 ms | | | The `together` ends with its longest child, the hide |
| spotlight `b` | 1,500 ms | 500 ms | ease-in-out | After the checkpoint, which takes no time |

The scene lasts 2,000 milliseconds.

A transition with `effect: morph` matches the appearances of the entities that both views
show. When the views share no entity, nothing can move, so the morph is lowered to a
crossfade with the informational diagnostic `LCL-L001`. A transition that names no effect
morphs when the views share an entity and crossfades when they do not, without a
diagnostic, because the author did not ask for a morph.

A group is lowered as an appearance with `members`, as written, so the player expands it.
A `pan` is a step with `targets`, as a `zoom` is. The lowering follows the camera through a
scene as far as it can know it: unknown at the start, since it may come from the scene
before; set after a `zoom`; the whole view after a `transition`. A pan while the camera is
known to show the whole view does nothing, and gives the warning `LCL-L002`.

A canvas view one of whose boxes writes no `at` is laid out
([decision record 14](decisions/0014-automatic-layout-runs-in-the-compiler.md)). A box is an
appearance that shows an entity, or has a shape other than `line`, and is neither a group nor
a relation. Lowering gives `layout::arrange` the size of each box, its own or 200 by 80
(`DEFAULT_SIZE`), the relations the view shows as edges between the boxes of their entities,
and the direction the view's `layout` names, `down` by default. It centers the drawing in the
view when it fits, otherwise starts it `LAYOUT_MARGIN`, 40 units, from the top-left corner,
and writes `placed` on each box without `at`. A box with `at` takes part and keeps its place,
so it moves no other box. The layout is layered, after Sugiyama: parts apart, cycles broken
by reversing the edge that returns to an open box, layers, 24 sweeps that reduce crossings,
eight sweeps that place each box under its neighbors. Every value is an integer and every tie
falls to the order written, so the native and the WebAssembly plans are the same bytes. Past
`MOST_BOXES`, 500, the boxes go on a grid in the order written, with the warning `LCL-L004`.

`arrange` also routes each edge, and lowering writes the route as `route` on the appearance
of a relation whose two boxes it placed. An edge leaves its box from a port on the side that
faces the flow and enters its other box from the opposite side; the ports of one side are
spread evenly along it in the order of where their edges go, and an edge between adjacent
layers runs straight when one end has no other edge on that side. The edge passes through the
points the layout reserved for it beside the boxes between, and turns only in the gaps between
layers, each turn on a track of its own when its span overlaps another's. An edge that closes
a cycle is routed backward and its points reversed, so its arrow keeps its way. Laying out and
routing fifty boxes takes 0.18 ms natively and adds 0.45 ms to a compile in WebAssembly
([the note](../verification/2026-12-12-connector-routing.md)).

```mermaid
flowchart LR
    view["canvas view<br/>boxes without at"] --> arrange["layout::arrange<br/>parts, cycles, layers,<br/>order, places, routes"]
    arrange --> placed["placed: {at, size}<br/>on each box without at"]
    arrange --> route["route: points<br/>on each relation<br/>between placed boxes"]
    placed --> runtime["runtime<br/>at, otherwise placed;<br/>route while both boxes stay"]
    route --> runtime
```

The diagram reads left to right: lowering hands the boxes and relations of a view to the
layout, writes the places and the routes it gives into the plan, and the runtime draws from
them.

Every transition also carries its reduced form, which the player plays when the viewer or
the system asks for reduced motion
([design 2, decision 7](designs/02-the-studio-and-the-player.md)). Nothing moves in it: a
cut stays a cut, and a morph, a zoom or a crossfade becomes a crossfade of
`REDUCED_DURATION_MS`, 200 milliseconds, that highlights the entities the morph would have
moved, so the viewer still sees what becomes what.

| Transition as written | Played | Reduced form |
|---|---|---|
| `effect: morph`, views share entities | Morph of the shared entities | Crossfade of 200 ms, the shared entities highlighted |
| `effect: morph`, views share none | Crossfade, with `LCL-L001` | Crossfade of 200 ms |
| `effect: zoom` or `effect: crossfade` | As written | Crossfade of 200 ms |
| `effect: cut` | Cut | Cut |

### How a plan is written

A plan crosses a boundary, to a file or to the player, as JSON
([decision record 10](decisions/0010-the-compiled-plan-is-versioned-json-generated-from-the-rust-types.md)).
`Plan::to_json` writes it with a field `plan` for the version of its form, `PLAN_VERSION`,
which is 0 while the form may still change. The same plan always gives the same bytes.

```mermaid
flowchart LR
    types["Rust types of<br/>lcl::lowering"] -- "serde" --> json["document.plan.json"]
    types -- "schemars" --> schema["packages/contracts/<br/>plan.schema.json"]
    schema -- "json-schema-to-typescript" --> ts["packages/contracts/<br/>src/plan.ts"]
    json --> player["the player"]
    ts --> player
```

The diagram shows the one direction in which the types flow: the Rust types give both the
JSON and its schema, and the schema gives the TypeScript types that the player reads the
plan with ([the runtime and the player](runtime-and-player.md)). A Rust test compares the
generated schema with the committed one, and `pnpm contracts:check` compares the TypeScript
types with the schema, so a change to the form is seen in review. Every default is written in, so the player never
chooses a duration or an easing. [The plan](../reference/plan.md) lists every key, and
`lonely-chart build` writes the file ([Build a plan](../guide/language/build-a-plan.md)).

### How a transaction changes a document

A document changes only through transactions: the studio, the agents and the importers
will send them, and the command line will too
([the architecture](architecture.md)). A transaction is a list of operations, each naming
its target by a path of keys and identifiers, such as `views/flow/appearances/customer/at`,
so that it keeps its target when someone else adds an item above. `lcl::transaction::apply`
turns each operation into splices of the text, so every byte the operation does not touch
keeps its place, its comments and its spacing
([design 5](designs/05-transactions.md)).

```mermaid
sequenceDiagram
    participant client as Studio, agent or importer
    participant apply as transaction::apply
    participant passes as The six passes
    client->>apply: source and transaction
    apply->>passes: parse the source, lower it to the plan before
    loop each operation
        apply->>apply: find the path in the tree, make the splices, parse again
    end
    alt the result does not parse, or an operation cannot apply
        apply-->>client: Refusal: which operation and why, the document unchanged
    else
        apply->>passes: run the passes on the new tree
        apply->>apply: diff the plan before and the plan after
        apply-->>client: new source, diagnostics, plan, patch and inverse
    end
```

The diagram shows one call of `apply`. The operations run in order, each on the text the
one before it left; the transaction applies whole or is refused whole. A result with an
error after the parse is accepted with its diagnostics, because an author passes through
invalid states while editing; it then has no plan and no patch, and the player keeps the
last scene that compiled.

The operations are `Set`, `Add`, `Remove`, `Move`, `Rename` and `Splice`, and
[design 5, contract 2](designs/05-transactions.md#3-contracts) says what each does and
when it is refused. Three rules make an edit feel like the author's own:

*   **A new key takes its place in the order of the schema**, at the indentation of its
    neighbors, so an edited document stays close to its canonical form.
*   **A removal takes the comments just above what it removes**, and leaves the blank line
    above it, which is the author's paragraph.
*   **A rename changes every place the identifier is written**: its declaration, every
    reference including `view/name`, and every expression that reads it. The resolution
    pass lists these places, so a rename and the check of references cannot disagree.
*   **An edit of a document of XML changes the element that holds it, and no other.** The
    editor of transactions works on YAML, so an edit of XML is made on the document
    converted to YAML and written back as canonical XML; the bytes that differ become one
    splice. When the document is not in its canonical form, four spaces or attributes on
    several lines, only the innermost element that holds the change is written in the
    canonical form, at its own indentation, and the rest keeps its form. A field of parts
    typed as its element is put in its place as typed, its comments kept, then that element
    alone is formatted (`crates/lcl/src/transaction/xml.rs`, tested by
    `crates/lcl/tests/parts_as_written.rs`).

The inverse is the list of splices that puts back the bytes, the last first. Applying it
gives back the exact bytes, and its own inverse is the edit again, so undo and redo are one
operation. The patch compares the plan before and after by identifier and sends the
smallest part that changed: one appearance after a drag, a whole view when an appearance
is added or the view's own size changes, the model when an entity's title changes, the
document when its title changes, the whole plan when a view is added.

The example `crates/lcl/examples/transaction.rs` renames an entity, drags it, and undoes
both, on this document:

```yaml
lcl: 1.0
document:
  id: payment
  title: A payment
model:
  entities:
    - id: client      # who pays
      title:   Client
    - id: bank
      title: Bank
views:
  - id: flow
    kind: canvas
    appearances:
      - {entity: client, at: [100, 300]}
      - {entity: bank, at: [700, 300]}
```

```bash
cargo run -p lcl --example transaction
```

```text
--- after the rename
lcl: 1.0
document:
  id: payment
  title: A payment
model:
  entities:
    - id: customer      # who pays
      title:   Client
    - id: bank
      title: Bank
views:
  - id: flow
    kind: canvas
    appearances:
      - {entity: customer, at: [100, 300]}
      - {entity: bank, at: [700, 300]}

--- the patch of the rename
the model
view `flow`, whole
--- the line the drag changed
-       - {entity: customer, at: [100, 300]}
+       - {entity: customer, at: [160, 300]}
--- the patch of the drag
appearance `customer` of view `flow`: {"name":"customer","entity":"customer","relation":null,"properties":{"at":[160,300]}}
--- the inverse of the drag: [Splice { start: 246, end: 256, text: "[100, 300]" }]
--- undone, the bytes are the same: true
```

The rename kept the comment `# who pays` and the three spaces after `title:`, and changed
the reference in the view. Its patch sends the model, because an entity's identifier
changed, and the view whole, because the name of an appearance changed. The drag replaced the ten bytes of the value, and its patch sends one
appearance, printed here in the JSON of [the plan](../reference/plan.md).

A drag on the document of 1,000 entities takes a median of 9.3 milliseconds natively and
11.0 to 12.0 milliseconds in V8, under the budget of 16 milliseconds for a frame
([transactions](../verification/2026-12-11-transactions.md)). On a quiet machine, one of
10,000 drags and renames passed 16 milliseconds; with every core busy, a third of them do,
while the median stays the same. Memory growth and V8 warming do not explain the slow ones;
the first call of a session pays V8's compilation of the module, about 17 milliseconds. So
the studio applies transactions in a worker, off the thread that draws, and calls the module
once when it loads ([the slow drags](../verification/2026-12-11-the-slow-drags.md)).

### How it runs in the browser

The crate `crates/lcl-wasm` builds `lcl`, unchanged, into a WebAssembly module, and the
package `@lonely-chart/compiler` loads it in a browser. The module has two functions, one to
compile and one to format, and answers each with JSON. A browser has no folder, so the page
gives the paths of the files it has, and the texts of its Mermaid files, and the resolution
looks a path up in that list where the command line asks the disk.

```mermaid
sequenceDiagram
    participant page as Page or studio
    participant ts as "@lonely-chart/compiler"
    participant wasm as lcl_wasm.wasm
    participant lcl as crate lcl
    page->>ts: compile(source, files)
    ts->>wasm: lcl_input(length), then write UTF-8
    ts->>wasm: lcl_compile(source bytes, files bytes)
    wasm->>lcl: compile_in(source, the list of files)
    lcl-->>wasm: diagnostics and plan
    wasm-->>ts: length of the answer, JSON at lcl_output()
    ts-->>page: { diagnostics, plan }
```

The diagram shows one compilation, from the page down to the crate and back. The module owns
two buffers: the page asks for room in the input, writes the source, calls a function with
the lengths, and reads the answer from the output. The module never reads an address the page
gives, so a mistake in JavaScript cannot make it read outside its own memory. The module
imports nothing, so it needs no code generated beside it.

The answer gives every diagnostic with its places counted three ways, because each reader
counts differently: `offset` in bytes of UTF-8, as the compiler counts, `index` in units of
UTF-16, as a JavaScript string counts, and `line` and `column`, as a person reads them. The
plan is the text that `lonely-chart build` writes, placed in the answer as it is. Its
schema, `packages/contracts/compiler.schema.json`, comes from the Rust types of
`crates/lcl-wasm`, and the TypeScript types come from the schema, the same one-way flow as
the plan. [The compiler in the browser](../reference/compiler.md) lists the functions and
every key of the answers, and [Compile in the browser](../guide/language/compile-in-the-browser.md)
shows a page that uses it.

A studio keeps one document open in the module, as a session
([design 10](designs/10-the-studio.md), decision 4). The session holds the text, its tree
and the last plan that compiled, and takes transactions of
[design 5](designs/05-transactions.md) whose splices count units of UTF-16, so a code
editor sends what its author typed as it is and replays the splices it gets back. A splice
that leaves the text unreadable is accepted only when the caller asks for it, as a code
editor does; an edit by path waits until the text parses again, because a path cannot be
found in a tree that has an error; and the patch compares with the last plan that compiled,
so the canvas keeps showing it while the author types.

```mermaid
flowchart LR
    editor["code editor or canvas"] -- "transaction:<br/>splices in UTF-16 or edits by path" --> session["session in the module:<br/>text, tree, last plan"]
    session -- "splices, inverse,<br/>diagnostics, patch" --> editor
    session -- "patch against<br/>the last plan" --> canvas["canvas"]
```

The diagram shows one transaction: the editor sends it, the session answers with what the
text became and what the plan became, and the canvas replaces only the parts the patch names.

The module is 660 kilobytes, 218 kilobytes with gzip; the session added 187 and 56 of them
([the session](../verification/2026-12-12-the-session-of-the-compiler-in-webassembly.md)).
The player loads it only when a person presses **Edit**
([editing a presentation](runtime-and-player.md#editing-a-presentation)). It starts in 1.2 milliseconds in Chrome 158 and compiles the
1,000 entities, with the answer written and read, in a median of 8.3 milliseconds, against
5.2 natively ([the compiler in the browser](../verification/2026-12-11-the-compiler-in-the-browser.md)),
and a drag of one appearance at 1,000 entities through the session takes 4.5 in Node. The
tests compare its answers with the native answers on every fixture and the golden
presentations, at every step of a rehearsal of seven edits and their undo.

## The rules

*   **Any input gives a tree and never a panic.** The parser is the first code that touches a
    file from outside, so a hostile file must give diagnostics, never a crash. A test feeds it
    5,000 random texts built from pieces of YAML, and checks that each gives a tree whose
    tokens cover the text.
*   **Any input gives diagnostics through every pass, the same way twice.** The fuzzer of
    `crates/lcl/tests/fuzz.rs` mutates the fixtures and the golden presentations: a byte
    flipped, a line deleted, duplicated, swapped or moved, a token the subset refuses, two
    documents spliced, a block repeated, a nesting or a scalar past a limit. Each mutant goes
    through the compiler twice and through the formatter, which must keep its plan and its
    diagnostics, within 2 seconds. Past the limit of 100 diagnostics, the ones shown are the
    first in the order of the text, errors first, so a key the formatter moves may show
    another of them: there the formatted text must keep the same severities and the same
    count of hidden ones in `LCL-P017`. `make check` runs 1,500 mutants from a fixed seed in 3.7
    seconds; `make fuzz` runs 200,000 from the clock's seed in 53 seconds, and a failure
    writes the mutant to a file with its seed. Its first runs found three faults, and the
    test of one found a fourth, each corrected with a test ([the fuzzer](../verification/2026-12-11-the-fuzzer.md)).
    A later run found an escape whose digits ended inside a character of several bytes,
    which made the parser panic; it is `LCL-P016` now
    ([the escape on a character boundary](../verification/2026-12-11-the-escape-on-a-character-boundary.md)).
*   **The same document gives the same bytes.** Nothing that reaches a diagnostic or a plan
    depends on the order of a hash map: the hint "Did you mean" takes, of two names as close,
    the first in alphabetical order, and the properties of the plan take the order of the
    schema.
*   **The limits are part of the grammar.** Nesting stops at 64 levels, a file at 8 MiB and a
    scalar at 1 MiB, each with its code ([design 3, contract 2](designs/03-the-lcl-subset-of-yaml-and-the-language-fixtures.md#3-contracts)).
    A line of 100,000 nested brackets gives one diagnostic. A document reports at most 100
    diagnostics, `MAX_DIAGNOSTICS`, then `LCL-P017` with the count of the rest, because each
    reader of a diagnostic works in proportion to its line: without the limit, a file of 429
    kilobytes took 18 seconds to report, and one long line of repeated keys 16.
*   **Nothing is lost.** The test of every fixture writes the tree back and compares it with
    the file byte for byte.
*   **The parser has no dependency.** The parser was written for the project instead of
    taken from a crate, because the diagnostics of the subset and its recovery need a parser
    that knows the subset, and because the compiler runs in the browser, where every
    kilobyte counts ([the parser spike](../verification/2026-12-11-the-parser-spike.md)).
    The crate's only dependencies are serde, serde_json and schemars, which write the plan
    and its schema ([decision record 10](decisions/0010-the-compiled-plan-is-versioned-json-generated-from-the-rust-types.md)).
*   **The browser and the command line give the same answer.** It is the same code built
    twice. A test of `@lonely-chart/compiler` builds the module and compares its answer to
    the native answer on every fixture and on the OSI Model, diagnostics, places and plan
    included, so a difference fails `make check`.
*   **`unsafe` stays out.** The workspace forbids `unsafe_code`. Only the module `exports`
    of `crates/lcl-wasm` allows it, for the attribute `no_mangle` that keeps the names of
    the exports, and it holds no `unsafe` block.
*   **Every public item is documented, with examples that run.** The lint `missing_docs` and
    `make rustdoc` enforce it ([the documentation standard](../contributing/documentation-standard.md#what-a-change-documents)).

The parser reads a document of 1,000 entities and 1,000 appearances, 184 kilobytes, in a
median of 3.5 to 3.9 milliseconds on an Apple M3 Max, and every built pass together takes
4.0 to 4.2 milliseconds, and 4.2 milliseconds with the plan, measured on 2026-12-11
([the parser spike](../verification/2026-12-11-the-parser-spike.md),
[the schema pass](../verification/2026-12-11-the-schema-stage.md),
[the resolution pass](../verification/2026-12-11-the-resolution-stage.md),
[the semantic pass](../verification/2026-12-11-the-semantic-stage.md),
[the lowering pass](../verification/2026-12-11-the-lowering-stage.md)).

## What it is not

*   **It is not a YAML parser.** It reads the subset of design 3 and refuses anchors, aliases,
    tags, directives, several documents, complex keys and text over several lines without a
    block indicator. Every valid LCL file in YAML is valid YAML; the reverse does not hold.
*   **It is not a general reader of XML.** It reads the subset a document needs: elements,
    attributes, comments, the five entities, character references and CDATA. It refuses a
    document type, any other entity and processing instructions, and never reads another
    file. Every valid LCL file in XML is well-formed XML that the XSD accepts.
*   **It does not read everything a document may say yet.** A `theme` import is checked
    for its shape only, the names read by
    expressions in appearance fields are not checked, and the fields of an appearance are
    kept as written.
*   **The studio and the source of the player are the browser build's users.** The player
    reads a plan that the command line wrote, and compiles its document only in its source,
    once **Edit** is pressed ([editing a presentation](runtime-and-player.md#editing-a-presentation));
    the studio compiles the document it opens, in a worker, and each edit of its code
    ([the shell of the studio](studio.md)). It was measured in Chrome
    only, not in Firefox, Safari or on a phone.
*   **Transactions have one client.** The studio's code sends what is typed as transactions
    of splices; no command or agent tool sends one yet, and two people's transactions at
    once are not merged.
*   **Five commands run it.** `lonely-chart validate` prints its diagnostics,
    `lonely-chart fmt` writes a document in the canonical form, `lonely-chart convert`
    writes it in the other spelling, `lonely-chart build` writes its plan, and
    `lonely-chart serve` compiles each document when it is opened
    ([Commands](../reference/commands.md)).

## Related pages

*   [Diagnostics](../reference/diagnostics.md): every code, with an example and its message.
*   [The compiler in the browser](../reference/compiler.md): the functions of
    `@lonely-chart/compiler`, the exports of the module, and every key of its answers.
*   [Design 1, the Lonely Chart Language](designs/01-the-lonely-chart-language.md): the
    pipeline and the build steps.
*   [Design 3, the subset of YAML and the fixtures](designs/03-the-lcl-subset-of-yaml-and-the-language-fixtures.md):
    what the parser refuses, the limits and the shape of a diagnostic.
*   [Design 5, transactions](designs/05-transactions.md): the paths, the operations, the
    inverse and the patch.
*   [The parser spike](../verification/2026-12-11-the-parser-spike.md): the measurements
    and the comparison with yaml-edit.
*   [Decision record 3](decisions/0003-lcl-is-a-strict-subset-of-yaml.md): the YAML
    spelling is a strict subset of YAML.
*   [Decision record 39](decisions/0039-xml-is-the-primary-syntax-of-lcl-and-its-xsd-the-normative-contract.md)
    and [the XML spelling](../reference/xml.md): XML is the primary spelling, and its XSD
    the normative contract.

## History

| Date | What changed |
|---|---|
| 2026-12-24 | `schema::parts` and `schema::actions` list the schema for a caller that teaches the language. |
| 2026-12-14 | The drill-downs of a BPMN view: `Reading::drill_downs`, `DrillDown`, `Sources::drills` and `Drill`, read in one pass of the file (design 30, build step 4c). |
| 2026-12-13 | The pictures of hooks: `lcl::image`, `Package::bytes`, `Plan.images` and the bytes beside the plan, `LCL-R094` to `LCL-R096` (design 30, build step 4b). |
| 2026-12-13 | The hooks of a view: their checks in `resolution::hooks` and `semantic::hooks`, and their lowering into `open-hook`, `close-hook`, dives and rises ([design 30](designs/30-drawings-with-hooks.md), build step 4a). |
| 2026-12-13 | The BPMN reader in the module `drawing`, with the outlines, markers and titles of its parts ([design 30](designs/30-drawings-with-hooks.md)). |
| 2026-12-13 | The Excalidraw reader in the module `drawing` ([design 30](designs/30-drawings-with-hooks.md)). |
| 2026-12-13 | The module `drawing` and its Draw.io reader; the resolution binds a Draw.io view's parts by `part` and `tag` ([design 30](designs/30-drawings-with-hooks.md)). |
| 2026-12-13 | An edit of a document of XML changes the element that holds it, and no other ([the note](../verification/2026-12-13-the-inspector-edits-lists-of-parts.md)). |
| 2026-12-12 | A library of the author's own and a generated layer are read in either spelling, and refused when the package holds both ([decision record 43](decisions/0043-every-file-of-lcl-is-written-in-xml-and-checked-by-a-generated-xsd.md)). |
| 2026-12-12 | Two spellings: the reader and the writer of XML, the XSD, `convert`, and `LCL-V018` and `LCL-V019` in the semantic pass ([decision record 39](decisions/0039-xml-is-the-primary-syntax-of-lcl-and-its-xsd-the-normative-contract.md)). |
| 2026-12-12 | The source of the player compiles its document with the browser build, once **Edit** is pressed ([design 28](designs/28-edit-a-presentation.md)). |
| 2026-12-12 | The resolution pass composes a document with its generated layers and applies its overrides ([decision record 34](decisions/0034-an-authors-document-reads-a-generated-layer-and-overrides-it-by-id.md)). |
| 2026-12-12 | The semantic pass checks the classes of evidence (`LCL-V016`) and that a view shows each entity and relation once (`LCL-V017`). |
| 2026-12-12 | The resolution pass reads the libraries of the author's own from the story's folder ([decision record 31](decisions/0031-a-library-of-the-authors-own-lives-in-the-storys-folder.md)). |
| 2026-12-12 | The studio's code is the first client of transactions ([the note](../verification/2026-12-12-the-code-editor-of-the-studio.md)). |
| 2026-12-12 | The module `mermaid`, the text of a file through `Package::text`, the binding of Mermaid views in the resolution and their parts in lowering ([design 23](designs/23-mermaid-views.md)). |
| 2026-12-12 | The studio is the first user of the browser build ([the shell of the studio](studio.md)). |
| 2026-12-12 | The sixth pass, didactic, with its codes `LCL-D`, and the walk over the paths of a story shared by three passes in the module `story` ([decision record 26](decisions/0026-the-compiler-checks-what-a-story-teaches-and-never-refuses-it.md), [the note](../verification/2026-12-12-the-didactic-pass.md)). |
| 2026-12-12 | The module keeps a document open as a session that takes transactions in units of UTF-16, accepts typing that does not parse, and patches against the last plan ([the note](../verification/2026-12-12-the-session-of-the-compiler-in-webassembly.md)). |
| 2026-12-12 | The layout routes the connectors between the boxes it places, and lowering writes `route` ([the note](../verification/2026-12-12-connector-routing.md)). |
| 2026-12-12 | Lowering lays out the boxes of a canvas view that write no `at`, with the module `layout` ([decision record 14](decisions/0014-automatic-layout-runs-in-the-compiler.md), [the note](../verification/2026-12-12-automatic-layout.md)). |
| 2026-12-11 | The compiler's "stage" is called "pass", as decided with the owner's delegation, so that "stage" names only the stage of a timeline ([the brief](../project/briefs/2026-12-11-the-owner-delegates-the-pending-decisions.md)). |
| 2026-12-11 | The schema checks a color against the twelve words of the theme (`LCL-S014`) and reports an expression split by a comma (`LCL-S015`); every view backed by a file names it with `source`. |
| 2026-12-11 | An escape cut by a character of several bytes is `LCL-P016`, not a panic, and the fuzzer compares a text past the limit of diagnostics by its severities and its count ([the note](../verification/2026-12-11-the-escape-on-a-character-boundary.md)). |
| 2026-12-11 | Groups and pan: the schema of a group (`LCL-S013`), its members (`LCL-R007`), a group that holds itself or lists a member twice (`LCL-V004`, `LCL-V005`), and a pan with no camera (`LCL-L002`) ([design 6](designs/06-groups-and-pan.md)). |
| 2026-12-11 | A document reports at most 100 diagnostics (`LCL-P017`). |
| 2026-12-11 | The slow drags are explained: other work on the machine, not memory or V8 warming; transactions go to a worker ([the note](../verification/2026-12-11-the-slow-drags.md)). |
| 2026-12-11 | The fuzzer of the whole compiler, and the rule that the same document gives the same bytes: hints break ties by name, and plan properties take the order of the schema ([the fuzzer](../verification/2026-12-11-the-fuzzer.md)). |
| 2026-12-11 | Imports of libraries are resolved: the module `library` holds the official libraries, compiled in from `libraries/components/`, and the resolution stage reports `LCL-R005` and `LCL-R006` ([decision record 12](decisions/0012-an-import-resolves-to-an-official-library-compiled-into-the-compiler.md), proposed). The sentence that said imports are not resolved is corrected. |
| 2026-12-11 | The compiler runs in the browser: `crates/lcl-wasm` and `@lonely-chart/compiler`, with the same answer as natively on every fixture ([the compiler in the browser](../verification/2026-12-11-the-compiler-in-the-browser.md)). The sentences that said no command writes a plan and that the crate has no dependency are corrected. |
| 2026-12-11 | The plan carries the document, the model, story titles, and the choices and `from-checkpoint` of scenes; the patch sends the document or the model when only they change, and no longer misses a change of a view's own fields or of a story's title. |
| 2026-12-11 | The plan is written as JSON with a generated schema, and the values of views and appearances are typed ([the written plan](../verification/2026-12-11-the-written-plan.md)). |
| 2026-12-11 | Corrected: a scene that names its `view` started where the scenes before it left the story, so the first scene of a story had no view; it now starts in the view it names ([the written plan](../verification/2026-12-11-the-written-plan.md)). |
| 2026-12-11 | The form of a written plan is decided ([decision record 10](decisions/0010-the-compiled-plan-is-versioned-json-generated-from-the-rust-types.md)). |
| 2026-12-11 | The module `transaction` changes a document, with the inverse and the patch ([design 5](designs/05-transactions.md), [transactions](../verification/2026-12-11-transactions.md)). |
| 2026-12-11 | The module `format` writes the canonical form ([design 4](designs/04-the-canonical-form.md)). |
| 2026-12-11 | A spike built the compiler for WebAssembly unchanged ([the WebAssembly spike](../verification/2026-12-11-the-webassembly-spike.md)). |
| 2026-12-11 | Every transition of the plan carries its reduced form, as design 2, decision 7 asks. |
| 2026-12-11 | The TypeScript types of the plan are generated from its schema, and the player reads the plan ([the runtime and the player](runtime-and-player.md)). |
| 2026-12-11 | The command `validate` runs the compiler ([Commands](../reference/commands.md)). |
| 2026-12-11 | The lowering stage is built, with `lcl::compile` and the plan in memory ([the lowering stage](../verification/2026-12-11-the-lowering-stage.md)). |
| 2026-12-11 | The semantic stage is built ([the semantic stage](../verification/2026-12-11-the-semantic-stage.md)). |
| 2026-12-11 | The resolution stage is built, with the trait `Package` ([the resolution stage](../verification/2026-12-11-the-resolution-stage.md)). |
| 2026-12-11 | The schema stage is built ([the schema stage](../verification/2026-12-11-the-schema-stage.md)). |
| 2026-12-11 | First written, with the parse stage built ([the parser spike](../verification/2026-12-11-the-parser-spike.md)). The parser reports a complex key, a collection open across lines and a text continued on the next line once each, and offers no fix that would change the meaning of a text ([the owner's request for rich documentation](../project/briefs/2026-12-11-the-owner-asks-for-rich-documentation.md)). |
