---
title: "The moments of a scene"
type: record
area: verification
date: 2026-12-12
---

# The moments of a scene

**Date:** 2026-12-12.

**What was measured:** whether the inspector's "In this scene" lists the actions of the scene
on the canvas from the steps of the plan and their `source`; whether choosing one shows the
moment after it on the canvas and its text in the code, by a click and by the keyboard,
writing nothing; how fast the canvas follows; and what it adds to the studio.

**What was run:** the tests of `apps/studio` (two of the module of moments on the plan of the
OSI Model, two of the shell that choose a moment by a click and by the keys, go back to the
end with another scene, and hide the section with a box selected, and the showroom's states),
and `packages/player` (the showroom's state "A moment of the scene", drawn at 2,100
milliseconds). Then a script of Playwright 1.58.0 drove Chrome 158 through the studio served
by a debug build of `lonely-chart` from the branch `feature/studio-scene-actions`, with the
studio built from the same tree.

**On what:** a copy of the OSI Model as `osi/document.lcl`, at 1280 by 800 pixels, in the
light theme and in the dark theme. An Apple M3 Max.

**The result:** with nothing selected, "In this scene" showed nine rows for Seven layers,
the eight reveals and "The end of the scene", the first saying "Reveal Stack title" and "at
0.0 s · 500 ms". At the end of the scene the canvas drew 8 nodes. A click on Reveal
Application named the canvas "The canvas: Seven layers, after Reveal Application" 33 to 74
milliseconds later, over the two themes, drew 2 nodes, the title and 7 Application, said "The
canvas shows the moment after Reveal Application, at 0.9 seconds.", and selected the line of
that reveal in the code. The arrow down chose Reveal Presentation; End went back to "at the
end of the scene" and said "The canvas shows the end of the scene.". The card Two hosts, then
its first action, named the canvas "The canvas: Two hosts, after Change to the view hosts, by
morph". The file was byte for byte the golden one afterwards, and the console stayed empty
in both themes.

**What it adds:** the studio's script grew from 1,016,068 to 1,019,392 bytes (3,324 more),
and its style sheet from 25,455 to 26,189 bytes (734 more); the worker did not change.

**What it means:** the plan's `source` is enough to list the actions of a scene, find their
text, and draw the moment after each, with no second walk of the text in the studio.

**What it does not show:** adding, removing or changing an action from the inspector, the
actions offered for a selected box, and a reading with a screen reader.

**Reproduce:** build the studio with `pnpm studio` and the binary with `cargo build --bin
lonely-chart`, serve a folder holding a copy of `examples/golden/osi-model/document.lcl` as
`osi/document.lcl`, open `studio/?path=osi/document.lcl`, and follow "Step through the
actions of a scene" in
[Tell the story in the storyboard](../guide/studio/tell-the-story-in-the-storyboard.md).
