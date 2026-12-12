---
title: "0015: A timeline enters a document as LCL compiled into the plan, and no code from a document or a package runs in the player"
type: decision
area: architecture
number: 15
status: accepted
date: 2026-12-12
---

# 0015: A timeline enters a document as LCL compiled into the plan, and no code from a document or a package runs in the player

Status: accepted on 2026-12-12 by an agent, under the owner's delegation of the pending
decisions ([the brief](../../project/briefs/2026-12-11-the-owner-delegates-the-pending-decisions.md):
"Decida por mim. Use os melhores experts na decisao."), after three independent reviews: one
by an expert in language design, one by an architect and security reviewer, and one by an
expert in tools for explanatory animation. Each read the documents and the code without the
agent's recommendation, and all three reached this answer apart. The owner may reverse it.
It answers [design 7, question 1](../designs/07-the-animation-engine.md#6-open-questions),
which [decision record 13](0013-one-engine-records-timelines-after-manim-in-the-runtime.md)
left open, and it widens decision 5 of [design 1](../designs/01-the-lonely-chart-language.md#2-decisions)
by one kind of function. [Design 9](../designs/09-timelines-in-a-document.md) holds the detail.

**Context.** The animation engine records timelines of objects after Manim, in the runtime,
and draws them in the frame of a story. A timeline is a program in TypeScript built into the
player's page; no document can hold one and no user can load one. Milestone 5, Mathematics,
needs a story of LCL with axes, plots, a secant whose step a slider moves, and formulas whose
terms move. Milestone 2 brings people who never see LCL to a canvas, and Phase 2 brings
agents that generate stories from repositories. Rule 4 of
[the architecture](../architecture.md#the-rules) says a document contains no code, and that
behavior needing code lives in a plugin with a declared interface.

**Problem.** Whether a timeline enters a document as a vocabulary of the language or as a
program in a package with a declared interface decides what authors store, what the canvas
can edit, what an agent writes, where the trust boundary of the player lies, and what the
offline file and a future shared server must carry. Once stories are stored against it, it
is expensive to reverse, and milestone 5 cannot start its golden presentation without it.

**Decision.** A timeline enters a document as LCL, compiled into the plan. Its objects are
entities and appearances whose kinds are components of official libraries compiled into the
compiler (`lonely-chart/math`), its animations are actions of scenes, its updaters are
signals and expressions evaluated at the time of the frame, and the one function an author
writes is a curve of one variable bound by its component. The compiler writes every duration
and default into the plan; the runtime builds the engine's objects from the plan when it
loads it and records them with the engine that exists. No code from a document or from a
package runs in the player: a plugin that brings code is a later decision, with a sandbox,
taken when a golden presentation needs it.

**Alternatives.**

*   **A timeline kept as a program in a package with a declared interface.** A canvas cannot
    drag what a program computes, a transaction has no path to edit, the formatter cannot
    give it a canonical form, its errors appear in the browser rather than at compile time,
    its objects are named by the order they arrive, and an agent that writes one writes code
    that runs in the player. Running it safely needs a sandbox the player does not have:
    a sandboxed frame or a worker answers frames asynchronously and loosens the policy of the
    offline file; a JavaScript interpreter in WebAssembly is ten to fifty times slower than
    the browser's and larger than the offline file's budget; and at a shared server it
    brings the problems of an extension registry. It also exposes the whole TypeScript
    interface of the engine as names users store.
*   **A hybrid where packages add kinds with code of their own.** The language side is the
    same as the decision; the code side carries every cost of the program option. Deferred,
    not refused: kinds come from official libraries until a need is measured.
*   **The engine written again in Rust, recording in the compiler.** Two engines, which
    decision record 13 refused, and sines and cosines that differ between the native and the
    WebAssembly builds unless both use one library.
*   **Frames recorded ahead of time into the plan.** Megabytes a story, sampled rather than
    sought, without identity to explore, and JavaScript at build time in a command line that
    carries none.
*   **A section `timelines:` or a view kind `plot` of its own.** A second clock or a second
    canvas in one document; a scene of a plot would not share the outline, the checkpoints
    and the morphs of the others.

**Consequences.**

*   Milestone 5 starts from a golden presentation, Essence of Derivatives, whose first scene
    is the gallery's `derivative` written as LCL ([design 9, contract 1](../designs/09-timelines-in-a-document.md#3-contracts)),
    and the gallery program becomes the oracle its frames are compared with.
*   Expressions, [design 1, build step 9](../designs/01-the-lonely-chart-language.md#4-build-steps),
    are needed before any timeline can be written, and gain the curve of one variable.
*   The engine's TypeScript interface stays internal, as record 13 says; what becomes stored
    is the vocabulary of the official libraries, versioned with them, and the keys LCL gains:
    `on`, the effect `create`, `caption`.
*   Rule 3 is stated with its ports: the same plan, the same ports and the same time give the
    same frame. A timeline from a plan measures its text by the runtime's estimate or the
    theme's metrics, and a formula travels as TeX source with the version of MathJax that
    draws it.
*   The runtime keeps limits of its own on a plan's timelines, because a plan can reach the
    player without the compiler.
*   The part of the plan a timeline adds stays unstable, outside the form of plan version 1,
    until Essence of Derivatives plays from it.
*   The threat model gains no entry point: a timeline is data in the plan. Its row
    "Expressions" covers the new curve.
