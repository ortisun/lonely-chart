---
title: "The fuzzer: 1.6 million mutants through the whole compiler, three faults found and a fourth beside them, none left"
type: record
area: verification
date: 2026-12-11
---

# The fuzzer: 1.6 million mutants through the whole compiler, three faults found and a fourth beside them, none left

**Date:** 2026-12-11.

**What was run:** `crates/lcl/tests/fuzz.rs`, at 1,500 mutants in the debug build as
`make check` runs it, and with `make fuzz` at 200,000 mutants in the release build for the
seeds 5, 7, 11, 42, 1999, 2026, 9001 and 31337, on the branch `feature/fuzzer`, cut from
`develop` at `456d36c`.

**On what:** the 35 documents of the corpus: the 13 valid fixtures, the 21 invalid ones
and the OSI Model; the owner's laptop, an Apple M3 Max.

**The result: after the corrections, the eight seeds give 1.6 million mutants with no
panic, the same answer from two compilations, a formatted text with the same plan and the
same diagnostics, and none over the budget of 2 seconds. In the release build, the slowest
of the 200,000 mutants of seed 2026 took 18.9 milliseconds for 62,674 bytes, a run takes 53
seconds, and the test's process peaks at 42 to 56 megabytes. In the debug build,
`make check`'s 1,500 mutants take 3.7 seconds and the slowest 68 milliseconds.**

**What it does not cover:** the package reader, which is not built; the WebAssembly
build, whose answers are compared with the native ones on the fixtures by another test;
the memory of one mutant, since only the peak of the process is read; inputs past 8 MiB,
which the parser refuses before reading (`LCL-P012`); and mutants of the libraries'
documents, which only a document that imports them reaches.

## What a mutant is

A mutant starts from one document of the corpus and receives one mutation, then each
further one with a chance of one half, up to five. A mutation is one of ten: a byte
flipped; a line deleted, duplicated or swapped with another; a line indented or unindented
by two spaces; one of 44 tokens inserted in a line, chosen among the YAML that the subset
refuses, the characters that change structure, and values at the edges of their types; the
start of the document joined to the end of another; a block of up to six lines repeated 2
to 51 times; 60 to 99 levels of nesting; a scalar of 1,000 to 21,000 bytes.

| Seed | Mutants | Parsed without error | Compiled to a plan |
|---|---|---|---|
| 1,500 a run of `make check` | 1,500 | 323 | 75 |
| 5 | 200,000 | 40,246 | 8,975 |
| 7 | 200,000 | 39,685 | 8,938 |
| 11 | 200,000 | 39,697 | 8,862 |
| 42 | 200,000 | 39,823 | 8,915 |
| 1999 | 200,000 | 39,886 | 9,011 |
| 2026 | 200,000 | 39,948 | 8,980 |
| 9001 | 200,000 | 40,149 | 9,182 |
| 31337 | 200,000 | 39,825 | 9,038 |

About a fifth of the mutants get past the parser and one in 22 through every stage, so the
schema, the resolution, the semantic stage and the lowering all receive hostile input. The
test fails a run where fewer than one in ten parse or fewer than one in fifty compile.

## The faults it found

| Found by | The fault | The correction |
|---|---|---|
| Seeds 7, 11 and 1999, mutants 20,820, 30,531 and 25,561: two lines of fixture 6 swapped | The plan kept the properties of an appearance in the order written, so a document and its formatted text gave two plans that differ in bytes | The lowering writes them in the order of the schema, as the formatter does. A document already in the canonical form, every fixture and the OSI Model, keeps its bytes |
| Seed 11, mutant 58,599: the lines of fixture 2 shifted so that a folded block `>-` starts with a blank line | The formatter dropped the blank line, a line feed at the start of the value | The formatter keeps the blank lines between a block's header and its first line |
| The test written for the fault above | With the chomping indicator `+`, the formatter dropped the blank lines after the last line, which are line feeds of the value, before the next key and at the end of the file | The formatter keeps them, and spares them when it removes blank lines at the end of the file |
| Seed 7, mutant 15,359: `reveal: re/quest` in fixture 4 | "Did you mean" chose between `request` and `query`, both two edits from `quest`, by the order of a hash map: 9 of 12 runs of `validate` gave one, 3 the other | Of two names as close, the first in alphabetical order |

Each correction has its test: `properties_take_the_order_of_the_schema_so_formatting_never_changes_a_plan`
in `crates/lcl/tests/lowering.rs`,
`a_block_scalar_keeps_the_blank_lines_at_its_start_and_those_its_chomping_keeps` in
`crates/lcl/tests/format.rs`, and the test of `nearest` in `crates/lcl/src/schema/mod.rs`.
A search of the compiler for other iterations over a hash map found two, both into
`nearest`.

## Two rules of the test corrected

The first runs also corrected the test itself, in two places where it asked more than the
design promises. Putting `lcl` first is the formatter's work (design 4, decision 1), so
`LCL-S003` may go when a text is formatted. And that diagnostic stops the stages after the
schema, so they run once it is gone and may find what the mutant holds: a binding cycle, in
seed 7's mutant 10,907. The rule is now: a text without `LCL-S003` keeps exactly its
diagnostics; a text with it loses it, and nothing more is compared.
