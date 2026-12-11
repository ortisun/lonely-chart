---
title: "The canvas by keyboard: the arrow keys walk the OSI Model, and a screen reader hears each object"
type: record
area: verification
date: 2026-12-11
---

# The canvas by keyboard: the arrow keys walk the OSI Model, and a screen reader hears each object

**Date:** 2026-12-11.

**What was run:** the tests of `packages/visual-runtime`, `packages/renderer-svg` and
`packages/player`, `pnpm offline`, and the player of `pnpm player` in Chrome, driven by real
key presses, on the branch `feature/canvas-keyboard`, cut from `develop` at `cc41c74`.

**On what:** the OSI Model; the owner's laptop, an Apple M3 Max, with the system in a dark
appearance; Chrome 158.

**The result: with Shift+Tab from the controls, the canvas took the focus and its first
object, "Sender"; seven presses of Down and one of Right reached the message, and the status
line read "The message: 0110 1001 0011 1010 1100 0101, pointed at.", while the story stayed
in "Down the sender". O moved the focus to the outline. The dashed ring read clearly beside
the solid stroke of the spotlight in both themes. The offline file grows by 1,124 bytes with
gzip.**

**What it does not cover:** a real screen reader (VoiceOver, NVDA), which reads the status
line but was not run; Firefox and Safari; a story whose objects overlap, which the OSI Model
does not have; and the opinion of a person who uses the keyboard alone, which the usability
sessions will give.

## In Chrome

The page was opened at the end of "Down the sender" with
`window.lonelyChart.jump("down-the-sender")` and `seek(99999)`, and the focus put on
**Restart**. The keys were pressed through the browser, not dispatched by a script:

| Keys | Focus | Status line | Path |
|---|---|---|---|
| Shift+Tab | the canvas | "Sender." | unchanged |
| Down ×7, Right | the canvas | "The message: 0110 1001 0011 1010 1100 0101, pointed at." | unchanged |
| Left, Up (light theme) | the canvas | "Data link." | unchanged |
| O | the outline | "Data link." | unchanged |

On the screenshots, the canvas had its focus outline inside its edge, and the ring stood
8 scene units outside the message, dashed, in `color.focus` (`#82aaf5` dark, `#1d5bd1` light),
above the message's own solid focus stroke; on Data link, which no spotlight named, the ring
was the only mark. Its contrast is that of the focus color on the canvas, 7.63:1 dark and
5.59:1 light ([the dark theme](2026-12-11-the-dark-theme.md)).

## The first rule of nearest, and the one kept

The first rule took, among the objects ahead, the closest with a step aside counted twice.
The test of the OSI Model showed it wrong twice: from the message, Right went to the cable,
120 units ahead and 107 below, instead of the receiver's Physical, 740 ahead on the same row;
and from the sender's Transport, Right went to the message, three rows below. The rule kept
is the one of spatial navigation in browsers and television interfaces: objects that share
the row or the column, by any overlap of their boxes, come first. With it, every walk of the
test goes where a sighted viewer would expect.

## The size

| File | Before | After | With gzip, before | With gzip, after |
|---|---|---|---|---|
| `apps/cli/assets/offline-player.html` | 33,305 bytes | 36,825 bytes | 11,655 bytes | 12,779 bytes |

## The tests

`pnpm test` passed with 69 tests, 10 more than before:

*   `navigation.test.ts`, 7: the objects of "Seven layers" in reading order and none before
    anything is shown; a row of "Down the sender" with its texts and "pointed at"; walks down
    a column and across a row; keeping to the row; reaching the cable; nothing past the edge.
*   `renderer.test.ts`, 1: the ring around the cursor's node, dashed, outside it, above every
    node, following the node and hidden without it.
*   `player.test.ts`, 2: the canvas walked with the arrow keys and the status line at each
    step, the story unmoved, the ring hidden on blur and the place kept; O opening the
    outline, and a cursor whose object left the scene.
