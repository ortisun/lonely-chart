---
title: "Change properties in the inspector"
type: guide
area: studio
date: 2026-12-12
summary: "Select a box, a connector or nothing, read its properties in the inspector, change one with Enter, see the code and the canvas follow, use its two shortcuts, and know why an edit is refused."
---

# Change properties in the inspector

The inspector stands right of the studio's canvas and shows the properties of what is
selected: its place, its size, its shape, its words and its colors, then the name and the
description of the thing it shows in every view. You change a value, press Enter, and the
code and the canvas follow, as one step of undo. This page changes the place, the shape and
the words of a box of the OSI Model, uses the inspector's two shortcuts, reads a refusal,
and lists what can go wrong. It starts where
[Open a document in the studio](open-a-document-in-the-studio.md) ends: `serve` running and
the OSI Model open.

## Where the fields come from

```mermaid
flowchart LR
    sel["the selection<br/>a path"] -- "describe(path)" --> worker["the compiler<br/>in a worker"]
    worker -- "each key: its type,<br/>basic or not, its value" --> ins["the inspector"]
    ins -- "Enter: set, remove<br/>or rename" --> core["the editor's core<br/>one history"]
    core -- "a transaction" --> worker
    core -- "the plan, the text" --> canvas["the canvas and the code"]
```

The diagram shows one edit. The inspector does not know the language by heart: it asks the
compiler what the selected part may hold, with
[`describe`](../../reference/compiler.md#compilerdescribe), and the compiler answers from
the same schema that checks the document. A field's edit goes back as a transaction, the same
kind a drag on the canvas makes, so the history holds both.

## Read the properties of a box

1.  **Click 4 Transport on the canvas.** The inspector's title says "Transport", and under
    it "A box of the view stack".
2.  **Read "In this view".** These are the keys of the appearance, the ones a person sets
    first: **Shape**, **Position** (X and Y), **Size** (Width and Height), **Text**,
    **Fill** and **Stroke**.
3.  **Read "Transport, in every view".** These are the keys of the entity: its **Title**
    and **Description**, which every view that shows Transport by its name says.
4.  **Open "Advanced"** for the other keys, such as **Rotation**, **Stroke width** and
    **Identifier**.

With nothing selected, the inspector shows the scene on the canvas: its title and its view,
then **In this scene**, the actions of the scene, each a moment the canvas can show, and
buttons that add one; with a box selected, **In this scene** offers the actions for it
([Tell the story in the storyboard](tell-the-story-in-the-storyboard.md#step-through-the-actions-of-a-scene)).

![The studio with 4 Transport selected: the inspector at the right shows "Transport, A box of the view stack", a note "This view says it differently" with the button Use the name everywhere, then Shape rectangle, Position X 700 and Y 490, Size 400 by 100, Text 4 Transport, and empty Fill and Stroke fields with their help](../../assets/studio/inspector-light.jpg)

## Change a value

1.  **Type 700 in X of Position, and press Enter.** The box moves left on the canvas, and
    the code's line becomes
    `- {entity: transport, shape: rectangle, at: [700, 490], size: [400, 100], text: 4 Transport}`.
    The status line says "Changed position of Transport to 700, 490.", and the file is
    saved one second later.
2.  **Choose ellipse in Shape.** Press the arrow down on the choice, or click it, and pick
    the word; "(not set)" removes the key.
3.  **Press Ctrl Z, Cmd Z on a Mac.** Each edit of the inspector is one step of the history,
    with the drags and the typing of the code.

Leaving a field writes it too. **Escape** in a field puts back its value. An emptied field
removes its key, and the field then says, in a lighter color, what the box uses instead:
"Transport, the name" for its words, "From the theme" for its colors.

## Rename a thing or a scene

An identifier is the name the code uses for a thing, a relation, a scene or a story. Change
it in the inspector, and the compiler renames it everywhere the document names it, in one
step of the history.

1.  **Select the box, open "Advanced", and find "Box, in every view".** Its **Identifier**
    is the name of the thing, such as `box` for a box made by **Add a box**.
2.  **Type `kettle` and press Enter.** The entity, its box in every view and every action
    that names it now say `kettle`; the status line says "Changed identifier of Box to
    kettle.", and the box stays selected.
3.  **Press Escape on the canvas, so the inspector shows the scene, and change its
    Identifier**, such as `scene-2` to `brew`. The scene stays on screen, and the storyboard
    shows it under its new name.

"In this view" under **Advanced** has an **Identifier** too: the name of the box in this
view alone. It is empty until written, since a box is named after the thing it shows;
typing one gives the box a name of its own, and the box stays selected under it. Change the
thing's identifier to rename the thing.

## Use the two shortcuts

*   **Use the name everywhere.** 4 Transport writes its own text, "4 Transport", where the
    entity is named "Transport". The inspector says "This view says it differently" above
    the fields; the button removes the view's text, so the box says the name, and a change
    of the title then reaches every view.
*   **Return to automatic layout.** In a view with `layout`, a box you dragged writes its
    own `at`. The button removes it, and the compiler places the box again.

From a run of the first shortcut and a change of the shape on 2026-12-12, the line in the
file read:

```yaml
      - {entity: transport, shape: ellipse, at: [700, 490], size: [400, 100]}
```

![The inspector after Use the name everywhere and the shape ellipse: Text is empty and says Transport, the name; Fill and Stroke say From the theme; Transport, in every view shows its Title and Description; the canvas shows Transport as an ellipse](../../assets/studio/inspector-empty-fields-light.jpg)

## When it goes wrong

| What you see | Why, and what to do |
|---|---|
| "Y of position takes a number, such as 120." under the field | The value is not a number. Type one, or press Escape |
| "Identifier is required here, so it cannot be emptied." | The key is required. Type another value |
| "Nothing in this document is named ..." after a rename | Another part was written with the old name in the code while you typed; undo the rename, or correct the name in the code |
| A message of the compiler under the field, such as "Nothing in this document is named `wir`. Did you mean `wire`?" for a scene's **View** | The value would add an error to the document, so nothing changed. Correct the value, or press Escape |
| A key says "Written in the code" and has no field | It is a list or a mapping, such as the `members` of a group. **Show in the code** selects its text there |
| "3 things are selected. Select one to see its properties." | The inspector shows one thing. Click one box, without Shift |
| "The text does not parse. Correct it in the code to change properties here." | The code has an error of the parse. Correct it, and the fields come back |

## Limits

*   **One thing at a time.** With several selected, the inspector shows no field.
*   **No color picker.** A color is a word of the theme, such as `accent`, or a quoted
    color, such as `"#1f6feb"`.
*   **A value written as an expression is shown as text.** The inspector does not lock it
    or solve it; change it as LCL, or in the code.
*   **It does not name the action that placed a box in its fields**; the note above them
    does, at the moment shown, and "In this scene" adds actions
    ([design 10](../../architecture/designs/10-the-studio.md), decisions 14, 15 and 21).

## What was measured

On 2026-12-12, in Google Chrome with Playwright, light and dark, with no message in the
console: after Enter in X, the field showed the new value 13 to 19 milliseconds later, the
file held the new place within 1.5 seconds, every edit undone with Cmd Z gave back the
golden file, and the inspector measured 288 pixels
([the note](../../verification/2026-12-12-the-inspector.md)).

## Related pages

*   [Select, move, resize, turn, delete, copy and type on the canvas](select-and-move-on-the-canvas.md): the canvas tools, which the inspector follows.
*   [The studio, "The inspector"](../../reference/studio.md#the-inspector): every field, refusal, shortcut and key.
*   [The compiler in the browser, `describe`](../../reference/compiler.md#compilerdescribe): what the inspector asks, and the basic keys of every part.
*   [The shell of the studio](../../architecture/studio.md): the regions and the worker.

## History

| Date | What changed |
|---|---|
| 2026-12-12 | Rename a thing or a scene: the selection and the scene on screen follow the new name. |
| 2026-12-12 | "In this scene" offers actions for the box selected. |
| 2026-12-12 | With nothing selected, "In this scene" follows the scene's fields. |
| 2026-12-12 | First written, with the inspector ([the note](../../verification/2026-12-12-the-inspector.md)). |
