---
title: "The shell of the studio"
type: record
area: verification
date: 2026-12-12
---

# The shell of the studio

**Date:** 2026-12-12.

**What was run:** the tests of `apps/studio` (`pnpm vitest run apps/studio`, 23 tests, with the
compiler's real module) and of `serve` (`cargo test -p lonely-chart`, among them
`serve_serves_the_studio_it_carries`); the build of the compiler's module from two folders of
the repository; and Google Chrome 158, driven by Playwright 1.58, on the studio served by
`lonely-chart serve`, on the branch `feature/studio-shell` with `develop` at `a92250b` merged.

**On what:** the OSI Model, `examples/golden/osi-model/document.lcl`, served from
`examples/golden` and, for the edits, as a copy alone in a folder of its own; an Apple M3 Max
with macOS, Rust 1.98.0 and Node 26.13.1.

**The result: the studio opens the OSI Model in Chrome with no message in its console, under
its content security policy, in the light and the dark theme; it follows an edit of the file,
a break of its text and the return to the original, each within one read of 1.5 seconds; F6
moves the focus from the top bar to the canvas and back. The compiler's module built from two
folders is the same 697,317 bytes, with no path of the machine inside it.**

**What it does not cover:** Firefox and Safari; a screen reader, beyond the names of the
regions read from the page; a folder of more than 10,000 files; and a usability session,
which is for real people later.

## The figures

| What | Measured |
|---|---|
| The five files of `apps/cli/assets/studio/` | 1,147,443 bytes: `index.html` 685, `studio.js` 429,181, `studio.css` 17,669, `worker.js` 2,591, `lcl_wasm.wasm` 697,317 |
| SHA-256 of the module built in `lc-shell` and in a second worktree of the same commit | `41f4ff6020e8314011da907cf1610e268c43b3ca29e351bb28b8f1641d4c8ce2`, both |
| The module, by the plain `cargo build --profile wasm` and by `packages/compiler/scripts/wasm.mjs` | 698,117 and 697,317 bytes |
| Strings naming a folder under `/Users/` in the module | 18 in the plain `cargo build --profile wasm`, 0 in the build of `packages/compiler/scripts/wasm.mjs` |
| Messages in Chrome's console, opening the OSI Model in each theme | 2 before the corrections below, 0 after |
| The title changed on disk, then the text broken, then restored | Each shown at the next read: the new title in the top bar; the banner of line 4 with `LCL-P010`, "1 error" and no Play; then "No problems" and Play |
| F6, F6 from the page | The focus on "Top bar", then on "Canvas" |
| The document `nowhere.lcl`, and no `?path=` | "The document could not be opened." with the path, and "No document is open." |

## What the run corrected

The first run in Chrome gave two messages. A `404` for `/favicon.ico`, outside the secret: the
page now names an empty icon, `data:,`, which `img-src 'self' data:` allows. And React Aria's
inserted style for what can be pressed, blocked by `style-src 'self'`: the design system's
style sheet carries that rule, and the page names React Aria's element so it inserts nothing
([Design system](../reference/design-system.md#run-under-a-strict-policy)). The run also
showed a doubled period after the compiler's message in the banner, and a story without a
title named by its identifier, "main"; both were corrected before the figures above.

Playwright's predicates written as strings fail on the page with "Evaluating a string as
JavaScript violates the following Content Security Policy directive", which shows that the
policy refuses `eval`; the checks used locators instead.

## How to run it again

```bash
pnpm studio
cargo build -p lonely-chart
./target/debug/lonely-chart serve examples/golden --port 4791
```

Open the printed address, choose **Open in the studio** beside the OSI Model, and watch the
console of the browser's developer tools while editing the file in a copy of the folder.
