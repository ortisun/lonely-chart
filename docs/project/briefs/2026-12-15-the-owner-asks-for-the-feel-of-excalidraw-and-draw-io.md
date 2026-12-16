---
title: "The owner asks for the feel of Excalidraw and draw.io"
type: brief
area: project
date: 2026-12-15
summary: "The owner finds the studio good but not as easy as Excalidraw or draw.io at clicking and dragging, joining things and magnetic arrows, and asks how drawings become the slides of a presentation."
---

# The owner asks for the feel of Excalidraw and draw.io

While the color picker was being built, the owner asked for the canvas to feel like the two
drawing tools people know, and for an explanation. This page keeps the request as given and
how it is read.

## The request, as received

> O estudio está ficando bom, nao igual a usabilidade do excalidraw ou draw.io no sentido de
> click arrasta, ligação entre os objetos, setas magneticas etc.. quero que melhore esses
> pontos, e também me ajuda e entender como eu adiciono desenhos no estudio e ligo com slides
> de uma apresentação?

In English: the studio is getting good, but it is not as usable as Excalidraw or draw.io when
it comes to clicking and dragging, joining objects, magnetic arrows and so on. Improve those
points, and help me understand how I add drawings in the studio and link them to the slides of
a presentation.

## How it is read

*   **Compare first, then build.** The same drags were made in Excalidraw, in draw.io and in
    the studio, and the differences are what this change closes
    ([the note](../../verification/2026-12-15-the-magnet-of-a-connector.md)).
*   **Near is enough.** A box takes an arrow that stops near it, and the middle of a side
    pulls it further, so nobody aims at a line.
*   **What is drawn during the drag is what stays.** The line shows the real route of the
    connector, as in draw.io, and not a straight one that jumps at the release.
*   **An arrow always joins two things.** Excalidraw and draw.io leave an arrow with a loose
    end. Here a connector draws a relation of the model, which needs both ends, so an arrow
    dropped on the empty canvas brings a box with it.
*   **The keyboard draws a flowchart too.** Ctrl or Cmd with an arrow adds the next box, as in
    Excalidraw.
*   **A story is the presentation, and a scene is a slide.** That was the answer to the second
    question: things are drawn on a canvas, **Add a scene** in the storyboard makes the next
    slide, and the inspector's "In this scene" says what each one shows
    ([Tell the story in the storyboard](../../guide/studio/tell-the-story-in-the-storyboard.md)).

## What it changed

*   [Connect two boxes](../../guide/studio/select-and-move-on-the-canvas.md#connect-two-boxes)
    and [Make from what is selected](../../guide/studio/select-and-move-on-the-canvas.md#make-from-what-is-selected)
    describe the new drags and keys.
*   An elbow fixed to the sides it takes by itself turns halfway between its boxes
    ([Build a plan](../../guide/language/build-a-plan.md#bend-a-connector-fix-its-sides-and-route-it-around)).
*   What is still missing beside the two tools is in
    [the note](../../verification/2026-12-15-the-magnet-of-a-connector.md#what-is-still-different).
