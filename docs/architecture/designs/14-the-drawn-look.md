---
title: "Design 14: The drawn look"
type: design
area: architecture
number: 14
status: built
date: 2026-12-15
summary: "A fill of hatching, a line drawn by hand and the family of the font, as three keys of an appearance, drawn the same each time by the project's own algorithm."
---

# Design 14: The drawn look

*   **Status:** Drafted and decided on 2026-12-15 by an agent, under the owner's delegation of
    the pending decisions
    ([the brief](../../project/briefs/2026-12-11-the-owner-delegates-the-pending-decisions.md)),
    and built the same day (section 6).
*   **Owner's request:** the second wave of
    [the brief of 2026-12-14](../../project/briefs/2026-12-14-the-owner-asks-for-the-style-menu-of-excalidraw.md),
    the drawn look: "a fill of hatching, cross-hatching or solid, the sloppiness of a line,
    and the family of the font". The brief of 2026-12-13 had left the rough stroke out, and
    said it may come later. This later answer asks for it.
*   **Builds on:** [design 10, the studio](10-the-studio.md), whose style panel it extends, and
    [design 22, scene export](22-scene-export.md), whose files must hold the same drawing.
*   **The pages for a user:** [the language](../../guide/language/build-a-plan.md#draw-a-box-by-hand),
    [the canvas](../../guide/studio/select-and-move-on-the-canvas.md#give-it-a-drawn-look) and
    [the reference of the studio](../../reference/studio.md#the-style-panel).

## 1. Goals

*   **Goal 1. A sketch looks like a sketch.** An author who shows an idea that is not settled
    can draw it as by hand, beside parts that are clean because they are decided.
*   **Goal 2. No story changes by itself.** A document that writes none of the keys is drawn
    as it was.
*   **Goal 3. The drawing is the same each time.** Two plays, two computers and an exported
    file draw the same lines, and a box that moves or grows does not shimmer.

## 2. The three keys

| Key | Values | When absent | Taken by |
|---|---|---|---|
| `fill-style` | `hachure`, `cross-hatch`, `solid` | `solid` | A rectangle, a diamond or an ellipse with a `fill` |
| `sloppiness` | `architect`, `artist`, `cartoonist` | `architect`, clean | The same shapes, a connector and a `line` |
| `font-family` | `hand-drawn`, `normal`, `code` | `normal` | Anything with words on a canvas |

The words are those Excalidraw shows, so an author who knows them finds them. The clean line
is the one absent, unlike Excalidraw, where every line is a little rough: goal 2 decides it.

A group, a drawing of an asset and a view of an Excalidraw file take no hatching and no
sloppiness. The panel shows **Fill** only once a background is chosen, since a fill style
without a fill draws nothing.

## 3. The lines

`packages/renderer-svg/src/rough.ts` draws an outline as two passes of a pen. Each pass
follows the outline and strays from it, up to 2.5 units for an artist and 6 for a cartoonist.

*   **The stray comes from the key of the node,** through a hash, never from a random number.
    The same box is drawn the same in the studio, the player and a file. [Decision
    record 30](../decisions/0030-an-excalidraw-library-is-imported-by-a-maintainer-tool.md)
    had refused rough.js because it draws from a random seed.
*   **The number of bends is fixed by side,** so a box that grows keeps its bends and moves
    them, rather than gaining one and changing the whole line.
*   **The ends of a connector do not stray.** They stay on the boxes, and the arrowhead stays
    where the clean line puts it.
*   **A dashed or dotted line is drawn in one pass,** since two would fill its gaps.

The lines of a fill rise to the right at 41 degrees, as a right hand hatches, and end on the
outline, or within the small stray of the hand. The distance between them grows with the
stroke width, and a box that would need more than 160 lines one way spaces them further
apart, so a large box stays cheap. Behind them the box keeps the fill of the theme: it hides
what is under it, as a clean box does, and its words stay readable.

## 4. The font

`hand-drawn` is a token of the themes, `font.family.hand`, a list of fonts that computers
already have: Chalkboard SE on a Mac, Segoe Print on Windows, then Comic Sans MS, Comic Neue
and the `cursive` of the browser. `code` is the monospaced family of the theme.

Nothing is downloaded or bundled, so a story opens offline and no license enters. The price is
that the handwriting differs from one computer to another.

## 5. Alternatives refused

| Alternative | Why not |
|---|---|
| The library rough.js | Its seed is random unless stored, and the algorithm needed here is small |
| An SVG filter that displaces the lines | It blurs at a zoom, moves with the canvas, and the PDF writer cannot hold it |
| A handwriting font inside the product | It adds its weight to every offline file. It can replace the list later, behind the same token |
| A drawn look for the whole story | The request is the style of a thing selected. A theme can come later |

## 6. What was built

*   The three keys in the schema of an appearance, in the XSD and in the plan, with fixture 149.
*   `rough.ts` in the renderer, used by the studio, the player and the exports.
*   The rows **Fill**, **Sloppiness** and **Font family** of the style panel.
*   The sessions in Chrome are in
    [the note](../../verification/2026-12-15-the-drawn-look.md).

## 7. Limits

*   A PDF writes handwriting in Helvetica: it holds only the fonts every reader has
    ([design 22](22-scene-export.md)).
*   The fonts were seen on macOS only.
*   A file of Excalidraw keeps being drawn clean, whatever roughness it writes.
