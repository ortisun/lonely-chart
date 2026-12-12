---
title: "Format a document"
type: guide
area: language
date: 2026-12-11
summary: "Rewrite a document in the canonical form of LCL with lonely-chart fmt, check a folder in continuous integration with --check, and know what the formatter keeps."
---

# Format a document

`lonely-chart fmt` rewrites documents of LCL in the one canonical form, so that every story
reads the same way and a review shows only what changed. It keeps the meaning, every comment
and your blank lines. This page shows how to format a document, how to check a folder
without changing it, and what the canonical form is.

## What it does

The formatter reads a document and writes it back with keys in the order the schema lists
them, two spaces of indentation, quotes only where a value needs them, and comments beside
what they describe. [Design 4](../../architecture/designs/04-the-canonical-form.md) gives
each rule with its reason.

| What you wrote | What the formatter writes | Why |
|---|---|---|
| `title` before `id` | `id` first | Keys follow the schema, which puts the identifier first |
| Four spaces, or a sequence at the column of its key | Two spaces, the sequence under its key | One indentation |
| `title: 'A story'` | `title: A story` | Quotes only when the parser needs them |
| `title: '#1 in the list'` | `title: "#1 in the list"` | Without quotes, `#` would start a comment |
| `{title: B,id: a}` | `{id: a, title: B}` | One spacing in a collection on one line |
| `value      # note` | `value # note` | A comment one space after its value |
| Three blank lines | One blank line | Your paragraphs stay, at most one blank line |

A document keeps its spelling. A document of XML, `.lcl.xml`, is written in the canonical
XML of [the mapping](../../reference/xml.md#the-mapping): attributes and elements in the
order of the schema, two spaces of indentation, double quotes, the root's namespaces and
`xsi:schemaLocation` one a line, and the comments where they were. Run on a document written
with four spaces, single quotes and `title` first:

```xml
<?xml version="1.0" encoding="UTF-8"?>
<lcl xmlns="https://github.com/ortisun/lonely-chart/lcl/1.0" version="1.0">
    <document title='A story' id="a-story"/>
    <model>
        <entities>
            <!-- The one thing. -->
            <entity title="Box" id="box"><description>A box</description></entity>
        </entities>
    </model>
</lcl>
```

```bash
lonely-chart fmt story.lcl.xml
```

```text
Formatted `story.lcl.xml`.
Checked 1 file: formatted 1.
```

```xml
<?xml version="1.0" encoding="UTF-8"?>
<lcl xmlns="https://github.com/ortisun/lonely-chart/lcl/1.0"
     xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
     xsi:schemaLocation="https://github.com/ortisun/lonely-chart/lcl/1.0 https://raw.githubusercontent.com/ortisun/lonely-chart/main/packages/contracts/lcl-1.0.xsd"
     version="1.0">
  <document id="a-story" title="A story"/>
  <model>
    <entities>
      <!-- The one thing. -->
      <entity id="box" title="Box">
        <description>A box</description>
      </entity>
    </entities>
  </model>
</lcl>
```

A document that named no XSD gets the address of the XSD on GitHub, so an editor can check
it; one that names its own keeps it.

## How it works

```mermaid
flowchart LR
    text["document.lcl"] --> parse["parse"]
    parse -- "an error" --> keep["left as it is,<br/>reported"]
    parse -- "no error" --> order["order the keys<br/>by the schema"]
    order --> write["write each value<br/>and place the comments"]
    write --> same{"same text?"}
    same -- "yes" --> nothing["nothing to do"]
    same -- "no" --> out["write the file,<br/>or list it with --check"]
```

The diagram shows the path of one document. A document the parser refuses is not formatted,
because what the parser could not read cannot be written back faithfully: run
[`lonely-chart validate`](check-a-document.md) to see why. For every value, the formatter
asks the parser whether the value would read back the same without quotes, so the two never
disagree.

## Check a folder without changing it

In continuous integration, or before a commit, check that every document is in the
canonical form:

```bash
lonely-chart fmt --check payment
```

This document was written quickly, with four spaces, quotes it does not need and `title`
before `id`:

```yaml
# How a payment is checked, written quickly.
lcl: 1.0
document:
    title: 'How a payment is checked'
    id: payment

model:
    entities:
    - {title: Payment request, id: request}
    - id: validation
      title: "Validation"     # the step the story is about
```

The command lists it and ends with the status 1:

```text
`payment/document.lcl` is not in the canonical form.
Checked 1 file: 1 not in the canonical form.
```

## Format the documents

Run the command without `--check` to rewrite the files:

```bash
lonely-chart fmt payment
```

```text
Formatted `payment/document.lcl`.
Checked 1 file: formatted 1.
```

The document is now:

```yaml
# How a payment is checked, written quickly.
lcl: 1.0
document:
  id: payment
  title: How a payment is checked

model:
  entities:
    - {id: request, title: Payment request}
    - id: validation
      title: Validation # the step the story is about
```

The comments are where they were, the blank line before `model` stays, and the meaning is
the same: `lonely-chart validate payment` gives the same result before and after. Run the
check again and it passes:

```text
Checked 1 file: every one is in the canonical form.
```

## What it writes

| File | What happens to it |
|---|---|
| Each document under the path, `.lcl.xml` or `.lcl`, that is not in the canonical form of its spelling | Rewritten in place, in its own spelling, unless `--check` is given |
| A file the parser refuses | Left as it is, and reported on the standard error |
| Any other file | Not touched |

## Limits

*   **No long line is wrapped.** A collection written on one line stays on one line,
    whatever its length.
*   **Comments are not aligned** in a column; each sits one space after its value.
*   **A document with an error of the parse is not formatted.** Correct the error first.
*   **Formatting is separate from editing.** The studio's edits keep your layout; the
    formatter runs only when you ask.

## What was measured

The formatter keeps the meaning, the comments and the diagnostics of every fixture that
parses and of 5,437 random texts, and formats a document of 1,000 entities in a median of
11.4 milliseconds, measured on 2026-12-11
([the formatter](../../verification/2026-12-11-the-formatter.md)). The fuzzer then checks
it on every `make check` with mutants of every fixture: the formatted text gives the same
plan and the same diagnostics, except `LCL-S003`, which putting `lcl` first corrects. It
found that a block scalar lost the blank lines at its start and those that `+` keeps at
its end, which are line feeds of its value; the formatter keeps them now
([the fuzzer](../../verification/2026-12-11-the-fuzzer.md)).

## Related pages

*   [Commands](../../reference/commands.md#fmt): the complete entry of `fmt`.
*   [Design 4](../../architecture/designs/04-the-canonical-form.md): the canonical form,
    rule by rule.
*   [Check a document](check-a-document.md): what to do when the formatter refuses a file.

## History

| Date | What changed |
|---|---|
| 2026-12-12 | A document of XML is written in the canonical XML of [the mapping](../../reference/xml.md#the-mapping), and keeps its spelling ([decision record 37](../../architecture/decisions/0037-xml-is-the-primary-syntax-of-lcl-and-its-xsd-the-normative-contract.md)). |
| 2026-12-11 | A block scalar keeps the blank lines at its start and those that `+` keeps at its end; the fuzzer checks the formatter on every run ([the note](../../verification/2026-12-11-the-fuzzer.md)). |
| 2026-12-11 | First written, with the command `fmt`. |
