---
title: "The owner delegates the pending decisions"
type: brief
area: project
date: 2026-12-11
summary: "The owner hands the pending decisions to an agent with expert reviews: nine records accepted with changes, one kept proposed, design 6 approved, and the reviews of Phase 0 settled."
---

# The owner delegates the pending decisions

The owner was shown the decisions that waited for them and gave them to an agent to take.
This page keeps the instruction as given, the expert reviews behind each decision, and each
decision with its reasons. The records it settles point here.

## The instruction, as received

The agent listed what waited for the owner: design 6, decision records 2, 3 and 13, MathJax
and D3 against decision record 7, the reviews of Phase 0 and the milestone after release
0.1.0. The owner answered:

> Decida por mim. Use os melhores experts na decisao.

In English: decide for me; use the best experts in the decision. The agent read it as
covering every decision of that kind, so every record still proposed was reviewed, not only
the three named. It does not cover what `CLAUDE.md` leaves to the owner as acts rather than
decisions: cutting release 0.1.0, pushing a tag and merging into `main`. The usability
sessions need real people, so only their timing is decided here.

## How it was decided

Four reviewers, each an agent briefed as an expert of its field, read the documents and the
code on `develop` at `32e1fc8` without the agent's own recommendations, so that no review
confirmed a conclusion handed to it. Each gave a verdict and its reasons with file
references. The agent then decided, item by item.

| Review | The expert's practice | What it judged |
|---|---|---|
| Architecture | Bass, Clements and Kazman; Nygard's records; fitness functions; deep modules | Records 2, 4, 5, 6, 11, 12 and 13, and the next milestone |
| Language design | The designers of Elm, Dhall, CUE, KDL and TOML; Czaplicki on errors | Record 3, the six questions of design 3, the 34 fixtures, design 6, the word "stage" |
| Licenses and product | OSI and SPDX practice, the review of dependency licenses for an MIT product | The license review draft, read again at the sources; records 1 and 7; MathJax and D3; the sessions |
| Security | STRIDE as Shostack teaches it, OWASP ASVS, browser and supply-chain security | The threat model, against the code |

The reviews found three defects that were corrected at once, before these decisions, each
with a test:

*   The offline file bundled `d3-color` and carried no notice of its ISC license. Both
    offline files now carry the notices of what they bundle
    ([the reference of the player](../../reference/player.md#the-offline-file)).
*   A document full of errors took time to report that grew with the square of its
    diagnostics: 18 seconds for 40,000 errors under the size limit, in `validate`, `build`
    and `serve`. A document now reports at most 100, then `LCL-P017`
    ([the reference of diagnostics](../../reference/diagnostics.md)).
*   The same review's measure shows a long source line repeated for every diagnostic; a long
    line is now shown as a window of 120 characters.

## The decisions

### Decision records

| Record | Decision | The changes, and why |
|---|---|---|
| [1](../../architecture/decisions/0001-the-documents-follow-one-standard.md), the documents follow one standard | Accepted with changes | A rule that a commit gate enforces cannot stay proposed. Its status now cites [the owner's brief on documentation](2026-12-11-the-owner-asks-for-rich-documentation.md) instead of a skill, and its consequences name `make docs` and `make docs-follow` |
| [2](../../architecture/decisions/0002-one-compiler-in-rust-for-native-and-browser.md), one compiler in Rust | Accepted with changes | The spike holds: the native answer on every fixture, 130 kilobytes with gzip, a drag at 1,000 entities in a median of 11 ms. The expression parser, types and lowering are written once in Rust; where a frame's evaluation runs is decided by the measure of build step 9. The player does not load the compiler. Transactions run in a worker, and a mid-range laptop, Firefox and Safari are measured before the studio's drag code |
| [3](../../architecture/decisions/0003-lcl-is-a-strict-subset-of-yaml.md), a strict subset of YAML | Accepted with changes | The project's parser is justified: yaml-edit 0.3.6 gave none of the subset's diagnostics. The context's example was YAML 1.1 (`no` as false); the point is that YAML 1.1 and 1.2 readers disagree on one file. Generic YAML tools type `title: no` as a boolean, so editor support never types scalars through a JSON Schema, and only the project's formatter rewrites a file. The fourth limit, 100 diagnostics, is built |
| [4](../../architecture/decisions/0004-the-project-folder-is-the-first-storage.md), the project folder first | Accepted with changes | The folder is what is built. The interface of storage is extracted when a second backend arrives, not shaped by files before it; the tenant consequence is removed, since Phase 4 is specified when users ask for it; `serve` writing to a folder needs the origin check that the threat model defers to the studio |
| [5](../../architecture/decisions/0005-the-editor-is-built-on-the-product-scene-graph.md), the editor on the product's scene graph | Accepted with changes | Other decisions force the direction: one frame type, transactions that return a patch, and the license policy. The tldraw alternative is marked as not judged under record 9 until its terms are read at the source; React is intent, since none exists; editing text in the canvas (input methods, screen readers) is a named risk with a spike of its own |
| [6](../../architecture/decisions/0006-generated-content-and-edits-live-in-separate-layers.md), generated content and edits in layers | **Kept proposed** | Its override file is a format authors store, and "a real merge is needed in one case only" is not true: a generator that changes a value an author overrode needs a three-way comparison. The Payment Lifecycle presentation of milestone 4 decides it. Until then, identifiers come from what an object stands for, and the generator owns its own files |
| [7](../../architecture/decisions/0007-a-dependency-enters-when-a-golden-presentation-needs-it.md), a dependency enters when a golden presentation needs it | Accepted with a change | A provisional fixture may stand in: a named timeline of the gallery that `make check` records and checks, bound to a named golden presentation of the roadmap; when that presentation lands it uses the dependency, or the dependency leaves. A specimen of the showroom never counts |
| [11](../../architecture/decisions/0011-the-command-line-carries-the-player-as-a-generated-page.md), the player as a generated page | Accepted with changes | Built and checked. The size of the template is cited from its check rather than as a figure that drifts; the offline file is output only, so the layout of its markers never becomes a contract |
| [12](../../architecture/decisions/0012-an-import-resolves-to-an-official-library-compiled-into-the-compiler.md), an import resolves to an official library | Accepted with a change | While a library's major version is 0, the compiler also holds its previous minor version, so that a breaking release of `networking` does not strand every document with `LCL-R006` |
| [13](../../architecture/decisions/0013-one-engine-records-timelines-after-manim-in-the-runtime.md), one engine after Manim | Accepted with changes | The engine is built, pure and tested. The offline file does not grow, as its own note measured; the engine's interface stays internal until design 7, question 1, decides how a document holds a timeline; MathJax, `d3-shape`, `d3-scale`, `d3-ease` and `d3-color` have the gallery's `derivative` and `formula` timelines as provisional fixtures for Essence of Derivatives, and `d3-force` and `d3-hierarchy` the `network` timeline; milestone 2's automatic layout chooses one layout engine, D3 or ELK, not both |

### Designs and the language

*   **Design 6, groups and pan: approved with changes.** The key of a group is `members`, the
    word the plan already uses. In `move` of a group, `to` is the top-left corner of the
    group's bounds, read when the step starts, as contract 3 of design 3 defines a point. A
    group lists the keys it may have: `id`, `members`, `shape` (`rectangle`), `stroke`,
    `stroke-width`, `fill`. Revealing a group reveals its members and its frame, and the frame
    is never drawn while all its members are hidden. A pan, and a zoom, go to where the target
    is when they end, which keeps seek and reverse exact. A pan that can do nothing is a
    warning. Groups are flat; an appearance may belong to several; a member listed twice is
    an error; a frame crossfades and never morphs. Pan stays: the roadmap names it, and a zoom
    keeps the scale only by accident. It is built next, from its fixtures.
*   **The six questions of design 3.** (1) Contract 4 is right, with one key, `source`, for
    every view backed by a file, and `scenes` required in a story. (2) `=` marks an
    expression; an element of a list that starts with `=` and opens a parenthesis it does not
    close gets a message that says to quote it. (3) What a story reveals starts hidden, and
    design 6 extends it to groups. (4) A hexadecimal color stays quoted, with no second form;
    a plain name that is not a token of the theme becomes an error that suggests `"#fff"`.
    (5) The messages stand, with the two below corrected. (6) The limits stand, with the
    limit of 100 diagnostics added.
*   **The fixtures.** The shape of a document is right. Fixture 22's message offers the same
    value twice and becomes "`800ms` for milliseconds, `800s` for seconds"; fixture 07's
    comment about YAML 1.1 is corrected; a fixture is added for a lone leading `---`, for an
    expression split by a comma, and for an unknown color token; fixture 24 gains scenes.
*   **"Stage".** The compiler's sense becomes "pass" (the parse pass, the schema pass),
    because the runtime's `Stage` is an exported type with about 920 uses and the compiler's
    sense lives in prose and one field of `codes.json`. "Phase" is not used: the roadmap has
    phases.

These changes of the language are built on branches of their own, each from its fixture.

### The reviews of Phase 0

*   **The license review: accepted with corrections.** The sources confirm the draft's
    findings. The corrections: PlantUML's repository is under GPL-3.0, and the MIT build is
    the artifact `net.sourceforge.plantuml:plantuml-mit`; ELK.js declares
    `EPL-2.0 OR GPL-3.0-or-later`, and the product elects EPL-2.0; Graphviz is EPL-2.0; the
    installed D3 modules, MathJax's dependencies and the exceptions of
    `tools/check_npm_licenses.py` are recorded; bpmn-js, a custom license that restricts
    modification, is not allowed for bundling; Lightweight Charts stays postponed; Draw.io's
    restriction covers drawings made with its icons as reference, so no agent draws the asset
    bank from them; a font used unmodified may be under the SIL Open Font License 1.1 or the
    GUST Font License, with its notice carried. The font of MathJax declares Apache-2.0 and
    comes from New Computer Modern under the GUST Font License; it stays out of the offline
    file of a story until that is confirmed with MathJax.
*   **The threat model: accepted with changes.** Every defense marked built holds in the
    code. The page gains rows for the offline showroom, for the build that runs `cargo` from
    the plugin of Vite, for engine inputs (SVG, image, TeX) that only code reaches today, and
    for continuous integration, and names the gaps the review confirmed, each with its fix
    as work: the renderer's check of an image address, actions pinned by tag, a
    `document.lcl` link followed by the plugin, plan JSON not escaped in the showroom, the
    write race of `build` and `fmt`, the development server's other routes, and the missing
    `base-uri` and `form-action` on the pages of the player.
*   **The usability sessions.** They run after release 0.1.0 and before milestone 2 opens,
    because the studio's interface is built on their answers. The parts of milestone 2 that
    no person sees may start before them: transactions, undo and redo, autosave, automatic
    layout, the editor core of record 5, and Kubernetes Internals written in text. The home,
    templates, the storyboard, the inspector and the asset drawer wait for them.

### What comes next

*   **Release 0.1.0** closes milestone 1 once design 6 is built. Cutting it is the owner's.
*   **Milestone 2 follows, as planned.** It retires the most expensive unknowns: whether one
    person with agents can build a usable editor on the product's own scene graph, whether
    drags hold their budget on ordinary hardware, and whether people understand the studio.
    Milestone 5 has deterministic frames that suit agents, and pulling it forward would add a
    timeline vocabulary to the language before an editor exists and justify the engine's
    dependencies after the fact. Inside milestone 2, design 7's first question is answered on
    paper, and expressions (build step 9) are built when Kubernetes Internals first needs a
    binding.

## What it changed

| Page | The change |
|---|---|
| Decision records 1, 2, 3, 4, 5, 7, 11, 12 and 13 | Accepted, with the changes above |
| [Decision record 9](../../architecture/decisions/0009-the-product-is-open-source-under-the-mit-license.md) | Amended: the rule for fonts |
| [Design 6](../../architecture/designs/06-groups-and-pan.md) | Approved with changes |
| [Design 3](../../architecture/designs/03-the-lcl-subset-of-yaml-and-the-language-fixtures.md) | Its questions answered |
| [The license review draft](../../verification/2026-12-11-the-license-review-draft.md) | What followed: the corrections |
| [The threat model](../../architecture/threat-model.md) | The new rows and the gaps |
| [The architecture](../../architecture/architecture.md) | The dependency table |
| [The roadmap](../roadmap.md) and [the risks](../risks.md) | The state, the work that follows, and the order |
