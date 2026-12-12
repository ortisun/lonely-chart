---
title: "Mermaid views in the studio"
type: record
area: verification
date: 2026-12-12
---

# Mermaid views in the studio

**Date:** 2026-12-12.

**What was run:** the test of the running binary
`serve_gives_the_texts_a_document_reads_and_follows_them` (`apps/cli/tests/cli.rs`), the tests
of `apps/studio`, `packages/editor` and the showroom's studio tile (`pnpm vitest run
apps/studio packages/editor packages/player/test/showroom-studio.test.ts`, 43 tests). Then a
script of Playwright 1.58.0 drove Chrome 158 through the studio served from the branch
`fix/studio-mermaid-texts`, and `curl` and a Python loop timed the read of `serve`.

**On what:** fixture 82, `tests/fixtures/valid/82-mermaid-flowchart-and-canvas`, copied with
its `diagrams/order.mmd` into a folder of its own. The OSI Model as the document without a
Mermaid view. An Apple M3 Max, the release build of `lonely-chart`.

**The result: the studio draws the view of fixture 82 from its Mermaid file with "No
problems", where it drew a note with the warning `LCL-R042` before. An edit of the Mermaid
file alone shows as "2 errors" at the next read, and its restoration as "No problems". The
read, which now compiles the document to find the files it reads, answers an unchanged
document in 0.36 ms (median) for fixture 82 and 0.84 ms for the OSI Model.**

**What it does not cover:** a document with many Mermaid views, or Mermaid files near their
limit of 1 MiB, whose read costs more. A browser other than Chrome. The studio's history,
which does not exist yet: a change of a Mermaid file opens the document again, and would
empty a history once the code editor of build step 6 keeps one.

## The figures

| Read of `serve`, with `If-None-Match` and the version it has (304) | Median of 50 | Slowest of 50 |
|---|---|---|
| Fixture 82, one Mermaid view | 0.36 ms | 0.53 ms |
| The OSI Model, no Mermaid view | 0.84 ms | 3.40 ms |

| Step in Chrome | What the studio showed |
|---|---|
| Open `document.lcl` | The flowchart of `diagrams/order.mmd`, the count "No problems", **Play**; no console message |
| Save `diagrams/order.mmd` as a flowchart of `cart` and `pay` alone | "2 errors" at the next read: the box `check` and the edge `check>pay` that the document binds are gone, as `lonely-chart validate` reports with `LCL-R040` twice |
| Restore the file | "No problems" at the next read |

The read of fixture 82 gives `texts` with `diagrams/order.mmd` alone, not the second Mermaid
file the test puts in the folder, and a version `5f8-1ec5b6879b44f4ad+11a-f534540d568294ed`
beside the digest `5f8-1ec5b6879b44f4ad`. A document without a Mermaid view gives an empty
`texts` and a version equal to its digest, so its reads are what they were.
