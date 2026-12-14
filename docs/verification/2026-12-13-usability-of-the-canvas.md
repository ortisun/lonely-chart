---
title: "The usability of the canvas, in five sessions"
type: record
area: verification
date: 2026-12-13
---

# The usability of the canvas, in five sessions

**Date:** 2026-12-13.

**What was run:** five scripted sessions that drove Google Chrome 158.0.8127.108, headless,
through the Chrome DevTools Protocol with `packages/player/test/chrome.ts`, sending the
pointer and the keyboard events a person sends (`Input.dispatchMouseEvent`,
`Input.dispatchKeyEvent`, `Input.insertText`), never calling the studio's code. The studio
was served by a release build of `lonely-chart serve` from the branch
`feature/canvas-editing`, with the studio built from the same tree. After each step a
session read the status line, the canvas and the file on disk.

**On what:** four documents written for the sessions in new folders: a document of
payments in XML started from the blank template, a process with a decision and a rectangle
of the set `shapes`, a document of two rectangles of `shapes` and no model, and a copy of the
OSI Model. The windows were 1440 by 900 pixels in the dark theme, and 1280 by 800 in the
light theme for the pictures of the guide.

**The result: before the corrections, a rectangle placed from the drawer could not be
selected inside, a box the moment did not show yet could not be selected at all, a box under
the pointer lost its handles to its ports, Delete was refused for a drawing an action named,
and two drawings could not be connected. After them, every task below succeeded with the
pointer or the keyboard alone, the file held what the status line said, and each undo gave
back the file as it was.**

**What it does not cover:** a task marked "Not run" was run only after the corrections. No person took part: the sessions say what works, not how long a
person takes to find it. Touch, a screen reader and Firefox or Safari were not run. Times
were not measured; the notes of 2026-12-12 on the canvas hold the times of a frame.

## The figures

| Task | What the session did | Before | After |
|---|---|---|---|
| Select a box the scene reveals later | Click the box in the first scene | Nothing drawn, nothing selected | Drawn at 30% opacity; selected, with handles |
| Select a rectangle of the drawer | Click the middle of its box, then its edge | Only the edge selected it | Both select it |
| Resize a box under the pointer | Hover, then drag the bottom right square | Ports replaced the squares | Size 496 by 288 written |
| Turn a box | Drag the round handle at the top right corner | Not run; the handle stood above the box, where its port stands | Turned, apart from the port |
| Delete a drawing a reveal names | Select, Backspace | "Not deleted:" and the compiler's reason | "Deleted Square. 1 action no longer names it." |
| Delete a box with two connectors | Select, Backspace | Not run | "Deleted Help desk and its connectors. 2 actions no longer name them." |
| Select by area | Drag over the empty canvas around two boxes | Nothing happened | "Session and Transport are selected." |
| Group and ungroup with the inspector | Group, then Ungroup | Keys only | Both buttons work |
| Name a box just added | Double click, type, Enter | Not run | "Renamed Box 2 to Payment gateway in every view." |
| Write on a rectangle of the drawer | Double click, type "Queue", Enter | Refused: no entity, no text | `text="Queue"` written |
| Connect two drawings | Drag from the east port of the selected rectangle to the other | Refused: "This box shows no thing of the model" | Two entities, a relation, `connector="elbow"` |
| Style a connector | Line dashed, End open, Start arrow in the inspector | No such keys | `line="dashed" head="open" tail="arrow"`, drawn so |
| Find the code | Open a document | The code region open, wide | Hidden until **Code** in the top bar |

## How it was done

Each session is a script of TypeScript run by Node 24 with `--experimental-strip-types`. It
starts Chrome, opens the studio's address with `?path=<document>`, and for each task finds
the place to press from the drawing, such as the bounding box of `[data-key="transport"]` or
of the circle `[data-port="e"]`, then sends the events of a person: a move, a press, moves of
30 milliseconds each in ten steps for a drag, and a release. It reads the status line
(`[role="status"]`), counts the handles and the ports drawn, reads the document from the disk
after the save, and takes a picture of the window. The scripts lived in the scratchpad of the
session and are not part of the repository; the tests of the studio, the renderer and the
runtime repeat each behavior.

## What follows

[Select, move, resize, turn, delete, copy, connect and type on the canvas](../guide/studio/select-and-move-on-the-canvas.md)
and [the studio](../reference/studio.md) describe the canvas as it is after the corrections.
The keys `line`, `head` and `tail` are in
[Build a plan](../guide/language/build-a-plan.md#draw-the-line-and-the-ends-of-a-connector).
