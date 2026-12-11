---
title: "The semantic stage on the fixtures"
type: record
area: verification
date: 2026-12-11
---

# The semantic stage on the fixtures

**Date:** 2026-12-11.

**What was run:** `cargo test -p lcl` with the semantic stage built, and
`cargo run --release -p lcl --example parse_timing`, on the branch `feature/semantic-stage`
cut from `develop` at `71e2567`.

**On what:** the 30 fixtures of
[design 3](../architecture/designs/03-the-lcl-subset-of-yaml-and-the-language-fixtures.md),
the examples of [the reference of diagnostics](../reference/diagnostics.md), the tests of
`crates/lcl/tests/semantic.rs`, and the generated document of 1,000 entities, on an Apple M3
Max with macOS and Rust 1.98.0.

**The result: the semantic stage gives the exact expected diagnostics of fixtures 29 and 30
on its first run, and none on the valid fixtures, among them fixture 8, whose message goes
down and up through four states, and fixture 9, whose story branches and starts a scene
from a checkpoint. Every built stage together takes a median of 4.0 milliseconds on the
1,000 entities.**

**What it does not cover:** the time of the semantic stage on a long story, because the
generated document has no story; the names that expressions in appearance fields read,
which the expression parser of build step 9 checks; and states inside a scene that a
checkpoint starts from, which the stage treats as unknown.

## The figures

| Measure | Result |
|---|---|
| Semantic fixtures 29 and 30 with their exact expected diagnostics | 2 of 2 |
| Valid fixtures with a semantic diagnostic | 0 of 12 |
| Fixture 5, whose only expected diagnostic is of the lowering stage, with a semantic diagnostic | 0 |
| Examples of the reference, `LCL-V001` to `LCL-V003`, that give the output the page shows | 4 of 4 |
| Tests of the stage: states carried across scenes, a state that depends on a choice, a scene from a checkpoint, cycles of three and of one, reachability | 5 of 5 |
| Parse alone of the 1,000 entities, median and slowest of 200 runs | 3.78 ms, 4.53 ms |
| Every built stage on the 1,000 entities, median and slowest of 200 runs | 4.00 ms, 4.50 ms |

## How it was done

The state of each entity with a component is followed through a story by a data-flow
analysis. The first scene starts at each component's initial state. A scene leads to its
`next`, to the scenes of its choices, or to the scene after it; a scene with
`from-checkpoint` starts from the end of the scene it names. Where two paths give different
states, the state is unknown, and a transition from an unknown state is not checked. The
analysis repeats until no scene's starting states change, then a last pass reports.

## What follows

*   Build step 5 of [design 1](../architecture/designs/01-the-lonely-chart-language.md) is
    built: state transitions, cycles of derived signals, and reachability of scenes.
*   The lowering stage, build step 6, is the last stage of milestone 1's compiler, with the
    fixture 5 and its `LCL-L001`.
