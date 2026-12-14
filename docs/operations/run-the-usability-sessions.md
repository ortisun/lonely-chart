---
title: "Run the usability sessions"
type: guide
area: operations
date: 2026-12-12
summary: "How the owner runs usability sessions on the built studio: how to set it for each person, who to invite, the six tasks to read aloud, what to note, and how to record the findings."
---

# Run the usability sessions

A round of usability sessions answers the question of Phase 0, "Do people understand the
studio and the player?", on the studio and the player as they are built
([the roadmap](../project/roadmap.md#phase-0-proofs)). This guide is for the person who
runs the round, the facilitator: it gives how to set the studio for each person, who to
invite, the six tasks in the words to read aloud, what to note while a person works, and
how the findings become a note. A round is five people, one at a time, about 40 minutes
each.

> **Important.** The sessions need people, so the owner runs them. An agent wrote this
> guide and walked every task with a script; no session with a person has been run yet.

## What the round answers

| Question | Where it comes from | The task that answers it |
|---|---|---|
| How long does a first three-scene story take, and which steps stop people? | [Design 2](../architecture/designs/02-the-studio-and-the-player.md), verification 1 | Tasks 1 to 3 |
| Does a person who prefers text find the story written as text, and change it there? | Design 2, goal 2 | Task 4 |
| Can a viewer leave the story to explore, and come back to where they left? | Design 2, goal 3 | Task 5 |
| Does a storyboard that is a filmstrip with lanes show where a choice leads? | Design 2, question 2, answered for the first build by [design 10](../architecture/designs/10-the-studio.md), decision 20 | Task 6 |

## What the person uses

The studio and the player of the product, served by `lonely-chart serve` on the
facilitator's computer, in Google Chrome. Nothing is a prototype: what a person makes is a
file in a folder, which the facilitator keeps after the session.

```mermaid
flowchart LR
    home["Home page:<br/>templates and documents"] -- "Start, with a title" --> studio["Studio:<br/>canvas, code, inspector,<br/>storyboard"]
    studio -- "Play" --> player["Player:<br/>scenes, exploring"]
    studio -- "All documents" --> home
    home -- "Play" --> player
```

The diagram shows the three pages a person meets and the ways between them. What the
studio does not do yet is listed under [Limits](#limits), so a person who tries it can be
told plainly that it is not there yet.

## Set the studio for a person

1.  **Make a folder for the person**, named by the order of the session and not by the
    person, such as `session-1`, and copy the golden presentation Kubernetes Internals into
    it, with the diagrams it reads, for task 6:

    ```bash
    mkdir -p sessions/session-1
    cp -R examples/golden/kubernetes-internals sessions/session-1/
    ```

2.  **Serve it.** Run `lonely-chart serve sessions/session-1`, and open the address of the
    line "Open ... to start a story or edit one in the studio", which ends in `/studio/`, in
    a new Chrome window. The home page lists Kubernetes Internals under **Your documents**.
3.  **Start from the same state for each person.** Use a new Chrome profile, or a guest
    window, for each session: the studio keeps the sizes of its regions and the state of
    the first steps in the browser, and the next person must not see them.
4.  **Leave the theme to the system**, light, and the window at 1440 by 900 pixels or
    larger.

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
    person has been stuck for three minutes, note it as given up, and set the story so the
    next task can start, as each task says.
4.  After the six tasks, ask the two closing questions.

### The tasks

| Task | Read aloud | Done when |
|---|---|---|
| 1 | "You want to explain how tea is made. Start a new story, with nothing in it yet, called How tea is made." | The studio shows the story How tea is made, with its first steps |
| 2 | "Put a kettle on the canvas, with the words Kettle on it." | The canvas shows a box that says Kettle |
| 3 | "Add a second scene in which a teapot appears, connected to the kettle, and a third in which a cup appears, connected to the teapot." | The storyboard shows three scenes; the second reveals the teapot and its connector, the third the cup and its connector |
| 4 | "Some people prefer to write stories as text. Find where this story is written as text, and change the title of the first scene there to Boil the water." | The first card of the storyboard says Boil the water |
| 5 | "Play your story from the start. When the teapot appears, look at what it is connected to, then go back to where you were in the story." | The panel **Exploring** was open for the teapot, and the player shows again the scene and time it waited at |
| 6 | "Go back to all your documents and open Kubernetes internals. After the scene that asks a question, which scenes can a viewer go to, and where does each lead back?" | The person names A container crashes and A node is lost, each returning to Every part is a loop, and Continue to Every part is a loop |

When task 3 was given up, set it before task 5: in the code, add the scenes of
[the story in code](../guide/studio/edit-a-document-in-code.md#write-what-the-canvas-makes),
Brew the tea and Pour a cup, with their entities, relations and boxes. When task 1 was
given up, start the story for the person from the blank template, with the title How tea is
made.

The words of a task never name a control: "start a new story", not "press Blank". A person
who finds the control is the finding.

### What to note

For each task, write:

*   the time, from the end of your words to "done when", or that the person gave up;
*   each hesitation longer than about five seconds, and where on the screen the person was
    looking;
*   each error: a click or a key that did something the person did not expect, and what
    they said;
*   whether the person used the canvas, the inspector, the code or the first steps, in the
    order they tried them;
*   what the person said they expected, in their words.

Keep the folder of the session: the file the person made shows what each gesture wrote.

### The closing questions

1.  "In one sentence, what is this product for?"
2.  "What was the hardest moment, and why?"

## Record the findings

After the round, write a dated note in `docs/verification/`, from
[the template of a record](../contributing/templates/record.md), named for the round, such
as `2026-12-18-the-first-usability-sessions.md`. It holds:

*   the five people, by role and not by name, and the version of the product, from
    `lonely-chart --version` and the commit of `develop`;
*   a table of the times of each task, with the median;
*   a table of findings, one row each: what was seen, how many of the five met it, and its
    severity, from 1 (cosmetic) to 4 (stops the task);
*   the answer to question 2 of design 2, the filmstrip, from task 6;
*   the answers to the closing questions, briefly.

Then run `uv run python tools/check_docs.py --write-timeline`, add the note to
[the register](../verification/README.md), and change the row "Prototype and sessions" of
[the roadmap](../project/roadmap.md#phase-0-proofs) to point at it. A finding that changes
what the studio does is a correction on a branch, with the note as its reason; a finding
that changes a decision goes to design 10.

## Limits

The studio does not yet do everything a person may try. A person who tries any of these
meets nothing, or a sentence that says so:

*   The tool **Box** adds a rectangle; another shape is chosen in the inspector, and a
    drawing such as a user, a server or a cylinder is placed from the asset drawer. There
    is no command palette and no menu of shapes; the tool **Arrow** joins two boxes and
    draws no free line.
*   The storyboard adds and reorders scenes but does not delete them; a scene is deleted in
    the code, and renamed in the inspector.
*   A story starts from the four templates of the home page, not from a prompt, a
    repository or a package.
*   **Play** opens the player in the same tab; the studio has no presenter view.
*   The canvas is not yet checked with a screen reader; the player is
    ([Play a story](../guide/player/play-a-story.md)).

## Related pages

*   [Start a story from the home page](../guide/studio/start-a-story-from-the-home-page.md),
    the path of tasks 1 to 3.
*   [Edit a document in code](../guide/studio/edit-a-document-in-code.md), the path of task 4.
*   [Play a story](../guide/player/play-a-story.md#explore-an-entity), the path of task 5.
*   [Tell the story in the storyboard](../guide/studio/tell-the-story-in-the-storyboard.md),
    the path of task 6.
*   [The same story twice](../verification/2026-12-12-the-same-story-twice.md), the tasks
    walked by a script.

## History

| Date | What changed |
|---|---|
| 2026-12-13 | The tools Box and Arrow, and what they do not do. |
| 2026-12-12 | Rewritten for the built studio and player: a folder and a Chrome profile for each person, six tasks from a blank story to a choice in Kubernetes Internals ([the note](../verification/2026-12-12-the-same-story-twice.md)). |
| 2026-12-11 | First written, with the prototype ([the note](../verification/2026-12-11-the-prototype-for-the-sessions.md)). |
