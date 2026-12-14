---
title: "Compile in the browser"
type: guide
area: language
date: 2026-12-11
summary: "Build the compiler's WebAssembly module, load it with @lonely-chart/compiler, compile and format a document, and keep one open to edit it with transactions."
---

# Compile in the browser

`@lonely-chart/compiler` runs the compiler of LCL in a page, with no server: the same Rust
code as `lonely-chart validate` and `build`, built into WebAssembly. This page builds the
module, loads it, compiles a draft with a mistake, reads the diagnostic and its place, gets
the plan once the mistake is fixed, then keeps a document open and edits it as a studio
does. It is for someone who writes a page or a tool that checks or edits LCL as a person
types; the studio is the first ([Open a document in the studio](../studio/open-a-document-in-the-studio.md)).

## What it does

The package gives two functions that answer once, and a session. `compile` takes the text of a document and the files of
its folder, and gives every diagnostic and, when none is an error, the plan, exactly as
[`lonely-chart build`](build-a-plan.md) writes it. `format` gives the document in
[the canonical form](format-a-document.md), or the errors of the parse that prevent it.
`open` keeps a document in the module, and `apply`, `locate`, `pathAt` and `describe` edit
it, answer where things are written and say what a part may hold, without parsing the whole
text from JavaScript again.

A browser has no folder to look in, so the page says which files the document's folder
holds, as paths relative to the document such as `diagrams/payment.mmd`. A path the
document names that is not in the list gives `LCL-R004`, as a missing file does on disk.
A Mermaid view draws its file, so the page also gives the text of each Mermaid file, by its
path; without it the view is drawn as a note, with the warning `LCL-R042`
([Draw a view from a Mermaid file](draw-a-view-from-a-mermaid-file.md)). The studio gets
those texts from `serve` with the document
([Commands, `serve`](../../reference/commands.md#serve)).

## How it works

```mermaid
flowchart LR
    crate["crate lcl<br/>unchanged"] -- "cargo build<br/>--target wasm32" --> wasm["lcl_wasm.wasm"]
    wasm -- "bytes" --> pkg["@lonely-chart/compiler<br/>createCompiler"]
    page["your page"] -- "source, file paths<br/>and Mermaid texts" --> pkg
    pkg -- "diagnostics and plan" --> page
```

The diagram shows where each part comes from. `crates/lcl-wasm` builds the crate `lcl` into
the module `lcl_wasm.wasm`; the page fetches its bytes and gives them to `createCompiler`,
which calls the module and turns its JSON answers into objects. The module imports nothing,
so no other file is needed beside it.
[The compiler](../../architecture/compiler.md#how-it-runs-in-the-browser) explains the
boundary between the module and JavaScript.

## Build the module

From the root of the repository:

```bash
cargo build -p lcl-wasm --target wasm32-unknown-unknown --profile wasm
```

The module is `target/wasm32-unknown-unknown/wasm/lcl_wasm.wasm`, 660,264 bytes, or
218,183 with gzip. The profile `wasm` optimizes for size. The target comes with the
toolchain of `rust-toolchain.toml`; if `cargo` says the target is not installed, run
`rustup target add wasm32-unknown-unknown`.

The module the studio carries is built by `packages/compiler/scripts/wasm.mjs`, which `pnpm
studio` and the tests of the compiler run: the same build into `target/lcl-wasm/`, with the
folders of the toolchain, the registry and the repository rewritten in the messages the module
carries, so the same sources give the same bytes on any machine and no folder of the machine
that built it is inside ([the note](../../verification/2026-12-12-the-shell-of-the-studio.md)).

## Compile a document

The draft below names `validaton` where it means `validation`, and its view reads a Mermaid
file from its folder:

```yaml
lcl: 1.0
document: {id: payment-flow, title: How a payment moves, language: en}

model:
  entities:
    - {id: request, title: Payment request}
    - {id: validation, title: Validate payment}

views:
  - id: flow
    kind: mermaid
    source: diagrams/payment.mmd
    appearances:
      - {entity: request, node: request}
      - {entity: validaton, node: validation}
```

This program loads the module, compiles the draft with the one file of its folder and its
text, prints each diagnostic with the text it points at, then compiles the corrected draft,
the same draft without the file's text, and with no list of files. It is TypeScript that
Node 26 runs as it is; in a page, the bytes and the texts come from `fetch` or from the
files a person picked, instead of `readFileSync`.

```ts
import { readFileSync } from "node:fs";
import { createCompiler } from "@lonely-chart/compiler";

const compiler = await createCompiler(readFileSync("lcl_wasm.wasm"));
const source = readFileSync("draft.lcl", "utf8");
const files = ["diagrams/payment.mmd"];
const texts = { "diagrams/payment.mmd": readFileSync("diagrams/payment.mmd", "utf8") };

const { diagnostics, plan } = compiler.compile(source, files, texts);
for (const d of diagnostics) {
  console.log(`${d.severity} ${d.code} at ${d.start.line}:${d.start.column}: ${d.message}`);
  console.log(`  the text: ${JSON.stringify(source.slice(d.start.index, d.end.index))}, the fix: ${d.fix}`);
}
console.log("plan:", plan === null ? "none" : plan.document.title);

const fixed = source.replace("validaton", "validation");
const second = compiler.compile(fixed, files, texts);
console.log("after the fix:", second.diagnostics.length, "diagnostics, plan:", second.plan?.document.title);
console.log("parts:", second.plan?.views[0]?.appearances.map((a) => a.part?.address));

const unread = compiler.compile(fixed, files);
console.log("without the text:", unread.diagnostics.map((d) => `${d.code} ${d.message}`));

const unlisted = compiler.compile(fixed, []);
console.log("without the list:", unlisted.diagnostics.map((d) => `${d.code} ${d.message}`));
```

It prints, from a run on 2026-12-12:

```text
error LCL-R001 at 15:18: Nothing in this document is named `validaton`. Did you mean `validation`?
  the text: "validaton", the fix: validation
plan: none
after the fix: 0 diagnostics, plan: How a payment moves
parts: [
  'request',
  'validation',
  'ledger',
  'request>validation',
  'validation>ledger'
]
without the text: [
  'LCL-R042 The Mermaid file `diagrams/payment.mmd` was not read here: this compiler was given its path and not its text, so the view is drawn as a note and its `node` and `edge` are not checked. `lonely-chart validate` reads it.'
]
without the list: [
  "LCL-R004 The package has no file `diagrams/payment.mmd`. Check the path, which is relative to the document's folder."
]
```

Read it this way:

*   **A diagnostic is the one `lonely-chart validate` prints**, with the same code, message
    and place. [Diagnostics](../../reference/diagnostics.md) explains each code.
*   **`start.index` and `end.index` slice the JavaScript string.** They count units of
    UTF-16, as a string does, so `source.slice(d.start.index, d.end.index)` is the text the
    diagnostic is about even after an accent or an emoji. `offset` counts bytes, as the
    compiler does; use `line` and `column` to show the place to a person.
*   **`fix` is the text that replaces the part from `start` to `end`**, given only when the
    repair is certain. Here it is the one identifier that is close to the mistake.
*   **`plan` is `null` while a diagnostic is an error**, and the plan of
    [the plan reference](../../reference/plan.md) otherwise.
*   **Every part of the Mermaid file is an appearance of the plan**, the ledger and both
    edges too, though the draft names two nodes: the parts it does not name are the
    backdrop.
*   **A Mermaid file needs its text.** Without it the plan holds a note in place of the
    drawing, with `LCL-R042`, so a page can show a plan while it reads the file.
*   **A file the document names must be in the list.** Without it the same document gives
    `LCL-R004`.

## Format a document

```ts
console.log(JSON.stringify(compiler.format("lcl:   1.0\ndocument: {id: x,   title: y}\n")));
```

```text
{"text":"lcl: 1.0\ndocument: {id: x, title: y}\n","diagnostics":[]}
```

`text` is the canonical form, the bytes `lonely-chart fmt` would write. When the parser
refuses the document, `text` is `null` and `diagnostics` holds the errors that stop it, such
as `LCL-P008` for a tab in the indentation.

## Edit an open document

A studio does not send the whole text on every key press. It opens the document once and
sends each change as a transaction of [design 5](../../architecture/designs/05-transactions.md):
an edit by path from a canvas or an inspector, or a splice of text from a code editor. This
program opens a small document, renames an entity by its path, finds where the title is
written, types half a word, tries an edit by path while the text does not parse, and undoes
both:

```ts
const source = "lcl: 1.0\ndocument: {id: layers, title: Camadas 🧅}\nmodel:\n  entities:\n    - {id: app, title: Application}\n";
compiler.open(source);

const renamed = compiler.apply({ operations: [{ op: "set", path: "model/entities/app/title", value: { text: "Aplicação" } }] });
console.log("splices:", JSON.stringify(renamed.applied?.splices));
console.log("patch:", renamed.applied?.patch?.map((change) => change.change));

const title = compiler.locate("model/entities/app/title");
console.log("located:", JSON.stringify(compiler.source().slice(title.start?.index, title.end?.index)));
console.log("path at the onion:", compiler.pathAt(compiler.source().indexOf("🧅")).path);

const end = compiler.source().length;
const typing = compiler.apply({ acceptUnparsed: true, operations: [{ op: "splice", start: end, end, text: "view" }] });
console.log("typing:", typing.applied?.diagnostics.map((d) => d.code), "patch:", typing.applied?.patch);
const byPath = compiler.apply({ operations: [{ op: "remove", path: "model/entities/app" }] });
console.log("by path:", byPath.refused?.message);

compiler.apply({ acceptUnparsed: true, operations: typing.applied?.inverse.operations ?? [] });
compiler.apply({ acceptUnparsed: true, operations: renamed.applied?.inverse.operations ?? [] });
console.log("undone:", compiler.source() === source);
```

It prints, from a run on 2026-12-12:

```text
splices: [{"op":"splice","start":93,"end":104,"text":"Aplicação"}]
patch: [ 'model' ]
located: "title: Aplicação"
path at the onion: document/title
typing: [ 'LCL-P016' ] patch: null
by path: The document does not parse, so nothing can be found by its path. Correct the text first.
undone: true
```

Read it this way:

*   **`splices` say what changed in the text**, in units of UTF-16 after the emoji, so a code
    editor applies them to its own copy and stays equal to the document without receiving
    it again.
*   **`patch` names the parts of the plan that changed**, here the model, so a canvas
    replaces one part instead of drawing everything again.
*   **`locate` and `pathAt` go between a path and the text**: a click on a shape finds its
    line, and the cursor in the text finds what it is on.
*   **Half a word is accepted with `acceptUnparsed`**, with its diagnostic and no patch, and
    an edit by path waits until the text parses again.
*   **`inverse` undoes a transaction**, sent with `acceptUnparsed` because it is made of
    splices.

[The compiler in the browser](../../reference/compiler.md#the-session) lists every key of
these answers.

## Ask what a part may hold

An inspector shows the properties of what is selected without knowing the language by
heart: it asks the module. `describe` takes a path and gives every key the part allows, its
type, whether it is basic, and its value. This program opens a canvas with one box and
prints the basic keys of the box, the others, and the answer for a single value:

```ts
const source = "lcl: 1.0\ndocument: {id: layers, title: Layers}\nmodel:\n  entities:\n    - {id: app, title: Application}\nviews:\n  - id: board\n    kind: canvas\n    appearances:\n      - {entity: app, at: [200, 120], size: [240, 80]}\n";
compiler.open(source);

const app = compiler.describe("views/board/appearances/app").description;
console.log(app?.part, app?.path);
for (const key of app?.keys ?? []) {
  if (key.basic) console.log(" ", key.name.padEnd(6), key.kind.padEnd(7), key.value ?? "-", key.choices.join("|"));
}
console.log("others:", app?.keys.filter((key) => !key.basic).map((key) => key.name).join(", "));
console.log("a single value:", JSON.stringify(compiler.describe("document/title")));
```

It prints, from a run in Node 26 on 2026-12-14:

```text
appearance views/board/appearances/app
  shape  choice  - rectangle|ellipse|diamond|text|line
  at     point   [200, 120]
  size   size    [240, 80]
  text   text    -
  text-align choice  - left|center|right
  vertical-align choice  - top|middle|bottom
  fill   color   -
  stroke color   -
others: entity, relation, id, members, asset, from, to, points, font-size, stroke-width, rotate, connector, line, head, tail
a single value: {"description":null}
```

*   **A value is written as the document writes it.** The same box in XML,
    `<appearance entity="app" at="200, 120" size="240, 80"/>`, gives the text of each
    attribute, and `spelling` says which: from a run on 2026-12-13,
    `["at", "200, 120", "760, 490"]` for the name, the value and the `example` of `at`,
    where YAML gives `[200, 120]` and `[760, 490]`. Send an edit back as
    `{ written: "220, 120" }`, and the compiler reads it as that field takes it
    ([the operations](../../reference/compiler.md#an-operation)).
*   **The box is named by its entity**, `app`, as a transaction names it.
*   **A key the box does not write has the value `null`**, so an inspector shows it empty
    and an edit adds it with an `add` or a `set`.
*   **A `choice` lists its words**, so an inspector offers them in a menu.
*   **A single value has no keys**: describe the part that holds it.
*   [The reference](../../reference/compiler.md#compilerdescribe) lists the basic keys of
    every part.

## When it goes wrong

| What you see | Why | What to do |
|---|---|---|
| `CompileError: WebAssembly.compile(): Compiling or instantiating WebAssembly module violates the following Content Security policy directive` | The page's content security policy does not allow WebAssembly | Add `'wasm-unsafe-eval'` to `script-src`. It allows WebAssembly only, not `eval` of JavaScript |
| `LCL-R042` for a Mermaid view | The text of its file was not given to `compile` or `open`, or the page left it out because it is not UTF-8 | Read the file and pass it in `texts`, by the same path as in `files`; save a file that is not UTF-8 as UTF-8 |
| `LCL-R004` for a file that is in the folder | The path is not in the list given to `compile`, or is written differently | Give every file of the folder, relative to the document, with `/` between folders |
| ``error[E0463]: can't find crate for `core` `` from `cargo build` | The target `wasm32-unknown-unknown` is not installed | `rustup target add wasm32-unknown-unknown` |
| `refused` with "The document does not parse, so nothing can be found by its path" | An edit by path came while the text has an error of the parse | Send splices until the text parses, or undo the typing first |
| `refused` with "The document would not parse after this transaction" | A transaction without `acceptUnparsed`, or with an operation that is not a splice, would leave the text unreadable | Send typing from a code editor with `acceptUnparsed: true`; an edit by path must leave the text readable |
| `refused` with "No document is open. Open one first." | `apply` came before `open` | Call `open` with the document |
| `describe` gives `{"description": null}` for a part that is there | The path names a single value, an action by its place alone, or a record of evidence, or the text does not parse | Name the part that holds the value, such as `document` for `document/title`, or an action under its name, `.../actions/#3/move`; correct the text first |

## Limits

*   **The studio is its one user.** The player plays a plan that the command line wrote;
    the studio compiles the document it opens with this module, in a worker
    ([the shell of the studio](../../architecture/studio.md)).
*   **One module holds one open document.** `open` replaces the one before; a page that
    edits two documents loads two modules.
*   **Each call runs to its end on the thread that calls it.** The 1,000 entities take
    about 8 milliseconds to compile and 4.5 to drag through the session; a studio calls the
    module from a worker ([design 10](../../architecture/designs/10-the-studio.md),
    decision 4).
*   **It was run in Chrome 158 and Node 26 only**, both on the engine V8, not in Firefox,
    Safari or on a phone.
*   **The module is not published.** The package is private to the repository, and the
    module is built from source.

## What was measured

On 2026-12-11, on an Apple M3 Max, in Chrome 158
([the compiler in the browser](../../verification/2026-12-11-the-compiler-in-the-browser.md)):
the module starts in a median of 1.2 to 1.3 milliseconds, compiles the generated document
of 1,000 entities in a median of 8.2 to 8.3 milliseconds with its answer read, and gives
the native answer on all 30 fixtures and the OSI Model. On 2026-12-12, in Node 26
([the session](../../verification/2026-12-12-the-session-of-the-compiler-in-webassembly.md)),
a drag of one appearance at 1,000 entities through the session took a median of 4.5
milliseconds and none of 800 passed 16, and the session gave the native answer at every
step of seven edits and their undo on every fixture; `describe` is part of that rehearsal
since it was added.

## Related pages

*   [The compiler in the browser](../../reference/compiler.md): every function, export and
    key of the answers.
*   [The compiler](../../architecture/compiler.md#how-it-runs-in-the-browser): how the
    module and JavaScript share their buffers, and why places are counted three ways.
*   [Check a document](check-a-document.md): the same diagnostics from the command line.
*   [Decision record 2](../../architecture/decisions/0002-one-compiler-in-rust-for-native-and-browser.md): one compiler in Rust for native and browser.

## History

| Date | What changed |
|---|---|
| 2026-12-14 | The answer of `describe` offers the shape `diamond` and the key `points`, from a run on 2026-12-14. |
| 2026-12-14 | The output of `describe` was run again: a box lists its text align and text position among its basic keys, and `font-size`, `line`, `head` and `tail` among the others ([the note](../../verification/2026-12-14-the-style-panel-and-the-main-menu.md)). |
| 2026-12-13 | `describe` gives a value in the document's spelling, and a `written` value takes it back ([the note](../../verification/2026-12-13-the-inspector-in-the-spelling-of-the-document.md)). |
| 2026-12-12 | `describe` lists `asset` among the other keys of a box ([decision record 35](../../architecture/decisions/0035-a-document-places-an-asset-of-an-imported-set.md)). |
| 2026-12-12 | `describe` gives the keys a part may hold, their types, which are basic and their values, for the inspector ([design 10](../../architecture/designs/10-the-studio.md)). |
| 2026-12-12 | The studio gets the texts of Mermaid files from `serve` ([the note](../../verification/2026-12-12-mermaid-views-in-the-studio.md)). |
| 2026-12-12 | `compile` and `open` take the texts of Mermaid files, and a view without its text gives `LCL-R042` ([design 23](../../architecture/designs/23-mermaid-views.md)). |
| 2026-12-12 | The module the studio carries is built with the paths of the machine rewritten, and the studio is its first user ([the note](../../verification/2026-12-12-the-shell-of-the-studio.md)). |
| 2026-12-12 | The session: open a document, edit it by path and by splice, locate a path, find the path at a place, undo ([the session](../../verification/2026-12-12-the-session-of-the-compiler-in-webassembly.md)). |
| 2026-12-11 | First written, with the compiler built for the browser ([the compiler in the browser](../../verification/2026-12-11-the-compiler-in-the-browser.md)). |
