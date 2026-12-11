---
title: "The WebAssembly spike: the compiler in the browser's engine"
type: record
area: verification
date: 2026-12-11
---

# The WebAssembly spike: the compiler in the browser's engine

**Date:** 2026-12-11.

**What was run:** the crate `lcl` at `develop` `3b6dde6`, unchanged, built for
`wasm32-unknown-unknown` behind five raw exports, and measured in Node 26.13.1, whose engine
is V8, the engine of Chrome. A native program wrote the expected output of each fixture and
the generated document of 1,000 entities.

**On what:** the 30 fixtures of
[design 3](../architecture/designs/03-the-lcl-subset-of-yaml-and-the-language-fixtures.md)
and the generated document of 1,000 entities and 1,000 appearances of the earlier notes,
184 kilobytes, on an Apple M3 Max with macOS and Rust 1.98.0.

**The result: the compiler builds for WebAssembly with no change, gives the same diagnostics
as the native build on all 30 fixtures, byte for byte, and fits the budget. The module is
99 kilobytes compressed with gzip, starts in 0.3 milliseconds, and compiles the 1,000
entities, plan included, in a median of 5.1 milliseconds, against 4.1 natively.**

**What it does not cover:** two of the four questions of the spike in
[the roadmap](../project/roadmap.md). The time of a transaction at 1,000 objects waits for
the transactions of build step 7, and the time of 200 bindings a frame waits for the
expressions of build step 9. It was not run in Safari or Firefox, whose engines differ from
V8, nor on a phone. The cost of a binding library such as `wasm-bindgen`, and of passing a
plan to JavaScript, was not measured: the spike returns text and counts.

## The figures

| Measure | Result | Budget |
|---|---|---|
| Module, uncompressed | 233,539 bytes | |
| Module, gzip at level 9 | 99,266 bytes | The whole player under 500 kilobytes compressed ([the architecture](../architecture/architecture.md#budgets-to-measure)) |
| Module, Brotli | 83,246 bytes | |
| Start: compile and instantiate from the bytes, median and slowest of 50 | 0.28 ms, 0.84 ms | |
| Fixtures with the same diagnostics as native, byte for byte | 30 of 30 | All |
| Compile the 1,000 entities with the plan: first run | 8.36 ms | |
| The same, median and slowest of the next 200 runs | 5.10 ms, 6.54 ms | |
| The same, natively, median and slowest of 200 runs | 4.12 ms, 4.76 ms | Under 100 ms natively |
| Memory of the module after the 200 runs | 5,111,808 bytes | |

A first run of the spike reported 42 megabytes of memory, because the export `reserve` gave
memory for each source and nothing gave it back. The export `release` was added, and the
figures above come from the corrected spike, run twice with the same result.

## How it was done

The spike adds no dependency. It is a library of type `cdylib` outside the workspace, so
that its `unsafe` exports do not meet the workspace's rule `unsafe_code = "forbid"`. Its
`Cargo.toml`:

```toml
[package]
name = "lcl-wasm-spike"
version = "0.0.0"
edition = "2024"
publish = false

[lib]
crate-type = ["cdylib"]

[dependencies]
lcl = { path = "<repository>/crates/lcl" }

[profile.release]
opt-level = "s"
lto = true
codegen-units = 1
panic = "abort"
strip = true

[workspace]
```

Its `src/lib.rs`:

```rust
//! The spike: the compiler behind raw WebAssembly exports, with no binding library.
use std::fmt::Write as _;

static mut OUTPUT: Vec<u8> = Vec::new();

/// Reserve `len` bytes for the caller to write a source into.
#[unsafe(no_mangle)]
pub extern "C" fn reserve(len: usize) -> *mut u8 {
    let mut buffer = Vec::<u8>::with_capacity(len);
    let pointer = buffer.as_mut_ptr();
    std::mem::forget(buffer);
    pointer
}

fn source<'a>(pointer: *mut u8, len: usize) -> &'a str {
    let bytes = unsafe { std::slice::from_raw_parts(pointer, len) };
    std::str::from_utf8(bytes).unwrap_or("")
}

fn give(text: String) -> usize {
    unsafe {
        OUTPUT = text.into_bytes();
        #[allow(static_mut_refs)]
        OUTPUT.len()
    }
}

/// Where the output of the last call is.
#[unsafe(no_mangle)]
pub extern "C" fn output() -> *const u8 {
    #[allow(static_mut_refs)]
    unsafe { OUTPUT.as_ptr() }
}

/// Check a source and write each diagnostic as `code start end severity message`, one a line.
#[unsafe(no_mangle)]
pub extern "C" fn check(pointer: *mut u8, len: usize) -> usize {
    let mut out = String::new();
    for d in lcl::check(source(pointer, len)) {
        let _ = writeln!(out, "{} {} {} {} {}", d.code, d.span.start, d.span.end, d.severity.as_str(), d.message);
    }
    give(out)
}

/// Compile a source with its plan, and return the number of steps of the plan.
#[unsafe(no_mangle)]
pub extern "C" fn compile(pointer: *mut u8, len: usize) -> usize {
    let compilation = lcl::compile(source(pointer, len));
    compilation.diagnostics.len() + compilation.plan.map_or(0, |plan| plan.views.iter().map(|v| v.appearances.len()).sum())
}

/// Give back the bytes that `reserve` gave.
#[unsafe(no_mangle)]
pub extern "C" fn release(pointer: *mut u8, len: usize) {
    drop(unsafe { Vec::from_raw_parts(pointer, 0, len) });
}
```

It was built with `cargo build --release --target wasm32-unknown-unknown`, after
`rustup target add wasm32-unknown-unknown`, and measured by this script, run as
`node measure.mjs <module> <outputs>`:

```javascript
// The browser side of the spike, run in Node's V8: size, start, compile time, same output.
import { readFileSync } from "node:fs";
import { gzipSync, brotliCompressSync } from "node:zlib";
import { performance } from "node:perf_hooks";

const [wasmPath, out] = process.argv.slice(2);
const bytes = readFileSync(wasmPath);
console.log(`size: ${bytes.length} bytes, gzip ${gzipSync(bytes, { level: 9 }).length}, brotli ${brotliCompressSync(bytes).length}`);

// Start: compile and instantiate the module, 50 times, each from the bytes.
const starts = [];
let instance;
for (let i = 0; i < 50; i++) {
  const t = performance.now();
  const module = await WebAssembly.compile(bytes);
  instance = await WebAssembly.instantiate(module, {});
  starts.push(performance.now() - t);
}
starts.sort((a, b) => a - b);
console.log(`start: median ${starts[25].toFixed(2)} ms, slowest ${starts[49].toFixed(2)} ms over 50`);

const api = instance.exports;
const encoder = new TextEncoder();
const decoder = new TextDecoder();
const call = (name, text) => {
  const data = encoder.encode(text);
  const at = api.reserve(data.length);
  new Uint8Array(api.memory.buffer, at, data.length).set(data);
  const result = api[name](at, data.length);
  api.release(at, data.length);
  return result;
};
const check = (text) => {
  const len = call("check", text);
  return decoder.decode(new Uint8Array(api.memory.buffer, api.output(), len));
};

// Same output: each fixture's diagnostics, byte for byte.
let same = 0, total = 0;
for (const line of readFileSync(`${out}/fixtures.tsv`, "utf8").trim().split("\n")) {
  const [name, path] = line.split("\t");
  total++;
  const expected = readFileSync(`${out}/native/${name}.txt`, "utf8");
  const actual = check(readFileSync(path, "utf8"));
  if (actual === expected) same++; else console.log(`DIFFERS: ${name}\n${expected}\n---\n${actual}`);
}
console.log(`same output as native: ${same} of ${total} fixtures`);

// Compile time of the 1,000 entities, plan included. The first run warms the code up.
const thousand = readFileSync(`${out}/thousand.lcl`, "utf8");
const first = performance.now(); call("compile", thousand); const cold = performance.now() - first;
const times = [];
for (let i = 0; i < 200; i++) { const t = performance.now(); call("compile", thousand); times.push(performance.now() - t); }
times.sort((a, b) => a - b);
console.log(`compile thousand.lcl: first ${cold.toFixed(2)} ms, median ${times[100].toFixed(2)} ms, slowest ${times[199].toFixed(2)} ms over 200; memory ${api.memory.buffer.byteLength} bytes`);
```

The native program wrote, for each fixture, the line `code start end severity message` of
each diagnostic of `lcl::check`, the file `fixtures.tsv` that lists the fixtures, and the
document of 1,000 entities built as in `crates/lcl/examples/parse_timing.rs`.

## What follows

*   The compiler can run in the browser as it is, which is what
    [decision record 2](../architecture/decisions/0002-one-compiler-in-rust-for-native-and-browser.md)
    needs. The record waits for the owner, and for the two measures this spike could not
    take yet.
*   The browser build of the product needs a boundary with JavaScript. The spike's raw
    exports are thrown away: the boundary is chosen when the player first calls the
    compiler, with its own decision record, and measured again then.
*   The target joins `rust-toolchain.toml`, with a step of `make check` that builds for it,
    when that boundary is built, so that a change that breaks the browser build is caught.
