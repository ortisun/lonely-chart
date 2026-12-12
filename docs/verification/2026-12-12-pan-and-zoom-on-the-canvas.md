---
title: "Pan and zoom on the canvas"
type: record
area: verification
date: 2026-12-12
---

# Pan and zoom on the canvas

**Date:** 2026-12-12.

**What was measured:** whether a pinch zooms the studio's canvas under the pointer, whether
Space with a drag, the middle button and the keys pan and zoom it, and whether any of it
touches the document; and what a step of a pinch costs.

**What was run:** the tests of `apps/studio` (134 tests: four of the view itself, one of the
shell that zooms, pans, drags at 200%, zooms to a box and back) and `packages/player` (the
showroom's state "Zoomed in"). Then a script of Playwright 1.58.0 drove Chrome 158 through
the studio served by a debug build of `lonely-chart` from the branch
`feature/studio-pan-zoom`, with the studio built from the same tree.

**On what:** a copy of the OSI Model as `osi/document.lcl`, at 1280 by 800 pixels, in the
light theme. An Apple M3 Max.

**The result:** ten wheel events with Ctrl and a `deltaY` of minus 10, as a trackpad sends a
pinch, over 4 Transport zoomed to 272%; Transport's center stayed within 0.9 pixels of the
pointer. Each event, zooming and drawing, took 0.60 ms, median of 10, the slowest 1.5 ms.
Space and a drag of 200 by 100 pixels moved the view 178 units across and 89 down; a drag of
60 pixels with the middle button moved it 54 units back; neither selected anything. With
Network selected, Shift 2 showed the camera `720 535 480 270` and said "Zoom 400%, on what is
selected."; minus said "Zoom 200%."; Shift 1 gave back `0 0 1920 1080`, said "Zoom 100%, the
whole scene." and took the readout away. The page did not scroll, the file stayed the golden
one, and the console stayed empty. The studio's script grew by 3,229 bytes, 1,007 with gzip.

**What it does not cover:** a real trackpad and a real mouse wheel, whose events the script
imitated; touch, where two fingers pinch; a browser other than Chrome; a screen reader, for
which the status line says what each key did.

## The figures

| Measure | Result |
|---|---|
| A step of a pinch, zooming and drawing | 0.60 ms median of 10, 1.5 ms the slowest |
| How far the point under the pointer moved | 0.0 pixels across, 0.9 down |
| Space and a drag of 200 by 100 pixels at 272% | 178 by 89 scene units |
| Shift 2 on Network, 400 by 100 at 760 and 620 | `viewBox="720 535 480 270"`, 400% |

## How it was done

The script wrapped `requestAnimationFrame`, dispatched the wheel events over Transport and
timed each dispatch, read the `viewBox` of the canvas and the readout, compared Transport's
center before and after, focused the canvas and held Space through a drag, dragged with the
middle button, clicked Network and pressed Shift 2, minus and Shift 1, then compared the file
on disk with the golden file.

## What follows

The canvas tools of design 10, step 7, are built; the inspector is step 8.
[Select, move, resize, turn, delete, copy and type on the canvas](../guide/studio/select-and-move-on-the-canvas.md)
and [the studio](../reference/studio.md#the-zoom-and-the-pan) state these figures.
