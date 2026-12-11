---
title: "The player plays the OSI Model: tests, frames in Chrome, size and licenses"
type: record
area: verification
date: 2026-12-11
---

# The player plays the OSI Model: tests, frames in Chrome, size and licenses

**Date:** 2026-12-11.

**What was run:** `make test-typescript licenses-npm`, `pnpm player:build`, and the player in
Chrome on the branch `feature/player`, cut from `develop` at `f4f0126`.

**On what:** the plan of the OSI Model (`examples/golden/osi-model`) and of fixtures 05 and
09, built by `lonely-chart build`; Chrome 158 on the owner's laptop (macOS on Apple silicon,
a display of 120 frames a second, a device pixel ratio of 2).

**The result: the OSI Model plays from start to end in Chrome with a median of 8.3
milliseconds between animation frames, 2 of 2,619 intervals above 17 milliseconds, and 0.106
milliseconds to compute and draw a frame. The player is 11.1 kilobytes compressed, page
included. 37 tests pass, and every one of the 79 npm packages has an allowed license.**

**What it does not cover:** a mid-range laptop or a phone; a scene of hundreds of nodes (the
OSI Model draws at most 20 in a frame); a screen reader in use; the offline export, which is not built.
Nothing here measures the budget "2,000 visible nodes at 60 frames a second", which the
renderer spike measured with a throwaway page.

## The figures

**Playing the whole story in real time.** A loop of `requestAnimationFrame` recorded the time
between frames while the player played the six scenes, 21,867 milliseconds in all.

| Measure | Value |
|---|---|
| Intervals recorded | 2,619 |
| Median | 8.30 ms |
| 95th percentile | 9.20 ms |
| 99th percentile | 9.30 ms |
| Longest | 41.70 ms |
| Above 17 ms (a frame missed at 60 Hz) | 2 |
| Above 34 ms | 1 |

The median is the period of the display, so the player kept up with it. The two long
intervals are not explained by this run.

**The cost of one frame.** The player was asked for 198 positions across the six scenes, every
160 milliseconds of each, with `seek`. Each computes the state, composes the frame, draws it
and updates the controls: 0.106 milliseconds on average.

**The size of the player,** built by `pnpm player:build` (Vite 8.4.2), compressed with
`gzip -9`:

| File | Bytes | Compressed |
|---|---|---|
| `index.html` | 556 | 349 |
| The script | 26,951 | 9,848 |
| The style sheet | 2,309 | 871 |
| In all | 29,816 | 11,068 |

The budget of [the architecture](../architecture/architecture.md#budgets-to-measure) is 500
kilobytes compressed with the WebAssembly module, which is not built. The plan of the OSI
Model, which is content, is 37,331 bytes.

**The tests.** `pnpm test` runs 37 tests: 14 of the runtime (`packages/visual-runtime/test`),
6 of the renderer (`packages/renderer-svg/test`), 7 of the player and 10 of the route of plans
(`packages/player/test`). The tests of the renderer and the player run in jsdom. Before they run, a setup builds the three plans with the command line,
so the tests read what the compiler writes today.

**The route of plans of the development server.** Besides its 10 tests, requests sent to the
running server with `curl --path-as-is`:

| Path after `/plans/` | Status |
|---|---|
| `examples/golden/osi-model/document.plan.json` | 200, 37,331 bytes |
| `../../etc/passwd` | 404 |
| `..%2f..%2f..%2fetc%2fpasswd` | 404 |
| `Cargo.toml` | 404 |
| `examples/golden/osi-model/document.lcl` | 404 |
| `examples/evil.plan.json`, a link to a file outside the repository | 404 |

**The licenses of the npm packages,** from `pnpm licenses list --json`: 79 packages, all of
them tools of development; the player bundles none (`pnpm licenses list --prod` lists none).

| License | Packages |
|---|---|
| MIT | 63 |
| Apache-2.0 | 5 |
| BSD-2-Clause, BSD-3-Clause, ISC | 2 each |
| MPL-2.0 | 2: `lightningcss` and its native build |
| Python-2.0, PSF-2.0 | 1 each: two versions of `argparse` |
| BlueOak-1.0.0 | 1: `lru-cache` |

`lightningcss` is the CSS tool of Vite. MPL-2.0 is a weak copyleft license, which
[decision record 9](../architecture/decisions/0009-the-product-is-open-source-under-the-mit-license.md)
allows for a dependency used unmodified once the license review records what a distribution
must carry. It runs at build time and none of its code is in the player, so a distribution of
the player carries nothing of it. `tools/check_npm_licenses.py` names it as the one exception,
for that license only, and refuses any exception for a package the player ships.

## How it was done

The player ran with `pnpm player` and was driven in Chrome through `window.lonelyChart`. The
frame intervals came from a second `requestAnimationFrame` loop started with `play()`, and the
frame cost from `performance.now()` around 198 calls of `seek`. Screenshots were taken at the
end of "Seven layers", at 450 and 600 milliseconds into "Two hosts", at 3 seconds into "Down
the sender", at the end of "What TCP/IP implements", at the end of "Scheduling" in fixture 09,
and of the empty state.

Looking at them found six defects, each corrected on the branch before this note:

| Seen | Correction |
|---|---|
| In the morph, "7 Application" and "Application" were drawn on top of each other | The old text fades out over the first half of a change and the new one in over the second; a test checks that at most one is visible every 50 ms |
| The spotlights of "Down the sender" dimmed the message that the scene follows | The OSI Model names the message in each spotlight of the three scenes of its trip |
| The controls fell below the window on a short screen | The page fits the window and the canvas takes what is left |
| After a choice the keyboard focus was lost with its button | The focus moves to **Play** |
| The outline named relations by their identifiers, such as `covers-application` | A relation is named "<source> <label> <target>" |
| The empty state showed the backticks of the command | The command is written in a `code` element |

## What follows

*   [Design 2, "What the build changed"](../architecture/designs/02-the-studio-and-the-player.md#7-what-the-build-changed)
    records build step 2 as built, except exploring.
*   The figures are given in [Play a story](../guide/player/play-a-story.md#what-was-measured).
*   The renderer is still to be measured on a mid-range laptop and with a scene of many nodes
    through the player, not the spike's page.
