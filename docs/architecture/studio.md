---
title: "The shell of the studio"
type: concept
area: architecture
date: 2026-12-12
summary: "How the studio is put together: a React page over the editor's core, the compiler in a worker, the canvas drawn by the renderer, all carried in the binary and served by serve."
---

# The shell of the studio

The studio is a page that `lonely-chart serve` carries inside the binary. Its shell is the
frame every later part of the studio goes into: the regions, the keys between them, the
states of each surface, and the way a document reaches the page and comes back. This page
explains its parts, the rules they keep and why, as they are after
[design 10](designs/10-the-studio.md), build step 5.

## The idea

One document is open at a time. The page reads it from `serve`, gives it to the compiler in a
worker, and shows the answer: the plan on the canvas, the diagnostics in the count of
problems. The editor's core keeps the text, the last plan and the history between them, so
the interface only shows its state. The text changes on disk today, saved by a text editor;
the page follows it by reading it again every 1.5 seconds. When the code editor and the canvas
tools arrive, they will change the same state through the same core.

## The parts

```mermaid
flowchart LR
    subgraph binary["lonely-chart serve (the binary)"]
        files["apps/cli/assets/studio/<br/>page, script, style, worker, module"]
        api["/api/documents/"]
    end
    subgraph page["the studio's page"]
        shell["React shell<br/>apps/studio"]
        core["the editor's core<br/>packages/editor"]
        canvas["the canvas<br/>runtime + renderer"]
    end
    worker["the worker<br/>crates/lcl-wasm"]
    disk[("the folder")]
    files -- "served under the secret" --> page
    api -- "text, digest, files" --> core
    disk <-- "read, and later saved" --> api
    core -- "open, apply, locate, pathAt" --> worker
    worker -- "diagnostics, plan, splices" --> core
    core -- "state" --> shell
    shell -- "plan, scene, tokens" --> canvas
```

Key: a box is a part, the box around parts is where they run, the cylinder is the folder on
disk, and an arrow says what goes from one part to another. The diagram shows that the page
talks only to the `serve` it came from, and that the compiler talks only to the editor's core.

| Part | What it is responsible for |
|---|---|
| The React shell, `apps/studio` | The regions, the states of contract 4 of [design 2](designs/02-the-studio-and-the-player.md), the keys F6 and Shift F6, and the controls, all from [the design system](design-system.md) |
| [The editor's core](editor.md), `packages/editor` | The text, the last plan that compiled, the diagnostics, the history; a change on disk enters it as one entry, origin `disk` |
| The worker | The compiler in WebAssembly, holding the open document ([compile in the browser](../guide/language/compile-in-the-browser.md)) |
| The canvas | The runtime computes the frame at the end of the first scene, and the renderer draws it into an SVG that React never renders into |
| `serve` | The five files of the studio, under their policy, and the document's text, digest, version, folder and the texts of the files it reads, such as a Mermaid file ([Commands, `serve`](../reference/commands.md#serve)) |

## The rules

*   **React stays out of the canvas** ([design 10](designs/10-the-studio.md), decision 2).
    The canvas is a `div` React renders once; the renderer owns the SVG inside it. The scene
    graph changes many times a second while dragging, and React's reconciliation would add
    nothing but work. React also stays out of the runtime, the renderer, the player and the
    compiler's package, which a test of the player checks.
*   **The compiler runs in a worker, and only the session's methods cross**
    (decision 4). A request names `open`, `apply`, `locate` or `pathAt`; any other name is
    answered with an error, so a message cannot reach the rest of the module. The page never
    waits on a compilation.
*   **A change on disk is read, not pushed** (decision 7). The page asks every 1.5 seconds,
    naming the last digest, and `serve` answers `304` when nothing changed. Server-sent
    events would hold the single loop of `serve`.
*   **Every surface says what to do.** An empty state names the next action, a loading state
    appears only after 300 milliseconds so a quick open does not flash, and an error state
    says what failed and how to go on (design 2, contract 4).
*   **No control that does nothing.** Only the regions that work are shown, the top bar and
    the canvas; Play is shown only while the file compiles, because the player compiles the
    same file.
*   **The studio is built from its sources alone** (decision 8). `pnpm studio` builds it with
    fixed file names and the compiler's module with the paths of the machine rewritten, so no
    folder or user name of the machine that built it is inside it, and
    `pnpm studio:check` refuses a committed studio that differs from its sources. The page,
    the scripts and the style sheet are the same bytes on every machine. The module is the
    same bytes only on machines of one platform, because cargo hashes the platform that
    compiles into the names of its symbols, so it carries the SHA-256 of the sources it was
    built from, and the check compares that
    ([the note](../verification/2026-12-12-the-module-across-platforms.md)).
*   **Nothing inline.** The page's policy allows no inline script or style. React Aria's
    one inserted style is carried by the design system's style sheet instead
    ([Design system](../reference/design-system.md#run-under-a-strict-policy)).

## What it is not

*   **Not the player.** The player plays a story from its plan, with no compiler; the studio
    holds a document and its compiler. Play leaves the studio for the player of `serve`.
*   **Not the offline file.** The studio runs only under `serve`, which gives it the document
    and will save it; the offline file is one page that needs nothing.
*   **Not an editor yet.** The code editor, the canvas tools, the inspector, the storyboard
    and the asset drawer are the next build steps of design 10.

## Related pages

*   [Open a document in the studio](../guide/studio/open-a-document-in-the-studio.md)
*   [The studio](../reference/studio.md), the reference of its addresses, files, policy,
    states and keys
*   [The editor's core](editor.md) and [the design system](design-system.md)
*   [Design 10, the studio](designs/10-the-studio.md)

## History

| Date | What changed |
|---|---|
| 2026-12-12 | `serve` gives the studio the texts of the files a document reads ([the note](../verification/2026-12-12-mermaid-views-in-the-studio.md)). |
| 2026-12-12 | The module carries the fingerprint of its sources, since its bytes differ from one platform to another ([the note](../verification/2026-12-12-the-module-across-platforms.md)). |
| 2026-12-12 | First written, with the shell of the studio ([the note](../verification/2026-12-12-the-shell-of-the-studio.md)). |
