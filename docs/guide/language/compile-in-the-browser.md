---
title: "Compile in the browser"
type: guide
area: language
date: 2026-12-11
summary: "Build the compiler's WebAssembly module, load it with @lonely-chart/compiler, and compile and format a document in a page with the native answer."
---

# Compile in the browser

`@lonely-chart/compiler` runs the compiler of LCL in a page, with no server: the same Rust
code as `lonely-chart validate` and `build`, built into WebAssembly. This page builds the
module, loads it, compiles a draft with a mistake, reads the diagnostic and its place, and
gets the plan once the mistake is fixed. It is for someone who writes a page or a tool that
checks LCL as a person types; the studio will be the first.

## What it does

The package gives two functions. `compile` takes the text of a document and the files of
its folder, and gives every diagnostic and, when none is an error, the plan, exactly as
[`lonely-chart build`](build-a-plan.md) writes it. `format` gives the document in
[the canonical form](format-a-document.md), or the errors of the parse that prevent it.

A browser has no folder to look in, so the page says which files the document's folder
holds, as paths relative to the document such as `diagrams/payment.mmd`. A path the
document names that is not in the list gives `LCL-R004`, as a missing file does on disk.

## How it works

```mermaid
flowchart LR
    crate["crate lcl<br/>unchanged"] -- "cargo build<br/>--target wasm32" --> wasm["lcl_wasm.wasm"]
    wasm -- "bytes" --> pkg["@lonely-chart/compiler<br/>createCompiler"]
    page["your page"] -- "source and file paths" --> pkg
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

The module is `target/wasm32-unknown-unknown/wasm/lcl_wasm.wasm`, 350,354 bytes, or
129,514 with gzip. The profile `wasm` optimizes for size. The target comes with the
toolchain of `rust-toolchain.toml`; if `cargo` says the target is not installed, run
`rustup target add wasm32-unknown-unknown`.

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

This program loads the module, compiles the draft with the one file of its folder, prints
each diagnostic with the text it points at, then compiles the corrected draft, and the same
draft with no list of files. It is TypeScript that Node 26 runs as it is; in a page, the
bytes come from `fetch` instead of `readFileSync`.

```ts
import { readFileSync } from "node:fs";
import { createCompiler } from "@lonely-chart/compiler";

const compiler = await createCompiler(readFileSync("lcl_wasm.wasm"));
const source = readFileSync("draft.lcl", "utf8");
const files = ["diagrams/payment.mmd"];

const { diagnostics, plan } = compiler.compile(source, files);
for (const d of diagnostics) {
  console.log(`${d.severity} ${d.code} at ${d.start.line}:${d.start.column}: ${d.message}`);
  console.log(`  the text: ${JSON.stringify(source.slice(d.start.index, d.end.index))}, the fix: ${d.fix}`);
}
console.log("plan:", plan === null ? "none" : plan.document.title);

const fixed = source.replace("validaton", "validation");
const second = compiler.compile(fixed, files);
console.log("after the fix:", second.diagnostics.length, "diagnostics, plan:", second.plan?.document.title);

const unlisted = compiler.compile(fixed, []);
console.log("without the list:", unlisted.diagnostics.map((d) => `${d.code} ${d.message}`));
```

It prints, from a run on 2026-12-11:

```text
error LCL-R001 at 15:18: Nothing in this document is named `validaton`. Did you mean `validation`?
  the text: "validaton", the fix: validation
plan: none
after the fix: 0 diagnostics, plan: How a payment moves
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

## When it goes wrong

| What you see | Why | What to do |
|---|---|---|
| `CompileError: WebAssembly.compile(): Compiling or instantiating WebAssembly module violates the following Content Security policy directive` | The page's content security policy does not allow WebAssembly | Add `'wasm-unsafe-eval'` to `script-src`. It allows WebAssembly only, not `eval` of JavaScript |
| `LCL-R004` for a file that is in the folder | The path is not in the list given to `compile`, or is written differently | Give every file of the folder, relative to the document, with `/` between folders |
| ``error[E0463]: can't find crate for `core` `` from `cargo build` | The target `wasm32-unknown-unknown` is not installed | `rustup target add wasm32-unknown-unknown` |

## Limits

*   **Nothing in the product uses it yet.** The player plays a plan that the command line
    wrote, and the studio is not built ([the roadmap](../../project/roadmap.md)).
*   **Transactions are not exported.** The module compiles and formats; the edits of
    [design 5](../../architecture/designs/05-transactions.md) wait for the studio.
*   **Each call runs to its end on the thread that calls it.** The 1,000 entities take
    about 8 milliseconds; a page that compiles on every key press of a much larger document
    should call it from a worker.
*   **It was run in Chrome 158 and Node 26 only**, both on the engine V8, not in Firefox,
    Safari or on a phone.
*   **The module is not published.** The package is private to the repository, and the
    module is built from source.

## What was measured

On 2026-12-11, on an Apple M3 Max, in Chrome 158
([the compiler in the browser](../../verification/2026-12-11-the-compiler-in-the-browser.md)):
the module starts in a median of 1.2 to 1.3 milliseconds, compiles the generated document
of 1,000 entities in a median of 8.2 to 8.3 milliseconds with its answer read, and gives
the native answer on all 30 fixtures and the OSI Model.

## Related pages

*   [The compiler in the browser](../../reference/compiler.md): every function, export and
    key of the answers.
*   [The compiler](../../architecture/compiler.md#how-it-runs-in-the-browser): how the
    module and JavaScript share their buffers, and why places are counted three ways.
*   [Check a document](check-a-document.md): the same diagnostics from the command line.
*   [Decision record 2](../../architecture/decisions/0002-one-compiler-in-rust-for-native-and-browser.md),
    proposed: one compiler in Rust for native and browser.

## History

| Date | What changed |
|---|---|
| 2026-12-11 | First written, with the compiler built for the browser ([the compiler in the browser](../../verification/2026-12-11-the-compiler-in-the-browser.md)). |
