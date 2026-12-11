---
title: "Build a plan"
type: guide
area: language
date: 2026-12-11
summary: "Compile a document into its plan with lonely-chart build, read the JSON it writes, and know when no plan is written."
---

# Build a plan

`lonely-chart build` compiles a document of LCL and writes its plan: the JSON that the
player plays, with every view, every step of every scene, and every time in milliseconds.
This page builds the plan of a short story, reads what the command wrote, and shows what
happens when the document has an error. [Play a story](../player/play-a-story.md) opens
the plan in the player.

## What it does

The command runs every stage of [the compiler](../../architecture/compiler.md) on each
document, as [`validate`](check-a-document.md) does, and prints the same diagnostics. When a
document has no error, its plan is written beside it: the plan of `document.lcl` is
`document.plan.json`. The plan holds what the document leaves out, such as the duration of
an action that names none, so the player never has to choose
([decision record 10](../../architecture/decisions/0010-the-compiled-plan-is-versioned-json-generated-from-the-rust-types.md)).

```mermaid
flowchart LR
    doc["document.lcl"] --> stages["every stage<br/>of the compiler"]
    stages -- "an error" --> report["diagnostics,<br/>no plan, status 1"]
    stages -- "no error" --> plan["document.plan.json"]
    plan --> player["the player"]
```

## Build the plan of a story

This story reveals a payment request, moves it toward the validation, and draws attention
to the validation:

```yaml
lcl: 1.0
document:
  id: payment
  title: How a payment is checked

model:
  entities:
    - {id: request, title: Payment request}
    - {id: validation, title: Validation}

views:
  - id: flow
    kind: canvas
    size: [1920, 1080]
    appearances:
      - {entity: request, shape: rectangle, at: [200, 480], size: [360, 120], text: Request}
      - {entity: validation, shape: rectangle, at: [1200, 480], size: [360, 120], text: Validation}

stories:
  - id: main
    scenes:
      - id: arrive
        view: flow
        actions:
          - reveal: request
          - move: {target: request, to: [700, 480], duration: 1.2s}
          - spotlight: validation
```

Build it:

```bash
lonely-chart build payment
```

```text
Wrote `payment/document.plan.json`.
Checked 1 file: no problems. Built 1 plan.
```

The status is 0.

## Read the plan

The plan starts with the version of its form, then the document and its model (the entities,
relations and components), then the views, then the stories. This is the scene of the story,
from the file the command wrote:

```json
{
  "id": "arrive",
  "view": "flow",
  "durationMs": 2200,
  "steps": [
    {"startMs": 0, "durationMs": 500, "easing": "ease-out", "action": "reveal", "targets": ["request"]},
    {"startMs": 500, "durationMs": 1200, "easing": "ease-in-out", "action": "move", "targets": ["request"], "to": [700, 480]},
    {"startMs": 1700, "durationMs": 500, "easing": "ease-in-out", "action": "spotlight", "targets": ["validation"]}
  ],
  "checkpoints": [],
  "next": [],
  "choices": [],
  "fromCheckpoint": null
}
```

The file is indented with two spaces and one value a line; the steps are shown here on one
line each to fit the page. Read it this way:

| In the plan | Where it comes from |
|---|---|
| `"plan": 0` at the top | The version of the form. It is 0 while the form may still change |
| `"view": "flow"` | The scene names its view |
| The reveal lasts `500` ms, with `ease-out` | The document names no duration and no easing: 500 ms is the default, and what enters eases out |
| The move starts at `500` | Actions run one after another: the move starts when the reveal ends |
| The move lasts `1200` ms | `duration: 1.2s`, in milliseconds |
| `"durationMs": 2200` for the scene | The end of its last step |
| `"at": [200, 480]` in the appearance | The point as numbers, not as the text `[200, 480]` |

[The plan](../../reference/plan.md) lists every key of the file.

## When no plan is written

A document with an error gets no plan. Here the spotlight names `validator`, which the
document does not declare:

```bash
lonely-chart build broken
```

```text
error[LCL-R001]: Nothing in this document is named `validator`. Did you mean `validation`?
  --> broken/document.lcl:27:24
   |
27 |           - spotlight: validator
   |                        ^^^^^^^^^
   = fix: replace it with `validation`

Checked 1 file: 1 error, 0 warnings, 0 info. Built 0 plans; 1 document with an error has no plan.
```

The status is 1, and no file is written. Correct the error and build again. A warning or an
information does not stop the plan: it is printed, and the plan is written.

## What it writes

| File | What happens to it |
|---|---|
| `<name>.plan.json` beside each `<name>.lcl` without an error | Written, or replaced when it is a regular file |
| `<name>.plan.json` that is a symbolic link or a special file | Not written: the command stops with the status 2 |
| The documents | Read, never changed |

Building again a document that did not change writes the same bytes, so a plan can be
compared with an earlier one. The repository ignores `*.plan.json`: a plan is built, not
kept.

## Limits

*   **The plan of a folder is one file a document**, beside each. There is no option to
    choose the name or the folder of the plan.
*   **`--package`**, which writes a bundle, is not built
    ([design 1, contract 4](../../architecture/designs/01-the-lonely-chart-language.md)).
*   **Imports are not resolved**, so a document that imports a library cannot be built
    whole.

## What was measured

Writing the plan of a document of 1,000 entities takes a median of 0.32 milliseconds, and
the plan is 364,113 bytes, 10,652 with gzip. The plans of the 12 valid fixtures and of the
OSI Model all conform to the schema, measured on 2026-12-11
([the written plan](../../verification/2026-12-11-the-written-plan.md)).

## Related pages

*   [Commands](../../reference/commands.md#build): the complete entry of `build`.
*   [The plan](../../reference/plan.md): every key of the file.
*   [The compiler](../../architecture/compiler.md#what-the-lowering-gives-the-player): how
    the lowering lays out the timeline.
*   [Check a document](check-a-document.md): how to read a diagnostic.

## History

| Date | What changed |
|---|---|
| 2026-12-11 | The player plays the plan ([Play a story](../player/play-a-story.md)). |
| 2026-12-11 | The plan holds the document, the model, and the choices of a scene. |
| 2026-12-11 | First written, with the command `build`. |
