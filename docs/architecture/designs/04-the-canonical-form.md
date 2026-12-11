---
title: "Design 4: The canonical form of LCL and the formatter"
type: design
area: architecture
number: 4
status: built
date: 2026-12-11
summary: "Build step 8 of design 1: the one canonical form of a document, the rules the formatter follows, and the properties its tests prove."
---

# Design 4: The canonical form of LCL and the formatter

*   **Status:** Drafted and built on 2026-12-11, in build step 8 of
    [design 1](01-the-lonely-chart-language.md). The owner has not reviewed it yet.
*   **What works:** `lonely-chart fmt <path>` rewrites documents in the canonical form, and
    `lonely-chart fmt --check <path>` lists those that are not; the function
    `lcl::format::format` does the work.
*   **Owner's request:** [design 1, decision 11](01-the-lonely-chart-language.md): "There is
    one canonical form. The formatter orders keys by the schema, uses one indentation and one
    quoting rule, and is idempotent."
*   **The page for a user:** [Format a document](../../guide/language/format-a-document.md).

## 1. Goals

*   **Goal 1.** Two people who write the same story get the same text, so a review shows
    what changed and not how each person types.
*   **Goal 2.** Formatting never changes what a document means: every key, every value and
    every comment is kept.
*   **Goal 3.** Formatting is idempotent: a formatted document formats to itself.
*   **Goal 4.** The canonical form is still the text a person writes: comments stay beside
    what they describe, and the author's paragraphs, the blank lines, stay.

Out of scope: wrapping long lines, rewriting comments, and editing. A transaction keeps the
author's layout (design 1, decision 11); the formatter runs only when asked.

## 2. Decisions

**Decision 1. Keys follow the order of the schema.** The keys of a mapping take the order in
which the schema lists the fields of its part: `lcl`, `document`, `imports`, `components`,
`model`, `views`, `stories`, `ext` at the root; `id` first in almost every part. A key the
schema does not know, such as one under `ext`, keeps its place among the unknown keys, after
the known ones. *Why:* one order means one text, and the schema's order puts the identifier
first, where a reader looks for it. *Refused:* alphabetical order, which puts `actions`
before `id`.

**Decision 2. Two spaces of indentation, and a sequence is indented under its key.** `-` of
an item sits two spaces to the right of its key. *Why:* two spaces is the most common choice
for YAML and keeps deep stories readable; indenting the sequence makes the parent of an item
visible. *Refused:* a sequence at the column of its key, which YAML allows and fixture 2 uses.

**Decision 3. A value has quotes only when it needs them, and then double quotes.** A value
is written without quotes when the parser reads that text back as the same value, and in
double quotes with the escapes of YAML otherwise. The parser itself is asked, for each
value, so the formatter and the parser cannot disagree. *Why:* quotes the reader does not
need are noise, and one quoting style is one rule. Double quotes can write any text,
including a line break. *Refused:* single quotes, which cannot write a line break.

**Decision 4. The author's choice of flow or block is kept, and flow is spaced one way.** A
collection written on one line, `[a, b]` or `{id: a, title: B}`, stays on one line, with one
space after each comma and each colon and none inside the brackets. A collection written as
a block stays a block. *Why:* the choice carries meaning for a reader (a point `[960, 540]`
is one thing; a scene is many), and no rule of length decides it well. *Refused:* a line
length that turns flow into block, which makes a small edit reflow a whole section.

**Decision 5. A comment stays with what it describes.** A comment after a value stays at the
end of that value's line, one space after it. A comment on its own line stays above the line
that followed it in the source, at that line's indentation, and moves with it when keys are
reordered. A comment after the last value stays at the end of the file. *Why:* a comment
explains its neighbor; aligning comments in a column would make one edit move many lines.

**Decision 6. The author's blank lines are kept, at most one in a row.** A blank line before
a key, an item or a comment in the source is written before it, and two or more become one.
No blank line starts the file, and the file ends with one line break. A blank line inside a
block scalar is part of its value and is always kept.

**Decision 7. A block scalar keeps its lines.** `|` and `>` keep their header as written,
and their lines move to two spaces under their key with their indentation relative to each
other unchanged. An explicit indentation indicator, such as `|4`, keeps its meaning.

**Decision 8. The formatter refuses what the parser refuses.** A document with an error of
the parse is not formatted: the error is reported and the file is left as it is. A file
whose root is not a mapping is not a document, so it is left as written. A document with a
schema or later error is formatted, because its layout can be written back faithfully.

## 3. Contracts

**Contract 1. The function.** `lcl::format::format(source: &str) -> Result<String,
Vec<Diagnostic>>` returns the canonical text, or the errors of the parse.

**Contract 2. The command.** `lonely-chart fmt <path>` formats a file, or every `.lcl` file
under a folder, and prints `Formatted <file>.` for each file it changed. With `--check` it
writes nothing and prints `<file> is not in the canonical form.` instead. It ends with the
status 0, with 1 when a document is refused or, with `--check`, not canonical, and with 2
when the path cannot be used ([Commands](../../reference/commands.md#fmt)).

## 4. Build steps

*   **Build step 1.** The order of the keys recorded by the schema walk, and the printer.
*   **Build step 2.** The command `fmt`, with `--check`.

## 5. Verifications

*   **Verification 1.** Every fixture that parses formats to a text with the same meaning
    (mappings by key, sequences in order, scalars by value), the same comments and the same
    diagnostics, and that text formats to itself.
*   **Verification 2.** Every random text that the parser accepts, built from pieces of
    YAML, passes verification 1.
*   **Verification 3.** Fixture 2, written by hand with irregular layout, formats to the text
    in `crates/lcl/tests/format/02-comments-and-layout.lcl`.

## 6. Open questions

*   **Question 1.** Should comments be aligned in a column within a block? Decided no, by
    decision 5; the owner may want it.
*   **Question 2.** Should a long flow collection become a block? Decided no, by decision 4,
    until a golden presentation shows a line too long to review.

## 7. What the build changed

*   **2026-12-11.** Built as specified
    ([the formatter](../../verification/2026-12-11-the-formatter.md)). Decision 8 gained its
    second sentence when the random texts of verification 2 found a root that was a block
    scalar: writing such a file back is left to the author.
