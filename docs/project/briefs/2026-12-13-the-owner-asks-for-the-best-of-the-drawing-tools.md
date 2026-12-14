---
title: "The owner asks for the best of the drawing tools"
type: brief
area: project
date: 2026-12-13
summary: "The owner asks that the studio take what has proven good in Excalidraw, draw.io and the BPMN modelers: tools at the top, the style of what is selected at the side, and the rest in eight waves."
---

# The owner asks for the best of the drawing tools

After the tools over the canvas were built, the owner found the usability of Excalidraw the
most intuitive there is, and asked for the studio to work as it does, then for everything
that has proven good in the three tools the owner uses. This page keeps the requests as
given and says how they are read.

## The request, as received

> Realmente a usabilidade do excalidrao é a mais intuitiva possivel, no menu superior tem as
> ferramentas, no menu lateral, tem as configuracoes do objeto (cor, stroke etc...) Dá pra
> deixarmos intuitivo assim?

> Tudo que se provou bom nas ferramentas do excalidraw, draw.io e bpmn quero que traga pra
> ca

In English: the usability of Excalidraw is as intuitive as it gets: the tools are in the
menu at the top, and the settings of the object, its color, its stroke and the rest, are in
the menu at the side; can the studio be as intuitive? And: bring here everything that has
proven good in the tools of Excalidraw, draw.io and BPMN.

## How it is read

*   **The interaction, not the look or the name.** The studio takes the patterns the three
    tools share and their users expect, drawn with its own tokens and Lucide icons. It copies
    no name, art or style of theirs. The rough stroke of Excalidraw stays out: it would change
    the look of every story, and may come later as a theme.
*   **"BPMN" means the modelers of BPMN**, bpmn.io and the Camunda Modeler, whose context pad
    beside a selected element and whose space tool are what they add to the other two.
*   **The side panel styles, the inspector describes.** A panel at the left of the canvas
    shows the style of what is selected as swatches and pictured buttons; the inspector keeps
    the keys that are not seen, such as names, scenes and actions.
*   **Colors stay tokens.** A swatch writes a color word of the theme, so a story keeps its
    contrast in both themes. The pale fills a box takes are new tokens, `color.pale.*`, each
    4.5:1 or more for the text on it in both themes.
*   **Eight waves, each a branch**, built in this order under the instruction of 2026-12-12
    ([the brief](2026-12-12-the-owner-asks-to-build-everything.md)), each with its tests, its
    specimens in the showroom, its pages and a session in Chrome:

| Wave | What it brings | From |
|---|---|---|
| 1. The style panel | Stroke and fill as swatches, stroke width, line style, font size, text align and position, the route and the ends of an arrow, layers, duplicate, group and delete | Excalidraw |
| 2. Making from what is selected | A pad beside a box: add the next box connected, connect, change the shape, delete; arrows on a box under the pointer that add a connected copy; a menu on the right button | BPMN modelers, draw.io |
| 3. The remaining tools | Hand, a lock that keeps a tool, eraser, free line and arrow, ellipse and diamond; Alt and a drag duplicates, Shift keeps an angle or a ratio | Excalidraw |
| 4. Better arrows | An arrow bound to its boxes, a label written on it by a double click, bends that drag, fixed points of connection, a route around the other boxes | Excalidraw, draw.io |
| 5. Finding the way | Zoom and undo as buttons in a corner, a minimap, Ctrl F to find a box, `?` for every key, Ctrl K for every command | Excalidraw, draw.io |
| 6. Structure | Containers and lanes that carry what they hold, a lock on a box, layers, a space tool | BPMN modelers, draw.io |
| 7. A library | A selection kept for reuse, and a shape replaced while its connections stay | Excalidraw, BPMN modelers |
| 8. Out of the studio | The selection exported as PNG or SVG, a mode to only view, a mode without panels | Excalidraw, draw.io |

## What it changed

*   [The roadmap](../roadmap.md#milestone-2-a-story-is-edited-on-the-canvas) lists the eight
    waves under milestone 2, and marks each when it is built.
*   The style panel, the first wave, is described in
    [Add, select, move, resize, turn, delete, copy, connect and type on the canvas](../../guide/studio/select-and-move-on-the-canvas.md)
    and [the studio](../../reference/studio.md).
