---
title: "Verification notes"
type: index
area: verification
date: 2026-12-10
summary: "The register of what was measured, by date."
---

# Verification notes

A verification note records one measurement: what was run, on what, the result and what it
does not cover. Its file name starts with its day.

The first notes come from the spikes of Phase 0 of [the roadmap](../project/roadmap.md):
the parser, the WebAssembly boundary, the renderer, Mermaid, mathematics, the license review
and the usability sessions.

| Day | Note | Result |
|---|---|---|
| 2026-12-12 | [Excalidraw libraries](2026-12-12-excalidraw-libraries.md) | Eight drawings import into a set of 5,573 bytes in 6 ms, a library at the limits of 500 items in 390 ms, and each of 11 hostile files is refused whole |
| 2026-12-12 | [Mermaid views in the studio](2026-12-12-mermaid-views-in-the-studio.md) | The studio draws the view of fixture 82 from its Mermaid file, where it drew a note with `LCL-R042`, and sees an edit of that file alone at the next read; the read, which now compiles the document, answers an unchanged one in 0.36 to 0.84 ms |
| 2026-12-12 | [The compiler's module across platforms](2026-12-12-the-module-across-platforms.md) | The same sources give 838,922 bytes on an Apple laptop and 839,679 on Linux, and arm64 and x86-64 Linux differ, because cargo hashes the compiling platform into the symbols; the studio's check compares the fingerprint of the sources instead |
| 2026-12-12 | [Mermaid views](2026-12-12-mermaid-views.md) | A flowchart of 500 nodes and 1,000 edges and a sequence of 64 participants and 2,000 messages each build in 16 ms with the process; the Kubernetes scenes play in Chrome 158; the compiler's module 45,504 bytes larger with gzip, and no Mermaid code ships |
| 2026-12-12 | [Scene export](2026-12-12-scene-export.md) | The last scene of the OSI Model exports as an SVG of 8,018 bytes in 0.5 ms, a PNG of 3,840 by 2,160 pixels in 132 ms and a PDF of 10,300 bytes in 1.5 ms in Chrome 158; Poppler and Ghostscript read the PDF, and the PNG passes the policy of the offline file |
| 2026-12-12 | [The shell of the studio](2026-12-12-the-shell-of-the-studio.md) | The studio opens the OSI Model in Chrome with a clean console under its policy, follows an edit and a break of the file within one read, and its compiler's module is the same bytes from two folders |
| 2026-12-12 | [The write of serve](2026-12-12-the-write-of-serve.md) | Fixture 2 saved through `serve` is the same bytes on disk; each of 14 unsafe requests, one a defense, is refused with its status and leaves every file as it was |
| 2026-12-12 | [Bundles](2026-12-12-bundles.md) | The golden presentations pack into 3,159 and 3,940 bytes; 8 MB of sources written in 324 ms and checked in 39 ms, after a first version at 748 and 74 ms; more than 70 hostile archives refused, each with its code |
| 2026-12-12 | [The didactic pass](2026-12-12-the-didactic-pass.md) | 0.03 ms on each golden presentation and 0.43 ms on 500 entities and 100 scenes natively, about 0.6 ms more in WebAssembly, after a first version at 31 ms; the predicted findings on the golden presentations; the compiler 13,396 bytes larger with gzip |
| 2026-12-12 | [The session of the compiler in WebAssembly](2026-12-12-the-session-of-the-compiler-in-webassembly.md) | The native answer at every step of seven edits and their undo on every fixture, each undo exact; a drag at 1,000 entities in 4.5 ms in V8, none of 800 over 16; the module 56,216 bytes larger with gzip |
| 2026-12-12 | [Connector routing](2026-12-12-connector-routing.md) | 50 boxes laid out and routed in 0.18 ms natively and 0.45 ms more in WebAssembly, 200 in 0.94 and 2.9 ms; every route orthogonal, from side to side and clear of every box; the compiler 7,605 bytes larger with gzip |
| 2026-12-12 | [Automatic layout](2026-12-12-automatic-layout.md) | 50 boxes laid out in 0.15 ms natively and 0.34 ms more in WebAssembly, 200 in 0.85 and 2.2 ms; the same places on every run and in both builds; the compiler 18,801 bytes larger with gzip |
| 2026-12-11 | [The spotlight keeps its labels readable](2026-12-11-the-spotlight-keeps-its-labels-readable.md) | A spotlight dims the shape and turns the label to the muted color: every label of the OSI Model at 6.05:1 or more in light and 7.23:1 in dark, none left out of the check |
| 2026-12-11 | [The escape on a character boundary](2026-12-11-the-escape-on-a-character-boundary.md) | An escape cut by a character of several bytes made the parser panic, and is `LCL-P016` now; eight seeds give 1.6 million mutants with no failure |
| 2026-12-11 | [Groups and pan](2026-12-11-groups-and-pan.md) | Six new fixtures give their diagnostics; a pan with the duration and easing of a move keeps the camera on the moving target to 1.1 × 10⁻¹³ units at its scale; a frame of the OSI Model takes a median of 0.02 ms; the fuzzer found a panic of the parser that `develop` already had |
| 2026-12-11 | [The offline showroom](2026-12-11-the-offline-showroom.md) | The file paints in 152 to 192 ms and loads in 269 to 394 ms in Chrome; a recorded tile plays at 9.2 ms between frames at the 95th percentile; recording one tile per task brings the longest freeze of a walk down the page from 309 to 201 ms |
| 2026-12-11 | [The animation engine](2026-12-11-the-animation-engine.md) | Eight timelines give the same frame at the same time forward, backward and recorded again, the slowest frame takes 6.8 ms in Node, and the offline file stays at 61,219 bytes |
| 2026-12-11 | [The compiler in the browser](2026-12-11-the-compiler-in-the-browser.md) | The native answer on all 30 fixtures and the OSI Model in Chrome; a module of 129,514 bytes with gzip that starts in 1.2 ms and compiles 1,000 entities in 8.3 ms, against 5.2 natively |
| 2026-12-11 | [The prototype for the sessions](2026-12-11-the-prototype-for-the-sessions.md) | Home, studio and player in one clickable page with the real tokens; each of the five tasks of the first round can be completed |
| 2026-12-11 | [The browser playthrough](2026-12-11-the-browser-playthrough.md) | The offline file of the OSI Model plays to its end and back in Google Chrome, under its policy, with every label in its shape and every text at its contrast; the time slider did nothing, and is corrected |
| 2026-12-11 | [The math spike](2026-12-11-the-math-spike.md) | A derivation step written as a tree moves its matched terms onto MathJax 4.1.3 output exactly, found by `\cssId`, with no network |
| 2026-12-11 | [The Mermaid spike](2026-12-11-the-mermaid-spike.md) | Mermaid 12.4.1 names nodes, edges, labels and participants by the source on every render and after an edit; messages need sender, receiver and rank; colliding edge names stop it from rendering |
| 2026-12-11 | [The slow drags](2026-12-11-the-slow-drags.md) | The slow drags after a series of compilations come back only with other work on the machine: 1 of 10,000 over 16 ms on a quiet machine, a third with every core busy; memory growth and V8 warming ruled out |
| 2026-12-11 | [The fuzzer](2026-12-11-the-fuzzer.md) | 1.6 million mutants of the fixtures through the whole compiler from eight seeds, after correcting three faults it found and a fourth beside them; 1,500 a run of `make check` |
| 2026-12-11 | [The accessibility checks](2026-12-11-the-accessibility-checks.md) | Eight states of the player pass the criteria of WCAG 2.2 a machine can judge; a page breaking each rule gives the nine problems expected; written in the test since axe-core waits for the license review |
| 2026-12-11 | [The golden playthrough](2026-12-11-the-golden-playthrough.md) | The OSI Model plays to its end and back with the same drawing at its 7 checkpoints as a jump gives, 13 comparisons; the frames are kept in a file; a renderer that leaks nodes fails |
| 2026-12-11 | [Exploring](2026-12-11-exploring.md) | In Chrome a viewer selected a layer, followed its relation into the view Models and returned with Escape to the same frame; the runtime test finds the same frame after exploring at 24 positions; three faults corrected; 1,891 bytes more with gzip |
| 2026-12-11 | [A plan dropped on the page](2026-12-11-a-plan-dropped-on-the-page.md) | In Chrome a dropped plan of the OSI Model played with the address unchanged, and a wrong file was named with **Open a plan**; three faults found and corrected; 736 bytes more with gzip |
| 2026-12-11 | [The canvas by keyboard](2026-12-11-the-canvas-by-keyboard.md) | In Chrome the arrow keys walked the OSI Model to the message and the status line said it, with the story unmoved; the dashed ring reads beside a spotlight in both themes; 1,124 bytes more with gzip |
| 2026-12-11 | [The first asset sets](2026-12-11-the-first-asset-sets.md) | `shapes` and `annotations` pass the content check with 20 assets; every asset reads in both themes, at 7.00:1 or more for shapes and 5.59:1 or more for annotations, once the ring was redrawn |
| 2026-12-11 | [The dark theme](2026-12-11-the-dark-theme.md) | Every pair of the dark theme passes, the closest at 3.74:1 for a border and 4.09:1 for a dimmed label; in Chrome the page loaded dark with the system; both themes add 456 bytes with gzip to the offline file |
| 2026-12-11 | [Serve](2026-12-11-serve.md) | The page of the OSI Model, compiled per request, in a median of 0.68 ms; every refusal of the threat model as specified (421, 404, 405); a folder played in Chrome and an edit shown after a reload |
| 2026-12-11 | [Speed and reverse](2026-12-11-speed-and-reverse.md) | Backward at 2×, the OSI Model goes back through its six scenes in order to the start in 10.8 seconds, a median of 8.3 ms between frames and 2 of 1,294 above 17 ms; 3 new tests |
| 2026-12-11 | [The offline file plays without a network](2026-12-11-the-offline-file-plays-without-a-network.md) | The OSI Model in one file of 66,661 bytes, 13,496 with gzip; from the disk it shows the story; served alone it makes one request, plays to the end, refuses a request from the page and raises no violation of its policy |
| 2026-12-11 | [The player plays the OSI Model](2026-12-11-the-player-plays-the-osi-model.md) | In Chrome, a median of 8.3 ms between frames and 2 of 2,619 above 17 ms, 0.106 ms a frame, 11.1 kilobytes compressed, 37 tests, 79 npm packages with allowed licenses, and six defects seen and corrected |
| 2026-12-11 | [The written plan](2026-12-11-the-written-plan.md) | 13 plans conform to the generated schema; the OSI Model in 32,916 bytes, 2,041 with gzip; 1,000 entities written in 0.32 ms; a scene's own view was ignored, now corrected |
| 2026-12-11 | [The renderer spike](2026-12-11-the-renderer-spike.md) | SVG at 2,000 labeled nodes: 24 to 36 frames a second as drawn, 93 to 104 with labels by level of detail and culled to the view, a morph at 56 with one transform a node, and the same frame on every seek |
| 2026-12-11 | [A draft of the license review](2026-12-11-the-license-review-draft.md) | 44 license files read at the source: d3-ease is BSD-3-Clause and PlantUML has an MIT build, and ELK.js, Draw.io, bpmn-js and Lightweight Charts bring terms the plan follows |
| 2026-12-11 | [Transactions](2026-12-11-transactions.md) | 5,009 operations on the fixtures with exact inverses, 100 renames that keep every diagnostic, and a drag at 1,000 entities in a median of 11.0 to 12.0 ms in V8, with a slow tail right after a series of compilations |
| 2026-12-11 | [The formatter](2026-12-11-the-formatter.md) | The meaning, comments and diagnostics kept on 23 fixtures and 5,437 random texts, idempotent, 11.4 ms for 1,000 entities |
| 2026-12-11 | [The WebAssembly spike](2026-12-11-the-webassembly-spike.md) | The compiler built unchanged for WebAssembly: 99 kilobytes with gzip, 0.3 ms to start, 5.1 ms for 1,000 entities in V8, and the native output on all 30 fixtures |
| 2026-12-11 | [The lowering stage](2026-12-11-the-lowering-stage.md) | The exact diagnostic of fixture 5, a plan for every valid fixture and none for an invalid one, and 4.2 ms for the whole compile on 1,000 entities |
| 2026-12-11 | [The semantic stage](2026-12-11-the-semantic-stage.md) | Exact diagnostics on fixtures 29 and 30, none on the valid ones, and 4.0 ms for every built stage on 1,000 entities |
| 2026-12-11 | [The resolution stage](2026-12-11-the-resolution-stage.md) | Exact diagnostics on fixtures 26 to 28, the Mermaid file of fixture 11 found in its folder, and 4.2 ms for the three stages on 1,000 entities |
| 2026-12-11 | [The schema stage](2026-12-11-the-schema-stage.md) | Exact diagnostics on the schema fixtures, none on the valid ones, and 4.1 ms for parse and schema of 1,000 entities |
| 2026-12-11 | [The parser spike](2026-12-11-the-parser-spike.md) | The project's parser gives the exact diagnostics of the 7 parse fixtures, writes all 30 back byte for byte, and reads 1,000 entities in 3.5 ms. yaml-edit writes them back but gives none of the subset's diagnostics |
