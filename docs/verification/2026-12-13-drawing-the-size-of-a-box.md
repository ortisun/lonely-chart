---
title: "Drawing the size of a box, and the field of a text"
type: record
area: verification
date: 2026-12-13
---

# Drawing the size of a box, and the field of a text

The owner asked, after trying the tools over the canvas, that adding any object let a click
and a drag set its size, and found that the field of a text being edited opened as a strange
rectangle: a white box with a blue border over the words of the canvas. This note records
the session in Chrome that checked the correction.

## What was measured

Chrome without a window, 1280 by 800 pixels, the light theme, the studio served by
`lonely-chart serve` from a blank document, driven by the Chrome DevTools Protocol with real
mouse and keyboard events, on 2026-12-13, on `feature/draw-to-size`.

| Step | Result |
|---|---|
| **Box**, a drag from 150, 300 to 450, 380 pixels, before the release | The dashed rectangle of the drag shown |
| The release | "Added Box at 279, 437."; `<appearance entity="box" shape="rectangle" at="279, 437" size="590, 157"/>` |
| **Text**, a drag from 520, 120 to 900, 170 pixels | `<appearance id="text" shape="text" at="1007, 83" size="748, 98" text="Text"/>`, its field open |
| The field | Border 0 pixels, background transparent, font 29.89 pixels; the canvas drew no words for the text |
| "Order service, version two" typed | The field widened to 514 pixels on screen around its middle, no scroll |
| Enter | `at="905, 83" size="952, 98" text="Order service, version two"` |
| **Box**, a click at 700, 500 | `size="320, 200"`, the size of a click as before |
| A double click on Box | The field over Box, its words selected, no rectangle around them |

The tests `apps/studio/test/shell.test.tsx` ("a drag of Box or Text draws the size of what it
makes, and the words typed stand alone"), `apps/studio/test/adding.test.ts` and
`packages/renderer-svg/test/renderer.test.ts` ("leaves out the words of the node being typed")
hold these behaviors.

## What it means

A box is made at the size it is meant to have in one gesture, as in Excalidraw and draw.io,
and typing words looks like writing on the canvas rather than filling a form.

## What it does not cover

The other shapes, such as the ellipse and the diamond, are not tools yet.
Shift does not keep a ratio while drawing. The field of a box is one line.
