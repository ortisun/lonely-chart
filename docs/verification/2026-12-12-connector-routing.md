---
title: "Connector routing: 50 boxes laid out and routed in 0.18 ms natively and 0.45 ms in WebAssembly, every route clear of every box, and 7.6 kilobytes more of compiler"
type: record
area: verification
date: 2026-12-12
---

# Connector routing: 50 boxes laid out and routed in 0.18 ms natively and 0.45 ms in WebAssembly, every route clear of every box, and 7.6 kilobytes more of compiler

**Date:** 2026-12-12.

**What was run:** the tests of the layout module and of lowering (`cargo test -p lcl`), the
tests of the runtime and the renderer (`pnpm vitest run`), the comparison of the WebAssembly
answer with the native one on every fixture, the timing program and the timing script of
[the note on automatic layout](2026-12-12-automatic-layout.md) run again on the same graphs,
the size of `lcl_wasm.wasm` built with the profile `wasm` on the branch
`feature/connector-routing` and on `develop` at `f1a3480`, and the showroom opened in Chrome.

**On what:** fixtures 55 and 56; the generated graphs of the earlier note, a tree with three
children a box plus pseudo-random cross edges (seed 12345); the owner's laptop, an Apple M3
Max, Rust 1.98.0, Node with Vitest 5.1.2.

**The result: laying out and routing 50 boxes and 80 relations takes a median of 0.177 ms
natively, against 0.150 ms for the layout alone, and adds 0.45 ms to a compile in
WebAssembly; 200 boxes and 300 relations take 0.938 ms natively and add 2.9 ms. On a graph of
seven boxes and ten relations with a cycle, in all four directions, every route is
orthogonal, starts on the side of its first box, ends on the side of its last, and passes
through no box. The compiler's WebAssembly grows from 442,385 to 473,354 bytes, from 154,361
to 161,966 with gzip at level 9.**

**What it does not cover:** a count of crossings against another router; turns of two edges
that share a column, which the tracks of one gap separate only when their spans overlap; a
browser other than Node's V8 and Chrome, and a mid-range machine.

## The figures

| Graph | Native, median | Native, worst of 41 | Layout's share of a compile in WebAssembly | Without routes, the earlier note |
|---|---|---|---|---|
| 50 boxes, 80 relations | 0.177 ms | 0.351 ms | 0.450 ms (compile 1.046 ms, all fixed 0.596 ms) | 0.150 ms native, 0.343 ms in WebAssembly |
| 200 boxes, 300 relations | 0.938 ms | 1.242 ms | 2.882 ms (compile 5.097 ms, all fixed 2.215 ms) | 0.851 ms native, 2.201 ms in WebAssembly |
| 500 boxes, 750 relations | 7.221 ms | 7.739 ms | not run | 6.631 ms native |

| The compiler's WebAssembly | Bytes | With gzip at level 9 |
|---|---|---|
| `develop` at `f1a3480` | 442,385 | 154,361 |
| With connector routing | 473,354 | 161,966 |
| Growth | 30,969 | 7,605 |

| Check | Result |
|---|---|
| Fixture 55, the edge that closes the loop | From the top of Observe at `[666, 740]`, left of Act at x = 560, into the bottom of Compare at `[666, 500]`: six points, clear of Act |
| Fixture 55, the edges of the chain | Straight: `reads`, `decides` and `changes` have two points each |
| The payment of the guide, `layout: right` | Each edge leaves a port a third or two thirds along its box's side and turns in the middle of the gap |
| A box moved by a `move` | Its connectors leave their routes for a line from edge to edge; the others keep theirs |
| The label of a routed connector | Halfway along the route: at `[560, 602]` for the route above, 18 units over the middle of its long run |
| The showroom, section Automatic layout | Fixtures 55 and 56 drawn with their routes, in Chrome |

## How it was done

The timings use the program and the script of the earlier note unchanged; the WebAssembly
share is again the difference between a document whose boxes write no `at` and the same
document whose boxes all do, and the script was removed after the run. The property test
`every_route_is_orthogonal_runs_from_side_to_side_and_crosses_no_box` of
`crates/lcl/src/layout/mod.rs` checks each segment of each route against the inside of every
box. The size compares the module built from `develop` in a temporary worktree with the one
built on the branch, with the same profile.

## What follows

The share of a compile at 200 boxes, 2.9 ms, stays under the 4 ms the transaction budget
leaves ([the architecture's budgets](../architecture/architecture.md#budgets-to-measure)).
[Design 8](../architecture/designs/08-automatic-layout.md) records the step not built: groups
laid out as one box, and boxes the author placed taking part as fixed points.
