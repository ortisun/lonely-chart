---
title: "The session of the compiler in WebAssembly"
type: record
area: verification
date: 2026-12-12
---

# The session of the compiler in WebAssembly

**Date:** 2026-12-12.

**What was run:** `cargo test -p lcl-wasm`, `pnpm vitest run packages/compiler`, and the
script below in Node, on the branch `feature/wasm-session` cut from `develop` at `9679831`.

**On what:** the 47 fixtures and the golden presentations, and a generated document of
1,000 entities with one appearance each (74,613 bytes, 2,008 lines), on an Apple M3 Max
with macOS, Rust 1.98.0 and Node 26.13.1 for V8.

**The result: the module kept open as a session gives the native answer at every step of
the same seven edits and their undo on every fixture, and every undo gives back the first
bytes. A drag at 1,000 entities through the session takes a median of 4.5 milliseconds in
V8, and none of 800 took more than 16. The module is 660,264 bytes, 218,183 with gzip,
against 473,354 and 161,967 on `develop`.**

**What it does not cover:** a browser, as against Node's V8; a worker, where design 10
puts the session; and a document larger than the generated one. The generated document is
smaller than the one of [transactions](2026-12-11-transactions.md), whose entities and
appearances carry more keys, so the two drags are not compared figure for figure.

## The figures

| Rehearsal, on each fixture and golden presentation | Result |
|---|---|
| Steps compared, native against WebAssembly | `open`, five transactions, `locate`, `pathAt` and one undo for each transaction that applied |
| Steps whose answers differ | 0 |
| Documents whose undo does not give back the first bytes | 0 |
| A text with an emoji: splice, locate and path counted in units of UTF-16 | the JavaScript slice is the text, before and after the emoji |

| In V8, at 1,000 entities | Median | 95th percentile | Slowest | Over 16 ms |
|---|---|---|---|---|
| A drag, `set` of one `at`, four series of 200 | 4.47 to 4.60 ms | 4.76 to 5.04 ms | 7.63 ms | 0 of 800 |
| A keystroke, a splice at the end with `acceptUnparsed`, 200 | 4.65 ms | 4.98 ms | 5.37 ms | 0 of 200 |
| Opening the document, once | 21.73 ms | | | |

| The module | Bytes | With gzip at level 9 | With Brotli at level 11 |
|---|---|---|---|
| On `develop` at `9679831` | 473,354 | 161,967 | |
| With the session | 660,264 | 218,183 | 174,999 |

The session brings the editor of transactions, the comparison of plans and the reading of
JSON into the module, which compiled and formatted only. Writing the parts of a patch by
reference rather than through `serde_json::Value` took 19,714 bytes off a first build of
679,978. The player loads none of this: it plays a written plan and never loads the module,
so the budget of 500 kilobytes of the player does not apply to it.

## How it was done

The rehearsal is `crates/lcl-wasm/examples/shared/rehearsal.rs`. The native answers run it
through `cargo run -p lcl-wasm --example native-answers`; the test "gives the native answer
at every step of a studio's session, on every fixture" of `packages/compiler` replays each
step on the module and compares the answers; the test `every_edit_undone_gives_back_the_first_bytes`
of `crates/lcl-wasm/tests/session.rs` checks the bytes natively.

The timings come from this script, run from `packages/compiler` after
`cargo build -p lcl-wasm --target wasm32-unknown-unknown --profile wasm`:

```ts
import { readFileSync } from "node:fs";
import { createCompiler } from "./src/index.ts";

const compiler = await createCompiler(readFileSync("../../target/wasm32-unknown-unknown/wasm/lcl_wasm.wasm"));
let source = "lcl: 1.0\ndocument: {id: big, title: A thousand}\nmodel:\n  entities:\n";
for (let i = 0; i < 1000; i++) source += `    - {id: e${i}, title: Entity ${i}}\n`;
source += "views:\n  - id: v\n    kind: canvas\n    appearances:\n";
for (let i = 0; i < 1000; i++) source += `      - {entity: e${i}, at: [${(i % 40) * 30}, ${Math.floor(i / 40) * 30}]}\n`;
const bytes = Buffer.byteLength(source);
let t = performance.now();
const opened = compiler.open(source);
const openMs = performance.now() - t;
if (opened.diagnostics.some((d) => d.severity === "error")) throw new Error(JSON.stringify(opened.diagnostics[0]));
const stats = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  return { median: s[Math.floor(s.length / 2)]!.toFixed(2), p95: s[Math.floor(s.length * 0.95)]!.toFixed(2), slowest: s[s.length - 1]!.toFixed(2), over16: s.filter((x) => x > 16).length };
};
for (let series = 0; series < 4; series++) {
  const drags: number[] = [];
  for (let run = 0; run < 200; run++) {
    const x = 100 + run;
    t = performance.now();
    const answer = compiler.apply({ operations: [{ op: "set", path: "views/v/appearances/e500/at", value: { source: `[${x}, 80]` } }] });
    drags.push(performance.now() - t);
    if (!answer.applied) throw new Error(answer.refused?.message);
  }
  console.log("drag", JSON.stringify(stats(drags)));
}
const typing: number[] = [];
for (let run = 0; run < 200; run++) {
  const end = compiler.source().length;
  t = performance.now();
  compiler.apply({ acceptUnparsed: true, operations: [{ op: "splice", start: end, end, text: "#\n" }] });
  typing.push(performance.now() - t);
}
console.log("typing", JSON.stringify(stats(typing)));
console.log({ bytes, lines: source.split("\n").length - 1, openMs: openMs.toFixed(2), node: process.version });
```

## What follows

*   [Design 10](../architecture/designs/10-the-studio.md), build step 1, is built: the
    editor core of step 2 calls `open`, `apply`, `locate` and `pathAt`.
*   [The compiler in the browser](../reference/compiler.md) and
    [compile in the browser](../guide/language/compile-in-the-browser.md) describe the
    session.
