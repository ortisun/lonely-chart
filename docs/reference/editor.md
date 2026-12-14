---
title: "The editor's core"
type: reference
area: reference
date: 2026-12-12
summary: "Every function and type of @lonely-chart/editor: the editor's state, its edits, the history, the selection, and the session it needs."
---

# The editor's core

This page lists everything `@lonely-chart/editor` gives: the function that creates the
editor, every method of the editor, the state it holds, and the types of its edits and its
history. It is complete for 2026-12-12. Why the core is built this way is in
[the editor's core](../architecture/editor.md); the patch it applies is `applyPatch` of
[the runtime](player.md#lonely-chartvisual-runtime).

## How to read an entry

A function is given with its signature in TypeScript, then what it does and what it gives.
Every method that talks to the compiler gives a `Promise`, and runs after the calls made
before it have answered, in the order they were made.

## `createEditor`

```ts
createEditor(session: CompilerSession, options?: { now?: () => number }): Editor;
```

Creates the editor's core over a session of the compiler. `now` gives the time in
milliseconds that groups typing; it is `performance.now` when absent, and a test gives its own
clock.

```ts
const editor = createEditor(session);
await editor.open(source);
await editor.edit([{ op: "set", path: "document/title", value: { text: "Layers" } }], { origin: "inspector" });
await editor.undo(); // editor.getState().source is source again, byte for byte
```

The tests of `packages/editor/test/history.test.ts` run examples of this kind.

## `CompilerSession`

What the editor needs from the compiler: the five calls of
[the session](compiler.md#the-session), each answering later. `@lonely-chart/compiler`
gives them, called directly or through a worker.

| Method | Signature |
|---|---|
| `open` | `(source: string, files?: readonly string[], texts?: Readonly<Record<string, string>>) => Promise<{ diagnostics; plan }>` |
| `apply` | `(transaction: TransactionInput) => Promise<ApplyAnswer>` |
| `locate` | `(path: string) => Promise<Located>` |
| `pathAt` | `(index: number) => Promise<PathAt>` |
| `describe` | `(path: string) => Promise<Described>` |
| `assetSets` | `() => Promise<AssetSets>` |
| `assetCatalog` | `() => Promise<AssetSets>` |
| `assetDrawings` | `(name: string, ids: readonly string[]) => Promise<AssetDrawings>` |
| `assetImports` | `() => Promise<AssetImports>` |

## `Editor`

| Method | Signature | What it does |
|---|---|---|
| `open` | `(source, files?, texts?) => Promise<void>` | Opens a document in place of the one before, with an empty history and nothing selected. `files` are the paths of its folder and `texts` the texts of the files it reads, such as a Mermaid file, by path; every later edit compiles with the same ones |
| `edit` | `(operations: readonly Operation[], options: EditOptions) => Promise<Outcome>` | Applies operations from the canvas, the inspector or the storyboard. Refused while the text does not parse |
| `type` | `(splices: readonly Splice[]) => Promise<Outcome>` | Applies what was typed in the code editor, accepted even when the text no longer parses. Each splice applies to the text the one before left |
| `takeFromDisk` | `(text: string) => Promise<Outcome>` | Takes in the text the file has on disk, as one splice and one entry of origin `disk` |
| `undo` | `() => Promise<Outcome \| null>` | Applies the inverse of the last entry and keeps what it returns as the redo; `null` when there is nothing to undo. The selection becomes the one before the entry |
| `redo` | `() => Promise<Outcome \| null>` | Applies the last undone entry again; `null` when there is nothing to redo. The selection becomes the one after the entry |
| `select` | `(paths: readonly string[]) => void` | Selects paths, such as `views/v/appearances/pod` |
| `locate` | `(path: string) => Promise<Located>` | Where a path is written, as the session answers |
| `pathAt` | `(index: number) => Promise<PathAt>` | The path that holds a place of the text, in units of UTF-16 |
| `describe` | `(path: string) => Promise<Described>` | What the part at a path may hold: its keys, their types, which are basic, and their values, as the session answers; the inspector asks it, after the edits before it |
| `assetSets` | `() => Promise<AssetSets>` | Every official asset set with what the document imports of them, as the session answers, after the edits before it; the showroom asks it |
| `assetCatalog` | `() => Promise<AssetSets>` | The sets without the paths of their drawings, as the session answers: what the asset drawer lists, read once a session |
| `assetDrawings` | `(name, ids) => Promise<AssetDrawings>` | The drawings of some assets of one set, by identifier: the drawer asks for the tiles it shows |
| `assetImports` | `() => Promise<AssetImports>` | What the document imports of each set, as the session answers after the edits before it: the drawer asks it after each edit |
| `getState` | `() => EditorState` | The state: the same object until something changes, as `useSyncExternalStore` needs |
| `subscribe` | `(listener: () => void) => () => void` | Calls the listener after every change of the state; gives the function that stops it |
| `onSplices` | `(listener: (splices, origin) => void) => () => void` | Gives the listener the splices of every change of the text with its origin, so a code editor replays those it did not make |

An edit that the session refuses changes nothing and adds no entry. An edit whose inverse is
empty, such as setting a value to the value it has, adds no entry either. A new edit empties
the redo stack.

## `EditorState`

| Key | Type | Meaning |
|---|---|---|
| `source` | string | The text of the document, equal to the session's |
| `plan` | `Plan` or null | The last plan that compiled, kept while the text has an error |
| `diagnostics` | array of diagnostics | The diagnostics of the text as it is now, with their `path` ([a diagnostic](compiler.md#a-diagnostic)) |
| `parses` | boolean | False while a diagnostic is an error of the parse, whose code starts with `LCL-P` |
| `selection` | array of strings | The paths of what is selected |
| `canUndo` | boolean | Whether there is an entry to undo |
| `canRedo` | boolean | Whether there is an entry to redo |

## `EditOptions`

| Key | Type | Meaning |
|---|---|---|
| `origin` | `Origin` | What made the edit |
| `group` | string, optional | Edits of one gesture with the same group join one entry, such as the transactions of one drag, `drag:<object>:<gesture>` |
| `selectionAfter` | array of strings, optional | The selection after the edit; the selection before it when absent |
| `keepValid` | boolean, optional | Refuse the edit when it gives the document an error it did not have, counted by code and message: the session undoes it at once, no splice is told, no entry is kept, and the outcome is `{applied: false, message}` with the compiler's message of the first new error. The canvas's Delete sets it, so a removal never leaves the document broken; typing never does |

## `Outcome`

`{ applied: true, splices }`, with the splices the edit made to the text, or
`{ applied: false, message }`, with the session's message, such as "The document does not
parse, so nothing can be found by its path. Correct the text first."

## `HistoryEntry`

One entry of the history (design 10, contract 2).

| Key | Type | Meaning |
|---|---|---|
| `inverse` | array of operations | The splices that undo the entry |
| `selectionBefore` | array of strings | The selection before the entry, given back by an undo |
| `selectionAfter` | array of strings | The selection after it, given back by a redo |
| `origin` | `Origin` | What made it |

## Other items

| Item | Signature | What it gives |
|---|---|---|
| `Origin` | `"canvas" \| "code" \| "inspector" \| "storyboard" \| "disk"` | What made an edit |
| `Splice` | `{ start: number; end: number; text: string }` | A replacement of text, in units of UTF-16 |
| `TYPING_WINDOW` | `500` | The pause, in milliseconds, under which typing joins the entry before it |
| `difference` | `(before: string, after: string) => Splice \| null` | The one splice between two texts, from their common start to their common end, never inside a pair of surrogates; `null` when they are equal. `difference("title: Old\n", "title: New\n")` is `{ start: 7, end: 10, text: "New" }` |

## History

| Date | What changed |
|---|---|
| 2026-12-14 | `assetCatalog`, `assetDrawings` and `assetImports` on the session and the editor, so the drawer no longer reads every drawing after each edit ([the note](../verification/2026-12-14-the-asset-drawer-without-its-megabytes.md)). |
| 2026-12-12 | `assetSets` on the session and the editor, for the asset drawer. |
| 2026-12-12 | `describe` on the session and the editor, for the inspector. |
| 2026-12-12 | `keepValid` refuses an edit that adds an error, with the compiler's message |
| 2026-12-12 | `open` of the editor and of its session takes the texts of the files a document reads, such as a Mermaid file. |
| 2026-12-12 | First written, with `packages/editor`. |
