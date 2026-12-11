---
title: "The golden playthrough: the OSI Model plays to its end and back with the same frame at its 7 checkpoints, and a leaking renderer fails"
type: record
area: verification
date: 2026-12-11
---

# The golden playthrough: the OSI Model plays to its end and back with the same frame at its 7 checkpoints, and a leaking renderer fails

**Date:** 2026-12-11.

**What was run:** `packages/player/test/golden.test.ts` with Vitest in jsdom, on the branch
`feature/golden-playthrough`, cut from `develop` at `23899d6`; then the same test with one
line of the renderer broken on purpose.

**On what:** the plan of the OSI Model as the command line builds it; the owner's laptop.

**The result: the OSI Model has 7 checkpoints, the end of each of its 6 scenes and one it
declares. Played forward at 60 frames a second on the player's clock and back, the player
landed on each and drew there what a player that jumps there draws: 13 comparisons, all
equal, labels included. The frames at the 7 checkpoints are kept in
`packages/player/test/golden/osi-model.checkpoints.json`, 45,382 bytes. With the renderer
made to leave behind the nodes that leave a frame, the test fails.**

**What it does not cover:** a real browser, whose layout and fonts jsdom does not have, so the
comparison is of the SVG the renderer writes, not of pixels; a path through a choice other
than the first, which the OSI Model does not have; and exploring, which has its own tests.

## How the playthrough lands on a checkpoint

The test gives the player's clock its times itself. Between two checkpoints it moves the
clock by 1000/60 milliseconds a frame, and the last step of each stretch is shortened to land
exactly on the checkpoint. Landing on a scene's end moves the player to the start of the next
scene, as it does for a viewer, so forward the comparison is made there; backward, crossing
the start of a scene lands on the end of the scene before, which is the checkpoint itself.
At the end of the story the player stops with the time at the end, and at the start it stops
at 0, as [Play a story](../guide/player/play-a-story.md#follow-the-story) says.

## The test fails when it should

Line 146 of `packages/renderer-svg/src/index.ts` removes the group of a node that left the
frame. With that line made a comment, the test of the playthrough failed and the test of the
snapshot passed, since the runtime's frames did not change; with the line back, both passed.
The snapshot half was written on the first run and read on the second.
