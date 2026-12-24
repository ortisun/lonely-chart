---
title: "The timeline of the project"
type: index
area: project
date: 2026-12-10
summary: "Every brief, design, decision and verification note under the day it is of, oldest first."
---

# The timeline of the project

What was asked, specified, decided and measured, under the day each is of, oldest
first. Read it to follow how the project came to be what it is, or to find what else
happened around a decision. The system as it is now is in
[the guide](../guide/README.md); this page is the order in which it was made.

This page is written by `tools/check_docs.py --write-timeline` from the front matter of
the pages it lists. It is not edited by hand: a new brief, design, decision or note
enters it when the tool is run.

| Word | The kind of page | Its folder |
|---|---|---|
| Asked | A brief of the owner, or its review | [briefs](briefs/README.md) |
| Specified | A design, under the day of its first draft | [designs](../architecture/designs/README.md) |
| Decided | A decision record | [decisions](../architecture/decisions/README.md) |
| Measured | A verification note | [the register](../verification/README.md) |

## 2026-12-10

*   **Asked.** [Review of the master prompt](briefs/2026-12-10-review-of-the-master-prompt.md)
*   **Asked.** [The master product and engineering prompt](briefs/2026-12-10-the-master-product-and-engineering-prompt.md)
*   **Asked.** [The owner's answers on the license and on who builds](briefs/2026-12-10-the-owner-answers-on-the-license-and-the-builder.md)
*   **Specified.** [Design 1: The Lonely Chart Language](../architecture/designs/01-the-lonely-chart-language.md)
*   **Specified.** [Design 2: The studio and the player](../architecture/designs/02-the-studio-and-the-player.md)
*   **Decided.** [0001: The documents follow one standard, ordered by learning and by date](../architecture/decisions/0001-the-documents-follow-one-standard.md)
*   **Decided.** [0002: One compiler, written in Rust, runs natively and in the browser](../architecture/decisions/0002-one-compiler-in-rust-for-native-and-browser.md)
*   **Decided.** [0003: LCL is a strict subset of YAML, read by the project's own lossless parser](../architecture/decisions/0003-lcl-is-a-strict-subset-of-yaml.md)
*   **Decided.** [0004: The project folder is the first storage, and the server comes with teams](../architecture/decisions/0004-the-project-folder-is-the-first-storage.md)
*   **Decided.** [0005: The editor is built on the product's own scene graph, not on a canvas kit](../architecture/decisions/0005-the-editor-is-built-on-the-product-scene-graph.md)
*   **Decided.** [0006: Generated content and human edits live in separate layers](../architecture/decisions/0006-generated-content-and-edits-live-in-separate-layers.md) (superseded)
*   **Decided.** [0007: A dependency or a service enters when a golden presentation needs it](../architecture/decisions/0007-a-dependency-enters-when-a-golden-presentation-needs-it.md)
*   **Decided.** [0008: The project follows Conventional Commits, Semantic Versioning and Gitflow](../architecture/decisions/0008-conventional-commits-semantic-versions-and-gitflow.md)
*   **Decided.** [0009: The product is open source under the MIT license, and its own content is in the public domain](../architecture/decisions/0009-the-product-is-open-source-under-the-mit-license.md)

## 2026-12-11

*   **Asked.** [The dimmed labels and the scene titles are decided](briefs/2026-12-11-the-dimmed-labels-and-the-scene-titles-are-decided.md)
*   **Asked.** [The owner accepts decision record 10](briefs/2026-12-11-the-owner-accepts-decision-record-10.md)
*   **Asked.** [The owner asks for a showroom](briefs/2026-12-11-the-owner-asks-for-a-showroom.md)
*   **Asked.** [The owner asks for an animation engine after Manim](briefs/2026-12-11-the-owner-asks-for-an-animation-engine-after-manim.md)
*   **Asked.** [The owner asks for rich documentation](briefs/2026-12-11-the-owner-asks-for-rich-documentation.md)
*   **Asked.** [The owner delegates the pending decisions](briefs/2026-12-11-the-owner-delegates-the-pending-decisions.md)
*   **Asked.** [The owner lets agents merge into develop](briefs/2026-12-11-the-owner-lets-agents-merge-into-develop.md)
*   **Specified.** [Design 3: The LCL subset of YAML and the language fixtures](../architecture/designs/03-the-lcl-subset-of-yaml-and-the-language-fixtures.md)
*   **Specified.** [Design 4: The canonical form of LCL and the formatter](../architecture/designs/04-the-canonical-form.md)
*   **Specified.** [Design 5: Transactions](../architecture/designs/05-transactions.md)
*   **Specified.** [Design 6: Groups and pan](../architecture/designs/06-groups-and-pan.md)
*   **Specified.** [Design 7: The animation engine](../architecture/designs/07-the-animation-engine.md)
*   **Decided.** [0010: The compiled plan is versioned JSON, generated from the Rust types](../architecture/decisions/0010-the-compiled-plan-is-versioned-json-generated-from-the-rust-types.md)
*   **Decided.** [0011: The command line carries the player as a generated page](../architecture/decisions/0011-the-command-line-carries-the-player-as-a-generated-page.md)
*   **Decided.** [0012: An import resolves to an official library compiled into the compiler](../architecture/decisions/0012-an-import-resolves-to-an-official-library-compiled-into-the-compiler.md)
*   **Decided.** [0013: One engine: the runtime records timelines of objects after Manim, and D3 enters as mathematics only](../architecture/decisions/0013-one-engine-records-timelines-after-manim-in-the-runtime.md)
*   **Measured.** [A plan dropped on the page: the OSI Model plays from a dropped file, and a wrong file is named](../verification/2026-12-11-a-plan-dropped-on-the-page.md)
*   **Measured.** [Exploring: a viewer leaves the OSI Model for an entity, follows a relation into another view, and returns to the same frame](../verification/2026-12-11-exploring.md)
*   **Measured.** [Groups and pan: six fixtures, a camera that follows a moving target to a ten-trillionth of a unit, and a frame in 0.02 ms](../verification/2026-12-11-groups-and-pan.md)
*   **Measured.** [Serve: the time of a request, the refusals, and a folder played in Chrome](../verification/2026-12-11-serve.md)
*   **Measured.** [Speed and reverse: the OSI Model played backward at twice the speed](../verification/2026-12-11-speed-and-reverse.md)
*   **Measured.** [The accessibility checks: every state of the player passes the criteria a machine can judge, and a page that breaks each one is refused](../verification/2026-12-11-the-accessibility-checks.md)
*   **Measured.** [The animation engine: eight timelines recorded, sought and drawn the same way twice, a frame in under 7 ms, and the offline file unchanged](../verification/2026-12-11-the-animation-engine.md)
*   **Measured.** [The browser playthrough: the offline file of the OSI Model plays to its end and back in Google Chrome, measured by Chrome's layout, and found that the time slider did nothing](../verification/2026-12-11-the-browser-playthrough.md)
*   **Measured.** [The canvas by keyboard: the arrow keys walk the OSI Model, and a screen reader hears each object](../verification/2026-12-11-the-canvas-by-keyboard.md)
*   **Measured.** [The compiler in the browser](../verification/2026-12-11-the-compiler-in-the-browser.md)
*   **Measured.** [The dark theme: its contrast, a page that follows the system, and the size it adds](../verification/2026-12-11-the-dark-theme.md)
*   **Measured.** [The escape on a character boundary: a panic of the parser corrected, and 1.6 million mutants with no failure](../verification/2026-12-11-the-escape-on-a-character-boundary.md)
*   **Measured.** [The first asset sets: shapes and annotations, drawn in both themes and checked](../verification/2026-12-11-the-first-asset-sets.md)
*   **Measured.** [The formatter on the fixtures and on random texts](../verification/2026-12-11-the-formatter.md)
*   **Measured.** [The fuzzer: 1.6 million mutants through the whole compiler, three faults found and a fourth beside them, none left](../verification/2026-12-11-the-fuzzer.md)
*   **Measured.** [The golden playthrough: the OSI Model plays to its end and back with the same frame at its 7 checkpoints, and a leaking renderer fails](../verification/2026-12-11-the-golden-playthrough.md)
*   **Measured.** [A draft of the license review: each candidate's license file, read at its source](../verification/2026-12-11-the-license-review-draft.md)
*   **Measured.** [The lowering stage on the fixtures](../verification/2026-12-11-the-lowering-stage.md)
*   **Measured.** [The math spike: a derivation step moves its matched terms from a tree to MathJax 4.1.3 output, exactly, with no network](../verification/2026-12-11-the-math-spike.md)
*   **Measured.** [The Mermaid spike: nodes, edges, labels, participants and messages of Mermaid 12.4.1 can be addressed, with two rules an adapter must add](../verification/2026-12-11-the-mermaid-spike.md)
*   **Measured.** [The offline file plays without a network: size, requests and the security policy](../verification/2026-12-11-the-offline-file-plays-without-a-network.md)
*   **Measured.** [The offline showroom: how fast it opens and plays, and recording one tile at a time](../verification/2026-12-11-the-offline-showroom.md)
*   **Measured.** [The parser spike: the project's lossless parser against yaml-edit](../verification/2026-12-11-the-parser-spike.md)
*   **Measured.** [The player plays the OSI Model: tests, frames in Chrome, size and licenses](../verification/2026-12-11-the-player-plays-the-osi-model.md)
*   **Measured.** [The prototype for the sessions: home, studio and player in one page, every task of the first round walked through by an agent](../verification/2026-12-11-the-prototype-for-the-sessions.md)
*   **Measured.** [The renderer spike: SVG at 2,000 nodes in Chrome](../verification/2026-12-11-the-renderer-spike.md)
*   **Measured.** [The resolution stage on the fixtures and on 1,000 entities](../verification/2026-12-11-the-resolution-stage.md)
*   **Measured.** [The schema stage on the fixtures and on 1,000 entities](../verification/2026-12-11-the-schema-stage.md)
*   **Measured.** [The semantic stage on the fixtures](../verification/2026-12-11-the-semantic-stage.md)
*   **Measured.** [The slow drags: the tail after a series of compilations is other work on the machine, not V8 warming or memory](../verification/2026-12-11-the-slow-drags.md)
*   **Measured.** [The spotlight keeps its labels readable: every label of the OSI Model at 6.05:1 or more, the context behind a spotlight included](../verification/2026-12-11-the-spotlight-keeps-its-labels-readable.md)
*   **Measured.** [The WebAssembly spike: the compiler in the browser's engine](../verification/2026-12-11-the-webassembly-spike.md)
*   **Measured.** [The written plan against its schema, its size and its time](../verification/2026-12-11-the-written-plan.md)
*   **Measured.** [Transactions on the fixtures, and a drag at 1,000 entities in WebAssembly](../verification/2026-12-11-transactions.md)

## 2026-12-12

*   **Asked.** [The owner asks for a presentation mode](briefs/2026-12-12-the-owner-asks-for-a-presentation-mode.md)
*   **Asked.** [The owner asks for a thousand icons and logos](briefs/2026-12-12-the-owner-asks-for-a-thousand-icons-and-logos.md)
*   **Asked.** [The owner asks for a worktree per branch](briefs/2026-12-12-the-owner-asks-for-a-worktree-per-branch.md)
*   **Asked.** [The owner asks for every logo, loaded on demand](briefs/2026-12-12-the-owner-asks-for-every-logo-loaded-on-demand.md)
*   **Asked.** [The owner asks for technology icons and logos](briefs/2026-12-12-the-owner-asks-for-technology-icons-and-logos.md)
*   **Asked.** [The owner asks to build everything](briefs/2026-12-12-the-owner-asks-to-build-everything.md)
*   **Asked.** [The owner asks to edit every presentation](briefs/2026-12-12-the-owner-asks-to-edit-every-presentation.md)
*   **Specified.** [Design 8: Automatic layout](../architecture/designs/08-automatic-layout.md)
*   **Specified.** [Design 9: Timelines in a document](../architecture/designs/09-timelines-in-a-document.md) (drafted)
*   **Specified.** [Design 10: The studio](../architecture/designs/10-the-studio.md) (drafted)
*   **Specified.** [Design 20: The didactic pass](../architecture/designs/20-the-didactic-pass.md)
*   **Specified.** [Design 21: Bundles](../architecture/designs/21-bundles.md)
*   **Specified.** [Design 22: Scene export](../architecture/designs/22-scene-export.md)
*   **Specified.** [Design 23: Mermaid views](../architecture/designs/23-mermaid-views.md)
*   **Specified.** [Design 24: Excalidraw libraries](../architecture/designs/24-excalidraw-libraries.md)
*   **Specified.** [Design 25: The diagram gallery](../architecture/designs/25-the-diagram-gallery.md)
*   **Specified.** [Design 26: From a repository to a story](../architecture/designs/26-from-a-repository-to-a-story.md)
*   **Specified.** [Design 27: Technology icons and brand marks](../architecture/designs/27-technology-icons-and-brand-marks.md)
*   **Specified.** [Design 28: Edit a presentation](../architecture/designs/28-edit-a-presentation.md)
*   **Decided.** [0014: Automatic layout runs in the compiler and writes the places into the plan](../architecture/decisions/0014-automatic-layout-runs-in-the-compiler.md)
*   **Decided.** [0015: A timeline enters a document as LCL compiled into the plan, and no code from a document or a package runs in the player](../architecture/decisions/0015-a-timeline-enters-a-document-as-lcl-and-runs-no-code.md)
*   **Decided.** [0016: The studio is a React shell over a functional editor core, with CodeMirror, the compiler in a worker and autosave through serve](../architecture/decisions/0016-the-studio-is-a-react-shell-over-a-functional-editor-core.md)
*   **Decided.** [0026: The compiler checks what a story teaches, in a sixth pass that never refuses a story](../architecture/decisions/0026-the-compiler-checks-what-a-story-teaches-and-never-refuses-it.md)
*   **Decided.** [0027: A bundle is a strict ZIP, checked whole before it is used](../architecture/decisions/0027-a-bundle-is-a-strict-zip-checked-whole-before-use.md)
*   **Decided.** [0028: A frame exports from the renderer's SVG, and the PDF is written by hand](../architecture/decisions/0028-a-frame-exports-from-the-renderers-svg-and-the-pdf-is-written-by-hand.md)
*   **Decided.** [0029: A Mermaid file is read by a subset reader in the compiler](../architecture/decisions/0029-a-mermaid-file-is-read-by-a-subset-reader-in-the-compiler.md)
*   **Decided.** [0030: An Excalidraw library is imported by a maintainer tool](../architecture/decisions/0030-an-excalidraw-library-is-imported-by-a-maintainer-tool.md)
*   **Decided.** [0031: A library of the author's own lives in the story's folder](../architecture/decisions/0031-a-library-of-the-authors-own-lives-in-the-storys-folder.md)
*   **Decided.** [0032: A story cites its evidence in the document](../architecture/decisions/0032-a-story-cites-its-evidence-in-the-document.md)
*   **Decided.** [0033: Discovery reads TypeScript with Tree-sitter, in a crate of its own](../architecture/decisions/0033-discovery-reads-typescript-with-tree-sitter-in-a-crate-of-its-own.md)
*   **Decided.** [0034: An author's document reads a generated layer and overrides it by identifier](../architecture/decisions/0034-an-authors-document-reads-a-generated-layer-and-overrides-it-by-id.md)
*   **Decided.** [0035: A document places an asset of an imported set](../architecture/decisions/0035-a-document-places-an-asset-of-an-imported-set.md)
*   **Decided.** [0036: A repository's code runs only inside the sandbox of the operating system](../architecture/decisions/0036-a-repositorys-code-runs-only-inside-the-sandbox-of-the-operating-system.md)
*   **Decided.** [0037: An offline file carries its source and the compiler](../architecture/decisions/0037-an-offline-file-carries-its-source-and-the-compiler.md)
*   **Decided.** [0038: A product mark is drawn as its owner draws it](../architecture/decisions/0038-a-product-mark-is-drawn-as-its-owner-draws-it.md)
*   **Decided.** [0039: XML is the primary syntax of LCL, and its XSD is the normative contract of a document](../architecture/decisions/0039-xml-is-the-primary-syntax-of-lcl-and-its-xsd-the-normative-contract.md)
*   **Decided.** [0040: The technology icons are Tabler's, compiled into the compiler](../architecture/decisions/0040-the-technology-icons-are-tablers-compiled-into-the-compiler.md)
*   **Decided.** [0041: A product without a licensed logo is named by a badge](../architecture/decisions/0041-a-product-without-a-licensed-logo-is-named-by-a-badge.md)
*   **Decided.** [0042: Asset sets reach the browser as bundles loaded on demand](../architecture/decisions/0042-asset-sets-reach-the-browser-as-bundles-loaded-on-demand.md)
*   **Decided.** [0043: Every file of LCL is written in XML and checked by a generated XSD](../architecture/decisions/0043-every-file-of-lcl-is-written-in-xml-and-checked-by-a-generated-xsd.md)
*   **Decided.** [0044: The logos of products are held as trademarks, outside the project's licenses](../architecture/decisions/0044-the-logos-of-products-are-held-as-trademarks-outside-the-projects-licenses.md)
*   **Measured.** [A bundle opened in the studio](../verification/2026-12-12-a-bundle-opened-in-the-studio.md)
*   **Measured.** [Add a box and add a scene](../verification/2026-12-12-add-a-box-and-a-scene.md)
*   **Measured.** [Adding a choice](../verification/2026-12-12-adding-a-choice.md)
*   **Measured.** [Adding an action](../verification/2026-12-12-adding-an-action.md)
*   **Measured.** [Align and distribute on the canvas](../verification/2026-12-12-align-and-distribute-on-the-canvas.md)
*   **Measured.** [The asset sets loaded on demand](../verification/2026-12-12-asset-sets-loaded-on-demand.md)
*   **Measured.** [Assets on a canvas](../verification/2026-12-12-assets-on-a-canvas.md)
*   **Measured.** [Automatic layout: 50 boxes in 0.15 ms natively and 0.34 ms in WebAssembly, the same places on every run, and 18.8 kilobytes more of compiler](../verification/2026-12-12-automatic-layout.md)
*   **Measured.** [Bundles: the golden presentations pack into about 3 to 4 KB, a bundle of 8 MB of sources is checked in 39 ms, and every hostile archive of the tests is refused](../verification/2026-12-12-bundles.md)
*   **Measured.** [Connector routing: 50 boxes laid out and routed in 0.18 ms natively and 0.45 ms in WebAssembly, every route clear of every box, and 7.6 kilobytes more of compiler](../verification/2026-12-12-connector-routing.md)
*   **Measured.** [Editing a presentation](../verification/2026-12-12-editing-a-presentation.md)
*   **Measured.** [Editing text on the canvas](../verification/2026-12-12-editing-text-on-the-canvas.md)
*   **Measured.** [Editor checks from the XSD: LemMinX 0.40.1, the server of the Red Hat XML extension, validates and completes a document that names the XSD by a relative path, and cannot find the XSD at the address on GitHub, which answers 404](../verification/2026-12-12-editor-checks-from-the-xsd.md)
*   **Measured.** [Excalidraw libraries: eight drawings import into a set of 5,573 bytes in 6 ms, a library at the limits of 500 items and 20,000 elements in 390 ms, and every hostile file is refused](../verification/2026-12-12-excalidraw-libraries.md)
*   **Measured.** [Mermaid views in the studio](../verification/2026-12-12-mermaid-views-in-the-studio.md)
*   **Measured.** [Mermaid views: a flowchart of 500 nodes and 1,000 edges builds in 16 ms and a sequence of 64 participants and 2,000 messages in 16 ms, the Kubernetes scenes play in Chrome, and the compiler's module grows by 45,504 bytes with gzip](../verification/2026-12-12-mermaid-views.md)
*   **Measured.** [The name badges of 3,537 products](../verification/2026-12-12-name-badges.md)
*   **Measured.** [Pan and zoom on the canvas](../verification/2026-12-12-pan-and-zoom-on-the-canvas.md)
*   **Measured.** [The logos of 3,477 products](../verification/2026-12-12-product-logos.md)
*   **Measured.** [Product marks in their owner's color](../verification/2026-12-12-product-marks.md)
*   **Measured.** [Scene export: the last scene of the OSI Model exports as an SVG of 8 KB in under 1 ms, a PNG of 3,840 by 2,160 pixels in 132 ms and a PDF of 10 KB in 2 ms, and Poppler and Ghostscript read the PDF](../verification/2026-12-12-scene-export.md)
*   **Measured.** [Snapping on the canvas](../verification/2026-12-12-snapping-on-the-canvas.md)
*   **Measured.** [A thousand technology icons, and the licenses of logos](../verification/2026-12-12-technology-icons.md)
*   **Measured.** [The asset drawer](../verification/2026-12-12-the-asset-drawer.md)
*   **Measured.** [The code editor of the studio](../verification/2026-12-12-the-code-editor-of-the-studio.md)
*   **Measured.** [The connection on the canvas](../verification/2026-12-12-the-connection-on-the-canvas.md)
*   **Measured.** [The diagram gallery: three references compile with no diagnostic, give their fidelity reports, and play to their last scene in the showroom](../verification/2026-12-12-the-diagram-gallery.md)
*   **Measured.** [The didactic pass: 0.43 ms natively and about 0.6 ms in WebAssembly for a story of 500 entities and 100 scenes, after a first version that took 31 ms](../verification/2026-12-12-the-didactic-pass.md)
*   **Measured.** [The drag of a moved box](../verification/2026-12-12-the-drag-of-a-moved-box.md)
*   **Measured.** [The first steps](../verification/2026-12-12-the-first-steps.md)
*   **Measured.** [The handles on the canvas](../verification/2026-12-12-the-handles-on-the-canvas.md)
*   **Measured.** [The home page](../verification/2026-12-12-the-home-page.md)
*   **Measured.** [The inspector](../verification/2026-12-12-the-inspector.md)
*   **Measured.** [The lanes of a choice](../verification/2026-12-12-the-lanes-of-a-choice.md)
*   **Measured.** [The compiler's module across platforms: the same sources give 838,922 bytes on an Apple laptop and 839,679 on Linux, and arm64 and x86-64 Linux differ too, so the studio's check compares the fingerprint of the sources](../verification/2026-12-12-the-module-across-platforms.md)
*   **Measured.** [The moments of a scene](../verification/2026-12-12-the-moments-of-a-scene.md)
*   **Measured.** [The move on the canvas](../verification/2026-12-12-the-move-on-the-canvas.md)
*   **Measured.** [The same story twice](../verification/2026-12-12-the-same-story-twice.md)
*   **Measured.** [The sandbox of explore](../verification/2026-12-12-the-sandbox-of-explore.md)
*   **Measured.** [The selection in the studio](../verification/2026-12-12-the-selection-in-the-studio.md)
*   **Measured.** [The session of the compiler in WebAssembly](../verification/2026-12-12-the-session-of-the-compiler-in-webassembly.md)
*   **Measured.** [The shell of the studio](../verification/2026-12-12-the-shell-of-the-studio.md)
*   **Measured.** [The slide show in Firefox 162 and WebKit 27.2: F5 gives real full screen in both, the canvas is letterboxed, every key of the map answers, the toolbar hides after 3 seconds, and a frame without full screen falls back to the window](../verification/2026-12-12-the-slide-show-in-firefox-and-webkit.md)
*   **Measured.** [The slide show: F5 puts the OSI Model in full screen in Chrome 158, letterboxed between two black bands of 40 pixels, every key of the map answers, and Escape ends the show and full screen together](../verification/2026-12-12-the-slide-show.md)
*   **Measured.** [The sources of technology marks and icons, read at their sources](../verification/2026-12-12-the-sources-of-technology-marks.md)
*   **Measured.** [The storyboard](../verification/2026-12-12-the-storyboard.md)
*   **Measured.** [The tests that failed at random](../verification/2026-12-12-the-tests-that-failed-at-random.md)
*   **Measured.** [The turn on the canvas](../verification/2026-12-12-the-turn-on-the-canvas.md)
*   **Measured.** [The write of serve](../verification/2026-12-12-the-write-of-serve.md)
*   **Measured.** [Two hundred bindings a frame](../verification/2026-12-12-two-hundred-bindings-a-frame.md)

## 2026-12-13

*   **Asked.** [The owner asks for a presentation of the flows of a repository](briefs/2026-12-13-the-owner-asks-for-a-presentation-of-the-flows.md)
*   **Asked.** [The owner asks for drawings with hooks](briefs/2026-12-13-the-owner-asks-for-drawings-with-hooks.md)
*   **Asked.** [The owner asks for the best of the drawing tools](briefs/2026-12-13-the-owner-asks-for-the-best-of-the-drawing-tools.md)
*   **Asked.** [The owner asks for the icons of the clouds and takes the risk of their terms](briefs/2026-12-13-the-owner-asks-for-the-icons-of-the-clouds-and-takes-the-risk.md)
*   **Specified.** [Design 29: Presentations of the flows of a repository](../architecture/designs/29-presentations-of-the-flows.md)
*   **Specified.** [Design 30: Drawings with hooks](../architecture/designs/30-drawings-with-hooks.md)
*   **Decided.** [0045: The manifest of an asset set is XML, checked by an XSD of its own](../architecture/decisions/0045-the-manifest-of-an-asset-set-is-xml-checked-by-an-xsd-of-its-own.md)
*   **Decided.** [0046: The icons of the clouds and the logos in color keep their owners' colors](../architecture/decisions/0046-the-icons-of-the-clouds-and-the-logos-in-color-keep-their-owners-colors.md)
*   **Decided.** [0047: Drawings are read by readers in the compiler, and their tags open hooks](../architecture/decisions/0047-drawings-are-read-by-readers-in-the-compiler-and-open-hooks.md)
*   **Decided.** [0048: Explore captures the running application with a headless Chromium in the sandbox](../architecture/decisions/0048-explore-captures-the-running-application-with-a-headless-chromium-in-the-sandbox.md)
*   **Decided.** [0049: An agent proposes a change as a file that only a person applies](../architecture/decisions/0049-an-agent-proposes-a-change-as-a-file-that-only-a-person-applies.md)
*   **Measured.** [The asset manifests in XML](../verification/2026-12-13-asset-manifests-in-xml.md)
*   **Measured.** [BPMN views](../verification/2026-12-13-bpmn-views.md)
*   **Measured.** [Drawing the size of a box, and the field of a text](../verification/2026-12-13-drawing-the-size-of-a-box.md)
*   **Measured.** [Draw.io views](../verification/2026-12-13-drawio-views.md)
*   **Measured.** [Excalidraw views](../verification/2026-12-13-excalidraw-views.md)
*   **Measured.** [Hooks that open a view and dive](../verification/2026-12-13-hooks.md)
*   **Measured.** [Hooks that show a picture](../verification/2026-12-13-image-hooks.md)
*   **Measured.** [The capture of the checkout page](../verification/2026-12-13-the-capture-of-the-checkout-page.md)
*   **Measured.** [The facts of a repository](../verification/2026-12-13-the-facts-of-a-repository.md)
*   **Measured.** [The language fixtures in XML](../verification/2026-12-13-the-fixtures-in-xml.md)
*   **Measured.** [The icons of the clouds and the logos in color](../verification/2026-12-13-the-icons-of-the-clouds.md)
*   **Measured.** [The inspector edits lists of parts](../verification/2026-12-13-the-inspector-edits-lists-of-parts.md)
*   **Measured.** [The inspector in the spelling of the document](../verification/2026-12-13-the-inspector-in-the-spelling-of-the-document.md)
*   **Measured.** [The sweep of a large repository](../verification/2026-12-13-the-sweep-of-a-large-repository.md)
*   **Measured.** [The tools for agents, driven over the protocol](../verification/2026-12-13-the-tools-for-agents.md)
*   **Measured.** [The tools of the canvas and the place of the words, in one session](../verification/2026-12-13-the-tools-of-the-canvas.md)
*   **Measured.** [The usability of the canvas, in five sessions](../verification/2026-12-13-usability-of-the-canvas.md)

## 2026-12-14

*   **Asked.** [The owner asks for the style menu of Excalidraw](briefs/2026-12-14-the-owner-asks-for-the-style-menu-of-excalidraw.md)
*   **Specified.** [Design 11: Structure on the canvas](../architecture/designs/11-structure-on-the-canvas.md)
*   **Measured.** [Accept in the studio, from a proposal of an agent to the document](../verification/2026-12-14-accept-in-the-studio.md)
*   **Measured.** [The drill-downs of a BPMN view](../verification/2026-12-14-bpmn-drill-downs.md)
*   **Measured.** [Explore asks before it runs a repository's code](../verification/2026-12-14-explore-asks-first.md)
*   **Measured.** [Finding the way: the corner, the minimap, Find, the palette and the keys](../verification/2026-12-14-finding-the-way.md)
*   **Measured.** [Hooks opened by hand](../verification/2026-12-14-hooks-by-hand.md)
*   **Measured.** [Making from what is selected: the connected copy, the pad and the menu of the right button](../verification/2026-12-14-making-from-what-is-selected.md)
*   **Measured.** [The asset drawer without its megabytes](../verification/2026-12-14-the-asset-drawer-without-its-megabytes.md)
*   **Measured.** [The refund journey, played in Chrome](../verification/2026-12-14-the-refund-journey.md)
*   **Measured.** [The route of a connector: bends, fixed sides, an end moved, and a route around](../verification/2026-12-14-the-route-of-a-connector.md)
*   **Measured.** [The style panel and the main menu](../verification/2026-12-14-the-style-panel-and-the-main-menu.md)
*   **Measured.** [The tools of drawing: Hand, Diamond, Ellipse, Line, Draw, the Eraser and the lock](../verification/2026-12-14-the-tools-of-drawing.md)
*   **Measured.** [The traps of the sample reach no file, and a proposal holds no secret](../verification/2026-12-14-the-traps-of-the-sample-reach-no-file.md)

## 2026-12-15

*   **Asked.** [The owner asks for the feel of Excalidraw and draw.io](briefs/2026-12-15-the-owner-asks-for-the-feel-of-excalidraw-and-draw-io.md)
*   **Specified.** [Design 12: A library and a replaced shape](../architecture/designs/12-a-library-and-a-replaced-shape.md)
*   **Specified.** [Design 13: Out of the studio](../architecture/designs/13-out-of-the-studio.md)
*   **Specified.** [Design 14: The drawn look](../architecture/designs/14-the-drawn-look.md)
*   **Measured.** [A library and a replaced shape: boxes kept for any document, and a drawing put in place](../verification/2026-12-15-a-library-and-a-replaced-shape.md)
*   **Measured.** [Out of the studio: a picture of what is selected, the panels hidden, and only viewing](../verification/2026-12-15-out-of-the-studio.md)
*   **Measured.** [Structure on the canvas: containers, lanes, the lock, the layers and Space](../verification/2026-12-15-structure-on-the-canvas.md)
*   **Measured.** [The color picker, the edges and the opacity of the style panel](../verification/2026-12-15-the-color-picker-of-the-style-panel.md)
*   **Measured.** [The drawn look: hatching, lines by hand and the family of the font](../verification/2026-12-15-the-drawn-look.md)
*   **Measured.** [The magnet of a connector](../verification/2026-12-15-the-magnet-of-a-connector.md)

## 2026-12-16

*   **Measured.** [The player inside a page](../verification/2026-12-16-the-player-inside-a-page.md)

## 2026-12-23

*   **Asked.** [The owner asks for MCP for lonely-chart and lonely-wiki](briefs/2026-12-23-the-owner-asks-for-mcp-for-lonely-chart-and-lonely-wiki.md)

## 2026-12-24

*   **Decided.** [0050: An agent starts a story as a new file and changes one only by a proposal](../architecture/decisions/0050-an-agent-starts-a-story-as-a-new-file-and-changes-one-only-by-a-proposal.md)
*   **Measured.** [An agent writes a story through the server, and the kit is validated](../verification/2026-12-24-an-agent-writes-a-story-through-the-server.md)
