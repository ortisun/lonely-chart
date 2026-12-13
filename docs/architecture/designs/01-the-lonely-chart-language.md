---
title: "Design 1: The Lonely Chart Language"
type: design
area: architecture
number: 1
status: partly-built
date: 2026-12-10
summary: "The specification of LCL: the shape of a document, identity, typed values, expressions, composition of actions, the compiler pipeline, transactions and the file formats."
---

# Design 1: The Lonely Chart Language

*   **Status:** Drafted on 2026-12-10. Built in part on 2026-12-11: build steps 1 to 8,
    the transactions of contract 3, and the commands `validate` and `fmt` of contract 4.
    Build step 11 is built for a story on 2026-12-12 ([design 21](21-bundles.md)).
*   **What works:** `lonely-chart validate <path>` checks documents with every stage of the
    compiler, `lonely-chart fmt <path>` writes them in the canonical form, and the crate
    `lcl` gives the plan of a document in memory and changes a document by transactions
    ([Check a document](../../guide/language/check-a-document.md),
    [Format a document](../../guide/language/format-a-document.md)).
*   **Owner's request:** Section 4 and section 14 of
    [the master prompt](../../project/briefs/2026-12-10-the-master-product-and-engineering-prompt.md):
    "a versioned declarative DSL with human-friendly YAML syntax initially and a canonical
    typed AST/IR independent of syntax."
*   **The page for a user:** Not written. It is written with milestone 1 of
    [the roadmap](../../project/roadmap.md).

LCL (Lonely Chart Language) is the text form of a lonely-chart document. This design fixes
the decisions that are expensive to change once documents exist: how a document is divided,
how things are identified, how values are typed and how a document changes.

## 1. Goals

*   **Goal 1.** One language for every domain. Mathematics, finance and software add
    components and kinds of view, never a second language.
*   **Goal 2.** A person can write and review a document in a text editor.
*   **Goal 3.** Parsing then serializing loses nothing: the tree is equal, and comments and
    layout are kept.
*   **Goal 4.** The same document always compiles to the same bytes.
*   **Goal 5.** A document cannot run code, exhaust memory or read a file outside its
    package.
*   **Goal 6.** A document written for one version of the language opens in the next.

Out of scope: a general programming language, user-defined functions, loops, and any way to
embed script.

## 2. Decisions

**Decision 1. The surface is a strict subset of YAML.** The reasons and the alternatives are
in [decision record 3](../decisions/0003-lcl-is-a-strict-subset-of-yaml.md). A scalar is
typed by the schema of its field, so `version: 1.0.0` is a version and `title: no` is the
text "no". Amended on 2026-12-12 by the owner in
[decision record 39](../decisions/0039-xml-is-the-primary-syntax-of-lcl-and-its-xsd-the-normative-contract.md):
XML is the primary surface and this subset of YAML the second, both read into one tree, with
the mapping of contract 6.

**Decision 2. A document has three parts: model, views, stories.** `model` says what exists:
entities and the relations between them. `views` says how it is shown: a canvas, a diagram, an
image, an equation, a chart. `stories` says in what order it is told: scenes, actions,
branches. The prompt's sample put views inside objects and had a root named `presentation`.
Separating the three lets one model feed a presentation, a document and a whiteboard, and
lets two stories for two audiences share every entity.

**Decision 3. Identity has three levels.**

| Level | What it names | Written as |
|---|---|---|
| Entity | The thing itself: the validation step, the Pod, the variable `h` | `validation` |
| Appearance | One showing of an entity inside one view | `flow/validation` |
| Occurrence | One instance of a symbol inside an expression | `secant-slope/h#2` |

An identifier is lowercase words joined by hyphens, unique in its document, and never derived
from a position in a list. An identifier from an import is qualified by the import's alias.
Transitions match appearances of the same entity, which is how a morph knows what becomes
what.

**Decision 4. Values carry their unit.** A duration is `800ms` or `1.2s`, an angle `45deg`,
a length a number of scene units, a color a hexadecimal or a token of the theme. The schema
says which type a field takes, and the diagnostic for `duration: 800` says that a unit is
missing.

**Decision 5. Expressions are pure, typed and bounded.** A field that accepts an expression
takes a value that starts with `=`, as in `x: =origin.x + h * scale`. An expression can read
signals, constants and properties, and call functions of a fixed library (arithmetic,
trigonometry, interpolation, comparison, selection). It cannot define a function, loop,
recurse or touch anything outside the document. The compiler checks types, rejects a cycle
among bindings, and gives each expression a cost limit. Domain plugins add functions to the
library through a declared interface, each with its types and its cost.

**Decision 6. Actions compose with explicit words.** The actions of a scene run one after
another. `together:` runs its children at the same time. `then:` nests a sequence inside a
`together`. Every scene ends at a checkpoint, a state that the player can restore exactly,
and a scene may declare more.

**Decision 7. A component declares its states.** A smart component lists its states, the
transitions between them and what each state shows. An action that asks for a transition the
component does not declare is a compile error when the states are known statically, and a
runtime diagnostic otherwise.

**Decision 8. Unknown keys are errors, and extensions have a namespace.** A misspelled key
is reported with the closest valid name. A plugin stores its own data under `ext:` and its
declared name, with a schema the plugin provides. A foreign file (Mermaid text, Draw.io XML,
an Excalidraw scene) is referenced by path and checksum and is never rewritten by the
compiler.

**Decision 9. The version is in the first line.** `lcl: 1.0` names the major and minor
version. A minor version adds and never removes. A migration between major versions is a
pure function on the tree with fixtures for both sides. The compiler reads the previous
major version and offers the migration.

**Decision 10. A diagnostic has a fixed shape.** A stable code, a severity, a message that
says what is wrong and what to do, the span in the source, related spans, and a suggested fix
when one is certain. The studio shows the same diagnostic on the canvas object and in the
code editor.

**Decision 11. There is one canonical form.** The formatter orders keys by the schema, uses
one indentation and one quoting rule, and is idempotent. Formatting is separate from
editing: a transaction keeps the author's layout, and `lonely-chart fmt` normalizes it when
asked.

**Decision 12. Documents compose in layers.** A document may be split across files, and an
override file changes named properties of objects defined elsewhere
([decision record 6](../decisions/0006-generated-content-and-edits-live-in-separate-layers.md)).
The compiler applies layers in a declared order and reports an override that points at
nothing.

## 3. Contracts

**Contract 1. The shape of a document.** This is the prompt's sample rewritten by the
decisions above. It is a proposal that the fixtures of Build step 1 refine.

```yaml
lcl: 1.0
document:
  id: payment-journey
  title: Understanding a payment

imports:
  - library: lonely-chart/software
    version: 1.0.0
    as: software
  - theme: lonely-chart/corporate
    version: 1.0.0

model:
  entities:
    - id: validation
      component: software.business-step
      title: Validate payment
      evidence: [validation-source]

evidence:
  - id: validation-source
    kind: source-code
    claim: source-backed
    repository: payment-platform
    revision: <commit-sha>
    path: src/validation.ts
    symbol: validatePayment

views:
  - id: flow
    kind: mermaid
    source: diagrams/payment.mmd
    appearances:
      - {entity: validation, node: validation}
  - id: sequence
    kind: mermaid
    source: diagrams/validation.mmd
    appearances:
      - {entity: validation, participant: Validator}
  - id: screen
    kind: image
    asset: assets/validation.webp
    appearances:
      - {entity: validation, region: [120, 340, 480, 96]}

stories:
  - id: main
    audience: engineer
    pattern: follow-the-request
    objectives:
      - id: understand-validation
        statement: Explain what the validation step checks and where it runs.
    scenes:
      - id: overview
        view: flow
        covers: [understand-validation]
        actions:
          - reveal: validation
          - spotlight: validation
      - id: mechanism
        actions:
          - transition: {entity: validation, from: flow, to: sequence, effect: morph, duration: 800ms}
          - transition: {entity: validation, from: sequence, to: screen, effect: zoom, duration: 800ms}
```

**Contract 2. The pipeline.** Each stage has one input, one output and its own diagnostics.

| Stage | Input | Output | It rejects |
|---|---|---|---|
| Parse | Text | Concrete syntax tree | Constructs outside the subset, input over the limits |
| Schema validation | Syntax tree | Typed tree | Unknown keys, wrong types, missing units |
| Resolution | Typed tree, lockfile, packages | Tree with every import, asset and reference resolved | Dangling references, missing packages, version conflicts, files outside the package |
| Semantic validation | Resolved tree | Checked tree | Cycles among bindings, ill-typed expressions, invalid state transitions, unreachable scenes |
| Lowering | Checked tree | Scene description and execution plan | Nothing. A morph without correspondence lowers to a crossfade with an informational diagnostic |

**Contract 3. Transactions.** A transaction is an ordered list of operations: `add`,
`remove`, `set` a property, `move` in order or between parents, `rename` an identifier with
every reference to it. A transaction is applied whole or not at all. Its result is the new
tree, the diagnostics, the inverse transaction for undo, and the patch for the scene. A
transaction that would leave the document unparseable is refused. One that leaves a semantic
error is accepted with its diagnostic, because an author in the middle of an edit often
passes through an invalid state.

**Contract 4. Commands.**

| Command | What it does |
|---|---|
| `lonely-chart validate <path>` | Runs the pipeline and prints diagnostics. Ends with an error when one has the severity error |
| `lonely-chart fmt <path>` | Rewrites files in the canonical form. `--check` reports without writing |
| `lonely-chart build <path>` | Writes the compiled plan and, with `--package`, a bundle |
| `lonely-chart serve <path>` | Serves the studio and the player for a project folder |
| `lonely-chart convert --to <xml\|yaml> <file>` | Writes a document in the other spelling, beside it, when the two mean the same (added on 2026-12-12 by decision record 39) |

**Contract 5. File formats.** There is one manifest schema with a `kind` field. The file
extension tells a person what a file is, and the parser is the same for all.

| Extension | Kind | Contents |
|---|---|---|
| `.lcl.xml` | Source in XML, the primary spelling (added on 2026-12-12) | One document or one layer |
| `.lcl` | Source in YAML | One document or one layer |
| `.lcpkg` | Presentation bundle | Sources, assets, native diagram sources, lockfile, checksums, attribution |
| `.lclib` | Library | Components or assets with their manifest |
| `.lctheme` | Theme | Tokens and their versions |
| `.lcmotion` | Motion library | Named motions |
| `.lcsim` | Simulation | A document whose stories are driven by a simulation clock and a dataset |

A bundle is a compressed archive. The reader refuses an entry whose path leaves the archive,
an archive whose expanded size or ratio passes a limit, and an entry whose checksum differs
from the manifest. A bundle lists every dependency it does not contain.

**Contract 6. The XML spelling.** Added on 2026-12-12 by
[decision record 39](../decisions/0039-xml-is-the-primary-syntax-of-lcl-and-its-xsd-the-normative-contract.md).
A document of XML is `<lcl version="1.0">` in the namespace
`https://github.com/ortisun/lonely-chart/lcl/1.0`, and names its XSD,
`packages/contracts/lcl-1.0.xsd`, in `xsi:schemaLocation`. The reader of XML gives the same
syntax tree the parser of YAML gives, so the passes of contract 2 do not know the spelling.
Each field has one place, which one table of the compiler, `xml/spelling.rs`, derives from the
schema, and which the reader, the writer and the generator of the XSD all ask:

| The field | In XML | YAML | XML |
|---|---|---|---|
| The version | `version` on the root | `lcl: 1.0` | `<lcl version="1.0">` |
| A part | An element named by the field | `document: {id: a, title: A}` | `<document id="a" title="A"/>` |
| A short value | An attribute | `title: Application` | `title="Application"` |
| `description`, `statement`, `note` | A child element holding the text | `statement: Name the layers.` | `<statement>Name the layers.</statement>` |
| A list of parts | A wrapper element named by the field, one element an item | `entities: [{id: a}]` | `<entities><entity id="a"/></entities>` |
| Identifiers, references, targets | An attribute, separated by spaces | `covers: [a, b]` | `covers="a b"` |
| A point, a size, a region, a range, lines | An attribute, separated by commas | `at: [760, 490]` | `at="760, 490"` |
| A view, a record of evidence | An element named by its `kind` | `{id: stack, kind: canvas}` | `<canvas id="stack">` |
| An action | An element named by the action; the short form is its main attribute | `reveal: stack-title` | `<reveal target="stack-title"/>` |
| `together`, `then` | An element holding its actions | `together: [...]` | `<together>...</together>` |
| `ext` | `<ext>`, one element a plugin in `.../lcl/plugin/<name>` | `ext: {acme: {...}}` | `<ext><a:acme xmlns:a="...">` |
| A comment | A comment before the element it describes | `# text` | `<!-- text -->` |

The reader refuses document types, entities other than the five of XML and processing
instructions, and keeps the limits of design 3. The writer gives one canonical XML: the order
of the schema, two spaces of indentation, the attributes on the line of their element but for
the root's, which stand one a line, and the comments and at most one blank line kept. The XSD is generated from the schema and committed;
a test fails when the two differ, and another checks on every invalid fixture that the XSD
refuses a document exactly when its error is one the XSD can say.
[The reference of the XML spelling](../../reference/xml.md) is complete and lists what the
XSD cannot check.

## 4. Build steps

*   **Build step 1.** The grammar of the subset in writing, and 30 fixtures: valid documents,
    and invalid ones with the diagnostic each must produce.
*   **Build step 2.** The lossless parser and the syntax tree. Property test: the text
    written from the tree equals the text read.
*   **Build step 3.** The schema, the typed tree and diagnostics with spans. The JSON Schema
    and the TypeScript types are generated from it.
*   **Build step 4.** Resolution of identifiers within one document, then of imports and
    assets.
*   **Build step 5.** Semantic validation: references, state transitions, reachability of
    scenes.
*   **Build step 6.** Lowering to the scene description and the execution plan.
*   **Build step 7.** Transactions on the syntax tree, with inverse and patch.
*   **Build step 8.** The formatter, and the round-trip property test on generated trees.
*   **Build step 9.** Expressions: parser, type checker, evaluator, cost limit.
*   **Build step 10.** Layers and overrides.
*   **Build step 11.** Packages: manifest, lockfile, archive reader with its limits.
*   **Build step 12.** The first migration, written as an exercise before a second version
    of the language exists.

Build steps 1 to 8 belong to milestone 1, 9 and 11 to milestones 2 and 3, 10 to Phase 2.

## 5. Verifications

*   **Verification 1.** Round trip: for every fixture and for generated trees,
    `parse(serialize(tree))` equals `tree`.
*   **Verification 2.** Lossless edit: a transaction that sets one property changes only the
    bytes of that value in a file with comments and irregular layout.
*   **Verification 3.** Determinism: two compilations of one document give identical bytes,
    on native and on WebAssembly.
*   **Verification 4.** Hostile input: the fuzzer finds no panic, and no input of a bounded
    size takes more than a bounded time or memory.
*   **Verification 5.** Archive safety: a bundle with a traversing path, an oversized entry
    or a wrong checksum is refused before anything is written.
*   **Verification 6.** The golden presentation of each milestone compiles without warnings.

## 6. Open questions

*   **Question 1.** Does an existing Rust crate keep comments and positions well enough to
    avoid writing a parser? Answered by the spike of Phase 0.
*   **Question 2.** Is `=` the right marker for an expression, given that a title may start
    with it? The alternative is a typed field form (`x: {expr: ...}`). Answered with the
    fixtures of Build step 1.
*   **Question 3.** Where does rich text live: inline in LCL as Markdown block scalars, or in
    separate Markdown files referenced by a content block? Answered before documentation
    mode in Phase 3.
*   **Question 4.** How are mathematical expressions written: MathJSON inside the document,
    or LaTeX parsed into a tree with generated occurrence identifiers? Answered by the math
    spike of Phase 0.
*   **Question 5.** Does unit checking of physical quantities belong to the core type system
    or to the math plugin? The owner and the math spike answer it.
*   **Question 6.** How does a permission attach to part of a document? No answer is needed
    before Phase 4, and the schema reserves the key.

## 7. What the build changed

*   **Build step 1** is drafted on 2026-12-11 in
    [design 3](03-the-lcl-subset-of-yaml-and-the-language-fixtures.md): the subset, its limits
    and 30 fixtures in `tests/fixtures/`, waiting for the owner's review. The fixtures move
    `components` into the document, `signals` into the model, and give scenes `choices`,
    `next` and `from-checkpoint`. Design 3 proposes an answer to Question 2: keep `=`, and
    give text fields no expressions.
*   **Build step 2** is built on 2026-12-11 in `crates/lcl` (`lcl::parse`): the lossless
    parser and the syntax tree. Tokens cover every byte, and an edit replaces the bytes of a
    span and parses again, so the rest of the file is kept
    ([the parser spike](../../verification/2026-12-11-the-parser-spike.md)).
*   **Build step 3** is built in part on 2026-12-11 (`lcl::schema`): the schema of LCL 1.0
    as data, the check of keys, types, units, identifiers and booleans, and the diagnostics
    `LCL-S001` to `LCL-S012` with their fixes
    ([the schema stage](../../verification/2026-12-11-the-schema-stage.md)). The typed tree,
    the JSON Schema and the TypeScript types are not built.
*   **Build step 4** is built for one document on 2026-12-11 (`lcl::resolution`):
    identifiers unique across every kind of thing, references bound to what they name, and
    paths refused when they leave the package. Files are reached through the trait
    `Package`, so the compiler reads no file itself
    ([the resolution stage](../../verification/2026-12-11-the-resolution-stage.md)). Imports
    were not built then; they are resolved for libraries later the same day, below.
*   **Build step 5** is built on 2026-12-11 (`lcl::semantic`): state transitions followed
    through each story where the state is known when compiling, cycles of derived signals,
    and scenes no path reaches
    ([the semantic stage](../../verification/2026-12-11-the-semantic-stage.md)).
*   **Build step 6** is built in memory on 2026-12-11 (`lcl::lowering`): the scene
    description and the execution plan, with timing in milliseconds, the view followed
    through each story, and morphs matched by entity
    ([the lowering stage](../../verification/2026-12-11-the-lowering-stage.md)). An action
    that names no duration lasts 500 milliseconds. The plan is written as JSON by `build`, in
    the form of
    [decision record 10](../decisions/0010-the-compiled-plan-is-versioned-json-generated-from-the-rust-types.md),
    with its JSON Schema generated in `packages/contracts/`
    ([the written plan](../../verification/2026-12-11-the-written-plan.md)). The TypeScript
    types are not generated yet.
*   **Contract 4** is built in part on 2026-12-11: `lonely-chart validate <path>` takes a
    file or a folder, prints each diagnostic with its source line, and ends with the status
    1 on an error and 2 on a path it cannot use
    ([Commands](../../reference/commands.md)). `build <path>` writes the plan of each
    document; its option `--package` and `serve` are not built. On 2026-12-11 `build`
    gains an option this contract does not list, `--html`, which writes the offline file of
    milestone 1 beside the plan, not the bundle of `--package`
    ([decision record 11](../decisions/0011-the-command-line-carries-the-player-as-a-generated-page.md),
    proposed). `serve <path>` is built on 2026-12-11 for the player: it lists the documents
    of a folder and plays each, compiled when its page is asked for; the studio it will also
    serve is not built ([the note](../../verification/2026-12-11-serve.md)). On
    2026-12-12 `--package` is built: `build --package` writes a bundle, `validate` and
    `build` take one, and a command this contract does not list, `unpack`, writes its files
    into a new folder ([design 21](21-bundles.md)).
*   **Build step 11** is built for a story on 2026-12-12, in `crates/lcl-package`, as
    specified in [design 21](21-bundles.md): the manifest, the libraries locked in it, and
    the reader of archives with its limits. Verification 5 is its test, with more than 70
    hostile archives ([the note](../../verification/2026-12-12-bundles.md)). A bundle of a
    library, `.lclib`, is not built.
*   **Build step 8** and the command `fmt` are built on 2026-12-11, as specified in
    [design 4](04-the-canonical-form.md), which gives the rules of decision 11 in full
    ([the formatter](../../verification/2026-12-11-the-formatter.md)). The round-trip test on
    generated trees is the random test of that note.
*   **Build step 7** and contract 3 are built on 2026-12-11, as specified in
    [design 5](05-transactions.md): the operations of contract 3 and a `Splice` for the code
    editor, each named by a path of keys and identifiers, the inverse, and the patch of the
    plan. Verification 2 holds on fixture 2. A drag at 1,000 entities takes a median of 11.0
    to 12.0 milliseconds in V8, under the budget of 16
    ([transactions](../../verification/2026-12-11-transactions.md)). No command or studio
    sends a transaction yet.
*   **Verification 3** holds on native and on WebAssembly on 2026-12-11 for the 30 fixtures
    and the OSI Model: `crates/lcl-wasm` builds the crate unchanged for the browser, and a
    test of `@lonely-chart/compiler` compares its diagnostics, places and plan with the
    native ones on every `make check`
    ([the compiler in the browser](../../verification/2026-12-11-the-compiler-in-the-browser.md)).
    Transactions are not exported to the module.
*   **Build step 4** resolves imports of libraries on 2026-12-11. An import names a library,
    its version and the alias of decision 3, written `as` as in contract 1, and defaulting
    to the part of the name after the last `/`. The libraries are the official ones of
    `libraries/components/`, compiled into the compiler, and a version is matched as a caret
    requirement of Semantic Versioning
    ([decision record 12](../decisions/0012-an-import-resolves-to-an-official-library-compiled-into-the-compiler.md),
    proposed). A library is an LCL document with `document`, which gains `version`, and
    `components`. The OSI Model imports its packet from `lonely-chart/networking`. A
    `theme` import is checked for its shape only.
*   **Verification 4** holds for the compiler on 2026-12-11: a fuzzer mutates the fixtures
    and the golden presentations, and 1.6 million mutants from eight seeds gave diagnostics
    through every stage with no panic, the same answer twice, and none over 70 milliseconds.
    Its first runs found three faults, and the test of one a fourth, all corrected with
    tests: a hint chosen by the order of a hash map, plan properties in the order written,
    and two cases of block scalars that the formatter changed. The package reader it also names is built on 2026-12-12, with hostile archives
    crafted by hand, and is not fuzzed yet
    ([the fuzzer](../../verification/2026-12-11-the-fuzzer.md)).
*   **Contract 6** is built on 2026-12-12: the reader and the writer of XML, the XSD
    generated from the schema, the command `convert`, the goldens and the templates of the
    studio in XML, and the diagnostics `LCL-P018` to `LCL-P026`, `LCL-V018` and `LCL-V019`
    ([decision record 39](../decisions/0039-xml-is-the-primary-syntax-of-lcl-and-its-xsd-the-normative-contract.md)).
    Each of the 27 valid fixtures, written in XML, gives the same diagnostics and plan, and
    each golden presentation converted to YAML and back gives the same plan byte for byte.
*   **Build step 9** is built in the compiler on 2026-12-12 (`lcl::expression`): the
    reader of expressions, the names checked against the signals, the number of values of
    each function, the two types, a number and a comparison, the limits of 32 levels and 500
    operations with the derived signals read, and the evaluation in Rust. The plan carries
    the signals and each expression as its tree, which the runtime does not evaluate yet
    ([the expressions](../../reference/expressions.md)). Decided by an agent under the
    owner's instruction: the functions are the sixteen of the reference, in radians, with
    no named constants and no reading of a part's properties, which wait for a golden
    presentation that needs them; `round` rounds a half up, as the browser does. The same day the
    runtime evaluates the trees at every frame, at a median of 0.44 ms for 200 bindings at
    the cost limit, and an expression has at most 1,000 parts
    ([the note](../../verification/2026-12-12-two-hundred-bindings-a-frame.md)).
*   Nothing else is built.
