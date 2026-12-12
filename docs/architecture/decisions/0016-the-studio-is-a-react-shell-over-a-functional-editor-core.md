---
title: "0016: The studio is a React shell over a functional editor core, with CodeMirror, the compiler in a worker and autosave through serve"
type: decision
area: architecture
number: 16
status: accepted
date: 2026-12-12
---

# 0016: The studio is a React shell over a functional editor core, with CodeMirror, the compiler in a worker and autosave through serve

Status: accepted on 2026-12-12 by an agent, under the owner's delegation
([the brief](../../project/briefs/2026-12-12-the-owner-asks-to-build-everything.md): "Decida
com os experts."), after two independent reviews, one by an expert in front-end and editor
architecture and one by an expert in interaction and visual design, who read the documents
and the code without the agent's recommendation. The owner may reverse it. It chooses the
framework that [decision record 5](0005-the-editor-is-built-on-the-product-scene-graph.md)
left open, changes the rows "React, Radix UI, Tailwind" and "Monaco" of
[the architecture](../architecture.md#dependencies-and-their-state), and widens decision 4 of
[design 5](../designs/05-transactions.md) for splices. [Design 10](../designs/10-the-studio.md)
holds the detail.

**Context.** Milestone 2 builds the studio: a canvas on the product's own scene graph and
renderer, an inspector, a storyboard, a code editor, an asset drawer and a command palette,
every edit a transaction on the LCL text. The player is plain TypeScript. The compiler runs
in WebAssembly and exposes `compile` and `format`, not transactions. `serve` reads only. The
architecture planned React, Radix UI, Tailwind and Monaco without a decision.

**Problem.** The framework, the code editor, where the document lives while it is edited,
and how it is saved are the parts every later piece of the studio is written against; once
the studio is built on them, they cannot be changed without writing it again.

**Decision.** The studio, `apps/studio` with `packages/design-system`, is a React 19
application whose accessible parts come from React Aria Components; the player, the runtime,
the renderer and the compiler's package never import React. The canvas is a `div` React does
not render into, drawn by the runtime and the renderer. The editor's core, `packages/editor`,
is plain TypeScript: history, selection by path, tools as pure functions from events to
transactions, and patches. The compiler runs in a worker as a session that keeps the source,
its tree and its plan, and returns splices, inverses and patches. The code editor is
CodeMirror 6, whose changes become splices of the studio's one history. Text that does not
parse is accepted from the code editor and refused to operations by path. The studio is
served by `lonely-chart serve`, embedded in the binary, and saves through one new way to
write, `PUT` of a whole document behind the session's token, a same-origin check, a custom
header and a digest. Icons are Lucide. Tailwind is not adopted.

**Alternatives.**

*   **A studio in plain TypeScript.** No dependency, and the player's way; but menus,
    dialogs, comboboxes, splitters and roving focus written by hand ten times over, where
    the accessibility of design 2's contracts is hardest to get right.
*   **Preact, Solid, Svelte or Lit.** Smaller; thinner sets of accessible parts, and Lit's
    shadow roots hide ARIA and focus.
*   **Radix UI instead of React Aria Components.** MIT and good; React Aria covers drag with
    a keyboard alternative and the combobox more completely. Radix stays allowed for a part
    React Aria lacks.
*   **Monaco.** Megabytes, workers that loosen the page's policy, and a model and an undo
    stack of its own: a second history.
*   **The File System Access API to save.** Chromium only, and a second path beside
    `serve`, which [decision record 4](0004-the-project-folder-is-the-first-storage.md)
    already names.
*   **The compiler on the main thread.** Simpler, and a transaction of 11 milliseconds
    would take most of a frame during a drag.

**Consequences.**

*   React, React DOM, React Aria Components, CodeMirror 6 with its YAML and lint packages,
    and Lucide enter as dependencies of the studio, under MIT, Apache-2.0 and ISC, for the
    golden presentations edited on the canvas (milestone 2). `tools/check_npm_licenses.py`
    checks each.
*   A check refuses `react` and the studio's packages in the runtime, the renderer, the
    player and the compiler's package, and the size check of the offline file catches it.
*   `crates/lcl-wasm` gains a session with transactions, lookups of paths and spans, and the
    schema of transactions and patches; the runtime gains `applyPatch`.
*   `serve` gains a write, so the threat model's row of the local server changes, with one
    refusal test a defense.
*   The binary grows by the studio's files, generated into `apps/cli/assets/studio/` and
    checked by `pnpm studio:check`.
*   The usability sessions are run on this studio, not on the prototype; their findings
    correct it.
