---
title: "Two hundred bindings a frame"
type: record
area: verification
date: 2026-12-12
---

# Two hundred bindings a frame

**Date:** 2026-12-12.

**What was measured:** how long the runtime takes to evaluate 200 bindings for one frame,
against the budget of 2 milliseconds of [the architecture](../architecture/architecture.md),
the measure Phase 0 left open until expressions were built; whether the runtime gives the
compiler's value for every operator and function; and whether the secant line of fixture 10
plays in Chrome.

**What was run:**

1.  `crates/lcl/tests/expressions.rs`: 37 expressions, evaluated by
    `lcl::expression::evaluate`, written with their trees and values into
    `packages/visual-runtime/test/expressions.json`. `packages/visual-runtime/test/expression.test.ts`
    evaluates each tree again and compares, exactly for arithmetic and to 12 digits for the
    sines and logarithms, and checks that the cases use every operator and function.
2.  The same test plays fixture 10, compiled by `lonely-chart build`: the end of the line at
    1,000 ms, where `h` is 1, the middle of the `set` at 2,500 ms, and the end at 5,000 ms,
    each against the formula of the fixture, and the frames of five times forward and
    backward compared.
3.  A script in Node 26.13.1 on an Apple M3 Max: three plans of 100 parts, each with two
    bound numbers, so 200 bindings, compiled by `lonely-chart build`. For 2,500 frames
    after 500 to warm up, at times spread over a `set`, it timed the evaluation of the 200
    bindings with `signalReader` and `bound`, then `compose` of the whole frame. Each plan
    was run three times.
4.  The offline file of fixture 10, written by `lonely-chart build --html`, played in Google
    Chrome by Playwright 1.58.0 at 1440 by 900 pixels, light and dark, with screenshots at
    1.3 seconds, 2.9 seconds and the end.

**On what:** an Apple M3 Max; the branch `feature/runtime-bindings`.

**The result:**

| Plan | Evaluate 200 bindings, median | 99th percentile | Compose the frame, median |
|---|---|---|---|
| Plain: each binding reads a derived signal, as fixture 10 does | 0.020 to 0.021 ms | 0.09 to 0.10 ms | 0.079 to 0.080 ms |
| Each binding reads a derived signal of 241 operations | 0.022 to 0.023 ms | 0.08 to 0.10 ms | 0.080 to 0.081 ms |
| Each binding costs 479 operations, near the limit of 500 | 0.43 to 0.44 ms | 1.9 to 6.2 ms | 0.49 to 0.50 ms |

How the runtime evaluates, on the third plan, the one that tells them apart:

| Evaluation | Median | Kept |
|---|---|---|
| A function that walks the tree, a `switch` on the name of each operator | 2.1 to 2.6 ms | No: over the budget at the cost limit |
| The tree turned into nested closures | 9.2 to 11.0 ms | No: V8 calls each closure through a site with many targets, and does not inline them |
| The tree written once as a flat program for a stack, run in one loop | 0.43 to 0.44 ms | Yes |

The 37 cases give the compiler's value in the runtime. Fixture 10 draws the end of the line
at (1050, 230) when `h` is 1, as `960 + h * 100 - 10` and `540 - (2h + h²) * 100 - 10`
give, and the frames forward and backward are equal. In Chrome the line is long at 1.3
seconds and has come down to the start point at the end, in both themes, with no message in
the console.

The run found one fault, corrected in the branch. The runtime first gave up on a tree
deeper than 64 levels, but a sum of 120 terms, which the compiler accepts, is 119 levels
deep, since `+` groups from the left: the third plan drew nothing. The compiler now refuses
an expression of more than 1,000 numbers, names and signs (`LCL-S040`), which costs more than
500 operations anyway, and the runtime's bound is 1,024 levels, so every tree the compiler
writes evaluates. Before, the compiler also walked a tree of any length, which a document
of a long enough line could have used to exhaust its stack.

**What it means:** the budget holds with room for every expression the compiler accepts:
the median at the cost limit is a fifth of the budget, and the bindings of a real story
cost about a hundredth of it. The 99th percentile at the cost limit passes 2 ms on some
runs, from the collection of the stacks each evaluation allocates and from other work on
the machine; it stays well inside a frame of 16 ms.

**What it does not show:** the time in Chrome, which runs the same V8 as Node but was not
timed here; a slower machine; and a plan of more than 200 bindings.

**Reproduce:** `LCL_WRITE_CASES=1 cargo test -p lcl --test expressions` writes the cases
again, and `pnpm exec vitest run packages/visual-runtime/test/expression.test.ts` checks
them and fixture 10. The script of item 3 builds its three plans with `lonely-chart build`
and imports `plan.ts`, `expression.ts`, `frame.ts` and `state.ts` of the runtime under
`node --experimental-strip-types`.
