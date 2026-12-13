---
title: "The language fixtures in XML"
type: record
area: verification
date: 2026-12-13
---

# The language fixtures in XML

**Date:** 2026-12-13.

**What was run:** the branch `feature/fixtures-in-xml`, cut from `develop` at 3adc040 and
merged with `develop` at 882a92ab:

*   `lonely-chart convert --to xml` on the `document.lcl` of every folder of
    `tests/fixtures/valid/` and `tests/fixtures/invalid/`, by a script kept out of the
    repository, then `LCL_WRITE_FIXTURES=1 cargo test -p lcl --test fixtures`, which writes
    each `expected.json` from the compiler;
*   a script that compared each new `expected.json` with the one of `develop`: code, severity,
    message, related places and fix of each diagnostic, then its span and the text under it;
*   `make xml`, `make fixtures`, `cargo test -p lcl --test xml`, which converts each fixture
    to the other spelling and validates the XML with `xmllint`;
*   `/usr/bin/time -p cargo test -p lcl`, after a build, twice before the change and twice
    after;
*   the fuzzer, `make fuzz` with 200,000 mutants, on six random seeds.

**On what:** an Apple M3 Max on macOS 26.7.3, Rust 1.98.0, `xmllint` of libxml 2.9.13, 96
language fixtures.

**The result: 83 of the 96 fixtures are now in XML and 13 stay in YAML because their subject
is YAML. Every diagnostic keeps its code and severity. Three messages and fixes changed
wording, and 102 spans moved. The fuzzer then found four faults in the reader and writer of
XML, all now corrected.**

**What it does not cover:** the libraries and layers that the fixtures read (fixtures 48 to
50, 92, 94 and 95) are still in YAML. The examples that the guides and the reference write
for their own pages were not converted, except where they quote a fixture. One failure of the
fuzzer, on fixture 43, which stays in YAML, is a fault of the formatter of YAML and is not
corrected here.

## The figures

### The spellings

| Group | Fixtures | Spelling | Why |
|---|---|---|---|
| Valid | 31 | XML | Converted; fixtures 06, 10 and 82, which held a twin of XML, keep only the twin |
| Invalid | 52 | XML | Converted |
| `valid/02-comments-and-layout` | 1 | YAML, with its twin of XML | Its subject is the layout of a file of YAML, which the formatter of YAML and the code editor are tested on |
| `valid/07-scalars-typed-by-schema` | 1 | YAML | Its subject is the rule that a scalar of YAML takes its type from its field ([decision record 3](../architecture/decisions/0003-lcl-is-a-strict-subset-of-yaml.md)); an attribute of XML is always text |
| `invalid/13` to `19`, `invalid/41` | 8 | YAML | Errors of the parser of YAML (`LCL-P001`, `P003`, `P005`, `P007`, `P008`, `P009`, `P011`): the converter refuses them |
| `invalid/20-missing-version` | 1 | YAML | Its subject is the fix of `LCL-S001`, the line `lcl: 1.0`; in XML the error stays with its own words and no fix |
| `invalid/25-color-read-as-comment` | 1 | YAML | `LCL-S012` would become `LCL-S006`: in XML `#` starts no comment |
| `invalid/43-expression-split-by-a-comma` | 1 | YAML | `LCL-S015` has no writing in XML, where a point is the text of one attribute |

Of the 52 invalid fixtures in XML, the XSD refuses 11 and accepts 41, as the new key `"xsd"`
of each `expected.json` says.

### The diagnostics

63 files `expected.json` changed. In each, code, severity and related places are the same as
in YAML. What changed:

| Fixture | Diagnostic | In YAML | In XML |
|---|---|---|---|
| `invalid/42` | `LCL-S014`, message | Write a quoted hexadecimal color such as `"#6B7280"` | Write a hexadecimal color such as `#6B7280` |
| `invalid/99` | `LCL-S032`, message | `lines` takes `[first, last]` | `lines` takes `first, last` |
| `invalid/99` | `LCL-S032`, fix | `[58, 65]` | `58, 65` |
| `invalid/36` | the two `LCL-S013` | in the order of the keys | in the order of the attributes, swapped |

102 spans moved to the line and column of the same text in XML. The text under five spans
changed: `h < 0.5` became `h &lt; 0.5` in fixture 114, `"validation>ledger"` lost its quotes
in fixtures 90 and 91, and `{id: floating}` became `<appearance id="floating"/>` in fixture
91. `LCL-S004` says "The file has no key" in both spellings.

### The size of the fixtures

The 83 converted documents went from 71,735 bytes of YAML to 115,584 bytes of XML, 1.61
times as many.

### The time of the tests

| `cargo test -p lcl` | Wall clock | Processor time of the user |
|---|---|---|
| Before, `develop` at 3adc040 | 41.7 s, 40.9 s | 42.4 s |
| After, at the conversion, eff77fd4 | 23.6 s, 22.6 s | 81.5 s |
| After, merged with `develop` at 882a92ab | 41.5 s, 31.9 s | 103.2 s, 103.7 s |

The test of transactions applied every operation to every fixture one after the other and
took about 60 s on the fixtures in XML. It now runs one thread a fixture and takes about 13 s,
which is why the wall clock fell as the processor time rose. The last row runs the tests that
`develop` added in between and was taken while other builds ran on the machine, so it is
not comparable with the first row.

### The fuzzer

Before the corrections, the fuzzer failed on the mutants of the fixtures in XML in four ways.
Each was fixed with a test in `crates/lcl/tests/xml.rs`:

| Mutant | Fault |
|---|---|
| `<imports>` moved inside `<views>` | The writer named the element by its kind and also wrote `kind` as an attribute, so each formatting added one more |
| `version` misspelled on `<lcl>` | The writer added `version="1.0"`, which hid `LCL-S001` |
| A view of the kind `mermaXd` | Written `<view kind="mermaXd">`, it was read back as the kind `view` |
| `é` inside an element nested past the limit | The reader passed over the element a byte at a time and panicked inside the character |

After, five of six runs of 200,000 mutants pass. The sixth fails on fixture 43, a YAML fixture
this change does not touch: a mutated function name in a flow list gives `LCL-S006` once
formatted instead of `LCL-S015`.

## How it was done

The conversion and the comparison are short scripts of Python that read `git show develop:`
for the old `expected.json`. The test `fixtures` writes `expected.json` with its keys in the
order of the fixtures: `summary`, `xsd`, `diagnostics`, then each diagnostic's `code`,
`severity`, `message`, `span`, `related` and `fix`. The `xsi:schemaLocation` of each converted
document was made relative, `../../../../packages/contracts/lcl-1.0.xsd`, and
`make fixtures` now checks that every file of XML under `tests/` and `examples/` names the XSD
of the checkout. That check found that the manifest of the conformance set of the importer
of Excalidraw named a folder one level too shallow.

## What follows

[The fixtures](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures) say which
fixture is in which spelling and why. [The XML reference](../reference/xml.md#the-checks)
lists the checks. The libraries and layers of the fixtures, the examples of the guides, and
the failure of the fuzzer on fixture 43 stay open in [the roadmap](../project/roadmap.md).
