---
title: "The compiler's module across platforms: the same sources give 838,922 bytes on an Apple laptop and 839,679 on Linux, and arm64 and x86-64 Linux differ too, so the studio's check compares the fingerprint of the sources"
type: record
area: verification
date: 2026-12-12
---

# The compiler's module across platforms: the same sources give 838,922 bytes on an Apple laptop and 839,679 on Linux, and arm64 and x86-64 Linux differ too, so the studio's check compares the fingerprint of the sources

**Date:** 2026-12-12.

**What was run:** the build of `packages/compiler/scripts/wasm.mjs`, the same `cargo build`
with the same rewriting of paths, on the commit that merged Mermaid views into `develop`:
on the owner's laptop, an Apple M3 Max, in the repository and in a copy in another folder;
and in the container `rust:1.98.0-slim` under Docker 29.10.1, once as `linux/arm64` and
once as `linux/amd64`. Each build used Rust 1.98.0 with LLVM 22.1.8 and the component
`rust-src`. The bytes were compared with `cmp`, the strings with `strings`, and the sections
with a short reader of the WebAssembly format.

**Why:** the job `typescript` of continuous integration failed twice on
`pnpm studio:check`, after the merges of the studio's shell and of Mermaid views, saying
that the committed `lcl_wasm.wasm` differs from the module built on the runner, an x86-64
Linux machine. The check had been tested on one laptop, in two folders.

## The result

| Where it was built | Bytes | Same as the laptop |
|---|---|---|
| The laptop, `aarch64-apple-darwin`, in the repository | 838,922 | Yes |
| The laptop, in a copy in another folder | 838,922 | Yes, byte for byte |
| Linux, `aarch64-unknown-linux-gnu` | 839,679 | No |
| Linux, `x86_64-unknown-linux-gnu` | 839,679 | No, and not the same bytes as arm64 Linux either |

No string of the module differs between the laptop and Linux: no path of a machine is in
either. What differs is the code. The code section has 762,124 bytes on the laptop and
762,877 on Linux, the function section 2,178 and 2,182, and the constant strings are merged
into other runs.

## The cause

Cargo hashes the output of `rustc -vV` into the value of `-C metadata` of each crate, on
the stable channel, and that output has a line `host:` that names the platform compiling.
The value goes into the hash of every symbol's name, and LLVM orders and merges the code by
those names, so the same sources compiled for the same target on two platforms give two
modules. A folder does not change the value, which is why two folders on one laptop gave
the same bytes. Installing `rust-src` everywhere, the first guess, does not change it either:
the Linux builds above had it.

## What it changed

`pnpm studio` writes into the module a custom section, `lonely-chart-inputs`, with the
SHA-256 of the files the module is built from: the sources and manifests of `crates/lcl` and
`crates/lcl-wasm`, the official libraries, `Cargo.lock`, `Cargo.toml`,
`rust-toolchain.toml` and the script itself. The section adds 86 bytes, and a browser
ignores it. `pnpm studio:check` compares that fingerprint with the one of the sources
checked out, and the other four files of the studio byte for byte, as before. It no longer
builds the module, so it fails on a source changed without `pnpm studio` and passes on any
platform. A line added to `crates/lcl-wasm/src/lib.rs` made it fail, and removing the line
made it pass again.

## What it does not cover

*   The fingerprint says from which sources the module was built, not that it was built
    honestly from them: a module written by hand with the right section would pass. The tests
    of `@lonely-chart/compiler` build their own module and compare its answers with the
    native compiler's on every fixture.
*   Windows was not tried.
