---
title: "The inspector in the spelling of the document"
type: record
area: verification
date: 2026-12-13
---

# The inspector in the spelling of the document

**Date:** 2026-12-13.

**What was measured:** whether the inspector shows each value of a document of XML as its
attribute writes it and takes it back the same way, while a document of YAML keeps its form;
whether a value of every type round-trips through `describe` and a transaction in both
spellings; whether a wrong value gives the same diagnostic in both, with its hint in the
document's spelling; whether the action chosen in "In this scene" shows its fields; whether
the completion and the highlighting of the code follow the spelling; and what the change adds
to the studio.

**What was run:** the test `spelled_values` of the crate `lcl` (6 tests) and the unit tests
of `crates/lcl/src/schema/value.rs` (2 tests, over 18 values), then the tests of
`apps/studio` and `packages/editor` (242 tests, among them five new ones of the inspector on
the OSI Model in XML, which edit a point, a list of targets and a duration) and the
showroom's tests of the studio. Then a script of Playwright 1.58.0 drove Google Chrome
158.0.8127.108 through the studio served by a debug build of `lonely-chart` from the branch
`feature/xml-inspector`, with the studio built from the same tree.

**On what:** a copy of the OSI Model, `osi/document.lcl.xml`, at 1280 by 800 pixels, in the
light theme and again in the dark theme. An Apple M3 Max.

**The result:**

*   Every type reads back. For a point, a point with an expression, a size, a region, a
    range, a list of targets and one target, a list of names, a duration, a color of the
    theme and a hexadecimal one, two choices, a boolean, an expression, a number or
    expression, and an angle, `describe` gave the value as each spelling writes it, a
    `written` value of a new text set it with no diagnostic of the schema, `describe` gave
    that text back, the edit made in YAML and converted to XML was byte for byte the edit
    made in XML, and the inverse gave the document back.
*   A wrong value gives one diagnostic, said in the spelling. Three numbers for `at` gave
    `LCL-S006` in both: "`at` takes a point `x, y`, and `1, 2, 3` is not one." in XML,
    "`at` takes a point `[x, y]`, and this is a list." in YAML. A color of no theme gave
    `LCL-S014`, whose advice reads "a hexadecimal color such as `#6B7280`" in XML and "a
    quoted hexadecimal color such as `"#6B7280"`" in YAML. "slow" for a duration gave the
    same message in both.
*   In the browser, choosing "Move The message to 560, 270" in Down the sender showed under
    the list Target `message`, To 560 and 270, Duration `500ms` and Easing not set, in both
    themes. 1.5s in Duration with Enter changed the timing of its row 33 milliseconds later
    in the light theme and 32 in the dark; "slow" was refused under the field with
    "`duration` takes a duration such as `400ms`, and `slow` is not one."; 600 in X wrote
    `to="600, 270"`. The spotlight before it showed `application message` in Target, and
    `message application` wrote `<spotlight target="message application"/>`. The file on
    disk held `<move target="message" to="600, 270" duration="1.5s"/>` and the new
    spotlight. Transport showed its Position as 760 and 490, and Fill's help said "A color
    of the theme, such as accent, or a hexadecimal color, such as #1f6feb." The console
    stayed empty in both themes.
*   The completion and the highlighting already follow the spelling. The code editor of the
    studio highlights a text with the language of XML when its first character is `<`, and
    with YAML otherwise, and changes language when a text changes spelling
    (`apps/studio/src/code.ts`, `languageOf`). The studio's code editor offers no completion
    of its own: the completion of a document comes from the XSD in an editor that reads it,
    which covers XML only, as [the note of 2026-12-12](2026-12-12-editor-checks-from-the-xsd.md)
    measured. Nothing there needed to change.

**What it adds:** the compiler's module grew by 11,102 bytes, 4,030 with gzip, for the
spelling of a value, the walk of the schema through actions and the hints of the schema. The
studio's script grew by 1,253 bytes, 436 with gzip.

**What it does not cover:** a screen reader on the fields of an action; a text on several
lines in XML, which the inspector shows and writes on one line; the asset manifests, which
another branch moves to XML.

## The figures

| Measure | Result |
|---|---|
| Types that round-trip in both spellings, through a transaction | 17 cases of 13 types, 0 failures |
| Enter on a duration to the new timing of its row | 33 ms light, 32 ms dark |
| The compiler's module | +11,102 bytes, +4,030 with gzip |
| The studio's script | +1,253 bytes, +436 with gzip |

## How it was done

The script opened the studio in a context of each color scheme, chose the scene Down the
sender in the storyboard and the move of the message in "In this scene", read the four
fields, filled Duration and pressed Enter while timing until the row said "1.5 s", filled
it with a word and read the refusal, pressed Escape, filled X with 600, chose the spotlight
and filled its Target, waited for the save and read the file, then chose Seven layers and
clicked Transport and read its Position and the help of Fill. The sizes compare the files of
`apps/cli/assets/studio/` with those of `develop`, with gzip at level 9.

## What follows

[Change properties in the inspector](../guide/studio/change-properties-in-the-inspector.md),
[the studio](../reference/studio.md#the-inspector) and
[the compiler in the browser](../reference/compiler.md#compilerdescribe) state these
results.
