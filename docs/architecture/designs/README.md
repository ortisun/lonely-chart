---
title: "Designs"
type: index
area: architecture
date: 2026-12-10
summary: "The specification of each part of lonely-chart, in the order they were written."
---

# Designs

| Number | Design | Status |
|---|---|---|
| 1 | [The Lonely Chart Language](01-the-lonely-chart-language.md): the shape of a document, identity, typed values, expressions, the pipeline, transactions, file formats | Partly built |
| 2 | [The studio and the player](02-the-studio-and-the-player.md): the surfaces, the flows, the first editor, the modes, the design system, accessibility | Drafted |
| 3 | [The LCL subset of YAML and the language fixtures](03-the-lcl-subset-of-yaml-and-the-language-fixtures.md): what the parser accepts and refuses, its limits, how a value gets its type, the shape of a diagnostic, the 30 fixtures | Built |
| 4 | [The canonical form of LCL and the formatter](04-the-canonical-form.md): the order of keys, indentation, quoting, flow and block, comments and blank lines, and what the formatter refuses | Built |
| 5 | [Transactions](05-transactions.md): paths of keys and identifiers, the operations as splices of the text, the refusal, the inverse and the patch of the plan | Built |
| 6 | [Groups and pan](06-groups-and-pan.md): a group of appearances that actions take as one, and a pan of the camera at the same scale; approved with changes and built | Built |
| 7 | [The animation engine](07-the-animation-engine.md): objects, animations, the stage, steps and the timeline, marks and paints, the camera, the ports for text and TeX, after Manim | Built |
| 8 | [Automatic layout](08-automatic-layout.md): the compiler places the boxes of a canvas view that write no `at`, in layers and in integers, routes their connectors around the boxes between, and writes both into the plan; the layout of groups is not built | Built in part |
| 9 | [Timelines in a document](09-timelines-in-a-document.md): a timeline of the animation engine enters a document as LCL compiled into the plan, its updaters as signals and bindings, its kinds from official libraries, and no code runs in the player; decided on paper, built in milestone 5 | Drafted |
| 10 | [The studio](10-the-studio.md): how the studio of milestone 2 is built, a React shell over a functional editor core, CodeMirror, the compiler in a worker, autosave through `serve`, and the rules of the canvas, the inspector and the storyboard | Drafted |
| 11 | [Structure on the canvas](11-structure-on-the-canvas.md): a container is a group with its own place, size and title; membership follows the drop; a lane under a container; the lock in the document; a panel of the layers and a tool that makes room | Built |
| 12 | [A library and a replaced shape](12-a-library-and-a-replaced-shape.md): the author's library kept in the browser and placed from the asset drawer in any document; a box drawn with an asset in place, its connections kept | Built |
| 13 | [Out of the studio](13-out-of-the-studio.md): what is selected exported as a PNG or an SVG from a dialog that shows it first, a mode without panels, and a mode to only view that writes nothing | Built |
| 14 | [The drawn look](14-the-drawn-look.md): a fill of hatching, a line drawn by hand and the family of the font, as three keys of an appearance, drawn the same each time | Built |
| 20 | [The didactic pass](20-the-didactic-pass.md): a sixth pass of the compiler checks what a story teaches, without a model, along every path: objectives covered, at most seven new things a scene, nothing used before it is shown; never an error | Built |
| 21 | [Bundles](21-bundles.md): a story moves to another machine as a strict ZIP with a manifest of checksums, checked whole in memory before it is used, every refusal a code `LCL-R020` to `LCL-R032`; the bundle of a library is not built | Built |
| 22 | [Scene export](22-scene-export.md): the frame on screen exports from the player as an SVG drawn by the renderer, a PNG drawn from it, and a PDF written by hand from its elements, from a menu button Export frame | Built |
| 23 | [Mermaid views](23-mermaid-views.md): a view drawn from a Mermaid flowchart or sequence diagram by a strict subset reader in the compiler, with labels as text, limits on every count, and appearances that name its parts by node and edge | Built |
| 24 | [Excalidraw libraries](24-excalidraw-libraries.md): an Excalidraw library imported as a new asset set by a maintainer tool, each item drawn clean in the theme's color, what an asset cannot hold dropped and reported, with limits on every count. Built |
| 25 | [The diagram gallery](25-the-diagram-gallery.md): one small, correct reference for each notation the compiler reads, a document, its native file and a fidelity report a test compares, shown in the showroom and copied by authors. Built |
| 26 | [From a repository to a story](26-from-a-repository-to-a-story.md): milestone 4, a runnable sample repository with two planted traps, evidence records a story cites with a class that fits their kind, and the steps from discovery to a generated story that stays true. Partly built |
| 27 | [Technology icons and brand marks](27-technology-icons-and-brand-marks.md): official sets by domain that hold concepts and the marks of products drawn as their owners draw them, a set of the author's own in the story's folder imported in the studio as Excalidraw does, a public catalog, and kits that join components with their drawings | Partly built |
| 28 | [Edit a presentation](28-edit-a-presentation.md): the source of a story beside its stage in the player of `serve` and in the offline file, compiled as it is typed, saved to the folder or to a new copy of the file, the story going on at the same moment | Built |
| 29 | [Presentations of the flows of a repository](29-presentations-of-the-flows.md): a sweep gives every file of a repository at its revision a kind and reports what no analyzer read; analyzers turn files into facts, a tracer follows each flow from an entry point the code declares, recipes draw the map, the record, its states, the shared path, each sequence and its decisions, a pattern orders the slides within a budget, and skills for agents propose words for an audience that only the person accepts | Drafted |
| 30 | [Drawings with hooks](30-drawings-with-hooks.md): Excalidraw, Draw.io and BPMN files as views of a story, read by readers in the compiler from allowlists with the notation kept; tags written in each tool's own interface; hooks that open an image, a diagram or a sub-diagram entered by a dive, played by a story and opened by a viewer by their marks | Drafted |

The numbers 11 to 19 are kept for the designs of the studio and 20 to 29 for milestones 3
and 4, which are built at the same time, so two branches never take one number.

The next designs are written when their milestone starts: the visual runtime and the
renderer contract. The tools for agents are specified in design 29.
