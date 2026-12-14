---
title: "Architecture"
type: index
area: architecture
date: 2026-12-10
summary: "How lonely-chart is to be built: the parts, the repository, the designs and the decision records."
---

# Architecture

| Page | What the reader finds |
|---|---|
| [The architecture](architecture.md) | One compiler, one runtime, one renderer, the clients that change a document through transactions, and the state of each candidate dependency |
| [The compiler](compiler.md) | How `crates/lcl` is built: its passes, the lossless syntax tree, how the parser reads the subset, and the rules it keeps |
| [The runtime and the player](runtime-and-player.md) | How the player turns a plan and a time into a frame: the position, the state of a scene, the frame, the SVG renderer, the one clock and the offline file |
| [The animation engine](animation-engine.md) | How the runtime records a program of objects and animations, after Manim, into a timeline that gives the same frame at the same time |
| [The design system](design-system.md) | How the studio's controls are made: tokens as CSS variables, behavior and states from React Aria, each state in the showroom |
| [The editor's core](editor.md) | How the studio keeps one document: a mirror of the compiler's session, the last plan kept by patches, the selection by path and one history for every edit |
| [The shell of the studio](studio.md) | How the studio is put together: a React page over the editor's core, the compiler in a worker, the canvas drawn by the renderer, carried in the binary and served by `serve` |
| [Discovery](discovery.md) | How a repository is read: the sweep of every file, the analyzers that turn files into facts, and the tracer that follows each flow from its entry point |
| [The threat model](threat-model.md) | What a hostile document, folder, package, diagram, repository or prompt can do, every entry point, and the defense of each, built or planned |
| [The monorepo](monorepo.md) | The layout of the repository, the asset bank, the component libraries, the diagram gallery, the examples, and the rules its content follows |
| [Designs](designs/README.md) | The specification of each part |
| [Decision records](decisions/README.md) | The choices that are expensive to reverse, each with its status |
