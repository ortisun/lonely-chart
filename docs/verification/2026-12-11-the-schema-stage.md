---
title: "The schema stage on the fixtures and on 1,000 entities"
type: record
area: verification
date: 2026-12-11
---

# The schema stage on the fixtures and on 1,000 entities

**Date:** 2026-12-11.

**What was run:** `cargo test -p lcl` with the schema stage built, and
`cargo run --release -p lcl --example parse_timing`, on the branch `feature/schema-stage`
cut from `develop` at `6ae0d46`.

**On what:** the 30 fixtures of
[design 3](../architecture/designs/03-the-lcl-subset-of-yaml-and-the-language-fixtures.md),
the examples of [the reference of diagnostics](../reference/diagnostics.md), and a generated
document of 1,000 entities and 1,000 appearances (183,935 bytes, 6,011 lines), on an Apple
M3 Max with macOS and Rust 1.98.0.

**The result: the schema stage gives the exact expected diagnostics of the six schema
fixtures (20 to 25) and of fixture 12, gives none on the twelve valid fixtures and on the
fixtures of the later stages, and adds about 0.2 milliseconds to the parse of the 1,000
entities: 4.1 milliseconds for both stages, median of 200 runs.**

**What it does not cover:** the stages after the schema, the time in WebAssembly, and a
document with errors, whose time was not measured. The parse alone measured a median of
3.5 milliseconds in [the parser spike](2026-12-11-the-parser-spike.md) and 3.9 milliseconds
in this run, on the same machine and document: runs on a laptop vary by about this much, so
the difference between the two stages is the figure to read, not the absolute time.

## The figures

| Measure | Result |
|---|---|
| Schema fixtures 20 to 25 with their exact expected diagnostics | 6 of 6, on the first run of the stage |
| Fixture 12, a warning `LCL-S011` | Exact |
| Valid fixtures with a schema diagnostic | 0 of 12 |
| Fixtures of later stages (5, 26 to 30) with a schema diagnostic | 0 of 6 |
| Examples of the reference, `LCL-S001` to `LCL-S012`, that give the output the page shows | 12 of 12 |
| Random documents built from pieces of LCL, checked without panic | 5,000 of 5,000 |
| Parse of the 1,000 entities, median and slowest of 200 runs | 3.92 ms, 4.70 ms |
| Parse and schema of the 1,000 entities, median and slowest of 200 runs | 4.08 ms, 4.43 ms |

## How it was done

*   `crates/lcl/tests/fixtures.rs` compares the diagnostics of the built stages, now parse and
    schema, with `expected.json` of every fixture, field by field.
*   `crates/lcl/tests/reference.rs` runs every example of the reference under a code of a
    built stage and compares the output with the page.
*   `crates/lcl/tests/schema.rs` holds the tests of the root, of the order of the stages, and
    the 5,000 random documents.
*   `crates/lcl/examples/parse_timing.rs` times the parse alone and the two stages together on
    the same generated document.

## What follows

*   Build step 3 of [design 1](../architecture/designs/01-the-lonely-chart-language.md) is
    built in part: the schema and its diagnostics. The typed tree, the JSON Schema and the
    TypeScript types are not, and come with the stages that need them.
*   The hypothesis of milestone 1, 1,000 objects compiled in less than 100 milliseconds, has
    96 milliseconds left for resolution, semantic validation and lowering.
