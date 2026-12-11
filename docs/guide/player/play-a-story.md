---
title: "Play a story"
type: guide
area: player
date: 2026-12-11
summary: "Start the player from the repository, open a plan, follow a story with the controls and the keyboard, take a choice and reduce motion."
---

# Play a story

The player plays the plan of a story: it draws each scene on a canvas, moves time forward on
one clock, and describes what is shown in an outline beside the canvas. This page builds the
plan of the OSI Model, opens it in the player, and follows it with the controls and the
keyboard. The player runs here from a clone of the repository; to give a story to someone
who has no clone, write its offline file ([Share a story as one file](share-a-story-as-one-file.md)).

## What it does

The player reads the plan that [`lonely-chart build`](../language/build-a-plan.md) writes. It
draws the frame at the current time of the current scene, and it draws the same frame for
the same time whether the viewer played, paused, jumped or went back, because every frame is
computed from the plan and the time alone
([the runtime and the player](../../architecture/runtime-and-player.md)).

```mermaid
flowchart LR
    doc["document.lcl"] -- "lonely-chart build" --> plan["document.plan.json"]
    plan -- "?plan=, Open a plan<br/>or dropped on the page" --> player["the player"]
    player --> canvas["the canvas<br/>(SVG)"]
    player --> outline["the outline<br/>(text, read aloud)"]
```

The diagram shows the way from a document to what a viewer sees: the command line writes the
plan, and the player gives the same story twice, as a drawing and as text.

## Start the player

The player needs Node 22 or later and pnpm, as
[the development guide](../../contributing/development.md#set-up-the-repository) installs them.
Build the plan of the OSI Model, then start the development server of the player:

```bash
cargo run -q -p lonely-chart -- build examples/golden/osi-model
pnpm install
pnpm player
```

```text
Wrote `examples/golden/osi-model/document.plan.json`.
Checked 1 file: no problems. Built 1 plan.

  VITE v8.4.2  ready in 75 ms

  ➜  Local:   http://127.0.0.1:5173/
```

The server listens on the loopback address only, so no other machine reaches it.

## Open a plan

Give the player the address of the plan in `?plan=`. While developing, the server gives every
plan of the repository at `/plans/<path from the root>`:

```text
http://127.0.0.1:5173/?plan=/plans/examples/golden/osi-model/document.plan.json
```

The server gives only a file whose name ends in `.plan.json` and that lies inside the
repository once its links are resolved. Any other path answers 404, so the address cannot be
used to read another file of the machine.

Without `?plan=`, the player says how to make a plan and offers the button **Open a plan**,
which reads a plan from a file you choose. The file stays in the browser: nothing is sent.

You can also drag the plan from the file manager and drop it anywhere on the page. While the
file is over the page, a dashed frame says "Drop the plan to play it"; dropping it plays it
at once, with the page's title set to the document's. A plan dropped while another story
plays takes its place. **Open a plan** stays the way to open a file with the keyboard.

The page takes one file whose name ends in `.json`, as `<name>.plan.json` does. Anything else
is refused before it is read, and the page says why, with **Open a plan** to try again.
Dropping the source of the document instead of its plan gives:

```text
This plan cannot be played
The file document.lcl is not a plan. A plan is the file that lonely-chart build writes, named <name>.plan.json.
Open another plan, or drop one on this page.
```

When the plan cannot be played, the player says why instead of drawing. A plan written by
another version of the compiler gives:

```text
This plan cannot be played
This plan has the form 1, and this player reads the form 0. Build the document again with the same version of lonely-chart as the player.
```

## Follow the story

The page has the canvas on the left, the controls under it, and on the right the outline of
the scene and the list of scenes.

| Control | What it does |
|---|---|
| **Play** / **Pause** | Starts and stops the clock. At the end of a scene the story goes on to the next one |
| **Previous** | Goes to the start of the scene; at its start, to the scene before |
| **Next** | Goes to the start of the next scene, or to the end of a scene that ends in a choice |
| **Restart** | Goes to the start of the story |
| **Reverse** | When pressed, **Play** runs the story backward: past the start of a scene it goes on from the end of the scene before, and it stops at the start of the story |
| The speed menu | Plays at 0.5×, 1×, 1.5× or 2×; the frames are the same at every speed, only the clock runs faster or slower |
| The time slider | Shows and sets the time in the scene; moving it pauses |
| **Reduce motion** | Plays the reduced form of every transition: cuts and short crossfades instead of movement |
| The list of scenes | Goes to a scene by the shortest way from the start of the story |

The keyboard does the same, from anywhere on the page except a field:

| Key | Action |
|---|---|
| Space or K | Play or pause |
| Right arrow or L | Next |
| Left arrow or J | Previous |
| Home | Restart |
| R | Reverse on or off |
| `<` or `>` | Slower or faster, by one speed of the menu |

**Reduce motion** starts checked when the system asks for reduced motion
(`prefers-reduced-motion`), and the viewer can change it at any time.

To watch a step again, press **Reverse** and **Play**: the story plays backward through the
same frames, and the outline takes back each step as its time passes. Choices are not shown
while the story passes backward through the end of a scene; it stops at the start of the
story. At 2×, the OSI Model plays backward from its end to its start in 10.8 seconds
([the note](../../verification/2026-12-11-speed-and-reverse.md)).

## Read the outline

The outline gives in words what the canvas shows, for a viewer who cannot see it or who
prefers to read. It names the scene, lists what is shown, and lists what the scene does, step
by step, as far as the current time. At 3 seconds into "Down the sender" it reads:

```text
Down the sender
Shown: Sender, Application, Presentation, Session, Transport, Network, Data link, Physical, Receiver, The cable between the two hosts, The message
In this scene:
1. Shows The message.
2. Points at Application, The message.
3. Moves The message.
...
10. Points at Network, The message.
```

The title of the scene is announced by a screen reader when the scene changes.

## Move around the canvas with the keyboard

The canvas can be read object by object without a mouse. Press Tab until the canvas has the
focus (it comes before the controls); a frame is drawn around it, and a dashed ring around
its first object. Then:

| Key, on the canvas | Action |
|---|---|
| Up, Down, Left, Right arrow | Move the ring to the nearest object that way, keeping to the row or the column when there is one |
| O | Open the outline: the focus moves to it, to read the whole scene |
| Tab | Leave the canvas for the controls; the ring hides and keeps its place |

While the canvas has the focus, the arrows move the ring and not the story; Space still plays
and pauses. A screen reader says each object as the ring reaches it. At the end of "Down the
sender", pressing Tab to the canvas, Down seven times and Right once says, in turn:

```text
Sender.
Application.
Presentation.
Session.
Transport.
Network.
Data link.
Physical, pointed at.
The message: 0110 1001 0011 1010 1100 0101, pointed at.
```

"Pointed at" marks what a spotlight names, which the canvas shows with a solid stroke; the
ring of the keyboard is dashed and stands outside the object. Down from the message reaches
"The cable between the two hosts", and one more Down says "Nothing further down." The ring
stays on its object while the story plays, as long as the object is shown.

## Take a choice

A scene that ends in a choice stops there, and the choices appear as buttons above the
controls. Fixture 09 offers two at the end of its first scene:

```bash
cargo run -q -p lonely-chart -- build tests/fixtures/valid/09-checkpoints-and-choices
```

```text
http://127.0.0.1:5173/?plan=/plans/tests/fixtures/valid/09-checkpoints-and-choices/document.plan.json
```

Press Right arrow to reach the end of "Scheduling", then choose **What if the Pod fails?**.
The story plays "Failure", then "Summary". The keyboard focus moves to **Play**, so Space goes
on with the story. "Summary" starts from the end of "Scheduling", as the document asks with
`from-checkpoint`, so it looks the same whichever choice led to it.

## See it in light or dark

The player draws in the light theme, or in the dark theme when your system asks for a dark
appearance. To see the dark theme, set the appearance of the system to dark: on macOS,
**System Settings**, **Appearance**, **Dark**; on Windows, **Settings**, **Personalization**,
**Colors**, **Choose your mode**, **Dark**. The page changes at once, and the story stays at
the same scene and time, playing if it was playing. Both themes keep every text and every
line readable: the contrast of each pair of colors is recorded and checked by a test
([the dark theme](../../verification/2026-12-11-the-dark-theme.md)).

## Limits

*   **The development server runs only from a clone of the repository.** Outside it, play a
    folder with `lonely-chart serve` ([Preview a folder with serve](preview-a-folder-with-serve.md))
    or a story's offline file ([Share a story as one file](share-a-story-as-one-file.md)).
*   **A viewer follows the story but does not explore it.** Selecting an entity, drilling
    down and returning to a checkpoint (the "Exploring" state of
    [design 2, contract 2](../../architecture/designs/02-the-studio-and-the-player.md#3-contracts))
    are not built.
*   **The arrow keys reach objects, not their parts or their connectors.** The relations
    between objects are named in the outline. Selecting an object to explore it is part of
    exploring, which is not built.
*   **No control of the page chooses the theme;** it follows the system. Forced colors, the
    high contrast mode of Windows, are not handled.
*   **A label smaller than 6 pixels on the screen is not drawn,** so a small window shows
    fewer labels. The outline still names every object.
*   **A dropped plan does not change the address.** Reloading the page plays the plan of
    `?plan=` again, or shows the empty state. A dropped file that cannot be played replaces
    the story that was playing with the message.
*   **The offline file and `lonely-chart serve` play only their own plan.** A file dropped on
    them is left to the browser, which opens it in place of the page.

## What was measured

On 2026-12-11, in Chrome 158 on the owner's laptop, the OSI Model played from start to end in
21.9 seconds with a median of 8.3 milliseconds between animation frames and 2 of 2,619
intervals above 17 milliseconds. Drawing one frame took 0.106 milliseconds on average. The
player is 11.1 kilobytes compressed without content
([the note](../../verification/2026-12-11-the-player-plays-the-osi-model.md)).

## Related pages

*   [The player](../../reference/player.md): every control, key, message and public function.
*   [The runtime and the player](../../architecture/runtime-and-player.md): how a frame is
    computed from the plan and the time.
*   [Build a plan](../language/build-a-plan.md): how the plan is written.
*   [Share a story as one file](share-a-story-as-one-file.md): the offline file of a story.
*   [Design 2](../../architecture/designs/02-the-studio-and-the-player.md): the player as
    specified.

## History

| Date | What changed |
|---|---|
| 2026-12-11 | A plan can be dropped on the page to play it, with an invitation while it is dragged and a message for a file that is not a plan ([the note](../../verification/2026-12-11-a-plan-dropped-on-the-page.md)). |
| 2026-12-11 | The canvas is navigable with the keyboard: the arrow keys move a ring between its objects, and O opens the outline ([the note](../../verification/2026-12-11-the-canvas-by-keyboard.md)). |
| 2026-12-11 | The dark theme, followed from the system's appearance ([the note](../../verification/2026-12-11-the-dark-theme.md)). |
| 2026-12-11 | `serve` is built: the limit on the development server points to it ([the note](../../verification/2026-12-11-serve.md)). |
| 2026-12-11 | Speed and reverse: the controls **Reverse** and the speed menu, and the keys R, `<` and `>` ([the note](../../verification/2026-12-11-speed-and-reverse.md)). |
| 2026-12-11 | The offline file is built: the limit "runs only from a clone" now points to it ([Share a story as one file](share-a-story-as-one-file.md)). |
| 2026-12-11 | First written, with the player of milestone 1 ([the note](../../verification/2026-12-11-the-player-plays-the-osi-model.md)). |
