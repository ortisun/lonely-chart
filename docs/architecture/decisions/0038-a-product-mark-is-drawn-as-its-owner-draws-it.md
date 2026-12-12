---
title: "0038: A product mark is drawn as its owner draws it"
type: decision
area: architecture
number: 38
status: accepted
date: 2026-12-12
---

# 0038: A product mark is drawn as its owner draws it

Status: accepted on 2026-12-12 by an agent. The owner had told agents to build the whole
roadmap and decide with experts
([the brief](../../project/briefs/2026-12-12-the-owner-asks-to-build-everything.md)). An
independent reviewer, an expert in trademark-aware design systems and in renderers, read
the change without a recommendation first. The record changes Decisions 6 and 7 of
[design 27](../designs/27-technology-icons-and-brand-marks.md), which were drafted the same
day and never built.

**Context.** Design 27 planned the marks of products, such as Kafka, Google Cloud or Python,
the way every asset is drawn. Each would be in the theme's single color, or in its brand
color when an appearance writes `stroke: brand`, and only where that color stands out. The
plan rested on the claim that "most brand guidelines allow a one-color version of a mark".
The first build step read the owners' own pages before taking a mark, and found the claim
too broad.

*   The ASF's trademark FAQ asks a site that shows an Apache product's logo to "use the
    unmodified ASF product logo". It says not to change the logo's appearance except where
    printing requires it.
*   Broadcom keeps the RabbitMQ logo "solely for use by Broadcom in its unaltered form".
*   The terms of the AWS and Azure icons forbid changing their colors.
*   Simple Icons, the source the design planned to take marks from, gives the symbol of
    Kafka without its word. The ASF publishes only the whole logo, the symbol with "kafka"
    ([the note](../../verification/2026-12-12-product-marks.md)).

**Problem.** A mark drawn in a theme's color, or cut out of its owner's logo, is a modified
logo. That is what the owners ask others not to show. A story that shows Kafka refers to
the product, and its author relies on nominative use. That use holds for an unaltered mark,
not for one the tool redraws. The rule had to be settled before the first mark entered.
Every set, the plan, the renderer and the drawer carry it, so it is expensive to reverse
once stories depend on it.

**Decision.**

*   **The drawing.** A mark of an official set is its owner's published logo, with nothing
    changed. It is taken from the owner's own files, symbol and word together when that is
    how the owner publishes it. A mark is never a symbol cut from a logo or a path redrawn by
    a third party.
*   **The manifest.** The entry of a mark gives `trademark: true`, `owner`, `color` and the
    address of the owner's `guidelines`.
*   **The color.** The player, the drawer and the showroom draw a mark in its owner's color,
    whatever the theme. An appearance cannot change it: `stroke` and `stroke-width` on a mark
    are the error `LCL-R061`.
*   **The plate.** When the mark's color has less than 3:1 against what is behind it (WCAG
    2.2, success criterion 1.4.11), the mark stands on a plate. What is behind it is the
    view's background, or the drawer's surface and its color under the pointer. The plate is
    whichever of the theme's text and canvas colors has the more contrast with the mark.
*   **The clear space.** A mark keeps a clear space of an eighth of its longer side inside
    its box, plate or not. So it does not spill over the box that selection and layout read,
    and it keeps its size when the theme changes.
*   **The spotlight.** The spotlight does not recolor a mark. It draws a ring of its color
    around the clear space, and dimming fades the mark and its plate together.
*   **What is left out.** A mark that cannot be drawn this way is not in an official set:
    a logo in several colors, or one whose owner allows no use. A story names that product
    in the `text` of a concept.

**Alternatives.**

*   **The theme's color, with `stroke: brand` (the plan).** Not taken: it modifies the logo,
    which the ASF and Broadcom ask others not to do.
*   **Refuse to show a mark where its color fails.** Not taken: a story would break when its
    viewer switches to the dark theme, and Kafka's black fails on every dark canvas.
*   **The owner's color, ignoring contrast.** Not taken: the black mark disappears on the
    dark canvas, at 1.09:1.
*   **A `stroke` that the player ignores on a mark.** Not taken: a key that does nothing
    misleads the author. A warning would let a recolored mark through in other renderers,
    and the reviewer advised the error.
*   **The symbol alone, from Simple Icons.** Not taken where the owner publishes only the
    whole logo, because cropping is a modification. Simple Icons stays a source for the
    marks whose owners publish a symbol alone, each read at the owner's files first.

**Consequences.**

*   The marks of a story do not take its color. Color tells a state or a category apart on
    the concepts, which still take `stroke`.
*   Marks published in several colors need the drawing with a paint for each path that
    Decision 18 of design 27 plans for sets of an author's own. Until a golden presentation
    needs one, the official sets hold none (design 27, Question 2). Apache Pulsar waits for
    that.
*   A wide logo, such as Kafka's of 2 by 1, needs a wide box. The logo carries the product's
    name, so the box needs no `text`.
*   The plan carries `mark` with its owner and color, so a player draws it without the
    manifest. `make assets` refuses a mark without `owner`, `color` and `source`, and the
    showroom refuses one whose color it cannot read.
*   The trademark notice and the license text that the ASF and the Apache License ask for
    belong in a story's credits and on export, Build step 8 of design 27. Until it is built,
    the set's README carries them.
*   Each new mark is read at its owner's files and rules on the day it enters, in a note of
    `docs/verification/`.
