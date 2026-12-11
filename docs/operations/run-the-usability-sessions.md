---
title: "Run the usability sessions"
type: guide
area: operations
date: 2026-12-11
summary: "How the owner runs the first round of usability sessions on the clickable prototype: who to invite, how to set it, the five tasks, what to note, and how to record the findings."
---

# Run the usability sessions

The first round of usability sessions answers the question of Phase 0, "Do people
understand the studio and the player?", before the studio is built
([the roadmap](../project/roadmap.md#phase-0-proofs)). This guide is for the person who
runs the round, the facilitator: it gives the prototype and how to set it, who to invite,
the five tasks in the words to read aloud, what to note while a person works, and how the
findings become a note. A round is five people, one at a time, about 30 minutes each.

> **Important.** The sessions need people, so the owner runs them. An agent built the
> prototype and wrote this guide; no session has been run yet.

## What the round answers

| Question | Where it comes from | The task that answers it |
|---|---|---|
| How long does a first three-scene story from a template take, and which steps stop people? | [Design 2](../architecture/designs/02-the-studio-and-the-player.md), verification 1 | Tasks 1 to 3 |
| Does a person who prefers text find the story written as text? | Design 2, goal 2 | Task 4 |
| Can a viewer leave the story to explore, and come back to where they left? | Design 2, goal 3 | Task 5 |
| Is the storyboard better as a strip of scenes or as a graph? | Design 2, question 2 | Tasks 1 to 3, half the people with each |

## The prototype

The prototype is one page of the home, the studio and the player, drawn with the light and
dark tokens of `libraries/themes/`: a private artifact of the owner,
[lonely-chart: the clickable prototype for the first sessions](https://claude.ai/artifact/1Q3GztLQVFnnShnupWosQu),
shared with each person for their session. Its code is a prototype's and is not part of the
product: the studio of milestone 2 is built on the real runtime, not on this page.

```mermaid
flowchart LR
    home["Home:<br/>Start a story"] -- "the template" --> studio["Studio:<br/>canvas, inspector,<br/>storyboard, code"]
    studio -- "Present, or<br/>Play from this scene" --> player["Player:<br/>scenes, exploring"]
    player -- "Back to editing" --> studio
    studio -- "lonely-chart" --> home
```

The diagram shows the three screens and the ways between them. Everything a task needs
works. What the prototype leaves out is listed under [Limits](#limits), so a person who
tries it can be told plainly that it is not there yet.

## Set the prototype for a person

1.  Open the prototype and its **Tweaks**, in the section **Session**.
2.  Set **storyboard** to `strip` for the first, third and fifth person, and to `graph` for
    the second and the fourth. The strip shows each scene as a card; the graph shows each
    scene as a rounded node with an arrow to the next.
3.  Leave **theme** at `light` and **startOn** at `home`.
4.  Reload the page before each person: the prototype keeps nothing between loads, so each
    person starts from the same home.

## Who to invite

Five people who have never seen the product, of the people the product is for: someone who
explains complex things to others, such as a teacher, an engineer who presents a system, or
an analyst. At least two should not write code. Five people find most of the problems that
one kind of user meets ([Nielsen and Landauer, 1993](https://www.nngroup.com/articles/why-you-only-need-to-test-with-5-users/));
fix what they find, then run another round, rather than inviting more people to one.

## Run a session

1.  Read the opening, in your own words:

    > Thank you for coming. I am testing a product, not you: if something is hard, that is
    > what I need to learn. Please think aloud as you go, say what you look for and what
    > you expect. I will not help while you work, so that I see what the product does on
    > its own. You can stop at any time.

2.  Read each task aloud, one at a time, and give the person the task on paper. Start a
    timer at the end of each task's words.
3.  Do not help, point or explain. When a person asks, answer "What would you try?". When a
    person has been stuck for three minutes, note it as given up, and set the prototype so
    the next task can start.
4.  After the five tasks, ask the two closing questions.

### The tasks

| Task | Read aloud | Done when |
|---|---|---|
| 1 | "You want to explain how an order placed on a website is saved. Start a new story from a template." | The studio shows the story "An order on the web" |
| 2 | "The middle box is called Service. Call it Orders service." | The canvas shows "Orders service" |
| 3 | "Add a third scene in which the database appears and is in the spotlight." | The storyboard has three scenes, and in the third the database has the thick blue border |
| 4 | "Some people prefer to write stories as text. Find where this story is written as text." | The code panel is open |
| 5 | "Present your story from the start. When the database appears, look at it more closely, then go back to where you were in the story." | The player shows scene 3 again, after the panel "Exploring" was open for the database |

Task 5 depends on task 3: the database appears only in the scene the person added. When
task 3 was given up, set it up before task 5: select the database in scene 3 and choose
**Put it in the spotlight**.

### What to note

For each task, write:

*   the time, from the end of your words to "done when", or that the person gave up;
*   each hesitation longer than about five seconds, and where on the screen the person was
    looking;
*   each error: a click that did something the person did not expect, and what they said;
*   what the person said they expected, in their words.

### The closing questions

1.  "In one sentence, what is this product for?"
2.  "What was the hardest moment, and why?"

## Record the findings

After the round, write a dated note in `docs/verification/`, from
[the template of a record](../contributing/templates/record.md), named for the round, such
as `2026-12-18-the-first-usability-sessions.md`. It holds:

*   the five people, by role and not by name, and which storyboard each saw;
*   a table of the times of each task, with the median;
*   a table of findings, one row each: what was seen, how many of the five met it, and its
    severity, from 1 (cosmetic) to 4 (stops the task);
*   the answer to question 2 of design 2, with the evidence of the two groups;
*   the answers to the closing questions, briefly.

Then run `uv run python tools/check_docs.py --write-timeline`, add the note to
[the register](../verification/README.md), and change the row "Prototype and sessions" of
[the roadmap](../project/roadmap.md#phase-0-proofs) to point at it. A finding that changes
what the studio does goes to design 2.

## Limits

The prototype does only what the tasks need. A person who tries any of these meets nothing
or a plain sentence:

*   One template, and no blank story or story from a prompt or a package.
*   Objects cannot be dragged, resized or connected; **Add an object** places a box, a
    person or a database in the next free place.
*   The code follows the canvas but cannot be typed into.
*   The player moves between scenes without animation, and plays no timeline; **Present**
    and **Play from this scene** open the same player.
*   The canvas has no keyboard navigation, and the prototype is not checked with a screen
    reader. The real player has both
    ([Play a story](../guide/player/play-a-story.md)).

## History

| Date | What changed |
|---|---|
| 2026-12-11 | First written, with the prototype ([the note](../verification/2026-12-11-the-prototype-for-the-sessions.md)). |
