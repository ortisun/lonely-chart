---
title: "The slow drags: the tail after a series of compilations is other work on the machine, not V8 warming or memory"
type: record
area: verification
date: 2026-12-11
---

# The slow drags: the tail after a series of compilations is other work on the machine, not V8 warming or memory

**Date:** 2026-12-11.

**What was run:** a throwaway crate in the scratchpad that depends on `lcl` and `lcl-wasm`,
built in release for `wasm32-unknown-unknown`, with exports for a compile, a drag and a
rename that cross the boundary as the module of `@lonely-chart/compiler` does: JavaScript
writes the 183,935 bytes of the document into an input buffer for every call and reads the
answer back, the new text and the plan in JSON. A script times each call with
`performance.now()` and notes whether the memory of the module grew during it. Its code was
thrown away, as a spike's is, on the branch `feature/slow-drags` cut from `develop` at
`ab176a0`.

**On what:** the generated document of 1,000 entities of
[the transactions note](2026-12-11-transactions.md), on an Apple M3 Max with 16 cores,
macOS, Rust 1.98.0 and Node 26.13.1 for V8.

**The result: on a quiet machine, the tail does not come back. Of 10,000 drags and renames,
in the two orders of the transactions note run ten times each, one took longer than 16
milliseconds, 17.0. With 16 busy loops on the 16 cores, the tail of that note returns with
its shape: the median stays at 11 to 12 milliseconds, the 95th percentile rises to 31 to 34,
the slowest drag takes 45 to 70, and 63 to 70 of 200 drags pass 16. Memory growth does not
explain it: no slow drag of a quiet run grew the memory, and with the memory reserved before
the series no call grows it and nothing changes. V8 warming does not explain it either: a
drag right after the series of compilations is as fast as any other on a quiet machine. The
tail of the transactions note fits other work that ran on the machine during that series,
which this note cannot show after the fact.**

**What it does not cover:** a browser, as against Node's V8, and its main thread, where the
studio's own drawing competes with a transaction; a mid-range laptop; and transactions of
several operations.

## The figures

| Run, 200 calls a series | Median | 95th percentile | Slowest | Over 16 ms |
|---|---|---|---|---|
| Drags and renames, quiet machine, 50 series | 11.0 to 11.5 ms | 11.4 to 12.0 ms | 17.04 ms | 1 of 10,000 |
| Drags, 16 cores busy, 3 series | 11.2 to 12.2 ms | 30.7 to 34.3 ms | 69.56 ms | 203 of 600 |
| Renames, 16 cores busy, 3 series | 11.4 to 11.5 ms | 29.0 to 38.0 ms | 68.80 ms | 184 of 600 |
| Drags, memory reserved to 17.9 MB first, 2 series | 10.95 to 11.09 ms | 11.45 to 11.58 ms | 13.23 ms | 0 of 400 |
| The first compile of a run, quiet machine | | | 16.4 to 17.8 ms | 1 a run |

The first compile of every run is the one slow call on a quiet machine, also when the
memory was reserved first, so the cost is V8 compiling the module's code on its first use,
not memory.

## What V8's tiers do

| Node flag | Compile median | Drag median | Slowest drag |
|---|---|---|---|
| None: the baseline compiler first, the optimizing one after | 5.90 ms | 11.08 ms | 13.10 ms |
| `--liftoff-only`: the baseline compiler alone | 11.49 ms | 22.12 ms | 24.17 ms |
| `--no-liftoff`: the optimizing compiler alone, up front | 5.77 ms | 10.83 ms | 75.32 ms, the first |

Without the optimizing tier a drag takes twice the budget, and compiling everything with it
up front makes the first calls slow (211 milliseconds for the first compile). V8's default,
which starts on the baseline and optimizes while it runs, is the right one, and its cost is
only the first call.

## What follows

*   The budget of a transaction holds at 1,000 entities on a quiet machine, with a margin of
    about 3 milliseconds over the slowest call.
*   On a busy machine, any work of 11 milliseconds on the thread that draws misses frames.
    So the studio is to apply transactions off the thread that draws the canvas, in a
    worker, and draw the last patch that arrived; and it is to make one call to the module
    when it loads, so the first drag does not pay the first compile.
*   Keeping the tree between transactions (question 1 of
    [design 5](../architecture/designs/05-transactions.md)) would still widen the margin.
