---
title: "0014: Automatic layout runs in the compiler and writes the places into the plan"
type: decision
area: architecture
number: 14
status: accepted
date: 2026-12-12
---

# 0014: Automatic layout runs in the compiler and writes the places into the plan

Status: accepted on 2026-12-12 by an agent, under the owner's delegation of the pending
decisions ([the brief](../../project/briefs/2026-12-11-the-owner-delegates-the-pending-decisions.md):
"Decida por mim. Use os melhores experts na decisao."), after two independent reviews, one
by an expert in graph drawing and one by an architect of this repository, which reached it
apart. The owner may reverse it. It answers the last consequence of
[decision record 13](0013-one-engine-records-timelines-after-manim-in-the-runtime.md), that
milestone 2 chooses one engine of graph layout, and it changes the row Layout of
[the architecture](../architecture.md), "graph layout through ELK", and its row of ELK.js.

**Context.** Milestone 2 of [the roadmap](../../project/roadmap.md) asks that automatic
layout arrange a graph the author did not position. A canvas appearance without `at` was
drawn at (0, 0). The architecture planned graph layout in the runtime through ELK.js, under
EPL-2.0, and decision record 13 brought in `d3-force` and `d3-hierarchy` for the engine's
graph object, with the note that milestone 2 keeps one engine of graph layout, not two.

**Problem.** Where the places are computed decides what the plan holds, whether the canvas
of the studio and the player can differ, what a transaction returns, the size of the offline
file and which licenses ship with a story. Authors will store documents that lean on it, so
it is expensive to reverse.

**Decision.** Lowering, in `crates/lcl`, lays out the boxes of each canvas view that write no
`at`, with a layered layout of the project's own, after Sugiyama, that computes in integers
and breaks every tie by the order written. It writes each place in its own field of the
plan, `placed`, beside the `properties` the document wrote. An optional `layout` on a canvas
view names the direction of the relations, `down` by default. The runtime draws a box at its
`at`, otherwise at its `placed`, and computes no layout. ELK.js is not adopted, and the D3
modules stay the mathematics of the animation engine.

**Alternatives.**

*   **Layout in the runtime through ELK.js.** The plan would lack positions, against
    [decision record 10](0010-the-compiled-plan-is-versioned-json-generated-from-the-rust-types.md),
    which writes defaults into the plan so that the player never guesses. Its interface is
    asynchronous, so a frame would stop being a function of the plan and the time alone, and
    a transaction could not return where a new box lands. It is about 1.4 MB, which a single
    offline file of 68 kilobytes cannot carry, and the license review asks that it ship in a
    file of its own, which a single-file story cannot do.
*   **Layout in the runtime through `d3-hierarchy` or `d3-force`.** Trees and forces only,
    no layered layout; a force layout depends on its iterations and on the order of
    floating-point sums, and one edit moves every box.
*   **dagre.** A layered layout under the MIT license, unmaintained since about 2018, and in
    JavaScript, so in the runtime with the first objection.
*   **A Rust crate of graph layout.** None that was found is both layered, deterministic in
    integers, and maintained; the algorithm is about 560 lines with its documentation.

**Consequences.**

*   The plan is complete, and the same document gives the same places natively and in
    WebAssembly: the comparison of `packages/compiler/test/compiler.test.ts` covers laid-out
    fixtures as it covers the others.
*   A transaction returns the places with its patch, so the studio shows where a box lands
    inside the frame of the edit.
*   The offline file and the licenses do not change. The compiler's WebAssembly grows by
    18,801 bytes with gzip ([the note](../../verification/2026-12-12-automatic-layout.md)).
*   The project owns an algorithm: its quality against ELK's layered layout is a measure to
    take, and edge routing, nested groups and boxes the author placed taking part as fixed
    points are built later ([design 8](../designs/08-automatic-layout.md)).
*   A box the author placed keeps its place and moves no other box, which keeps a drag in
    the studio from rearranging the view. It also means a laid-out box may meet a placed
    one; the studio is where that is seen and corrected.
