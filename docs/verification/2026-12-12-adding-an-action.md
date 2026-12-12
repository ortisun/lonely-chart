---
title: "Adding an action"
type: record
area: verification
date: 2026-12-12
---

# Adding an action

**Date:** 2026-12-12.

**What was measured:** whether the inspector's "In this scene" offers the actions decision
21 names, for the scene and for the box selected; whether each adds one item after the
moment shown, which becomes the moment; whether a move added there is the one a drag then
changes; and whether undo gives the file back.

**What was run:** the tests of `apps/studio` (three of the module of the actions: where an
action goes, a group counting as one item; what is offered for the message at 0, 1,500
milliseconds and the end of Down the sender, for a box without a component, for a box of
another view, and with nothing selected; and the compiler applying the `add` of Move it,
whose step the move rule then finds; two of the shell: the buttons with a box selected, and
Zoom out added after Reveal Application, chosen, selected in the code and taken back by one
undo; and the showroom's states), and `packages/player` (the buttons in the showroom). Then a
script of Playwright 1.58.0 drove Chrome 158 through the studio served by a debug build of
`lonely-chart` from the branch `feature/studio-add-actions`, with the studio built from the
same tree.

**On what:** a copy of the OSI Model as `osi/document.lcl`, at 1280 by 800 pixels, in the
light theme and in the dark theme. An Apple M3 Max.

**The result:** at the moment after "Move The message to 560, 270" in Down the sender, with
nothing selected, "In this scene" offered Wait 1 second and Zoom out to the whole view under
"New actions go after Move The message to 560, 270."; with the message selected, Hide it, Put
it in the spotlight, Move it, Change its state and Zoom to it. A click on Move it said "Added
Move The message to 560, 270. Drag it to where the move takes it." 143 milliseconds later in
both themes, and the file gained `- move: {target: message, to: [560, 270]}` right after the
first move. A drag of 80 pixels to the right then said "Moved The message to 860, 270, the
end of its move." and changed that new move to `to: [860, 270]`, leaving the first one as
written. Two undos gave back the file byte for byte. The console stayed empty in both themes.

**What it adds:** the studio's script grew from 1,022,009 to 1,025,476 bytes (3,467 more),
and its style sheet from 26,189 to 26,367 bytes (178 more).

**What it means:** the actions of a scene are made where the person looks, and the move rule
of decision 14 gives a new move its place by a drag, so no field for `to` is needed.

**What it does not show:** a box not seen yet, which the canvas does not draw and which is
selected from the code; "Add a choice"; several boxes; and a reading with a screen reader.

**Reproduce:** build the studio with `pnpm studio` and then the binary with `cargo build
--bin lonely-chart`, serve a folder holding a copy of `examples/golden/osi-model/document.lcl`
as `osi/document.lcl`, open `studio/?path=osi/document.lcl`, and follow "Add an action at the
moment shown" in [Tell the story in the storyboard](../guide/studio/tell-the-story-in-the-storyboard.md).
