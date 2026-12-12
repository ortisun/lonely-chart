---
title: "The escape on a character boundary: a panic of the parser corrected, and 1.6 million mutants with no failure"
type: record
area: verification
date: 2026-12-11
---

# The escape on a character boundary: a panic of the parser corrected, and 1.6 million mutants with no failure

**Date:** 2026-12-11.

**What was run:** `make fuzz` at 200,000 mutants in the release build, for the seeds 5,
7, 11, 42, 1999, 2026, 9001 and 31337, on the branch
`feature/escape-on-a-character-boundary`, cut from `develop` at `0e56d5a`.

**On what:** the 41 documents of the corpus: the 40 fixtures and the OSI Model; the
owner's laptop, an Apple M3 Max.

**The result: the eight seeds give 1.6 million mutants with no panic and no difference,
after two corrections. The parser panicked on a double-quoted text where `\u` was followed
by a byte-order mark, since the four digits it reads ended inside that character; it now
refuses the escape with `LCL-P016`. The fuzzer then compared a formatted text past the limit
of 100 diagnostics code by code, though which 100 are shown depends on the order of the
text; it now compares their severities and the count of the hidden ones.**

**What it does not cover:** the WebAssembly build, which runs the same parser and is
compared with the native answers on the fixtures by its own test; mutants past 8 MiB,
which the parser refuses before reading.

## The figures

| Seed | Parsed without error | Compiled to a plan | Slowest mutant |
|---|---|---|---|
| 5 | 41,777 | 8,772 | 40.4 ms, 4,353,103 bytes |
| 7 | 41,567 | 8,856 | 13.9 ms, 1,475,933 bytes |
| 11 | 41,621 | 8,732 | 40.3 ms, 12,506 bytes |
| 42 | 41,707 | 8,739 | 15.3 ms, 1,629,574 bytes |
| 1999 | 41,457 | 8,820 | 22.4 ms, 65,519 bytes |
| 2026 | 41,482 | 8,725 | 19.3 ms, 1,951,599 bytes |
| 9001 | 41,804 | 8,743 | 29.8 ms, 2,818,241 bytes |
| 31337 | 41,638 | 8,768 | 12.7 ms, 1,248,428 bytes |

Each seed ran 200,000 mutants; no mutant came near the budget of 2 seconds.

## How it was done

*   **The first fault.** Seed 2026 stopped at mutant 34,749: fixture 2 with `U+FEFF`
    inserted in line 15. `lonely-chart validate` on that mutant panicked at
    `crates/lcl/src/syntax/parser.rs:1020` on `develop` too, before the branch of groups and
    pan. The escape read `&self.src[at + 2..hex_end]`, which panics when `hex_end` is not a
    character boundary. It now reads with `get`, which gives nothing there, and shows the
    refused text up to the end of the character that the digits reach. The test
    `an_escape_cut_by_a_character_of_several_bytes_is_refused_without_a_panic` of
    `crates/lcl/tests/parser.rs` failed with the panic before the correction, and passes
    after it, for `\u` before `U+FEFF`, `\x` before `é`, `\U0` before `→` and `\u12` before
    an emoji.
*   **The second fault.** With the first corrected, seed 2026 stopped at mutant 171,746:
    fixture 23 with blocks repeated past 100 diagnostics, and a key the formatter moves.
    The text gave 1 `LCL-S004` and 99 `LCL-S009`, its formatted text 100 `LCL-S009`, with
    the same message of `LCL-P017`. The compiler kept what the limit promises: errors
    first, in the order of their spans. The check of the fuzzer, which wanted the same codes,
    was wrong for a text past the limit, and compares the sorted severities and the message
    of `LCL-P017` there.

## What follows

*   [The compiler](../architecture/compiler.md#the-rules) states both rules.
*   [`LCL-P016`](../reference/diagnostics.md#lcl-p016-the-text-is-not-valid-yaml) says how an
    escape is read and refused.
