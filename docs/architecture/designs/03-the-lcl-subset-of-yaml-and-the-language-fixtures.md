---
title: "Design 3: The LCL subset of YAML and the language fixtures"
type: design
area: architecture
number: 3
status: built
date: 2026-12-11
summary: "Build step 1 of design 1: the subset of YAML that LCL accepts, its limits, how a value gets its type, the shape of a diagnostic, the registry of codes and the 30 fixtures."
---

# Design 3: The LCL subset of YAML and the language fixtures

*   **Status:** Drafted on 2026-12-11. Built on 2026-12-11: the compiler gives the exact
    expected diagnostics of all 30 fixtures. The owner has not reviewed them yet.
*   **What works:** `make fixtures` checks the layout of the fixtures, the code and severity
    of each expected diagnostic, and that each span points at the text it names;
    `cargo test -p lcl` compares the compiler's diagnostics with them; and
    `lonely-chart validate tests/fixtures` shows them.
*   **Owner's request:** Build step 1 of
    [design 1](01-the-lonely-chart-language.md): "the grammar of the subset in writing, and
    30 fixtures: valid documents, and invalid ones with the diagnostic each must produce."
    It is the item "Language fixtures" of Phase 0 in [the roadmap](../../project/roadmap.md).
*   **The page for a user:** Not written. It is written with milestone 1.

This design writes down which YAML LCL (Lonely Chart Language) accepts and which it refuses,
and gives 30 fixtures in `tests/fixtures/`. Each fixture is a document, plus the diagnostics
the compiler must give for it. The fixtures say what done means before the parser exists.
The parser spike and Build steps 2 to 5 of design 1 are judged against them. Several
choices here are new, and section 6 lists the ones the owner decides.

## 1. Goals

*   **Goal 1.** A person can write the parser from this page and the fixtures, without
    guessing what a construct means.
*   **Goal 2.** Every construct the parser refuses has a code and a message that says what
    to do instead.
*   **Goal 3.** The owner can judge the shape of a document by reading the twelve valid
    fixtures, which are short.
*   **Goal 4.** A fixture cannot drift from its document. A span that no longer points at
    its text fails a check in continuous integration.

Out of scope: the full schema of every field, which is Build step 3 of design 1, and
imports, packages and evidence. Imports and packages need Build step 11 to resolve, and
evidence needs a repository (milestone 4). Their fixtures arrive with those steps.

## 2. Decisions

**Decision 1. The subset is defined by what it refuses.** LCL accepts YAML 1.2 block and flow
mappings and sequences, plain, single-quoted and double-quoted scalars, literal and folded
block scalars, and comments. Section 3 lists what it refuses, each with a code and a reason.
A refused construct is still valid YAML, so a YAML editor highlights the file and the LCL
diagnostic explains the refusal.

**Decision 2. The parser reports every refusal it can, then stops the pipeline.** The parser
recovers after a refused construct and reports the next one, so the author fixes them in one
pass ([fixture 13](#5-the-fixtures) has two). A stage runs only when the stages before it
reported no error, because the stages after a parse error would read an incomplete tree.
The diagnostics of an invalid fixture therefore come from one stage, and the check enforces
it.

**Decision 3. One document in a file, with no document marker.** A file with `---` or `...`
is refused, even a single leading `---`. One file is one document or one layer. Only one
form is accepted, so the formatter never has to choose between two.

**Decision 4. A key is a plain name.** A key is lowercase letters from `a` to `z`, digits and
hyphens, and starts with a letter: `stroke-width`, `from-checkpoint`. A quoted key, a key
with other characters and a complex key are refused. Keys are the fields of the schema, so
they need no other spelling.

**Decision 5. A plain scalar and a flow collection stay on one line.** YAML lets plain text
run onto the next line and joins the lines with a space. A reader cannot tell where such a
value ends, so LCL refuses it and the fix writes the value on one line. Text over several
lines uses a block scalar (`|` or `>-`). A flow collection (`[...]` or `{...}`) that spans
lines is refused for the same reason.

**Decision 6. An identifier is ASCII.** An identifier has lowercase letters from `a` to `z`,
digits and hyphens, and starts with a letter. Identifiers appear in addresses, file names
and style classes, and a letter with an accent changes form between systems. Text fields
take any Unicode text, so a title in Portuguese keeps its accents.

**Decision 7. Spans count characters.** A position is a line and a column, both counted from
1. A column counts Unicode characters (scalar values), not bytes and not UTF-16 units. The
end of a span is the position just after its last character. The studio converts to the
units of its editor at the border.
[Fixture 23](#5-the-fixtures) puts a span after accented letters to test this.

**Decision 8. A field that takes an expression marks it with `=`, and a text field never
takes one.** This answers Question 2 of design 1. A value of a numeric, length or color
field that starts with `=` is an expression: `at: [=secant-end-x - 10, 530]`. Titles,
statements and texts do not accept expressions in version 1.0, so `title: =MC² for
beginners` is the text it shows ([fixture 7](#5-the-fixtures)). If text bound to a signal
is needed later, it gets a field of its own and no leading character changes meaning. The
alternative, a typed form such as `{expr: ...}`, is longer in every expression to avoid a
case that does not happen.

**Decision 9. A minus sign between names has spaces.** An identifier contains hyphens, so in
an expression `x-scale` is one name and `x - scale` is a subtraction. The parser of
expressions (Build step 9 of design 1) reports a name it does not know with the closest
subtraction as its suggestion.

**Decision 10. An appearance that a story reveals starts hidden.** Every other appearance
starts visible. Presentation tools work this way: an element with an entrance animation is
not on the slide before it. A connector is drawn only when both of its ends are visible.
These rules are per story, so two stories over one view can reveal different things
([fixture 4](#5-the-fixtures)).

**Decision 11. State names belong to their component.** A state is named in its component,
such as `segment` in `packet`, and is not an identifier of the document. Two components can
each have a state named `open`.

## 3. Contracts

**Contract 1. What the parser refuses.**

| Construct | Example | Code | Reason |
|---|---|---|---|
| Anchor | `&full-hd` | LCL-P001 | A small file could expand without bound, and an edit to one place would change another |
| Alias | `*full-hd` | LCL-P002 | The same |
| Tag | `!!str` | LCL-P003 | The field gives the type. A tag could name a type the reader did not expect |
| Directive | `%YAML 1.2` | LCL-P004 | The version is in `lcl:` |
| Document marker | `---`, `...` | LCL-P005 | One file holds one document (Decision 3) |
| Complex key | `? [a, b]` | LCL-P006 | Keys are plain names (Decision 4) |
| Key twice in one mapping | `title` twice | LCL-P007 | YAML forbids it, and many parsers keep the last silently |
| Tab in indentation | a tab before `id:` | LCL-P008 | YAML forbids it, and tabs look like spaces |
| Plain scalar over several lines | see fixture 18 | LCL-P009 | A reader cannot tell where the value ends (Decision 5) |
| Flow collection over several lines | `[1,` then `2]` | LCL-P010 | The same |
| Key that is not a plain name | `"title":`, `Title:` | LCL-P014 | Decision 4 |
| Text that is not UTF-8 | | LCL-P015 | One encoding, so spans have one meaning |
| Anything else that is not YAML | an unclosed `[` | LCL-P016 | |

A byte order mark at the start of the file is accepted and kept. Line endings are kept as
written, `\n` or `\r\n`.

**Contract 2. The limits.** They are part of the grammar, so input past a limit is a
diagnostic and never a crash. The numbers are proposals. The parser spike measures parse
time and memory at the limits, and changes them if they cost too much.

| Limit | Value | Code |
|---|---|---|
| Depth of nested collections, where the root mapping is depth 1 | 64 | LCL-P011 |
| Size of a file | 8 MiB | LCL-P012 |
| Length of one scalar | 1 MiB | LCL-P013 |

**Contract 3. How a value gets its type.** The parser keeps every scalar as written. The
schema of the field decides the type, and the same text is a different value in two fields.

| Type | Written as | Notes |
|---|---|---|
| Text | `no`, `1.0`, `null`, `=MC²` | Never a boolean, a number or nothing. A text that starts with `#`, or contains `: ` or ` #`, is quoted |
| Identifier | `data-link` | Decision 6 |
| Reference | `validation`, `stack/validation` | An identifier, or a view and an identifier joined by `/` for one appearance |
| Version | `1.0` in `lcl:`, `1.0.0` in an import | |
| Number | `0.4`, `300` | |
| Length | `4`, `200` | A number in scene units |
| Duration | `800ms`, `1.2s` | A number alone is an error, LCL-S007 |
| Angle | `45deg` | |
| Color | `"#1F6FEB"`, `accent` | A hexadecimal color is quoted, because after a space `#` starts a comment. Unquoted, the field is empty and LCL-S012 says why. A plain name is a token of the theme |
| Boolean | `true`, `false` | `yes`, `no`, `on` and `off` are refused, LCL-S010 |
| Point, size | `[760, 100]` | A point is the top-left corner. Elements are numbers or expressions |
| Region | `[120, 340, 480, 96]` | x, y, width, height |
| Path | `diagrams/payment.mmd` | Relative to the document's folder, inside the package, LCL-R003 |
| Expression | `=960 + h * unit` | Only in fields that take one (Decision 8) |

**Contract 4. The shape of a document.** The fixtures refine Contract 1 of design 1. The
keys of the root mapping, in the order of the canonical form:

| Key | What it holds | Seen in fixtures |
|---|---|---|
| `lcl` | The version of the language. The first key: comments may come before it, nothing else | All |
| `document` | `id`, `title`, `language` | All |
| `imports` | Libraries and themes with their versions | None yet (section 1) |
| `components` | Components declared in the document: `id`, `title`, `initial`, `states` (each with `name` and `text`), `transitions` (each with `from` and `to`) | 8, 29 |
| `model` | `entities` (`id`, `title`, `component`, `description`), `relations` (`id`, `from`, `to`, `label`), `signals` (`id` with `initial` and `range`, or with `value` for a derived signal) | Most |
| `views` | Each with `id` and `kind`. A `canvas` has `size`, `background` and `appearances`. A `mermaid` view has `source`. An `image` view has `asset` | Most |
| `stories` | Each with `id`, `audience`, `loop`, `objectives` (`id`, `statement`) and `scenes` | Most |
| `ext` | Data of plugins, under each plugin's declared name | 12, 19 |

An appearance in a canvas names what it shows with `entity` or `relation`, or has its own
`id` when it shows no entity, such as a title or a band. It has `shape` (`rectangle`,
`ellipse`, `text`, `line`), `at`, `size`, `text`, `fill`, `stroke`, `stroke-width`,
`rotate`, or `from` and `to` for a line, and `connector` (`straight`, `elbow`) for a
relation. An appearance of an entity with a component has no shape, because the component
draws it.

A scene has `id`, `view`, `covers`, `actions`, `choices` (each with `label` and `scene`),
`next` and `from-checkpoint`. A scene without `view` continues in the view where the
previous scene ended. Every scene ends at a checkpoint named after the scene.

| Action | Written as |
|---|---|
| reveal, hide, spotlight | `reveal: pod`, `reveal: [a, b]`, `reveal: {target: a, duration: 400ms}` |
| fade | `fade: {target: pod, to: 0, duration: 600ms}` |
| move | `move: {target: pod, to: [1260, 560], duration: 800ms, easing: ease-in-out}` |
| zoom | `zoom: {target: [a, b], duration: 1s}` |
| transition | `transition: {to: tcp-ip, effect: morph, duration: 1.2s}` |
| set-state | `set-state: {target: message, state: segment, duration: 600ms}` |
| set | `set: {signal: h, to: 0.05, duration: 3s}` |
| wait | `wait: 200ms` |
| checkpoint | `checkpoint: pod-created` |
| together, then | `together:` runs its children at once; `then:` nests a sequence inside it |

**Contract 5. The shape of a diagnostic.** `expected.json` holds a summary of what the
fixture tests and the diagnostics in the order of their spans:

```json
{
  "code": "LCL-S004",
  "severity": "error",
  "message": "`document` has no key `langauge`. Did you mean `language`?",
  "span": {
    "start": {"line": 5, "column": 3},
    "end": {"line": 5, "column": 11},
    "text": "langauge"
  },
  "related": [{"message": "...", "span": {}}],
  "fix": {"replacement": "language"}
}
```

`related` and `fix` are optional. A fix replaces the text of the span and is given only
when it is certain: the missing unit of `duration: 800` has no fix, because `800ms` and
`0.8s` are both possible. The test compares the message too, so a change of wording is a
change of the fixture, and the owner reviews it.

**Contract 6. The registry of codes.** `tests/fixtures/codes.json` lists every code with its
stage, its severity and a title. The letter after `LCL-` names the stage of
[design 1](01-the-lonely-chart-language.md) that reports it: `P` parse, `S` schema
validation, `R` resolution, `V` semantic validation, `L` lowering. A code keeps its meaning
forever. A code that is no longer used is retired, and its number is not given to another.
The registry moves into the compiler with Build step 3 of design 1, and the check then
reads it there.

## 4. Build steps

*   **Build step 1.** This page and the 30 fixtures, with `tools/check_fixtures.py`. Done
    on 2026-12-11, waiting for the owner's review.
*   **Build step 2.** The parser spike runs the parse stage on every fixture. The valid ones
    give back their bytes, and the invalid ones with codes `P` give their diagnostics.
*   **Build step 3.** Each later stage of design 1 adds a test that runs the compiler on
    every fixture and compares its diagnostics with `expected.json`, for the codes of its
    stage.

## 5. The fixtures

Each fixture is a folder in `tests/fixtures/valid/` or `tests/fixtures/invalid/`, with
`document.lcl`, `expected.json` and the files the document reads. The numbers run across
both folders.

| Number | Fixture | What it tests | Codes |
|---|---|---|---|
| 1 | `01-minimal` | The smallest valid document | |
| 2 | `02-comments-and-layout` | Comments, blank lines, mixed indentation, quotes, block scalars: the round trip keeps every byte | |
| 3 | `03-osi-stack-canvas` | Seven entities as shapes, revealed in sequence and together, spotlighted and zoomed | |
| 4 | `04-two-stories-one-model` | Two stories for two audiences over one model | |
| 5 | `05-morph-between-views` | A morph matched by entity, and one with no match that plays as a crossfade | L001 |
| 6 | `06-units` | Durations, an angle, lengths, a quoted color and a theme token | |
| 7 | `07-scalars-typed-by-schema` | `no`, `1.0`, `null`, `on` and `=MC²` are text in a text field | |
| 8 | `08-component-states` | A component with states, moved through declared transitions | |
| 9 | `09-checkpoints-and-choices` | A checkpoint in a scene, a choice, a scene that starts from a checkpoint | |
| 10 | `10-expressions-and-signals` | Signals, derived signals, expressions in a point | |
| 11 | `11-mermaid-view` | A Mermaid file in the package, bound by node | |
| 12 | `12-extension-namespace` | Data under `ext` for a plugin that is not installed | S011 |
| 13 | `13-anchor-and-alias` | Two refusals in one file, each with its fix | P001, P002 |
| 14 | `14-tag` | A tag | P003 |
| 15 | `15-several-documents` | A document marker | P005 |
| 16 | `16-duplicate-key` | A key twice, with the first as a related span | P007 |
| 17 | `17-tab-indentation` | A tab on two lines | P008 |
| 18 | `18-multiline-plain-scalar` | Text continued on the next line | P009 |
| 19 | `19-depth-limit` | 70 nested brackets: the error is at level 65 | P011 |
| 20 | `20-missing-version` | No `lcl:` line | S001 |
| 21 | `21-unknown-key` | `langauge`, with `language` suggested | S004 |
| 22 | `22-missing-unit` | `duration: 800`, with no fix | S007 |
| 23 | `23-invalid-identifier` | `Introdução` as an identifier, after accents on the same line | S009 |
| 24 | `24-boolean-spelling` | `loop: yes` | S010 |
| 25 | `25-color-read-as-comment` | `fill: #1F6FEB` | S012 |
| 26 | `26-dangling-reference` | `validaton`, with `validation` suggested | R001 |
| 27 | `27-duplicate-identifier` | A scene and an entity named `overview` | R002 |
| 28 | `28-path-outside-package` | `../../secrets/payment.mmd` and `/etc/hosts` | R003 |
| 29 | `29-undeclared-state-transition` | A jump from `data` to `frame` that `packet` does not declare | V001 |
| 30 | `30-binding-cycle` | Two signals defined by each other | V002 |

## 6. Verifications and what the owner decides

*   **Verification 1.** `make fixtures` passes: every span points at its text, every code is
    in the registry with its severity, an invalid fixture has an error from one stage and a
    valid one has none, and every valid document loads with a YAML 1.2 parser
    (ruamel.yaml 0.19.1, MIT license, a tool of the check and not of the product). It runs
    in continuous integration.
*   **Verification 2.** When the parser exists, it gives back the bytes of every valid
    fixture and the diagnostics of every invalid fixture with codes `P`.

The owner decides these before the parser spike starts, because the parser is written to
them:

*   **Question 1.** Is the shape of Contract 4 right: the root keys, `components` in the
    document, `signals` in the model, scenes with `choices`, `next` and `from-checkpoint`?
*   **Question 2.** Is Decision 8 right: `=` marks an expression, and a text field never
    takes one?
*   **Question 3.** Is Decision 10 right: what a story reveals starts hidden?
*   **Question 4.** A hexadecimal color must be quoted. The alternative is a second color
    form with no `#`, such as `rgb(31, 111, 235)`. This design keeps the quotes and explains
    them with LCL-S012.
*   **Question 5.** Are the messages worded as the owner wants them? They are compared
    exactly.
*   **Question 6.** Are the limits of Contract 2 acceptable as a start?

**Answered on 2026-12-11** by the owner's delegation of the pending decisions, after a review
of language design ran the 34 fixtures ([the brief](../../project/briefs/2026-12-11-the-owner-delegates-the-pending-decisions.md)). (1) Yes, with one key,
`source`, for every view backed by a file, where an image view now uses `asset`, and with
`scenes` required in a story. (2) Yes; an element of a list that starts with `=` and opens a
parenthesis it does not close gets a message that says to quote it, and a quoted expression
is still an expression, since the field decides the type. (3) Yes, extended to groups by
design 6. (4) The quotes stay, with no second form; a plain name that is not a token of the
theme becomes an error that suggests `"#fff"`. (5) Yes, with fixture 22's message corrected
to "`800ms` for milliseconds, `800s` for seconds" and fixture 07's comment about YAML 1.1
corrected. (6) Yes, with a fourth limit of 100 diagnostics a document, built the same day as
`LCL-P017`. Fixtures are added for a lone leading `---`, an expression split by a comma and
an unknown color token, and fixture 24 gains scenes. These changes are built from their
fixtures, each on its own branch.

## 7. What the build changed

*   **2026-12-11.** The parser of `crates/lcl` gives the exact diagnostics of fixtures 13
    to 19 and writes back all 30 fixtures ([the parser spike](../../verification/2026-12-11-the-parser-spike.md)).
    Running it corrected three fixtures: the text of fixture 5 is quoted, the span of
    fixture 16 points at the second key, and the message of fixture 14 no longer names the
    type of the field, which the parse stage does not know.
*   The parser also refuses, with `LCL-P016`, a `: ` inside plain text, a quoted text not
    closed on its line, an unknown escape, an empty item in a flow collection, and a line
    that does not fit the indentation around it. A document marker after content ends the
    parse, so the second document of fixture 15 adds no other diagnostic.
*   **2026-12-11.** Writing [the reference of diagnostics](../../reference/diagnostics.md)
    with an example for each code found three defects, corrected the same day. The line
    `: value` after a complex key gave a second diagnostic with an empty key. The lines that
    continue an open collection were reported again with `LCL-P016`. The fix of `LCL-P009`
    joined lines into a text that read as a mapping. Each now has a test, and the examples
    of the reference are run by `crates/lcl/tests/reference.rs`.
*   **2026-12-11.** The schema stage gives the exact diagnostics of fixtures 12 and 20 to 25
    ([the schema stage](../../verification/2026-12-11-the-schema-stage.md)). It holds to
    the keys of contract 4 and adds no other. It reports four cases the fixtures leave
    open: `lcl` that is not the first key (`LCL-S003`), a version it does not read
    (`LCL-S002`), a key with no value (`LCL-S006`), and an appearance on a canvas that names
    neither an entity, a relation nor its own `id` (`LCL-S005`).
*   **2026-12-11.** The resolution stage gives the exact diagnostics of fixtures 26 to 28
    ([the resolution stage](../../verification/2026-12-11-the-resolution-stage.md)). The
    identifiers it collects are those of components, entities, relations, signals, views,
    appearances, stories, objectives, scenes and explicit checkpoints; the identifier of the
    document is not among them. A reference to an identifier used twice is not reported
    until the duplicate is corrected, and a reference to a thing of the wrong kind is
    `LCL-R001` with a message that names both kinds.
*   **2026-12-11.** The semantic stage gives the exact diagnostics of fixtures 29 and 30
    ([the semantic stage](../../verification/2026-12-11-the-semantic-stage.md)). It decides
    how a story moves, which the fixtures leave open: a scene leads to its `next`, to the
    scenes of its choices, or, with neither, to the scene after it. A state name that the
    component does not have is `LCL-V001` with the nearest state, and a scene no path
    reaches is `LCL-V003`.
*   **2026-12-11.** The lowering stage gives the exact diagnostic of fixture 5
    ([the lowering stage](../../verification/2026-12-11-the-lowering-stage.md)), and every
    code of `tests/fixtures/codes.json` now comes from the compiler. `LCL-L001` is reported
    only for `effect: morph` written by the author; a transition with no effect crossfades
    in silence when the views share no entity.
*   **2026-12-11.** Imports of libraries are resolved, and four fixtures are added after the
    30 of this design: fixture 31, `31-library-import`, imports `lonely-chart/networking`
    under the alias `net` and moves `net.packet` through its states; fixture 32,
    `32-unknown-library`, gives `LCL-R005`; fixture 33, `33-library-version-not-available`,
    gives `LCL-R006`; fixture 34, `34-unknown-library-component`, gives `LCL-R001` for
    `networking.pakcet`. The registry gains `LCL-R005` and `LCL-R006`. The schema gains
    `as` in an import, `version` in `document`, and a `component` written `alias.identifier`
    ([decision record 12](../decisions/0012-an-import-resolves-to-an-official-library-compiled-into-the-compiler.md),
    proposed).
*   **2026-12-11.** The answers to the questions of section 6 are built
    ([the brief](../../project/briefs/2026-12-11-the-owner-delegates-the-pending-decisions.md)).
    Fixture 22's message offers the two readings of `800`, `800ms` and `800s`; fixture 07's
    comment says which reader of YAML takes what; fixture 24 gains a scene, since `scenes`
    is required in a story. Fixture 41, `41-marker-before-the-document`, gives `LCL-P005`
    with a fix that removes the marker; fixture 42, `42-color-not-of-the-theme`, gives the new
    `LCL-S014` for `grey`; fixture 43, `43-expression-split-by-a-comma`, gives the new
    `LCL-S015`. A color is a quoted hexadecimal or one of twelve words of the theme, in
    `libraries/themes/colors.json`, which the renderer resolves. An image view names its file
    with `source`, and `asset` gets `LCL-S004` with `source` as its fix.
