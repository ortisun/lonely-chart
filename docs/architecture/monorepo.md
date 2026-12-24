---
title: "The monorepo"
type: concept
area: architecture
date: 2026-12-10
summary: "The layout of the one repository that holds the code, the asset bank, the component libraries, the diagram gallery, the examples and the documents, and the rules its content follows."
---

# The monorepo

Everything lonely-chart needs lives in one repository: the compiler, the runtime, the
applications, the image and asset bank, the smart component libraries, the gallery of
diagrams, the themes, the templates, the examples and the golden presentations. This page
gives the layout, says in which phase each folder first receives content, and states the
rules that keep the content honest: every file compiles, and every asset has a license.

> **Important.** The layout is a plan. The repository holds `docs/`, `tools/`,
> `apps/cli/`, the command line with the commands `validate`, `fmt`, `build` and `serve`,
> `crates/lcl/`, the compiler, and `crates/lcl-wasm/`, its browser build,
> `tests/fixtures/`, the language fixtures, `examples/golden/osi-model/`, the first
> golden presentation, the packages of the player and of the contracts under `packages/`,
> the light and dark themes in `libraries/themes/`, the `networking` library in
> `libraries/components/`, the shell of the studio in `apps/studio/`, and the kit for agents in `apps/agent-kit/`, today. A folder is created when its first real content arrives,
> not before.

## The idea

The content of the repository is also its test corpus. A component library is a set of files
that the compiler must accept. A reference diagram is a fixture for the adapter of its
notation. A golden presentation is an end-to-end test. The owner asked for a repository with
an image bank, diagrams, examples and visual components. Keeping them beside the code means
a change to the language that breaks a library fails the build the same day.

## The layout

```text
lonely-chart/
  apps/
    cli/                  the `lonely-chart` binary; `serve` hosts the studio locally
    studio/               the studio, served by `serve`: its shell today; later its home
    agent-kit/            the skills for agents and the manifests that start `lonely-chart mcp`, a plugin of Claude Code
    api/                  the hosted server
  crates/
    lcl/                  readers of XML and YAML, model, transactions, compiler, expressions, the XSD
    lcl-discover/         discovery: a repository read into a document that cites its evidence
    lcl-package/          bundles: the strict ZIP, the manifest, the checks of a hostile archive
    lcl-wasm/             the browser build of `lcl`: a WebAssembly module and its answers as JSON
    knowledge/            evidence, claims, typed relations
    agent/                model adapters, tools, budgets
  packages/
    contracts/            JSON Schemas of the plan and the answers, the XSD of LCL, and
                          TypeScript types, all generated
    compiler/             loads the module of `crates/lcl-wasm` and compiles in a page
    visual-runtime/       scene graph, state, clock, timeline, camera, interaction,
                          and the animation engine (objects, animations, stage)
    renderer-svg/         the SVG renderer and its conformance suite
    player/               the embeddable player, the offline HTML export, the
                          page of timelines with its gallery, and the showroom
    editor/               the editor's core: history, selection by path, the plan
                          kept by patches; later the tools and snapping
    design-system/        the controls of the studio on React Aria, the tokens as
                          CSS variables, and the specimens of the showroom
    plugin-sdk/           the contracts an adapter or a domain implements
  plugins/
    diagram-adapters/     mermaid, excalidraw, drawio, bpmn
    domains/              math, finance
    analyzers/            an analyzer of a language or a format whose dependency the others
                          must not carry; until then a module of `crates/lcl-discover`
  libraries/
    assets/               the image bank
    components/           smart component libraries
    diagrams/             the gallery: one reference for each notation
    themes/               themes
    motion/               reusable motion
    templates/            storytelling patterns and starter documents
  examples/
    golden/               the five golden presentations
    samples/              small documents, one feature each
    repositories/         runnable sample repositories that the analyzers read
  tests/
    fixtures/             valid and invalid documents with expected diagnostics
    conformance/          renderer and adapter suites; Excalidraw libraries since 2026-12-12
    e2e/                  golden presentations played in a browser
  workers/                isolated processes: export rendering, scientific Python
  deploy/                 container files for the hosted server
  tools/                  scripts of the repository: document check, content check
  docs/
```

| Folder | First content | Notes |
|---|---|---|
| `crates/lcl`, `apps/cli`, `tests/fixtures` | Phase 0 | The spikes start here |
| `crates/lcl-wasm`, `packages/contracts`, `packages/compiler`, `packages/visual-runtime`, `packages/renderer-svg`, `packages/player` | Phase 1, milestone 1 | All exist since 2026-12-11 ([the runtime and the player](runtime-and-player.md), [the compiler](compiler.md#how-it-runs-in-the-browser)) |
| `libraries/assets`, `libraries/components`, `libraries/themes`, `examples/golden`, `examples/samples` | Phase 1, milestone 1 | They grow with every milestone. `examples/golden`, `libraries/themes` and `libraries/components` exist since 2026-12-11 |
| `apps/studio`, `packages/editor`, `packages/design-system`, `libraries/templates`, `libraries/motion` | Phase 1, milestone 2 | `packages/editor`, `packages/design-system`, `apps/studio` and `libraries/templates` exist since 2026-12-12 ([the editor's core](editor.md), [the design system](design-system.md), [the shell of the studio](studio.md), [the templates](../reference/studio.md#the-templates)) |
| `crates/lcl-package`, `plugins/diagram-adapters/mermaid`, `libraries/diagrams`, `packages/plugin-sdk` | Phase 1, milestone 3 | The plugin contract is extracted from the first adapter, not written before it. `crates/lcl-package` exists since 2026-12-12 ([design 21](designs/21-bundles.md)). The Mermaid reader is the module `mermaid` of `crates/lcl` since 2026-12-12, because the compiler must read the file to check its bindings ([decision record 29](decisions/0029-a-mermaid-file-is-read-by-a-subset-reader-in-the-compiler.md)); `plugins/diagram-adapters/` is created with a notation whose adapter is a plugin |
| `crates/knowledge`, `crates/lcl-discover`, `crates/agent`, `apps/agent-kit`, `plugins/analyzers`, `examples/repositories` | Phase 2 | `apps/agent-kit` exists since 2026-12-24 with four skills and its manifests; it holds no code, and the test `apps/cli/tests/agent_kit.rs` checks it against the server ([the kit](../reference/agent-tools.md#the-kit-for-agents)). `examples/repositories` exists since 2026-12-12 with the sample payment platform ([design 26](designs/26-from-a-repository-to-a-story.md)). `crates/lcl-discover`, the analyzers of source, interfaces and tests that the plan first called `crates/repository`, exists since 2026-12-12 and is named like the other crates; only `apps/cli` depends on it, since it compiles C, and `make boundaries` checks it [decision record 33](decisions/0033-discovery-reads-typescript-with-tree-sitter-in-a-crate-of-its-own.md) |
| `plugins/domains`, the other adapters, `workers/` | Phase 3 | |
| `apps/api`, `deploy/` | Phase 4 | |

The prompt proposes more crates (`core`, `compiler`, `evidence`, `storytelling`) and says the
count is not required. The plan starts with fewer and splits a crate when its build time or
a dependency rule gives a reason. Storytelling rules (patterns, the didactic linter) are
modules of `crates/lcl` until they need to be more.

## The content libraries

### The asset bank

`libraries/assets/` holds what an author drags onto a canvas. Seven sets exist, each at 0.1.0
([the asset sets](../reference/assets.md)). Three are drawn for the project: `shapes/` with
11 shapes, `annotations/` with 9 marks and `infrastructure/` with 8 drawings. `icons/` holds
1,430 technology icons of Tabler Icons under MIT, with the text of that license
([decision record 40](decisions/0040-the-technology-icons-are-tablers-compiled-into-the-compiler.md)). `messaging/`
holds 7 concepts drawn for the project and the official logo of Apache Kafka, drawn in its
owner's color ([decision record 38](decisions/0038-a-product-mark-is-drawn-as-its-owner-draws-it.md)). `badges/` holds
no file: its manifest names 3,537 products, each drawn as its name on its brand color
([decision record 41](decisions/0041-a-product-without-a-licensed-logo-is-named-by-a-badge.md)). `logos/` holds the 3,477 logos
of Simple Icons, the trademarks of their owners outside the project's licenses, with a notice
in its `LICENSE` ([decision record 44](decisions/0044-the-logos-of-products-are-held-as-trademarks-outside-the-projects-licenses.md)). `aws/`, `azure/` and `gcp/` hold the
763, 644 and 216 icons the three clouds publish for their services, and `brands/` 2,085 logos
in all their colors, trademarks of their owners as well; their manifests say
`colors="kept"`, so each drawing keeps the colors of its file
([decision record 46](decisions/0046-the-icons-of-the-clouds-and-the-logos-in-color-keep-their-owners-colors.md)). They are compiled into
the compiler, and a document places one after importing its set, as `asset:
infrastructure.server` ([decision record 35](decisions/0035-a-document-places-an-asset-of-an-imported-set.md)); the asset drawer of the
studio shows them and places them. The build script of `crates/lcl` lists the folders, so a
new set needs no line of code.

| Folder | Holds | First source |
|---|---|---|
| `shapes/` | Geometric and diagram shapes and block arrows. Exists since 2026-12-11 | Drawn for the project, in `currentColor` so the theme colors them |
| `annotations/` | Callouts, braces, rings, pointers, check and cross marks. Exists since 2026-12-11 | Drawn for the project, in `currentColor` |
| `badges/` | Badges, the names and brand colors of products, with no file. Exists since 2026-12-12 | The data of Simple Icons 16.40.0 under CC0, imported by `tools/import_badges.py`, and 60 products named by the project without a color |
| `icons/` | Technology icons: computers, devices, servers, databases, code, version control, charts, systems and files of a type. Exists since 2026-12-12 | The outline icons of Tabler Icons 3.57.0 under MIT, imported by `tools/import_tabler_icons.py`, without its category Brand |
| `messaging/`, `cloud/`, `databases/`, `ai/`, `languages/`, `design/`, `containers/` | The concepts of each domain the icons do not draw, and the marks of its products, one set a domain | `messaging/` exists since 2026-12-12; the others are planned in [design 27](designs/27-technology-icons-and-brand-marks.md): concepts drawn for the project, and each mark as its owner publishes it, read at the owner's files and rules first, under the mark's own license. No set is fetched: an icon its owner allows only in diagrams, such as the official AWS icons, enters a set of the author's own in a story, never the bank |
| `illustrations/` | Larger drawings used by templates and golden presentations | Drawn for the project |
| `backgrounds/` | Grids, papers, gradients for themes | Drawn for the project |
| `photos/` | Raster images for templates | Public-domain sources, each with its origin recorded |
| `screenshots/` | Captures used by examples | Captured by the project's own tools from its own sample applications, never mocked |
| `audio/`, `animations/` | Sound cues, Lottie files | Added when a golden presentation needs one |

Each set is a folder with a manifest, `manifest.xml`, that lists every file. It is checked by
an XSD of its own, `packages/contracts/asset-manifest-1.0.xsd`, generated from the
compiler's definition of a manifest ([decision record 45](decisions/0045-the-manifest-of-an-asset-set-is-xml-checked-by-an-xsd-of-its-own.md),
[the manifest of an asset set](../reference/asset-manifest.md)):

```xml
<manifest xmlns="https://github.com/ortisun/lonely-chart/asset-manifest/1.0"
          set="lonely-chart/shapes" version="0.1.0" license="CC0-1.0">
  <asset id="cylinder" file="cylinder.svg" title="Cylinder" tags="cylinder database storage" sha256="<checksum>"/>
</manifest>
```

An asset from outside also records `license`, `source`, `author`, and `attribution` under CC
BY 4.0. A product mark holds a `<mark>` with its owner and color. A file of a set is an SVG that holds only
shapes, with no script, link, style or color of its own, so the theme colors it and the
studio can show it without sanitizing it again. `make assets` checks every set
([rule 2](#the-rules)). The studio's asset drawer reads these manifests through the compiler,
which carries the sets.

### Smart component libraries

`libraries/components/` holds libraries of components with typed properties, ports, states
and reusable motion, written in LCL. A Kubernetes Pod reveals its containers and changes
phase. A network packet gains and loses headers. The first libraries are the ones the golden
presentations use.

Each library is a folder with one document, `library.lcl.xml`, in XML, that holds only `document`, whose
`version` is the library's version, and `components`, with a README that records each
version. The compiler includes the official libraries when it is built, and a document
imports one by name and version and names its components with the import's alias, as
`networking.packet`
([decision record 12](decisions/0012-an-import-resolves-to-an-official-library-compiled-into-the-compiler.md); [the libraries](../reference/libraries.md)). Components today have states and
transitions only; properties, ports and motion come with the libraries that need them.

| Library | Needed by | Phase |
|---|---|---|
| `shapes`, `annotations` | Every story | 1. Exist as asset sets since 2026-12-11; components with states come when a story needs one |
| `networking` | OSI Model | 1. Exists since 2026-12-11, at 0.1.0, with `packet` |
| `kubernetes` | Kubernetes Internals | 1. Exists since 2026-12-12, at 0.1.0, with `pod` and `container` |
| `software`, `cloud` | Payment Lifecycle | 2 |
| `databases`, `messaging`, `security` | Payment Lifecycle | 2 |
| `math` | Essence of Derivatives | 3 |
| `finance` | Market Structure and Trading | 3 |
| `business`, `ai`, `languages`, `electronics` | No golden presentation yet | On demand |

### The diagram gallery

`libraries/diagrams/` holds one small, correct reference for each notation the product
supports: the LCL file, the native source when there is one (Mermaid text, BPMN XML), and the
expected fidelity report. An author copies a reference as a starting point, and
`crates/lcl/tests/gallery.rs` reads the same files as the conformance suite of the readers
([design 25](designs/25-the-diagram-gallery.md)). Since 2026-12-12 it holds `flowchart` and
`sequence`, from Mermaid files, and `block-diagram`, a canvas the compiler lays out. C4
diagrams, state machines and BPMN enter with their readers.

### Themes, motion and templates

`libraries/themes/` holds the light theme, `light/tokens.json`, and the dark theme,
`dark/tokens.json`, in the format of design tokens of the W3C community group, with the
contrast of every pair of colors in its README, which a test computes again. The player
reads only these tokens, and takes the dark ones when the system asks for a dark
appearance. `libraries/motion/` holds named
motions (reveal, spotlight, trace) that components and scenes reuse.
`libraries/templates/` holds the templates a story starts from on the studio's home page,
the library `lonely-chart/templates`: a blank canvas, a flow, layers with a zoom and a
process with a choice that returns, each a document that compiles with no problem, listed in
`templates.json` ([the templates](../reference/studio.md#the-templates)). The storytelling
patterns of the prompt (follow the request, problem and solution, compare and contrast) join
it with the assistant.

### Examples

`examples/golden/` holds the five golden presentations of
[the roadmap](../project/roadmap.md). `examples/samples/` holds documents of a few lines that
show one feature each and that the guide pages quote. `examples/repositories/` holds the runnable
sample applications that the repository analyzers read in Phase 2: `payment-platform`, with
its traps planted on purpose, and `lending-library`, with 40 routes over three records.

## The rules

1.  **Every file of content compiles.** Continuous integration runs `lonely-chart validate`
    and `lonely-chart fmt --check` on `libraries/` and `examples/` (`make content`). A library that the current compiler rejects is a failed
    build, because a library nobody compiles is wrong within a month.
2.  **Every asset has a manifest entry with a license.** The content check, `make assets`,
    fails for a file without an entry, an entry without a file, a checksum that differs, a
    license outside the allowed list, and an SVG that holds more than shapes
    ([the asset sets](../reference/assets.md#the-problems-the-check-reports)). The project's own content is dedicated to the public domain with
    CC0 1.0, so that a story made from it owes no attribution. An asset from outside may be
    under CC0, a permissive software license, or CC BY 4.0 with its attribution recorded.
    Share-alike, non-commercial and no-derivatives terms are refused
    ([decision record 9](decisions/0009-the-product-is-open-source-under-the-mit-license.md)).
3.  **No asset is stored that its owner does not allow to be redistributed.** A set with
    such terms stays out of the bank, and no recipe fetches it for every author: the product
    would be redistributing it on the owner's behalf. An author who may use such drawings
    keeps them in a set of their own in a story, as planned in
    [design 27](designs/27-technology-icons-and-brand-marks.md). Some popular illustration
    collections are free to use and forbid being repackaged as a library, so each source is
    read before it is copied.
4.  **A product mark is flagged.** An icon of a cloud service is a trademark even under a
    permissive license. The flag lets an export warn the author.
5.  **Screenshots are observed.** A capture in the repository was taken by the project's
    tools from a running application and records the commit, the viewport and the time. A
    drawn mockup is labeled as one.
6.  **Vector files live in Git. Large binaries live in Git LFS.** SVG and LCL are text and
    produce readable differences. Raster images, audio and video above a size set in
    Phase 0 go to large file storage, with a budget for the whole repository.
7.  **Types flow one way.** Rust types produce the JSON Schema, and the schema produces the
    TypeScript types in `packages/contracts/`. A generated file is never edited.

## The tools of the repository

| Concern | Tool |
|---|---|
| Rust code | One Cargo workspace at the root |
| TypeScript code | One pnpm workspace at the root (`pnpm-workspace.yaml`, `package.json`, `tsconfig.json`), created on 2026-12-11. TypeScript checks the types, Vitest runs the tests, Vite serves and builds the player |
| The player inside the command line | `pnpm offline` builds the player into `apps/cli/assets/offline-player.html`, the template of the offline file, and `pnpm offline:check`, run by `make check`, fails when the committed template differs from the player ([decision record 11](decisions/0011-the-command-line-carries-the-player-as-a-generated-page.md)) |
| The studio inside the command line | `pnpm studio` builds the studio and the compiler's module into `apps/cli/assets/studio/`, which the binary embeds, and `pnpm studio:check`, run by `make check`, fails when the committed files differ ([the shell of the studio](studio.md)) |
| The kit for agents against the server | `make agent-kit` runs `apps/cli/tests/agent_kit.rs`, which starts the server by the line of `apps/agent-kit/.mcp.json` and fails when a skill names a tool the server does not offer or lacks one of its four rules; `make check` runs it with the other tests ([the kit](../reference/agent-tools.md#the-kit-for-agents)) |
| The templates inside the command line | `apps/cli` compiles in the documents of `libraries/templates/`, which the tools `guide` and `draft` of `lonely-chart mcp` give an agent; a test checks that each one compiles with its number of scenes |
| Tasks that cross both | `Makefile` at the root. `make check` runs what continuous integration runs, and `make help` lists the rest |
| Documents | `tools/check_docs.py` ([the documentation standard](../contributing/documentation-standard.md)) |
| Releases | `tools/release.py`, `CHANGELOG.md` and `.github/workflows/release.yml` ([the release guide](../operations/release.md)) |
| Language fixtures | `tools/check_fixtures.py`, which checks the spans and codes of `tests/fixtures/` and that every file of XML under `tests/` and `examples/` names the XSD of the checkout, beside the tests of `crates/lcl` that run the compiler on them ([design 3](designs/03-the-lcl-subset-of-yaml-and-the-language-fixtures.md)) |
| Content | `make content`: `validate` and `fmt --check` on `libraries/` and `examples/`, and a test of `crates/lcl` that compiles every official library. `make assets`: `tools/check_content.py`, which checks the manifests and files of `libraries/assets/` and compares them with [the reference of the asset sets](../reference/assets.md) |
| Licenses of dependencies | `cargo deny check`, with the allowed list in `deny.toml`, and `tools/check_npm_licenses.py` for npm packages, with the same list and three more permissive licenses |
| Continuous integration | `.github/workflows/ci.yml`: format, lint, tests of Rust, of the tools and of TypeScript, licenses, documents, fixtures, the content of `libraries/` and `examples/`, commit messages, and the branches a pull request may merge. The check of asset manifests and the golden presentations played in a browser join it when they exist |

A build cache or a monorepo orchestrator is added when the build time is measured and found
too long.

## What it is not

*   **Not a registry.** The folder `libraries/` is the official content, read from disk.
    Community and private registries with signatures are in Phase 4.
*   **Not a stock image collection.** The asset bank holds what the components, templates and
    golden presentations use, and grows from there.

## Related pages

*   [The architecture](architecture.md): what the parts do.
*   [The roadmap](../project/roadmap.md): when each folder receives content.

## History

| Date | What changed |
|---|---|
| 2026-12-24 | `apps/agent-kit/` is created, with four skills and the manifests of a plugin of Claude Code, and `make agent-kit` checks it against the server; the command line carries the templates ([the brief](../project/briefs/2026-12-23-the-owner-asks-for-mcp-for-lonely-chart-and-lonely-wiki.md)). |
| 2026-12-13 | `examples/repositories/lending-library` joins the payment platform ([design 29](designs/29-presentations-of-the-flows.md), Build step 4). |
| 2026-12-13 | The language fixtures are in XML, and `tools/check_fixtures.py` checks the location of the XSD in every file of XML under `tests/` and `examples/`. |
| 2026-12-13 | `apps/mcp-server/` becomes `apps/agent-kit/`: the server is the command `lonely-chart mcp`, and the folder holds the skills and the manifests ([design 29](designs/29-presentations-of-the-flows.md), Decision 7). |
| 2026-12-13 | The manifest of a set is `manifest.xml`, with its own XSD ([decision record 45](decisions/0045-the-manifest-of-an-asset-set-is-xml-checked-by-an-xsd-of-its-own.md)). |
| 2026-12-13 | The sets `aws/`, `azure/`, `gcp/` and `brands/`, which keep their owners' colors ([decision record 46](decisions/0046-the-icons-of-the-clouds-and-the-logos-in-color-keep-their-owners-colors.md)). |
| 2026-12-12 | The set `logos/`, the one folder outside the project's licenses ([decision record 44](decisions/0044-the-logos-of-products-are-held-as-trademarks-outside-the-projects-licenses.md)). |
| 2026-12-12 | A library of components and a reference of the gallery are written in XML ([decision record 43](decisions/0043-every-file-of-lcl-is-written-in-xml-and-checked-by-a-generated-xsd.md)). |
| 2026-12-12 | The set `badges/`, 3,537 badges of products and no file ([decision record 41](decisions/0041-a-product-without-a-licensed-logo-is-named-by-a-badge.md)). |
| 2026-12-12 | `crates/lcl` reads XML and YAML and generates the XSD, which `packages/contracts` holds ([decision record 39](decisions/0039-xml-is-the-primary-syntax-of-lcl-and-its-xsd-the-normative-contract.md)). |
| 2026-12-12 | The set `icons/`, 1,430 technology icons of Tabler Icons, and the list of sets written by the compiler's build script ([decision record 40](decisions/0040-the-technology-icons-are-tablers-compiled-into-the-compiler.md)). |
| 2026-12-12 | The set `messaging/`, with the first product mark ([decision record 38](decisions/0038-a-product-mark-is-drawn-as-its-owner-draws-it.md)). |
| 2026-12-12 | The `technology/` folder becomes sets by domain, planned in [design 27](designs/27-technology-icons-and-brand-marks.md), and rule 3 no longer fetches a set whose owner forbids its redistribution. |
| 2026-12-12 | `libraries/templates/` exists, with the four templates of the home page. |
| 2026-12-12 | The studio's asset drawer shows the sets. |
| 2026-12-12 | The asset bank: three sets, compiled into the compiler and placed by a document ([decision record 35](decisions/0035-a-document-places-an-asset-of-an-imported-set.md)). |
| 2026-12-12 | `crates/lcl-discover` is created, for discovery, in place of the planned `crates/repository`; `examples/repositories` holds the sample payment platform. |
| 2026-12-12 | `libraries/diagrams/` holds its first three references ([design 25](designs/25-the-diagram-gallery.md)). |
| 2026-12-12 | `tests/conformance/` holds its first suite, the Excalidraw libraries of the importer ([design 24](designs/24-excalidraw-libraries.md)). |
| 2026-12-12 | The Mermaid reader lives in `crates/lcl`, not in `plugins/diagram-adapters/mermaid` ([decision record 29](decisions/0029-a-mermaid-file-is-read-by-a-subset-reader-in-the-compiler.md)). |
| 2026-12-12 | `apps/studio` is created, with the shell of the studio, and `apps/cli/assets/studio/` holds its build ([the shell of the studio](studio.md)). |
| 2026-12-12 | `packages/design-system` is created, with the controls of the studio ([the design system](design-system.md)). |
| 2026-12-12 | `packages/editor` is created, with the editor's core ([the editor's core](editor.md)). |
| 2026-12-12 | `crates/lcl-package` is created, for bundles. |
| 2026-12-12 | The library `kubernetes` exists, for Kubernetes Internals. |
| 2026-12-11 | `packages/player` holds the showroom of every example and capability ([the brief](../project/briefs/2026-12-11-the-owner-asks-for-a-showroom.md)). |
| 2026-12-11 | `libraries/assets/` is created with the sets `shapes` and `annotations`, and `make assets` keeps rule 2. |
| 2026-12-11 | `libraries/themes/dark` is created. |
| 2026-12-11 | `libraries/components/networking` is created, and `make content` checks `libraries/` as well as `examples/`. |
| 2026-12-11 | `crates/lcl-wasm` and `packages/compiler` are created, for the compiler in the browser. |
| 2026-12-11 | `packages/visual-runtime` holds the animation engine, and `packages/player` the page of timelines and its gallery ([decision record 13](decisions/0013-one-engine-records-timelines-after-manim-in-the-runtime.md)). |
| 2026-12-11 | `apps/cli/assets/` holds the template of the offline file, generated from `packages/player` by `pnpm offline`. |
| 2026-12-11 | The pnpm workspace, `packages/visual-runtime`, `packages/renderer-svg`, `packages/player` and `libraries/themes/light` are created; `packages/contracts` gains the generated TypeScript types. |
| 2026-12-11 | `packages/contracts/` is created with the generated JSON Schema of the plan. |
| 2026-12-11 | `examples/golden/` is created with the OSI model, and `make content` keeps rule 1 for it. |
| 2026-12-11 | `apps/cli/` has the command `validate`, and `crates/lcl/` holds every stage of the compiler. |
| 2026-12-11 | `crates/lcl/` holds the compiler, with its parser. |
| 2026-12-11 | The release tool and the changelog ([the release guide](../operations/release.md)). |
| 2026-12-11 | `tests/fixtures/` holds the 30 language fixtures, checked by `tools/check_fixtures.py` ([design 3](designs/03-the-lcl-subset-of-yaml-and-the-language-fixtures.md)). |
| 2026-12-10 | The repository skeleton: the Cargo workspace with `apps/cli`, the `Makefile`, the license check and continuous integration. |
| 2026-12-10 | The licenses an asset may have, from the owner's choice of a permissive license ([decision record 9](decisions/0009-the-product-is-open-source-under-the-mit-license.md)). |
| 2026-12-10 | First written, as the plan before any code. |
