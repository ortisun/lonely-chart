---
title: "The offline showroom: how fast it opens and plays, and recording one tile at a time"
type: record
area: verification
date: 2026-12-11
---

# The offline showroom: how fast it opens and plays, and recording one tile at a time

**Date:** 2026-12-11.

**What was run:** `pnpm showroom`, the offline showroom opened in Chrome, scripts of timing
run in the page, and a probe that recorded and drew every timeline of the showroom in the
development server, on the branch `feature/showroom-recording`, cut from `develop` at
`0384840`.

**On what:** the showroom of that commit, with 1 golden presentation, 8 timelines of the
gallery and 66 specimens; the file of 11,426,444 bytes, served alone from an empty folder on
`127.0.0.1`, since the automation of the browser does not open a `file:` address; the owner's
laptop, an Apple M3 Max, with a screen that refreshes at 120 Hz and the system in a dark
appearance; Google Chrome, whose version was not read before the extension of the browser
disconnected.

**The result: the file paints its first content in 152 to 192 ms and finishes loading in 269
to 394 ms. Once recorded, every tile plays at the rate of the screen: replayed alone, the
eight tiles that had looked slowest have a 95th percentile of 9.0 to 9.2 ms between frames
and none longer than 17.1 ms. Recording was the cost: the page recorded every tile that came
near the screen in one task, which froze it for up to 368 ms. Recorded one tile per task,
the longest freeze falls from a median of 309 ms to 201 ms over three walks down the page.**

**What it does not cover:** a person scrolling, rather than a script that brings each
section into view in turn; Firefox and Safari; a slower machine, where every figure here
grows; a file opened from the disk, which the automation cannot do; the memory of the page,
which Chrome reports only in coarse steps without a flag. A pass that times playback while
the automation also scrolls and records is not a measure of playback: the first such pass
here found 30 tiles above 20 ms, and the same tiles replayed alone found none.

## Opening the file

Five loads in a row, each address with its own query so that nothing came from the cache;
every load transferred the whole file.

| Load | Response complete (ms) | First content painted (ms) | `DOMContentLoaded` done (ms) | `load` done (ms) |
|---|---|---|---|---|
| 1 | 44 | 192 | 158 | 394 |
| 2 | 38 | 160 | 131 | 269 |
| 3 | 32 | 152 | 123 | 301 |
| 4 | 36 | 164 | 132 | 343 |
| 5 | 37 | 152 | 129 | 315 |

Two long tasks of 74 and 84 ms ran while the page opened. The observer does not say what work
they held; the one script, which holds MathJax and its fonts, is parsed then, and the page is
built.

## Playing a tile

Each of the 74 tiles that have **Play** was brought to the middle of the screen, played for
1.5 seconds, and the time between two frames of `requestAnimationFrame` collected.

| Pass | Median of the medians (ms) | Median of the 95th percentiles (ms) | Tiles with a 95th percentile above 20 ms |
|---|---|---|---|
| Right after loading, while nearby tiles are still being recorded | 8.3 | 16.9 | 30 |
| Every tile already recorded, the automation still running beside it | 8.3 | 9.3 | 10, not the same ten |
| The eight slowest of both passes, each replayed alone three times | 8.3 | 9.0 to 9.2 | 0 |

The third pass, in full:

| Tile | 95th percentile, three runs (ms) | Longest frame, three runs (ms) |
|---|---|---|
| `shapes` | 9.2, 9.1, 9.1 | 9.4, 9.5, 9.3 |
| `network` | 9.1, 9.1, 9.2 | 9.4, 9.4, 9.4 |
| `camera` | 9.2, 9.2, 9.2 | 16.8, 15.5, 16.6 |
| `solids-round` | 9.2, 9.2, 9.1 | 10.1, 16.4, 16.1 |
| `geometry-arrows` | 9.1, 9.2, 9.2 | 17.1, 9.4, 9.4 |
| `indication-signals` | 9.2, 9.2, 9.1 | 9.4, 13.0, 10.5 |
| `plots-planes` | 9.2, 9.2, 9.2 | 13.1, 9.3, 9.3 |
| `camera-ambient` | 9.0, 9.2, 9.0 | 9.3, 16.9, 16.9 |

A frame of 8.3 ms is one refresh at 120 Hz; 16.7 ms is one refresh missed.

## What recording costs

A probe in the development server recorded every timeline of the gallery and every specimen
with the measure of text of the page, and drew the frame at the middle of each, once in a
page just loaded.

| What | Time (ms) |
|---|---|
| Starting MathJax, once, before the first formula | 248 |
| Recording the median timeline | 2.3 |
| Recording `solids`, the slowest | 143.5, and 37.8 to draw its frame |
| Recording `fields-stream-lines` | 117.8 |
| Recording `solids-round` | 72.5 |
| Recording all 74 | 805 |

The browser calls back, in one task, every tile that comes within a screen of the viewport,
and recording is synchronous, so the tiles of one section and of the next were recorded in a
single task. Long tasks seen while the page was walked down, by the section brought into
view: `timelines` 235 ms, `composition` 64, `numbers` 75, `plots` 501, `fields` 158,
`layout` 185, `solids` 236.

## Recording one tile per task

The page now puts each tile that comes near into a queue that runs one job per task, after
one turn of the event loop, and waits for a job that waits, as the first formula waits for
MathJax (`packages/player/src/showroom/queue.ts`, tested by
`packages/player/test/showroom-queue.test.ts`). The page was walked down three times before
and three times after, alternating, each walk bringing the 19 sections into view 400 ms
apart and waiting until no tile was still being recorded.

| Walk | Long tasks | Longest (ms) | Time in long tasks (ms) |
|---|---|---|---|
| Before, 1 | 7 | 368 | 1,039 |
| After, 1 | 6 | 201 | 615 |
| Before, 2 | 7 | 202 | 851 |
| After, 2 | 5 | 154 | 482 |
| Before, 3 | 6 | 309 | 994 |
| After, 3 | 7 | 204 | 711 |

After each walk all 75 tiles were drawn, the 74 **Play** buttons were enabled, no caption said
a timeline could not be recorded, and the console held no error. What remains above 50 ms is
one slow tile with its first frame, or MathJax starting: the queue cannot split one job.

## How it was done

Timing in the page used `performance.getEntriesByType("navigation")`, the paint entry
`first-contentful-paint`, a `PerformanceObserver` of `longtask`, and the gaps between the
callbacks of `requestAnimationFrame`. The probe was a file of the branch, removed before the
commit, that imported the gallery, the specimens, the renderer and MathJax and timed
`record` and `render` with `performance.now()`. The scripts are in the transcript of the
session, not in the repository, since none of them is a test.

## What follows

[Browse the showroom](../guide/player/browse-the-showroom.md) and
[the reference of the player](../reference/player.md#the-showroom) state these figures. A
recording moved off the main thread, into a worker, would remove the remaining freezes, but
the measure of text and MathJax use the page; nothing asks for it now.
