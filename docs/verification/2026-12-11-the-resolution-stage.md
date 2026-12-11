---
title: "The resolution stage on the fixtures and on 1,000 entities"
type: record
area: verification
date: 2026-12-11
---

# The resolution stage on the fixtures and on 1,000 entities

**Date:** 2026-12-11.

**What was run:** `cargo test -p lcl` with the resolution stage built, the fixtures compiled
in their own folders, and `cargo run --release -p lcl --example parse_timing`, on the branch
`feature/resolution-stage` cut from `develop` at `a51314a`.

**On what:** the 30 fixtures of
[design 3](../architecture/designs/03-the-lcl-subset-of-yaml-and-the-language-fixtures.md),
the examples of [the reference of diagnostics](../reference/diagnostics.md), and the
generated document of 1,000 entities and 1,000 appearances that binds 1,000 references, on
an Apple M3 Max with macOS and Rust 1.98.0.

**The result: the resolution stage gives the exact expected diagnostics of fixtures 26, 27
and 28 on its first run, none on the valid fixtures, and finds the Mermaid file of fixture 11
in its folder. The three built stages take a median of 4.2 milliseconds on the 1,000
entities, about 0.3 milliseconds more than the parse alone.**

**What it does not cover:** imports and libraries, which are not built, references inside
expressions, which the expression parser of build step 9 reads, and the time of a document
with errors.

## The figures

| Measure | Result |
|---|---|
| Resolution fixtures 26 to 28 with their exact expected diagnostics | 3 of 3 |
| Valid fixtures with a resolution diagnostic, compiled in their folders | 0 of 12 |
| Fixtures of later stages (5, 29, 30) with a resolution diagnostic | 0 of 3 |
| Examples of the reference, `LCL-R001` to `LCL-R004`, that give the output the page shows | 5 of 5 |
| Parse alone of the 1,000 entities, median and slowest of 200 runs | 3.86 ms, 5.03 ms |
| Parse, schema and resolution of the 1,000 entities, median and slowest of 200 runs | 4.16 ms, 4.50 ms |

## How it was done

*   `crates/lcl/tests/fixtures.rs` compiles each fixture with `lcl::check_in` and the folder
    of the fixture as its package, and compares the diagnostics of the built stages with
    `expected.json`.
*   `crates/lcl/tests/resolution.rs` checks a path against a real folder, checkpoints, a
    reference through a view, nested actions, and an identifier used twice.
*   `crates/lcl/tests/reference.rs` compiles each example of the reference alone, in an
    empty package.

## What follows

*   Build step 4 of [design 1](../architecture/designs/01-the-lonely-chart-language.md) is
    built for one document. Imports, and references inside expressions, are not.
*   The milestone's hypothesis, 1,000 objects compiled in less than 100 milliseconds, has
    about 96 milliseconds left for semantic validation and lowering.
