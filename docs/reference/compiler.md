---
title: "The compiler in the browser"
type: reference
area: reference
date: 2026-12-11
summary: "Every function of @lonely-chart/compiler, the session that edits an open document, every export of the WebAssembly module, every key of its answers, and crates/lcl-wasm."
---

# The compiler in the browser

This page lists everything a developer can rely on when running the compiler of LCL in a
browser: the functions of the package `@lonely-chart/compiler`, the session that keeps one
document open and edits it with transactions, every key of the answers it gives, the
exports of the WebAssembly module, how the module is built, and the Rust side in
`crates/lcl-wasm`. It is complete for 2026-12-12. A worked example is in
[Compile in the browser](../guide/language/compile-in-the-browser.md), and the reasons for
the design are in [the compiler](../architecture/compiler.md#how-it-runs-in-the-browser).

## How to read an entry

A function is given with its signature in TypeScript or Rust, then what it returns and an
example that a test runs. An answer has a table: the key, the type of its value in JSON, and
what it means. A type such as `string or null` means the key is always present, with `null`
when there is no value.

The JSON Schema of the answers is `packages/contracts/compiler.schema.json`, generated from
the Rust types of `crates/lcl-wasm/src/lib.rs` and `session.rs`, and the TypeScript types in
`packages/contracts/src/compiler.ts` are generated from it. A Rust test fails when the
schema differs from the types, and `pnpm contracts:check` fails when the TypeScript types
differ from the schema.

## `@lonely-chart/compiler`

### `createCompiler`

```ts
function createCompiler(module: WebAssembly.Module | BufferSource, options?: CompilerOptions): Promise<Compiler>;

interface CompilerOptions {
  readonly sets?: (name: string) => string | undefined;
}
```

Instantiates the compiler from the bytes of `lcl_wasm.wasm`, or from a module already
compiled, and gives a `Compiler`. The module imports nothing. Each `Compiler` has its own
memory; one is enough for a page.

The module knows every official asset set by its name and version and holds none of its
drawings ([decision record 42](../architecture/decisions/0042-asset-sets-reach-the-browser-as-bundles-loaded-on-demand.md)).
`sets` gives the [bundle](#a-bundle-of-an-asset-set) of a set by its name, or `undefined`
when the page does not have it. Before `compile` or `open`, the compiler takes from it the
sets the document imports; before `assetSets` and `assetCatalog`, every set; after an `apply` whose document
waits for a set, the sets it imports, and it compiles the document again. Without `sets`, a
document that imports a set gets `LCL-R063` until [`provideSet`](#compilerprovideset) gives
it. `sets` is called synchronously: a page fetches the bundles first, as the studio's worker
does.

| | |
|---|---|
| **Requires** | `'wasm-unsafe-eval'` in the `script-src` of the page's content security policy |
| **Fails** | With `WebAssembly.CompileError` when the bytes are not a module or the policy refuses WebAssembly |
| **Since** | 2026-12-11 ([the note](../verification/2026-12-11-the-compiler-in-the-browser.md)) |

```ts
const compiler = await createCompiler(await (await fetch("/lcl_wasm.wasm")).arrayBuffer());
```

In Node, `@lonely-chart/compiler/folder` reads the bundles from the folders of
`libraries/assets/`, as the tests and the showroom do:

```ts
import { folderSets } from "@lonely-chart/compiler/folder";
const compiler = await createCompiler(readFileSync("lcl_wasm.wasm"), { sets: folderSets() });
```

### `Compiler.provideSet`

```ts
provideSet(bundle: string): Provided;
```

Gives the compiler an official asset set, a [bundle](#a-bundle-of-an-asset-set) in JSON, and
keeps it for the life of the compiler. A set already given is kept as it is. The bundle is
outside data: one over 32 MiB or 20,000 files, of a set the compiler does not know, of
another version than the one it knows, or with an entry or a drawing that does not read is
refused, and nothing is kept.

```ts
compiler.provideSet("{}");
// { provided: null, refused: "The asset set is not in the form of a bundle: missing field `set` at line 1 column 2." }
```

### `Compiler.missingSets`

```ts
missingSets(source?: string): string[];
```

Gives the official asset sets that `source` imports and that the compiler holds neither
given nor in `sets`, each once, in the order written: what a page fetches before it compiles
the document. With no `source`, every such set.

```ts
const bare = await createCompiler(module);
bare.missingSets("lcl: 1.0\nimports:\n  - {assets: lonely-chart/shapes, version: 0.1.0}\n");
// ["lonely-chart/shapes"]
bare.missingSets().length; // 6
```

### `Compiler.compile`

```ts
compile(source: string, files?: readonly string[], texts?: Readonly<Record<string, string>>): Compilation;
```

Runs every pass of the compiler on `source`, in XML when its first character is `<` and in
YAML otherwise ([the XML spelling](xml.md)), and gives a `Compilation`: `diagnostics`, an
array of [diagnostics](#a-diagnostic), and `plan`, the [plan](plan.md) or `null` when a
diagnostic is an error. `files` lists the paths of the files in the document's folder,
relative to it, with `/` between folders; a path the document names that is not listed gives
`LCL-R004`. Without `files`, the folder is empty. `texts` gives the text of some of those
files, by the same path: a Mermaid view reads its file there, and a listed Mermaid file
whose text is absent is drawn as a note with `LCL-R042`. A text is held to the same limit of
1 MiB as a file on disk. A string cannot hold bytes that are not UTF-8, so a page leaves out
a file it cannot decode, as `new TextDecoder("utf-8", { fatal: true })` refuses it; its view
then gives `LCL-R042`, where `lonely-chart validate`, which reads the bytes, gives `LCL-R033`.

```ts
const broken = compiler.compile("lcl: 1.0\ndocument:\n  id: x\n  title: A story\n  tittle: A typo\n");
broken.plan; // null
broken.diagnostics[0]; // { severity: "error", start: { line: 5, column: 3, … }, … }
```

The test "gives the plan of a document without an error, and none with one" of
`packages/compiler/test/compiler.test.ts` runs this example.

### `Compiler.format`

```ts
format(source: string): Formatted;
```

Gives [the answer of `format`](#the-answer-of-format): the document in the canonical form of
its spelling, XML or YAML, told by its first character, or the errors of the parse that
prevent it.

```ts
compiler.format("lcl:   1.0\n"); // { text: "lcl: 1.0\n", diagnostics: [] }
```

## The session

A studio keeps one document open in the module and edits it with transactions
([design 5](../architecture/designs/05-transactions.md) gives the operations,
[design 10](../architecture/designs/10-the-studio.md), contract 1, the session). The module
holds the text, its tree and the last plan that compiled, so a transaction neither parses
nor compiles the document before it again. One module holds one document: `open` replaces
the one open before.

### `Compiler.open`

```ts
open(source: string, files?: readonly string[], texts?: Readonly<Record<string, string>>): Compilation;
```

Opens `source` for editing and gives the same `Compilation` as `compile`, with the same
`files` and `texts`. Both stay with the session for every later transaction.

### `Compiler.apply`

```ts
apply(transaction: TransactionInput): ApplyAnswer;
```

Applies [a transaction](#a-transaction) to the open document, whole or not at all, and
gives [the answer of `apply`](#the-answer-of-apply). Every offset of a `splice`, given and
returned, counts units of UTF-16, as a JavaScript string does.

```ts
compiler.open("lcl: 1.0\ndocument:\n  id: x\n  title: y\n");
const answer = compiler.apply({ operations: [{ op: "set", path: "document/title", value: { text: "z" } }] });
answer.applied?.patch; // [{ change: "document", document: { id: "x", title: "z", language: null } }]
compiler.apply({ acceptUnparsed: true, operations: answer.applied?.inverse.operations ?? [] }); // undo
```

The tests "counts a splice in units of UTF-16, as the string it came from" and "accepts
typing that does not parse, and refuses an edit by path until it does" of
`packages/compiler/test/compiler.test.ts` run examples of this kind.

*   **Typing that does not parse is accepted only with `acceptUnparsed`** and only when every
    operation is a `splice`: the text changes, the diagnostics of the parse come back, and
    `patch` is `null`, so a canvas keeps the last plan.
*   **An operation by path is refused while the text does not parse**, with the message
    "The document does not parse, so nothing can be found by its path. Correct the text
    first."
*   **An undo sends the `inverse` with `acceptUnparsed`**: it is made of splices and puts
    back a text that was there, which may not parse.
*   **The patch compares with the last plan that compiled**, not with the text before, so the
    first transaction that parses again after typing gives every change since.

### `Compiler.locate`

```ts
locate(path: string): Located;
```

Gives [where a path is written](#the-answer-of-locate): from the first character of the key
to the end of its value, or the whole item of a list. Both places are `null` when the path
names nothing or the text does not parse.

### `Compiler.pathAt`

```ts
pathAt(index: number): PathAt;
```

Gives the path of the innermost key or item that holds the place `index`, counted in units
of UTF-16, named as a transaction names it: `model/entities/app/title`. An item is named by
its `id`, its `entity`, its `relation`, its value in a list of names, or `#n` counted from 1.

### `Compiler.describe`

```ts
describe(path: string): Described;
```

Gives [what the part at a path may hold](#the-answer-of-describe): every key its part of the
schema allows, in the order of the canonical form, with its type, whether the part needs it,
whether it is basic, its value as the document writes it, and an example of its type. The
inspector of the studio shows the basic keys first and the others under "Advanced"; an agent
sets the basic keys first ([design 2](../architecture/designs/02-the-studio-and-the-player.md), decision 4).

*   **A value is written in the document's own spelling**, which `spelling` names. YAML
    gives the text of the value on its line, `[760, 490]`, `[application, message]` or
    `"#1f6feb"`. XML gives the text of its attribute with its references replaced,
    `760, 490`, `application message` or `#1f6feb`, or the text of its element for a
    sentence such as `description`, line breaks included. A
    [`written` value](#an-operation) takes the same text back, so what the inspector shows
    is what it sends ([the XML spelling](xml.md#the-mapping)).
*   **A key that holds parts is given from its first column.** In XML its element, the
    indentation it shares taken off, `<choices>` then `  <choice label="Again" scene="one"/>`;
    in YAML its lines, with the comments on the lines just above it, `- {label: Again,
    scene: one}`. A text of YAML over several lines is given the same way, a block as `|`
    and its lines two spaces in.
*   **A list of parts has its items**, in `items`: for each, its path, the path of its
    fields, its part, what names it and its own text ([an item](#an-item)). The actions of a
    `together` or a `then` are its items too, `.../actions/#5/together/#2`.
*   **A view takes the keys of its `kind`**, so a canvas view and a Mermaid view differ.
*   **An appearance with `members` is a group** and takes only the keys a group may have:
    `id`, `members`, `shape`, `fill`, `stroke` and `stroke-width`. Its `part` is `group`.
*   **An appearance of a relation is a connector** and takes only the keys of its style and
    its relation, in the order a style bar shows them: `relation`, `connector`, `line`,
    `head`, `tail`, `stroke`, `stroke-width`, `via`, `from-side` and `to-side`, the first
    five after `relation` basic. Its `part` is `connector`. A box is not offered the last
    three, which only a connector takes.
*   **An action is described under its name**: `stories/main/scenes/down-the-sender/actions/#3/move`
    gives the keys of `move`, each basic. An action written short, `<reveal target="message"/>`
    or `reveal: message`, gives its target as the value and no value for its other keys.
*   **The answer is `null`** when the path names nothing, names a single value such as
    `document/title`, names an action by its place alone, `.../actions/#3`, or a record of
    evidence, or the text does not parse.

```ts
compiler.open("lcl: 1.0\ndocument: {id: layers, title: Layers}\n");
compiler.describe("document").description?.keys.map((key) => [key.name, key.basic]);
// [["id", false], ["title", true], ["version", false], ["language", false]]

compiler.open(osi); // examples/golden/osi-model/document.lcl.xml
const move = compiler.describe("stories/main/scenes/down-the-sender/actions/#3/move").description;
[move?.part, move?.spelling]; // ["move", "xml"]
move?.keys.map((key) => [key.name, key.value, key.example]);
// [["target", "message", "application message"], ["to", "560, 270", "760, 490"],
//  ["duration", "500ms", "400ms"], ["easing", null, "linear"]]
```

The keys that are basic:

| Part | Basic keys |
|---|---|
| `document` | `title` |
| `entity` | `title`, `description` |
| `relation` | `label` |
| `view` of kind `canvas` | `size`, `background` |
| `appearance` of a canvas view | `shape`, `at`, `size`, `text`, `text-align`, `vertical-align`, `fill`, `stroke` |
| `story` | `title`, `audience` |
| `objective` | `statement` |
| `scene` | `title`, `view` |
| `choice` | `label`, `scene` |

Every other part has no basic key, and its keys show in the order of the canonical form.

### `Compiler.assetSets`

```ts
assetSets(): AssetSets;
```

Gives [every official asset set](#the-answer-of-assetsets), each with its drawings as paths,
and what the open document imports of them: the alias its assets are written after and
whether it is imported. With no document open, nothing is imported. It first takes every set
`sets` gives; a set the compiler still lacks is listed with `loaded: false` and no drawing. The asset drawer of the
studio reads it to show the drawings and to write an asset under the alias the document
already uses ([decision record 35](../architecture/decisions/0035-a-document-places-an-asset-of-an-imported-set.md)).

```ts
compiler.open("lcl: 1.0\nimports:\n  - {assets: lonely-chart/shapes, version: 0.1.0, as: forms}\n");
compiler.assetSets().sets.map((set) => [set.name, set.alias, set.imported, set.loaded, set.assets.length]);
// [["lonely-chart/annotations", "annotations", false, true, 9],
//  ["lonely-chart/badges", "badges", false, true, 3537],
//  ["lonely-chart/icons", "icons", false, true, 1430],
//  ["lonely-chart/infrastructure", "infrastructure", false, true, 8],
//  ["lonely-chart/messaging", "messaging", false, true, 8],
//  ["lonely-chart/shapes", "forms", true, true, 11]]
```

### `Compiler.assetCatalog`

```ts
assetCatalog(): AssetSets;
```

Gives the sets of [`assetSets`](#compilerassetsets) without the paths of their drawings:
each asset keeps its name, its tags, its license and the `view_box` and `stroke_width` of its
drawing, which a box placed from the drawer takes its proportions from, and its `paths` are
empty. The sets with their drawings are about 21 MB of JSON and the catalog about 2 MB, so the
studio's drawer reads the catalog once for a session and asks
[`assetDrawings`](#compilerassetdrawings) for the tiles it shows. What the document imports is
read again on every call.

```ts
compiler.assetCatalog().sets.find((set) => set.name === "lonely-chart/shapes")?.assets[0]?.drawing.paths; // []
```

### `Compiler.assetDrawings`

```ts
assetDrawings(name: string, ids: readonly string[]): AssetDrawings;
```

Gives the drawings of the assets `ids` of the set `name`, by identifier, as
`{ drawings: { [id]: OfferedDrawing } }`; an identifier the set lacks is left out.

```ts
Object.keys(compiler.assetDrawings("lonely-chart/shapes", ["cylinder", "no-such-drawing"]).drawings); // ["cylinder"]
```

### `Compiler.assetImports`

```ts
assetImports(): AssetImports;
```

Gives [what the open document imports](#the-answer-of-assetimports) of each set: its name, its
alias and whether it is imported, a few hundred bytes. The drawer reads it after each edit.

```ts
compiler.assetImports().sets.find((set) => set.name === "lonely-chart/shapes");
// { name: "lonely-chart/shapes", alias: "forms", imported: true }
```

The compiler reads the sets with their drawings from the module once, and keeps them until
[`provideSet`](#compilerprovideset) gives a set: serializing them takes the module about a
third of a second ([the note](../verification/2026-12-14-the-asset-drawer-without-its-megabytes.md)).

### `Compiler.refresh`

```ts
refresh(): ApplyAnswer;
```

Compiles the open document again, as it is, after taking the sets it imports from `sets`.
Gives [the answer of `apply`](#the-answer-of-apply) with no splice, an empty inverse, so the
history of the document does not change, the diagnostics of the document, and the whole plan
as its patch. `apply` calls it by itself when `sets` gives a set the transaction imported;
the studio's worker calls it after it fetched one.

### Helpers of the sets

| Function | What it gives |
|---|---|
| `setFile(name: string): string` | The file `serve` gives a set at under `studio/sets/`: `setFile("lonely-chart/icons")` is `"icons.json"` |
| `waitsForSets(diagnostics): boolean` | True when the diagnostics hold `LCL-R063` |
| `joinRefresh(first, refreshed): ApplyAnswer` | One answer of a transaction and the refresh after it: the splices and inverse of the first, the diagnostics and patch of the second |
| `bundleOf(name, root?)` from `@lonely-chart/compiler/folder` | The bundle of a set from its folder in `libraries/assets/`, with its `manifest.xml` or its `manifest.yaml`, or `undefined` when the folder holds neither. It throws when the folder holds both |
| `folderSets(root?)` from `@lonely-chart/compiler/folder` | A source of every set of the folders, each read once |
| `versionOf(manifest)` from `@lonely-chart/compiler/folder` | The version of a set from the text of its manifest: the attribute `version` of `<manifest>`, or the key `version` of YAML; `versionOf('<manifest set="lonely-chart/shapes" version="0.1.0"/>')` gives `"0.1.0"` |

### `Compiler.source`

```ts
source(): string;
```

Gives the text of the open document, the empty string when none is open.

## The answers

### The answer of `compile`

| Key | Type | Meaning |
|---|---|---|
| `diagnostics` | array of [diagnostics](#a-diagnostic) | Every diagnostic of the passes that ran, in the order of their spans |
| `plan` | object or null | The plan, the JSON `lonely-chart build` writes ([the plan](plan.md)), or `null` when a diagnostic is an error |

### The answer of `format`

| Key | Type | Meaning |
|---|---|---|
| `text` | string or null | The document in the canonical form, the bytes `lonely-chart fmt` writes, or `null` when the parser refuses it |
| `diagnostics` | array of [diagnostics](#a-diagnostic) | The errors of the parse that stop the formatter; empty when `text` is given |

### A diagnostic

| Key | Type | Meaning |
|---|---|---|
| `code` | string | The stable code, such as `LCL-R001` ([diagnostics](diagnostics.md)) |
| `severity` | `"error"`, `"warning"` or `"info"` | How much it matters: an error stops the plan |
| `message` | string | What is wrong and what to do, as `lonely-chart validate` prints it |
| `start` | [place](#a-place) | Where the part of the source it is about starts |
| `end` | [place](#a-place) | Where it ends, after its last character |
| `related` | array of [related places](#a-related-place) | Other parts of the source that explain it |
| `fix` | string or null | The text that replaces the part from `start` to `end`, when the repair is certain |
| `path` | string or null | The path of the innermost key or item that holds `start`, such as `views/flow/appearances/validaton/entity`, named as `pathAt` names it; `null` outside every key, and in the answer of `format` |

### A transaction

What `apply` takes, as `TransactionInput`.

| Key | Type | Meaning |
|---|---|---|
| `operations` | array of [operations](#an-operation) | The operations, applied in order, whole or not at all |
| `acceptUnparsed` | boolean, optional | Accept a text that does not parse when every operation is a `splice`; `false` when absent |

### An operation

Each operation is an object whose `op` says its kind. A `value` is one of three:

| Value | Holds | Example |
|---|---|---|
| `{"text": "..."}` | Words, written with the quotes they need | `{"text": "4 Transport: end to end"}` |
| `{"source": "..."}` | LCL in YAML, written as it is, in a document of either spelling | `{"source": "[100, 80]"}`, `{"source": "{id: pod, title: Pod}"}` |
| `{"written": "..."}` | The value of one field as the document's own spelling writes it, the text `describe` gives as its `value`; only `set` takes it | `{"written": "600, 270"}` in XML, `{"written": "[600, 270]"}` in YAML |

A `written` value in XML is read as the field at the path splits its attribute: a point,
a size, a region or a range by commas, a list of names and the targets of an action by
spaces, anything else as one value, so `#1f6feb` is a color with no quotes. In YAML it is the
same as `source`. A field that holds parts of the document, such as `appearances`, takes
its element, read as the reader of a document reads it: `<choices><choice label="Again"
scene="one"/></choices>`. The element typed takes the place of the one in the file,
indented as it was, its comments kept, and nothing outside it changes; a text that does not
read is refused with its line and its column, "Line 1, column 44: `</choices>` does not
close `<choice>`, which is open since line 1. Close `<choice>` first.", and a text of
another element with "`choices` is written as one element `<choices>`, and this text is
`<actions>`." An `add` takes a `written` value too, one item as its element,
`<choice label="Again" scene="one"/>`; two are refused, "An item of `choices` is one
element, and this text holds 2.", and so is a key that is not a list.

A change of a document of XML rewrites only the element that holds it. A document laid out
in a form of its own, four spaces, attributes on several lines, keeps that form everywhere
else; only the element changed is written in the canonical form.

```ts
compiler.open(osi);
compiler.apply({ operations: [{ op: "set", path: "stories/main/scenes/down-the-sender/actions/#3/move/to", value: { written: "600, 270" } }], acceptUnparsed: false });
// the line becomes <move target="message" to="600, 270" duration="500ms"/>
compiler.apply({ operations: [{ op: "set", path: "stories/main/scenes/down-the-sender/actions/#1/reveal/duration", value: { written: "300ms" } }], acceptUnparsed: false });
// <reveal target="message"/> becomes <reveal target="message" duration="300ms"/>
compiler.apply({ operations: [{ op: "set", path: "views/stack/appearances/transport/at", value: { written: "1, 2, 3" } }], acceptUnparsed: false });
// applied, with LCL-S006 "`at` takes a point `x, y`, and `1, 2, 3` is not one."
```

A `set` of a key of an action written short, such as the duration of `reveal: message`,
writes the action in full, `reveal: {target: message, duration: 300ms}`; in XML both are
`<reveal target="message" duration="300ms"/>`. An action written short over several lines
is written in full on one line, `spotlight: {target: [web, db], duration: 300ms}`; in YAML,
with a comment inside it, the `set` is refused: "`stories/main/scenes/one/actions/#2/reveal`
is written on several lines with a comment inside, which one line cannot keep, so
`duration` is added to it in the code."

| `op` | Keys | What it does |
|---|---|---|
| `set` | `path`, `value` | Sets the value of a key, adding the key when its mapping lacks it |
| `add` | `path`, `value`, `position` optional | Adds an item to a list, at `position` counted from 1 or at the end; a `written` value is one item as the document writes it. An empty `[]` that ends the line of its key becomes a block list, so `actions: []` takes `- reveal: box` on the line below; in a list in brackets, a pair such as `reveal: box` is written in braces, `{reveal: box}`, the way a pair reads there |
| `remove` | `path` | Removes a key or an item, with the comments just above it |
| `move` | `path`, `to`, `position` optional | Moves an item to a list |
| `rename` | `from`, `to` | Gives a thing another identifier and changes every reference to it |
| `splice` | `start`, `end`, `text` | Replaces the units from `start` to `end` with `text` |

### The answer of `apply`

Exactly one of the two keys holds an object.

| Key | Type | Meaning |
|---|---|---|
| `applied` | [applied](#applied) or null | The transaction was applied |
| `refused` | [refused](#refused) or null | The transaction was refused, and the document is unchanged |

### Applied

| Key | Type | Meaning |
|---|---|---|
| `splices` | array of `splice` operations | What the transaction did to the text, in order, each on the text the one before left: a copy of the text that replays them stays equal to the document |
| `inverse` | object with `operations` | The transaction that undoes it, all splices |
| `diagnostics` | array of [diagnostics](#a-diagnostic) | The diagnostics of the document as it is now |
| `patch` | array of [changes](#a-change) or null | What changed in the plan since the last plan that compiled, or `null` while the document has an error |

### Refused

| Key | Type | Meaning |
|---|---|---|
| `operation` | integer | The position of the operation refused, from 1, or 0 for the result as a whole |
| `message` | string | What went wrong, such as "`views/v/appearances` has no item `pod`." |
| `problems` | array of strings | The messages of the errors of the parse, when the result could not be read |

### A change

Each change replaces one whole part of the plan, found by its identifier, in the form of
[the plan](plan.md). `change` says which.

| `change` | Other keys | Replaces |
|---|---|---|
| `plan` | `plan` | The whole plan, with its version and every table: sent when there was no plan, when a view or a story was added, removed or moved, or when the repositories, the evidence or the `assets` changed, as when a drawing is placed for the first time |
| `document` | `document` | The document's own part |
| `model` | `model` | The model |
| `view` | `view` | The view with the same `id` |
| `appearance` | `view`, `appearance` | The appearance with the same `name` in the view `view` |
| `story` | `story` | The story with the same `id` |
| `scene` | `story`, `scene` | The scene with the same `id` in the story `story` |

### The answer of `locate`

| Key | Type | Meaning |
|---|---|---|
| `start` | [place](#a-place) or null | Where the key or the item starts |
| `end` | [place](#a-place) or null | Where it ends |
| `text` | string or null | Its text as the value of a transaction writes it, which a copy pastes: the text between `start` and `end` in a document of YAML, and the same part on one line of YAML in a document of XML; `null` when the path names nothing |

### The answer of `pathAt`

| Key | Type | Meaning |
|---|---|---|
| `path` | string or null | The path, or `null` outside every key |

### The answer of `describe`

| Key | Type | Meaning |
|---|---|---|
| `description` | [a description](#a-description) or null | What the part may hold, or `null` when the path names no part |

### The answer of `assetSets`

| Key | Type | Meaning |
|---|---|---|
| `sets` | list of [an offered set](#an-offered-set) | Every official set, in the order the compiler holds them |

### The answer of `assetImports`

| Key | Type | Meaning |
|---|---|---|
| `sets` | list of a set import | Every official set, in the order of `assetSets`, each with `name`, `alias` and `imported` as [an offered set](#an-offered-set) has them |

### An offered set

| Key | Type | Meaning |
|---|---|---|
| `name` | string | The name an import writes, such as `lonely-chart/shapes` |
| `version` | string | The version the compiler holds, which a new import asks for |
| `alias` | string | The name the document imports it under, otherwise the last part of `name` |
| `imported` | boolean | True when the open document imports it |
| `loaded` | boolean | True when the compiler holds its drawings; false for a set whose bundle was not given |
| `assets` | list of [an offered asset](#an-offered-asset) | Its drawings, in the order of its manifest; none while it is not loaded |

### The answer of `provideSet`

| Key | Type | Meaning |
|---|---|---|
| `provided` | string or null | The name of the set the compiler now holds |
| `refused` | string or null | Why the bundle was refused, in words for a person |

### The answer of `missingSets`

The export `lcl_missing` answers `{"sets": [...]}`, the names of the sets; `missingSets`
gives the list.

### A bundle of an asset set

The JSON that gives the compiler a set: what `lonely-chart serve` answers at
`/<token>/studio/sets/<folder>.json`, what `lcl::assets::bundle` writes, and, as objects, what
an editable offline file carries under `sets`.

| Key | Type | Meaning |
|---|---|---|
| `files` | object | Each SVG file of the set, by its name, such as `"cylinder.svg": "<svg …>"` |
| `manifest` | string | The text of its manifest, `manifest.xml` ([the manifest of an asset set](asset-manifest.md)); `serve` leaves out the comments and the attributes `sha256`, `source`, `author` and `xsi:schemaLocation`, which only `make assets` and an editor read. The module also reads a `manifest.yaml`, the form of a set written before [decision record 45](../architecture/decisions/0045-the-manifest-of-an-asset-set-is-xml-checked-by-an-xsd-of-its-own.md), so a bundle written then still works |
| `set` | string | Its name, such as `lonely-chart/shapes` |
| `version` | string | Its version, which must be the one the compiler knows |

### An offered asset

| Key | Type | Meaning |
|---|---|---|
| `id` | string | Its identifier; a document writes `<alias>.<id>` |
| `title` | string | What it shows |
| `tags` | list of strings | The words a search finds it by |
| `license` | string | Its SPDX license |
| `attribution` | string or null | The text a story that shows it must show |
| `mark` | object or null | For the mark of a product, `owner`, null for a logo of `lonely-chart/logos`, `color` and `guidelines`, as in [an asset of the plan](plan.md#an-asset), named `OfferedMark` in the types; null for a drawing in the theme's color. The drawer draws a mark in its `color` |
| `drawing` | object | `view_box`, `stroke_width` and `paths`, each `d`, `filled` and `stroked`, and in a set that keeps its owners' colors `fill`, `stroke`, `fill_opacity`, `stroke_opacity`, `stroke_width` and `even_odd`, null when absent: the form of [an asset of the plan](plan.md#an-asset), named `OfferedDrawing` and `OfferedPath` in the types so that they do not clash with the plan's |

### A description

| Key | Type | Meaning |
|---|---|---|
| `part` | string | The name of the part, as a message says it: `entity`, `appearance`, `group`, `scene`, or the name of an action, `move` |
| `path` | string | The path, as it was asked for |
| `spelling` | `"xml"` or `"yaml"` | The spelling of the document, in which every `value` and `example` is written and a `written` value is read |
| `keys` | list of [a key](#a-key) | Every key the part allows, in the order of the canonical form |

### A key

| Key | Type | Meaning |
|---|---|---|
| `name` | string | The key, as it is written, such as `stroke-width` |
| `kind` | string | The type of its value in one word: `text`, `identifier`, `name`, `reference`, `qualified`, `version`, `number`, `length`, `duration`, `angle`, `color`, `boolean`, `path`, `expression`, `number-or-expression`, `point`, `points`, `bends`, `size`, `region`, `range`, `choice`, `targets`, `list`, `object`, `action`, `extensions`, `repository-path`, `revision`, `lines`, `operation`, `url`, `symbol` or `test-names` |
| `choices` | list of strings | The words a `choice` takes, such as `rectangle`, `ellipse`, `diamond`, `text` and `line` for `shape`; empty for any other kind |
| `required` | boolean | Whether the part needs it |
| `basic` | boolean | Whether it is one of the few keys that matter first; every key of an action is |
| `value` | string or null | Its value as the document writes it: in YAML `[200, 120]` or `{id: app, title: App}`; in XML the text of its attribute, `200, 120`, or the element as it is written for a part. `null` when the part does not have it |
| `example` | string or null | A value of its type in the document's spelling, for the help of a field: `[760, 490]` in YAML and `760, 490` in XML for a point, `"#1f6feb"` and `#1f6feb` for a color, `400ms` for a duration. `null` for a type that has no value of one line, such as a text, a part or a list of parts |
| `items` | list of [an item](#an-item), or null | The items of a list of parts, such as `actions`, `choices`, `appearances` or `entities`, in the order written; empty when the list is not written. `null` for any other key |

### An item

| Key | Type | Meaning |
|---|---|---|
| `path` | string | The path of the item, which `move` and `remove` take: `stories/main/scenes/one/choices/#1` |
| `fields` | string | The path whose description gives its fields: the item's path, or for an action the path with its name, `stories/main/scenes/one/actions/#2/move` |
| `part` | string | The name of its part, `choice` or `appearance`, or of its action, `move` |
| `name` | string or null | What names it, in the document's spelling: its `id`, `entity`, `relation`, `name`, `label` or `title`; for an action, its target or the value of its first field, `message` or `1s`. `null` when nothing names it, as for `together` |
| `value` | string | The item as the document writes it, from its first column: `<choice label="Again" scene="one"/>`, or `- {label: Again, scene: one}` in YAML. An `add` of it as a `written` value copies it |

### A related place

| Key | Type | Meaning |
|---|---|---|
| `message` | string | Why it is related, such as "The entity `bank` is here." |
| `start` | [place](#a-place) | Where it starts |
| `end` | [place](#a-place) | Where it ends |

### A place

| Key | Type | Meaning |
|---|---|---|
| `offset` | integer | The offset in bytes of UTF-8, as the compiler counts |
| `index` | integer | The offset in units of UTF-16, as a JavaScript string counts: `source.slice(start.index, end.index)` is the text |
| `line` | integer | The line, from 1 |
| `column` | integer | The column, from 1, in characters, as an editor shows it |

The three counts differ after a character outside ASCII: `ç` is 2 bytes and 1 unit of
UTF-16, and `🧅` is 4 bytes and 2 units.

## The WebAssembly module

### Building it

```bash
cargo build -p lcl-wasm --target wasm32-unknown-unknown --profile wasm
```

| | |
|---|---|
| **Writes** | `target/wasm32-unknown-unknown/wasm/lcl_wasm.wasm` |
| **Size** | 698,117 bytes on 2026-12-12, with the didactic pass ([the shell of the studio](../verification/2026-12-12-the-shell-of-the-studio.md)); 660,264 when first measured, 218,183 of them with gzip at level 9 and 174,999 with Brotli at level 11 ([the session](../verification/2026-12-12-the-session-of-the-compiler-in-webassembly.md)) |
| **Profile** | `wasm` in the root `Cargo.toml`: the release profile with `opt-level = "s"`, `lto`, one code generation unit, `panic = "abort"` and symbols stripped |
| **Imports** | None |

### The build the studio carries

```bash
node --input-type=module -e "import { buildWasm } from './packages/compiler/scripts/wasm.mjs'; console.log(buildWasm())"
```

| | |
|---|---|
| **Writes** | `target/lcl-wasm/wasm32-unknown-unknown/wasm/lcl_wasm.wasm`, apart from the other builds, so its flags never make cargo build those again |
| **Differs from the build above** | The folders of the toolchain, the cargo registry and the repository are rewritten to `/rust`, `/cargo` and `/lonely-chart` in the messages the module carries, so no folder of the machine is inside, and the same sources give the same bytes on machines of one platform. Across platforms the bytes differ, since cargo hashes the `host:` line of `rustc -vV` into the names of the symbols ([the note](../verification/2026-12-12-the-module-across-platforms.md)); 1,120,598 bytes on 2026-12-12, with no drawing of a set ([the note](../verification/2026-12-12-asset-sets-loaded-on-demand.md)) |
| **Run by** | `pnpm studio`, `pnpm studio:check` and the tests of `@lonely-chart/compiler`, which build the module before they run |

### The exports

The module and JavaScript share two buffers that the module owns. `createCompiler` uses
these exports; a page calls them only to load the module without the package.

| Export | Signature | What it does |
|---|---|---|
| `memory` | `WebAssembly.Memory` | The module's memory, in which both buffers lie |
| `lcl_input` | `(length) → address` | Makes room for `length` bytes of input and gives where to write them. Growing the memory may replace `memory.buffer`, so read the buffer after this call |
| `lcl_compile` | `(source, files, texts) → length` | Compiles the first `source` bytes of the input, with the next `files` bytes as the paths of the folder, one a line, and the next `texts` bytes as the texts of some files, a JSON object from a path to its text, and gives the length of the answer. Texts that are not such an object give no text |
| `lcl_format` | `(source) → length` | Formats the first `source` bytes of the input, and gives the length of the answer |
| `lcl_open` | `(source, files, texts) → length` | Opens the first `source` bytes of the input for editing, with the next `files` bytes as the paths of the folder and the next `texts` bytes as the texts of some files, and gives the length of the answer of `compile` |
| `lcl_apply` | `(length) → length` | Applies the transaction in the first `length` bytes of the input, as JSON, to the open document |
| `lcl_locate` | `(length) → length` | Answers where the path in the first `length` bytes of the input is written |
| `lcl_path_at` | `(index) → length` | Answers the path at `index`, in units of UTF-16 |
| `lcl_describe` | `(length) → length` | Answers what the part at the path in the first `length` bytes of the input may hold |
| `lcl_asset_sets` | `() → length` | Answers every official asset set, with what the open document imports, or with nothing imported when no document is open |
| `lcl_asset_imports` | `() → length` | Answers what the open document imports of each official set, or nothing imported when no document is open |
| `lcl_provide` | `(length) → length` | Gives the compiler the bundle in the first `length` bytes of the input, and answers [`provideSet`](#the-answer-of-provideset) |
| `lcl_missing` | `(length) → length` | Answers the sets the document in the first `length` bytes of the input imports that the compiler lacks |
| `lcl_refresh` | `() → length` | Compiles the open document again and answers as `apply` does |
| `lcl_source` | `() → length` | Writes the text of the open document as the answer |
| `lcl_output` | `() → address` | Where the answer of the last call starts: JSON in UTF-8 of the given length |

Lengths and addresses are counted in bytes. A length larger than the input is cut to the
input, and bytes that are not UTF-8 are read with the replacement character, so no call
reads outside the module's own buffers.

## `crates/lcl-wasm`

The Rust side, for a native program or a test that wants the browser's answer.

| Function | What it gives |
|---|---|
| `lcl_wasm::compile(source: &str, files: &[&str]) -> String` | The answer of `compile` as JSON, with the files of a list |
| `lcl_wasm::compile_with(source: &str, files: &[&str], texts: &[(&str, &str)]) -> String` | The same, with the texts of some files as pairs of a path and its text |
| `lcl_wasm::compile_in(source: &str, package: &dyn lcl::resolution::Package) -> String` | The same with any package, such as `lcl::resolution::Folder` for a folder on disk |
| `lcl_wasm::format(source: &str) -> String` | The answer of `format` as JSON |
| `lcl_wasm::compiler_schema() -> String` | The JSON Schema of the answers, the content of `packages/contracts/compiler.schema.json` |
| `lcl_wasm::Editing::open(source: &str, files: &[&str]) -> (Editing, String)` | A session and the answer of `compile` |
| `lcl_wasm::Editing::open_with(source: &str, files: &[&str], texts: &[(&str, &str)]) -> (Editing, String)` | The same, with the texts of some files, kept for every transaction |
| `Editing::apply(&mut self, input: &str) -> String` | The answer of `apply`, from a transaction in JSON |
| `Editing::locate(&self, path: &str) -> String` | The answer of `locate` |
| `Editing::path_at(&self, index: usize) -> String` | The answer of `pathAt` |
| `Editing::describe(&self, path: &str) -> String` | The answer of `describe` |
| `Editing::asset_sets(&self) -> String` | The answer of `assetSets` for the open document |
| `lcl_wasm::asset_sets(source: &str) -> String` | The answer of `assetSets` for a document's text, which may be empty |
| `Editing::asset_imports(&self) -> String` | The answer of `assetImports` for the open document |
| `lcl_wasm::asset_imports(source: &str) -> String` | The answer of `assetImports` for a document's text |
| `Editing::refresh(&mut self) -> String` | The answer of `refresh` |
| `lcl_wasm::provide_set(bundle: &str) -> String` | The answer of `provideSet` |
| `lcl_wasm::missing_sets(source: &str) -> String` | The answer of `lcl_missing` for a document's text |

A native build holds every set, so `missing_sets` answers none and `provide_set` keeps what it
already holds. `lcl::assets::hide_compiled(true)` makes a test on one thread see what the
module sees before a page gives it a set.
| `Editing::source(&self) -> &str` | The text of the open document |

`describe` rests on `lcl::schema::describe`, which reads the schema of the language, the
same data that validates a document, and the mark `basic` of each key.

The session rests on `lcl::transaction::Session` and `lcl::transaction::apply_with`, whose
`Options` choose units of UTF-16 and accept a text that does not parse; their documentation
in the crate has examples that `cargo test` runs.

```rust
let answer: serde_json::Value =
    serde_json::from_str(&lcl_wasm::compile("lcl: 1.0\ndocument:\n  id: x\n  title: A story\n", &[]))?;
assert_eq!(answer["diagnostics"], serde_json::json!([]));
assert_eq!(answer["plan"]["document"]["title"], "A story");
# Ok::<(), serde_json::Error>(())
```

This example is the one at the top of the crate's documentation, which `cargo test` runs.
After a change to the answers, write the schema again with
`LCL_WRITE_SCHEMA=1 cargo test -p lcl-wasm --test schema` and the TypeScript types with
`pnpm contracts`.

## History

| Date | What changed |
|---|---|
| 2026-12-14 | A connector is offered `via`, `from-side` and `to-side`, the type `bends`, and a box is not. |
| 2026-12-14 | The shapes `describe` offers include `diamond`, and the others of an appearance `points`. |
| 2026-12-14 | `assetCatalog`, `assetDrawings` and `assetImports`, with the export `lcl_asset_imports`; the sets with their drawings are read from the module once until a set is given ([the note](../verification/2026-12-14-the-asset-drawer-without-its-megabytes.md)). |
| 2026-12-13 | The basic keys of a box add `text-align` and `vertical-align`, after `text`. |
| 2026-12-13 | `describe` gives a connector its own part, `connector`, with the keys of its style first. |
| 2026-12-13 | An offered path carries the colors of a drawing that keeps its owners' colors ([decision record 46](../architecture/decisions/0046-the-icons-of-the-clouds-and-the-logos-in-color-keep-their-owners-colors.md)). |
| 2026-12-13 | The `manifest` of a bundle is XML, and one of YAML is still read; `@lonely-chart/compiler/folder` reads `manifest.xml` or `manifest.yaml`, refuses a folder with both, and gives `versionOf` ([decision record 45](../architecture/decisions/0045-the-manifest-of-an-asset-set-is-xml-checked-by-an-xsd-of-its-own.md)). |
| 2026-12-13 | `describe` gives a key that holds parts from its first column, with its `items`; a `written` value sets a list of parts as its element and adds an item; an edit of XML rewrites only its element; an action written short over several lines takes a key ([the note](../verification/2026-12-13-the-inspector-edits-lists-of-parts.md)). |
| 2026-12-13 | `describe` gives each value in the document's own spelling, with `spelling` and `example`, and describes an action under its name; a `written` value takes the same text back ([the note](../verification/2026-12-13-the-inspector-in-the-spelling-of-the-document.md)). |
| 2026-12-12 | The `owner` of an offered mark is null for a logo of `lonely-chart/logos` ([decision record 44](../architecture/decisions/0044-the-logos-of-products-are-held-as-trademarks-outside-the-projects-licenses.md)). |
| 2026-12-12 | The module holds no drawing of an asset set: `createCompiler` takes `sets`, with `provideSet`, `missingSets`, `refresh`, their answers, a bundle of an asset set, `loaded` on an offered set, the exports `lcl_provide`, `lcl_missing` and `lcl_refresh`, and `@lonely-chart/compiler/folder` ([decision record 42](../architecture/decisions/0042-asset-sets-reach-the-browser-as-bundles-loaded-on-demand.md)). |
| 2026-12-12 | `compile`, `format` and the session read a document in XML or in YAML, by its first character, and the answer of `locate` gives `text` ([decision record 39](../architecture/decisions/0039-xml-is-the-primary-syntax-of-lcl-and-its-xsd-the-normative-contract.md)). |
| 2026-12-12 | An offered asset gives the `mark` of a product, with its owner and color ([decision record 38](../architecture/decisions/0038-a-product-mark-is-drawn-as-its-owner-draws-it.md)). |
| 2026-12-12 | `add` writes an item added to an empty `[]` as a block list, and a pair added inside brackets in braces, where both were refused as a text that does not parse ([the note](../verification/2026-12-12-add-a-box-and-a-scene.md)). |
| 2026-12-12 | `assetSets`, its answer and the export `lcl_asset_sets`; a patch sends the whole plan, with its repositories, evidence and assets, when one of these tables changes ([the note](../verification/2026-12-12-the-asset-drawer.md)). |
| 2026-12-12 | `Compiler.describe`, its answer, `lcl_describe`, `Editing::describe` and the basic keys of every part ([design 10](../architecture/designs/10-the-studio.md), step 8). |
| 2026-12-12 | The module is the same bytes on one platform only, not on any machine ([the note](../verification/2026-12-12-the-module-across-platforms.md)). |
| 2026-12-12 | `texts` of `compile` and `open`, the third length of `lcl_compile` and `lcl_open`, `compile_with` and `Editing::open_with`, for Mermaid views ([design 23](../architecture/designs/23-mermaid-views.md)). |
| 2026-12-12 | The build the studio carries, with the paths of the machine rewritten, and the size of the module today ([the note](../verification/2026-12-12-the-shell-of-the-studio.md)). |
| 2026-12-12 | The session: `open`, `apply`, `locate`, `pathAt` and `source`, their answers and exports, the `path` of a diagnostic, and the module's new size ([the session](../verification/2026-12-12-the-session-of-the-compiler-in-webassembly.md)). |
| 2026-12-11 | The compiler's "stage" is called "pass", as decided with the owner's delegation, so that "stage" names only the stage of a timeline ([the brief](../project/briefs/2026-12-11-the-owner-delegates-the-pending-decisions.md)). |
| 2026-12-11 | First written, with `crates/lcl-wasm` and `@lonely-chart/compiler` ([the compiler in the browser](../verification/2026-12-11-the-compiler-in-the-browser.md)). |
