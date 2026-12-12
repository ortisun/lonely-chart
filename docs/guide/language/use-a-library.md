---
title: "Use a component from a library"
type: guide
area: language
date: 2026-12-11
summary: "Import an official library, name its components with the alias, move an entity through its states, name each of several things of one component, and correct a wrong import."
---

# Use a component from a library

A library holds components that many stories need, such as a network packet that gains a
header at each layer. You import it once at the top of a document and give its components
to your entities, so you do not declare their states yourself. This page shows how to
import the `networking` library, name its packet, play its states, and correct what the
compiler reports when an import is wrong.

## What it does

An import names a library, the version your document was written for, and optionally an
alias. The compiler finds the library among the official ones it holds, checks that its
version satisfies yours, and lets your entities name its components as `alias.identifier`.
The plan then holds the component, with its states, under that name, so the player shows it
like a component you declared.

```mermaid
flowchart LR
    import["imports:<br/>lonely-chart/networking 0.1.0"] --> find["find the library<br/>in the compiler"]
    find --> version{"version<br/>satisfied?"}
    version -- "no" --> r006["LCL-R006"]
    version -- "yes" --> alias["alias networking"]
    alias --> entity["component:<br/>networking.packet"]
    entity --> plan["plan: component<br/>networking.packet"]
```

The diagram follows one import from the document to the plan. The official libraries are
compiled into the compiler, so an import reads no file and needs no network, and the
command line and the browser give the same answer
([decision record 12](../../architecture/decisions/0012-an-import-resolves-to-an-official-library-compiled-into-the-compiler.md)). [The libraries](../../reference/libraries.md) lists each one with its components
and their states.

## Import the library

1.  Add `imports` after `document`, with the name of the library and the version you write
    for:

    ```yaml
    imports:
      - library: lonely-chart/networking
        version: 0.1.0
    ```

    The alias is the part of the name after the last `/`, here `networking`. Write
    `as: net` under the import to choose another one, such as a shorter name or one that
    does not clash with an identifier of your document.

2.  Give the component to an entity, with the alias before its identifier:

    ```yaml
    model:
      entities:
        - {id: message, title: The message, component: networking.packet}
    ```

3.  Move the entity through the states the library declares, with `set-state`. The packet
    starts in `data` and goes to `segment`, `datagram`, `frame` and `bits` on the way down,
    and back on the way up.

## A worked example

This document shows one packet gaining its three headers. Save it as `story.lcl`:

```yaml
lcl: 1.0
document:
  id: one-packet
  title: One packet, down the stack
  language: en

imports:
  - library: lonely-chart/networking
    version: 0.1.0

model:
  entities:
    - {id: message, title: The message, component: networking.packet}

views:
  - id: wire
    kind: canvas
    size: [1920, 1080]
    appearances:
      - {entity: message, at: [560, 480], size: [800, 120]}

stories:
  - id: down
    scenes:
      - id: wrap
        view: wire
        actions:
          - reveal: message
          - set-state: {target: message, state: segment, duration: 600ms}
          - set-state: {target: message, state: datagram, duration: 600ms}
          - set-state: {target: message, state: frame, duration: 600ms}
```

Check it and build its plan:

```bash
lonely-chart validate story.lcl
lonely-chart build story.lcl
```

```text
Checked 1 file: no problems.
Wrote `story.plan.json`.
Checked 1 file: no problems. Built 1 plan.
```

The plan holds the packet under its qualified name, with the states and texts of the
library, and the entity names it:

```json
"components": [
  {
    "id": "networking.packet",
    "title": "Network packet",
    "initial": "data",
    "states": [
      {"name": "data", "text": "DATA"},
      {"name": "segment", "text": "TCP | DATA"},
      {"name": "datagram", "text": "IP | TCP | DATA"},
      {"name": "frame", "text": "ETH | IP | TCP | DATA | FCS"},
      {"name": "bits", "text": "0110 1001 0011 1010 1100 0101"}
    ]
  }
]
```

The block shows the states on one line each to save room; the file indents every key.
Play it with `lonely-chart serve` ([Preview a folder with serve](../player/preview-a-folder-with-serve.md)):
the box of the message shows `DATA`, then `TCP | DATA`, `IP | TCP | DATA` and
`ETH | IP | TCP | DATA | FCS`. The OSI Model of `examples/golden/osi-model/` imports the
packet the same way.

## Name each thing of one component

When several entities share a component, such as three Pods, the player would show each one
with its state alone, `Pending` three times. Write the name of each as the `text` of its
appearance, and the player shows it before the state: `web-1: Running` and
`web-2: Pending`. An appearance without `text`, such as the packet above, shows the state
alone. This document imports the library `kubernetes` and names its two Pods:

```yaml
imports:
  - library: lonely-chart/kubernetes
    version: 0.1.0

model:
  entities:
    - {id: web-1, title: web-1, component: kubernetes.pod}
    - {id: web-2, title: web-2, component: kubernetes.pod}

views:
  - id: node
    kind: canvas
    size: [1920, 1080]
    appearances:
      - {entity: web-1, shape: rectangle, at: [460, 490], size: [400, 100], text: web-1}
      - {entity: web-2, shape: rectangle, at: [1060, 490], size: [400, 100], text: web-2}

stories:
  - id: main
    scenes:
      - id: start
        view: node
        actions:
          - reveal: [web-1, web-2]
          - set-state: {target: web-1, state: running, duration: 500ms}
```

```bash
lonely-chart build pods
```

```text
Wrote `pods/document.plan.json`.
Checked 1 file: no problems. Built 1 plan.
```

At the end of the scene the player shows `web-1: Running` and `web-2: Pending`. During the
change the two texts crossfade, `web-1: Pending` into `web-1: Running`. Kubernetes
Internals names its Pods this way
([the golden presentation](https://github.com/ortisun/lonely-chart/tree/develop/examples/golden/kubernetes-internals)).

## When it goes wrong

| What you see | Why | What to do |
|---|---|---|
| `LCL-R005` There is no library `lonely-chart/netwrking`. Did you mean `lonely-chart/networking`? | The name is misspelled, or the library does not exist | Accept the fix, or pick a name from [the libraries](../../reference/libraries.md) |
| `LCL-R006` `lonely-chart/networking` 1.0.0 is not available: the library is at version 0.1.0. | The library cannot give the version you asked for: another major version, another minor version before 1.0.0, or a newer one than it has | Ask for the version the message names, then check the library's history for what changed |
| `LCL-R001` The library imported as `networking` has no component `pakcet`. Did you mean `packet`? | The component is misspelled after the alias | Accept the fix, which keeps the alias |
| `LCL-R001` No import of this document is named `networking`. Did you mean `net`? | The import has another alias, given with `as` | Write the alias of the import, or remove `as` |
| `LCL-R002` The identifier `networking` already names an import. | An entity, a view or a second import has the name of an alias | Give the import another alias with `as` |
| `LCL-V001` `networking.packet` declares no transition from `segment` to `bits`. | A `set-state` skips a state the library does not let it skip. The related place is the import, because the library declares the transitions | Add the states in between, in order |

Every code is explained in [the reference of diagnostics](../../reference/diagnostics.md).
The output of the transition error, from `validate`, shows where both places are:

```text
error[LCL-V001]: `networking.packet` declares no transition from `segment` to `bits`. From `segment` it can go to `datagram` or `data`.
  --> jump.lcl:30:49
   |
30 |           - set-state: {target: message, state: bits, duration: 600ms}
   |                                                 ^^^^
   = related at 8:14: The transitions of `networking.packet` are declared in the library `lonely-chart/networking`, imported here.
```

## Limits

*   **A library of your own lives in the story's folder,** at
    `libraries/<owner>/<name>/library.lcl.xml`, or `library.lcl` in YAML, and is imported the same way:
    [Make and share a library of your own](../libraries/make-and-share-a-library.md). To use
    a component in one story only, declare it under `components` in the document, as
    [fixture 8](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/valid/08-component-states)
    does.
*   **The compiler holds one version of each official library.** A document cannot ask for an older
    version than the compiler has once the library moves to a version that breaks it.
*   **A `theme` import is checked for its shape only.** The player follows the system's
    light or dark appearance whatever a document imports.
*   **Two libraries exist,** `networking` and `kubernetes`. The libraries of the other
    golden presentations arrive with them ([the roadmap](../../project/roadmap.md)).

## Related pages

*   [The libraries](../../reference/libraries.md): every official library, its version, its
    components and their states.
*   [The compiler](../../architecture/compiler.md): where imports are resolved in the
    pipeline.
*   [Check a document](check-a-document.md): run `validate` and read its output.
*   [Decision record 12](../../architecture/decisions/0012-an-import-resolves-to-an-official-library-compiled-into-the-compiler.md):
    why the libraries are compiled into the compiler.

## History

| Date | What changed |
|---|---|
| 2026-12-12 | A library of your own is `library.lcl.xml`, or `library.lcl` in YAML ([decision record 42](../../architecture/decisions/0042-every-file-of-lcl-is-written-in-xml-and-checked-by-a-generated-xsd.md)). |
| 2026-12-12 | A library of your own is imported from the story's folder; the limit that said it could not be is gone. |
| 2026-12-12 | "Name each thing of one component": an appearance that writes `text` shows it before the state. The library `kubernetes` exists beside `networking`. |
| 2026-12-11 | A `theme` import is still not applied; the player follows the system's light or dark appearance. |
| 2026-12-11 | First written, with the imports of libraries and the `networking` library. |
