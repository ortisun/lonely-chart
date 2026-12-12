---
title: "The tests that failed at random"
type: record
area: verification
date: 2026-12-12
---

# The tests that failed at random

**Date:** 2026-12-12.

**What was run:** the test binaries of `crates/lcl-discover/tests/explore.rs` and of
`apps/cli/tests/cli.rs`, in loops, alone, four at once, beside 24 busy loops of the shell,
and beside copies of the command line started at the same moment; a test that releases
threads together on the naming of the folder of `explore`; and the test file
`packages/player/test/showroom-studio.test.ts`, alone and in the full run of Vitest, timed
by phase. On the branch `fix/flaky-tests`, cut from `develop` at `30ca6e3`.

**On what:** an Apple M3 Max with 16 cores, macOS 26.7.3, Rust 1.98.0 and Node.js 26.13.1,
shared with other sessions of work, at load averages from 9 to 15.

**The result: each of the three failures had a cause in the code of the product or of its
test, not in the machine alone. `explore` named the folder of a run by the clock, which on
macOS counts microseconds: two threads released together got the same name 12 times in 200,
and 16 threads failed to make their folders 5 runs in 5; with a count instead, 50 runs in 50
pass. The test of `serve` with its output closed gave the server 5 seconds of attempts, while
macOS checks a program just linked before its first run, one program at a time: started with
14 other new programs, it failed 14 times in 15 before and passed 10 times in 10 after. The
test of the studio's shell spent 72 percent of its time in three `cargo run`; run once, the
test takes 1.4 seconds instead of 2.5 alone, and 3.5 seconds at most instead of 4.2 on a busy
machine.**

**What it does not cover:** Linux, where the clock counts nanoseconds and the check of a new
program does not exist, so neither cause showed there; the rate at which `make check` failed
on 2026-12-12, which is known only from two runs of other sessions, not from a count of all
runs; and a port taken by another program between the test's choice and the server's bind,
which the test of `serve` now answers by choosing another port but which was never seen.

## The figures

### The causes, as seen on 2026-12-12

| Test | What it printed | Cause |
|---|---|---|
| `the_sample_s_tests_pass_in_the_sandbox_and_their_records_become_test_backed` | `Failed("A folder for the run cannot be made: File exists (os error 17).")` | Two runs of one process got one folder name from the clock |
| `the_sandbox_refuses_the_network_...` and `tests_that_run_past_the_time_limit_...`, together | Both failed, and the binary finished in 0.52 seconds, before the 3 seconds of the time limit | The same: the run that could not make its folder removed it, and the other lost its own |
| `serve_keeps_serving_when_its_output_is_closed` | `left: None, right: Some("HTTP/1.1 404 Not Found")`, the binary finishing in 6.3 and 6.5 seconds instead of 1.7 | The server had not started within the 100 attempts of 50 milliseconds |

### The folder of a run of `explore`

| Measure | Before | After |
|---|---|---|
| Two threads released together get the same name | 12 in 200 | Never: the name is a count of the process |
| 16 threads released together each make a folder | Failed 5 runs in 5, `File exists` | Passed 50 runs in 50 |
| The binary of `explore.rs`, alone | 20 runs in 20 pass | 20 runs in 20 pass |
| The binary, four at once, beside 24 busy loops | 40 runs in 40 pass | 40 runs in 40 pass |
| The two tests of the sandbox, four binaries at once | 200 runs in 200 pass | 200 runs in 200 pass |

The runs of the whole binary did not fail before the change: its five tests reach the naming
at different moments, so their names rarely fall in the same microsecond. The test of 16
threads makes the collision certain, and is the test that guards the correction.

### The start of a program just linked

| Measure | Seconds |
|---|---|
| `lonely-chart --version`, first run after a link | 0.63 |
| The same, second run | 0.00 |
| The last of 30 new copies started at the same moment | 13.8 |
| `serve_keeps_serving_...` alone, after each of 20 links | 0.63 to 0.72, 20 runs in 20 pass |

| `serve_keeps_serving_...` started beside 14 new copies | Runs | Failed | Seconds |
|---|---|---|---|
| Before: 100 attempts of 50 milliseconds | 15 | 14 | 4.05 to 5.39 |
| After: wait until the server answers or stops | 10 | 0 | 0.94 to 9.71 |

### The test of the studio's shell

| Phase, alone | Before, ms | After, ms |
|---|---|---|
| The three documents compiled | 1,765 (three `cargo run`) | 610 (one `cargo build`, then the program) |
| The studio's specimens loaded through Vite | 618 | 803 |
| The whole test | 2,462 | 1,337 to 1,454 |

| Where it ran | Before, ms | After, ms |
|---|---|---|
| The full run of Vitest | 3,297 | 2,135 and 2,362 |
| `packages/player` beside 24 busy loops | 4,211 and 4,125 | 3,509 and 2,392 |

## How it was done

The loops are shell scripts kept outside the repository: one runs a test binary a number of
times and keeps each output, another starts busy loops of the shell for a number of seconds.
The binaries were copied before each change, so the runs before and after used the same
tests. The collision of names was measured by a test, removed afterwards, that released two
threads with a barrier and compared the names the old function gave them. The start of a new
program was measured by copying `target/debug/lonely-chart`, 27 MB, to fresh files and
starting them together; the test of `serve` ran after `touch apps/cli/src/main.rs` and a
build, so its program was always new. The phases of the shell's test were timed by a test
file, removed afterwards, that ran each step of `renderedShell` in turn.

The failures of 2026-12-12 were read from the outputs of `make check` that two other
sessions printed that day.

## What follows

*   `explore` names the folder of a run `lonely-chart-explore-<process>-<run>`, makes it new
    or not at all, and removes only a folder it made; the probe's file is named from the
    same run ([Explore a repository](../guide/repository/explore-a-repository.md),
    [the reference of `explore`](../reference/commands.md)).
*   The test of `serve` with its output closed waits for the server to answer or to stop,
    with a limit of 120 seconds that only stops a test that would never end, and chooses
    another port when the server says it cannot listen.
*   The documents of the showroom are compiled by one `cargo build` and the program it names
    (`commandLine`, [the reference of the player](../reference/player.md)). The limit of the
    test of the studio's shell goes from 20 seconds to 10, above the default of 5 only for a
    machine busy with other work.
