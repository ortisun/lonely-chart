---
title: "The compiler"
type: concept
area: architecture
date: 2026-12-11
summary: "How the compiler of LCL in crates/lcl is built: its stages, the lossless syntax tree, how the parser and the schema read a document, the rules they keep and what is built."
---

# The compiler

The compiler turns a document of LCL into the plan that the player runs, and says what is
wrong with a document in terms an author can act on. It lives in the crate `crates/lcl`, has
no dependency, and is the only place where LCL is read
([decision record 2](decisions/0002-one-compiler-in-rust-for-native-and-browser.md)). This
page explains its stages, the syntax tree, how the parser and the schema work, and the rules
they keep. The first two stages, the parse and the schema, are built.

## The idea

A document goes through five stages. Each stage reads what the previous one produced and adds
its own diagnostics, and a stage runs only when the stages before it reported no error, so an
author sees the first kind of problem first and is not buried under its consequences
([design 3, decision 2](designs/03-the-lcl-subset-of-yaml-and-the-language-fixtures.md)).

```mermaid
flowchart LR
    text["document.lcl<br/>bytes"] --> parse
    subgraph lcl["crates/lcl"]
        parse["Parse<br/>syntax tree<br/>LCL-P"] --> schema["Schema<br/>checked keys and types<br/>LCL-S"]
        schema --> resolution["Resolution<br/>references bound<br/>LCL-R"]
        resolution --> semantic["Semantic<br/>checked model<br/>LCL-V"]
        semantic --> lowering["Lowering<br/>execution plan<br/>LCL-L"]
    end
    lowering --> player["runtime and player"]
    parse -. "edits keep every byte" .-> studio["studio and formatter"]
```

The diagram shows the stages in the order they run, what each produces, and the letter of
its codes. The syntax tree also serves the studio and the formatter directly, because it
keeps every byte of the source. The parse and schema stages are built; `lcl::STAGES` lists
the built stages, `lcl::check` runs them in order, and the tests compare the diagnostics of
those stages with the fixtures.

The smallest use reads a text and looks at what the parser said. `lcl::check` runs every
built stage and returns their diagnostics in the order of their spans.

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
| `syntax` | `parse`, `SyntaxTree`, `Node`, `Token` | The parse stage: the subset of YAML read into a tree that keeps every byte |
| `schema` | `schema::check`, and the schema of LCL 1.0 as data | The schema stage: each key against its part of the document, each value against the type of its field |
| the crate root | `check`, `parse_bytes`, `STAGES` | Running the built stages in order, and reading bytes that may not be UTF-8 |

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
and no other. The stage walks the syntax tree with it:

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
*   **An empty value** that YAML left empty because `#` started a comment, as in
    `fill: #1F6FEB`, is explained by the comment the parser kept (`LCL-S012`).
*   **Data under `ext:`** is kept unchecked, with the warning `LCL-S011` for each plugin
    name that no installed plugin declares. No plugin can be installed yet.

The stage reports every problem of a document in one pass, and the stages after it run only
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

## The rules

*   **Any input gives a tree and never a panic.** The parser is the first code that touches a
    file from outside, so a hostile file must give diagnostics, never a crash. A test feeds it
    5,000 random texts built from pieces of YAML, and checks that each gives a tree whose
    tokens cover the text.
*   **The limits are part of the grammar.** Nesting stops at 64 levels, a file at 8 MiB and a
    scalar at 1 MiB, each with its code ([design 3, contract 2](designs/03-the-lcl-subset-of-yaml-and-the-language-fixtures.md#3-contracts)).
    A line of 100,000 nested brackets gives one diagnostic.
*   **Nothing is lost.** The test of every fixture writes the tree back and compares it with
    the file byte for byte.
*   **The compiler has no dependency.** The parser was written for the project instead of
    taken from a crate, because the diagnostics of the subset and its recovery need a parser
    that knows the subset, and because the compiler will run in the browser, where every
    kilobyte counts ([the parser spike](../verification/2026-12-11-the-parser-spike.md)).
*   **Every public item is documented, with examples that run.** The lint `missing_docs` and
    `make rustdoc` enforce it ([the documentation standard](../contributing/documentation-standard.md#what-a-change-documents)).

The parser reads a document of 1,000 entities and 1,000 appearances, 184 kilobytes, in a
median of 3.5 to 3.9 milliseconds on an Apple M3 Max, and the schema stage adds about 0.2
milliseconds, measured on 2026-12-11
([the parser spike](../verification/2026-12-11-the-parser-spike.md),
[the schema stage](../verification/2026-12-11-the-schema-stage.md)).

## What it is not

*   **It is not a YAML parser.** It reads the subset of design 3 and refuses anchors, aliases,
    tags, directives, several documents, complex keys and text over several lines without a
    block indicator. Every valid LCL file is valid YAML; the reverse does not hold.
*   **It is not a full validator yet.** The resolution, semantic and lowering stages are not
    built, so a dangling reference, an identifier used twice or a state change a component
    does not allow gives no diagnostic today. The schema does not yet produce a typed tree
    or a JSON Schema.
*   **It is not built for the browser yet.** The crate builds for the native targets; the
    WebAssembly build is the next spike of [the roadmap](../project/roadmap.md).
*   **It has no command.** The command line prints its version and does not run the compiler
    yet.

## Related pages

*   [Diagnostics](../reference/diagnostics.md): every code, with an example and its message.
*   [Design 1, the Lonely Chart Language](designs/01-the-lonely-chart-language.md): the
    pipeline and the build steps.
*   [Design 3, the subset of YAML and the fixtures](designs/03-the-lcl-subset-of-yaml-and-the-language-fixtures.md):
    what the parser refuses, the limits and the shape of a diagnostic.
*   [The parser spike](../verification/2026-12-11-the-parser-spike.md): the measurements
    and the comparison with yaml-edit.
*   [Decision record 3](decisions/0003-lcl-is-a-strict-subset-of-yaml.md), proposed: LCL is
    a strict subset of YAML.

## History

| Date | What changed |
|---|---|
| 2026-12-11 | The schema stage is built ([the schema stage](../verification/2026-12-11-the-schema-stage.md)). |
| 2026-12-11 | First written, with the parse stage built ([the parser spike](../verification/2026-12-11-the-parser-spike.md)). The parser reports a complex key, a collection open across lines and a text continued on the next line once each, and offers no fix that would change the meaning of a text ([the owner's request for rich documentation](../project/briefs/2026-12-11-the-owner-asks-for-rich-documentation.md)). |
