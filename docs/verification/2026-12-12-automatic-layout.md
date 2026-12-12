---
title: "Automatic layout: 50 boxes in 0.15 ms natively and 0.34 ms in WebAssembly, the same places on every run, and 18.8 kilobytes more of compiler"
type: record
area: verification
date: 2026-12-12
---

# Automatic layout: 50 boxes in 0.15 ms natively and 0.34 ms in WebAssembly, the same places on every run, and 18.8 kilobytes more of compiler

**Date:** 2026-12-12.

**What was run:** the tests of the layout and of lowering (`cargo test -p lcl`), the
comparison of the WebAssembly answer with the native one on every fixture
(`packages/compiler/test/compiler.test.ts`), a timing program of `lcl::layout::arrange` in a
release build, a timing script of `compile` through `@lonely-chart/compiler` in WebAssembly,
removed after the run, and the size of `lcl_wasm.wasm` built with the profile `wasm`, on the
branch `feature/automatic-layout` and on `develop` at `95490c0`.

**On what:** fixtures 55 to 57; generated graphs of a tree with three children a box plus
pseudo-random cross edges (seed 12345); the owner's laptop, an Apple M3 Max, Rust 1.98.0,
Node with Vitest 5.1.2.

**The result: laying out 50 boxes and 80 relations takes a median of 0.15 ms natively and
adds 0.34 ms to a compile in WebAssembly; 200 boxes and 300 relations take 0.85 ms and add
2.2 ms. The same document gives byte-identical plans on 50 runs, and the WebAssembly plan
equals the native one on all 47 fixtures. The compiler's WebAssembly grows from 379,682 to
441,079 bytes, from 135,260 to 154,061 with gzip at level 9.**

**What it does not cover:** the quality of the layout against ELK's layered layout, which
was not run; a browser other than Node's V8, and a mid-range machine, where the times are
larger; graphs drawn from real stories, since no golden presentation lays out a view yet.

## The figures

| Graph | Native, median | Native, worst of 41 | Compile in WebAssembly, laid out | The same, every box with `at` | Layout's share |
|---|---|---|---|---|---|
| 50 boxes, 80 relations | 0.150 ms | 0.275 ms | 0.942 ms (2nd worst of 41: 1.635) | 0.599 ms | 0.343 ms |
| 200 boxes, 300 relations | 0.851 ms | 1.128 ms | 4.429 ms (2nd worst: 4.831) | 2.229 ms | 2.201 ms |
| 500 boxes, 750 relations | 6.631 ms | 7.118 ms | not run | not run | |

| The compiler's WebAssembly | Bytes | With gzip at level 9 |
|---|---|---|
| `develop` at `95490c0` | 379,682 | 135,260 |
| With automatic layout | 441,079 | 154,061 |
| Growth | 61,397 | 18,801 |

| Check | Result |
|---|---|
| Fixture 55, a loop and a part apart | Desired, Compare, Act, Observe in one column at x = 600, from y = 260; the drawing centered in 1920 by 1080 |
| Fixture 56, to the right | Four boxes in one row at y = 430; the box with `at` keeps `[80, 900]` |
| One box given `at` | The `placed` of the six others unchanged |
| Overlaps | None, in four directions, on seven boxes of five sizes with a cycle |
| 501 boxes | On a grid from `[40, 40]`, with `LCL-L004` once |

## How it was done

The native times come from a program outside the repository that calls `arrange` 41 times a
graph and takes the 21st and the 41st. The WebAssembly times compile two documents 41 times
each through the compiler package: one whose boxes write no `at`, one whose boxes all do, so
their difference is the layout's share; the 40th of 41 is reported beside the median. The
sizes compare the module built from `develop` in a temporary worktree with the one built on
the branch, with the same profile.

## What follows

The share of a compile stays under the 4 ms the transaction budget leaves at 1,000 objects
(11.70 to 12.05 ms of 16, [the note of transactions](2026-12-11-transactions.md)) for views up to about 200 boxes; views past that are where a later
measure on a mid-range machine matters. [Design 8](../architecture/designs/08-automatic-layout.md)
records the steps not built.
