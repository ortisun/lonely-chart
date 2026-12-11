---
title: "0002: One compiler, written in Rust, runs natively and in the browser"
type: decision
area: architecture
number: 2
status: proposed
date: 2026-12-10
---

# 0002: One compiler, written in Rust, runs natively and in the browser

Status: proposed on 2026-12-10. Phase 0 measures it with a spike before it is accepted
([the roadmap](../../project/roadmap.md)).

**Context.** [The master prompt](../../project/briefs/2026-12-10-the-master-product-and-engineering-prompt.md)
prefers Rust for the compiler and the core, and React with TypeScript for the editor. It also
requires that the editor, the command line, the agents and the importers change a document
through the same validated model. The editor has to validate while the author drags an
object, which means the validation runs in the browser.

**Problem.** Either the compiler exists once and runs in both places, or it exists twice. Two
implementations of parsing, validation and serialization disagree sooner or later, and a
document that one accepts and the other rejects is a lost document.

**Decision.** The parser, the schema, the validation, the transactions, the serialization,
the migrations and the expression evaluator are written once, in Rust. The same crate is
built as a native library for the command line and the server, and as WebAssembly for the
editor and the player. TypeScript types are generated from the Rust types through a JSON
Schema and are never written by hand. TypeScript owns what happens after the compiler: the
scene graph in memory, layout, playback, interaction and drawing.

**Alternatives.**

*   *A compiler in TypeScript, used everywhere.* The editor would be simpler to build and to
    debug, and a mature YAML library with comment preservation exists. The command line would
    need a JavaScript runtime, the Rust server would validate through a side process, and the
    owner's stated preference would be set aside. This is the fallback if the spike fails.
*   *Rust on the server, a lighter validator in the browser.* The browser would accept
    documents the server rejects.

**Consequences.**

*   The browser downloads a WebAssembly module. Its size and its start time are measured in
    Phase 0 against the budget in [the architecture](../architecture.md).
*   A drag sends a transaction across the boundary and receives a patch for the scene. The
    spike measures this with 1,000 objects.
*   Expressions bound to animated values are evaluated every frame. The first design
    evaluates all bindings of a frame in one call into the module. If the spike shows that
    this misses the frame budget, the compiler lowers expressions to a small typed form that
    a TypeScript interpreter runs, and shared fixtures keep the two evaluators equal.
*   The build needs the Rust and the Node toolchains on every contributor's machine.
