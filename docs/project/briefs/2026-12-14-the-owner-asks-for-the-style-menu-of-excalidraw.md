---
title: "The owner asks for the style menu of Excalidraw"
type: brief
area: project
date: 2026-12-14
summary: "The owner asks that the menu of the stroke and the attributes of a thing work as Excalidraw's: a color picker, preset strokes and the rest, in two waves, with the project's colors."
---

# The owner asks for the style menu of Excalidraw

After the first wave of the style panel was built, the owner asked for its menu to work as
Excalidraw's does. This page keeps the request as given, the two answers the owner chose, and
how they are read.

## The request, as received

> O menu de stroke e atributos do objeto precisa ser igual ao do excalidraw. Color pick,
> strokes pré configurados e assim por diante.

In English: the menu of the stroke and of the attributes of a thing needs to be the same as
Excalidraw's: the color picker, preset strokes and so on.

Asked two questions, the owner chose:

*   **The layout of Excalidraw, the colors of the project.** The picker of Excalidraw, with
    its quick colors, its grid, its row of five shades, its hex code, the colors of the
    canvas and its keys, holding the named colors of the project and their shades, which
    change with the dark theme and keep their contrast.
*   **Everything, in two waves.** First the color picker, the edges and the opacity; then the
    drawn look: a fill of hatching, cross-hatching or solid, the sloppiness of a line, and
    the family of the font.

## How it is read

*   **The interaction, not the look.** As in
    [the brief of the drawing tools](2026-12-13-the-owner-asks-for-the-best-of-the-drawing-tools.md),
    the studio takes how Excalidraw works, drawn with its own tokens and icons.
*   **Every hue has five shades, all words of the theme.** `faint-`, `pale-`, `soft-`, the
    hue and `deep-`, built in OKLCH for both themes, so a color written in a story keeps its
    meaning in the dark theme. A hex code stays possible, and says it does not change with the
    theme.
*   **A shade says when it is hard to see.** Its tooltip names a stroke under 3:1 on the
    canvas, and a background under 4.5:1 with the text, measured against both themes.
*   **The opacity is apart from how far a thing is revealed.** A thing at 0 stays on the
    canvas, where it can be selected, as in Excalidraw.
*   **Edges are the corners of a rectangle and a diamond.** A diamond of a canvas is round, as
    Excalidraw draws one; a diamond of a Mermaid file keeps its sharp corners.

## What it changed

*   The language takes `opacity` and `edges`, and the theme the shades
    ([Build a plan](../../guide/language/build-a-plan.md#fade-a-thing-and-square-its-corners)).
*   The style panel has the picker, **Edges** and **Opacity**
    ([Add, select, move, resize, turn, delete, copy, connect and type on the canvas](../../guide/studio/select-and-move-on-the-canvas.md#choose-a-color-in-the-picker)),
    measured in [the note of 2026-12-15](../../verification/2026-12-15-the-color-picker-of-the-style-panel.md).
*   The second wave is in [the roadmap](../roadmap.md#milestone-2-a-story-is-edited-on-the-canvas).
