---
title: "The drag of a moved box"
type: record
area: verification
date: 2026-12-12
---

# The drag of a moved box

**Date:** 2026-12-12.

**What was measured:** whether a drag of a box that a `move` places changes the `to` of
that move, at the moment the canvas shows, and keeps the `at` of its appearance; whether the
inspector says which move places it; whether the code selects the move after the drop; and
whether undo gives the file back.

**What was run:** the tests of `apps/studio` (the module of the move: the last move of the
message at the end of Down the sender, the first one at 1,500 milliseconds, the refusal at
1,200 milliseconds while it moves, the appearance at 500 milliseconds, a move of an earlier
scene, the operation and the drawing of the drag, and the compiler applying it; the note of
the inspector; the showroom's state "Moved by its move"), and `packages/player` (that state,
drawn in Down the sender at 1,500 milliseconds from a fourth plan). Then a script of
Playwright 1.58.0 drove Chrome 158 through the studio served by a debug build of
`lonely-chart` from the branch `feature/studio-move-to`, with the studio built from the same
tree.

**On what:** a copy of the OSI Model as `osi/document.lcl`, at 1280 by 800 pixels, in the
light theme and in the dark theme. An Apple M3 Max.

**The result:** after choosing Down the sender and then "Move The message to 560, 270" in
"In this scene", a click on the message gave "The message is selected." and the inspector's
note "At this moment a move of this scene places it at 560, 270, not at its Position. A drag
changes where that move takes it." with the button Show the move. A drag of 80 pixels to the
right said "Moved The message to 860, 270, the end of its move." 322 to 373 milliseconds after
the press, over the whole gesture of twelve steps of the pointer, in both themes. The file
then held `- move: {target: message, to: [860, 270], duration: 500ms}` and still `{entity:
message, at: [560, 160], size: [560, 70]}`, and the code selected that move. At the end of
the scene, a drag of 30 pixels up changed the last move of the scene, from `[560, 820]` to
`[540, 700]` (the drag snaps to the guides), and left the other twelve moves of the message
as written. Two undos gave back the file byte for byte. The console stayed empty in both
themes.

**What it adds:** the studio's script grew from 1,019,392 to 1,022,009 bytes (2,617 more);
the style sheet did not change.

**What it means:** the plan's `source` of a step is enough to change the value behind a
place drawn by a move, so decision 14 holds for every box on the canvas, not only for those
an appearance places.

**What it does not show:** a move of several targets or of a group, which is refused; a
resize of a box a move places, which is refused at that moment; and a reading with a screen
reader.

**Reproduce:** build the studio with `pnpm studio` and then the binary with `cargo build
--bin lonely-chart` (the binary holds the studio), serve a folder holding a copy of
`examples/golden/osi-model/document.lcl` as `osi/document.lcl`, open
`studio/?path=osi/document.lcl`, and follow "Drag a box that a move places" in
[Select and move on the canvas](../guide/studio/select-and-move-on-the-canvas.md).
