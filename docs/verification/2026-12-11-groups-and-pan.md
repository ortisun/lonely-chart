---
title: "Groups and pan: six fixtures, a camera that follows a moving target to a ten-trillionth of a unit, and a frame in 0.02 ms"
type: record
area: verification
date: 2026-12-11
---

# Groups and pan: six fixtures, a camera that follows a moving target to a ten-trillionth of a unit, and a frame in 0.02 ms

**Date:** 2026-12-11.

**What was run:** the fixtures, the tests of the runtime and the player, the fuzzer, and a
measurement of the pan and of the cost of a frame, on the branch `feature/groups-and-pan`,
cut from `develop` at `ec50a86` and rebased on `fd273e2`.

**On what:** the 40 fixtures and the OSI Model; the owner's laptop, an Apple M3 Max, in
Node with Vitest 5.1.2.

**The result: the six new fixtures give exactly the diagnostics they expect, and the 40
fixtures and the OSI Model give the same answer natively and in WebAssembly. During a pan
with the duration and easing of a move, the middle of the camera stays on the moving
target to within 1.1 × 10⁻¹³ scene units at each of 101 times, and the camera keeps its
width and height exactly. Computing a frame of the OSI Model, which now has two groups and a
pan, takes a median of 0.02 ms and at most 0.52 ms over its 1,373 frames at 60 a second.
The fuzzer passes 200,000 mutants on four seeds; a fifth seed found a panic of the parser
that `develop` already had.**

**What it does not cover:** the cost of drawing a frame in a browser, which the renderer
spike measured and which a frame of a group changes only by one rectangle; the frame of a
group in the dark theme, which takes the stroke of a connector from the theme like every
connector; a color token written as the `stroke` of a frame, which the renderer draws as
written (see "What follows").

## The figures

| Measure | Result |
|---|---|
| Fixtures, valid and invalid | 40, each with its expected diagnostics (`make fixtures`, `crates/lcl/tests/fixtures.rs`) |
| New fixtures | 35 and 40 valid, 36 to 39 invalid |
| Formatted fixtures that keep their plan and their diagnostics | 33 (`crates/lcl/tests/format.rs`) |
| Documents with the native answer in WebAssembly | 41: the 40 fixtures and the OSI Model |
| Pan of fixture 35 over 1 s, sampled every 10 ms | 101 times |
| Largest distance from the camera's middle to the target's middle, kept inside the view | 1.1 × 10⁻¹³ units |
| Change of the camera's width or height during the pan | 0 units, at 448 by 252 |
| Frames of the OSI Model at 60 a second, end to end | 1,373 |
| Time to compute one, median and 95th percentile, three runs | 0.023 to 0.024 ms, 0.043 to 0.044 ms |
| Slowest one, three runs | 0.25 to 0.52 ms |
| The offline template of the player | 63,999 bytes on `develop`, 66,595 with groups and pan |
| Fuzzer, 200,000 mutants each, seeds 5, 7, 11 and 42 | No panic, no difference between two compilations, no formatted text with another plan; the slowest mutant 12.7 to 40.2 ms |
| Fuzzer, seed 2026 | A panic in the parser at mutant 34,749: a byte-order mark inserted after `\u` |

The figure of 1.1 × 10⁻¹³ is the rounding of floating point: the camera and the message are
interpolated by the same easing from the same start to the same end, which change e of
design 6 asked for.

## How it was done

*   **The fixtures.** Each new fixture's `expected.json` was written from the compiler's
    output, read against the design, and its summary written by hand.
    `uv run --with ruamel.yaml==0.19.1 python tools/check_fixtures.py --yaml --reference`
    checks the registry and the reference, and `cargo test -p lcl` compares every fixture.
*   **The pan.** A test that was not kept loaded the plan of fixture 35 with
    `inject("plans")`, and at every 10 ms of its pan compared the camera of `stateAt` with
    the camera centered on the message of `frameAt` and moved inside the view of 1,920 by
    1,080. The tests kept in `packages/visual-runtime/test/groups.test.ts` hold the same
    result at fewer times, and after a seek.
*   **The cost of a frame.** The same test timed `frameAt` with `performance.now()` at every
    1/60 s of each scene of the OSI Model along its path, three times.
*   **The fuzzer.** `LCL_FUZZ_ITERATIONS=200000 LCL_FUZZ_SEED=<seed> cargo test --release
    -p lcl --test fuzz -- --nocapture`. The mutant of seed 2026 was compiled again on
    `develop`, without this branch, and panicked there as well, at
    `crates/lcl/src/syntax/parser.rs:1020`.
*   **Negative controls.** With the pan reading its target where it is at the current time
    rather than where it is when the pan ends, the test "follows a target that moves with
    the same duration and easing, at every time" fails. Before a zoom kept its frame inside
    the view, the pan of the OSI Model moved down as well as along, and the receiver's stack
    never entered the frame; the test "keeps its frame inside the view" holds it.

## What follows

*   [Design 6](../architecture/designs/06-groups-and-pan.md) is built; its section 7 lists
    what the build changed.
*   [Build a plan](../guide/language/build-a-plan.md#group-appearances-and-follow-them-with-the-camera)
    teaches groups and pan, and [the diagnostics](../reference/diagnostics.md) hold the five
    new codes.
*   The panic of seed 2026 is corrected on its own branch, with the mutant as a test.
*   The renderer draws the `stroke` and `fill` of an appearance as written, so a word that
    names a token of the theme draws nothing. The second item before release 0.1.0, the
    corrections of the language, adds a fixture for an unknown color token
    ([the roadmap](../project/roadmap.md)).
