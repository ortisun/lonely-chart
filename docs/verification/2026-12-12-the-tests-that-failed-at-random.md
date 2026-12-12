---
title: "The tests that failed at random"
type: record
area: verification
date: 2026-12-12
---

# The tests that failed at random

**Date:** 2026-12-12.

**What was run:** the test binaries of `crates/lcl-discover/tests/explore.rs`, of
`apps/cli/tests/cli.rs` and of `crates/lcl/tests/fuzz.rs`, in loops, alone, four at once, beside 24 busy loops of the shell,
and beside copies of the command line started at the same moment; a test that releases
threads together on the naming of the folder of `explore`; and the test file
`packages/player/test/showroom-studio.test.ts`, alone and in the full run of Vitest, timed
by phase. On the branch `fix/flaky-tests`, cut from `develop` at `30ca6e3`.

**On what:** an Apple M3 Max with 16 cores, macOS 26.7.3, Rust 1.98.0 and Node.js 26.13.1,
shared with other sessions of work, at load averages from 9 to 15.

**The result: each of the four failures had a cause in the code of the product or of its
test, not in the machine alone. `explore` named the folder of a run by the clock, which on
macOS counts microseconds: two threads released together got the same name 12 times in 200,
and 16 threads failed to make their folders 5 runs in 5; with a count instead, 50 runs in 50
pass. The test of `serve` with its output closed gave the server 5 seconds of attempts, while
macOS checks a program just linked before its first run, one program at a time: started with
14 other new programs, it failed 14 times in 15 before and passed 10 times in 10 after. The
test of the studio's shell spent 72 percent of its time in three `cargo run`; run once, the
test takes 1.4 seconds instead of 2.5 alone, and 3.5 seconds at most instead of 4.2 on a busy
machine. The fuzzer's budget of 2 seconds a mutant was tight even alone, at 1.3 to 1.7
seconds, because each compilation of a document that imports the badges parsed their manifest
of 3,537 entries again for its version: with the version kept, a compilation of the badges'
fixture takes 0.14 ms instead of 26 ms in a release build, the slowest mutant 80 ms, and the fuzzer passed 12
runs in 12 at a load average of 80, against 0 in 12 before.**

**What it does not cover:** Linux, where the clock counts nanoseconds and the check of a new
program does not exist, so neither cause showed there; the rate at which `make check` failed
on 2026-12-12, which is known only from two runs of other sessions, not from a count of all
runs; and a port taken by another program between the test's choice and the server's bind,
which the test of `serve` now answers by choosing another port but which was never seen; and the compiler in WebAssembly, which the studio runs on every edit and which read the badges' manifest the same way, was not timed.

## The figures

### The causes, as seen on 2026-12-12

| Test | What it printed | Cause |
|---|---|---|
| `the_sample_s_tests_pass_in_the_sandbox_and_their_records_become_test_backed` | `Failed("A folder for the run cannot be made: File exists (os error 17).")` | Two runs of one process got one folder name from the clock |
| `the_sandbox_refuses_the_network_...` and `tests_that_run_past_the_time_limit_...`, together | Both failed, and the binary finished in 0.52 seconds, before the 3 seconds of the time limit | The same: the run that could not make its folder removed it, and the other lost its own |
| `serve_keeps_serving_when_its_output_is_closed` | `left: None, right: Some("HTTP/1.1 404 Not Found")`, the binary finishing in 6.3 and 6.5 seconds instead of 1.7 | The server had not started within the 100 attempts of 50 milliseconds |
| `hostile_mutants_of_every_document_end_in_diagnostics_the_same_way_twice`, twice | A mutant of `103-name-badges` took 3.6 seconds, over the budget of 2, at a load average of about 85 | Each compilation parsed the manifest of the badges again for the set's version |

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

### The fuzzer and the badges

| Measure, in a debug build unless named | Before | After |
|---|---|---|
| 40 compilations of fixture 103, in a debug build | 10,485 ms | 21 ms |
| 40 compilations of fixture 103, in a release build | 1,036 ms | 5.7 ms |
| The slowest of 1,500 mutants, alone, three runs | 1.31, 1.36 and 1.69 s | 79.5, 80.8 and 80.1 ms |
| The whole run of 1,500 mutants, alone | 11.1 to 12.7 s | 4.0 s |
| 12 runs, three at once beside 24 busy loops, load average 80 | 0 pass: mutant 57 of the seed, from fixture 103, took 3.1 to 6.6 s | 12 pass, the slowest mutant 0.33 s |

Every run, before and after, counted 346 mutants that parsed without error and 77 that
compiled to a plan: the mutants and their answers are the same.

The budget stays a measure of elapsed time. It is there to catch time that grows with the
input faster than it should, which is what it caught: the work of one compilation grew with
the size of a set it imported. With that work gone the slowest mutant uses a sixth of the
budget on a machine at a load average of 80, so a measure of processor time would add nothing
but code.

The warm-up of the fuzzer called `lcl::assets::check_official`, which reads each set and keeps
nothing, so the first mutant that imported the icons also paid their reading, about 110 ms in
a debug build. It now reads each set's drawings and version into the store of the process
before the clock starts, as its comment always said.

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

The compilations of fixture 103 were timed by a test file, removed afterwards, that compiled
it 40 times after a first compilation, and a sample of its process with `sample` showed the
time in the parser of the subset of YAML, called from `Set::version`.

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
*   The branch kept the version of an official set once a process. The branch
    `feature/lazy-asset-sets`, merged into `develop` the same day, writes the version of each
    set from the build script instead, so a compilation reads no manifest for it; the merge
    keeps that, and a compilation of fixture 103 takes 5.3 ms for 40 in a release build on it,
    the same as with the cache
    ([the reference of the asset sets](../reference/assets.md)).
*   The fuzzer reads every set into the store of the process before its clock starts.
