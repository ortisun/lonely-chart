---
title: "Tell the story in the storyboard"
type: guide
area: studio
date: 2026-12-12
summary: "Read the scenes of a story as cards, choose the scene and the moment the canvas shows, add an action there, move a scene with the keyboard, and see where the problems are."
---

# Tell the story in the storyboard

The storyboard stands under the studio's canvas and shows the scenes of a story as a row of
cards, in the order the story plays them. A card says the scene's number, its name, its
view, how many steps it shows, how long it lasts and how many problems it has. You choose a
card to see its scene on the canvas and in the inspector, and you move a card with the
keyboard to change the order of the story, as one step of undo. Inside a scene, the
inspector's **In this scene** lists its actions, the canvas shows the moment after the one
you choose, and buttons add an action at that moment, for the scene or for the box selected.
This page walks the OSI Model's six scenes, steps through the actions of one, adds an action,
moves a scene, and lists what can go wrong. It starts where
[Open a document in the studio](open-a-document-in-the-studio.md) ends: `serve` running and
the OSI Model open.

## What a card says

```mermaid
flowchart LR
    plan["the plan<br/>stories, scenes, steps"] -- "each scene" --> card["a card<br/>number, name, view,<br/>steps, length"]
    diag["the diagnostics<br/>each with its path"] -- "inside the scene's path" --> card
    card -- "a click, the arrows" --> canvas["the canvas and the inspector<br/>show that scene"]
    card -- "Space, the arrows, Space" --> core["the editor's core<br/>one move of the scene"]
```

The diagram shows where a card's words come from. The storyboard reads the plan the
compiler gives, so a card counts what a viewer sees: its **steps** are the actions that show
something, a `wait` being time rather than a step, and its **view** is the one it names or
the one the scene before leaves it in. A diagnostic whose path falls inside the scene is
counted on its card.

## Choose the scene the canvas shows

1.  **Read the row of cards.** The OSI Model has six: Seven layers, Two hosts, Down the
    sender, Across the cable, Up the receiver and What TCP/IP implements. The first is
    chosen, outlined in the accent color.
2.  **Click Across the cable.** The canvas draws the end of that scene, after the scenes a
    viewer passes through to reach it, and the top bar says "Across the cable". The
    inspector, with nothing selected, shows **This scene**: its title, and its **View**,
    which says "hosts, from before" because the scene names none.
3.  **Press the arrow right.** With the focus on a card, the arrows choose the scene after
    or before, Home the first and End the last.

![The studio with the card Across the cable chosen in the storyboard under the canvas: the canvas draws the two hosts with the message on the cable, the top bar says Across the cable, the inspector shows This scene with View hosts, from before, and six cards each say their view, steps and length](../../assets/studio/storyboard-light.jpg)

## Step through the actions of a scene

With nothing selected, the inspector shows **In this scene** under the scene's fields: one
row an action, in the order of the timeline, each saying what it does and when, such as
"Reveal Application, at 0.5 s · 400 ms", and a last row, "The end of the scene", which is
chosen at first. A `wait` is time, not an action, so it has no row.

1.  **Click Reveal Application.** The canvas draws the moment after that action: the title
    and 7 Application, the other layers not revealed yet. Its name says "The canvas: Seven
    layers, after Reveal Application", the status line says "The canvas shows the moment
    after Reveal Application, at 0.9 seconds.", and the code selects the action's text,
    `reveal: {target: application, duration: 400ms}`.
2.  **Press the arrow down.** The next action is chosen, Reveal Presentation, and the canvas
    follows. The arrow up goes back, Home goes to the first action and End to the end of
    the scene.
3.  **Choose another card.** The new scene opens at its end. Selecting a box replaces the
    list with the actions for that box (see the next section), and the canvas stays at the
    moment chosen.

Choosing a moment writes nothing: it is where the studio looks, like the zoom.

![The studio with Reveal Application chosen under In this scene: the canvas shows only the title and 7 Application, the code selects the line of that reveal, and the inspector lists the eight reveals of Seven layers with their times](../../assets/studio/moment-light.jpg)

## Add an action at the moment shown

Under the list, **In this scene** says where a new action goes, "New actions go after
Reveal Application." or "New actions go at the end of the scene.", and offers buttons. Each
button adds one item to the scene's `actions`, after the item that holds the moment chosen
(a `together` group counts as one item), as one step of undo; the canvas then shows the
moment after the new action and the code selects its text.

| Selected | The buttons | What each adds |
|---|---|---|
| Nothing | Wait 1 second, Zoom out to the whole view, Add a choice | `wait: 1s`, `zoom: {}`; Add a choice adds a scene and a choice, see [Add a choice](#add-a-choice) |
| One box of the view on screen | Show it or Hide it, Put it in the spotlight, Move it, Change its state, Zoom to it | `reveal: <box>` when the box is not seen at that moment, otherwise `hide: <box>`; `spotlight: <box>`; `move: {target: <box>, to: [x, y]}` ending where the box stands; `set-state: {target: <box>, state: <next>}`, the state after the one it has then; `zoom: {target: <box>}` |

Move it is offered when a drag could move the box, and Change its state when its entity has
a component with two states or more. The box is named as the text names it: its entity, or
the `id` of its appearance.

1.  **Click the card Down the sender**, then the row **Move The message to 560, 270**.
2.  **Click the message.** **In this scene** says "New actions go after Move The message to
    560, 270." and offers Hide it, Put it in the spotlight, Move it, Change its state and Zoom
    to it.
3.  **Click Move it.** The status line says "Added Move The message to 560, 270. Drag it to
    where the move takes it.", and the code gains, after the first move:

    ```yaml
    - move: {target: message, to: [560, 270]}
    ```

4.  **Drag the message 80 pixels to the right.** The new move is the one that places it at
    the moment shown, so the drag changes its `to`: `to: [860, 270]`
    ([Drag a box that a move places](select-and-move-on-the-canvas.md#drag-a-box-that-a-move-places)).
    Play shows the message go down to the Presentation layer, then slide right.

Two steps of undo take back the drag and the move.

![The studio after Move it and a drag: the code selects the added move with to: [860, 270] after the first move of the message, and the inspector's In this scene offers Hide it, Put it in the spotlight, Move it, Change its state and Zoom to it](../../assets/studio/add-action-light.jpg)

## Follow the lanes of a choice

A story that offers a choice shows it as a branching filmstrip
([design 10](../../architecture/designs/10-the-studio.md), decision 20). The row is the main
path, the scenes as the story plays them; at a choice, it goes on to the scene the other
choices come back to. Each other choice is a lane under the row, starting under the card
after the scene that offers it, with dashed cards: the first says the choice, in the accent
color, and the last says the scene the lane returns to, "then: Every part is a loop". A card
keeps its number in the order written.

1.  **Open Kubernetes Internals** and make the storyboard taller with its divider, or press
    the arrow up on the divider, until the lanes show. The hint reads "The arrows choose a
    scene, down and up into the lanes of a choice; Space picks a scene of the main row up to
    move it."
2.  **Click the card Into a Pod**, scene 8, "3 choices". The row goes on to 11 Every part is
    a loop; under it stand 9 A container crashes, after "What if a container crashes?", and
    10 A node is lost, after "What if a node is lost?", both "then: Every part is a loop".
3.  **Press the arrow down.** A container crashes is chosen, and a screen reader says "Scene
    9 of 12, A container crashes, view pod · 7 steps · 3.8 s, after the choice "What if a
    container crashes?", then Every part is a loop". The arrow down again goes to the next
    lane; the arrow up goes back, lane by lane, to Into a Pod.

Space on a card of a lane moves nothing and says "A node is lost follows a choice, so it
stays in its lane. Change where the choice leads in the code."

![Kubernetes Internals in the studio with a tall storyboard: Into a Pod chosen on the row, Every part is a loop after it, and under it two dashed lanes, What if a container crashes? and What if a node is lost?, each ending with then: Every part is a loop](../../assets/studio/lanes-light.jpg)

## Add a choice

With nothing selected, **Add a choice** gives the scene on screen another way, as one step
of undo: a new scene, Another way, written right after it, which returns to where the story
goes on, and a choice that leads to it. A scene that offered no choice gains two, Continue
to the way on and Another way; a scene that offered choices gains one more, Another way 2,
and so on. The new scene shows in a lane under the scene, and the canvas, the storyboard
and the code go to it.

1.  **Click the card Two hosts**, with nothing selected.
2.  **Click Add a choice.** The status line says "Added the choice Another way to Two hosts:
    it leads to the new scene Another way, which returns to Down the sender. Change their
    words in the code.", and the code gains:

    ```yaml
            choices: [{label: Continue, scene: down-the-sender}, {label: Another way, scene: another-way}]

          - {id: another-way, title: Another way, next: down-the-sender, actions: [{wait: 1s}]}
    ```

3.  **Write the words.** Change the labels of the choices and the title of the new scene in
    the code or, for the title, in the inspector; then add its actions from **In this
    scene**.

At the end of the story there is nowhere to come back to, so Add a choice says "What TCP/IP
implements ends the story, so a choice would have nowhere to come back to. Add a scene after
it first." A `next` the scene writes gives way to its choices.

![The studio after Add a choice on Two hosts: the code shows the two choices and the new scene Another way, the storyboard shows Another way in a dashed lane under Down the sender ending with then: Down the sender, and the canvas shows the new scene](../../assets/studio/add-choice-light.jpg)

## Add a scene

Press **Add a scene** at the head of the storyboard. The studio writes a scene right after
the one on screen, in the same view, with no action yet, and shows it: the storyboard
chooses its card and the canvas shows where the scene before it ends. In a blank story about
tea, with First scene on screen:

```text
Added Scene 2 after First scene. It starts where First scene ends; add a box, or move one, to show something new.
```

```yaml
      - id: scene-2
        title: Scene 2
        view: canvas
        actions: []
```

A box added now, with the tool **Box** or R and a click, is revealed in Scene 2, so a viewer sees it arrive
there. When the scene on screen writes `next`, as a scene of a choice's way does, the new
scene takes its `next` over, so the story still returns where it did. One undo takes the
scene back.

## Move a scene

1.  **Press End, then Space.** Space picks up the last card, What TCP/IP implements. The
    status line says "Picked up What TCP/IP implements, scene 6 of 6. The arrows move it,
    Space puts it down, Escape cancels."
2.  **Press the arrow left twice.** The card moves two places, dashed and raised, and the
    status line says "What TCP/IP implements, now scene 4 of 6." Nothing is written yet.
3.  **Press Space.** The card is put down: the status line says "Moved What TCP/IP
    implements to scene 4 of 6.", the scene's text moves in the code, and the file is saved
    one second later.
4.  **Press Ctrl Z, Cmd Z on a Mac.** The move is one step of the history, with the drags,
    the inspector's edits and the typing of the code.

**Escape** while a card is held puts it back where it was and writes nothing. From the run
of 2026-12-12, the scenes of the file read, in order, after the move:

```text
seven-layers, two-hosts, down-the-sender, what-tcp-ip-implements, across-the-cable, up-the-receiver
```

![The storyboard while What TCP/IP implements is held: its card, dashed and raised, stands fourth, and Across the cable and Up the receiver have moved right](../../assets/studio/storyboard-moving-light.jpg)

## When it goes wrong

| What you see | Why, and what to do |
|---|---|
| A red mark with "!" and a number at the corner of a card | The scene has that many errors, such as a misspelled target in one of its actions. Open the count of problems in the top bar, or click the card and read the code |
| An amber mark with a triangle | The scene has warnings. They do not stop the story from playing |
| "This document has no story yet. Add one in the code to see its scenes here." | The plan has no story, or the document does not compile yet. Correct it in the code |
| "Not added:" and a message of the compiler | The action would add an error to the document, such as a scene written without `actions`, so nothing changed. Add it in the code |
| "… ends in a choice, so its choices say where it leads. …" | **Add a scene** with a scene that offers a choice on screen. Choose a scene of one of its ways, then add the scene after it |
| "Not moved:" and a message of the compiler | The move would add an error to the document, so nothing changed. Read the message, and change the order in the code if the scene must move |
| A drag of a box is refused: "It is moving at this moment." | The moment chosen in **In this scene** falls while a `move` of the box goes on. Choose the moment after it ([Drag a box that a move places](select-and-move-on-the-canvas.md#drag-a-box-that-a-move-places)) |

## Limits

*   **The lanes stand under the row.** At its first height the storyboard shows the row;
    make it taller to see the lanes, or reach them with the arrow down, which scrolls to
    the card chosen.
*   **A scene of a lane is moved in the code.** Its place follows its choice, so the
    keyboard moves only the scenes of the row, each to the place in the order written
    before the card of the row it lands on. A move that leaves a scene that no path
    reaches is refused with the compiler's reason.
*   **One lane a choice, followed by `next`.** A lane follows the first `next` of each of its
    scenes; a choice inside a lane is not drawn as a lane of its own, and a scene no path
    reaches stands at the end of the row.
*   **A card is moved with the keyboard only.** A drag of a card with the pointer is not
    built.
*   **The storyboard adds a scene, but removes and renames none.** **Add a scene** puts one
    after the scene on screen; remove a scene in the code, and change its title or its
    identifier in the inspector, where the canvas stays on it.
*   **An action is added, not removed or changed, from "In this scene".** Change or remove
    an action in the code, where choosing it selects its text. A choice is added with fixed
    words, Continue and Another way, which you then change in the code.
*   **A scene of a generated layer takes no action.** Its actions are not in your file, so
    "In this scene" says "This scene comes from a generated layer; tell the story in a scene
    of your own." and offers no button.
*   **A box not seen yet is selected from the code.** The canvas does not draw a box before
    its reveal, so put the cursor in its appearance to select it and offer Show it.
*   **One box at a time.** With several selected, no action is offered for them.
*   **A moment is the end of an action.** The canvas shows the moment after an action, not
    a time in its middle; Play shows the motion.

## What was measured

On 2026-12-12, in Google Chrome with Playwright, light and dark, with no message in the
console: a click on a card showed its scene on the canvas 16 to 54 milliseconds later, a
click on an action of "In this scene" showed its moment 33 to 74 milliseconds later
([the note](../../verification/2026-12-12-the-moments-of-a-scene.md)), Move it was said 143
milliseconds after the click ([the note](../../verification/2026-12-12-adding-an-action.md)), Add a choice was said 130
milliseconds after the click ([the note](../../verification/2026-12-12-adding-a-choice.md)), a
card put down was said 107 to 110 milliseconds after Space, a click on a card of Kubernetes
Internals showed its scene 17 to 53 milliseconds later ([the note](../../verification/2026-12-12-the-lanes-of-a-choice.md)), the file held the new order
within 1.5 seconds, Cmd Z gave back the golden file, and the storyboard measured 136 pixels
high ([the note](../../verification/2026-12-12-the-storyboard.md)).

## Related pages

*   [Change properties in the inspector](change-properties-in-the-inspector.md): the scene's title and view, with nothing selected.
*   [The studio, "The storyboard"](../../reference/studio.md#the-storyboard): every part of a card, every key and what is said.
*   [The plan, "A scene"](../../reference/plan.md#a-scene): what the plan says of a scene, which the cards read.
*   [The shell of the studio](../../architecture/studio.md): the regions and how F6 moves between them.

## History

| Date | What changed |
|---|---|
| 2026-12-13 | A box is added with the tool **Box**. |
| 2026-12-12 | The limit of the storyboard says it adds a scene, and that a scene renamed in the inspector stays on screen. |
| 2026-12-12 | **Add a scene** puts a scene after the one on screen ([the note](../../verification/2026-12-12-add-a-box-and-a-scene.md)). |
| 2026-12-12 | "Add a choice", and the words for a scene of a generated layer ([the note](../../verification/2026-12-12-adding-a-choice.md)). |
| 2026-12-12 | "Follow the lanes of a choice" ([the note](../../verification/2026-12-12-the-lanes-of-a-choice.md)). |
| 2026-12-12 | "Add an action at the moment shown": the buttons of "In this scene" ([the note](../../verification/2026-12-12-adding-an-action.md)). |
| 2026-12-12 | A drag at a moment changes the move that places the box; the refusal of a box a move places became the refusal while it moves. |
| 2026-12-12 | "Step through the actions of a scene", with the inspector's "In this scene" ([the note](../../verification/2026-12-12-the-moments-of-a-scene.md)). |
| 2026-12-12 | First written, with the storyboard ([the note](../../verification/2026-12-12-the-storyboard.md)). |
