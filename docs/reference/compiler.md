---
title: "The compiler in the browser"
type: reference
area: reference
date: 2026-12-11
summary: "Every function of @lonely-chart/compiler, every export of the WebAssembly module, every key of its answers, and the Rust functions of crates/lcl-wasm."
---

# The compiler in the browser

This page lists everything a developer can rely on when running the compiler of LCL in a
browser: the functions of the package `@lonely-chart/compiler`, every key of the answers it
gives, the exports of the WebAssembly module, how the module is built, and the Rust functions
of `crates/lcl-wasm`. It is complete for 2026-12-11. A worked example is in
[Compile in the browser](../guide/language/compile-in-the-browser.md), and the reasons for
the design are in [the compiler](../architecture/compiler.md#how-it-runs-in-the-browser).

## How to read an entry

A function is given with its signature in TypeScript or Rust, then what it returns and an
example that a test runs. An answer has a table: the key, the type of its value in JSON, and
what it means. A type such as `string or null` means the key is always present, with `null`
when there is no value.

The JSON Schema of the answers is `packages/contracts/compiler.schema.json`, generated from
the Rust types of `crates/lcl-wasm/src/lib.rs`, and the TypeScript types in
`packages/contracts/src/compiler.ts` are generated from it. A Rust test fails when the
schema differs from the types, and `pnpm contracts:check` fails when the TypeScript types
differ from the schema.

## `@lonely-chart/compiler`

### `createCompiler`

```ts
function createCompiler(module: WebAssembly.Module | BufferSource): Promise<Compiler>;
```

Instantiates the compiler from the bytes of `lcl_wasm.wasm`, or from a module already
compiled, and gives a `Compiler`. The module imports nothing. Each `Compiler` has its own
memory; one is enough for a page.

| | |
|---|---|
| **Requires** | `'wasm-unsafe-eval'` in the `script-src` of the page's content security policy |
| **Fails** | With `WebAssembly.CompileError` when the bytes are not a module or the policy refuses WebAssembly |
| **Since** | 2026-12-11 ([the note](../verification/2026-12-11-the-compiler-in-the-browser.md)) |

```ts
const compiler = await createCompiler(await (await fetch("/lcl_wasm.wasm")).arrayBuffer());
```

### `Compiler.compile`

```ts
compile(source: string, files?: readonly string[]): Compilation;
```

Runs every pass of the compiler on `source` and gives a `Compilation`: `diagnostics`, an
array of [diagnostics](#a-diagnostic), and `plan`, the [plan](plan.md) or `null` when a
diagnostic is an error. `files` lists the paths of the files in the document's folder,
relative to it, with `/` between folders; a path the document names that is not listed gives
`LCL-R004`. Without `files`, the folder is empty.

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

Gives [the answer of `format`](#the-answer-of-format): the document in the canonical form, or
the errors of the parse that prevent it.

```ts
compiler.format("lcl:   1.0\n"); // { text: "lcl: 1.0\n", diagnostics: [] }
```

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
| **Size** | 350,354 bytes; 129,514 with gzip at level 9; 106,046 with Brotli at level 11 |
| **Profile** | `wasm` in the root `Cargo.toml`: the release profile with `opt-level = "s"`, `lto`, one code generation unit, `panic = "abort"` and symbols stripped |
| **Imports** | None |

The tests of `@lonely-chart/compiler` build the module before they run.

### The exports

The module and JavaScript share two buffers that the module owns. `createCompiler` uses
these exports; a page calls them only to load the module without the package.

| Export | Signature | What it does |
|---|---|---|
| `memory` | `WebAssembly.Memory` | The module's memory, in which both buffers lie |
| `lcl_input` | `(length) → address` | Makes room for `length` bytes of input and gives where to write them. Growing the memory may replace `memory.buffer`, so read the buffer after this call |
| `lcl_compile` | `(source, files) → length` | Compiles the first `source` bytes of the input, with the next `files` bytes as the paths of the folder, one a line, and gives the length of the answer |
| `lcl_format` | `(source) → length` | Formats the first `source` bytes of the input, and gives the length of the answer |
| `lcl_output` | `() → address` | Where the answer of the last call starts: JSON in UTF-8 of the given length |

Lengths and addresses are counted in bytes. A length larger than the input is cut to the
input, and bytes that are not UTF-8 are read with the replacement character, so no call
reads outside the module's own buffers.

## `crates/lcl-wasm`

The Rust side, for a native program or a test that wants the browser's answer.

| Function | What it gives |
|---|---|
| `lcl_wasm::compile(source: &str, files: &[&str]) -> String` | The answer of `compile` as JSON, with the files of a list |
| `lcl_wasm::compile_in(source: &str, package: &dyn lcl::resolution::Package) -> String` | The same with any package, such as `lcl::resolution::Folder` for a folder on disk |
| `lcl_wasm::format(source: &str) -> String` | The answer of `format` as JSON |
| `lcl_wasm::compiler_schema() -> String` | The JSON Schema of the answers, the content of `packages/contracts/compiler.schema.json` |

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
| 2026-12-11 | The compiler's "stage" is called "pass", as decided with the owner's delegation, so that "stage" names only the stage of a timeline ([the brief](../project/briefs/2026-12-11-the-owner-delegates-the-pending-decisions.md)). |
| 2026-12-11 | First written, with `crates/lcl-wasm` and `@lonely-chart/compiler` ([the compiler in the browser](../verification/2026-12-11-the-compiler-in-the-browser.md)). |
