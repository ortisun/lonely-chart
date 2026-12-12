---
title: "Mermaid views: a flowchart of 500 nodes and 1,000 edges builds in 16 ms and a sequence of 64 participants and 2,000 messages in 16 ms, the Kubernetes scenes play in Chrome, and the compiler's module grows by 45,504 bytes with gzip"
type: record
area: verification
date: 2026-12-12
---

# Mermaid views: a flowchart of 500 nodes and 1,000 edges builds in 16 ms and a sequence of 64 participants and 2,000 messages in 16 ms, the Kubernetes scenes play in Chrome, and the compiler's module grows by 45,504 bytes with gzip

**Date:** 2026-12-12.

**What was run:** the release build of `lonely-chart`, 21 times a command, keeping the
median, timed from Python around the whole process; `pnpm player` in Chrome 158 with the
plan of the Kubernetes golden presentation and the showroom; the sizes of the compiler's
module of the studio and of the offline player on `develop` and on the branch
`feature/mermaid-views`.

**On what:** two generated files at the limits of
[design 23](../architecture/designs/23-mermaid-views.md): a flowchart `TD` of 500 nodes and
1,000 edges, a chain with forward edges and a label on every tenth edge, 24,416 bytes; and a
sequence diagram of 64 participants and 2,000 messages of four kinds, 51,646 bytes. The
Kubernetes golden presentation with its two Mermaid views, `choosing` (a flowchart of six
nodes) and `apply` (a sequence diagram of seven participants and nine messages). The owner's
laptop, an Apple M3 Max.

## The cost

Each time includes starting the process, which is most of the 3.1 ms of the OSI Model, a
document with no Mermaid view.

| Command | Median | Fastest | Slowest |
|---|---|---|---|
| `validate` the OSI Model | 3.1 ms | 2.9 ms | 3.6 ms |
| `validate` Kubernetes, two Mermaid views | 3.8 ms | 3.4 ms | 324 ms, the first run, from a cold disk |
| `validate` the flowchart of 500 nodes | 9.8 ms | 9.1 ms | 10.5 ms |
| `validate` the sequence of 64 participants | 8.6 ms | 8.2 ms | 9.5 ms |
| `build` the flowchart, with its layout and its plan | 16.1 ms | 14.9 ms | 21.1 ms |
| `build` the sequence, with its layout and its plan | 15.8 ms | 14.9 ms | 17.6 ms |

The plans at the limits are 1,105,405 bytes for the flowchart and 1,256,482 for the
sequence. The plan of the Kubernetes golden presentation grows from 44,007 bytes on
`develop` to 65,822, or from 3,804 to 5,433 with gzip, for its two Mermaid views of 11 and
16 appearances. The view `choosing` takes 2,560 by 1,440 units, and `apply` 2,160 by 1,215,
because their drawings with margins do not fit 1,920 by 1,080.

## The size of what ships

| File | `develop` | This branch | Growth |
|---|---|---|---|
| The compiler's module of the studio, `lcl_wasm.wasm` | 697,317 bytes, 231,559 with gzip | 836,947 bytes, 277,063 with gzip | 139,630 bytes, 45,504 with gzip |
| The offline player, `offline-player.html` | 96,959 bytes | 100,115 bytes | 3,156 bytes |

The module grows with the reader, its two layouts and the binding; the offline player with
the shapes, the tips, the lines and the lifelines of the renderer. No Mermaid code is in
either: the alternative of running Mermaid would have added 1.66 megabytes with gzip to each
([the spike](2026-12-11-the-mermaid-spike.md)).

## In Chrome

In the player of `pnpm player`, with the plan of the Kubernetes golden presentation:

*   "How the scheduler chooses" morphs the Pod web-1 from the cluster into the flowchart,
    reveals the five steps one by one, the diamond `Any node left?` with its two edges
    labeled `no` and `yes`, the pill `It stays Pending`, and morphs back.
*   "The whole path, in order" crossfades to the sequence diagram: the ellipse of the actor
    You, seven lifelines, solid requests, dashed replies, and the spotlight on the API
    server.
*   The first build put each edge label at the turn of its route, over the line of the
    other edge from the diamond; the label now stands on the last segment, and the gap
    between layers grows with the longest label. The screenshot after the correction showed
    both labels clear of every line.

In the showroom, the section on automatic layout shows the fixtures 82, 83 and 89 drawn,
and fixture 89's label `<img src=x onerror=alert(1)>` is shown as its letters, with nothing
loaded.

## What it does not cover

*   The times are of the native build. The browser's compiler runs the same code; its time
    on these files in WebAssembly was not measured.
*   The layout of a flowchart at 500 nodes was timed, not judged by eye; such a drawing is
    not read on one slide.
*   Firefox and Safari were not tried.
