---
title: "Check a document"
type: guide
area: language
date: 2026-12-11
summary: "Run lonely-chart validate on a document or a folder, read what it reports, correct the document, and know what its exit status means."
---

# Check a document

`lonely-chart validate` reads documents of LCL, runs the whole compiler on them, and prints
each problem where it is, with what to do about it. Run it while you write a story, and in
continuous integration so that no broken document is merged. This page shows how to run it,
how to read what it prints, and what its exit status means.

## What it does

The command takes one path: a document, `.lcl.xml` in XML or `.lcl` in YAML
([Write a document in XML](write-a-document-in-xml.md)), or a folder whose documents it checks one by
one. For each document it runs the six passes of [the compiler](../../architecture/compiler.md):
the parse, the schema, the resolution, the semantic checks, the didactic checks of what a
story teaches, and the lowering. A pass runs
only when the passes before it found no error, so you see the first kind of problem first.

Each problem is a diagnostic. It has a severity, a code such as `LCL-R001`, a message that
says what is wrong and what to do, the place in the file, and sometimes a related place and
a fix. [The reference of diagnostics](../../reference/diagnostics.md) explains every code.

| Severity | What it means | Does the command fail? |
|---|---|---|
| `error` | The document cannot be compiled | Yes, with the status 1 |
| `warning` | The document compiles, but probably not as you meant | No |
| `info` | A fact worth knowing, such as a choice the compiler made | No |

## How it works

```mermaid
flowchart LR
    path["path<br/>file or folder"] --> find["find the .lcl.xml<br/>and .lcl files"]
    find --> compile["compile each one<br/>in its folder"]
    compile --> print["print each diagnostic<br/>where it is"]
    print --> summary["summary line"]
    summary --> status{"any error?"}
    status -- "yes" --> one["status 1"]
    status -- "no" --> zero["status 0"]
```

The diagram shows the order of the work. A document is compiled with its own folder as its
package, so a path such as `diagrams/payment.mmd` is looked up next to the document, and a
path that leaves that folder is refused. Folders whose name starts with a dot are skipped,
and the files are checked in the order of their paths, so the output is the same on every
run. A symbolic link named like a document is skipped too, with a line that says so, so a
folder you cloned cannot lead the command to a file outside it; give the link as the path
to check what it points at.

## Install the command

The command is not packaged yet. Build it from a clone of the repository with Cargo, which
puts it in `~/.cargo/bin`, a folder on the path once Rust is installed:

```bash
cargo install --path apps/cli
```

Check that it runs:

```bash
lonely-chart --version
```

## Run it on a document

Run the command in the folder that holds the story, with the path of the document:

```bash
lonely-chart validate payment/document.lcl
```

This document reveals `validaton`, a word with a letter missing:

```yaml
stories:
  - id: main
    scenes:
      - id: arrive
        view: flow
        actions:
          - reveal: request
          - reveal: validaton
```

The command prints:

```text
error[LCL-R001]: Nothing in this document is named `validaton`. Did you mean `validation`?
  --> payment/document.lcl:27:21
   |
27 |           - reveal: validaton
   |                     ^^^^^^^^^
   = fix: replace it with `validation`

Checked 1 file: 1 error, 0 warnings, 0 info.
```

## Read what it prints

Each diagnostic is a block of lines:

1.  **The first line** is the severity, the code in brackets, and the message.
2.  **The arrow** gives the file, the line and the column, counted from 1. A column counts
    characters, so an accented letter is one column. Most editors open the place when you
    select it.
3.  **The source line** is shown with marks under the part of the line that the
    diagnostic is about.
4.  **`= related at`** points at a second place that explains the first, such as where an
    identifier was first used.
5.  **`= fix`** is the change the compiler is certain of. It is offered only when only one
    correction makes sense.

The last line counts the files and the diagnostics of each severity.

## Correct the document and check it again

Apply the fix: write `validation`. Then run the command on the folder, which checks every
document in it:

```bash
lonely-chart validate payment
```

```text
Checked 1 file: no problems.
```

The status is 0, so a script or a step of continuous integration that runs the command
passes.

## Quote an expression that holds a comma

Inside a list written on one line, `[...]`, a comma ends an element. An expression that holds
a comma is split, and the command says so instead of saying only that the point has three
elements:

```bash
lonely-chart validate tests/fixtures/invalid/43-expression-split-by-a-comma
```

```text
error[LCL-S015]: `=max(width` opens a parenthesis that it does not close: in a list, a comma ends an element, so the expression was split. Quote the expression, as `"=max(width, 120)"`.
  --> tests/fixtures/invalid/43-expression-split-by-a-comma/document.lcl:19:46
   |
19 |       - {entity: box, shape: rectangle, at: [=max(width, 120), 490], size: [200, 100]}
   |                                              ^^^^^^^^^^

Checked 1 file: 1 error, 0 warnings, 0 info.
```

Write `at: ["=max(width, 120)", 490]`. A quoted expression is still an expression, because
the field decides the type of a value, not its quotes.

## Check what a story teaches

The didactic pass reads a story as a teacher would, and reports with warnings and infos,
never errors, so a story that teaches badly still compiles and plays
([design 20](../../architecture/designs/20-the-didactic-pass.md)). It checks that each
objective is covered by a scene, that no scene shows more than seven new things at once, and
that the viewer can see what an action, a camera or a connector uses, on every path a viewer
can take through the choices.

Fixture 80, written in XML, is a story of a request that breaks three of these rules:

```bash
lonely-chart validate tests/fixtures/valid/80-objectives-and-new-things
```

```text
info[LCL-D002]: A viewer can finish the story without meeting the objective `name-the-cache`: only the scene `the-cache` covers it, on a path not every viewer takes. Cover it on every path if every viewer needs it.
  --> tests/fixtures/valid/80-objectives-and-new-things/document.lcl.xml:49:24
   |
49 |         <objective id="name-the-cache">
   |                        ^^^^^^^^^^^^^^

warning[LCL-D001]: No scene covers the objective `background-work`. Add it to the `covers` of the scene that teaches it, or remove the objective.
  --> tests/fixtures/valid/80-objectives-and-new-things/document.lcl.xml:52:24
   |
52 |         <objective id="background-work">
   |                        ^^^^^^^^^^^^^^^

warning[LCL-D004]: The scene `everything` shows 11 new things, more than the 7 a viewer can take in at once. Split the scene, or show some of them in an earlier scene. New here: `browser`, `dns`, `balancer`, `web`, `cache`, `database`, `queue`, `worker`, `mailer`, `resolves` and `sends`.
  --> tests/fixtures/valid/80-objectives-and-new-things/document.lcl.xml:59:20
   |
59 |         <scene id="everything" view="system" covers="follow-a-request">
   |                    ^^^^^^^^^^

info[LCL-D003]: The scene `the-end` covers no objective. Name the objective it serves in `covers`, or ask whether the story needs it.
  --> tests/fixtures/valid/80-objectives-and-new-things/document.lcl.xml:76:20
   |
76 |         <scene id="the-end">
   |                    ^^^^^^^

Checked 1 file: 0 errors, 2 warnings, 2 info.
```

The status is 0: warnings and infos do not fail the command. What each finding asks:

*   **`LCL-D001`**: the objective `background-work` is stated, and no scene names it in
    `covers`. Cover it in the scene that teaches it, or remove it.
*   **`LCL-D004`**: the scene `everything` shows nine entities and two new kinds of
    connector. The three connectors labeled `asks` and `sends` count as two, because the
    relations of one label are one idea. Split the scene: the parts in front first, then
    the rest.
*   **`LCL-D003`**: the scene `the-end` serves no objective. Name the one it serves.
*   **`LCL-D002`**, an info: only the branch `the-cache` covers `name-the-cache`, and the
    choice **Go on** skips it. Leave it when the branch is a detour on purpose.

With the objective removed, the first scene split into `the-front` and `everything`, and
`covers="follow-a-request"` on the last scene, a copy named `document.lcl.xml` gives only the
info about the detour:

```text
info[LCL-D002]: A viewer can finish the story without meeting the objective `name-the-cache`: only the scene `the-cache` covers it, on a path not every viewer takes. Cover it on every path if every viewer needs it.
  --> document.lcl.xml:49:24
   |
49 |         <objective id="name-the-cache">
   |                        ^^^^^^^^^^^^^^

Checked 1 file: 0 errors, 0 warnings, 1 info.
```

Fixture 81 shows the other findings: a spotlight, a zoom or a pan on something not shown
(`LCL-D005`, `LCL-D006`), and a connector revealed while one of its ends is hidden
(`LCL-D007`). An action on something revealed later in the same scene passes, because
moving a thing into place before it appears is staging. When a thing is shown on one path
and not on another, the message says "on some of the paths that lead here".

A story with no `objectives` gets no finding about objectives. The limit of seven new things
is fixed for now, and no key silences a finding
([decision record 26](../../architecture/decisions/0026-the-compiler-checks-what-a-story-teaches-and-never-refuses-it.md)).

## Use it in a script

The exit status says what was found:

| Status | When |
|---|---|
| `0` | No document has an error. Warnings and information may have been printed |
| `1` | At least one document has an error |
| `2` | The command could not run: the path does not exist, holds no document, cannot be read, or the arguments are wrong |

The diagnostics and the summary go to the standard output. A message about the path or the
arguments goes to the standard error.

## What it writes

Nothing. The command reads the documents and the files their paths name, and writes no
file. The plan the compiler makes is not saved: the `build` command will write it.

## Limits

*   **One path at a time.** To check two folders, run the command twice, or give their
    common parent.
*   **No machine-readable output.** The output is for people. A format for tools and agents
    comes with the studio's problems panel.
*   **No color and no fix applied.** The fixes are printed, not written into the file; the
    transactions of build step 7 will apply them. [`lonely-chart fmt`](format-a-document.md)
    rewrites the layout of a document, not its mistakes.
*   **Imports and libraries are not resolved**, because packages are not built; see
    [the roadmap](../../project/roadmap.md).

## What was measured

The compiler takes a median of 4.2 milliseconds for a document of 1,000 entities and 1,000
appearances on an Apple M3 Max, measured on 2026-12-11
([the lowering pass](../../verification/2026-12-11-the-lowering-stage.md)). The didactic
pass takes 0.43 milliseconds on a story of 500 entities and 100 scenes, measured on
2026-12-12 ([the didactic pass](../../verification/2026-12-12-the-didactic-pass.md)).

## Related pages

*   [Commands](../../reference/commands.md): the complete entry of `validate`.
*   [Diagnostics](../../reference/diagnostics.md): every code, with an example the compiler
    runs.
*   [The compiler](../../architecture/compiler.md): the passes and the plan.
*   [Design 1, contract 4](../../architecture/designs/01-the-lonely-chart-language.md): the
    commands as specified.

## History

| Date | What changed |
|---|---|
| 2026-12-13 | The output of fixture 80 points into its document of XML, `document.lcl.xml`, as the fixtures are now written; fixture 43 stays in YAML, since its error is one of YAML. |
| 2026-12-12 | A document is `.lcl.xml`, in XML, or `.lcl`, in YAML, and both are read ([decision record 39](../../architecture/decisions/0039-xml-is-the-primary-syntax-of-lcl-and-its-xsd-the-normative-contract.md)). |
| 2026-12-12 | "Check what a story teaches", with the didactic pass ([decision record 26](../../architecture/decisions/0026-the-compiler-checks-what-a-story-teaches-and-never-refuses-it.md)). |
| 2026-12-11 | The compiler's "stage" is called "pass", as decided with the owner's delegation, so that "stage" names only the stage of a timeline ([the brief](../../project/briefs/2026-12-11-the-owner-delegates-the-pending-decisions.md)). |
| 2026-12-11 | "Quote an expression that holds a comma", with `LCL-S015`. |
| 2026-12-11 | A symbolic link under a folder is skipped ([the threat model](../../architecture/threat-model.md)). |
| 2026-12-11 | The limits point at `fmt`, which is built. |
| 2026-12-11 | First written, with the command `validate`. |
