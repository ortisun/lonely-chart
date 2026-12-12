---
title: "The storyboard"
type: record
area: verification
date: 2026-12-12
---

# The storyboard

**Date:** 2026-12-12.

**What was measured:** whether the storyboard shows the scenes of a story as the plan gives
them; whether a click and the arrows choose the scene the canvas and the inspector show;
whether Space, the arrows and Space move a scene as one step of undo, each step said; how
fast a card chosen reaches the canvas; and what the storyboard adds to the studio.

**What was run:** the tests of `apps/studio` (151 tests, among them three of the storyboard's
module on the plans and the transactions of the compiler, five of the shell that choose,
move, cancel, count problems, fold and keep the storyboard's place, the move rule along the
path to a scene, and the showroom's states), and `packages/player` (the showroom's state
"Moving a scene"). Then a script of Playwright 1.58.0 drove Chrome 158 through the studio
served by a debug build of `lonely-chart` from the branch `feature/studio-storyboard`, with
the studio built from the same tree.

**On what:** a copy of the OSI Model as `osi/document.lcl`, at 1280 by 800 pixels, in the
light theme, and again in the dark theme for the choice of a card. An Apple M3 Max.

**The result:** the storyboard measured 136 pixels high, with six cards of 192 by 89.5
pixels, the first chosen; the canvas was named "The canvas: Seven layers, at the end of the
scene". A click on Across the cable showed that scene on the canvas 16 to 54 milliseconds
later, over eight clicks in four runs, light and dark, and the inspector's title said "Across the cable", with **View**
saying "hosts, from before". The arrow right chose Up the receiver. End and Space said
"Picked up What TCP/IP implements, scene 6 of 6. The arrows move it, Space puts it down,
Escape cancels."; two arrows left said "What TCP/IP implements, now scene 4 of 6."; Space
said "Moved What TCP/IP implements to scene 4 of 6." 107 to 110 milliseconds after the key,
over four runs, and the file, 1.5 seconds later, held the scenes in the order seven-layers,
two-hosts, down-the-sender, what-tcp-ip-implements, across-the-cable, up-the-receiver. The
focus stayed on the card moved. One Cmd Z gave back the golden file. The console stayed empty
in both themes.

**What it adds:** the studio's script grew from 1,008,377 to 1,016,068 bytes (7,691 more;
2,314 more compressed with gzip at level 9), its style sheet from 22,519 to 25,455 bytes
(2,936 more; 409 compressed), and the worker did not change.

**What it means:** the storyboard reads the plan, not the text, so a card's steps and view
are what a viewer sees. The first screenshot showed "4.4 s" broken between the number and
its unit on a narrow card, and the inspector's **View** saying "Not set" where the scene
starts in `hosts`; the unit is now held to its number by a no-break space, and the field says
the view the scene starts in.

**What it does not show:** the scenes of a choice in their own lane, a drag of a card with
the pointer, the actions of a scene, and a reading by a person with a screen reader; the
usability sessions, with real people, check the filmstrip (design 10, question 2).

**Reproduce:** build the studio with `pnpm studio` and the binary with `cargo build --bin
lonely-chart`, serve a folder holding a copy of `examples/golden/osi-model/document.lcl` as
`osi/document.lcl`, open `studio/?path=osi/document.lcl`, and press the keys of the guide
[Tell the story in the storyboard](../guide/studio/tell-the-story-in-the-storyboard.md).
