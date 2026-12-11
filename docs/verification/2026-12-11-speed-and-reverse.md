---
title: "Speed and reverse: the OSI Model played backward at twice the speed"
type: record
area: verification
date: 2026-12-11
---

# Speed and reverse: the OSI Model played backward at twice the speed

**Date:** 2026-12-11.

**What was run:** `pnpm test`, and the player with `pnpm player` in Chrome, on the branch
`feature/speed-and-reverse`, cut from `develop` at `afd0562`.

**On what:** the plans of the OSI Model (`examples/golden/osi-model`) and of fixture 09;
Chrome 158 on the owner's laptop (macOS on Apple silicon, a display of 120 frames a second).

**The result: played backward at 2× from the end of its last scene, the OSI Model went back
through its six scenes in order and stopped at the start of the story after 10.8 seconds,
with a median of 8.3 milliseconds between animation frames and 2 of 1,294 intervals above
17 milliseconds. 46 tests pass, 3 of them new for speed and reverse.**

**What it does not cover:** a mid-range laptop or a phone; a speed other than 2× in the
browser (the tests cover 0.5×, 1×, 1.5× and 2× on the test clock); a screen reader; the
offline file in a browser, which carries the same player but was not opened for this note.

## The figures

**Backward at 2×.** The player was put at the end of "What TCP/IP implements", with Reverse
on and the speed at 2×, and played. A second loop of `requestAnimationFrame` recorded the
scene of each frame and the time between frames until the player stopped.

| Measure | Value |
|---|---|
| Scenes in the order seen | What TCP/IP implements, Up the receiver, Across the cable, Down the sender, Two hosts, Seven layers |
| Where it stopped | `{path: ["seven-layers"], timeMs: 0, playing: false}` |
| Time on the wall | 10,809 ms, for a story of 21,867 ms forward at 1× |
| Intervals recorded | 1,294 |
| Median | 8.30 ms |
| 95th percentile | 9.20 ms |
| 99th percentile | 9.40 ms |
| Longest | 17.50 ms |
| Above 17 ms | 2 |

The story is a little shorter than half its time forward, because at each edge of a scene the
clock starts the scene before at its end and does not carry the part of a frame that passed
the edge, as forward it starts the next scene at 0.

**The tests,** in `packages/player/test/player.test.ts`, on a clock that the test moves:

| Test | What it proves |
|---|---|
| Speed | One second at 2× moves the story 2 seconds; the menu offers 0.5×, 1×, 1.5× and 2×; `>` stops at 2×; `<` twice goes to 1×; the menu sets 0.5×; a speed not offered is refused with a sentence |
| Reverse | At the start of the story, playing backward does not start; `R` turns Reverse on and off and **Reverse** shows it with `aria-pressed`; backward past the start of "Two hosts" the clock goes on from the end of "Seven layers", and past the start of the story it stops at 0 |
| Choices | Playing backward through the end of "Scheduling" in fixture 09 does not show its choices |

**The controls in Chrome.** A screenshot shows **Reverse** pressed, with a line of the accent
color under it and its label in bold, and the menu of speeds at 0.5×, in one row with the
other controls at a width of 1,542 pixels. Typing `>` on the page moved the speed from 1× to
1.5×. The key Shift and period sent by the test tool arrived as `.` rather than `>`, so it
did nothing; a keyboard sends `>`, which is what the player reads.

## What follows

*   The controls and their keys are given in [Play a story](../guide/player/play-a-story.md#follow-the-story)
    and in [the player](../reference/player.md#the-controls).
*   The offline file carries the new player: `apps/cli/assets/offline-player.html` was
    generated again with `pnpm offline`.
