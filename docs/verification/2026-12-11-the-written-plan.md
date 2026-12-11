---
title: "The written plan against its schema, its size and its time"
type: record
area: verification
date: 2026-12-11
---

# The written plan against its schema, its size and its time

**Date:** 2026-12-11.

**What was run:** `cargo test --workspace`, `cargo run --release -p lcl --example
parse_timing`, `lonely-chart build` on every valid fixture, on the OSI Model and on the
generated document of 1,000 entities, and a check of each plan against
`packages/contracts/plan.schema.json` with the Python package `jsonschema` 4.26.0 (MIT
license), run once through `uv`. On the branch `feature/plan-json` cut from `develop` at
`492594c`.

**On what:** the 12 valid fixtures of
[design 3](../architecture/designs/03-the-lcl-subset-of-yaml-and-the-language-fixtures.md),
the OSI Model of `examples/golden/`, and the generated document of 1,000 entities that the
other notes use, on an Apple M3 Max with macOS and Rust 1.98.0.

**The result: the 13 plans conform to the schema generated from the Rust types, and a plan
broken on purpose does not. The OSI Model writes 32,916 bytes of JSON, 2,041 with gzip.
The plan of 1,000 entities is 364,113 bytes, 10,652 with gzip, and is written in a median of
0.32 milliseconds. Building a document writes the same bytes each time.**

**What it does not cover:** the player reading the plan, which is not built; plans of
documents larger than 1,000 entities; the TypeScript types, which are not generated yet.

## The figures

| What | Measure |
|---|---|
| Plans of the valid fixtures and the OSI Model that conform to the schema | 13 of 13 |
| A plan with `"durationMs": "500ms"` and `"action": "explode"` | Refused, with one error for each |
| The schema, `packages/contracts/plan.schema.json` | 16,451 bytes, JSON Schema 2020-12 |
| The plan of the OSI Model | 32,916 bytes; 2,041 with `gzip -9` |
| The plan of 1,000 entities, from 183,935 bytes of LCL | 364,113 bytes; 10,652 with `gzip -9` |
| Writing the plan of 1,000 entities, `Plan::to_json` | Median 0.321 ms, slowest 0.385 ms, over 200 runs |
| Every stage, plan included, on 1,000 entities | Median 4.54 ms, slowest 4.97 ms, over 200 runs |
| Two builds of the OSI Model | The same bytes (test `build_writes_the_plan_beside_the_document`) |

The plan of 1,000 entities is twice the size of its source, because it is indented and
writes every key of every appearance; with gzip it is 3% of its size. The time of every
stage, 4.54 milliseconds, is the time measured before the plan had typed values (4.63
milliseconds in [transactions](2026-12-11-transactions.md)), within the spread of the runs.

## What the check found

Building the worked example of [Build a plan](../guide/language/build-a-plan.md) wrote
`"view": null` for a first scene that names `view: flow`. The lowering took the view a scene
starts in from the scenes before it and ignored the scene's own `view`, so the first scene of
every story had none. [The compiler](../architecture/compiler.md) already said that a
scene's `view` sets it. The test `a_scene_that_names_its_view_starts_in_it` failed on the
old code and passes on the correction.

## How to run it again

```bash
cargo test -p lcl --test plan_json
cargo run --release -p lcl --example parse_timing
lonely-chart build examples
```

The test `the_committed_schema_is_the_generated_one` fails when the types change and the
schema was not written again; `LCL_WRITE_SCHEMA=1 cargo test -p lcl --test plan_json` writes
it.

## History

| Date | What changed |
|---|---|
| 2026-12-11 | Measured. |
