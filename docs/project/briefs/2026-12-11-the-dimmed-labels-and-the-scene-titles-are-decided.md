---
title: "The dimmed labels and the scene titles are decided"
type: brief
area: project
date: 2026-12-11
summary: "Under the delegation, with two expert reviews: a spotlight dims the shape and keeps the label readable, and a scene may have a title."
---

# The dimmed labels and the scene titles are decided

The browser playthrough of 2026-12-11 left two questions to the owner: the labels dimmed
behind a spotlight fell below the contrast WCAG 2.2 asks of text, and a scene had no title,
so the player named it after its identifier. This page keeps the two questions as the note
put them, the reviews behind each decision, and each decision with its reasons.

## The instruction, as received

The owner delegated the pending decisions on 2026-12-11
([the delegation](2026-12-11-the-owner-delegates-the-pending-decisions.md)):

> Decida por mim. Use os melhores experts na decisao.

In English: decide for me; use the best experts in the decision. The two questions came
after that brief, in [the note of the browser playthrough](../../verification/2026-12-11-the-browser-playthrough.md),
section "What follows", items 1 and 2, which named them as choices of design 2 and of the
owner. The owner then asked the agent to keep going without asking.

## How it was decided

Each question went to an independent reviewer who read the documents and the code without
the agent's recommendation: an expert in accessibility and information design for the
dimmed labels, and an expert in language design, in the tradition of Elm, Dhall, CUE and
KDL, for the scene titles. Each weighed the options the note named and any better one, and
gave a decision, a contract and the tests that hold it. The agent checked the figures of
each review against the themes and the code before deciding.

## The decisions

### A spotlight dims the shape, and the label stays readable

**Decided: a spotlight dims the shape and the stroke of what it does not name to half
their opacity, and draws the label at full opacity in the muted color of the theme.**

*   **Why not keep it.** WCAG 2.2, success criterion 1.4.3, exempts inactive controls,
    decoration and text that is part of a picture. The context behind a spotlight is none of
    these: the narration refers to it and the viewer places the focus by it. The outline
    serves a screen reader, not a person with low vision who reads the canvas.
*   **Why not raise the opacity.** A connector label reaches 4.5:1 only at an opacity of
    0.87, which leaves almost nothing of the spotlight, and Mayer's signaling principle
    needs the focus to stand out.
*   **What keeps the focus.** The focus stroke, the shapes at half opacity, and the labels,
    which fall from 15.93:1 to 6.32:1 in light and from 11.85:1 to 7.23:1 in dark. The dark
    gap is smaller, and the first usability session watches it.
*   **The dimmed shapes.** They stay at 2.31:1 in light and 2.73:1 in dark against the
    canvas. Success criterion 1.4.11 asks 3:1 of a graphic that is needed to understand,
    and the labels, which pass, carry the same information.

Built on 2026-12-11 with the check that holds it: the browser playthrough counts every
label, and the lowest is 6.05:1 in light and 7.23:1 in dark
([the note](../../verification/2026-12-11-the-spotlight-keeps-its-labels-readable.md)).

### A scene may have a title

**Decided: a scene takes an optional `title`, a text, right after `id`. The plan writes it,
and the player keeps naming a scene after its identifier only when it has none.**

*   **It matches the language.** Every part a person reads has `title` right after `id`:
    required on the document, optional on an entity, a component and a story. The scene is
    the only one the player names without it.
*   **A rule cannot recover it.** An identifier holds lowercase letters, digits and hyphens,
    so `what-tcp-ip-implements` cannot become "What TCP/IP implements": the slash is gone,
    and a list of acronyms would be a hidden rule tied to English that fails in a document
    whose `language` is another.
*   **A screen reader needs it.** The outline and the player's announcements speak the
    scene's name, and "tcp ip" read aloud is two odd syllables.
*   **Optional, not required.** Requiring it would make every document invalid and would
    differ from an entity and a story. A short identifier is a fine name for a draft.
*   **Cheap to reverse.** It adds one optional key under `lcl: 1.0`, as the keys of groups
    were added, no language release is cut, and the plan's form is at version 0.

The contract: the key `title`, a text, optional, in the order `id`, `title`, `view`,
`covers`, `actions`, `choices`, `next`, `from-checkpoint`, which the formatter keeps; the
plan's `Scene.title`, a string or null, always written; and the player's name of a scene,
its title or else its identifier as words. It is built in its own branch, from a fixture.

## What it changed

*   [The runtime and the player](../../architecture/runtime-and-player.md) and
    [the player's reference](../../reference/player.md): the spotlight, `NodeFrame.dimmed`
    and the contrast check.
*   The showroom gives the contrast of a dimmed label under each theme's colors.
