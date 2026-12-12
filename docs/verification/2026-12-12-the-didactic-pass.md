---
title: "The didactic pass: 0.43 ms natively and about 0.6 ms in WebAssembly for a story of 500 entities and 100 scenes, after a first version that took 31 ms"
type: record
area: verification
date: 2026-12-12
---

# The didactic pass: 0.43 ms natively and about 0.6 ms in WebAssembly for a story of 500 entities and 100 scenes, after a first version that took 31 ms

**Date:** 2026-12-12.

**What was run:** a timing test of `lcl::didactic::check`, called 200 times on a tree already
parsed, with `cargo test --release`; the same documents compiled 41 times each through
`lcl_compile` of the WebAssembly module built with the profile `wasm`, on the branch
`feature/didactic-linter` and on `develop` at `9679831`, in Node; the size of both modules;
the findings of the two golden presentations against the prediction of the expert review of
[design 20](../architecture/designs/20-the-didactic-pass.md).

**On what:** `examples/golden/osi-model` and `examples/golden/kubernetes-internals`; a
generated story of 500 entities in a chain of 499 relations, all drawn in one view, and 100
scenes that each reveal five entities and their relations and light them, with a choice that
skips a scene every ten scenes and one objective that every scene covers; the owner's laptop,
an Apple M3 Max, Rust 1.98.0, Node.

**The result: the pass takes 0.03 ms on each golden presentation and 0.43 ms on the story of
500 entities and 100 scenes natively, and adds about 0.6 ms to a compile of that story in
WebAssembly. The first version took 31 ms on the same story. The WebAssembly module grows
from 473,354 to 511,215 bytes, from 161,966 to 175,362 with gzip at level 9. The OSI Model
gets no finding, and Kubernetes Internals got the warning and the info the review predicted.**

**What it does not cover:** stories longer than 100 scenes; the cost inside a transaction of
the studio, which is not built.

| Document | The pass, native, mean of 200 | Whole compile, native | Findings |
|---|---|---|---|
| OSI Model | 0.025 to 0.033 ms | 0.69 to 1.01 ms | 0 |
| Kubernetes Internals | 0.030 to 0.039 ms | 0.66 to 0.79 ms | 1 info |
| 500 entities, 100 scenes, first version | 30.9 to 31.0 ms | 35.2 to 36.0 ms | 110 |
| 500 entities, 100 scenes, as built | 0.43 to 0.44 ms | 4.6 to 5.4 ms | 110 |

The two figures of each cell are two runs.

| Compile in WebAssembly, median of 41 | `develop` at `9679831` | The branch |
|---|---|---|
| OSI Model | 0.79 to 0.82 ms | 0.83 to 0.88 ms |
| Kubernetes Internals | 0.82 to 0.83 ms | 0.90 to 0.93 ms |
| 500 entities, 100 scenes | 6.71 to 6.88 ms | 7.40 to 7.49 ms |

| The compiler's WebAssembly | Bytes | With gzip at level 9 |
|---|---|---|
| `develop` at `9679831` | 473,354 | 161,966 |
| With the didactic pass | 511,215 | 175,362 |

| Golden presentation | Predicted by the review | Found |
|---|---|---|
| OSI Model | No finding | No finding |
| Kubernetes Internals | `the-cluster` shows 8 new things (warning); `recovery` is covered only on the optional branches (info) | The same two. The scene is now two scenes of four new things each, and the info stays: the branches are optional on purpose |

## How it was done

A test file, removed after the run, parsed each document once and timed 200 calls of
`lcl::didactic::check`, and timed one whole `lcl::compile`; it also wrote the generated story
to a file for the WebAssembly script. The script, also removed, instantiated each module,
compiled each document five times to warm it, then 41 times, and printed the median. The
module of `develop` was built in a temporary worktree with the same profile. The share of the
pass in WebAssembly is the difference between the two modules on the same document, so it
also holds the shared walk of the semantic pass and lowering, which the branch moved.

The first version read the actions of each scene again on every sweep of the walk over the
paths, and held what was seen in sets of strings that it cloned. The version built reads each
scene once into steps over numbered things, holds what was seen in sets of bits, and counts
new things only on the last run, the one that reports. Both versions give the same 110
findings on the generated story: 100 warnings `LCL-D004`, one for each scene, which shows
five new entities and four or five relations without a label, and 10 warnings `LCL-D007`, one
for each scene after a choice, which reveals a connector to an entity that only the skipped
scene revealed. `validate` prints the first 100 of them and says how many more there are
(`LCL-P017`): 91 and 9 in the order of their places.

## What follows

The pass's share of the largest compile, about 0.6 ms in WebAssembly, is the budget row
"Check what a story teaches" of
[the architecture](../architecture/architecture.md#budgets-to-measure).
