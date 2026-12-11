---
title: "Exploring: a viewer leaves the OSI Model for an entity, follows a relation into another view, and returns to the same frame"
type: record
area: verification
date: 2026-12-11
---

# Exploring: a viewer leaves the OSI Model for an entity, follows a relation into another view, and returns to the same frame

**Date:** 2026-12-11.

**What was run:** the tests of `packages/visual-runtime` and `packages/player`,
`pnpm offline`, and the player of `pnpm player` in Chrome with real clicks and key presses,
on the branch `feature/exploring`, cut from `develop` at `31b5ee7`.

**On what:** the OSI Model; the owner's laptop, an Apple M3 Max, with the system in a dark
appearance; Chrome 158.

**The result: a click on a layer of the sender, at the end of "Down the sender", paused the
story and opened the panel; the relation in the panel went to the view Models with the
TCP/IP layer and its arrow pointed at; Escape showed the frame of 4.4 seconds again, with the
position unchanged. With the keyboard alone, Shift+Tab, Down four times and Enter selected
Transport and the status said so. The test of the runtime finds the same frame after
exploring at every scene of the story. The offline file grows by 1,891 bytes with gzip.**

**What it does not cover:** a real screen reader, which reads the status line and the
panel's title but was not run; Firefox and Safari; a story with branches, since exploring a
branch is not built and the OSI Model has none; and a person who has not seen the player,
whom the usability sessions will bring.

## In Chrome

The page was opened with `?plan=` on the OSI Model and moved to the end of "Down the sender"
with `window.lonelyChart.jump` and `seek`. The rest was done with the mouse and the keyboard
through the browser:

| Action | What the page showed | Position afterward |
|---|---|---|
| Click on the sender's Session | The panel **Exploring**, "Session", "The story waits at Down the sender, 4.4 s.", "The dialogue between two programs", the relation "TCP/IP application layer covers Session", **Seen in** Stack, Hosts (marked), Models; Session with the solid stroke, the other nodes at 50% | Unchanged |
| Click on the sender's Network, after a reload | The same panel for Network; no dashed ring, since a pointer selected it | Unchanged |
| Click on "TCP/IP internet layer covers Network" | The view Models: "Internet: IP" and its arrow "covers" pointed at, Network at 75%, the rest at 50%; **Seen in** Models only | Unchanged |
| Escape | The panel hidden, the frame of "Down the sender" at 4.4 s with Physical and the message pointed at; "Back in the story: Down the sender, at 4.4 seconds." | `down-the-sender`, 4,400 ms, paused |
| Shift+Tab from **Restart**, Down ×4, Enter | "Transport, selected, in the view Hosts. 1 relation. Escape returns to the story."; the dashed ring and the panel on Transport; the focus still on the canvas | Unchanged |

The panel and the dimming were also seen in the light theme, set through the development
server's own `theme.ts`: the selection reads as the darkest box, its arrow in
`color.focus`, and the dimmed nodes keep their labels legible. The dimming is the one of a
spotlight, whose contrast was measured when the spotlight was built
([`SPOTLIGHT_DIM`](https://github.com/ortisun/lonely-chart/blob/develop/packages/visual-runtime/src/state.ts)).

## Three faults found in Chrome and in the tests

*   **A click showed the keyboard's ring.** Exploring places the cursor on the selection, and
    the canvas had the focus from the click, so the dashed ring of the keyboard appeared
    around a box selected with the mouse. The ring now shows only when the keyboard placed
    the cursor; a test checks that a click leaves it hidden.
*   **The focus fell to the page after a button of the panel.** The panel is built again
    after a relation or a view, so the button that had the focus was removed and the focus
    went to the body, as Chrome showed with `document.activeElement`. The focus now moves to
    the panel's title, which can take it (`tabindex="-1"`).
*   **The return was said, then talked over.** Returning moved the focus from the panel to
    the canvas after saying "Back in the story", and the canvas then said its cursor in its
    place. The focus moves first now, and the test reads the sentence of the return.

## Verification 3 of design 2

`explore.test.ts` takes every scene of the OSI Model at 0, 700, 2,000 milliseconds and its
end, explores the message, Transport and the TCP/IP transport layer at each, drills to the
TCP/IP link layer from each, and compares the frame of the position before and after as
JSON: 24 positions, all equal. The player test does the same on the drawn SVG, after a
drill, a change of view and two steps back.

## The size

Measured with `gzip -c` from standard input:

| File | Before | After | With gzip, before | With gzip, after |
|---|---|---|---|---|
| `apps/cli/assets/offline-player.html` | 38,872 bytes | 45,939 bytes | 13,487 bytes | 15,378 bytes |

## The tests

`pnpm test` passed with 89 tests, 12 more than before: 10 in `explore.test.ts` (entering
in the story's view, only entities selectable, the dimming over the whole view, the same
frame on return at every scene, drilling into a view that shows the other end, another view
shown whole, the selection revealed before the story reveals it, the views of an entity in
order, the details, the state at a position) and 2 in `player.test.ts` (the whole walk from
the keyboard with the panel, the trail and the return to the same drawing; a click, a
drawing that is not an entity, and the controls of the story that return first).
