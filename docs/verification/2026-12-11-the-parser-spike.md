---
title: "The parser spike: the project's lossless parser against yaml-edit"
type: record
area: verification
date: 2026-12-11
---

# The parser spike: the project's lossless parser against yaml-edit

**Date:** 2026-12-11.

**What was run:** the parser of `crates/lcl` on the 30 fixtures of
[design 3](../architecture/designs/03-the-lcl-subset-of-yaml-and-the-language-fixtures.md)
with `cargo test -p lcl`, its timing example
`cargo run --release -p lcl --example parse_timing`, and the crate yaml-edit 0.3.6 on the same
fixtures in a throwaway program outside the repository.

**On what:** an Apple M3 Max, macOS, Rust 1.98.0, release builds.

**The result: both parsers give back every fixture byte for byte, but only the project's
parser gives the diagnostics of the subset. It gives the exact expected diagnostics of the
seven parse fixtures, changes only the bytes of an edited value, survives 5,000 random
inputs and 100,000 nested brackets, and reads a document of 1,000 entities and 1,000
appearances (184 kilobytes) in a median of 3.5 milliseconds.**

**What it does not cover:** the stages after the parse, the time in WebAssembly, and a fuzzer
that searches for inputs (the random test draws from a fixed alphabet). The size of the
compiled crate is measured by the WebAssembly spike.

## The figures

| Measure | The project's parser | yaml-edit 0.3.6 |
|---|---|---|
| Fixtures written back byte for byte | 30 of 30 | 30 of 30 |
| Parse fixtures (13 to 19) with their exact expected diagnostics | 7 of 7 | None: it accepts a tab, text over two lines, an anchor and a tag as YAML, without a diagnostic of the subset |
| Dependencies | None | 7 crates, among them `rowan` |
| License | MIT, the project's | Apache-2.0, allowed by decision record 9 |
| Nesting | Refused at level 65 with `LCL-P011`, also at 100,000 levels | Refused at level 256 with its own message |
| An edit of one value | Only the bytes of the value change (test `an_edit_of_one_value_changes_only_its_bytes`) | Not measured |
| 5,000 random inputs from YAML pieces | No panic, every input written back whole, tokens cover every byte | Not measured |
| Parse of 1,000 entities and 1,000 appearances, 6,011 lines | Median 3.49 ms, slowest 4.14 ms over 200 runs | Not measured |
| Parse of one fixture (yaml-edit, debug of the program) | | 5 to 137 microseconds |

## How it was done

*   The project's parser: `crates/lcl/tests/fixtures.rs` compares the diagnostics of the
    parse stage with `expected.json` of every fixture, field by field, and checks that the
    tokens cover the source without gap or overlap. `crates/lcl/tests/parser.rs` holds the
    edit, nesting, size, encoding and random-input tests.
*   yaml-edit: a program parsed each `document.lcl` with `YamlFile::from_str`, wrote it back
    with `to_string`, and compared the two texts. It then parsed a line of 100,000 nested
    brackets. `cargo tree` counted its dependencies.

## The fixtures it corrected

Running a real parser on the fixtures found three defects in them, corrected on the same
day:

*   Fixture 5 had `text: Seven layers in the model, four in the protocols` inside a flow
    mapping, where the comma ends the value. ruamel.yaml read it as valid YAML with a second
    key. The text is now quoted.
*   Fixture 16 pointed its span at the word `title` inside the text "The first title"
    instead of at the second key. `make fixtures` could not see it, because the text under
    the span was the right word.
*   Fixture 14 had a message that only the schema stage could write ("`title` takes text").
    The parse stage does not know types, so the message now says why tags are refused
    without naming the field's type.

## What follows

*   The parser stays the project's own, as
    [decision record 3](../architecture/decisions/0003-lcl-is-a-strict-subset-of-yaml.md)
    proposes. The reason is the diagnostics: yaml-edit reads the whole of YAML, so the
    subset's refusals would need a second pass over its tree, and its tree has no place for
    the recovery the fixtures ask for. The record stays `proposed` until the owner accepts
    it.
*   Build step 2 of [design 1](../architecture/designs/01-the-lonely-chart-language.md) is
    built: the lossless parser and the syntax tree.
