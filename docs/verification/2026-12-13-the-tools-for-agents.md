---
title: "The tools for agents, driven over the protocol"
type: record
area: verification
date: 2026-12-13
---

# The tools for agents, driven over the protocol

**Date:** 2026-12-13.

**What was run:** `lonely-chart mcp --root .` from the branch `feature/mcp-server`, built for
debugging, driven by a client of 25 lines of Python that writes one message of JSON-RPC a
line on the server's standard input and reads one answer a line; then `lonely-chart apply`
on the proposal the session wrote. The same session is the test `apps/cli/tests/mcp.rs`,
which runs in `make check`.

**On what:** a copy of `examples/repositories/payment-platform` made a Git repository of its
own at revision `ba1c58f`, with the author's document of the guide *Correct a generated
story* beside it as `document.lcl`; an Apple M3 Max, macOS 26.7.3, Rust 1.98.0.

**The result: the seven tools answered as Contract 5 of design 29 says, every path out of the
root was refused, `apply` wrote the proposal once and refused it the second time, and no
answer held the canary or the planted instruction of the sample. Each call took under
300 milliseconds in the debugging build.**

**What it does not cover:** no client of an agent was used; the messages are those the
protocol defines, written by the test. The versions of the protocol were checked by the
answer to `initialize`, not by a client of each version. The times are of the debugging
build, three rounds of each tool, on the sample of 15 files; they say nothing of a large
repository.

## The figures

The time from writing a call to reading its answer, three rounds:

| Tool | Arguments | Round 1 | Round 2 | Round 3 |
|---|---|---|---|---|
| `sweep` | `folder: "."` | 55.6 ms | 85.6 ms | 124.6 ms |
| `flows` | `folder: "."` | 83.9 ms | 132.4 ms | 67.7 ms |
| `facts` | `file: "src/payments.ts"` | 61.2 ms | 135.9 ms | 105.7 ms |
| `validate` | `document: "document.lcl"` | 20.7 ms | 89.3 ms | 26.0 ms |
| `build` | `document: "document.lcl"`, `dry_run` | 281.8 ms | 76.2 ms | 116.8 ms |

What the session checked:

| Check | Result |
|---|---|
| `initialize` with `2025-11-25`, `2025-06-18`, `2024-11-05` | The same version answered |
| `initialize` with `1999-01-01` | `2025-11-25` answered |
| `tools/list` | `sweep`, `discover`, `flows`, `facts`, `validate`, `propose`, `build`; `discover`, `propose` and `build` not read-only |
| A line that is not JSON | Error `-32700`, `id` null |
| `resources/list`, a tool `explore` | Errors `-32601` and `-32602` |
| A path by `..`, an absolute path, a link out of the root, for every tool | Refused, nothing read or written |
| `discover` with `dry_run`, then without, then with again | Nothing written; then the layer and the inventory; then `exists: true`, `changes: false` |
| `facts` of `test/payments.test.ts` | No field `quoted`; with `quoted: true`, the names of the tests |
| The canary `lccanary_` and the words of the planted comment | In no answer of `discover`, `sweep`, `flows` or `facts` |
| `propose` with `dry_run` | The difference, no file |
| `propose` | `proposals/document-6c9b98a08948.json`, the document unchanged |
| `propose` of an identifier out of form | Refused with `LCL-` diagnostics |
| `apply --dry-run`, `apply`, `apply` again | Shown; written, its digest the proposal's `result`; refused with status 1 |

## How it was done

The scratch project was a copy of the sample with `git init` and one commit, so that
discovery read its revision from Git. The client started the server, sent `initialize` and
`notifications/initialized`, then one `tools/call` a line, and printed each answer. The
times were taken with `time.perf_counter()` around the write of a call and the read of its
answer, in one session, after `initialize`.

## What follows

The guide [Work with an agent](../guide/repository/work-with-an-agent.md) shows this session.
The rest of Verification 6 of [design 29](../architecture/designs/29-presentations-of-the-flows.md),
that the layer is the same with and without the planted instruction and that no offline file
holds the canary, waits for Build step 8 of design 26, the golden presentation Payment
Lifecycle.
