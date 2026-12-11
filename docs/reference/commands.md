---
title: "Commands"
type: reference
area: reference
date: 2026-12-11
summary: "Every command of the lonely-chart command line, with its arguments, its output and its exit status."
---

# Commands

This page lists every command of `lonely-chart`, the command line of the product, with its
arguments, what it prints and its exit status. It is complete: a command that is not on
this page is not built. The commands are in the order a person uses them;
[Check a document](../guide/language/check-a-document.md) explains `validate` with a worked
example.

## How to read an entry

Each entry gives the syntax, the arguments, where the output goes, the exit status, the
date it was built, and an example from a real run. Text in `<angle-brackets>` is replaced
by a value.

## Options of every command

| Option | What it does |
|---|---|
| `--help`, `-h` | Prints the help of the command line or of one command, and ends with the status 0 |
| `--version`, `-V` | Prints `lonely-chart` and the version, such as `lonely-chart 0.0.0`, and ends with the status 0 |

Run without a command, `lonely-chart` prints its help to the standard error and ends with
the status 2.

## Documents

### `validate`

Checks documents of LCL and prints each diagnostic where it is.

| | |
|---|---|
| **Syntax** | `lonely-chart validate <path>` |
| **Arguments** | `<path>`: a `.lcl` file, or a folder. A folder is searched for `.lcl` files at every depth, skipping folders whose name starts with a dot |
| **Output** | Each diagnostic, then the line `Checked <n> files: ...`, to the standard output. A problem with the path, to the standard error |
| **Exit status** | `0` when no document has an error; `1` when one has; `2` when the path does not exist, holds no `.lcl` file or cannot be read |
| **Files** | Reads the documents and the files their paths name. Writes nothing |
| **Since** | 2026-12-11, [design 1, contract 4](../architecture/designs/01-the-lonely-chart-language.md) |

Each document is compiled by every stage of [the compiler](../architecture/compiler.md),
with its own folder as its package. A file that is not UTF-8 is reported with `LCL-P015`
and goes no further. A diagnostic is printed in this shape:

```text
<severity>[<code>]: <message>
  --> <file>:<line>:<column>
   |
<n> | <the source line>
   |     ^^^^ under the span
   = related at <line>:<column>: <message>
   = fix: replace it with `<text>`
```

The lines `= related at` and `= fix` appear only when the diagnostic has them; a fix that
removes the text reads `= fix: remove it`. Run from the root of the repository on the valid fixtures of the language:

```bash
lonely-chart validate tests/fixtures/valid
```

```text
info[LCL-L001]: No entity appears in both `tcp-ip` and `closing`, so this morph plays as a crossfade.
  --> tests/fixtures/valid/05-morph-between-views/document.lcl:69:47
   |
69 |           - transition: {to: closing, effect: morph, duration: 800ms}
   |                                               ^^^^^

warning[LCL-S011]: No installed plugin declares `acme-review`, so its data is kept and not checked.
  --> tests/fixtures/valid/12-extension-namespace/document.lcl:13:3
   |
13 |   acme-review:
   |   ^^^^^^^^^^^

Checked 12 files: 0 errors, 1 warning, 1 info.
```

The status is 0: a warning and an information do not fail the command.

## Not built

`fmt`, `build` and `serve` are specified in
[design 1, contract 4](../architecture/designs/01-the-lonely-chart-language.md) and arrive
with milestone 1 of [the roadmap](../project/roadmap.md). Until then the command line
refuses them as unknown commands, with the status 2.

## History

| Date | What changed |
|---|---|
| 2026-12-11 | First written, with `validate`. |
