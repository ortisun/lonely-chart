---
title: "Explore asks before it runs a repository's code"
type: record
area: verification
date: 2026-12-14
---

# Explore asks before it runs a repository's code

**Date:** 2026-12-14.

**What was run:** `lonely-chart explore` from the branch `feature/explore-permission`, built
for debugging. A script of 20 lines of Python started it in a pseudo-terminal with the
module `pty`, waited for the question and typed one answer: an empty line, `n` and `yes`, then
`N` with `--capture`. The test `explore_runs_the_tests_in_the_sandbox_and_marks_the_records_test_backed`
of `apps/cli/tests/cli.rs` ran it with no terminal, and two unit tests of
`apps/cli/src/explore.rs` read twelve answers.

**On what:** the sample `examples/repositories/payment-platform` at `076d833`, with the
layer that `discover` wrote at that commit into a scratch folder. The machine was an Apple
M3 Max with macOS 26.7.3, Seatbelt, Node.js 26.13.1, Rust 1.98.0, and the headless shell
of Chrome for Testing 157.0.8103.50 for the capture.

**The result: only `yes` ran the tests, 19 passed and 13 records became `test-backed`. The
empty line, `n` and `N` ran nothing, left the layer byte for byte as it was, and ended with
status 1. With no terminal and no `--yes`, nothing ran, the standard output stayed empty
and the status was 2.**

**What it does not cover:** Linux and bubblewrap were not run by hand; the question comes
before the sandbox is chosen, so it is the same code there, and continuous integration runs
the test with no terminal on Ubuntu. No person answered the question: the answers were
typed by the script.

## The figures

| Answer | Status | What happened | `test-backed` records after |
|---|---|---|---|
| An empty line | 1 | `Nothing was run, and <layer> is unchanged.` | 0 |
| `n` | 1 | The same | 0 |
| `yes` | 0 | `Ran the tests of payment-platform at 076d833 in Seatbelt, … 19 passed and 0 failed.` | 13 |
| `N`, with `--capture` | 1 | The plan of the capture shown before the question, `It writes a picture …`, then nothing run; no folder `generated/captures` | 0 |
| No terminal, no `--yes` | 2 | `` error: `explore` runs the code of `payment-platform`, and asks you first, but the standard input is not a terminal. … `` and an empty standard output | 0 |
| `--yes`, no terminal | 0 | The run, as before this change | 13 |
| `--dry-run --yes` | 2 | `error: the argument '--dry-run' cannot be used with '--yes'` | 0 |

The unit tests read `y`, `Y`, `yes`, ` YES ` with a carriage return and `y` with no new
line as yes, and an empty line, `n`, `no`, `yep`, `y es`, `sim`, `1` and the end of the
input as no. After the end of the input the question is followed by a new line, so the
next line of output does not start on the line of the question.

## What the session found

macOS's `script -q /dev/null` was tried first as the terminal, and it sent the end of the
input before the answer it was given, so every answer read as no. The script of Python
waits for `[y/N] ` before it types, and is the one these figures come from. The scratch
folder that the plan names was not left behind after a no: the plan names it, and it is made
only when the run starts.

## What follows

[Explore a repository](../guide/repository/explore-a-repository.md#run-the-tests) shows the
question, and [the command's reference](../reference/commands.md#explore) gives every
answer and status.
