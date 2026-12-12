---
title: "The studio"
type: reference
area: studio
date: 2026-12-12
summary: "Every address, file, policy, state, key and build command of the studio that lonely-chart serve carries, with the limits of each."
---

# The studio

This page lists what the studio of lonely-chart is made of and how it answers: the addresses
it reads, the files the binary carries, the policy its page runs under, the states of its
canvas, its keys, and the commands that build and check it. The list is complete for what is
built today, the shell of [design 10](../architecture/designs/10-the-studio.md), build step
5. [Open a document in the studio](../guide/studio/open-a-document-in-the-studio.md) walks
through it, and [the shell of the studio](../architecture/studio.md) explains how its parts fit.

## How to read an entry

Each section is a kind of item. A table gives each item with what it is, its limits, and the
test that holds it to that.

## The addresses

The studio is served under the secret of a run of `serve`
([Commands, `serve`](commands.md#serve)), and makes every other address from the one it was
opened at, so it needs no other knowledge of the server.

| Address | What the studio does with it |
|---|---|
| `/<secret>/studio/?path=<path>` | Its own page; `<path>` is the document, from the folder, as the list links it. Without `?path=`, the state "No document" |
| `/<secret>/api/documents/<path>` | Reads the document with the header `X-Lonely-Chart: 1`, then every 1.5 seconds with `If-None-Match` and the last version, which changes with the document and with each file it reads, such as a Mermaid file. The texts of those files go to the compiler with the document, so a Mermaid view is drawn from its file; when only they change, the studio opens the document again with the new texts |
| `/<secret>/play/<path>` | Where **Play** goes |
| `/<secret>/` | Where **All documents** and **Choose a document** go |

A path in an address is percent-encoded byte by byte except letters, digits and `-._~/`, as
`serve` writes its links (`encodePath`, tested by `apps/studio/test/address.test.ts`).

## The files the binary carries

`pnpm studio` builds the studio into `apps/cli/assets/studio/`, and the binary embeds these
five files (`apps/cli/src/studio.rs`):

| File | What it is | Media type |
|---|---|---|
| `index.html` | The page | `text/html; charset=utf-8` |
| `studio.js` | React, React Aria Components, the editor's core, the runtime and the renderer, in one script, headed by the notices of every package it bundles | `text/javascript; charset=utf-8` |
| `studio.css` | The tokens of both themes, the controls of the design system and the shell's layout | `text/css; charset=utf-8` |
| `worker.js` | The compiler's side of the worker, headed by the product's notice | `text/javascript; charset=utf-8` |
| `lcl_wasm.wasm` | The compiler, `crates/lcl-wasm`, built with the paths of the machine rewritten, and with the SHA-256 of the sources it was built from in its custom section `lonely-chart-inputs` | `application/wasm` |

They were 1,147,443 bytes in all on 2026-12-12, the module 697,317 of them
([the note](../verification/2026-12-12-the-shell-of-the-studio.md)). Any other name under
`/<secret>/studio/` answers `404`.

## The policy of the page

Every file of the studio is sent with this content security policy:

```text
default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self'; connect-src 'self'; style-src 'self'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'
```

| Directive | Why |
|---|---|
| `script-src 'self' 'wasm-unsafe-eval'` | Its own script, and the compilation of the compiler's module; no `eval`, no inline script |
| `worker-src 'self'` | Its own worker, which runs the compiler |
| `connect-src 'self'` | Requests only to the `serve` it came from |
| `style-src 'self'` | Its own style sheet and nothing inline. React Aria's rule for what can be pressed is in the design system's style sheet, and the page names React Aria's element, `<meta id="react-aria-pressable-style" />`, so React Aria inserts no style ([Design system](design-system.md#run-under-a-strict-policy)) |
| `img-src 'self' data:` | The page's empty icon, `data:,`, so the browser asks the server for no favicon |
| `frame-ancestors 'none'`, `base-uri 'none'`, `form-action 'none'` | No site frames it, and nothing changes where its links and forms go |

## The states of the canvas

| State | Shown when | What it says |
|---|---|---|
| No document | The address has no `?path=` | "No document is open." and **Choose a document** |
| Opening | The first read takes more than 300 milliseconds (`LOADING_DELAY_MS`) | "Opening `<path>`…" |
| Could not be opened | `serve` refuses the read, cannot be reached, or the compiler's module fails | "The document could not be opened.", the reason, and **Choose a document** |
| Does not compile | The document has no plan | "The document does not compile yet.", its first error, and "Correct it in your editor; the studio follows the file." |
| No scene | The plan has no story with a scene | "This document has no scene to show yet." |
| On the canvas | The plan has a scene | The end of the first scene of the first story, drawn by the renderer with the tokens of the theme the system asks for |
| Last plan kept | The text stopped parsing after a plan was shown | A banner, "The text does not parse at line `<n>`: `<message>` The canvas shows the last plan that compiled." |

A view of kind `mermaid` is drawn from its file in "On the canvas", as the player draws it,
with the text `serve` gives under `texts`. The showroom shows that seventh case, "A Mermaid
view", with fixture 82.

While `serve` does not answer a later read, a banner says "lonely-chart serve does not
answer." until it answers. `apps/studio/test/shell.test.tsx` renders each state with the
real compiler and a fake `serve`.

## The top bar

| Control | Shown | What it does |
|---|---|---|
| **All documents** | Always | A link to the list |
| The title, then the scene | With a document | Where you are; a story without a title is named by its scene alone |
| The count of problems | With a document | Its name says "No problems" or the numbers of errors and warnings; pressed, it opens the dialog **Problems**, one line a diagnostic with its severity, code, line, column and message |
| **Play** | With a plan and no error | Opens `/<secret>/play/<path>`, which compiles the same file |

## The keys

| Keys | Where | What they do |
|---|---|---|
| F6 | Anywhere | Moves the focus to the next region, wrapping: the top bar, then the canvas |
| Shift F6 | Anywhere | Moves the focus to the region before |
| Tab, Shift Tab | Anywhere | Move between the controls, as in any page |
| Escape | In the dialog **Problems** | Closes it |

The other keys of design 10, decision 12, arrive with the parts they act on.

## The build commands

| Command | What it does |
|---|---|
| `pnpm studio` | Builds the studio and the compiler's module and writes the five files of `apps/cli/assets/studio/`, printing their number and their bytes |
| `pnpm studio:check` | Builds them and writes nothing; fails, naming the files, when the committed ones differ. For the module it compares the fingerprint of its sources instead of its bytes, which differ from one platform to another, and does not build it. `make check` runs it, so a change of the studio, the design system, the editor's core, the runtime, the renderer or the compiler is committed with its rebuilt studio |

## Limits

*   The studio does not edit or save yet; the code editor is build step 6.
*   The canvas shows one scene, read only.
*   It runs only under `serve`.

## History

| Date | What changed |
|---|---|
| 2026-12-12 | The studio reads the texts of the files a document reads, draws a Mermaid view from its file, and follows that file ([the note](../verification/2026-12-12-mermaid-views-in-the-studio.md)). |
| 2026-12-12 | The module carries the fingerprint of its sources, and `pnpm studio:check` compares it instead of the module's bytes ([the note](../verification/2026-12-12-the-module-across-platforms.md)). |
| 2026-12-12 | First written, with the shell of the studio ([the note](../verification/2026-12-12-the-shell-of-the-studio.md)). |
