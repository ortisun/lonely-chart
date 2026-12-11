---
title: "The formatter on the fixtures and on random texts"
type: record
area: verification
date: 2026-12-11
---

# The formatter on the fixtures and on random texts

**Date:** 2026-12-11.

**What was run:** `cargo test -p lcl --test format`, `cargo test -p lonely-chart`, and
`cargo run --release -p lcl --example parse_timing`, on the branch `feature/formatter` cut
from `develop` at `6e6ca73`.

**On what:** the 30 fixtures of
[design 3](../architecture/designs/03-the-lcl-subset-of-yaml-and-the-language-fixtures.md),
20,000 random texts built from 29 pieces of YAML, and the generated document of 1,000
entities, on an Apple M3 Max with macOS and Rust 1.98.0.

**The result: the formatter keeps the meaning, the comments and the diagnostics of the 23
fixtures that parse and of the 5,437 random texts the parser accepts, and formatting its
output again changes nothing. It formats the 1,000 entities in a median of 11.4
milliseconds.**

**What it does not cover:** documents larger than the generated one, and texts with long
lines in many languages; the random pieces include `é` and `→` only.

## The figures

| Measure | Result |
|---|---|
| Fixtures that parse, formatted with the same meaning, comments and diagnostic codes | 23 of 23 |
| Fixtures refused by the parser, left unformatted | 7 of 7 (13 to 19) |
| Random texts the parser accepts, of 20,000 | 5,437 |
| Of those, formatted with the same meaning and comments, and idempotent | 5,437 of 5,437 |
| Format the 1,000 entities, median and slowest of 200 runs | 11.38 ms, 12.10 ms |
| Parse alone of the same document, for comparison | 3.86 ms, 4.57 ms |

## How it was done

The meaning of a document is compared as text built from its tree: a mapping as its keys
and values sorted by key, a sequence as its items in order, a scalar as its value, whatever
its quotes. The comments are compared as the sorted list of their texts. The test of the
fixtures also compares the codes of `lcl::check` before and after.

The random test found three defects before the branch was committed: a root that was not a
mapping was dropped, blank lines inside a literal block were lost, and a test of mine
expected a blank line to vanish when its key moved. The first led to decision 8 of
[design 4](../architecture/designs/04-the-canonical-form.md), the second was corrected, and
the third test was corrected to follow decision 6.

The time is three times the parse because the formatter asks the parser, for each of the
6,000 values of the document, whether the value reads back unchanged without quotes.

## What follows

*   Build step 8 of [design 1](../architecture/designs/01-the-lonely-chart-language.md) is
    built, and `fmt` joins `validate` among the commands of milestone 1.
*   If formatting a large document becomes slow in the studio, the question of decision 3
    can be answered by a function of the parser that reads one scalar, instead of a parse
    of a small document.
