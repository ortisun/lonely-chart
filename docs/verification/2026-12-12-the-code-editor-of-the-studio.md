---
title: "The code editor of the studio"
type: record
area: verification
date: 2026-12-12
---

# The code editor of the studio

**Date:** 2026-12-12.

**What was run:** the tests of `apps/studio`, `packages/editor` and `packages/player`
(`pnpm vitest run packages/player apps/studio packages/editor`, 567 tests, before the last
three tests of the hanging indent and of F6 were added). Then three scripts of Playwright
1.58.0 drove Chrome 158 through the studio served by the release build of `lonely-chart`
from the branch `feature/studio-code-editor`, at commit `70ac495` for the screenshots of the
guide.

**On what:** a copy of the OSI Model as `osi/document.lcl`, and fixture 82 with its
`diagrams/order.mmd`, in a folder of their own. An Apple M3 Max.

**The result: under the policy of the page, with no message in the console, a key typed in
the code changes the count of problems 15.9 ms later (median of 20) and reaches the file on
disk 1.04 s after the last key (median of 5). A break typed in the code is underlined and
saved, Ctrl Z undoes it and saves again, a change on disk while text waits is held as a
conflict, and each way out of it writes what it says. CodeMirror adds 389,374 bytes to the
studio's script, 120,650 with gzip.**

**What it does not cover:** a browser other than Chrome. A document much larger than the OSI
Model, 226 lines, where the round trip of a key through the worker costs more. A person
typing: the keys came from Playwright, one after the other. Two tabs of the studio on the
same file.

## The figures

| Measure | Median | Slowest | Runs |
|---|---|---|---|
| A key, `[` or Backspace in the title, to the count of problems changing, timed in the page with a `MutationObserver` | 15.9 ms | 26.8 ms | 20 |
| The last key of a line typed in the code to that line found in the file on disk | 1.040 s | 1.046 s | 5 |

The second figure is the delay of the autosave, 1 second (`SAVE_DELAY_MS`), plus the write and
the script's check of the file every 5 ms, about 40 ms together.

| File of `apps/cli/assets/studio/` | Before, `origin/develop` | After | With gzip, before and after |
|---|---|---|---|
| `studio.js` | 432,468 bytes | 821,842 bytes | 125,671 and 246,321 bytes |
| `studio.css` | 17,729 bytes | 18,342 bytes | 3,078 and 3,188 bytes |

The module of the compiler, 839,008 bytes, did not change. The five files are 1,682,526 bytes.

| What the run did | What it saw |
|---|---|
| Replaced ", and what TCP/IP implements" in the title by ", edited in the studio" | "Saving", then "Saved"; the top bar named the new title; line 4 of the file was `  title: The OSI model, edited in the studio` |
| Typed `[` before the title | "1 error", the banner of the last plan kept, one underline, the message and `LCL-P010` on hover; the file held the broken line one second later |
| **Show in the code** in the list of problems | The focus in the code |
| Ctrl Z | "No problems", and the file saved with the title before the bracket |
| Typed a comment, and before the second passed changed `language: en` to `en-US` on disk | "Not saved" and the banner of the conflict |
| **Keep my version** | The comment written and `en-US` gone |
| In another run, **Take the file's version**, then Ctrl Z | The file's text in the code, then the studio's text back and saved |
| Two presses of the right arrow on the divider, then Enter | 496 pixels, then the code folded and `{"open":false,"width":496}` kept |

## How it was done

The first script, `e2e-code.py`, opened the studio, typed, broke and undid the title, and
made a conflict, checking the file on disk after each step and collecting every message of
the console and every error of the page. Its first run found the console full of violations
of `style-src 'self'`: CodeMirror inserts its rules in a `<style>` element. The studio now
gives those rules to a style sheet built from script and adopted by the document, and the
second run had no message. The same run found that a long line wrapped to the first column,
which lost the indentation of the YAML; a long line now wraps under its content.

The second script, `guide-run.py`, ran the steps of
[Edit a document in code](../guide/studio/edit-a-document-in-code.md) at 1280 by 800 pixels
in the light theme and took its screenshots. While writing that guide, the folded code turned
out to keep F6 on it, since it was hidden but still in the page; F6 now skips it, with a
test.

The third, `measure-key.py`, put the cursor after `title: ` and, twenty times, armed a
`MutationObserver` on the `aria-label` of the count of problems, pressed `[` or Backspace,
and took `performance.now()` when the label changed. A first attempt timed it from Python
with Playwright's polling and gave 104 ms, the interval of the polling, not the studio.

## What follows

[Edit a document in code](../guide/studio/edit-a-document-in-code.md),
[the studio](../reference/studio.md) and [the shell of the studio](../architecture/studio.md)
state these figures. The selection of the code and the canvas, each following the other, is
the rest of build step 6 of [design 10](../architecture/designs/10-the-studio.md).
