---
title: "Align and distribute on the canvas"
type: record
area: verification
date: 2026-12-12
---

# Align and distribute on the canvas

**Date:** 2026-12-12.

**What was measured:** whether Alt with a letter aligns the boxes selected on the studio's
canvas, and Alt Shift with H spaces them evenly, in Chrome on a Mac, where Option changes the
character a key types; and what the commands write.

**What was run:** the tests of `apps/studio` (129 tests: three of the arrangement itself,
one of the shell that distributes, aligns, aligns again and undoes). Then a script of
Playwright 1.58.0 drove Chrome 158 through the studio served by a debug build of
`lonely-chart` from the branch `feature/studio-align`, with the studio built from the same
tree.

**On what:** a copy of the OSI Model as `osi/document.lcl`, at 1280 by 800 pixels, in the
light theme. An Apple M3 Max.

**The result:** Session, Transport and Network were dragged with Ctrl to 260, 890 and 1140
across and selected with Shift. Alt Shift H wrote Transport's `at: [700, 490]`, halfway
between the two others, and said "Spaced Session, Transport and Network evenly across."
Alt H wrote `at: [700, 360]`, `[700, 490]` and `[700, 620]`; pressed again it changed nothing
and said ": they already are." With two boxes selected, Alt Shift H said "Select three boxes
or more to space them evenly." No character of Option reached the code. Five undos gave
back the golden file byte for byte, and the console stayed empty. The studio's script grew
by 2,674 bytes, 792 with gzip.

**What it does not cover:** a keyboard layout other than the American one; Windows and
Linux, where Alt opens the browser's menu bar on some systems; a person who uses a screen
reader, whose keys of its own may take Alt with a letter.

## The figures

| Command | Session | Transport | Network |
|---|---|---|---|
| Before | 260 | 890 | 1140 |
| Alt Shift H | 260 | 700 | 1140 |
| Alt H | 700 | 700 | 700 |

## How it was done

The script dragged the three layers with Ctrl held, so that they did not snap, clicked one
and Shift clicked the two others, pressed the keys by their codes, and read the lines of the
code and the status line after each. It took the screenshot after Alt H, then undid every
step.

## What follows

Pan and zoom, the last branch of the canvas tools.
[Select, move, resize, turn, delete, copy and type on the canvas](../guide/studio/select-and-move-on-the-canvas.md)
and [the studio](../reference/studio.md#the-alignment) state these figures.
