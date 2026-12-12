---
title: "The connection on the canvas"
type: record
area: verification
date: 2026-12-12
---

# The connection on the canvas

**Date:** 2026-12-12.

**What was run:** the tests of `apps/studio`, `packages/player` and `packages/renderer-svg`
(`pnpm vitest run apps/studio packages/player packages/renderer-svg`, 662 tests). Then a
script of Playwright 1.58.0 drove Chrome 158 through the studio served by a debug build of
`lonely-chart` from the branch `feature/studio-connect`, with the studio built from the same
tree.

**On what:** a copy of the OSI Model as `osi/document.lcl`, at 1280 by 800 pixels, in the
light and the dark theme. An Apple M3 Max.

**The result: a box under the pointer shows four ports, each dot 11.5 pixels wide on screen
with its stroke, the bottom one 17.6 pixels below the box; a drag from it to 2 Data link
outlined the place to drop and wrote the relation, its connector and its reveal; the work of
a frame of the drag takes 0.10 ms (median of 32, the slowest 2.70 ms); undo gave back the
golden file byte for byte; and A opened the list "Connect Session to" with the six other
layers, the first focused, Enter connected, Escape closed it, and the focus came back to the
canvas. The console stayed empty. The studio's script grew by 73,178 bytes, 20,300 with
gzip, most of it the menu of React Aria that the list is the first part of the studio to
use, and the offline player's template by 2,314 bytes, the renderer's code of the ports.**

**What it does not cover:** a browser other than Chrome. A person: the pointer came from
Playwright. A screen reader reading the list.

## The figures

| Measure | Median | Slowest | Runs |
|---|---|---|---|
| The work of each frame of a drag from a port: the callback the canvas gives `requestAnimationFrame`, timed in the page | 0.10 ms | 2.70 ms | 32 frames |

| What the run did | What it saw |
|---|---|
| Pointed at **4 Transport** | Eight elements of the four ports: four targets and four dots |
| Went out to the bottom port, which stands over **3 Network** where 30 units separate the layers | The ports of Transport stayed. The first run of the script found that they went to Network and that the press then moved Network; the branch keeps the ports while the pointer is on one, and a test of the shell holds it |
| Dragged to **2 Data link** and released | The outline of the place to drop shown during the drag; "Connected Transport to Data link."; the file gained `{id: transport-to-data-link, from: transport, to: data-link}`, its connector and `reveal: transport-to-data-link` |
| Cmd Z | The golden file again |
| Selected **5 Session**, pressed A, End and Enter | The list "Connect Session to", Application focused; "Connected Session to Physical."; the list gone; the focus on the canvas |
| The dark theme, A, Escape | The list in the colors of the dark theme; Escape closed it |

## How it was done

The script, `connect-run.py`, read the boxes of two layers, moved the pointer onto one and
out to its bottom port, counted the ports, wrapped `requestAnimationFrame` in the page to time
each callback of the canvas, dragged in 30 steps onto a third layer, and read the status
line, the file, the list and the focused element.

## What follows

[Select, move, resize, turn, delete, copy and type on the canvas](../guide/studio/select-and-move-on-the-canvas.md),
[the studio](../reference/studio.md#the-connection) and [the player](../reference/player.md)
state these figures. The seventh branch of build step 7 of
[design 10](../architecture/designs/10-the-studio.md) is done; the next edits text on the
canvas.
