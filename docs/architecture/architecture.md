---
title: "The architecture"
type: concept
area: architecture
date: 2026-12-10
summary: "How lonely-chart is to be built: one compiler, one runtime, one renderer, the clients that change a document through transactions, and the state of each candidate dependency."
---

# The architecture

lonely-chart has one language, one compiler, one runtime and one renderer, and every client
changes a document the same way. This page describes those parts, what each one owns, the
rules that hold between them, and which of the libraries named by
[the master prompt](../project/briefs/2026-12-10-the-master-product-and-engineering-prompt.md)
are adopted, tested or postponed.

> **Important.** Nothing on this page is built. It is the plan that Phase 0 of
> [the roadmap](../project/roadmap.md) tests. Every number is a hypothesis until a
> verification note measures it.

## The idea

A document says what exists, how it is shown and in what order it is told. The compiler
turns the document into a plan that can be played. The runtime plays the plan against a
clock and tells the renderer what to draw. Nothing else holds state that matters: the editor,
the command line, the agents and the importers are clients that send transactions to the
compiler and read what comes back.

## The parts

```mermaid
flowchart TB
    subgraph clients["Clients"]
        studio["Studio<br/>canvas, inspector, storyboard, code editor"]
        cli["Command line"]
        agents["Agents and the MCP server"]
        importers["Importers and adapters"]
    end
    subgraph core["Core, in Rust: native and WebAssembly"]
        syntax["Parser and formatter<br/>concrete syntax tree"]
        model["Model<br/>typed tree, schema, transactions"]
        compile["Compiler<br/>resolve, validate, lower"]
        package["Packages<br/>manifest, lockfile, archive checks"]
    end
    subgraph runtime["Runtime, in TypeScript"]
        scene["Scene graph and state"]
        clock["Clock, timeline, camera"]
        layout["Layout"]
        interact["Interaction dispatcher"]
    end
    renderer["SVG renderer"]
    storage[("Project folder")]

    clients -- "transaction" --> model
    model --> syntax
    syntax <--> storage
    model --> compile
    compile -- "diagnostics" --> clients
    compile -- "scene patch and execution plan" --> scene
    scene --> layout --> renderer
    clock --> scene
    renderer -- "hit test" --> interact
    interact -- "event or transaction" --> scene
    interact --> model
    package <--> storage
```

The diagram shows the path of a change. A client sends a transaction to the model. The model
edits the syntax tree, which is saved to the project folder, and hands the new tree to the
compiler. The compiler returns diagnostics to the client and a patch to the runtime. The
runtime lays out the scene, advances it with the clock and passes a frame to the renderer.
Interaction comes back from the renderer as a hit test and becomes either a runtime event
(play, hover, drill down) or a new transaction (move, rename).

### The core

The core is Rust, built for the command line and for the browser
([decision record 2](decisions/0002-one-compiler-in-rust-for-native-and-browser.md)). It
owns everything that decides whether a document is valid and what it means.

| Part | It is responsible for |
|---|---|
| Parser and formatter | Reading a document in XML, the primary spelling, or in the strict subset of YAML into one tree that keeps every character, and writing it back in its spelling ([decision record 39](decisions/0039-xml-is-the-primary-syntax-of-lcl-and-its-xsd-the-normative-contract.md), [decision record 3](decisions/0003-lcl-is-a-strict-subset-of-yaml.md)) |
| Model | The typed tree, the schema, identifiers, transactions, undo, migrations between versions of the language |
| Compiler | Resolving imports and references, semantic validation, type checking of expressions, lowering to the scene description and the execution plan, and the automatic layout of the boxes a canvas view does not position ([decision record 14](decisions/0014-automatic-layout-runs-in-the-compiler.md)) |
| Packages | Reading and writing bundles and libraries, the lockfile, checksums, and the limits that stop hostile archives |

[Design 1](designs/01-the-lonely-chart-language.md) specifies the language and the pipeline.

### The runtime

The runtime is TypeScript. It owns everything that changes sixty times a second.

| Part | It is responsible for |
|---|---|
| Scene graph | The retained tree of what can be drawn, addressed by the same identifiers as the model |
| State | Signals, component states and bindings, updated by the clock and by interaction |
| Clock and timeline | One deterministic clock. Presentation time, simulation time and market time are functions of it, so a seek restores all three |
| Camera | Position, zoom, paths, and semantic zoom (what detail an object shows at a scale) |
| Layout | Text measurement and constraints. The places of boxes the document does not position come from the compiler, in the plan ([decision record 14](decisions/0014-automatic-layout-runs-in-the-compiler.md)) |
| Interaction dispatcher | Turning pointer and keyboard input into runtime events or transactions |
| Animation engine | Objects made of cubic curves, text and formulas, animations as functions of a progress, a stage that records them into a timeline, and a camera that pans, zooms and projects solids, after Manim |

The state, the clock and the camera of a scene are built, for the player: the package
`@lonely-chart/visual-runtime` computes the frame at a position of a story from the plan
alone, and the player owns the one clock
([the runtime and the player](runtime-and-player.md)). Signals and bindings, text
measurement, semantic zoom and the interaction dispatcher are not built. The animation engine is
built in the same package: a program of objects and animations is recorded into a timeline
that gives the frame at any time, and a frame carries its marks beside the nodes of a story
([the animation engine](animation-engine.md),
[decision record 13](decisions/0013-one-engine-records-timelines-after-manim-in-the-runtime.md)).

### The renderer

One renderer draws to SVG. It receives patches and frames and never reads the page to learn
the state. The contract has the nine operations the prompt lists (initialize, mount, apply
patch, render a frame, hit test, get bounds, set camera, export, dispose). A second renderer
and capability negotiation are written when a measured need appears.

The renderer spike measured where SVG spends its time: at 2,000 nodes, drawing their labels
costs most of every frame. The renderer therefore keeps three rules. A label too small to
read is not drawn, a label outside the view is not drawn, and a node moves by one
`transform` rather than by several attributes. With them, 2,000 nodes pan at 93 to 104
frames a second in Chrome on a fast laptop, against 24 to 36 without them
([the renderer spike](../verification/2026-12-11-the-renderer-spike.md)).

### The clients

The studio and the player share the runtime, the renderer and the tokens
([design 2](designs/02-the-studio-and-the-player.md)), and are two pages: the player, which
plays a plan, and the studio, `apps/studio`, which holds a document and its compiler
([the shell of the studio](studio.md)). The command line is a native binary that carries
both and serves them locally. Agents reach lonely-chart through `lonely-chart mcp`, the
same binary serving typed tools over the Model Context Protocol inside one root folder: they
read a repository, write its generated layer, learn the language, start a story as a new
file, check and build a story, and change a document that exists only by a proposal, the
operations of a transaction that the person accepts with `lonely-chart apply`
([decision record 49](decisions/0049-an-agent-proposes-a-change-as-a-file-that-only-a-person-applies.md),
[the tools for agents](../reference/agent-tools.md)). The skills that tell an agent how to
use the tools are content, in `apps/agent-kit/`, and never run inside the product. No client touches the scene by another
path.

### Adapters

A foreign diagram enters in one of two ways.

| Class | How it works | Examples | What it can do |
|---|---|---|---|
| Ingested | The adapter parses the foreign source and emits scene nodes whose identifiers come from the source | Mermaid flowcharts and sequence diagrams, read by the compiler's own subset reader into the plan ([design 23](designs/23-mermaid-views.md)); static SVG and images with regions, planned | Everything a native object can: highlight, reveal, morph, navigate |
| Hosted | The foreign editor runs in an isolated frame and talks through messages | Draw.io, the Excalidraw editor | Editing in its own tool. In a story it is shown as an image with regions, so it zooms and crossfades and does not morph |

Each adapter publishes a fidelity report: what it maps, what it preserves without
understanding, and what it cannot address. The Mermaid reader's is the table of what it
draws, drops with a warning and refuses with an error, in design 23. Its rule is the one
for every foreign source: it is lowered from an allowlist, and what is outside it is dropped
and reported, never rewritten. The plugin contract for adapters is extracted from this
reader when the second notation arrives.

### Evidence and the knowledge graph

A record of evidence points at a place in a repository declared at one commit: a symbol and
its lines, an operation of an interface description, a test by its names, a written page, or
a capture, what a browser saw of the running application, with its picture in the story's
folder; a trace comes later. An entity or a relation cites the records it rests on, and each
record carries one class: observed, source-backed, test-backed, documented, inferred or
unverified. The class must fit the kind, so no record claims more than it points at, and
only a capture is observed. Whether
a record still holds is a separate key, `stale`, the last revision where it held, written by
the commands that read the repository; the compiler checks the form of evidence and never
opens a repository ([decision record 32](decisions/0032-a-story-cites-its-evidence-in-the-document.md),
[design 26](designs/26-from-a-repository-to-a-story.md)). Built in the language and the plan;
`lonely-chart discover` writes records for the source, the operations and the tests of a
repository of TypeScript, each `unverified` or `documented`
([decision record 33](decisions/0033-discovery-reads-typescript-with-tree-sitter-in-a-crate-of-its-own.md)),
`discover --regenerate` writes `stale`, and `explore` runs the tests in the sandbox for
`test-backed` and, with `--capture`, drives a headless Chromium in the same sandbox for
`observed` ([decision record 36](decisions/0036-a-repositorys-code-runs-only-inside-the-sandbox-of-the-operating-system.md),
[decision record 48](decisions/0048-explore-captures-the-running-application-with-a-headless-chromium-in-the-sandbox.md)).

```mermaid
flowchart LR
    repo["repository<br/>at a commit"] --> record["record of evidence<br/>kind and class"]
    record --> claim["entity or relation<br/>that cites it"]
    reader["discover; explore<br/>(planned)"] -. "write records,<br/>mark them stale" .-> record
    compiler["compiler"] -. "checks the form,<br/>never opens the repository" .-> record
```

Solid arrows say what points at what; dotted arrows say who writes or checks a record.

The knowledge graph is the set of typed relations
between entities (a screen triggers an interface, a use case enforces a rule, a test verifies
it). It is stored in the document model like any other relation, so no second database is
needed to draw it.

### Storage

A project is a folder ([decision record 4](decisions/0004-the-project-folder-is-the-first-storage.md)).
Generated content and human edits are separate files: a generator writes a layer at
`generated/<repository>.lcl.xml`, or `.lcl` in YAML, and the author's document reads it and corrects it by
identifier under `overrides`
([decision record 34](decisions/0034-an-authors-document-reads-a-generated-layer-and-overrides-it-by-id.md)).

## The rules

1.  **Transactions are the only way to change a document.** A transaction is a list of
    operations on identified objects (add, remove, set, move, rename). Undo, review of an
    agent's proposal, autosave and later collaboration all work on the same unit.
2.  **Identity belongs to the model.** An entity has one identifier. Its appearances in views
    and the nodes of the scene derive theirs from it. Transitions match by identifier, which
    is why a morph can show that two shapes are the same thing.
3.  **One clock.** No part keeps its own timer. The same plan and the same time always give
    the same frame, which is what makes seeking, reverse navigation, visual tests and video
    export reliable.
4.  **A document contains no code.** Expressions are pure, typed and bounded. Behavior that
    needs code lives in a plugin with a declared interface.
5.  **Foreign content is untrusted.** SVG and XML are sanitized on import. Hosted editors run
    in frames without access to the application. Archives are checked for path traversal,
    size and expansion ratio before a byte is written. Text from a repository or a document
    is data for an agent, never an instruction.
6.  **Nothing is discarded silently.** A field the product does not understand is preserved
    and reported, or refused with a diagnostic.
7.  **Modules are few until a boundary is proven.** The core starts as a small number of
    crates and the runtime as a small number of packages
    ([the monorepo](monorepo.md)).

## Budgets to measure

These are hypotheses. Phase 0 measures them on a named machine and writes a verification
note. The roadmap then states the measured figure.

| What | Hypothesis | Why it matters |
|---|---|---|
| Compile a document of 1,000 objects, native | Under 100 milliseconds | `validate` runs in continuous integration and on every save |
| Apply one transaction and return a patch, in the browser | Under 16 milliseconds at 1,000 objects | A drag must not drop frames |
| Lay out one view in the compiler, in the browser | Under 4 milliseconds at 200 boxes: what the transaction budget leaves. Measured at 2.9 ms with the routes of the connectors ([the note](../verification/2026-12-12-connector-routing.md)) | The studio shows where a box lands inside the frame of the edit |
| Check what a story teaches, in the browser | Under 1 millisecond for a story of 500 entities and 100 scenes: it runs on every edit. Measured at about 0.6 ms ([the note](../verification/2026-12-12-the-didactic-pass.md)) | The studio shows the didactic findings as the author types |
| Evaluate 200 bindings for one frame | Under 2 milliseconds. Measured at a median of 0.02 ms for bindings like fixture 10's, and 0.44 ms when each costs 479 operations, in Node 26 ([the note](../verification/2026-12-12-two-hundred-bindings-a-frame.md)) | Expressions run every frame |
| Pan and zoom a scene of 2,000 visible nodes in SVG | 60 frames a second on a mid-range laptop | Below this, culling and level of detail come first, a GPU renderer second |
| Player download, compressed, without content | Under 500 kilobytes including the WebAssembly module | An exported story opens on a phone |
| The compiler's WebAssembly module, compressed | Holds no drawing of an asset set: a page fetches the sets its documents import. Measured at 370 KB in gzip, 179 KB less than with every set compiled in ([the note](../verification/2026-12-12-asset-sets-loaded-on-demand.md)) | Every page that edits carries it, and an editable offline file in base 64 |

## Dependencies and their state

The product is open source under the MIT license ([decision record 9](decisions/0009-the-product-is-open-source-under-the-mit-license.md)),
so a dependency must leave a user as free as the product does. A permissive license is
allowed. A weak copyleft license is allowed for a dependency used unmodified, once the
license review records what a distribution must carry. A strong copyleft license is never
linked or bundled, and a license that restricts commercial or production use is refused. A
release and an exported story carry the notices of the third-party parts they contain.

The licenses in the table were read at the source by an agent on 2026-12-11, from the
license file of each repository
([a draft of the license review](../verification/2026-12-11-the-license-review-draft.md)).
The owner's own reading confirms each one before it enters the repository
([decision record 7](decisions/0007-a-dependency-enters-when-a-golden-presentation-needs-it.md)),
and the license of each package and version is checked when it is added.

| Dependency | Use | License read at the source | State |
|---|---|---|---|
| serde, serde_json, schemars | Writing the plan as JSON and generating its schema, in `crates/lcl`; the answers of the compiler in the browser and their schema, in `crates/lcl-wasm`; serde_json also reads the tokens of the light theme for the pages of `serve`, in `apps/cli` | MIT or Apache-2.0; schemars MIT | Adopted on 2026-12-11 with `lonely-chart build`, for the OSI Model ([decision record 10](decisions/0010-the-compiled-plan-is-versioned-json-generated-from-the-rust-types.md)) |
| tiny_http, with ascii, chunked_transfer, httpdate and log | The local server of `lonely-chart serve`, in `apps/cli` | MIT or Apache-2.0: each crate carries both texts | Adopted on 2026-12-11 with `serve`, for the OSI Model, whose milestone asks that `serve` work on a project folder. `cargo deny` reports no advisory |
| getrandom | The secret of a `serve` session, from the operating system, in `apps/cli` | MIT or Apache-2.0, both texts carried. It brings r-efi on UEFI targets only, licensed MIT, Apache-2.0 or LGPL-2.1-or-later, taken as MIT | Adopted on 2026-12-11 with `serve` |
| D3 modules: color, contour, ease, force, hierarchy, interpolate, scale, shape | Mathematics for the animation engine: mixing colors, implicit curves, rate functions, the layout of graphs, ticks and smooth curves. `d3-selection`, `d3-transition` and `d3-timer` stay out: they draw and keep time | ISC, and BSD-3-Clause for d3-ease; d3-interpolate, d3-array, d3-format, d3-time, d3-path, d3-quadtree and their own dependencies come with them, all ISC | Adopted on 2026-12-11 with the animation engine ([decision record 13](decisions/0013-one-engine-records-timelines-after-manim-in-the-runtime.md)). Provisional fixtures of [decision record 7](decisions/0007-a-dependency-enters-when-a-golden-presentation-needs-it.md): the gallery's `derivative` and `formula` for color, ease, scale and shape (Essence of Derivatives), `network` for force and hierarchy, the engine's graph object, which the automatic layout of milestone 2 does not use ([decision record 14](decisions/0014-automatic-layout-runs-in-the-compiler.md)); contour for the implicit curves the owner asked for with every capability of Manim. The offline file of a story bundles `d3-color` and carries its notice |
| ELK.js | Graph layout | `EPL-2.0 OR GPL-3.0-or-later` on npm; the product would elect EPL-2.0, a weak copyleft | Not adopted on 2026-12-12: the compiler lays out the boxes a view does not position, in the plan ([decision record 14](decisions/0014-automatic-layout-runs-in-the-compiler.md)). Its asynchronous interface, 1.4 MB and file of its own did not fit a plan that holds every place and a story in one file |
| TypeScript, Vitest, jsdom, json-schema-to-typescript | Types, tests, a page without a browser for the tests, the types of the plan | TypeScript Apache-2.0; the others MIT | Adopted on 2026-12-11 as tools of development, for the player of the OSI Model. None is bundled ([the note](../verification/2026-12-11-the-player-plays-the-osi-model.md)) |
| Vite | Development server and build of the player | MIT. It brings lightningcss, under MPL-2.0, a weak copyleft, used unmodified at build time and not bundled | Adopted on 2026-12-11 for the player. `tools/check_npm_licenses.py` names lightningcss as its one exception |
| React, React DOM, React Aria Components | The studio and its design system, never the player or the runtime | React MIT; React Aria Components Apache-2.0 | Chosen on 2026-12-12 for the studio of milestone 2 ([decision record 16](decisions/0016-the-studio-is-a-react-shell-over-a-functional-editor-core.md)). Adopted on 2026-12-12 in `packages/design-system`, versions 19.3.1 and 1.23.0, for the controls the golden presentations are edited with ([the design system](design-system.md)); a test keeps them out of the player, the runtime, the renderer and the compiler's package |
| Radix UI, Tailwind | Studio shell and design system | MIT | Not adopted on 2026-12-12: React Aria Components covers the accessible parts, and the tokens are already CSS variables ([decision record 16](decisions/0016-the-studio-is-a-react-shell-over-a-functional-editor-core.md)). Radix stays allowed for a part React Aria lacks |
| CodeMirror 6, with its YAML and lint packages, `@lezer/highlight` and style-mod | The code editor of the studio | MIT | Chosen on 2026-12-12 ([decision record 16](decisions/0016-the-studio-is-a-react-shell-over-a-functional-editor-core.md)). Adopted on 2026-12-12 in `apps/studio` as `@codemirror/state` 6.7.6, `view` 6.44.3, `language` 6.13.1, `lang-yaml` 6.1.3, `lint` 6.9.8 and `commands` 6.11.2, `@lezer/highlight` 1.2.5 and style-mod 4.1.5, for editing the golden presentations in code ([the note](../verification/2026-12-12-the-code-editor-of-the-studio.md)). Its history is not loaded, and style-mod is a dependency of the studio's own so that CodeMirror's rules go to an adopted style sheet under the page's policy. Adopted in `packages/player` on 2026-12-12, the same versions, for the editor of a presentation, which the offline file carries with their notices ([design 28](designs/28-edit-a-presentation.md)) |
| `@codemirror/lang-xml`, with `@lezer/xml` | The highlighting of a document in XML in the code editors of the studio and of the player's editor of a presentation | MIT | Adopted on 2026-12-12 as `@codemirror/lang-xml` 6.1.0 and `@lezer/xml` 1.0.7, for the golden presentations, which are written in XML ([decision record 39](decisions/0039-xml-is-the-primary-syntax-of-lcl-and-its-xsd-the-normative-contract.md)). The editor picks it or `lang-yaml` by the document's first character |
| quick-xml, roxmltree, xml-rs | Reading XML in the compiler | MIT, or MIT and Apache-2.0 | Not adopted on 2026-12-12: the compiler needs tokens that cover every byte and the place of each value after its references are replaced, which none gives, and the subset of XML a document needs is small; a reader of its own adds no dependency to the build for the browser ([decision record 39](decisions/0039-xml-is-the-primary-syntax-of-lcl-and-its-xsd-the-normative-contract.md)) |
| libxml2, `xmllint` | Validating every document of XML against the XSD in continuous integration and in the tests | MIT | Adopted on 2026-12-12 as a tool of development only, installed by the workflow as `libxml2-utils`, never linked or bundled ([decision record 39](decisions/0039-xml-is-the-primary-syntax-of-lcl-and-its-xsd-the-normative-contract.md)) |
| Monaco | Code editor in the studio | MIT | Not adopted on 2026-12-12: megabytes, workers and an undo stack of its own ([decision record 16](decisions/0016-the-studio-is-a-react-shell-over-a-functional-editor-core.md)) |
| Lucide | The icons of the studio | ISC | Chosen on 2026-12-12 ([decision record 16](decisions/0016-the-studio-is-a-react-shell-over-a-functional-editor-core.md)). Adopted on 2026-12-12 as `lucide-react` 1.90.0 in `packages/design-system`, each icon imported by name so only those used are bundled |
| miniz_oxide, with adler2 | Deflating and inflating the files of a bundle, in `crates/lcl-package` | MIT, Zlib or Apache-2.0; adler2 0BSD, MIT or Apache-2.0 | Adopted on 2026-12-12 with bundles, for fixture 11, the story drawn from a Mermaid source ([decision record 27](decisions/0027-a-bundle-is-a-strict-zip-checked-whole-before-use.md)). Pure Rust; the archive itself is read by the project's own reader |
| sha2, with digest, block-buffer, const-oid, crypto-common, hybrid-array, typenum, cpufeatures, cfg-if and libc | The SHA-256 of every file of a bundle and of each library's text, in `crates/lcl-package` | MIT or Apache-2.0; typenum MIT or Apache-2.0 | Adopted on 2026-12-12 with bundles, for fixture 11 ([decision record 27](decisions/0027-a-bundle-is-a-strict-zip-checked-whole-before-use.md)) |
| Adobe's AFM metrics of Helvetica and Helvetica-Bold, read with fontTools | The advance widths that center the labels of a PDF of **Export frame**, kept as data in `packages/renderer-svg/src/core-fonts.ts` and written by `tools/core_font_widths.py`; fontTools runs only in that tool, through `uvx`, and is not a dependency of the product | Adobe's notice: the AFM files and their `readme.txt` "may be used, copied, and distributed for any purpose", with the copyright kept, modifications noted and the paragraph unmodified; fontTools MIT | Adopted on 2026-12-12 with scene export, for the PDF of both golden presentations ([decision record 28](decisions/0028-a-frame-exports-from-the-renderers-svg-and-the-pdf-is-written-by-hand.md)). The module notes what it kept and carries the paragraph byte for byte, and both offline files carry the notice |
| jsPDF, pdf-lib | Writing PDF in the browser | MIT | Not adopted on 2026-12-12: a writer of about 500 lines draws the renderer's few elements, and no golden presentation needs more ([decision record 28](decisions/0028-a-frame-exports-from-the-renderers-svg-and-the-pdf-is-written-by-hand.md)) |
| Mermaid | Ingested adapter | MIT | Not adopted on 2026-12-12: the compiler reads the subset of flowcharts and sequence diagrams that fixture 11 and the Kubernetes golden presentation need with a reader of its own, so no Mermaid code runs or ships, where the library would add 1.66 megabytes with gzip to every player ([decision record 29](decisions/0029-a-mermaid-file-is-read-by-a-subset-reader-in-the-compiler.md), [the spike](../verification/2026-12-11-the-mermaid-spike.md)). The notation stays: a Mermaid file is a source a view draws |
| MathJax (`@mathjax/src` and `@mathjax/mathjax-newcm-font`) | Typesetting TeX into outlines for the animation engine, behind a port, in the module `@lonely-chart/visual-runtime/mathjax` only | Apache-2.0; the font declares Apache-2.0 and carries no license file, and its glyphs come from New Computer Modern under the GUST Font License | Spike of MathJax 4.1.3 run in Phase 0 ([the note](../verification/2026-12-11-the-math-spike.md)); adopted on 2026-12-11 with the animation engine ([decision record 13](decisions/0013-one-engine-records-timelines-after-manim-in-the-runtime.md)), with the gallery's `formula` and `derivative` as provisional fixtures. Kept out of the offline file of a story until the font's license is confirmed with MathJax ([decision record 9](decisions/0009-the-product-is-open-source-under-the-mit-license.md)) |
| MathLive, Compute Engine | Math editing, checking | MIT, MIT | Adopt in Phase 3 |
| Tree-sitter: tree-sitter 0.27 and tree-sitter-typescript 0.23, with tree-sitter-language, streaming-iterator, regex, regex-automata, regex-syntax, aho-corasick, cc, shlex, find-msvc-tools, indexmap, hashbrown, equivalent and foldhash | Reading TypeScript in discovery, in `crates/lcl-discover` | MIT; the others MIT or Apache-2.0, aho-corasick Unlicense or MIT, foldhash Zlib | Adopted on 2026-12-12 with discovery, for the golden presentation Payment Lifecycle and its sample repository ([decision record 33](decisions/0033-discovery-reads-typescript-with-tree-sitter-in-a-crate-of-its-own.md)). Compiles C with `cc`, so only the command line depends on it, checked by `make boundaries` |
| SCIP indexers | Repository analysis with types | Apache-2.0 | Phase 2 |
| Playwright | Screenshots, traces, export rendering | Apache-2.0 | Phase 2 |
| Excalidraw | Hosted adapter | MIT | Phase 3 for the hosted editor. Its libraries import without any of its code since 2026-12-12: `tools/import_excalidrawlib.py` reads the JSON with Python's own reader ([decision record 30](decisions/0030-an-excalidraw-library-is-imported-by-a-maintainer-tool.md)) |
| Draw.io | Hosted adapter in a frame | Apache-2.0 for the code; its icon sets and stencils may not be used in Atlassian products; a trademark | Phase 3, in a frame. Its icon sets and stencils do not enter the asset bank |
| bpmn-js, bpmn-moddle | BPMN import and rendering | bpmn-moddle MIT; bpmn-js a license of its own, with no SPDX identifier, that keeps a visible watermark and restricts modification | Phase 3: import with bpmn-moddle and draw with the product's renderer. bpmn-js is not allowed for bundling |
| Tiptap or ProseMirror | Rich text in documentation mode | MIT | Phase 3 |
| FFmpeg | Video export | LGPL or GPL, by build | Phase 3, as a separate program that the user installs, called by an isolated worker and never bundled |
| DuckDB | Local analysis of market data | MIT | Phase 3 if the market golden needs it |
| SymPy | Symbolic checks beyond the browser | BSD | Postponed: a worker in Python enters when a derivation cannot be checked in the browser |
| PostgreSQL, object storage | Hosted server | PostgreSQL license | Phase 4 |
| Yjs | Collaboration | MIT | Phase 4 |
| OpenTelemetry | Trace ingestion, and the product's own telemetry | Apache-2.0 | Phase 4 for ingestion |
| PixiJS, Three.js | GPU and 3D rendering | MIT | Postponed: the animation engine draws solids as projected, sorted and lit faces in SVG. Enters when the frame rate budget fails |
| Lightweight Charts, ECharts | Financial series | Apache-2.0; Lightweight Charts asks for its attribution and a link to tradingview.com where a chart is shown | Postponed: enters when SVG cannot draw the market golden within budget |
| Structurizr, PlantUML, Graphviz | More import formats | Structurizr Apache-2.0; PlantUML's repository GPL-3.0, with an MIT build published as `net.sourceforge.plantuml:plantuml-mit`; Graphviz EPL-2.0 | Postponed without a date. Only the artifact `plantuml-mit` may be bundled; Graphviz only as a separate program |
| pgvector, Apache AGE, NATS, Dragonfly, Kubernetes | Search, graph, messaging, cache, deployment | Mixed, Dragonfly under a source-available license | Postponed: each needs a measured need and an allowed license |
| tldraw | Canvas | The tldraw license: no production use without a license key | Refused: a second state engine ([decision record 5](decisions/0005-the-editor-is-built-on-the-product-scene-graph.md)) and a license that restricts production use |
| Motion Canvas | Animation runtime | MIT | Refused as runtime, read for its ideas on signals and tweening. The animation engine follows Manim's model instead, in the product's own runtime |
| Manim (Community and 3Blue1Brown's) | The model and the names of the animation engine | MIT | Read, not a dependency: no Python runs and no code is copied ([the animation engine](animation-engine.md)) |

## How it is tested

Each kind of test guards one rule of this page.

| Test | What it guards |
|---|---|
| Round-trip property test: parse, serialize, parse again gives the same tree | The language is the source of truth |
| Fixtures of invalid documents with their expected diagnostics | Diagnostics stay clear and stable |
| Fuzzing of the compiler (built: [the fuzzer](../verification/2026-12-11-the-fuzzer.md)) and of the package reader (not built) | Hostile input ends in a diagnostic within bounded time and memory |
| Native and WebAssembly builds give the same output for every fixture | One compiler |
| Frame hash: the same plan and time give the same frame | One clock |
| Renderer conformance suite | A second renderer can be trusted |
| Golden presentations played end to end in a browser, forward and backward (built for the OSI Model in Google Chrome: [the browser playthrough](runtime-and-player.md#the-browser-playthrough)) | The product works as a whole |
| Accessibility checks on the studio and the player | The WCAG 2.2 AA target |
| Content check: every file under `libraries/` and `examples/` compiles and has a license entry | The content of the repository is real |

## What it is not

*   **Not a set of services.** It is one binary and one web application until Phase 4, and a
    modular monolith after that.
*   **Not a drawing program with an export format.** The file is the model, and the drawing
    is one view of it.
*   **Not a process engine, a proof assistant or a trading system.** A simulation illustrates
    and says so.

## Related pages

*   [The monorepo](monorepo.md): where each part lives.
*   [Design 1](designs/01-the-lonely-chart-language.md): the language.
*   [Design 2](designs/02-the-studio-and-the-player.md): the studio and the player.
*   [The decision records](decisions/README.md).
*   [The risks](../project/risks.md).

## History

| Date | What changed |
|---|---|
| 2026-12-24 | The clients: an agent learns the language and starts a story as a new file through `lonely-chart mcp`, and the kit of skills is content in `apps/agent-kit/` ([decision record 50](decisions/0050-an-agent-starts-a-story-as-a-new-file-and-changes-one-only-by-a-proposal.md), proposed). |
| 2026-12-13 | The clients: agents reach the tools through `lonely-chart mcp`, and change a document only by a proposal the person applies ([decision record 49](decisions/0049-an-agent-proposes-a-change-as-a-file-that-only-a-person-applies.md)). |
| 2026-12-13 | Evidence: the kind `capture` and the class `observed`, written by `explore --capture` with a headless Chromium in the sandbox ([decision record 48](decisions/0048-explore-captures-the-running-application-with-a-headless-chromium-in-the-sandbox.md)). |
| 2026-12-12 | A generated layer is written in XML ([decision record 43](decisions/0043-every-file-of-lcl-is-written-in-xml-and-checked-by-a-generated-xsd.md)). |
| 2026-12-12 | The compiler's module holds no drawing of an asset set, with its measured size ([decision record 42](decisions/0042-asset-sets-reach-the-browser-as-bundles-loaded-on-demand.md)). |
| 2026-12-12 | XML is the primary spelling of LCL: the parser row names both spellings, and `@codemirror/lang-xml` and `xmllint` are adopted, the crates of XML not ([decision record 39](decisions/0039-xml-is-the-primary-syntax-of-lcl-and-its-xsd-the-normative-contract.md)). |
| 2026-12-12 | CodeMirror enters the player for the editor of a presentation; the offline file carries its notices and those of the crates of the compiler ([design 28](designs/28-edit-a-presentation.md)). |
| 2026-12-12 | The budget of 200 bindings a frame is measured. |
| 2026-12-12 | Storage: generated layers and overrides ([decision record 34](decisions/0034-an-authors-document-reads-a-generated-layer-and-overrides-it-by-id.md)). |
| 2026-12-12 | Tree-sitter enters for discovery, in `crates/lcl-discover`, which writes the first records of evidence ([decision record 33](decisions/0033-discovery-reads-typescript-with-tree-sitter-in-a-crate-of-its-own.md)). |
| 2026-12-12 | Evidence and the knowledge graph: records of four kinds, classes that fit their kind, `stale` a key and not a class, built in the language and the plan ([decision record 32](decisions/0032-a-story-cites-its-evidence-in-the-document.md)). |
| 2026-12-12 | CodeMirror 6 is adopted in the studio, with `@lezer/highlight` and style-mod ([the note](../verification/2026-12-12-the-code-editor-of-the-studio.md)). |
| 2026-12-12 | An Excalidraw library imports as an asset set with no Excalidraw code ([decision record 30](decisions/0030-an-excalidraw-library-is-imported-by-a-maintainer-tool.md)). |
| 2026-12-12 | Mermaid is read by the compiler's own subset reader, and the library is not adopted ([decision record 29](decisions/0029-a-mermaid-file-is-read-by-a-subset-reader-in-the-compiler.md)). |
| 2026-12-12 | The clients: the studio and the player are two pages, and the command line carries both ([the shell of the studio](studio.md)). |
| 2026-12-12 | Adobe's font metrics of Helvetica enter as data for the PDF of scene export, and jsPDF and pdf-lib are not adopted ([decision record 28](decisions/0028-a-frame-exports-from-the-renderers-svg-and-the-pdf-is-written-by-hand.md)). |
| 2026-12-12 | React, React DOM, React Aria Components and Lucide are adopted in `packages/design-system` ([the design system](design-system.md)). |
| 2026-12-12 | The packages of the core exist: `crates/lcl-package` reads and writes bundles, and miniz_oxide and sha2 enter ([decision record 27](decisions/0027-a-bundle-is-a-strict-zip-checked-whole-before-use.md)). |
| 2026-12-12 | A budget for the didactic pass, measured ([decision record 26](decisions/0026-the-compiler-checks-what-a-story-teaches-and-never-refuses-it.md)). |
| 2026-12-12 | The studio's dependencies are chosen: React with React Aria Components, CodeMirror 6 and Lucide; Monaco, Radix UI and Tailwind are not adopted ([decision record 16](decisions/0016-the-studio-is-a-react-shell-over-a-functional-editor-core.md)). |
| 2026-12-12 | The budget of one layout measured again with the routes of the connectors ([the note](../verification/2026-12-12-connector-routing.md)). |
| 2026-12-12 | Automatic layout runs in the compiler: the rows Compiler, Layout and ELK.js, the D3 modules no longer bound to it, and a budget for one layout ([decision record 14](decisions/0014-automatic-layout-runs-in-the-compiler.md)). |
| 2026-12-11 | The dependency table carries the corrections of the license review read again at its sources, and the provisional fixtures of the D3 modules and MathJax ([the brief](../project/briefs/2026-12-11-the-owner-delegates-the-pending-decisions.md)). |
| 2026-12-11 | The animation engine is built in the runtime; eight D3 modules and MathJax enter as its mathematics ([decision record 13](decisions/0013-one-engine-records-timelines-after-manim-in-the-runtime.md)). |
| 2026-12-11 | The golden presentation is played end to end in Google Chrome ([the note](../verification/2026-12-11-the-browser-playthrough.md)). |
| 2026-12-11 | The math spike is run ([the note](../verification/2026-12-11-the-math-spike.md)). |
| 2026-12-11 | The Mermaid spike is run ([the note](../verification/2026-12-11-the-mermaid-spike.md)). |
| 2026-12-11 | The fuzzer of the compiler is built ([the note](../verification/2026-12-11-the-fuzzer.md)). |
| 2026-12-11 | `crates/lcl-wasm` uses serde, serde_json and schemars for the answers of the compiler in the browser; no dependency enters ([the compiler in the browser](../verification/2026-12-11-the-compiler-in-the-browser.md)). |
| 2026-12-11 | tiny_http and getrandom enter, with `serve` ([the note](../verification/2026-12-11-serve.md)). |
| 2026-12-11 | The runtime's state, clock and camera are built for the player; TypeScript, Vitest, jsdom, json-schema-to-typescript and Vite enter as tools of development ([the runtime and the player](runtime-and-player.md)). |
| 2026-12-11 | serde, serde_json and schemars enter, to write the plan ([decision record 10](decisions/0010-the-compiled-plan-is-versioned-json-generated-from-the-rust-types.md)). |
| 2026-12-11 | The renderer keeps three rules found by the renderer spike ([the note](../verification/2026-12-11-the-renderer-spike.md)). |
| 2026-12-11 | The licenses of the dependency table are read at the source by an agent: d3-ease and PlantUML corrected, and the terms of ELK.js, Draw.io, bpmn-js and Lightweight Charts written into the plan ([the draft](../verification/2026-12-11-the-license-review-draft.md)). |
| 2026-12-10 | The license policy for dependencies, from the owner's choice of a permissive license ([decision record 9](decisions/0009-the-product-is-open-source-under-the-mit-license.md)). |
| 2026-12-10 | First written, as the plan before any code. |
