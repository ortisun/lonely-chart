---
title: "Transactions on the fixtures, and a drag at 1,000 entities in WebAssembly"
type: record
area: verification
date: 2026-12-11
---

# Transactions on the fixtures, and a drag at 1,000 entities in WebAssembly

**Date:** 2026-12-11.

**What was run:** `cargo test -p lcl --test transaction` (with `--release -- --nocapture`
for the counts), `cargo run --release -p lcl --example parse_timing`, and the WebAssembly
spike of [the earlier note](2026-12-11-the-webassembly-spike.md) with two more exports,
`drag` and `rename`, on the branch `feature/transactions` cut from `develop` at `6796778`.

**On what:** the 12 valid fixtures of
[design 3](../architecture/designs/03-the-lcl-subset-of-yaml-and-the-language-fixtures.md),
and the generated document of 1,000 entities with one appearance each (183,935 bytes, 6,011
lines), on an Apple M3 Max with macOS, Rust 1.98.0 and Node 26.13.1 for V8.

**The result: every operation either applies and gives a text that parses, or is refused
whole; every inverse gives back the exact bytes; and a drag at 1,000 entities takes a median
of 11.0 to 12.0 milliseconds in V8, under the budget of 16. After a series of renames, no
drag of 800 took longer than 16 milliseconds. When the drags ran right after the series of
compilations, 10 to 20 percent of them did, and the cause is not established.**

**What it does not cover:** a browser, as against Node's V8; a transaction of several
operations at 1,000 entities; and a document larger than the generated one.

## The figures

| Measure | Result |
|---|---|
| Operations tried on every path of the 12 valid fixtures | 6,585 |
| Applied, each giving a text that parses and an exact inverse | 5,009 |
| Refused because an operation could not apply | 1,552 |
| Refused because the result would not parse | 24 |
| Identifiers renamed, each keeping the diagnostic codes of the document, each inverse exact | 100 of 100 |
| Setting one property of fixture 2: bytes changed outside the value | 0 |

| At 1,000 entities, 200 runs each | Median | Slowest |
|---|---|---|
| Parse, native | 3.93 ms | 4.88 ms |
| Every stage, plan included, native | 4.63 ms | 5.05 ms |
| A drag, native: `set` of one `at`, with the inverse, the plan and the patch | 9.29 ms | 9.81 ms |
| A rename of one entity, native | 9.69 ms | 10.21 ms |

| In V8, 200 runs a series | Median | 95th percentile | Slowest | Over 16 ms |
|---|---|---|---|---|
| A drag after a series of renames, four series | 11.03 to 11.18 ms | 11.70 to 12.05 ms | 15.08 ms | 0 of 800 |
| A drag right after the compile series, three series | 11.67 to 12.01 ms | 18.86 to 23.26 ms | 41.26 ms | 88 of 600 |
| A rename, first or after the drags, five series | 11.55 to 12.11 ms | 12.79 to 14.16 ms | 16.60 ms | 2 of 1,000 |

A first series of each, measured before the percentile was added to the script, gave a
drag of median 11.47 ms and slowest 75.79 ms, and a rename of median 12.18 ms and slowest
42.45 ms.

The module of the spike, with transactions, is 286,145 bytes, 117,329 with gzip and 97,191
with Brotli, against 233,539, 99,266 and 83,246 without them. The memory of the module grew
to 8.1 megabytes during the series.

## How it was done

The test of the fixtures walks every path of each valid fixture and tries, at each, `set`
with a text, with a mapping on one line and with a block of several lines, `remove`, `set`
of a new key, and on each list `add` at the end and at the start and two `move`s. A result
that applies is parsed, and its inverse is applied and compared with the source byte for
byte.

The rename test renames each identifier declared in a valid fixture, except the
document's own `id`, to `renamed-thing`, and compares the codes of `lcl::check` before and
after. A rename that missed a reference would add an `LCL-R001`.

The WebAssembly spike calls `apply` on the generated document through two raw exports and
times each call with `performance.now()`, in two orders: compile, drag, rename; and compile,
rename, drag, drag. The slow tail appears only in the drags that come right after the
compile series. The renames in that place have none, and the drags after them have none.
Two causes fit and were not told apart: V8 still optimizing code that the drag uses and
the rename does not, and the memory of the module growing during that series, from 5.1 to
7.9 megabytes.

## What follows

*   Build step 7 of [design 1](../architecture/designs/01-the-lonely-chart-language.md) is
    built ([design 5](../architecture/designs/05-transactions.md)).
*   The budget of a transaction is met at the median and, once warm, at every run, with a
    small margin: the slowest warm drag took 15.08 milliseconds. Most of the time is two
    parses, before and after. Question 1 of design 5, keeping the tree between
    transactions, would remove one of them.
*   The slow tail is to be explained before the studio is built on this, with a profile of
    the first drags in a browser. If it is warming, the studio can apply a transaction that
    changes nothing when it loads; if it is memory, it can reserve the memory at start.
