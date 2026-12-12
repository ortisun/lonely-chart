---
title: "The owner asks for a presentation mode"
type: brief
area: project
date: 2026-12-12
summary: "The owner's request for a way to present a story in full screen with keyboard shortcuts, after PowerPoint's Slide Show, and what was built for it."
---

# The owner asks for a presentation mode

The owner asked that presenting a story follow the model of PowerPoint: in full screen, driven
by keyboard shortcuts, as an option of the player the way PowerPoint offers its Slide Show.
This page keeps the instruction as it was relayed and says what it changed.

## The instruction, as received

The owner wrote in Portuguese, and the session that took the request relayed it in English:

> I want the control panel for starting the presentation, or slides, to follow the PowerPoint
> model. I want it full screen, with keyboard shortcut controls. It can be a presentation
> option just like PowerPoint has.

## What it changed

| Before | Now | Where it is written |
|---|---|---|
| The player played a story inside its page, with its header, controls and side, and "Present in full screen" was a step of the flow of design 2 with nothing behind it | **Present** (F5) and **From this scene** (Shift+F5) start a slide show: full screen, or the whole window when the browser refuses it, the canvas letterboxed on black, one scene a press of Next | [Present a story](../../guide/player/present-a-story.md), [the player, "The slide show"](../../reference/player.md#the-slide-show) |
| The keys of the player were its own | During a show the keys of PowerPoint's Slide Show win, those of a pager among them: Next, Previous, Home, End, a number then Enter, B and W, A, Ctrl+H and Ctrl+A, F1 and Escape | The same pages, and `packages/player/src/presentation.ts` |
| A theme had no color for a projector's black and white | `color.presentation.black` and `color.presentation.white`, the same in both themes | `libraries/themes/README.md` |

## What was decided under the delegation

The owner delegated the choices a request leaves open
([the brief of 2026-12-11](2026-12-11-the-owner-delegates-the-pending-decisions.md)). These
were decided by what PowerPoint does and by the player's model, and are written in the guide:

*   **Next is a scene.** A press completes the animation that plays, or plays the next scene;
    a scene waits at its end, as a slide waits for its next click.
*   **Previous shows the scene before as it ends**, as PowerPoint shows the slide before with
    its animations done.
*   **A click on the stage is Next, even on an entity,** which a show does not explore.
*   **Next never takes a choice;** it moves the focus to the first one.
*   **No presenter view,** since a plan has no speaker notes.

## Related pages

*   [Present a story](../../guide/player/present-a-story.md)
*   [The note of the slide show](../../verification/2026-12-12-the-slide-show.md)
