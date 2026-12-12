---
title: "The lanes of a choice"
type: record
area: verification
date: 2026-12-12
---

# The lanes of a choice

**Date:** 2026-12-12.

**What was measured:** whether the storyboard shows a story's choice as lanes under the
scene that offers it, each saying the choice and the scene it returns to; whether the
keyboard reaches the lanes and keeps a lane's card in place; whether a scene of the row still
moves to its place in the order written; and whether the words of the choice keep their
contrast.

**What was run:** the tests of `apps/studio` (two of the storyboard module: the main path and
the lanes of Kubernetes Internals, and the rules on small stories, two endings and a lane of
two scenes; two of the shell: the places of the cards on the grid, the arrows down and up,
Space on a lane, a move of the row refused by the compiler and one applied; and the
showroom's states), and `packages/player` (the state "Lanes of a choice"). Then a script of
Playwright 1.58.0 drove Chrome 158 through the studio served by a debug build of
`lonely-chart` from the branch `feature/studio-choice-lanes`, with the studio built from the
same tree and the storyboard kept 300 pixels high.

**On what:** a copy of `examples/golden/kubernetes-internals/` (its document and its
`diagrams/`) as `k8s/`, at 1280 by 800 pixels, in the light theme and in the dark theme. An
Apple M3 Max.

**The result:** the row held the ten scenes of the main path, Into a Pod (8) followed by Every
part is a loop (11); A container crashes (9) and A node is lost (10) stood in two lanes under
Every part is a loop, 92 pixels apart, each dashed, with its choice above its name and "then:
Every part is a loop" under its details. A click on Into a Pod showed its scene 17 to 53
milliseconds later over the runs and themes. The arrow down chose A container crashes, whose
name for a screen reader was "Scene 9 of 12, A container crashes, view pod · 7 steps · 3.8 s,
after the choice "What if a container crashes?", then Every part is a loop"; the arrow down
again chose A node is lost; Space there said "A node is lost follows a choice, so it stays in
its lane. Change where the choice leads in the code."; the arrow up twice went back to Into a
Pod. The file was byte for byte the golden one, and the console stayed empty in both themes.
The accent color of the choice measured 5.59:1 on the light canvas (`#1d5bd1` on `#f6f6f3`)
and 7.63:1 on the dark (`#82aaf5` on `#15181e`), by the formula of WCAG 2.2.

**What it adds:** the studio's script grew from 1,025,476 to 1,028,227 bytes (2,751 more),
and its style sheet from 26,367 to 26,997 bytes (630 more).

**What it means:** decision 20 holds for the golden presentation that has a choice, with the
cards still one list for a screen reader.

**What it does not show:** a choice inside a lane, a story whose choices never return, and a
reading with a screen reader.

**Reproduce:** build the studio with `pnpm studio` and then the binary with `cargo build
--bin lonely-chart`, serve a folder holding a copy of `examples/golden/kubernetes-internals/`
as `k8s/`, open `studio/?path=k8s/document.lcl`, make the storyboard taller, and follow
"Follow the lanes of a choice" in
[Tell the story in the storyboard](../guide/studio/tell-the-story-in-the-storyboard.md).
