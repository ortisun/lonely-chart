---
title: "The roadmap"
type: plan
area: project
date: 2026-12-10
summary: "The order of building lonely-chart: five phases, the milestones of each with the criteria that close them, and what is postponed or refused."
---

# The roadmap

The work is ordered in five phases. Each milestone ends with a story that plays, and the
criteria on this page say when a milestone is closed. One person builds the product with
agents ([the owner's answers](briefs/2026-12-10-the-owner-answers-on-the-license-and-the-builder.md)). The page has no dates yet: the first ones are set
when Phase 0 shows how long a build step takes from its fixture to its merge.

## The state

| Phase | Milestone | Ends with | State |
|---|---|---|---|
| 0. Proofs | Spikes, license review, threat model, prototype, repository skeleton | Decisions 2 and 3 accepted or changed, budgets measured | Nearly closed: every item has been run, and on 2026-12-11 the owner delegated its decisions ([the brief](briefs/2026-12-11-the-owner-delegates-the-pending-decisions.md)). Decision records 2 and 3 are accepted, the fixtures and the six questions of design 3 reviewed, the license review read again at its sources and accepted with corrections, and the threat model accepted with changes. 200 bindings a frame are measured at a median of 0.44 ms at the cost limit, under the budget of 2 ms ([the note](../verification/2026-12-12-two-hundred-bindings-a-frame.md)), and no asset from outside is used yet, so no asset source needs a review. Open: the five usability sessions, run by people after release 0.1.0 and before milestone 2 opens |
| 1. The language, the player, the studio | 1. A story plays from text | OSI Model, release 0.1.0 | Started: the compiler, `validate`, `fmt`, `build` and `serve` are built, and the OSI Model is written and builds into its plan ([`examples/golden/osi-model/`](https://github.com/ortisun/lonely-chart/tree/develop/examples/golden/osi-model)); the plan is written as JSON in the form of [decision record 10](../architecture/decisions/0010-the-compiled-plan-is-versioned-json-generated-from-the-rust-types.md); the player plays it in a browser from the repository, with the list of scenes, pause, seek, speed, reverse, choices, reduced motion and the outline ([Play a story](../guide/player/play-a-story.md)); `build --html` writes the offline file, one page that plays with no network ([Share a story as one file](../guide/player/share-a-story-as-one-file.md)); `serve` plays the documents of a folder as they are written ([Preview a folder with serve](../guide/player/preview-a-folder-with-serve.md)); the compiler runs in the browser with the native answer on every fixture ([Compile in the browser](../guide/language/compile-in-the-browser.md)); imports of libraries are resolved, and the OSI Model takes its packet from the `networking` library of `libraries/components/`, which `make content` checks ([Use a component from a library](../guide/language/use-a-library.md)); the player draws in the dark theme when the system asks for it ([Play a story](../guide/player/play-a-story.md#see-it-in-light-or-dark)); the asset sets `shapes` and `annotations` exist under `libraries/assets/`, checked by `make assets` ([Add an asset to a set](../guide/libraries/add-an-asset.md)); the canvas is navigable with the arrow keys ([Play a story](../guide/player/play-a-story.md#move-around-the-canvas-with-the-keyboard)); a plan dropped on the page plays ([Play a story](../guide/player/play-a-story.md#open-a-plan)); a viewer explores an entity and returns to the moment left ([Play a story](../guide/player/play-a-story.md#explore-an-entity)). a group takes several appearances as one and may draw a frame, and `pan` follows a target at the camera's scale; the OSI Model frames each host's stack and follows the bits across the cable ([Build a plan](../guide/language/build-a-plan.md#group-appearances-and-follow-them-with-the-camera), [design 6](../architecture/designs/06-groups-and-pan.md)). Release 0.1.0, which the owner cuts, ends the milestone |
| | 2. A story is edited on the canvas | Kubernetes Internals | Not opened: it opens after the usability sessions. Kubernetes Internals is written in text ahead of it, as the brief of 2026-12-11 allows, with the library `kubernetes` ([`examples/golden/kubernetes-internals/`](https://github.com/ortisun/lonely-chart/tree/develop/examples/golden/kubernetes-internals)): drill-down from the cluster to a Pod in three morphs, the control loop, scheduling, and a branch each for a crashed container and a lost node that return to one checkpoint |
| | 3. Diagrams come in, packages go out | Both stories with imported diagrams, as packages | Started on 2026-12-12, open together with milestone 2 ([the brief](briefs/2026-12-12-the-owner-asks-to-build-everything.md)): the didactic pass of the compiler reports what a story teaches badly, and the first scene of Kubernetes Internals is split after it ([Check a document](../guide/language/check-a-document.md#check-what-a-story-teaches), [design 20](../architecture/designs/20-the-didactic-pass.md)) |
| 2. From a repository to a story | 4. A story is generated and stays true | Payment Lifecycle | Started on 2026-12-12, when milestone 3 closed on its side ([design 26](../architecture/designs/26-from-a-repository-to-a-story.md)): the sample repository runs and tests itself, with two traps planted for the analyzers, a story cites the evidence behind its claims, checked by the compiler and carried in the plan ([Cite the evidence behind a story](../guide/language/cite-evidence.md)), `discover` reads the sample into such a story ([Discover a repository](../guide/repository/discover-a-repository.md)), and the player lists what an entity rests on, with a link to the line ([Read what a claim rests on](../guide/player/play-a-story.md#read-what-a-claim-rests-on)) |
| 3. Domains | 5. Mathematics | Essence of Derivatives | Not started as a milestone. Its drawing and motion are built ahead of it, at the owner's request: the animation engine records timelines of shapes, plots, formulas typeset by MathJax and solids, after Manim, played by the page of timelines ([Animate with a timeline](../guide/engine/animate-with-a-timeline.md), [decision record 13](../architecture/decisions/0013-one-engine-records-timelines-after-manim-in-the-runtime.md)). The language does not hold a timeline yet |
| | 6. Markets | Market Structure and Trading | Not started |
| | 7. More notations and tools | BPMN, Excalidraw, Draw.io, documentation mode, video export | Its drawings opened on 2026-12-13, ahead of the rest, at the owner's request ([the brief](briefs/2026-12-13-the-owner-asks-for-drawings-with-hooks.md)): [design 30](../architecture/designs/30-drawings-with-hooks.md) plans Excalidraw, Draw.io and BPMN files as views, with tags that open hooks. Draw.io, Excalidraw and BPMN views are built ([Draw.io](../guide/language/draw-a-view-from-a-drawio-file.md), [Excalidraw](../guide/language/draw-a-view-from-an-excalidraw-file.md), [BPMN](../guide/language/draw-a-view-from-a-bpmn-file.md)), and the hooks a story opens beside a drawing, a view or a picture, or dives into ([Open a hook of a drawing](../guide/language/open-a-hook-of-a-drawing.md)); hooks opened by hand are not |
| 4. Teams | 8. A shared server | Collaboration, permissions, registries, traces | Not started |

The planning pages exist: [the product](../overview/product.md),
[the architecture](../architecture/architecture.md), [the monorepo](../architecture/monorepo.md),
[design 1](../architecture/designs/01-the-lonely-chart-language.md),
[design 2](../architecture/designs/02-the-studio-and-the-player.md) and
[the risks](risks.md).

## How the work is done

The owner is the only person on the project and works with agents. Agents can write in
parallel, and one person reviews, so the owner's attention is the scarce resource and the
work is arranged around it.

*   **One milestone is open at a time,** with one exception the owner made on 2026-12-12:
    milestones 2 and 3 are open together, one agent on each, so that the whole roadmap is
    built without stopping ([the brief](briefs/2026-12-12-the-owner-asks-to-build-everything.md)). Inside a
    milestone, agents work at the same time on parts whose files do not overlap, each on its
    own feature branch. The scopes of [the development guide](../contributing/development.md)
    are those parts.
*   **A build step starts with its fixture or its test.** The fixture says what done means
    before the code exists. The owner reviews the fixture, and continuous integration judges
    the code against it.
*   **The owner decides and looks.** The owner accepts decision records, approves the shape
    of the language, and watches each golden presentation play. An agent does not accept a
    proposed decision record, merge into `main`, or cut a release.
*   **A change has its own branch and worktree.** Every feature or correction starts on a
    new branch from `develop`, checked out in a new worktree `../lc-<subject>`, so that
    agents working at once never share a checkout
    ([the owner's rule](briefs/2026-12-12-the-owner-asks-for-a-worktree-per-branch.md)).
*   **An agent integrates its own feature.** When its work passes `make check`, the agent
    merges its `feature/*` branch into `develop` with a merge commit, then removes its
    worktree and deletes the branch, as Gitflow finishes a feature
    ([the owner's instruction](briefs/2026-12-11-the-owner-lets-agents-merge-into-develop.md)).
    A pull request is used once the branch is on GitHub.
*   **A change brings its documents.** A feature or a correction is done when the pages
    that [the documentation standard](../contributing/documentation-standard.md#what-a-change-documents)
    asks for are written, with examples that were run, and `make check` refuses a branch
    whose features change no page
    ([the owner's rule](briefs/2026-12-11-the-owner-asks-for-rich-documentation.md)).
*   **What needs people is scheduled by name.** Usability sessions, the judgment of a visual
    baseline, and the reading of a license at its source are tasks of the owner, and a
    milestone does not close on an agent's word for them.
*   **Phase 4 is not planned in detail.** A shared server for teams is specified when the
    product has users who ask for it.

## What closes any milestone

These hold for every milestone from 1 onward, in addition to its own criteria.

*   Its golden presentation plays from the first scene to the last and back, in continuous
    integration, with the same frame at every checkpoint on every run
    ([the golden playthrough](../architecture/runtime-and-player.md#the-golden-playthrough)
    checks it for every presentation of `examples/golden/`, and
    [the browser playthrough](../architecture/runtime-and-player.md#the-browser-playthrough)
    plays the OSI Model in Google Chrome).
*   Every earlier golden presentation still plays.
*   The round-trip, determinism and hostile-input tests of
    [design 1](../architecture/designs/01-the-lonely-chart-language.md) pass (the fuzzer
    of [the compiler's rules](../architecture/compiler.md#the-rules) is the hostile-input
    test).
*   The accessibility checks pass on the surfaces the milestone touched
    ([the accessibility checks](../architecture/runtime-and-player.md#the-accessibility-checks)
    judge the player's page in every run; a screen reader pass is the owner's).
*   No control is visible that does nothing, and no page describes as built what is not.
*   The guide and reference pages for what was built are written
    ([the documentation standard](../contributing/documentation-standard.md)).

## Phase 0: proofs

Phase 0 answers the questions that Phase 1 would be expensive to get wrong. Each item ends in
a verification note, and a spike's code is thrown away or promoted on purpose.

| Item | The question | Closed when |
|---|---|---|
| Repository skeleton | Can the owner or an agent build and check everything with one command? | Built on 2026-12-10: the Cargo workspace, `make check`, continuous integration, the commit message check, the check of dependency licenses and the branches of [the development guide](../contributing/development.md). On 2026-12-11: the release tool and the changelog ([the release guide](../operations/release.md)). The pnpm workspace is created with the first TypeScript package, because a workspace with no package checks nothing |
| Language fixtures | Is the shape of a document right? | 30 fixtures, valid and invalid, reviewed by the owner. Written on 2026-12-11 with [design 3](../architecture/designs/03-the-lcl-subset-of-yaml-and-the-language-fixtures.md), and checked by `make fixtures`. Reviewed on 2026-12-11 by the owner's delegation, with the six questions answered: the shape is right, and two messages, one comment and three new fixtures follow ([the brief](briefs/2026-12-11-the-owner-delegates-the-pending-decisions.md)) |
| Parser spike | Does a lossless parser for the YAML subset need to be written? | Comments and layout survive an edit on the fixtures, with the project's parser or an existing crate. [Decision record 3](../architecture/decisions/0003-lcl-is-a-strict-subset-of-yaml.md) accepted or changed. Run on 2026-12-11 ([the note](../verification/2026-12-11-the-parser-spike.md)): the project's parser in `crates/lcl` passes, and yaml-edit gives none of the subset's diagnostics. Record 3 was accepted on 2026-12-11 by the owner's delegation |
| WebAssembly spike | Is one compiler in the browser fast and small enough? | Size, start time, the time of a transaction at 1,000 objects and of 200 bindings a frame are measured. [Decision record 2](../architecture/decisions/0002-one-compiler-in-rust-for-native-and-browser.md) accepted or changed. Run in part on 2026-12-11 ([the note](../verification/2026-12-11-the-webassembly-spike.md)): the compiler builds unchanged, is 99 kilobytes with gzip, starts in 0.3 ms, compiles 1,000 entities in 5.1 ms in V8, and gives the native output on all 30 fixtures. A transaction that drags one appearance at 1,000 entities takes a median of 11.0 to 12.0 ms in V8, under the budget of 16 ms, and once warm none on a quiet machine passed 16 ms in 10,000; the slow drags first seen after a series of compilations come from other work on the machine, not from V8 warming or memory ([transactions](../verification/2026-12-11-transactions.md), [the slow drags](../verification/2026-12-11-the-slow-drags.md)). 200 bindings a frame take a median of 0.44 ms at the cost limit ([the note](../verification/2026-12-12-two-hundred-bindings-a-frame.md)) |
| Renderer spike | Can SVG carry the canvas? | A scene of 2,000 nodes pans and zooms, two scenes morph by identifier, and a seek gives the same frame twice. The frame rate is measured. Run on 2026-12-11 in Chrome ([the note](../verification/2026-12-11-the-renderer-spike.md)): a seek gives the same frame; 2,000 labeled nodes pan at 24 to 36 frames a second, and at 93 to 104 when labels have a level of detail and are culled to the view; a morph of all 2,000 reaches 56 when each node moves by one transform. A mid-range laptop remains to be measured |
| Mermaid spike | Can nodes and messages of a rendered Mermaid diagram be addressed reliably? | A flowchart and a sequence diagram are ingested with identifiers that survive a re-render under a pinned version. Run on 2026-12-11 with Mermaid 12.4.1 in Chrome ([the note](../verification/2026-12-11-the-mermaid-spike.md)): nodes, edges, edge labels and participants carry their names from the source and keep them on every render and after an edit; a message carries only its position, so an adapter names it by sender, receiver and rank; two edges whose names join to one identifier stop Mermaid from rendering. Mermaid is 1.66 megabytes with gzip |
| Math spike | Can the terms of an equation be addressed and moved? | One derivation step animates with matched terms from a tree to MathJax output. Run on 2026-12-11 with MathJax 4.1.3 in Chrome ([the note](../verification/2026-12-11-the-math-spike.md)): the tree names each term with `\cssId`, MathJax keeps the name on the term, and both terms of d/dx (x² + 3x) = 2x + 3 land exactly on their matches, with no network |
| License review | Which dependencies and asset sources may the product use? | Every row of the dependency table has its license read at the source and judged by the policy of [decision record 9](../architecture/decisions/0009-the-product-is-open-source-under-the-mit-license.md). Drafted on 2026-12-11 by an agent ([the draft](../verification/2026-12-11-the-license-review-draft.md)): 44 license files read, two corrections to the table and four sets of terms written into the plan. Read again at the sources on 2026-12-11 by the owner's delegation and accepted with nine corrections, and decision record 9 gained a rule for fonts ([the brief](briefs/2026-12-11-the-owner-delegates-the-pending-decisions.md)). No asset from outside is used yet |
| Threat model | What can a hostile document, package, diagram, repository or prompt do? | A page that lists the assets, the entry points and the defense of each. Written on 2026-12-11 ([the threat model](../architecture/threat-model.md)): twelve entry points, five with a defense built today, three of those in part. Writing it found three defects of the command line, corrected with tests. Accepted with changes on 2026-12-11 by the owner's delegation, after a security review found four entry points to add and the gaps to fix ([the brief](briefs/2026-12-11-the-owner-delegates-the-pending-decisions.md)) |
| Prototype and sessions | Do people understand the studio and the player? | A clickable prototype tested with five people, and the findings recorded. The prototype is built on 2026-12-11 and its tasks walked through by an agent ([the note](../verification/2026-12-11-the-prototype-for-the-sessions.md)); the sessions are the owner's, on the built studio since 2026-12-12, by [Run the usability sessions](../operations/run-the-usability-sessions.md) |

## Phase 1: the language, the player, the studio

### Milestone 1: a story plays from text

A person writes the OSI Model story in a text editor, validates it and plays it in a browser.

*   `lonely-chart validate`, `fmt`, `build` and `serve` work on a project folder.
*   The compiler runs natively and in the browser and gives the same output.
*   The player shows native shapes, text, connectors and groups, with reveal, fade, move,
    zoom, pan, spotlight and morph, and with chapters, pause, seek, speed and reverse.
*   A packet component gains a header at each layer on the way down and loses it on the way
    up, driven by its declared states.
*   The story separates the conceptual OSI layers from what TCP/IP implements.
*   Reduced motion and the scene outline work.
*   `build` writes one offline HTML file that plays without a network.
*   The first asset sets, the `shapes`, `annotations` and `networking` libraries and the
    light and dark themes exist under `libraries/`, each passing the content check.
*   Release 0.1.0.

The work left before release 0.1.0, decided on 2026-12-11
([the brief](briefs/2026-12-11-the-owner-delegates-the-pending-decisions.md)), each on its own
branch from its fixture or test:

1.  Groups and pan, by [design 6](../architecture/designs/06-groups-and-pan.md) and its
    section 8. Done on 2026-12-11: a group of appearances with its frame, `pan`, five
    diagnostics with their fixtures, a zoom and a pan that go to where their targets are
    when they end, and the OSI Model using both.
2.  The corrections of the language. Done on 2026-12-11: fixture 22's message and fixture
    07's comment are corrected, fixtures 41 to 43 cover a marker before the document, a
    color that is not of the theme and an expression split by a comma, a story requires
    `scenes`, every view backed by a file names it with `source`, and the twelve color words
    of the theme are drawn in its colors.
3.  The compiler's "stage" renamed "pass". Done on 2026-12-11: `lcl::PASSES`, the field
    `pass` of `codes.json`, the rows of the diagnostics, the glossary and the living pages;
    the records keep the word of their day.
4.  The gaps of [the threat model](../architecture/threat-model.md). Done on 2026-12-11:
    every new image address is checked by the engine and the renderer, TeX refuses `\href`,
    `\style` and `\cssId`, the scripts of both offline files escape `<!--` and `<script`,
    a `document.lcl` link is refused, `build` and `fmt` write by rename, the development
    server answers no other origin, the pages set `base-uri` and `form-action`, and actions
    are pinned by commit, checked by `make actions`.

The XML spelling, decided by the owner on 2026-12-12
([decision record 39](../architecture/decisions/0039-xml-is-the-primary-syntax-of-lcl-and-its-xsd-the-normative-contract.md)), is built: a document is written in XML, the primary spelling,
named `.lcl.xml` and checked by the XSD `packages/contracts/lcl-1.0.xsd`, or in the subset of
YAML, also accepted; `validate`, `fmt`, `build`, `serve`, the studio and the browser module
take both; `convert --to xml|yaml` writes one from the other; the golden presentations and
the templates of the studio are in XML; the inspector of the studio shows and takes each
value in the document's own spelling, `760, 490` in XML and `[760, 490]` in YAML, and edits
a key that holds parts, such as the actions of a scene, item by item or as its element
([Change properties in the inspector](../guide/studio/change-properties-in-the-inspector.md#values-in-xml-and-in-yaml)) ([Write a document in XML](../guide/language/write-a-document-in-xml.md),
[the XML spelling](../reference/xml.md)). What remains of it:

The files of LCL beyond the document were moved on 2026-12-12 ([decision record 43](../architecture/decisions/0043-every-file-of-lcl-is-written-in-xml-and-checked-by-a-generated-xsd.md)): the
official libraries (`library.lcl.xml`, at 0.1.1), a library of the author's own, the
references of the diagram gallery, the generated layers and what `discover` writes are in
XML and validated by `make xml`; a bundle keeps each file under the name of its spelling; a
folder that holds a library or a layer in both spellings is refused. The manifests of the
asset sets followed on 2026-12-13 ([decision record 45](../architecture/decisions/0045-the-manifest-of-an-asset-set-is-xml-checked-by-an-xsd-of-its-own.md)): each is `manifest.xml`, checked by its own XSD,
`packages/contracts/asset-manifest-1.0.xsd`, which `make xml` validates every manifest with;
the compiler, `make assets`, the importers, the showroom and the bundles of asset sets read it
([the manifest of an asset set](../reference/asset-manifest.md)). YAML is still read
everywhere. What remains of it:

*   The language fixtures are in XML since 2026-12-13, but the 13 whose subject is YAML:
    fixture 02, of the layout of a file of YAML, with its twin of XML, fixture 07, of scalars
    typed by their field, and 11 invalid fixtures whose error is one of YAML. The
    test `xml` writes every other fixture in YAML and checks the same plan, so the reader of
    YAML still reads them all ([the note](../verification/2026-12-13-the-fixtures-in-xml.md)).
    The libraries and layers that fixtures 48 to 50, 92, 94 and 95 read stay in YAML, and many
    examples of the guides and of the reference of diagnostics are still written in YAML.
    A long run of the fuzzer, `make fuzz`, can fail on fixture 43: a mutant in a list on one
    line gives `LCL-S006` once formatted instead of `LCL-S015`, a fault of the formatter of
    YAML.
*   `discover --regenerate` rewrites a layer of YAML in YAML; it does not offer to convert it.
*   The address on GitHub that a new document names for its XSD answers 404 until the
    repository is public and a release puts the XSD on `main`. LemMinX 0.40.1, the server
    of the Red Hat extension, validates and completes a document that names the XSD by a
    relative path, or any document once its files are associated with the XSD; Visual
    Studio Code itself and IntelliJ were not run
    ([the note](../verification/2026-12-12-editor-checks-from-the-xsd.md)).

After the release come the five usability sessions, then milestone 2. The parts of milestone
2 that no person sees may start before the sessions end.

### Milestone 2: a story is edited on the canvas

A person who has not seen LCL makes and changes a story in the studio.

The owner asked on 2026-12-12 to build the studio without waiting for the usability
sessions; the sessions are run on the built studio, and their findings enter as corrections
([the brief](briefs/2026-12-12-the-owner-asks-to-build-everything.md)).

*   The editor does the list of decision 3 of
    [design 2](../architecture/designs/02-the-studio-and-the-player.md). Select, multiple
    selection, move, resize, rotate, delete, duplicate, copy and paste, group, connect and edit text are built on 2026-12-12: a click, Shift, Tab and the
    arrows on the canvas, a drag that writes the `at` of each box as one step of undo, eight
    handles that write its `size`, a round handle that writes its `rotate`, Delete, which removes appearances and the
    connectors that join them unless the document would break, and Ctrl C, X, V and D,
    which copy boxes as new entities or into another view and reveal them, and Ctrl G and
    Ctrl Shift G, which group and ungroup as design 6 draws groups, and four ports and the key
    A, which connect two boxes with a relation and its connector, and a field over a box that
    edits its words, after the spike of risk 18, and a drag that snaps to the edges, centers
    and equal gaps of the other boxes or to the grid of 20 units, with guides, and Alt with a
    letter, which aligns the boxes selected, and Alt Shift, which spaces them evenly, and
    pan and zoom, which finish the canvas tools of design 10, step 7
    ([Add, select, move, resize, turn, delete, copy, connect and type on the canvas](../guide/studio/select-and-move-on-the-canvas.md)).
    After five usability sessions on 2026-12-13, a drag over the empty canvas selects by
    area, a box the moment does not show yet is drawn faint and selected, Delete changes the
    groups and actions that named what goes, any two boxes connect by an elbow, and a
    connector takes its `line`, `head` and `tail` from the inspector
    ([the note](../verification/2026-12-13-usability-of-the-canvas.md)).
*   The inspector, the storyboard, the asset drawer and the command palette work. The design
    system they are made of is built on 2026-12-12: twelve controls on React Aria Components,
    read from the tokens of both themes, each shown in every state in the showroom
    ([the design system](../architecture/design-system.md)). The inspector is built on
    2026-12-12, step 8 of design 10: it shows what the compiler's `describe` gives for what
    is selected or for the scene, the basic keys first and the others under "Advanced", and
    each field's edit is one step of undo
    ([Change properties in the inspector](../guide/studio/change-properties-in-the-inspector.md)).
    The storyboard's first part is built on 2026-12-12, step 9 of design 10: the scenes of a
    story as cards under the canvas, each with its view, steps, length and problems, the card
    chosen being the scene the canvas and the inspector show, and Space, the arrows and Space
    moving a scene as one step of undo. With nothing selected, the inspector's "In this
    scene" lists the actions of the scene, and the canvas shows the moment after the one
    chosen, where a drag of a box that a `move` places changes that move's `to`, and buttons add an action at that moment, for the scene or
    the box selected. A story with a choice shows each other way of it as a lane under the
    scene that offers it, and "Add a choice" adds a scene in a new lane. A document places
    a drawing of an imported asset set with `asset` ([decision record 35](../architecture/decisions/0035-a-document-places-an-asset-of-an-imported-set.md));
    the asset drawer, opened from the top bar, finds them by a word and places one with a
    press or a drag, writing the import, the box and its reveal in one step of undo; the
    compiler in the page holds no drawing, and receives each set a document imports from
    `serve` ([decision record 42](../architecture/decisions/0042-asset-sets-reach-the-browser-as-bundles-loaded-on-demand.md))
    ([Tell the story in the storyboard](../guide/studio/tell-the-story-in-the-storyboard.md),
    [Place an asset from the drawer](../guide/studio/place-an-asset-from-the-drawer.md)).
    The home page starts a story from four templates, a blank canvas, a flow, layers with a
    zoom and a process with a choice that returns, and lists the documents of the folder
    ([Start a story from the home page](../guide/studio/start-a-story-from-the-home-page.md));
    the tools over the canvas, Selection, Box, Arrow and Text, and **Add a scene** draw a
    story on a blank canvas, whose first steps, a checklist that ticks itself, say what to do
    next; the words of a box stand where `text-align` and `vertical-align` say.
*   The code editor and the canvas follow each other, and a diagnostic shows in both. The
    first step of [design 10](../architecture/designs/10-the-studio.md#4-build-steps) is built
    on 2026-12-12: the compiler in WebAssembly keeps a document open as a session that takes
    transactions in units of UTF-16, accepts typing that does not parse, answers where a path
    is written and which path holds a place, and gives each diagnostic its path
    ([the note](../verification/2026-12-12-the-session-of-the-compiler-in-webassembly.md)).
    The shell of the studio is built on 2026-12-12: `serve` carries it, and it opens a
    document, draws its first scene, counts its problems and follows the file
    ([Open a document in the studio](../guide/studio/open-a-document-in-the-studio.md)). The
    code editor is built on 2026-12-12: the studio shows the code beside the canvas, the
    diagnostics underlined where they are, and the code writes into the one history
    ([Edit a document in code](../guide/studio/edit-a-document-in-code.md)), and the code and
    the canvas show one selection, the canvas outlining what the cursor of the code is in
    and the code selecting the text of what is clicked on the canvas
    ([the note](../verification/2026-12-12-the-selection-in-the-studio.md)).
*   The studio takes what has proven good in Excalidraw, draw.io and the BPMN modelers, in
    eight waves, each a branch
    ([the brief](briefs/2026-12-13-the-owner-asks-for-the-best-of-the-drawing-tools.md)): the
    tools over the canvas, built on 2026-12-13; (1) the style panel, built on 2026-12-14 with
    the main menu, curved arrows, fourteen arrowheads, the pale fills and the layers
    ([the note](../verification/2026-12-14-the-style-panel-and-the-main-menu.md)), then, at the owner's request
    ([the brief](briefs/2026-12-14-the-owner-asks-for-the-style-menu-of-excalidraw.md)), the color picker of
    Excalidraw with five shades of each hue, the edges and the opacity, built on 2026-12-15
    ([the note](../verification/2026-12-15-the-color-picker-of-the-style-panel.md)), and the fill of hatching, the
    sloppiness of a line and the family of the font, built the same day
    ([the note](../verification/2026-12-15-the-drawn-look.md)); (2) a pad beside a box,
    arrows on the ports that add a connected copy, and a menu on the right button, built on
    2026-12-14 with Ctrl A ([the note](../verification/2026-12-14-making-from-what-is-selected.md)); (3) the hand, a lock,
    the eraser, straight lines and lines drawn by hand, the diamond and the ellipse, a copy
    with Alt and a move on one axis with Shift, built on 2026-12-14 with the shape `diamond`
    and the `points` of a line in the language
    ([the note](../verification/2026-12-14-the-tools-of-drawing.md)); (4) arrows bound to their boxes, with labels,
    bends and fixed points, built on 2026-12-14 with the keys `via`, `from-side` and
    `to-side`, ends dragged to another box, and an elbow that goes around the boxes in its
    way ([the note](../verification/2026-12-14-the-route-of-a-connector.md)), and pulled from
    24 pixels by the box they come near since 2026-12-15, when a connector dropped on the empty
    canvas and Ctrl with an arrow began to add a connected box
    ([the note](../verification/2026-12-15-the-magnet-of-a-connector.md)); (5) zoom and undo in a corner, a minimap, find, the keys and the
    command palette, built on 2026-12-14 with **Search** in the top bar and **Keys** in the
    main menu ([the note](../verification/2026-12-14-finding-the-way.md)); (6) containers, lanes, locks, layers and a space tool,
    built on 2026-12-15 with a group that writes its place and size and the key `locked` in
    the language ([the note](../verification/2026-12-15-structure-on-the-canvas.md)); (7) a library and
    a shape replaced in place, built on 2026-12-15 with the library kept in the browser and
    placed from the asset drawer
    ([the note](../verification/2026-12-15-a-library-and-a-replaced-shape.md)); (8) export of a selection, a mode to view and a mode without
    panels, built on 2026-12-15 with the dialog **Export image**
    ([the note](../verification/2026-12-15-out-of-the-studio.md)).
*   Undo and redo cover every edit. The editor's core is built on 2026-12-12, with one history
    for the code, the canvas, the inspector, the storyboard and the disk, tested by random
    histories undone to the first bytes ([the editor's core](../architecture/editor.md)).
    Autosave writes the project folder and keeps comments. `serve` saves a document for the
    studio since 2026-12-12, byte for byte and through a refusal for each unsafe request
    ([the note](../verification/2026-12-12-the-write-of-serve.md)), and the studio saves
    what is typed one second after the last key, never over a change on disk it did not see
    ([the note](../verification/2026-12-12-the-code-editor-of-the-studio.md)). Every
    presentation edits its own source since 2026-12-12: the player of `serve` and the
    offline file show the text beside the stage, compile it as it is typed, keep the story at
    its moment, and save it to the folder or to a new copy of the file
    ([Edit a presentation](../guide/player/edit-a-presentation.md)).
*   Automatic layout arranges a graph the author did not position. Its first two steps are
    built on 2026-12-12: the compiler places the boxes of a canvas view that write no `at`, in
    the direction its `layout` names, and routes their connectors around the boxes between
    ([decision record 14](../architecture/decisions/0014-automatic-layout-runs-in-the-compiler.md)).
    The layout of groups is not built
    ([design 8](../architecture/designs/08-automatic-layout.md#4-build-steps)).
*   Kubernetes Internals plays: drill-down from the cluster to a Pod, the control loop,
    scheduling, a Pod that fails and recovers, with a branch for the failure and a return to
    the checkpoint.
*   The same story was built once on the canvas and once in text, and both compile to the
    same plan. Done on 2026-12-12 with How tea is made, by a test in continuous integration
    and by `lonely-chart build` on the two files, whose plans are equal byte for byte
    ([the note](../verification/2026-12-12-the-same-story-twice.md)).
*   The usability sessions of [design 2](../architecture/designs/02-the-studio-and-the-player.md)
    are run and recorded.

### Milestone 3: diagrams come in, packages go out

*   A Mermaid flowchart and a sequence diagram are views of a story, with entities bound to
    their nodes and messages, and transitions between them and native views. Built on
    2026-12-12: the compiler reads the file with its own subset reader and writes the drawing
    into the plan, and the Kubernetes golden presentation morphs a Pod into a flowchart and
    crossfades into a sequence diagram ([design 23](../architecture/designs/23-mermaid-views.md),
    [decision record 29](../architecture/decisions/0029-a-mermaid-file-is-read-by-a-subset-reader-in-the-compiler.md)).
*   A Mermaid source with a callback or unsafe markup is sanitized, with a diagnostic. Built
    on 2026-12-12: what would run, link or style is dropped with `LCL-R038`, a tag in a label
    is shown as text with `LCL-R039`, and the rest outside the allowlist is an error, with a
    fixture for each code ([the note](../verification/2026-12-12-mermaid-views.md)).
*   A story exports to a bundle and imports on another machine with nothing missing. A
    library exports and imports the same way. Built on 2026-12-12 for a story:
    `build --package` writes a `.lcpkg`, which `validate` and `build` check and `unpack`
    writes into a new folder ([design 21](../architecture/designs/21-bundles.md),
    [decision record 27](../architecture/decisions/0027-a-bundle-is-a-strict-zip-checked-whole-before-use.md)).
    A library of the author's own was built the same day: it lives in the story's folder at
    `libraries/<owner>/<name>/library.lcl.xml`, or `library.lcl` in YAML, a story's bundle carries it, `build --package`
    on it writes the bundle of the library, and `unpack` writes that bundle into another
    story's folder. The studio's home page opens a story's bundle into a new folder, with a
    report of what came in, since 2026-12-12
    ([the note](../verification/2026-12-12-a-bundle-opened-in-the-studio.md)) ([decision record 31](../architecture/decisions/0031-a-library-of-the-authors-own-lives-in-the-storys-folder.md),
    [the guide](../guide/libraries/make-and-share-a-library.md)).
*   Hostile bundles are refused: a path that leaves the archive, an oversized expansion, a
    wrong checksum, a script inside an SVG. Built on 2026-12-12, with the codes `LCL-R020`
    to `LCL-R032` and more than 70 hostile archives in the tests
    ([the note](../verification/2026-12-12-bundles.md)).
*   An `.excalidrawlib` file imports as an asset set. Built on 2026-12-12 as a maintainer
    tool, `tools/import_excalidrawlib.py`, that writes a new set drawn clean in the theme's
    color, with a README that says what changed in each item; `lonely-chart/infrastructure`
    is its first set ([design 24](../architecture/designs/24-excalidraw-libraries.md),
    [decision record 30](../architecture/decisions/0030-an-excalidraw-library-is-imported-by-a-maintainer-tool.md)).
    A document places its drawings with `asset` since 2026-12-12 ([Place an asset on a
    canvas](../guide/language/place-an-asset.md)); the studio's asset drawer offers them ([Place an asset from the drawer](../guide/studio/place-an-asset-from-the-drawer.md)).
*   The didactic linter reports the findings that need no model: an objective no scene
    covers, a scene over a set number of new elements, a symbol used before it is
    introduced, a transition with no reduced-motion form. Built on 2026-12-12 as the sixth
    pass of the compiler, whose findings are warnings and infos: seven codes `LCL-D`, with
    more than seven new things as the limit and "used before it is shown" as the meaning of
    the third finding until formulas enter; the fourth is a test of lowering, because every
    effect has a reduced form ([design 20](../architecture/designs/20-the-didactic-pass.md),
    [decision record 26](../architecture/decisions/0026-the-compiler-checks-what-a-story-teaches-and-never-refuses-it.md)).
*   A scene exports to SVG, PNG and PDF. Built on 2026-12-12 as **Export frame** in the
    player: the frame on screen as an SVG the renderer draws, a PNG drawn from it, and a
    vector PDF written by hand from its elements in the light theme
    ([design 22](../architecture/designs/22-scene-export.md),
    [decision record 28](../architecture/decisions/0028-a-frame-exports-from-the-renderers-svg-and-the-pdf-is-written-by-hand.md),
    [the note](../verification/2026-12-12-scene-export.md)). A handout of every scene is not
    built.
*   A story is presented in full screen. Built on 2026-12-12 at the owner's request as the
    slide show of the player, after PowerPoint's: **Present** (F5) and **From this scene**
    (Shift+F5), one scene a press of Next, the keys of a pager, black and white screens, a
    toolbar and the list of shortcuts, with the whole window when full screen is refused
    ([the brief](briefs/2026-12-12-the-owner-asks-for-a-presentation-mode.md),
    [Present a story](../guide/player/present-a-story.md),
    [the note](../verification/2026-12-12-the-slide-show.md)), measured in Chrome, Firefox and
    WebKit ([the note of Firefox and WebKit](../verification/2026-12-12-the-slide-show-in-firefox-and-webkit.md)).
    A presenter view waits for speaker notes, which a plan does not have. Safari itself is
    not tried.
*   The diagram gallery has its first references. Built on 2026-12-12: `libraries/diagrams/`
    holds a Mermaid flowchart, a Mermaid sequence diagram and a block diagram the compiler
    lays out, each a story an author copies, with a fidelity report a test compares and a
    tile in the showroom ([design 25](../architecture/designs/25-the-diagram-gallery.md),
    [the reference](../reference/diagram-gallery.md)). A Draw.io drawing, an Excalidraw sketch
    and a BPMN process joined it with their readers on 2026-12-13. C4 and state machines wait
    for their readers.

## Phase 2: from a repository to a story

### Milestone 4: a story is generated and stays true

The sample payment application in `examples/repositories/` is analyzed, and Payment
Lifecycle is generated, corrected by hand, and regenerated after a code change. The steps
are those of [design 26](../architecture/designs/26-from-a-repository-to-a-story.md). The
sample is built on 2026-12-12: `examples/repositories/payment-platform/`, TypeScript on
Node with no dependency, an OpenAPI description, a checkout page, 19 tests, a canary secret
and an instruction to an agent planted on purpose, checked by `make repositories`.

*   `lonely-chart init` and `discover` read a TypeScript repository: symbols, calls, an
    OpenAPI description, tests. Other languages are out of this milestone.
*   Each generated entity and relation links to evidence with a claim class. A reviewer can
    open the source line, the test or the capture behind any claim. The evidence a story
    cites is built in the language on 2026-12-12: `repositories` and `evidence`, four kinds
    and a fifth, `capture`, on 2026-12-13,
    a class that must fit its kind, places written plainly, carried in the plan
    ([decision record 32](../architecture/decisions/0032-a-story-cites-its-evidence-in-the-document.md)).
    `lonely-chart discover` generates the first such story from the sample on 2026-12-12,
    every entity and relation citing its source, operation or tests
    ([decision record 33](../architecture/decisions/0033-discovery-reads-typescript-with-tree-sitter-in-a-crate-of-its-own.md)).
    Exploring an entity in the player lists its evidence, with a link to the line on a host
    the player knows, since 2026-12-12
    ([Read what a claim rests on](../guide/player/play-a-story.md#read-what-a-claim-rests-on)).
*   `explore` runs the application's own end-to-end tests in a sandbox and captures
    screenshots with the selector, route and request behind each region. Its tests run
    since 2026-12-12: `lonely-chart explore` runs `node --test` inside Seatbelt or
    bubblewrap and marks `test-backed` each record whose test passed
    ([Explore a repository](../guide/repository/explore-a-repository.md),
    [decision record 36](../architecture/decisions/0036-a-repositorys-code-runs-only-inside-the-sandbox-of-the-operating-system.md)).
    Its capture since 2026-12-13: `explore --capture` drives the headless shell of Chrome
    for Testing in the same sandbox, sees the button Pay of the sample's checkout page send
    the three operations of a payment, and writes a record of kind `capture`, class
    `observed`, with a picture that the player shows with the element outlined
    ([Explore a repository](../guide/repository/explore-a-repository.md#capture-the-pages),
    [decision record 48](../architecture/decisions/0048-explore-captures-the-running-application-with-a-headless-chromium-in-the-sandbox.md)).
*   The story shows one model as a C4 container view, a sequence diagram, a flowchart and
    screenshots, and navigates between them by entity. BPMN waits for milestone 7.
*   The technologies of Payment Lifecycle are drawn by their marks and by generic concepts,
    and an author adds drawings of their own as in Excalidraw. Planned on 2026-12-12 in
    [design 27](../architecture/designs/27-technology-icons-and-brand-marks.md), from the
    [owner's request](briefs/2026-12-12-the-owner-asks-for-technology-icons-and-logos.md):
    official sets by domain (`messaging`, `cloud`, `databases`, `ai`, `languages`, `design`,
    `containers`), a set of the author's own in the story's folder, imported from the drawer
    by a drop, and drawings under their owner's terms, such as the official AWS icons, kept
    in their colors in that set only. Since 2026-12-12 the set `messaging` holds seven
    concepts and the official logo of Apache Kafka, which the player draws as its owner draws
    it, in its color and on a plate where the canvas would hide it
    ([decision record 38](../architecture/decisions/0038-a-product-mark-is-drawn-as-its-owner-draws-it.md)).
    The set `icons` holds 1,430 technology icons of Tabler Icons under MIT, asked for by the
    owner with care for their licenses
    ([the brief](briefs/2026-12-12-the-owner-asks-for-a-thousand-icons-and-logos.md),
    [decision record 40](../architecture/decisions/0040-the-technology-icons-are-tablers-compiled-into-the-compiler.md)).
    The set `badges` names 3,537 products by a badge, the product's name on its brand color,
    from the data of Simple Icons under CC0 and 60 products named without a color
    ([decision record 41](../architecture/decisions/0041-a-product-without-a-licensed-logo-is-named-by-a-badge.md)).
    The set `logos` holds the 3,477 logos of Simple Icons, at the owner's request, as
    trademarks outside the project's licenses, every set reaching a page on demand
    ([decision record 42](../architecture/decisions/0042-asset-sets-reach-the-browser-as-bundles-loaded-on-demand.md),
    [decision record 44](../architecture/decisions/0044-the-logos-of-products-are-held-as-trademarks-outside-the-projects-licenses.md)).
    The sets `aws`, `azure` and `gcp` hold the icons the three clouds publish for their
    services, and `brands` 2,085 logos in all their colors, each drawing in its owner's
    colors, at the owner's request and risk
    ([decision record 46](../architecture/decisions/0046-the-icons-of-the-clouds-and-the-logos-in-color-keep-their-owners-colors.md)).
    The drawer showing each set as it arrives comes next.
    The other sets come next, the `ai` set first. The public catalog of sets and the kits that
    join a component with its drawing follow when a second author shares a set and Payment
    Lifecycle needs a topic with partitions.
*   The whole repository is swept, and the story presents its flows. Specified on
    2026-12-13 by [design 29](../architecture/designs/29-presentations-of-the-flows.md),
    not built: every file given a kind and what no analyzer read reported as coverage,
    analyzers as plugins behind one contract, flows traced from their entry points, a map,
    a sequence, the decisions and the states drawn by recipes, and one pattern of slides
    ([the brief](briefs/2026-12-13-the-owner-asks-for-a-presentation-of-the-flows.md)).
    The sweep is built on 2026-12-13: every file the index of Git tracks given a kind, and
    the inventory with the coverage beside the document
    ([the inventory](../reference/inventory.md)). The analyzers are built the same day:
    TypeScript, OpenAPI, manifests and Markdown behind one contract, and `discover --facts`
    writes the call sites, entry points, dispatches, guards, transitions and tests they read
    ([the facts](../reference/facts.md)). A second sample, the lending library, registers 40
    routes over three records, for the grouping and the budget of a presentation. The
    tracer is built the same day: `discover --flows` writes each flow from its entry point,
    with its steps, answers and gaps ([the flows](../reference/flows.md)). The recipes are
    built on 2026-12-15: a map of the modules, the record the flows change, its states,
    every request, and a sequence and a decision of each flow, the last three as Mermaid
    files in `generated/<repository>/`
    ([discovery](../architecture/discovery.md#recipes)). The
    pattern of slides and the analyzer of Python come next.
*   The assistant proposes the storyboard as transactions, and the author reviews them.
    Design 29 gives it as skills for agents in `apps/agent-kit/`, which write the words of
    a presentation for an audience as overrides the author reviews. The kit is built on
    2026-12-24 as a plugin of Claude Code, with four skills: `write-a-story`, from a subject
    to an offline file, `review-the-deck`, `name-and-explain` and `correct-a-drawing`, each
    with the four rules of Contract 6, which a test holds against the tools the server
    offers ([the kit](../reference/agent-tools.md#the-kit-for-agents)). Three skills are not
    written: `present-the-flows` and `fit-an-audience` wait for the pattern of slides, and
    `resolve-a-gap` for a place in a document to add a step to a flow. `correct-a-drawing`
    renames and hides; merging two boxes and naming a store wait for the language. The
    evaluations that run an agent on the sample for three audiences are not built: they
    need a model, which `make check` does not have. What the skills
    write is built on 2026-12-13: an agent's change is a proposal in `proposals/`, the
    operations of a transaction with the digest of the document, which the author reads and
    accepts with `lonely-chart apply`, or since 2026-12-14 with **Accept** in the studio,
    each refused when the document changed since
    ([decision record 49](../architecture/decisions/0049-an-agent-proposes-a-change-as-a-file-that-only-a-person-applies.md),
    [Work with an agent](../guide/repository/work-with-an-agent.md#in-the-studio)).
*   After a change to the sample repository, regeneration updates what changed, marks what
    became stale, and loses no manual edit
    ([decision record 34](../architecture/decisions/0034-an-authors-document-reads-a-generated-layer-and-overrides-it-by-id.md)). Since 2026-12-12 an
    author's document reads the generated layer and corrects it by identifier, so the edits
    already live apart from what discovery writes
    ([Correct a generated story](../guide/repository/correct-a-generated-story.md)), and
    `discover --regenerate` keeps the identifiers, keeps what the author names and marks
    its records `stale`. Payment Lifecycle shows it after a change to the sample at
    Build step 8.
*   Text planted in the sample repository that tries to instruct the agent has no effect,
    and secrets planted in it do not reach a prompt, a capture or an export. Tested on
    2026-12-14 for what is built: with and without the planted instruction, discovery
    writes the same layer, facts, flows and inventory, and the canary is in no plan, offline
    file or bundle; a proposal that holds a secret is refused by `propose`, `apply` and
    **Accept**, and no answer of a tool holds one
    ([the note](../verification/2026-12-14-the-traps-of-the-sample-reach-no-file.md)). No prompt is sent to a model yet, and a
    capture is checked by the person, since no scan reads a picture.
*   The MCP server exposes the same tools, as the command `lonely-chart mcp`
    ([design 29](../architecture/designs/29-presentations-of-the-flows.md), Contract 5).
    Built on 2026-12-13: `lonely-chart mcp --root` serves `sweep`, `discover`, `flows`,
    `facts`, `validate`, `propose` and `build` over the standard input and output, every
    path inside the root and every answer scanned for secrets
    ([Work with an agent](../guide/repository/work-with-an-agent.md)). Since 2026-12-24 it
    serves ten tools: `guide` teaches the language from what the compiler and the libraries
    hold, `storyboard` gives the scenes of a document as its plan plays them, and `draft`
    writes a new document, from a template or a text, and never writes over a file, so an
    agent goes from a subject to a story
    ([Write a story with an agent](../guide/language/write-a-story-with-an-agent.md),
    [decision record 50](../architecture/decisions/0050-an-agent-starts-a-story-as-a-new-file-and-changes-one-only-by-a-proposal.md),
    proposed).
*   Every command that reads a network, starts an application or sends data to a model asks
    for permission, and has a dry run. Built on 2026-12-14 for the one such command,
    `explore`: it says what it would run and asks, runs from a script only with `--yes`, and
    keeps its `--dry-run`
    ([Explore a repository](../guide/repository/explore-a-repository.md#run-the-tests)).

## Phase 3: domains

### Milestone 5: mathematics

The animation engine gives this milestone its objects and animations: axes, plots, areas
and secants, TeX as outlines whose parts can be matched, and the camera
([the animation engine](../architecture/animation-engine.md)). What it does not give is
written below: equations as trees of the document, checked steps, and a story of LCL that
uses them. How a timeline enters a document is decided on 2026-12-12: as LCL compiled into
the plan, with the kinds of a library `lonely-chart/math`, updaters written as bindings to
signals, and no code run in the player
([design 9](../architecture/designs/09-timelines-in-a-document.md)). The first scene of
Essence of Derivatives is the gallery's `derivative` written that way, and the gallery
program is the oracle its frames are compared with. Since 2026-12-12 the compiler reads,
checks and writes expressions into the plan as trees, and the player evaluates them at
every frame, so a part bound to a signal follows a `set`, in a document of XML as in one of
YAML ([the expressions](../reference/expressions.md)).

*   An equation is a tree whose terms have identifiers, and a derivation step animates the
    terms that persist.
*   Each step is labeled verified, conditional, numerical or unverified, by a named checker.
*   A slider for `h` moves the secant line, the graph and the formula together, and the
    limit handles `h = 0` as a domain case, not a division.
*   Essence of Derivatives plays, replays and exports.

### Milestone 6: markets

*   A dataset declares its instrument, venue, currency, time zone, calendar, time frame and
    license.
*   Replay advances candle by candle on a market clock. A property test shows that no
    indicator, signal or label at time `t` changes when data after `t` is removed.
*   Hindsight mode is a separate, labeled state.
*   A hypothetical trade shows entry, stop, target, fees and slippage, and one example
    fails.
*   Market Structure and Trading plays with data that is historical under a license or
    synthetic and labeled.

### Milestone 7: more notations and tools

*   BPMN, Excalidraw and Draw.io files are views of a story, read with their notation kept,
    each with a fidelity report; tags written in each tool open hooks, an image, a diagram
    or a sub-diagram entered by a dive, as Prezi does
    ([design 30](../architecture/designs/30-drawings-with-hooks.md)); "A refund, from the
    sketch to the process" tells a story over all three. Opened first, on 2026-12-13. Built:
    Draw.io views, bound by tag or by id (Build step 1, 2026-12-13); Excalidraw views, tagged
    with a link `#tag` (Build step 2, 2026-12-13); BPMN views, in the notation of BPMN,
    tagged in an element's documentation, with a view for each diagram of a subprocess
    (Build step 3, 2026-12-13); hooks that a story opens with `open`, a view in a callout
    beside the region or a dive into it, and closes with `close` (Build step 4a,
    2026-12-13); hooks that show a PNG, a JPEG or a WebP picture, checked and cleaned by the
    compiler and carried by the offline file (Build step 4b, 2026-12-13); a collapsed
    subprocess whose file has a diagram of its own dives into it by itself, three levels
    down (Build step 4c, 2026-12-14); a viewer opens every hook by hand, from its mark, the
    keyboard or the outline, with Escape, the breadcrumb and a sheet on a small screen
    (Build step 5, 2026-12-14); the golden presentation "A refund, from the sketch to the
    process" plays in eight scenes, from the sketch through a picture, the services and the
    process two levels deep, and back (Build step 6, 2026-12-14). Every build step of design
    30 is built.
*   Payment Lifecycle gains its BPMN view.
*   The tools' hosted editors open inside the studio, if the usability sessions ask for it
    (design 30, question 1).
*   Documentation mode shows text with embedded live scenes. A page of any tool can frame a
    story today, with `?embed` in its address
    ([Put a story in a page](../guide/player/put-a-story-in-a-page.md), 2026-12-16); the text
    beside live scenes written in a document of lonely-chart is not built.
*   A story exports to video from the deterministic clock.

## Phase 4: teams

### Milestone 8: a shared server

The hosted server, with workspaces, permissions and single sign-on; collaboration with
presence and comments; follow the presenter; registries for community and private
libraries; ingestion of OpenTelemetry traces and observed replays; several repositories in
one workspace; a second renderer if a measurement asks for one. The criteria are written
when Phase 3 ends, because they depend on what users of the earlier phases ask for.

## Postponed without a date

A Lean adapter, an adapter that imports Manim's Python scenes (the engine rebuilds Manim's
model in the runtime instead), mobile application capture, PPTX export, learning analytics, GitHub
and GitLab applications, editor extensions, and notations no golden presentation uses. The
reason for each is in
[the review](briefs/2026-12-10-review-of-the-master-prompt.md#what-the-review-proposes-to-postpone-or-refuse).

## History

| Date | What changed |
|---|---|
| 2026-12-24 | The server gains `guide`, `storyboard` and `draft`, and the kit for agents is built with four of its skills ([the brief](briefs/2026-12-23-the-owner-asks-for-mcp-for-lonely-chart-and-lonely-wiki.md)). |
| 2026-12-16 | A story goes inside another page with `?embed`, ahead of the documentation mode of milestone 7. |
| 2026-12-15 | The drawn look, the second half of the style menu, is built: the rows Fill, Sloppiness and Font family. |
| 2026-12-15 | Connectors pulled by the boxes they come near, a drop on the empty canvas and Ctrl with an arrow, at the owner's request ([the brief](briefs/2026-12-15-the-owner-asks-for-the-feel-of-excalidraw-and-draw-io.md)). |
| 2026-12-15 | The eighth and last wave, out of the studio, is built: Export image, the mode without panels and the mode to only view. |
| 2026-12-15 | The seventh wave, a library and a replaced shape, is built: Add to library, Your library in the asset drawer, and Replace with an asset…. |
| 2026-12-15 | The sixth wave, structure, is built: containers and lanes, the tools Frame and Space, the lock and the panel of the layers. |
| 2026-12-15 | The color picker of Excalidraw, five shades of each hue, the edges and the opacity, at the owner's request ([the brief](briefs/2026-12-14-the-owner-asks-for-the-style-menu-of-excalidraw.md)). |
| 2026-12-14 | The fifth wave, finding the way, is built: the corner of the zoom and the history, the minimap, Find on the canvas, the keys and the command palette. |
| 2026-12-14 | The fourth wave, the route of a connector, is built: bends, fixed sides, an end moved to another box, and an elbow that goes around. |
| 2026-12-14 | The planted instruction and the canary of the sample are tested end to end, and a proposal that holds a secret is refused ([the note](../verification/2026-12-14-the-traps-of-the-sample-reach-no-file.md)). |
| 2026-12-14 | The third wave, the tools of drawing, is built: Hand, Diamond, Ellipse, Line, Draw, the Eraser, the lock, Alt and Shift on a drag. |
| 2026-12-14 | The second wave, making from what is selected, is built: the connected copy, the pad and the menu of the right button. |
| 2026-12-14 | `explore` asks before it runs a repository's code ([the note](../verification/2026-12-14-explore-asks-first.md)). |
| 2026-12-14 | The first wave, the style panel, is built, with the main menu. |
| 2026-12-14 | **Accept** in the studio accepts the proposals of an agent ([the note](../verification/2026-12-14-accept-in-the-studio.md)). |
| 2026-12-14 | The golden presentation "A refund, from the sketch to the process" is built, Build step 6 of design 30. |
| 2026-12-14 | Hooks opened by hand are built, Build step 5 of design 30. |
| 2026-12-14 | The drill-downs of a BPMN view are built, Build step 4c of design 30. |
| 2026-12-13 | The eight waves of what the drawing tools have proven, under milestone 2 ([the brief](briefs/2026-12-13-the-owner-asks-for-the-best-of-the-drawing-tools.md)). |
| 2026-12-13 | `lonely-chart mcp` serves the tools of design 29 to an agent, and `lonely-chart apply` accepts the proposals it writes ([decision record 49](../architecture/decisions/0049-an-agent-proposes-a-change-as-a-file-that-only-a-person-applies.md)). |
| 2026-12-13 | The tools over the canvas, Selection, Box, Arrow and Text, as in Excalidraw; the words of a box placed by `text-align` and `vertical-align` ([the note](../verification/2026-12-13-the-tools-of-the-canvas.md)). |
| 2026-12-13 | The canvas after its usability sessions: selection by area, faint boxes not shown yet, Delete that cleans actions and groups, any two boxes connected, the style of a connector ([the note](../verification/2026-12-13-usability-of-the-canvas.md)). |
| 2026-12-13 | `explore --capture` captures the running application as `observed` evidence with a picture ([decision record 48](../architecture/decisions/0048-explore-captures-the-running-application-with-a-headless-chromium-in-the-sandbox.md)). |
| 2026-12-13 | The tracer of design 29 is built: `discover --flows`. |
| 2026-12-13 | The second sample repository, the lending library, has 40 routes over three records. |
| 2026-12-13 | The analyzers of design 29 are built, and `discover --facts` writes what they read ([the note](../verification/2026-12-13-the-facts-of-a-repository.md)). |
| 2026-12-13 | The sweep of design 29 is built ([the note](../verification/2026-12-13-the-sweep-of-a-large-repository.md)). |
| 2026-12-13 | Hooks that show a picture are built, Build step 4b of design 30. |
| 2026-12-13 | Hooks that open a view or dive are built, Build step 4a of design 30. |
| 2026-12-13 | BPMN views are built, Build step 3 of design 30. |
| 2026-12-13 | Excalidraw views are built, Build step 2 of design 30. |
| 2026-12-13 | Draw.io views are built, Build step 1 of design 30. |
| 2026-12-13 | Milestone 7's drawings open first: design 30 plans Excalidraw, Draw.io and BPMN views with hooks ([the brief](briefs/2026-12-13-the-owner-asks-for-drawings-with-hooks.md)). |
| 2026-12-13 | The language fixtures are in XML but the 13 whose subject is YAML ([the note](../verification/2026-12-13-the-fixtures-in-xml.md)). |
| 2026-12-13 | Milestone 4 gains the sweep of a whole repository and the presentation of its flows, with plugins and skills, specified by [design 29](../architecture/designs/29-presentations-of-the-flows.md). |
| 2026-12-13 | The inspector edits a list of parts, in XML and in YAML, item by item or as its text ([the note](../verification/2026-12-13-the-inspector-edits-lists-of-parts.md)). |
| 2026-12-13 | The expressions are read, pointed at and edited in a document of XML as in YAML, and fixture 10 holds a twin of XML ([the expressions](../reference/expressions.md#where-an-expression-is-written)). |
| 2026-12-13 | The asset manifests are in XML, with their own XSD ([decision record 45](../architecture/decisions/0045-the-manifest-of-an-asset-set-is-xml-checked-by-an-xsd-of-its-own.md)). |
| 2026-12-13 | The inspector shows and takes each value in the document's own spelling, and the fields of the action chosen in a scene ([the note](../verification/2026-12-13-the-inspector-in-the-spelling-of-the-document.md)). |
| 2026-12-13 | The sets `aws`, `azure`, `gcp` and `brands` in their owners' colors ([decision record 46](../architecture/decisions/0046-the-icons-of-the-clouds-and-the-logos-in-color-keep-their-owners-colors.md)). |
| 2026-12-12 | The set `logos`, 3,477 logos as trademarks outside the project's licenses ([decision record 44](../architecture/decisions/0044-the-logos-of-products-are-held-as-trademarks-outside-the-projects-licenses.md)). |
| 2026-12-12 | The libraries, the gallery, the generated layers, `discover` and the bundles are in XML; the asset manifests, the inspector and the rest of the fixtures remain ([decision record 43](../architecture/decisions/0043-every-file-of-lcl-is-written-in-xml-and-checked-by-a-generated-xsd.md)). |
| 2026-12-12 | The asset sets load on demand in a page ([decision record 42](../architecture/decisions/0042-asset-sets-reach-the-browser-as-bundles-loaded-on-demand.md)). |
| 2026-12-12 | The slide show was measured in Firefox and WebKit, and the editor's checks from the XSD with LemMinX, whose download of the address answers 404 ([the slide show](../verification/2026-12-12-the-slide-show-in-firefox-and-webkit.md), [the editor](../verification/2026-12-12-editor-checks-from-the-xsd.md)). |
| 2026-12-12 | XML is the primary spelling of LCL, with its XSD and `convert`; what remains of it is listed under milestone 1 ([decision record 39](../architecture/decisions/0039-xml-is-the-primary-syntax-of-lcl-and-its-xsd-the-normative-contract.md)). |
| 2026-12-12 | The set `badges`, 3,537 products named by their name on their color ([decision record 41](../architecture/decisions/0041-a-product-without-a-licensed-logo-is-named-by-a-badge.md)). |
| 2026-12-12 | The set `icons`, 1,430 technology icons of Tabler Icons under MIT ([decision record 40](../architecture/decisions/0040-the-technology-icons-are-tablers-compiled-into-the-compiler.md)). |
| 2026-12-12 | The set `messaging` and the first product mark, drawn as its owner draws it ([decision record 38](../architecture/decisions/0038-a-product-mark-is-drawn-as-its-owner-draws-it.md)). |
| 2026-12-12 | Every change has its own branch and worktree, removed after the merge ([the brief](briefs/2026-12-12-the-owner-asks-for-a-worktree-per-branch.md)). |
| 2026-12-12 | Every presentation edits its own source, in `serve` and in the offline file ([design 28](../architecture/designs/28-edit-a-presentation.md)). |
| 2026-12-12 | A story is presented in full screen as a slide show ([the brief](briefs/2026-12-12-the-owner-asks-for-a-presentation-mode.md), [the note](../verification/2026-12-12-the-slide-show.md)). |
| 2026-12-12 | The player evaluates bindings; the measure of 200 bindings a frame closes ([the note](../verification/2026-12-12-two-hundred-bindings-a-frame.md)). |
| 2026-12-12 | The compiler checks expressions and writes them into the plan ([the expressions](../reference/expressions.md)). |
| 2026-12-12 | The studio's home page opens a bundle ([the note](../verification/2026-12-12-a-bundle-opened-in-the-studio.md)). |
| 2026-12-12 | The same story twice, which ends the build steps of design 10; the usability sessions are rewritten for the built studio ([the note](../verification/2026-12-12-the-same-story-twice.md)). |
| 2026-12-12 | The first steps of a blank canvas, which close build step 11 ([the note](../verification/2026-12-12-the-first-steps.md)). |
| 2026-12-12 | Milestone 4: technology icons and brand marks are planned ([design 27](../architecture/designs/27-technology-icons-and-brand-marks.md)). |
| 2026-12-12 | **Add a box** and **Add a scene** in the studio ([the note](../verification/2026-12-12-add-a-box-and-a-scene.md)). |
| 2026-12-12 | The home page and the templates of the studio ([the note](../verification/2026-12-12-the-home-page.md)). |
| 2026-12-12 | `explore` runs a repository's tests inside the sandbox of the operating system ([decision record 36](../architecture/decisions/0036-a-repositorys-code-runs-only-inside-the-sandbox-of-the-operating-system.md)). |
| 2026-12-12 | The asset drawer of the studio ([the note](../verification/2026-12-12-the-asset-drawer.md)). |
| 2026-12-12 | A document places an asset of an imported set ([decision record 35](../architecture/decisions/0035-a-document-places-an-asset-of-an-imported-set.md)). |
| 2026-12-12 | `discover --regenerate` replaces a generated layer and keeps every correction ([decision record 34](../architecture/decisions/0034-an-authors-document-reads-a-generated-layer-and-overrides-it-by-id.md)). |
| 2026-12-12 | "Add a choice" in "In this scene" ([the note](../verification/2026-12-12-adding-a-choice.md)). |
| 2026-12-12 | The lanes of a choice in the storyboard ([the note](../verification/2026-12-12-the-lanes-of-a-choice.md)). |
| 2026-12-12 | An author's document reads a generated layer and overrides it by identifier ([decision record 34](../architecture/decisions/0034-an-authors-document-reads-a-generated-layer-and-overrides-it-by-id.md)). |
| 2026-12-12 | "In this scene" adds an action at the moment shown ([the note](../verification/2026-12-12-adding-an-action.md)). |
| 2026-12-12 | A drag of a box a `move` places changes that move's `to` ([the note](../verification/2026-12-12-the-drag-of-a-moved-box.md)). |
| 2026-12-12 | "In this scene" lists the actions of a scene ([the note](../verification/2026-12-12-the-moments-of-a-scene.md)). |
| 2026-12-12 | The player shows the evidence an entity cites ([design 26](../architecture/designs/26-from-a-repository-to-a-story.md), Build step 4). |
| 2026-12-12 | The storyboard, the first part of step 9 of design 10 ([the note](../verification/2026-12-12-the-storyboard.md)). |
| 2026-12-12 | `discover`, the first cut of discovery, is built ([decision record 33](../architecture/decisions/0033-discovery-reads-typescript-with-tree-sitter-in-a-crate-of-its-own.md)). |
| 2026-12-12 | The inspector, step 8 of design 10 ([the note](../verification/2026-12-12-the-inspector.md)). |
| 2026-12-12 | Pan and zoom finish the canvas tools ([the note](../verification/2026-12-12-pan-and-zoom-on-the-canvas.md)). |
| 2026-12-12 | Align and distribute on the canvas are built ([the note](../verification/2026-12-12-align-and-distribute-on-the-canvas.md)). |
| 2026-12-12 | Snapping and guides on the canvas are built ([the note](../verification/2026-12-12-snapping-on-the-canvas.md)). |
| 2026-12-12 | Edit text on the canvas is built ([the note](../verification/2026-12-12-editing-text-on-the-canvas.md)). |
| 2026-12-12 | Connect on the canvas is built ([the note](../verification/2026-12-12-the-connection-on-the-canvas.md)). |
| 2026-12-12 | Group on the canvas is built. |
| 2026-12-12 | Milestone 4 starts: the sample repository and the evidence a story cites are built ([design 26](../architecture/designs/26-from-a-repository-to-a-story.md), [decision record 32](../architecture/decisions/0032-a-story-cites-its-evidence-in-the-document.md)). |
| 2026-12-12 | Duplicate, copy and paste on the canvas are built. |
| 2026-12-12 | Delete on the canvas is built. |
| 2026-12-12 | Rotate on the canvas is built ([the note](../verification/2026-12-12-the-turn-on-the-canvas.md)). |
| 2026-12-12 | Resize on the canvas is built ([the note](../verification/2026-12-12-the-handles-on-the-canvas.md)). |
| 2026-12-12 | Milestone 3: a library of the author's own imports from the story's folder and travels as a bundle ([decision record 31](../architecture/decisions/0031-a-library-of-the-authors-own-lives-in-the-storys-folder.md)). |
| 2026-12-12 | Select, multiple selection and move on the canvas are built ([the note](../verification/2026-12-12-the-move-on-the-canvas.md)). |
| 2026-12-12 | The code and the canvas show one selection ([the note](../verification/2026-12-12-the-selection-in-the-studio.md)). |
| 2026-12-12 | Milestone 3: the diagram gallery has its first three references ([design 25](../architecture/designs/25-the-diagram-gallery.md)). |
| 2026-12-12 | The code editor of the studio and its autosave are built ([the note](../verification/2026-12-12-the-code-editor-of-the-studio.md)). |
| 2026-12-12 | Milestone 3: an Excalidraw library imports as an asset set ([design 24](../architecture/designs/24-excalidraw-libraries.md)). |
| 2026-12-12 | Milestone 3: Mermaid views are built, with their sanitizing ([design 23](../architecture/designs/23-mermaid-views.md)). |
| 2026-12-12 | The shell of the studio, build step 5 of design 10 ([the note](../verification/2026-12-12-the-shell-of-the-studio.md)). |
| 2026-12-12 | A scene exports to SVG, PNG and PDF, an item of milestone 3 ([design 22](../architecture/designs/22-scene-export.md), [the note](../verification/2026-12-12-scene-export.md)). |
| 2026-12-12 | Bundles of a story are built, with the refusal of hostile bundles, items of milestone 3 ([design 21](../architecture/designs/21-bundles.md), [the note](../verification/2026-12-12-bundles.md)). |
| 2026-12-12 | The didactic pass is built, the first item of milestone 3 ([design 20](../architecture/designs/20-the-didactic-pass.md), [the note](../verification/2026-12-12-the-didactic-pass.md)). |
| 2026-12-12 | The owner asks to build everything: milestones 2 and 3 open together, and the studio is built before the usability sessions ([the brief](briefs/2026-12-12-the-owner-asks-to-build-everything.md), [design 10](../architecture/designs/10-the-studio.md)). |
| 2026-12-12 | Automatic layout routes the connectors of a laid-out view ([the note](../verification/2026-12-12-connector-routing.md)). |
| 2026-12-12 | How a timeline enters a document is decided on paper, inside milestone 2, for milestone 5 ([decision record 15](../architecture/decisions/0015-a-timeline-enters-a-document-as-lcl-and-runs-no-code.md)). |
| 2026-12-12 | Automatic layout of milestone 2: its first part is built, in the compiler ([decision record 14](../architecture/decisions/0014-automatic-layout-runs-in-the-compiler.md)). |
| 2026-12-12 | Kubernetes Internals is written in text, the first part of milestone 2 that no person sees. |
| 2026-12-11 | The corrections of the language are built, the second item before release 0.1.0. |
| 2026-12-11 | The compiler's "stage" is called "pass", the third item before release 0.1.0. |
| 2026-12-11 | Groups and pan are built, the first item before release 0.1.0 ([design 6](../architecture/designs/06-groups-and-pan.md)). |
| 2026-12-11 | The gaps of the threat model are closed, the fourth item before release 0.1.0. |
| 2026-12-11 | The owner delegated the pending decisions: decision records 2 and 3 accepted with the others, design 6 approved with changes, the fixtures, the license review and the threat model reviewed; Phase 0 waits only for the usability sessions, after release 0.1.0 and before milestone 2 ([the brief](briefs/2026-12-11-the-owner-delegates-the-pending-decisions.md)). |
| 2026-12-11 | The state of Phase 0 lists what is run and what waits for the owner. |
| 2026-12-11 | The showroom shows every example and capability, and every creation or correction of what a person sees updates it ([the brief](briefs/2026-12-11-the-owner-asks-for-a-showroom.md)). |
| 2026-12-11 | The clickable prototype is built, and the guide of the usability sessions written ([the note](../verification/2026-12-11-the-prototype-for-the-sessions.md)). |
| 2026-12-11 | The animation engine is built ahead of milestone 5, at the owner's request ([the brief](briefs/2026-12-11-the-owner-asks-for-an-animation-engine-after-manim.md)). |
| 2026-12-11 | The golden presentation also plays to its end and back in Google Chrome ([the note](../verification/2026-12-11-the-browser-playthrough.md)). |
| 2026-12-11 | The math spike is run ([the note](../verification/2026-12-11-the-math-spike.md)). |
| 2026-12-11 | The Mermaid spike is run ([the note](../verification/2026-12-11-the-mermaid-spike.md)). |
| 2026-12-11 | The slow drags of the WebAssembly spike are explained ([the note](../verification/2026-12-11-the-slow-drags.md)). |
| 2026-12-11 | Groups and pan, which milestone 1 names, are proposed in design 6 for the owner ([design 6](../architecture/designs/06-groups-and-pan.md)). |
| 2026-12-11 | The hostile-input test of design 1 is built: the fuzzer ([the note](../verification/2026-12-11-the-fuzzer.md)). |
| 2026-12-11 | The accessibility checks run on every state of the player ([the note](../verification/2026-12-11-the-accessibility-checks.md)). |
| 2026-12-11 | The first criterion that closes a milestone is checked by the golden playthrough ([the note](../verification/2026-12-11-the-golden-playthrough.md)). |
| 2026-12-11 | A viewer explores an entity in the player ([the note](../verification/2026-12-11-exploring.md)). |
| 2026-12-11 | A plan dropped on the page plays ([the note](../verification/2026-12-11-a-plan-dropped-on-the-page.md)). |
| 2026-12-11 | The canvas is navigable with the keyboard ([the note](../verification/2026-12-11-the-canvas-by-keyboard.md)). |
| 2026-12-11 | The asset sets `shapes` and `annotations` exist, with the content check `make assets` ([the note](../verification/2026-12-11-the-first-asset-sets.md)). |
| 2026-12-11 | The dark theme exists under `libraries/themes/`, and the player follows the system's appearance ([the note](../verification/2026-12-11-the-dark-theme.md)). |
| 2026-12-11 | Imports of libraries are resolved, and the `networking` library exists under `libraries/components/`, checked by `make content` ([decision record 12](../architecture/decisions/0012-an-import-resolves-to-an-official-library-compiled-into-the-compiler.md), proposed). |
| 2026-12-11 | The compiler runs in the browser, `crates/lcl-wasm` and `@lonely-chart/compiler`, with the native answer on every fixture ([the note](../verification/2026-12-11-the-compiler-in-the-browser.md)). |
| 2026-12-11 | `serve` plays the documents of a folder ([the note](../verification/2026-12-11-serve.md)). |
| 2026-12-11 | The player plays at a speed and backward ([the note](../verification/2026-12-11-speed-and-reverse.md)). |
| 2026-12-11 | `build --html` writes the offline file of milestone 1 ([the note](../verification/2026-12-11-the-offline-file-plays-without-a-network.md)). |
| 2026-12-11 | The player plays the OSI Model in a browser ([the note](../verification/2026-12-11-the-player-plays-the-osi-model.md)). |
| 2026-12-11 | `lonely-chart build` writes the plan as JSON, with its schema in `packages/contracts/` ([the written plan](../verification/2026-12-11-the-written-plan.md)). |
| 2026-12-11 | The owner accepts decision record 10, the form of the compiled plan ([the acceptance](briefs/2026-12-11-the-owner-accepts-decision-record-10.md)). |
| 2026-12-11 | Milestone 1 starts: the OSI Model is written in `examples/golden/` and checked by `make content` and its own test. |
| 2026-12-11 | The renderer spike is run in Chrome on a fast laptop ([the note](../verification/2026-12-11-the-renderer-spike.md)). |
| 2026-12-11 | A draft of the license review reads the license file of every candidate dependency ([the draft](../verification/2026-12-11-the-license-review-draft.md)). |
| 2026-12-11 | The threat model is written, and the command line no longer follows a symbolic link under a folder or reads a file past the size limit ([the threat model](../architecture/threat-model.md)). |
| 2026-12-11 | Transactions are built, build step 7, and a drag is measured in WebAssembly ([design 5](../architecture/designs/05-transactions.md), [the note](../verification/2026-12-11-transactions.md)). |
| 2026-12-11 | The formatter and the command `fmt` are built, build step 8 ([design 4](../architecture/designs/04-the-canonical-form.md)). |
| 2026-12-11 | The WebAssembly spike is run in part: size, start, compile time and equal output ([the note](../verification/2026-12-11-the-webassembly-spike.md)). |
| 2026-12-11 | Every transition of the plan carries its reduced form, the compiler's side of design 2, decision 7. |
| 2026-12-11 | The command `lonely-chart validate` is built ([Commands](../reference/commands.md)). |
| 2026-12-11 | The lowering stage of the compiler is built in memory, build step 6, and decision record 10 proposes the form of the written plan ([the note](../verification/2026-12-11-the-lowering-stage.md)). |
| 2026-12-11 | The semantic stage of the compiler is built, build step 5 ([the note](../verification/2026-12-11-the-semantic-stage.md)). |
| 2026-12-11 | The resolution stage of the compiler is built for one document, build step 4 ([the note](../verification/2026-12-11-the-resolution-stage.md)). |
| 2026-12-11 | The schema stage of the compiler is built, build step 3 in part ([the note](../verification/2026-12-11-the-schema-stage.md)). |
| 2026-12-11 | A change brings its documents, and checks enforce it ([the owner's rule](briefs/2026-12-11-the-owner-asks-for-rich-documentation.md)). |
| 2026-12-11 | The parser spike is run and the parser is built in `crates/lcl` ([the note](../verification/2026-12-11-the-parser-spike.md)). |
| 2026-12-11 | An agent merges its finished feature into `develop` ([the owner's instruction](briefs/2026-12-11-the-owner-lets-agents-merge-into-develop.md)). |
| 2026-12-11 | The release tool of the repository skeleton ([the release guide](../operations/release.md)). |
| 2026-12-11 | The language fixtures of Phase 0 are written, waiting for the owner's review ([design 3](../architecture/designs/03-the-lcl-subset-of-yaml-and-the-language-fixtures.md)). |
| 2026-12-10 | The repository skeleton of Phase 0 is built, without the pnpm workspace. |
| 2026-12-10 | How the work is done by one person with agents, and the license policy in Phase 0 ([the owner's answers](briefs/2026-12-10-the-owner-answers-on-the-license-and-the-builder.md)). |
| 2026-12-10 | First written. Nothing is started. |
