---
title: "Play a timeline"
type: guide
area: player
date: 2026-12-11
summary: "Open the page of timelines, choose one of the gallery, follow it with the controls and the keyboard, read its words, and take a picture of it in a chosen theme."
---

# Play a timeline

The page of timelines plays what the animation engine records: shapes that are drawn and
transformed, plots, formulas, solids. It has the clock, the controls and the keys of the
player of a story, with the words of each step under the canvas. This page starts it,
chooses a timeline of the gallery and follows it. How to write a timeline is in
[Animate with a timeline](../engine/animate-with-a-timeline.md).

## What it does

A timeline is a program that was recorded
([the animation engine](../../architecture/animation-engine.md)). The page records the
timeline that its address names, in the fonts of the browser, then asks it for the frame at
the time of its clock and draws that frame. The frame at a time is always the same, so
playing, going backward, jumping to a section and moving the slider all show the same
pictures.

```mermaid
flowchart LR
    address["?timeline=pythagoras"] --> page["the page of timelines"]
    gallery["the gallery<br/>(programs built into the page)"] --> page
    page -- "record, once" --> timeline["the timeline"]
    clock["the clock and the controls"] -- "time" --> timeline
    timeline -- "frame" --> canvas["the canvas (SVG)"]
    timeline -- "caption" --> words["the words of the step<br/>(text, read aloud)"]
```

The diagram shows what the page does with an address: it finds the program in the gallery,
records it once, and from then on turns each time of the clock into a picture and its words.

## Start the page

The page is served by the development server of the player, which needs Node 22 or later
and pnpm ([the development guide](../../contributing/development.md#set-up-the-repository)):

```bash
pnpm install
pnpm player
```

```text
  VITE v8.4.2  ready in 109 ms

  ➜  Local:   http://127.0.0.1:5173/
```

Open the page of timelines at `/timelines.html`:

```text
http://127.0.0.1:5173/timelines.html
```

It plays the first timeline of the gallery. The canvas is on the left, with the words of
the current step and the controls under it. On the right are the sections of the timeline
and the list of the timelines of the gallery.

## Choose a timeline

Each timeline has an address, which the list on the right links to:

```text
http://127.0.0.1:5173/timelines.html?timeline=pythagoras
```

| Name in the address | Title | What it shows of the engine |
|---|---|---|
| `shapes` | From a square to a circle | Drawing a path, transforming one shape into another, filling, fading |
| `pythagoras` | The theorem of Pythagoras | Moving and turning objects, sections, text placed beside shapes |
| `camera` | The camera moves | Panning and zooming the camera, a text fixed in the frame |
| `follow` | One object follows another | Updaters: a label and a line set from a moving dot |
| `derivative` | A secant becomes a tangent | Axes with numbers, a plot, a secant set from a value that is animated, numbers that count |
| `formula` | A square of a sum, expanded | TeX typeset by MathJax, matching terms from one formula to the next, a brace with a label |
| `solids` | Solids, and a camera that turns | A sphere, a torus and a cone lit by a point of light, a camera that turns around them |
| `network` | A network, laid out and pointed at | A graph laid out as a ring and as a tree, and the animations that point at something |

A timeline that typesets TeX, `formula`, waits for MathJax before it plays: the page loads
it the first time, as a part of its own, which takes a moment on a slow network. The other
timelines do not load it.

![The page of timelines in the light theme, playing "A square of a sum, expanded": the formula a squared plus 2 a b plus b squared, the a in blue and the b in orange, with the words of the step under the canvas.](../../assets/engine/formula-light.jpg)

An address that names no timeline of the gallery shows "No timeline has this name" and the
list to choose from.

## Follow it

| Control | What it does |
|---|---|
| **Play** / **Pause** | Starts and stops the clock. At the end, **Play** starts again from the start |
| **Previous** | Goes to the start of the step; in its first quarter of a second, to the step before |
| **Next** | Goes to the start of the next step, or to the end after the last one |
| **Restart** | Goes to the start and stops |
| **Reverse** | When pressed, **Play** runs the timeline backward and stops at its start |
| The speed menu | Plays at 0.5×, 1×, 1.5× or 2×; the frames are the same at every speed |
| The time slider | Shows and sets the time; moving it pauses |
| **Reduce motion** | Shows each step as it ends, with no motion between; starts checked when the system asks for reduced motion |
| The list of sections | Goes to the start of a section; the current one is marked |

The keys are those of the player of a story, from anywhere on the page except a field:

| Key | Action |
|---|---|
| Space or K | Play or pause |
| Right arrow or L | Next |
| Left arrow or J | Previous |
| Home | Restart |
| End | Go to the end |
| R | Reverse on or off |
| `<` or `>` | Slower or faster, by one speed of the menu |

A **step** is one `play` or one `wait` of the program, and the counter beside the clock says
which one is shown ("Step 6 of 10"). A **section** is a part the author named, such as
"Rearrange".

## Read what it shows

Under the canvas, the page writes the words the author gave to the current step, such as
"Three triangles slide. None of them changes, so the area they leave does not change." The
words stay through the pause that follows the step. A screen reader reads them when they
change, and reads the canvas as one picture named by the title and the description of the
timeline. A person who does not see the canvas follows the timeline by its words, so every
step of the gallery that plays for a second or more has some: a test refuses one without.

## Take a picture in a chosen theme

The page draws in the light theme, or in the dark one when the system asks for a dark
appearance, and follows a change at once. To choose the theme whatever the system asks for,
name it in the address:

```text
http://127.0.0.1:5173/timelines.html?timeline=pythagoras&theme=light
```

`theme` is `light` or `dark`; any other value is ignored. The links of the list keep it.
The images of these documents are taken this way, in the light theme
([the documentation standard](../../contributing/documentation-standard.md#structure-inside-a-page)).

## Limits

*   **Only the gallery.** The page plays the timelines built into it, in
    `packages/player/src/gallery/`. It does not load a timeline from a file or an address,
    because a timeline is a program and the page runs no code it was not built with.
*   **Not in the offline file, and not in `serve`.** `lonely-chart build --html` and
    `lonely-chart serve` play stories. The page of timelines runs from a clone of the
    repository.
*   **The canvas is one picture.** The keyboard does not move between the objects of a
    timeline, and an object cannot be explored, as an entity of a story can.
*   **No choice of theme on the page.** The theme follows the system or the address.

## Related pages

*   [Animate with a timeline](../engine/animate-with-a-timeline.md): write one.
*   [The player, reference](../../reference/player.md#the-page-of-timelines): the address,
    the controls and `TimelinePlayer`.
*   [Play a story](play-a-story.md): the player of a plan.

## History

| Date | What changed |
|---|---|
| 2026-12-11 | First written, with the page of timelines ([the note](../../verification/2026-12-11-the-animation-engine.md)). |
