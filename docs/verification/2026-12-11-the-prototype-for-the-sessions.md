---
title: "The prototype for the sessions: home, studio and player in one page, every task of the first round walked through by an agent"
type: record
area: verification
date: 2026-12-11
---

# The prototype for the sessions: home, studio and player in one page, every task of the first round walked through by an agent

**Date:** 2026-12-11.

**What was done:** build step 1 of
[design 2](../architecture/designs/02-the-studio-and-the-player.md), a clickable prototype
of the home, the studio and the player, drawn with the tokens of `libraries/themes/light/`
and `libraries/themes/dark/`, published as a private artifact of the owner:
[lonely-chart: the clickable prototype for the first sessions](https://claude.ai/artifact/1Q3GztLQVFnnShnupWosQu).
An agent then walked through the five tasks of
[Run the usability sessions](../operations/run-the-usability-sessions.md) in Chrome, at
1542 by 784 pixels.

**The result: each of the five tasks can be completed in the prototype, from the home to
the return to the story. The walkthrough found three faults of the prototype, corrected
before this note, and one of the session guide. It says nothing of whether people
understand the product: only the sessions can.**

**What it does not cover:** any person but the agent that built it; Firefox, Safari and a
phone; a screen reader; the dark theme, set by a tweak and not walked through.

## What the prototype holds

| Screen | What works |
|---|---|
| Home | **Start a story** with the one template, "An order on the web", and the empty state of recent stories |
| Studio | The canvas of the selected scene, with objects not shown yet drawn dashed; selecting an object; the inspector of an object (name, description, show it, put it in the spotlight, hide it) and of a scene (title, its actions, remove one); the storyboard as a strip or a graph; **Add scene**; **Add an object**; **Undo**; the code panel, which follows the canvas; the modes Presentation and Whiteboard |
| Player | **Previous** and **Next**, the list of scenes, exploring an object with its relations, and **Return to the story** at the scene left |

The facilitator's tweaks set the storyboard (`strip` or `graph`, for question 2 of design 2),
the theme and the screen to start on.

## The walkthrough

| Task | Result |
|---|---|
| 1. Start from the template | The studio opens at scene 1 with the browser in the spotlight |
| 2. Rename Service | Typing in **Name** renames the object on the canvas and in the code |
| 3. A third scene with the database in the spotlight | **Add scene**, a click on the database, **Put it in the spotlight**: the storyboard shows "1 action" and the canvas the thick border |
| 4. Find the text | **Code** opens `document.lcl` beside the canvas, which shrinks to fit |
| 5. Explore and return | **Present**, **Next** to scene 3, a click on an object opens "Exploring" with a banner; **Return to the story** shows scene 3 as it was |

## What the walkthrough corrected

| Fault | Correction |
|---|---|
| At a window 784 pixels high, the storyboard was cut off below the canvas | The studio and the player fill the window instead of a fixed 900 pixels |
| The relations of an explored object read "It saves it: Database" | They read "Service → Database: saves it" |
| The banner of exploring pushed the canvas down, and disabled buttons looked enabled | The banner lies over the canvas; a disabled button is drawn faint |
| Task 5 of the guide asked to explore the database in scene 2, where it is not shown | The task asks for it when it appears, in the scene the person added |
