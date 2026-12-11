---
title: "The lowering stage on the fixtures"
type: record
area: verification
date: 2026-12-11
---

# The lowering stage on the fixtures

**Date:** 2026-12-11.

**What was run:** `cargo test -p lcl` with the lowering stage built, and
`cargo run --release -p lcl --example parse_timing`, on the branch `feature/lowering-stage`
cut from `develop` at `18c5ef2`.

**On what:** the 30 fixtures of
[design 3](../architecture/designs/03-the-lcl-subset-of-yaml-and-the-language-fixtures.md),
the example of `LCL-L001` in [the reference of diagnostics](../reference/diagnostics.md), the
tests of `crates/lcl/tests/lowering.rs`, and the generated document of 1,000 entities and
1,000 appearances, on an Apple M3 Max with macOS and Rust 1.98.0.

**The result: the lowering stage gives the exact expected diagnostic of fixture 5, the
crossfade of a morph between views that share no entity, and a plan for each of the 12
valid fixtures. The 18 invalid fixtures get no plan. The whole compile, plan included, takes
a median of 4.2 milliseconds on the 1,000 entities.**

**What it does not cover:** whether the player plays the plan as the compiler laid it out,
since no player is built; the plan of a document with imports or layers; and the time of a
long story, because the generated document has none.

## The figures

| Measure | Result |
|---|---|
| Fixture 5 with its exact expected diagnostic, `LCL-L001` at 69:47 | 1 of 1 |
| Valid fixtures with a plan | 12 of 12 |
| Invalid fixtures with a plan | 0 of 18 |
| Morph of fixture 5 from `osi` to `tcp-ip`: entities matched | 7 of 7 |
| Example of the reference for `LCL-L001` that gives the output the page shows | 1 of 1 |
| Parse alone of the 1,000 entities, median and slowest of 200 runs | 3.69 ms, 4.41 ms |
| Every stage with the plan on the 1,000 entities, median and slowest of 200 runs | 4.19 ms, 4.73 ms |

## How it was done

*   `every_valid_fixture_has_a_plan_and_every_invalid_one_has_none` compiles each fixture in
    its folder with `lcl::compile_in`.
*   The test of the timeline lowers a scene with a `together`, a `then`, a `wait`, a
    `checkpoint` and actions with and without a duration and an easing, and compares each
    start and duration in milliseconds.
*   The test of fixture 9 compares the scenes each scene leads to, through its choices and
    its `next`.

## What follows

*   Build step 6 of [design 1](../architecture/designs/01-the-lonely-chart-language.md) is
    built in memory. Writing the plan waits for the `build` command and for
    [decision record 10](../architecture/decisions/0010-the-compiled-plan-is-versioned-json-generated-from-the-rust-types.md).
*   The milestone's hypothesis, 1,000 objects compiled in less than 100 milliseconds, holds
    natively with a margin of about 95 milliseconds. The browser figure waits for the
    WebAssembly spike.
