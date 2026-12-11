---
title: "Review of the master prompt"
type: brief
area: project
date: 2026-12-10
summary: "What the master prompt gets right, where its requirements pull against each other, what the review proposes to cut or postpone, and the questions only the owner can answer."
---

# Review of the master prompt

This review reads [the master prompt](2026-12-10-the-master-product-and-engineering-prompt.md)
as a team that has to build it. It names the one idea the product stands on, the places where
two requirements cannot both hold as written, the parts the review proposes to postpone, and
the questions that wait for the owner. The repository held one file, a `README.md` with the
project's name, so there was no code, license or constraint to inherit.

## The idea the product stands on

The prompt describes about ten products: a presentation tool, a whiteboard, a diagram
modeler, a documentation system, a mathematical animation engine, a market replay tool, a
repository analyzer, an application explorer, an agent platform and an enterprise
collaboration suite. Each of those has companies that work on nothing else.

One idea ties them together and exists in none of those products: **a thing is described
once, shown in many views, and keeps its identity when the story moves between views.** The
payment validation step is one entity. It appears as a node of a flowchart, a message of a
sequence diagram, a region of a screenshot and a function in a file, and the transition from
one to the next shows the audience that these are the same thing. The second half of the idea
is that each statement about the entity carries its evidence and says how well it is
supported.

The plan treats this idea as the product and everything else as a domain that plugs into it.
A feature that does not need identity across views or evidence is a candidate to postpone,
however attractive.

## What the prompt gets right

*   **The model is the source of truth, not the editor.** An editor snapshot can be opened by
    one program. A validated text model can be written by a person, a command, an agent and
    an importer, and compared in a review.
*   **Golden presentations are acceptance fixtures.** Five concrete experiences decide what
    gets built and in what order. This is the best defense the prompt has against its own
    size.
*   **Determinism is a requirement.** A deterministic clock with seeded randomness makes
    seeking, reverse navigation, visual regression tests and video export the same mechanism.
*   **Claims are classified.** Observed, source-backed, test-backed, documented, inferred,
    unverified, stale: the product says what it knows and how.
*   **The prompt asks to be challenged** and says that it is a vision, not an order to adopt
    every dependency.

## Where two requirements pull against each other

Each row is a place where the prompt, read literally, asks for two things that conflict. The
last column is what the plan does about it.

| The prompt asks for | And also for | What the plan does |
|---|---|---|
| One compiler that the editor, the command line, the agents and the importers all use | A Rust core and a browser editor that validates while the author drags | One compiler in Rust, built for native and for WebAssembly ([decision record 2](../../architecture/decisions/0002-one-compiler-in-rust-for-native-and-browser.md)). A second implementation in TypeScript would drift. |
| Every presentation fully represented by the language | Native payloads of Excalidraw, Draw.io and Mermaid preserved | The language owns identity, metadata and narrative. A foreign file owns its own geometry and stays in the package untouched, with a checksum. A fidelity report says what the product cannot address inside it. |
| One scene graph, and the page never the source of truth | Embedded editors that own their own page and state | Two classes of adapter. An ingested adapter turns foreign output into scene nodes (Mermaid). A hosted adapter runs in an isolated frame (Draw.io, the Excalidraw editor). Only ingested content can morph; hosted content gets a zoom or a crossfade. |
| Comments and formatting preserved | A visual editor that rewrites the file on each change | Edits are applied to the concrete syntax tree, so a drag changes two numbers and nothing else in the file ([decision record 3](../../architecture/decisions/0003-lcl-is-a-strict-subset-of-yaml.md)). |
| Approachable for people who do not program | A text language as the canonical form | The order of building: the player first, proven from text, then the editor as one more client of the same transactions. The editor never shows the language unless asked. |
| Collaboration through a conflict-free replicated data type | No duplicate state engines, and every change validated | Collaboration waits for Phase 4. Transactions address objects by identifier from the first day, so they can be carried by such a data type later without a second model. |
| PostgreSQL, object storage, tenants | Local and self-hosted use, with the files kept in Git | The project folder is the first storage ([decision record 4](../../architecture/decisions/0004-the-project-folder-is-the-first-storage.md)). The hosted server arrives with teams. |
| Regeneration after a code change | Manual edits and layouts never lost, by three-way merge | Generated content and human edits live in separate layers, so most regenerations merge nothing ([decision record 6](../../architecture/decisions/0006-generated-content-and-edits-live-in-separate-layers.md)). |
| No speculative abstractions | A renderer contract with capability negotiation, a plugin registry, several candidate renderers | One renderer, for SVG, behind a narrow contract. Capability negotiation is written when a second renderer exists to negotiate with. |
| Libraries with cloud, vendor and language logos | Trademark and redistribution limits respected | Every asset has a manifest entry with its license and source. A set whose terms forbid redistribution is fetched by a script on the user's machine, not stored here. |
| A canvas that zooms, pans and morphs | WCAG 2.2 AA and screen reader alternatives | The semantic model yields an outline of each scene (what is shown, what relates to what, what the narration says). The reduced-motion path is part of the compiled plan, not a style sheet. |

## What is wrong in the illustrative language sample

Section 14 of the prompt says its sample is a proposal. The review found seven problems that
[design 1](../../architecture/designs/01-the-lonely-chart-language.md) corrects.

1.  **The root is `presentation`.** The same model has to feed documents and whiteboards. The
    root becomes a document with three parts: what exists (`model`), how it is shown
    (`views`) and in what order it is told (`stories`).
2.  **An object carries its own views.** This mixes the entity with its appearances, which is
    the distinction the prompt itself asks for. Views become first-class and bind to
    entities.
3.  **`objectives: [understand-validation]` points at nothing.** By the prompt's own rule
    that is a dangling reference. An objective is defined, with a statement, so that the
    linter can check which scenes cover it.
4.  **Each view has a different shape under the same key.** `flow` has a source and a node,
    `screenshot` has an asset, `code` has evidence. Each becomes a view of a declared kind,
    with the fields of that kind.
5.  **The action list does not say what runs together.** Sequential and parallel composition
    need explicit words.
6.  **The theme has no version** while libraries have one. A theme is imported like a library
    and pinned in the same lockfile.
7.  **Quoting carries meaning.** `'1.0'` is quoted so that YAML does not read it as a number.
    The language types a value by its schema, so the quotes become unnecessary and a version
    can never turn into a float.

## What the review proposes to postpone or refuse

The rule is in [decision record 7](../../architecture/decisions/0007-a-dependency-enters-when-a-golden-presentation-needs-it.md):
a dependency or a service enters when a golden presentation cannot pass without it.

| Item of the prompt | Proposal | Reason |
|---|---|---|
| tldraw as the canvas | Refuse | It brings its own store and its own rendering, which would be a second state engine, and its license must be bought for production use (not checked against the current terms). |
| Motion Canvas as the runtime | Refuse as runtime, read for ideas | It is built to author videos with imperative generator code on a canvas, and the product needs a declarative, interactive, seekable plan. |
| PixiJS, Three.js | Postpone | No golden presentation needs GPU rendering or three dimensions. The trigger is a measured frame rate below the budget. |
| Lightweight Charts, ECharts | Postpone | A chart drawn by another library cannot share identity and transitions with the rest of the scene. The market golden uses a few hundred candles, which SVG draws. |
| Yjs, WebSocket collaboration | Phase 4 | See the table of conflicts. |
| PostgreSQL, pgvector, Apache AGE, object storage | Phase 4, each on evidence | A project is a folder until teams share a server. |
| NATS, Dragonfly, Kubernetes | Refuse until a measured need | A modular monolith on one machine has no use for them. |
| Manim render adapters, Lean adapter | Postpone without a date | The browser runtime exports video from its own deterministic clock. |
| Appium, Maestro | Postpone without a date | The payment golden is a web application. |
| PPTX export | Postpone without a date | High cost, and the result loses what makes the product different. |
| DMN, Gantt, mind maps and the long tail of notations | On demand | Each notation that keeps its semantics is real work. The first are the ones the golden presentations use: C4, sequence, flowchart, state machine, BPMN. |
| Eight themes | Two, then one for each golden presentation that needs it | A theme nobody plays is not tested. |
| GitHub and GitLab applications, IDE integration | After the command line and the MCP server | Both are thin clients of the same commands. |
| Learning analytics | Postpone without a date | It needs a server, consent and a privacy design, and no golden presentation depends on it. |

## What this review did not check

*   **Licenses.** The license of each candidate dependency is written in
    [the architecture](../../architecture/architecture.md) as the reviewer understands it. None was
    read at its source for this review. The license review of Phase 0 does that and records
    the result.
*   **Performance.** No number in the plan was measured. Each budget is a hypothesis that
    Phase 0 measures.
*   **Users.** The review has no interview, no usage data and no competitor test. The
    personas come from the prompt.
*   **Capacity.** The review does not know how many people will build this, so the roadmap
    has an order and no dates.

## Questions for the owner

1.  **Is the product open source, and under which license?** The answer decides which
    dependencies are allowed (PlantUML has a GPL build, ELK is under the Eclipse license,
    bpmn-js requires its watermark to stay visible), whether community registries make sense,
    and what the asset bank may contain.
2.  **Who builds it?** One person with agents, or a team. The order of the roadmap holds
    either way, and the width of each milestone does not.
3.  **Who is the first user?** The plan assumes an engineer or a teacher who explains systems
    to others, because four of the five golden presentations are of that kind. A different
    first user changes the order of Phase 3.
4.  **Do the seven proposed decision records stand?** They are listed in
    [the index of decisions](../../architecture/decisions/README.md). Phase 0 tests records 2
    and 3 with spikes before code depends on them.
5.  **Which model provider is the first adapter?** The agent layer is provider-neutral by
    design, and one provider has to be first in Phase 2.
6.  **Are the documents in English?** The prompt is in English and the request in Portuguese.
    The pages are in English so that code, language keywords and documents use one
    vocabulary.
