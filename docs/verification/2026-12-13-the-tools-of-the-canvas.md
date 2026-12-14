---
title: "The tools of the canvas and the place of the words, in one session"
type: record
area: verification
date: 2026-12-13
---

# The tools of the canvas and the place of the words, in one session

**Date:** 2026-12-13.

**What was run:** one scripted session that drove Google Chrome 158.0.8127.108, headless,
through the Chrome DevTools Protocol with `packages/player/test/chrome.ts`, sending the
pointer and the keyboard events a person sends (`Input.dispatchMouseEvent` with click counts
of one and two, `Input.dispatchKeyEvent`, `Input.insertText`), never calling the studio's
code. The studio was served by a release build of `lonely-chart serve` from the branch
`feature/canvas-text`, with the studio built from the same tree. After each step the session
read the status line, the tools pressed, the canvas and the file on disk. A second run, in
the light theme at 1280 by 800 pixels, took the pictures of the guide and opened the
document of fixture 118 in the studio and in the player.

**On what:** a new document from the blank template, `tools.lcl.xml`, in XML, in a window
of 1440 by 900 pixels in the dark theme; then a copy of fixture 118,
`tests/fixtures/valid/118-text-align-in-a-box`.

**The result: every tool did what its line in the status bar said, once, and gave the
canvas back to Selection; the file held what the status line said; the words of a box moved
to the side the inspector chose.** The first run drew a text of 23 characters at 22 units
in a box of 320, which led to the growth of a text: after it, the same words stood at 48
units in a box of 687.

**What it does not cover:** no person took part, so the session says what works, not how
long a person takes to find the tools. Touch, a screen reader and Firefox or Safari were
not run. Times were not measured; the notes of 2026-12-12 on the canvas hold the times of a
frame.

## The figures

| Task | What the session did | What it read |
|---|---|---|
| See the tools | Open the document | Selection pressed, then Box, Arrow, Text and Assets, at the top middle of the canvas |
| Choose Box | Press **Box** | "Box: click where the box goes, or press Enter to put it in the middle."; the pointer a crosshair |
| Put a box | Click at three tenths across the canvas | "Added Box at 416, 500. ..."; Selection pressed again |
| Put a second box | **Box**, click at seven tenths | "Added Box 2 at 1184, 500. ..." |
| Connect them | **Arrow**, drag from the middle of Box to the middle of Box 2 | "Connected Box to Box 2."; `<relation id="box-to-box-2" from="box" to="box-2"/>` and `connector="elbow"` |
| Put a text | **Text**, click near the top | The field open and focused, holding "Text" selected |
| Write it | Type "Two services", Enter | "Changed the text of Text to Two services."; `<appearance id="text" shape="text" ...>` |
| Put a text by double click | Double click the empty canvas near the bottom | The field open, holding "Text"; "A note" written as `text-2` |
| Place the words of a box | Select Box; **Text position** top, **Text align** left | "Changed text position of Box to top.", "Changed text align of Box to left."; the word drawn at 20, 40 of the box, anchored at its start |
| A long text | **Text**, click, "A browser asks a server", Enter | Before: 320 wide, its words at 22 units. After: `size="687, 80"`, `at="617, 166"`, its words at 48 units |
| Fixture 118 in the studio | Select Browser | Text align "(not set)", Text position "bottom"; The network at the top left of its area, Server at the top right |
| Fixture 118 in the player | Play to the end | The same places as in the studio |

## How it was done

The session is a script of TypeScript run by Node 24 with `--experimental-strip-types`. It
finds each tool by `.studio-tools button[aria-label="Box"]` and presses its middle, finds
the boxes by `[data-key="box"]`, drags in ten moves of 20 milliseconds, and reads the status
line (`[role="status"]`), the tools pressed (`aria-pressed="true"`), the `x`, `y` and
`text-anchor` of the words drawn, and the file after the save. The scripts lived in the
scratchpad of the session and are not part of the repository; the tests of the studio
(`apps/studio/test/shell.test.tsx`, `adding.test.ts`, `text.test.ts`), the renderer and the
runtime repeat each behavior.

## What follows

[Add, select, move, resize, turn, delete, copy, connect and type on the canvas](../guide/studio/select-and-move-on-the-canvas.md#use-the-tools-over-the-canvas)
and [the studio](../reference/studio.md#the-tools) describe the tools. The keys `text-align`
and `vertical-align` are in
[Build a plan](../guide/language/build-a-plan.md#place-the-words-of-a-box).
