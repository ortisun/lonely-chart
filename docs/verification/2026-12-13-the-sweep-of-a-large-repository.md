---
title: "The sweep of a large repository"
type: record
area: verification
number: 5
date: 2026-12-13
---

# The sweep of a large repository

**Date:** 2026-12-13.

**What was run:** `lonely-chart discover`, built with `cargo build --release -p lonely-chart`
on the branch `feature/discover-sweep` cut from `develop` at `c4c0c1d1`, three times on each
tree, timed with `/usr/bin/time -p`.

**On what:** an Apple M3 Max laptop running macOS. Two trees: a folder outside Git, made by a
script, of 100,001 files in 200 folders of 25 folders each (Python, Go, Java, Rust, Markdown,
JSON, YAML, SQL, text and pictures, 5 to 60 lines each, 1,620,362 lines of source in all, and
one file of TypeScript); and this repository's working tree, whose index tracks 9,817 files.

**The result: the sweep of 100,001 files took 3.4 to 4.1 seconds, and the sweep of this
repository's 9,817 files 0.7 seconds, the whole run of discovery included. The files listed
and counted add up to the files of each tree, and the index read without `git` lists the
same 9,817 files as `git ls-files`.**

**What it does not cover:** a laptop slower than this one; a tree of large files, since the
files of the generated tree are small; the reading of the files by an analyzer, since the
large tree holds one file of TypeScript. The time of a parse is the one limit that refuses a
run, so the budget of time for a large tree is not set from this note alone.

## The figures

| Tree | Files | Runs (seconds) | What discovery printed |
|---|---|---|---|
| Generated, outside Git | 100,001 | 4.10, 3.40, 3.42 | `Read 0 of 100001 files and 0 of 1620362 lines of source; not read: 10000 binary, 90000 with no analyzer, 1 past the budget.` The one file of TypeScript sorts after the budget of 100,000 files, so discovery refused to write an empty document and named `--scope` |
| This repository, from the index | 9,817 | 0.76, 0.71, 0.70 | The document of the whole repository is refused by the compiler: 601 boxes on one canvas pass the 500 that automatic layout arranges (`LCL-L004`), which the map of design 29 replaces |
| This repository, `--scope packages/compiler` | 9,817 | 0.02 | `Read 5 of 9817 files and 734 of 873 lines of source; not read: 3 with no analyzer, 9809 outside the scope.` |

The generated tree was made by a script of the scratch folder of the session, not kept: 100,000
files named `pkg<i mod 200>/mod<(i / 200) mod 25>/f<i><ending>`, with ten endings in turn
and a content of 5 to 60 lines drawn with the seed 7, and `src/a.ts`.
