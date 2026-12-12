---
title: "Adding a choice"
type: record
area: verification
date: 2026-12-12
---

# Adding a choice

**Date:** 2026-12-12.

**What was measured:** whether "Add a choice" writes a new scene and a choice that leads to
it, returning to where the story goes on; whether the storyboard then shows the scene in a
lane and the studio chooses it; whether undo gives the file back; and what is said at the end
of the story and in a scene of a generated layer.

**What was run:** the tests of `apps/studio` (two of the module: the operations on Two
hosts, applied by the compiler with no warning or error, the lane they make, a second choice
named Another way 2, the refusal at the end of the story and in a scene of a generated layer,
and a written `next` removed; three of the shell: the button, Add a choice on Two hosts with
its undo and its refusal on the last scene, and the words for the generated story of fixture
46), and `packages/player` (the button in the showroom). Then a script of Playwright 1.58.0
drove Chrome 158 through the studio served by a debug build of `lonely-chart` from the branch
`feature/studio-add-choice`, with the studio built from the same tree and the storyboard
kept 240 pixels high.

**On what:** a copy of the OSI Model as `osi/document.lcl`, at 1280 by 800 pixels, in the
light theme and in the dark theme. An Apple M3 Max.

**The result:** after choosing Two hosts, a click on Add a choice said "Added the choice
Another way to Two hosts: it leads to the new scene Another way, which returns to Down the
sender. Change their words in the code." 130 milliseconds later in both themes. The file then
held `choices: [{label: Continue, scene: down-the-sender}, {label: Another way, scene:
another-way}]` in Two hosts and `- {id: another-way, title: Another way, next:
down-the-sender, actions: [{wait: 1s}]}` after it; the canvas was named "The canvas: Another
way, at the end of the scene", and its card, in a lane, was named "Scene 3 of 7, Another way,
view hosts · 0 steps · 1.0 s, after the choice "Another way", then Down the sender". One undo
gave back the file byte for byte, once the save of about one second had run. The console
stayed empty in both themes.

**What it adds:** the studio's script grew from 1,028,227 to 1,030,267 bytes (2,040 more);
the style sheet did not change.

**What it means:** decision 21 is complete: actions and choices are added from the scene and
the object, where the person looks.

**What it does not show:** a choice added inside a lane, words other than the fixed ones,
and a reading with a screen reader.

**Reproduce:** build the studio with `pnpm studio` and then the binary with `cargo build
--bin lonely-chart`, serve a folder holding a copy of `examples/golden/osi-model/document.lcl`
as `osi/document.lcl`, open `studio/?path=osi/document.lcl`, and follow "Add a choice" in
[Tell the story in the storyboard](../guide/studio/tell-the-story-in-the-storyboard.md).
