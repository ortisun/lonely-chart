---
title: "Change properties in the inspector"
type: guide
area: studio
date: 2026-12-12
summary: "Read and change the properties of a box, a scene or an action in the document's own spelling, change a list of parts item by item or as its text, and know why an edit is refused."
---

# Change properties in the inspector

The inspector stands right of the studio's canvas and shows the properties of what is
selected: its place, its size, its shape, its words and its colors, then the name and the
description of the thing it shows in every view; with nothing selected, the scene and the
action you choose in it. You change a value, press Enter, and the code and the canvas
follow, as one step of undo. A key that holds parts of its own, such as the actions of a
scene or the appearances of a view, is a list you open item by item, or edit as its text. Every value reads as your document writes it: the OSI Model is
written in XML, so a place is `760, 490`, the text of its attribute; a document in YAML shows
`[760, 490]`. This page changes the place, the shape and the words of a box of the OSI Model,
the place, the duration and the targets of an action, moves and copies the actions of a
scene in their list, edits the appearances of a view as their element of XML, writes a
description over two lines, uses the inspector's two shortcuts, reads a refusal, and lists
what can go wrong. It starts where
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
the same schema that checks the document, each value in the document's
[spelling](../../reference/glossary.md). A field's edit goes back as a transaction, the same
kind a drag on the canvas makes, so the history holds both; what you typed travels as a
[written value](../../reference/compiler.md#an-operation), which the compiler reads by the
type of the field, in the same spelling.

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
then the view the scene shows, such as **The view stack**, then **In this scene**, the actions of the scene, each a moment the canvas can show, and
buttons that add one; with a box selected, **In this scene** offers the actions for it
([Tell the story in the storyboard](tell-the-story-in-the-storyboard.md#step-through-the-actions-of-a-scene)).

![The studio with 4 Transport selected in the OSI Model, written in XML: the code shows the appearance of Transport selected with at="760, 490"; the inspector at the right shows "Transport, A box of the view stack", a note "This view says it differently" with the button Use the name everywhere, then Shape rectangle, Position X 760 and Y 490, Size 400 by 100, and Text 4 Transport](../../assets/studio/inspector-light.jpg)

## Change a value

1.  **Type 700 in X of Position, and press Enter.** The box moves left on the canvas, and
    the code's line becomes
    `<appearance entity="transport" shape="rectangle" at="700, 490" size="400, 100" text="4 Transport"/>`.
    The status line says "Changed position of Transport to 700, 490.", and the file is
    saved one second later. In a document of YAML the same edit writes `at: [700, 490]`.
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
    is the name of the thing, such as `box` for a box made by the tool **Box**.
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

From a run of the first shortcut and a change of the shape on 2026-12-13, the line in the
file read:

```xml
        <appearance entity="transport" shape="ellipse" at="760, 490" size="400, 100"/>
```

![The inspector after Use the name everywhere and the shape ellipse: Shape ellipse, Position 760 and 490, Text is empty and says Transport, the name; Fill and Stroke say From the theme, with the help "A color of the theme, such as accent, or a hexadecimal color, such as #1f6feb."; the code shows shape="ellipse" and the canvas shows Transport as an ellipse](../../assets/studio/inspector-empty-fields-light.jpg)

## Change an action of the scene

An action has its own fields: what it acts on, where it goes, how long it lasts. They show
when you choose the action in **In this scene**, with nothing selected.

1.  **Press Escape on the canvas if a box is selected, then click Down the sender in the
    storyboard.** With nothing selected, **In this scene** lists the scene's actions.
2.  **Choose "Move The message to 560, 270".** The canvas shows the moment after it, and
    under the list and its buttons stand the action's fields, under its words as a heading:
    **Target** `message`, **To** with **X** 560 and **Y** 270, **Duration** `500ms` and
    **Easing**, not set. These are the attributes of its line,
    `<move target="message" to="560, 270" duration="500ms"/>`.
3.  **Type 1.5s in Duration, and press Enter.** The line becomes
    `<move target="message" to="560, 270" duration="1.5s"/>`, the row's timing says
    "at 1.0 s · 1.5 s", and the status line says "Changed duration of Move The message to
    560, 270 to 1.5s."
4.  **Type 600 in X of To, and press Enter.** The line becomes
    `<move target="message" to="600, 270" duration="1.5s"/>`, and the heading follows,
    "Move The message to 600, 270".
5.  **Choose "Spotlight Application and The message", and type `message application` in
    Target.** A list of targets is names separated by spaces, as the attribute holds them;
    the line becomes `<spotlight target="message application"/>`.

An action written short, such as `<reveal target="message"/>`, shows its target and empty
fields for the rest. Typing 300ms in its Duration writes
`<reveal target="message" duration="300ms"/>`.

An action written over several lines reads the same. In this run of 2026-12-13 the spotlight
of Down the sender was written

```xml
            <spotlight
                target="application
                        message"/>
```

Its **Target** showed `application message`, and 300ms typed in its **Duration** wrote
`<spotlight target="application message" duration="300ms"/>` in its place, on one line; the
comments of the scene and every other line of the file stayed as they were. In YAML, a short
action over several lines, such as `spotlight:` with `- web` and `- db` under it, becomes one
line, `spotlight: {target: [web, db], duration: 300ms}`; with a comment inside it, the edit
is refused, because one line cannot keep the comment (see [When it goes wrong](#when-it-goes-wrong)).

![The studio on Down the sender with the spotlight opened in the list of actions: the code shows the actions of the scene selected, with the line <spotlight target="application message" duration="300ms"/>; the inspector shows Actions, 9 items, the row Spotlight Application and The message open, its buttons Move up, Move down, Copy and Remove, Target application message and Duration 300ms](../../assets/studio/inspector-action-on-several-lines-light.jpg)

## Change a list of parts

Some keys hold parts of their own rather than a value: the `actions` and `choices` of a
scene, the `actions` of a `together` or a `then`, the `appearances` of a view, the
`entities` of the model. The inspector shows such a key as a list: its name, how many items
it holds, and one row an item, said as the canvas says it.

1.  **With nothing selected, on Down the sender, open "Advanced" of This scene.**
    **Actions** says "9 items", and its rows read "Reveal The message", "Spotlight
    Application and The message", "Move The message to 560, 270", and on to four rows
    "Together" and "Checkpoint segment-built".
2.  **Click "Move The message to 560, 380".** The row opens: under it stand four buttons,
    **Move up**, **Move down**, **Copy** and **Remove**, then the action's own fields,
    **Target**, **To**, **Duration** and **Easing**, which change as in
    [Change an action of the scene](#change-an-action-of-the-scene).
3.  **Press Move up.** The two moves change places in the code, and the status line says
    "Moved Move The message to 560, 380 up in actions." The row stays open in its new place.
4.  **Click "Together".** Its own **Actions** stand in it, "3 items": "Move The message to
    560, 490", "Set The message to the state segment" and "Spotlight Transport and The
    message", with the same buttons, which move an action inside the `together`.
5.  **Press Ctrl Z, Cmd Z on a Mac.** Each button is one step of undo.

**Copy** writes the item again after itself; **Remove** takes it out. A copy that would add
an error is refused and changes nothing: copying "Checkpoint segment-built" says, under the
list, "The identifier `segment-built` already names a checkpoint. Give this checkpoint
another identifier."

![The studio on Down the sender with the first Together opened in the list of actions: the inspector shows Actions, 9 items, the row Together open with its buttons Move up, Move down, Copy and Remove, and its own Actions, 3 items: Move The message to 560, 490, Set The message to the state segment, Spotlight Transport and The message, then Edit as text and Show in the code](../../assets/studio/inspector-parts-light.jpg)

### Edit a list as its text

Every list has **Edit as text** under its rows, and **Show in the code**. Edit as text shows
the whole key as the code writes it, from its first column: its element in XML, its lines in
YAML.

1.  **With nothing selected, on Seven layers, open "Advanced" of The view stack, and press
    Edit as text under Appearances.** A
    field of several lines opens with the focus in it, starting
    `<appearances>` and one `<appearance .../>` a line.
2.  **Add a line `<!-- The wire. -->` above the appearance of physical, and change its `at`
    to `760, 900`.**
3.  **Press Ctrl Enter, Cmd Enter on a Mac, or Apply.** The element takes the place of the
    one in the file, indented as it was; the comment is kept, and every byte outside the
    element stays. The focus goes back to Edit as text. **Escape**, or **Cancel**, leaves the
    text as it was.

A text that does not read as the key is refused under the field, with its line and its
column: `<appearances><appearance entity="physical"></appearances>` says "Line 1, column 44:
`</appearances>` does not close `<appearance>`, which is open since line 1. Close
`<appearance>` first." A key that holds one part rather than a list, such as the `data` of a
plugin, has Edit as text alone.

## Write a text over several lines

A description, a statement or a note can hold line breaks. Its field shows every line:
**Enter** starts a new line, and **Ctrl Enter**, Cmd Enter on a Mac, or leaving the field,
writes it. Select 4 Transport, type in its **Description** "Delivery from one program to
another." then Enter and "It numbers the segments.", and press Ctrl Enter: the element reads
`<description>Delivery from one program to another.` and, on the next line,
`It numbers the segments.</description>`. In YAML, a text written as a block, `description: |`
with its lines under it, shows as its block, `|` then its lines two spaces in, and takes a
block back.

![The studio on Down the sender, with Move The message to 560, 270 chosen: the code selects <move target="message" to="560, 270" duration="500ms"/>; under the inspector's buttons, the part "Move The message to 560, 270" shows Target message with the help "What it acts on: one name, or several separated by spaces, such as application message.", To with X 560 and Y 270, Duration 500ms with the help "A time with its unit, such as 400ms or 1.5s.", and Easing not set](../../assets/studio/inspector-action-light.jpg)

## Values in XML and in YAML

The inspector writes what you type in the spelling of the document, so a value you read in
a field is the value you can type back:

| The field | In a document of XML | In a document of YAML |
|---|---|---|
| Position, Size, To | Two numbers, written `at="700, 490"` | Two numbers, written `at: [700, 490]` |
| Target, Members, Covers | `message application` | `[message, application]` |
| Fill, Stroke | `#1f6feb` or `accent` | `"#1f6feb"`, in quotes, or `accent` |
| Duration | `1.5s` | `1.5s` |
| A place written as an expression | `=width + 20, 490` | `[=width + 20, 490]` |
| The value of a signal, an expression with a comparison and commas | `=if(h < 5, 100, 0)`, which the file writes `value="=if(h &lt; 5, 100, 0)"` | `"=if(h < 5, 100, 0)"`, in quotes for its commas |
| Text | The words, escaped by the compiler: `A &amp; B` in the file | The words, quoted when they need it |

The help under a field follows the spelling too: a color says "or a hexadecimal color,
such as #1f6feb." in XML and "or a color in quotes, such as "#1f6feb"." in YAML.

## When it goes wrong

| What you see | Why, and what to do |
|---|---|
| "Y of position takes a number, such as 120." under the field | The value is not a number. Type one, or press Escape |
| "`duration` takes a duration such as `400ms`, and `slow` is not one." under Duration | A duration needs a number and its unit. Type `400ms` or `1.5s`, or press Escape |
| "`at` takes a point `x, y`, and `1, 2, 3` is not one." under a field of a place written as an expression | A place is two values. The compiler writes the hint in your document's spelling; in YAML it says "a point `[x, y]`" |
| "Identifier is required here, so it cannot be emptied." | The key is required. Type another value |
| "Nothing in this document is named ..." after a rename | Another part was written with the old name in the code while you typed; undo the rename, or correct the name in the code |
| A message of the compiler under the field, such as "Nothing in this document is named `wir`. Did you mean `wire`?" for a scene's **View** | The value would add an error to the document, so nothing changed. Correct the value, or press Escape |
| "Line 1, column 44: `</appearances>` does not close `<appearance>`, which is open since line 1. Close `<appearance>` first." under a list edited as text | The text does not read as XML. Correct it at that line and column, or press Escape |
| "`choices` is written as one element `<choices>`, and this text is `<actions>`." | The text is the element of another key. Write the key's own element around its items |
| "Line 1, column 11: `<choices>` holds `<choice>` elements, and this is `<reveal>`." | An item is not of the kind the key holds. Write the key's own items |
| "The identifier `segment-built` already names a checkpoint." after Copy | A copy would name it twice. Change the copy in the code, or copy another item |
| "`stories/main/scenes/one/actions/#2/reveal` is written on several lines with a comment inside, which one line cannot keep, so `duration` is added to it in the code." | In YAML, the short action holds a comment, which its one-line form would lose. Add the key in the code |
| "This item is not in the document as it is now." in an opened row | The document changed under the row, from the code or another editor. Open the row again |
| "3 things are selected. Select one to see its properties." | The inspector shows one thing. Click one box, without Shift |
| "The text does not parse. Correct it in the code to change properties here." | The code has an error of the parse. Correct it, and the fields come back |

## Limits

*   **One thing at a time.** With several selected, the inspector shows no field.
*   **No color picker.** A color is a word of the theme, such as `accent`, or a
    hexadecimal color, `#1f6feb` in XML and `"#1f6feb"`, in quotes, in YAML.
*   **A value written as an expression is shown as text.** The inspector does not lock it
    or solve it; change it as the document writes it, or in the code.
*   **A list is changed one item at a time**, or whole as its text. There is no drag of a
    row and no button that adds an empty item: add one in its text, or from **In this
    scene** for an action.
*   **In YAML, a short action over several lines with a comment inside** takes no new key
    from the inspector, because its one-line form would lose the comment; add the key in
    the code.
*   **It does not name the action that placed a box in its fields**; the note above them
    does, at the moment shown, and "In this scene" adds actions
    ([design 10](../../architecture/designs/10-the-studio.md), decisions 14, 15 and 21).

## What was measured

On 2026-12-12, in Google Chrome with Playwright, light and dark, with no message in the
console: after Enter in X, the field showed the new value 13 to 19 milliseconds later, the
file held the new place within 1.5 seconds, every edit undone with Cmd Z gave back the
golden file, and the inspector measured 288 pixels
([the note](../../verification/2026-12-12-the-inspector.md)). On 2026-12-13, on the OSI
Model in XML, light and dark, the move of the message showed `message`, 560, 270 and
`500ms`; after Enter on a duration of 1.5s, its row said the new timing 32 to 33
milliseconds later, and the file held `to="600, 270" duration="1.5s"` and
`target="message application"`
([the note](../../verification/2026-12-13-the-inspector-in-the-spelling-of-the-document.md)).

On 2026-12-13, on the OSI Model in XML, light and dark, with no message in the console:
the scene's nine actions and the three of its first `together` showed as rows, the first
`together` opened 54 to 71 milliseconds after the click, Move up was said 63 milliseconds
after it, and the spotlight written over three lines showed `application message` and took
300ms on one line, the rest of the file unchanged
([the note](../../verification/2026-12-13-the-inspector-edits-lists-of-parts.md)).

## Related pages

*   [Add, select, move, resize, turn, delete, copy, connect and type on the canvas](select-and-move-on-the-canvas.md): the canvas tools, which the inspector follows.
*   [The studio, "The inspector"](../../reference/studio.md#the-inspector): every field, refusal, shortcut and key.
*   [The compiler in the browser, `describe`](../../reference/compiler.md#compilerdescribe): what the inspector asks, and the basic keys of every part.
*   [The shell of the studio](../../architecture/studio.md): the regions and the worker.

## History

| Date | What changed |
|---|---|
| 2026-12-13 | A box is made by the tool **Box**; **Text align** and **Text position** stand under **Text**. |
| 2026-12-13 | "Change a list of parts", "Edit a list as its text" and "Write a text over several lines"; an action written over several lines; the view under the scene; the refusals of a text ([the note](../../verification/2026-12-13-the-inspector-edits-lists-of-parts.md)). |
| 2026-12-13 | An expression with a comparison and commas, typed in a document of XML, is taken as typed; it was refused as leaving the document unreadable. |
| 2026-12-13 | Every value in the document's own spelling, XML in the examples; "Change an action of the scene" and "Values in XML and in YAML" ([the note](../../verification/2026-12-13-the-inspector-in-the-spelling-of-the-document.md)). |
| 2026-12-12 | Rename a thing or a scene: the selection and the scene on screen follow the new name. |
| 2026-12-12 | "In this scene" offers actions for the box selected. |
| 2026-12-12 | With nothing selected, "In this scene" follows the scene's fields. |
| 2026-12-12 | First written, with the inspector ([the note](../../verification/2026-12-12-the-inspector.md)). |
