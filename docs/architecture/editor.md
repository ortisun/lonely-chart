---
title: "The editor's core"
type: concept
area: architecture
date: 2026-12-12
summary: "How the studio keeps one document: a mirror of the compiler's session, the last plan kept by patches, the selection by path, and one history for every edit."
---

# The editor's core

The studio changes a document from several places at once: the code editor, the canvas, the
inspector, the storyboard and the file on disk. The editor's core, `packages/editor`, is the
one place where those edits meet. It keeps the text, the plan, the diagnostics and the
selection, and one history that undoes any of them. This page explains how it is built and
why. The functions are listed in [the editor's core](../reference/editor.md) reference, and
the decisions are those of [design 10](designs/10-the-studio.md).

## The idea

An edit never changes the text in the studio directly. It is a transaction of
[design 5](designs/05-transactions.md), sent to the compiler's session, which keeps the
document. The session answers with the splices it made, the inverse, the diagnostics and the
patch of the plan. The core replays the splices on its copy of the text, applies the patch to
its plan, and keeps the inverse in the history.

For example, a drag of the Pod `web-1` sends three `set` operations of its `at` while the
pointer moves. Each comes back with one splice of a few characters and a patch that replaces
one appearance. The three inverses join into one entry, so one undo puts the Pod back.

## The parts

```mermaid
flowchart LR
    code["code editor"] -- "typed splices" --> core
    canvas["canvas, inspector,<br/>storyboard"] -- "operations by path" --> core
    disk["file on disk"] -- "one splice" --> core
    core["editor's core:<br/>text, plan, diagnostics,<br/>selection, history"] -- "transaction" --> session["compiler session<br/>(WebAssembly)"]
    session -- "splices, inverse,<br/>diagnostics, patch" --> core
    core -- "splices from elsewhere" --> code
    core -- "state" --> views["React panels<br/>and the renderer"]
```

The diagram shows the path of an edit. Every surface sends its edit to the core; the core
sends one transaction at a time to the session; the answer updates the core, which gives the
code editor the splices it did not make and the panels a new state.

*   **The mirror of the text.** The core holds the text as the session holds it, changed only
    by the splices the session returns. A canvas edit therefore reaches the code editor as a
    small splice, never as the whole text.
*   **The plan.** The core holds the last plan that compiled and applies each patch with
    `applyPatch` of the runtime, which replaces whole parts by identifier and shares every
    part it did not touch. While the text does not parse, the plan stays as it was.
*   **The selection.** What is selected is a list of paths, such as
    `views/cluster/appearances/web-1`, the same paths transactions use, so the canvas, the
    inspector and the code select the same thing.
*   **The history.** Each entry holds the inverse, the selection before and after, and the
    origin of the edit (design 10, contract 2).
*   **The queue.** Calls to the session run one after another in the order they were made,
    since in the studio the session answers from a worker and the answers must apply in
    order ([the shell of the studio](studio.md)).

## The rules

*   **One history for every surface.** An undo in the code editor can undo a drag, because a
    person thinks of the document, not of the panel that changed it. CodeMirror's own history
    is therefore not loaded (design 10, decision 5).
*   **Undo applies the inverse, and what it returns is the redo.** The inverse of an inverse
    is the edit again, so undo and redo are one operation and stay exact byte for byte.
*   **Typing with pauses under 500 milliseconds is one entry; a gesture is one entry.** An
    undo per letter or per pointer event would make undo useless. A surface names the
    gesture with a group, such as `drag:web-1:3`.
*   **Typing is accepted when the text does not parse; an edit by path is not.** Typing goes
    through states that do not parse, so the code editor's splices pass with
    `acceptUnparsed`. A path cannot be found in a text that does not parse, so the canvas is
    read only until it parses again (design 10, decision 6).
*   **An undo is sent with `acceptUnparsed`.** An inverse is made of splices and may put back
    a text that did not parse.
*   **A patch that does not fit stops the core.** `applyPatch` throws when a change names a
    part the plan does not have, because showing a wrong plan is worse than stopping.
*   **No interface code.** The core knows nothing of React, of the canvas or of CodeMirror, so
    it is tested in Node, against the real compiler, without a browser (design 10,
    decision 3).

The test of `packages/editor/test/history.test.ts` checks the undo property of design 10,
verification 2: 24 random histories of 25 edits, mixing typing that leaves the text unreadable,
drags, titles, added entities and renames, on two golden presentations and two fixtures, are
undone to the first bytes and redone to the edited bytes. After every edit, the core's text
equals the session's and its plan equals the plan the text compiles to.

## What it is not

*   **Not the tools.** Turning a pointer or a key into operations belongs to the canvas tools
    of design 10, build step 7; the core takes the operations they make.
*   **Not the save.** Writing the file belongs to the write of `serve`, build step 3; the core
    only takes a change of the file in, as one entry.
*   **Not collaboration.** Two people editing at once would need their transactions merged,
    which design 5, question 4, leaves out of scope.

## Related pages

*   [The editor's core](../reference/editor.md): every function and type.
*   [The compiler in the browser](../reference/compiler.md#the-session): the session the core
    talks to.
*   [Design 10](designs/10-the-studio.md): the studio, decisions 3 to 6 and contracts 2 and 4.
*   [Design 5](designs/05-transactions.md): transactions and their inverses.

## History

| Date | What changed |
|---|---|
| 2026-12-12 | The studio runs the session in a worker ([the shell of the studio](studio.md)). |
| 2026-12-12 | First written, with `packages/editor` and `applyPatch`. |
