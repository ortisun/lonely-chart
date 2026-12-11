---
title: "The compiler in the browser"
type: record
area: verification
date: 2026-12-11
---

# The compiler in the browser

**Date:** 2026-12-11.

**What was run:** `crates/lcl-wasm` and `@lonely-chart/compiler` on the branch
`feature/lcl-wasm`, cut from `develop` at `380b229`: the crate `lcl`, unchanged, built for
`wasm32-unknown-unknown` with the profile `wasm`, loaded by the package, in Chrome 158 and in
Node 26.13.1. The same functions ran natively for the expected answers.

**On what:** the 30 fixtures of
[design 3](../architecture/designs/03-the-lcl-subset-of-yaml-and-the-language-fixtures.md)
with the files of their folders, the OSI Model, the generated document of 1,000 entities and
1,000 appearances of the earlier notes (183,935 bytes), and a generated document of 1,000
entities that each carry a key the schema refuses, on an Apple M3 Max with macOS and Rust
1.98.0.

**The result: the browser gives the native answer on all 31 documents, diagnostics, places
and plan included. The module is 129,514 bytes with gzip, starts in a median of 1.2 to 1.3
milliseconds in Chrome, and compiles the 1,000 entities, with the answer written as JSON and
read back into objects, in a median of 8.2 to 8.3 milliseconds, against 5.2 natively.**

**What it does not cover:** Firefox, Safari and phones, whose engines differ from V8.
Transactions, which the module does not export. The memory of the module over a long
session. A worker: every call ran on the page's own thread.

## The figures

Two loads of the page, each running every measure once; the native figures from a release
build of the same functions.

| Measure | Chrome 158, first load | Chrome 158, second load | Native |
|---|---|---|---|
| Documents with the native answer, compile and format | 31 of 31 | 31 of 31 | |
| Start: compile and instantiate from the bytes, median and slowest of 50 | 1.3 ms, 2.2 ms | 1.2 ms, 7.7 ms | |
| Compile the 1,000 entities: first call | 45.6 ms | 8.8 ms | |
| The same, median, 95th percentile and slowest of the next 200 | 8.2, 32.6, 45.6 ms | 8.3, 8.6, 9.1 ms | 5.20 ms median, 6.23 ms slowest |
| Compile the 1,000 errors, 1,000 diagnostics, median and slowest of 50 | 4.7 ms, 6.3 ms | 4.5 ms, 5.0 ms | 3.33 ms, 3.65 ms |
| Format the 1,000 entities, median and slowest of 50 | 15.9 ms, 18.5 ms | 16.2 ms, 16.6 ms | 11.49 ms, 12.34 ms |
| The plan of the 1,000 entities, as JSON | 228,908 characters | | |

| The module | Bytes |
|---|---|
| Uncompressed | 350,354 |
| gzip at level 9 | 129,514 |
| Brotli at level 11 | 106,046 |

The first load's 95th percentile of 32.6 milliseconds comes from its first calls, while the
engine was still compiling the module's code; the second load, with the module in the
browser's cache, has none. `lcl::compile` alone takes a median of 4.69 milliseconds natively
on the 1,000 entities, so the answer, writing the plan and placing the diagnostics, adds
about half a millisecond natively.

The module is larger and slower than in [the WebAssembly spike](2026-12-11-the-webassembly-spike.md)
(99,266 bytes with gzip, 5.1 milliseconds in Node) because the spike returned counts and
lines of text, while the module writes the plan as JSON, places each diagnostic three ways,
and formats, and because the compiler has gained the written plan since.

## How it was done

*   **The equality.** A native example, `cargo run -p lcl-wasm --example native-answers`,
    wrote the answers of `compile_in`, with the document's folder, and of `format` for each
    document. A page built with Vite loaded the module with `createCompiler`, compiled each
    document with the files of its folder as a list, and compared both answers, parsed, with
    the native ones. The test "gives the native answer on every fixture and on the OSI Model"
    of `packages/compiler/test/compiler.test.ts` does the same in Node on every
    `make check`.
*   **The places.** The Rust test `every_place_counts_bytes_units_of_utf16_lines_and_characters`
    compares every place of every fixture's diagnostics with a plain count, and a test of the
    package slices a JavaScript string after `🧅`, `ç` and `ã` with `start.index` and
    `end.index` and finds the mistyped key.
*   **The times.** `performance.now()` around each call in the page, served by a static
    server on `127.0.0.1`. The page was loaded twice; both loads are reported.
*   **The native times.** A scratch program outside the repository that depends on
    `lcl-wasm` by path, built with `--release`, timing the same generated documents.
*   **The policy.** The page served with `default-src 'self'` failed with
    `CompileError: WebAssembly.compile(): Compiling or instantiating WebAssembly module
    violates the following Content Security policy directive`, and with
    `script-src 'self' 'wasm-unsafe-eval'` it ran and matched on all 31 documents.
*   **A correction on the way.** The first build wrapped the plan in `serde_json::RawValue`,
    which parses the whole plan again to check it. Writing the answer around the plan's text
    instead brought the median of the 1,000 entities in Chrome from 9.2 to 8.3 milliseconds
    and the module from 361,756 to 350,354 bytes.

## What it means

*   The browser half of the criterion of milestone 1, "the compiler runs natively and in the
    browser and gives the same output", holds, and a test keeps it.
*   The budget of the player, under 500 kilobytes compressed with the module
    ([the architecture](../architecture/architecture.md#budgets-to-measure)), has room: the
    module is 130 kilobytes with gzip and the player 11 kilobytes.
*   A studio can compile on each pause in typing on the page's thread for documents of this
    size; a much larger document, or compiling on every key, would go to a worker.
*   [Decision record 2](../architecture/decisions/0002-one-compiler-in-rust-for-native-and-browser.md)
    stays proposed; this note is evidence for the owner's review.
