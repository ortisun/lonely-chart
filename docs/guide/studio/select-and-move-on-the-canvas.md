---
title: "Add, select, move, resize, turn, delete, copy, connect, route and type on the canvas"
type: guide
area: studio
date: 2026-12-12
summary: "Add, select, drag, resize, turn, delete, copy, keep in a library, replace, group, contain, lock, connect, route and style what the canvas shows, type its words, zoom, find, export a picture, and undo."
---

# Add, select, move, resize, turn, delete, copy, connect, route and type on the canvas

The studio's canvas is a tool, not only a picture: you add boxes, arrows and texts with the
tools over it, select boxes on it, move them,
resize them, turn them, delete them, copy them and style them, and the code beside it changes to say
where they now stand, how large they are, at what angle, in what colors, which are gone and which are new.
This page moves, resizes, turns, deletes and copies layers of the OSI Model with the pointer and with the
keyboard, undoes a move, and lists the moves the studio refuses and why. It starts where
[Edit a document in code](edit-a-document-in-code.md) ends: `serve` running and a document
open, with its code shown.

## Use the tools over the canvas

The lock, twelve tools and **Assets** float over the top of the canvas, in Excalidraw's order and
with its keys. A tool is used once, then the canvas is back to **Selection**; **Escape** goes
back without using it. The lock, **Q**, keeps the tool in use after it is used, until **Q**
again or **Escape**.

| Tool | Keys | What it does |
|---|---|---|
| **Hand** | **H** | A drag moves the view; nothing is selected or moved. It stays the tool. |
| **Selection** | **V** or **1** | The tool the canvas starts with: select, move, resize, turn. |
| **Rectangle** | **R** or **2** | A drag draws the box, at the size of the drag, square with **Shift**. A click puts one of 320 by 200 there, its middle on the point. **Enter** puts it at the free place nearest the middle of the view. |
| **Diamond** | **D** or **3** | The same, for a diamond, the shape of a decision. |
| **Ellipse** | **O** or **4** | The same, for an ellipse, a circle with **Shift**. |
| **Arrow** | **A** or **5** | A drag from inside one box to another connects them. **A** with one box selected opens the list "Connect ... to" instead. |
| **Line** | **L** or **6** | A drag draws a straight line from the press to the release, its angle kept to steps of 15 degrees with **Shift**. |
| **Draw** | **P** or **7** | A drag draws a line by hand. |
| **Text** | **T** or **8** | A drag draws the place of the text, a click puts it there; either opens its field, its words selected. **Enter** puts it in the middle. |
| **Frame** | **F** | A drag draws a container around the boxes it covers, which then holds them ([Hold boxes in a container](#hold-boxes-in-a-container)). |
| **Eraser** | **E** or **0** | A click deletes what is under the pointer, a drag everything it passes over. It stays the tool. |
| **Space** | **S** | A drag across or down from a line moves what stands beyond it by the length of the drag, and widens the containers it crosses; a drag back takes room away. |

A double click on the empty canvas puts a text there too. A tool chosen says in the status
line how it is used, and the pointer is a crosshair until it is, a hand for **Hand**. While a
box or a text is dragged, a dashed rectangle shows what the release makes; a side shorter
than 20 units is made 20.

On 2026-12-13, in a blank document, **Box** and a drag from 150, 300 to 450, 380 pixels drew
the dashed rectangle, and the release wrote
`<appearance entity="box" shape="rectangle" at="279, 437" size="590, 157"/>`
([the note](../../verification/2026-12-13-drawing-the-size-of-a-box.md)):

![The studio in the light theme: Box in use in the tools at the top of the canvas, and a dashed blue rectangle over a light tint where the drag has reached](../../assets/studio/draw-a-box-light.jpg)

On 2026-12-13, in a blank document, **Box** and a click put Box at 416, 500, and again Box 2
at 1184, 500; **Arrow** and a drag from inside Box to Box 2 said "Connected Box to Box 2.";
**Text**, a click near the top and "A browser asks a server" with Enter wrote the text,
widened so its words keep their size:

![The studio in the light theme: the tools at the top middle of the canvas, Text in use with a bar under it; Box and Box 2 joined by an arrow, and above them the text A browser asks a server, selected, with Shape text, its place and its size in the inspector](../../assets/studio/tools-light.jpg)

The file then had these lines; the text names no thing of the model, so it needs no entity:

```xml
<appearance entity="box" shape="rectangle" at="416, 500" size="320, 200"/>
<appearance entity="box-2" shape="rectangle" at="1184, 500" size="320, 200"/>
<appearance relation="box-to-box-2" connector="elbow"/>
<appearance id="text" shape="text" at="617, 166" size="687, 80" text="A browser asks a server"/>
```

## Draw with the tools

**Diamond**, **Line** and **Draw** write the shapes a flowchart and a sketch need: a box of
shape `diamond`, a `line` from `from` to `to`, and a `line` through `points` from its `at`
([Draw a decision and a line by hand](../language/build-a-plan.md#draw-a-decision-and-a-line-by-hand)).
A line drawn by hand keeps the turns of the stroke: the points closer than half a pixel to
the line through their neighbors are left out, so the document holds the shape and not
every event of the pointer.

On 2026-12-14, in a document with one box, Order, **Diamond** and a drag drew a diamond,
**Arrow** connected Order to it, **Ellipse** and a drag added an ellipse, then **Q** and
**Draw** drew a loop around the diamond. The lock and **Draw** stayed in use after the loop:

![The studio in the light theme: the lock and Draw in use in the tools at the top of the canvas; Order with an arrow to a diamond named Box, a line drawn by hand around the diamond, selected, and an ellipse named Box 2; the style panel offers the stroke and the ends of the line](../../assets/studio/drawing-tools-light.jpg)

The file then had these lines, the loop shortened here:

```yaml
- {entity: box, shape: diamond, at: [900, 380], size: [400, 280]}
- {relation: order-to-box, connector: elbow}
- {entity: box-2, shape: ellipse, at: [1560, 420], size: [280, 200]}
- {id: sketch, shape: line, at: [823, 320], points: [[230, 3], [279, 0], [330, 4], ..., [313, 2]]}
```

The loop had 37 points, from 37 events of the pointer that turned all the way. Ten wavy
strokes of 21 events each kept 14 points each.

The **Eraser** draws what it will delete faint while the drag goes on, and deletes it at the
release, with what names it in the actions, in one step of undo. In the same session, with
the lock on, ten strokes of **Draw**, then **E** and one drag down through them:

![The studio in the light theme: the lock and the Eraser in use; ten wavy lines drawn by hand, faint where the drag of the Eraser passed](../../assets/studio/eraser-light.jpg)

The status line said "Deleted sketch, sketch-2, ... and sketch-10. 10 actions no longer name
them."

## Use the main menu

The button at the top left of the canvas opens the main menu, as in Excalidraw. It holds
what concerns the whole document and the studio, and nothing that does not work yet:

| Item | What it does |
|---|---|
| **All documents** | Goes to the home page, with every document of the folder. |
| **Play** | Plays the document, as **Play** in the top bar; absent while the document has an error. |
| **Keys** | Shows every key of the studio, as **?** does. |
| **Export image…** | Opens [the dialog that makes a picture](#export-a-picture) of what is selected or of the scene. |
| **Hide the panels** | Leaves [the canvas and its tools](#hide-the-panels) on screen; **Show the panels** while they are hidden. |
| **View only** | Keeps the document [as it is while you look](#look-without-editing); **Edit again** while viewing. |
| **Theme** | **As the system**, **Light** or **Dark**: the theme of the studio and of its canvas, kept for the next visit. |
| **Canvas background** | The background of the view on screen, written into the document as `background`; **Default background** removes it. More colors offers every pale color of the theme and a hexadecimal color. |

On 2026-12-14, in the document of [fixture 140](../language/build-a-plan.md), **Dark** gave
the page the class `lc-dark`, and **Pale yellow** said "Canvas background: pale-yellow." and
wrote `<canvas id="page" size="1920, 1080" background="pale-yellow">`
([the note](../../verification/2026-12-14-the-style-panel-and-the-main-menu.md)):

![The studio in the light theme: the main menu open at the top left of the canvas, with All documents, Play, Theme with As the system chosen, and Canvas background with the default chosen](../../assets/studio/main-menu-light.jpg)

## What a move changes

A box stands where its appearance says, with `at`, or where automatic layout put it when it
says nothing, until a `move` of the story takes it elsewhere. A drag writes the value that
put the box where you see it ([design 10](../../architecture/designs/10-the-studio.md),
decision 14), so the place you see is the place the file keeps:

*   When no `move` has placed the box by the moment the canvas shows, the drag writes the
    `at` of its appearance, and every scene that shows the view shows it there.
*   When a `move` has placed it, in the scene on screen before that moment or in a scene
    the story passes through on the way there, the drag writes the `to` of the last such
    move, and the appearance keeps its `at`. See
    [Drag a box that a move places](#drag-a-box-that-a-move-places).

```mermaid
flowchart LR
    press["press on a box"] -- "3 pixels or more" --> drag["the box follows<br/>the pointer"]
    press -- "less than 3 pixels" --> click["a click:<br/>it is selected"]
    drag -- "release" --> code["the code: at: [x, y]"]
    code --> undo["one step of undo"]
    code --> file["the file, 1 s later"]
```

The diagram follows one press of the pointer: a short press selects, a longer one drags, and
only the release changes the document.

## Select

| To | Do this |
|---|---|
| Select a box | Click it. Its text is selected in the code |
| Add a box, or take it out | Click it with **Shift** held |
| Select several boxes by area | Press on the empty canvas and drag: a dashed rectangle follows the pointer, and on release every box and connector wholly inside it is selected. With **Shift** held, they are added to what was selected |
| Go from box to box by keyboard | Press **F6** until the canvas has the focus, then **Tab**, or **Shift Tab** to go back. The boxes come in reading order, by rows from the top, then from the left |
| Select nothing | Click the empty canvas, or press **Escape** |
| Leave the canvas by keyboard | Press **Escape** with nothing selected, then **Tab** |

In this run, Tab from the canvas selected "The seven layers of the OSI model", the title at
the top, then "Application", and the status line read by screen readers said each one, such as "Application is
selected." A click on **4 Transport** and a Shift click on **5 Session** selected both, and
it said "Transport and Session are selected."

On 2026-12-13, a drag from above the left of **5 Session** to below the right of **4
Transport** drew the rectangle of the selection, the two layers inside it, and the release
selected both: the status line said "Session and Transport are selected.", and the inspector
offered **Group** and **Delete**:

![The studio during a selection by area: a dashed blue rectangle, faintly filled, stands around 5 Session and 4 Transport; the other layers are outside it](../../assets/studio/select-area-light.jpg)

A box that the moment on screen does not show yet, because the scene reveals it later or
another scene does, is drawn faint, at 30% of its opacity, so that it can still be clicked,
moved, resized and deleted. A box drawn from the asset drawer, such as a rectangle of the set
`shapes` whose inside is not filled, is selected by a click anywhere inside its box, not only
on its lines.

## Drag

1.  Press on a box and move the pointer. The box follows it, with the others selected, and
    the code does not change yet. Dots every 20 units show the grid, and the box snaps:
    to the edges and centers of the other boxes within 6 pixels, with a pink guide through
    them, and to a gap equal to one between two other boxes, with a guide across each gap;
    otherwise its corner snaps to the grid.
2.  Release. The code changes the `at` of each box moved, the save state says "Saving",
    and one second later "Saved".

Hold **Ctrl** (or **Cmd**) while dragging to place the box exactly where the pointer says,
without snapping. Hold **Shift** to keep the move on one axis, the one the pointer went
further along. Hold **Alt** to copy instead: what is selected stays, and the copies go where
the drag lets go, each a new thing like the first, as **Ctrl D** makes it. On 2026-12-14, a
drag of Order with Alt said "Duplicated Order as order-2.", and the file kept Order at
`[300, 400]` and added `order-2` where the drag ended.

In this run, at 1280 by 800 pixels, the canvas drew the scene at one pixel for 2.42 scene
units. Dragging **4 Transport** 84 pixels to the right and 2 down put its left edge at 963, 3 units
from the center of the title above, and its top at 494: the box snapped to 960 across and
back to 490 down, the place that keeps the gaps of 30 units between the layers. The guides showed
why, a line down the center of the title, a line down the right edges of the layers, and
the equal gaps:

![The canvas while 4 Transport is dragged: dots of the grid behind the layers, a pink line down the middle of the title and the left of Transport, a pink line down the right edges of the layers with ticks across the equal gaps between them](../../assets/studio/snap-light.jpg)

At the release, line 47 of the code became:

```yaml
- {entity: transport, shape: rectangle, at: [960, 490], size: [400, 100], text: 4 Transport}
```

and the status line said "Moved Transport to 960, 490." The same drag with Ctrl held wrote
`at: [777, 497]`, where the pointer went, and drew no guide. With **Transport** and **Session** selected, one drag moved
both, and the code changed both lines:

![The studio after a drag of two boxes: on the canvas, 5 Session and 4 Transport stand to the right of the other layers, each outlined; in the code, line 46 says at: [920, 360] and line 47 at: [920, 490]; the save state says Saved](../../assets/studio/move-light.jpg)

A press that moves less than 3 pixels before its release is a click, not a drag: it
selects, and changes nothing.

A group, such as the stack of a host in the OSI Model, has no place of its own: its frame
stands around its members. Dragging the frame moves every member, and the code changes the
`at` of each, in one step of undo.

## Drag a box that a move places

In the OSI Model, Down the sender moves the message down the layers of the sender, one
`move` a layer. Its appearance stays at `at: [560, 160]`.

1.  **Click the card Down the sender**, then, in the inspector's **In this scene**, click
    **Move The message to 560, 270**. The canvas shows the moment after the first move.
2.  **Click the message.** Above its fields the inspector says "At this moment a move of
    this scene places it at 560, 270, not at its Position. A drag changes where that move
    takes it.", with a button **Show the move** that selects that move's text in the code.
3.  **Drag the message 80 pixels to the right.** The status line says "Moved The message to
    860, 270, the end of its move.", and the code selects the move it changed:

    ```yaml
    - move: {target: message, to: [860, 270], duration: 500ms}
    ```

    The appearance still says `at: [560, 160]`, and Play shows the message slide right as
    it goes down.

At the end of the scene the last move places the message, so a drag there changes the
`to` of that last move. A box that a scene before the one on screen moved, on the way to
it, is changed in that earlier scene's move, and the note names it.

![The studio after the drag: the code selects the first move of the message with to: [860, 270], the canvas shows the message to the right of the stack of the sender, and the inspector says a move of this scene places it at 860, 270](../../assets/studio/move-to-light.jpg)

## Nudge with the arrows

With the canvas focused and something selected, each arrow moves it by one scene unit, and
with **Shift** by ten. In this run, **Shift Right** with Transport and Session selected
moved both from 760 to 770, and the status line said "Moved Transport to 770, 490; Session
to 770, 360." Each key press is one step of undo.

## Resize with the handles

Select one box: eight small squares appear on its outline, one at each corner and one in the
middle of each side, and the four round ports of [the connection](#connect-two-boxes) stand
further out, so a pointer over the box reaches both. Drag a square, and that side or corner
follows the pointer while the opposite one stays where it is. Hold **Shift** on a corner to keep the box's proportions.
On release, the code changes the `size` of the box, and its `at` too when the left or the
top side moved.

In this run, dragging the bottom right corner of **4 Transport** 40 pixels right and 20 down
made line 47 say `size: [497, 148]`, and the status line said "Resized Transport to 497 by
148." After an undo, dragging the top left corner with Shift held kept the proportions of 4
to 1:

```yaml
- {entity: transport, shape: rectangle, at: [663, 466], size: [497, 124], text: 4 Transport}
```

![The studio after a resize: 4 Transport is wider and taller than the other layers, its outline carries eight square handles; in the code, line 47 says at: [663, 466], size: [497, 124]](../../assets/studio/resize-light.jpg)

The handles show only when they can resize the box: none on two boxes, a connector, a
group, a part of a Mermaid view, a box a scene moves, a turned box, or a box whose place or
size is an expression. A side stops 10 units from the other. The handles have no key of
their own: by keyboard, change `size` in the code.

## Turn with the round handle

At the top right corner of the outline of the box selected, a thin stem holds a round
handle, out of the way of the port above the box. Drag it around the box, and the box turns around its center; hold **Shift** to snap to steps of 15 degrees. On
release, the code writes `rotate` in degrees.

In this run, dragging the round handle of **4 Transport** a twelfth of a turn clockwise
added `rotate: 30deg` to line 47, and the status line said "Turned Transport to 30 degrees."
The outline and the round handle turned with the box, and the square handles went, since a
turned box is resized in the code:

![The studio with 4 Transport turned by 30 degrees: its outline turned with it and the round handle above it on its stem; in the code, line 47 ends with rotate: 30deg](../../assets/studio/rotate-light.jpg)

Turning it back to 0 with Shift removed `rotate` from the line, so the line read as it did
before, and the square handles came back.

## Delete what is selected

Press **Delete** or **Backspace** while the canvas has the focus, or press **Delete** at the
top of the inspector. What is selected leaves the view, with the connectors that join a box,
and the code loses their lines. The model keeps its entities and relations, since another
view or an action of a story may name them.

What named the box goes with it, so the document stays valid:

*   A group that lists the box in its `members` loses it from the list, and a group left
    with no member goes too.
*   An action whose only target was the box, such as `reveal: transport`, is removed; one
    that names others too keeps them, `reveal: [session, transport]` becoming
    `reveal: session`.
*   An action names a box by its entity or its relation only while no other appearance of
    the view draws it, so the actions of a thing another view also shows are kept.

In this run, selecting **4 Transport** and pressing Delete removed its line from the view
`stack` and from the file, kept `- {id: transport, title: Transport, ...}` in the model, and
the status line said "Deleted Transport." The top bar still said **No problems**. Ctrl Z
brought the line and the box back.

On 2026-12-13, in a document of the payments, deleting a rectangle of the drawer that the
first scene revealed with another box removed the rectangle and kept the other in the
reveal: the status line said "Deleted Square. 1 action no longer names it." Deleting the Help
desk and its two connectors said "Deleted Help desk and its connectors. 2 actions no longer
name them." Undo and redo gave back each state of the file.

When removing would still break the document, nothing goes, and the status line gives the
compiler's reason after "Not deleted:".

## Duplicate, copy and paste

With boxes selected and the canvas focused, press **Ctrl D**, or **Cmd D** on a Mac, to
duplicate them 20 units right and down. **Ctrl C** copies them and **Ctrl V** pastes the
copy, each paste 20 units further than the one before; **Ctrl X** cuts. The copy is
selected, and the code shows its text.

A view draws one box for one thing of the model, so a duplicate is a new thing like the
first: its entity is copied with a fresh id and the same title. Pasting into a view that does
not show the thing yet shows the same thing there instead, so a cut and a paste carry a box
to another view. The copy is revealed at the end of the scene, since a scene shows only what
it reveals.

In this run, duplicating **4 Transport** added three lines: an entity, its box at
`[780, 510]`, and a reveal at the end of the first scene. The status line said "Duplicated
Transport as transport-2." The top bar showed one warning,
[`LCL-D004`](../../reference/diagnostics.md#lcl-d004-a-scene-shows-too-many-new-things), because the first scene now reveals
eight things, one more than a viewer takes in at once:

![The studio after Ctrl D on 4 Transport: a copy stands 20 units right and down of it, selected with its handles; line 52 of the code, highlighted, reads entity: transport-2 at [780, 510]](../../assets/studio/duplicate-light.jpg)

Ctrl C then copied the copy, the system's clipboard held its line, and Ctrl V added
`transport-3` 20 units further. Two Ctrl Z gave back the golden file byte for byte.

## Keep boxes in your library

What you draw often, a labeled server, a pair of boxes that go together, a legend, can be kept
and placed again in any document, as Excalidraw's library keeps it
([design 12](../../architecture/designs/12-a-library-and-a-replaced-shape.md)).

1.  Select the boxes, then choose **Add to library** in the menu of the right button, or in
    the command palette. A connector, a group and a container are not kept, as a copy does
    not keep them.
2.  Open **Assets**. **Your library** comes first, each entry with a sketch of its boxes and
    their words as its title. The search finds an entry by its title too.
3.  Press an entry to place it in the free middle of the view, or drag it where it goes.
    Its boxes keep their names when the document does not use them, the entity of each box
    comes with it when the document lacks it, and a set of drawings it needs is imported.
4.  The cross on a tile, shown when the pointer is on it, removes the entry.

The library is kept in your browser, the same for every document you open in it.

On 2026-12-15, in Google Chrome, **4 Transport** and **5 Session** of the golden OSI model,
selected with Shift, and **Add to library** in the menu of the right button said "Kept
Transport and Session in your library. Open Assets to place it in any document."

![The studio in the light theme: 4 Transport selected in the OSI model, and the menu of the right button over it with Cut, Copy, Duplicate, Delete, Add to library, then Edit the words, Connect to…, Add a connected box, Replace with an asset…, then the layers, the groups and Lock](../../assets/studio/library-menu.jpg)

In fixture 60, a user asking a server, **Assets** showed the entry first:

![The studio in the light theme with the asset drawer open over the left of the canvas: Your library, with one tile, two stacked rectangles titled Transport and Session, above the set lonely-chart/annotations](../../assets/studio/library-drawer.jpg)

A press said "Placed Transport and Session as transport and session." and wrote the two
entities into the model, the boxes at 280, 215 and 280, 85, and `<reveal target="transport
session"/>` at the end of the scene; the top bar said **No problems**. The view of fixture 60,
960 by 400, had no free place for the two boxes, so they stood in its middle, over the lock.
A drop of the entry further right placed `transport-2` and `session-2`, since the names were
taken, and Cmd Z took them away. The cross on the tile said "Removed Transport and Session from
your library."

## Replace a box by a drawing

A rectangle that turns out to be a database becomes the drawing of a database without losing
what points at it, as a task becomes a gateway in a BPMN modeler. Select the box and press
**Replace with an asset…** in its pad, or choose it in its menu or the command palette. The
drawer opens titled "Replace" and the words of the box; a press on a drawing draws the box
with it, around the same middle. Its name, its entity, its words and every connector and
action that names it stay. **Change the shape** in the pad turns it back into a rectangle, a
diamond or an ellipse. Escape closes the drawer and leaves the box as it was.

In the same run, **Server** selected and **Replace with an asset…** opened the drawer; the
search `cylinder` kept one drawing:

![The studio in the light theme: Server selected, with its pad of five buttons; the drawer over the left is titled Replace Server, says Press a drawing to draw Server with it. Its name, its words and its connections stay., and shows the Cylinder of lonely-chart/shapes](../../assets/studio/library-replace.jpg)

A press said "Replaced Server with Cylinder and imported lonely-chart/shapes. Its connections
stay." The appearance became
`<appearance entity="server" asset="shapes.cylinder" at="690, 120" size="100, 120" text="Server"/>`,
and the arrow GET / still reached it:

![The studio in the light theme: the server is now a cylinder, still titled Server, selected, and the arrow GET / from the user ends on it](../../assets/studio/library-replaced.jpg)

**Change the shape** and **Rectangle** then said "Shape: rectangle." and wrote
`shape="rectangle"` in place of the asset, the size kept.

## Group and ungroup

With two boxes or more selected, press **Ctrl G**, or **Cmd G** on a Mac, or press **Group**
at the top of the inspector. A frame is drawn
around them, and the code gains a group written before its first member and a reveal of it
at the end of the scene. **Ctrl Shift G**, or **Ungroup** in the inspector, on a group's frame takes it apart: the group goes,
and every reveal, hide, spotlight, zoom, pan or fade that named it names its members.

In this run, selecting **5 Session**, then **4 Transport** with Shift, and pressing Cmd G
added line 46, `{id: group, members: [session, transport], shape: rectangle}`, which the code
showed, and the status line said "Grouped Session and Transport as group." The top bar still
said **No problems**:

![The studio after Cmd G on 5 Session and 4 Transport: a rounded frame stands around the two layers, selected; line 46 of the code, highlighted, reads id: group, members: [session, transport], shape: rectangle](../../assets/studio/group-light.jpg)

Cmd Shift G took it apart, selecting the two layers, and two Cmd Z gave back the golden file
byte for byte. A group that a `move` of a scene moves as one block is not taken apart: change
the move in the code first.

## Hold boxes in a container

A container is a box that holds other boxes, as a swimlane of a BPMN modeler or a frame of
Excalidraw does: a move of it takes what it holds, and a box dropped in it joins it. A lane is
a container inside another one. The document writes it as a group with its own place, size
and title ([the language](../language/build-a-plan.md#hold-boxes-in-a-container)).

*   **Draw one.** Choose **Frame**, **F**, and drag around the boxes it should hold. The
    container is written before them, so it is drawn under them, titled Frame, and joins the
    container it was drawn in. Its title stands 60 units above the highest box it holds: a
    drag close around the boxes grows upward to leave room for it. **Enter** writes its title,
    as for the words of a box.
*   **Put a box in or take it out.** Drag a box and drop it inside a container: it joins the
    innermost container under it, and leaves the one it was in. Dropped outside every
    container, it leaves its own.
*   **Add a lane.** Select a container: its pad offers **Add a lane**, and so do its menu of
    the right button and the command palette. The lane takes the width and the height of the
    container, under it, in the container that holds it, which grows; what stood below
    moves down by the same height.
*   **Make room.** Choose **Space**, **S**, and drag from where room is needed: across, and
    what stands wholly to the right of the line moves right; down, and what stands below
    moves down. A container the line crosses grows, and a bend of a connector beyond the line
    moves. A drag back takes room away, a container never below 40 units. When what moves
    passes the edge of the view, the view grows to hold it, with the margin it had.
*   **Lock.** **Ctrl Shift L**, or **Cmd Shift L** on a Mac, or **Lock** in the menu of the
    right button, writes `locked="true"` on what is selected and lets go of it. A click, a
    drag over an area, Tab and the Eraser pass it by, to what is under it. The right button
    on it offers only **Unlock**; on the empty canvas, **Unlock all**. The player ignores the
    lock.
*   **See the layers.** **Layers** in the top bar lists the parts of the view, the one drawn
    on top first, each container followed by what it holds, one step in. A row selects its
    part; its eye hides the part on the canvas while you work, which the file does not keep;
    its lock writes the lock.

On 2026-12-15, in Google Chrome, on a copy of fixture 147, a drag of Take the payment from the
shop into the warehouse said "Moved Take the payment into The warehouse." and wrote
`members="pick ship pay"` on the warehouse and `members="order"` on the shop. **Frame** and a
drag around Take the order wrote
`<appearance id="frame" members="order" shape="rectangle" at="330, 220" size="340, 190" text="Frame"/>`
before it, and the shop then held `frame`. **Add a lane** on the warehouse said "Added a lane
under The warehouse. The view is now 1920 by 1380.": the lane stood at 160, 800, the company
grew to 1020 units high and the legend moved down to 1200. **Space** and a drag of 200 units
to the right drew the band of the room:

![The studio in the light theme: Space in use in the tools; a pale blue band between two dashed lines crosses the company from top to bottom, between Pick the items and Ship the parcel](../../assets/studio/structure-space.jpg)

The release said "Made 200 units of room across: moved 1 thing and widened 4 containers. The
view is now 2120 by 1380." Ship the parcel, selected, and Cmd Shift L said "Locked Ship the
parcel: a click passes it by. The right button on it unlocks it."; a click on it then selected
nothing, and the right button on it offered only Unlock:

![The studio in the light theme: the company with its three lanes; the menu of the right button over Ship the parcel holds one item, Unlock, with Cmd Shift L](../../assets/studio/structure-locked.jpg)

**Layers** listed the view, the lanes one step in and their boxes two, the legend and Ship
the parcel locked; the eye of the legend hid it on the canvas and left the file as it was:

![The studio in the light theme with the panel Layers open over the right of the canvas: the three connectors, The company, then Lane, The warehouse with Ship the parcel, Pick the items and Take the payment, The shop with Frame and Take the order, and Each lane is one team.; the locks of Ship the parcel and of the legend are pressed](../../assets/studio/structure-layers.jpg)

## Connect two boxes

Point at a box, or select it: four round ports, filled with the blue of the selection,
appear outside the middles of its sides. Drag from one toward another box. With the tool
**Arrow**, a drag from anywhere inside a box does the same
([the tools](#use-the-tools-over-the-canvas)). The dashed line you drag is the connector as
it will be drawn, with its real turns:

| Where the pointer is | What the canvas shows | What the release does |
|---|---|---|
| On a box, or within 24 pixels of its outline | The box is outlined and pulls the end to it, as Excalidraw binds an arrow before it touches a shape; the middles of its four sides show as points | Connects the two boxes; the route chooses the side |
| Within 20 pixels of the middle of a side | The point there is filled, and the line enters by it, as a connection point of draw.io | Connects them, and fixes the end to that side with `to-side` |
| Over no box | A dashed box shows where a copy of the box you started from will stand; within 12 pixels of being level with it, or straight above or below it, it stands level | Adds that copy, connected ([make from what is selected](#make-from-what-is-selected)) |
| Back on the box you started from, or within 24 pixels of it | The ports and a plain line | Nothing |

On 2026-12-15, a document held **Client** and **Server**. A drag from the port on the right of
Client, stopped 12 pixels before the left side of Server, outlined Server and filled the point
on its left:

![The studio during a drag from the right port of Client: a dashed blue line leaves Client to the right, turns down halfway and enters the left side of Server, which is outlined thickly with a small point on the middle of each side, the left one filled](../../assets/studio/connect-light.jpg)

The release wrote a relation of the model, its connector in the view and a reveal at the end
of the scene, in one step of undo, and the status line said "Connected Client to Server at the
middle of its left side.":

```yaml
- {id: client-to-server, from: client, to: server}
- {relation: client-to-server, connector: elbow, to-side: left}
- reveal: client-to-server
```

By keyboard, select a box and press **A**: the list "Connect ... to" names the other boxes;
choose one with the arrows and press **Enter**, or **Escape** to close it. In a run of
2026-12-12, **5 Session** selected and **A** opened the list with the six other layers,
Application focused; End and Enter connected Session to Physical, the list closed, and the
focus was back on the canvas:

![The list Connect Session to over the canvas, naming Application, Presentation, Transport, Network, Data link and Physical, the first focused; Session shows its four ports](../../assets/studio/connect-list-light.jpg)

A connector draws a relation between two things of the model, so a box that shows no thing,
such as a drawing of the asset drawer or a text with only an `id`, becomes one as it is
connected: the model gains an entity of the box's name, titled as the box says, and the
appearance shows that entity in place of its `id`. A drawing with no words of its own keeps
none (`text=""`), rather than showing the title of its new thing. In this run, connecting two
rectangles of the set `shapes` in a document with no model wrote:

```xml
<model>
  <entities>
    <entity id="rectangle" title="Rectangle"/>
    <entity id="square-2" title="Square 2"/>
  </entities>
  <relations>
    <relation id="rectangle-to-square-2" from="rectangle" to="square-2"/>
  </relations>
</model>
...
<appearance entity="rectangle" asset="shapes.rectangle" at="400, 400" size="240, 160" text=""/>
<appearance entity="square-2" asset="shapes.rectangle" at="1200, 700" size="240, 160" text=""/>
<appearance relation="rectangle-to-square-2" connector="elbow"/>
```

The reveal that named `rectangle` names its entity now, by the same word, so the story is
unchanged. A box whose name a thing of the model already has is refused, with "The model
already has a thing named ... Give this box another name in the code to connect it."

## Change the route of a connector

Click a connector to select it: a round handle stands on each of its ends, a filled one on
each of its bends, and a fainter, smaller one halfway along the line between each two of
those, as Excalidraw shows the points of an arrow selected. Each handle answers the pointer
in a circle of 24 pixels.

| Drag or click | What it does | What the document gains |
|---|---|---|
| The handle between two points | Adds a bend where it is let go, snapped level with the point before or after it within 8 pixels | `via="x,y"` on the connector, the bends in order |
| A bend | Moves it, snapped the same way | The bend's new `x,y` in `via` |
| A bend, twice | Removes it | `via` without it; no `via` when none is left |
| An end, onto another box or within 24 pixels of it | Joins the connector to that box; the relation of the model joins its thing | The relation's `from` or `to` |
| An end, within 20 pixels of the middle of a side of a box | Fixes the end to that side, as a fixed point of draw.io. While an end is dragged, the box that pulls it shows the middles of its four sides as points, the one that fixes it filled | `from-side` or `to-side` |
| An end, further inside a box | Frees the end: the route chooses the side | No `from-side` or `to-side` |

The route redraws under the pointer during the drag, and stays drawn after the release while
the edit is written. **Ctrl Z** undoes the drag in one step. An elbow that would cross
another box of the view goes around it, without a bend
([how a route goes around](../language/build-a-plan.md#bend-a-connector-fix-its-sides-and-route-it-around)).
The inspector shows the same three keys under **Advanced**, where the keyboard reaches them.

On 2026-12-14, a session in Google Chrome opened fixture 143, a firewall between a client and
a server. The request, an elbow from the client to the server, went over the firewall by
itself; selected, it showed its two ends and one handle in the middle:

![The request selected: it leaves Client to the right, rises over the pale vermilion Firewall, runs along its top and drops into Server; a round handle on each end and a faint one in the middle of the top run; the dashed reply runs under Firewall](../../assets/studio/route-handles-light.jpg)

The middle handle, dragged down under the firewall to 960, 860 and let go, wrote
`<appearance relation="request" connector="elbow" via="960,860"/>`, and the status line said
"Added a bend to request.". The elbow now leaves the bottom of the client, runs under the
firewall through the bend, and enters the bottom of the server:

![The request with one bend under Firewall: it leaves the bottom of Client, runs down and across under Firewall through a filled handle, and rises into the bottom of Server; faint handles halfway on each side of the bend](../../assets/studio/route-bend-light.jpg)

A double click on the bend wrote the connector back without `via`. Then the start of the
reply, dragged from the bottom of the server onto the middle of the right side of the
monitor, showed the points of the monitor's sides and the route from there while the pointer
moved:

![The start of the reply dragged onto Monitor: Monitor is outlined thickly with a point on each side, the right one filled, and the dashed reply already runs from there down beside Firewall and under it to Client; the style panel stands over the left of the canvas](../../assets/studio/route-end-light.jpg)

The release changed two lines, and said "Connected the start of reply to Monitor at the middle
of its right side.":

```xml
<relation id="reply" from="monitor" to="client" label="reply"/>
<appearance relation="reply" connector="elbow" line="dashed" from-side="right" to-side="bottom"/>
```

**Ctrl Z** put both back as they were. The end of a connector moves only onto a box:

| What you tried | What is said |
|---|---|
| Drop an end on the empty canvas | "An end of a connector stays on a box. Drop it on a box to connect it there." |
| Drop an end on the box at its other end | "A connector does not join a box to itself. Drop the end on another box." |
| Select a connector of a Mermaid view | It shows no handles: its route comes from its file |

## Make from what is selected

Five ways make the next box from the one you have, as draw.io, Excalidraw and the BPMN
modelers do: the arrows on its ports, a connector dropped on the empty canvas, Ctrl with an
arrow, the pad beside it, and the menu of the right button.

**The arrows on the ports.** Each of the four ports of a box shows a small arrow pointing
away from the box. A click on a port, with no drag, adds a copy of the box on that side: a
new thing of the model like it, with its shape, colors and words, joined to it by a new
relation drawn as an elbow, and revealed at the end of the scene with its connector. The copy
is selected, so a second click on one of its ports goes on from it. A drag from a port
connects instead ([connect two boxes](#connect-two-boxes)).

The copy stands 120 units beyond the box. When that place is taken, it goes a step further
on the same line; when the line leaves the view, it tries the lanes beside the line, nearest
first; when they are full, it takes the free place of the 20-unit grid nearest to where it
would have gone. It never stands outside the view, which shows only its own size.

On 2026-12-14, a document held one box, **Order**, at 700, 380. Pointing at it showed its
ports with their arrows:

![The box Order with four round blue ports, each holding a small white arrow pointing away from the box](../../assets/studio/port-arrows-light.jpg)

A click on the port on its right said "Added order-2 to the right of Order, connected." and
wrote, all in one step of undo:

```yaml
model:
  entities:
    - {id: order, title: Order}
    - {id: order-2, title: Order}
  relations:
    - {id: order-to-order-2, from: order, to: order-2}
...
      - {entity: order-2, shape: rectangle, fill: pale-blue, at: [1140, 380], size: [320, 200], text: Order}
      - {relation: order-to-order-2, connector: elbow}
...
          - reveal: [order-2, order-to-order-2]
```

**A connector dropped on the empty canvas.** A drag from a port, or with **Arrow**, let go over
no box puts the copy there, its corner on the 20-unit grid, or level with the box it comes
from. The dashed box shows the place before you let go:

![The studio during a drag from the bottom port of Client over the empty canvas: a dashed blue line runs straight down to a dashed, tinted box of the size of Client, straight below it](../../assets/studio/connect-copy-light.jpg)

**Ctrl and an arrow**, or **Cmd** and an arrow on a Mac. With one box selected, **Ctrl ↓** adds
the copy below it, connected, and selects it, so the next press goes on from there, as the
flowchart of Excalidraw does. **Ctrl ←**, **Ctrl ↑** and **Ctrl →** add it on their side. On a
Mac, Control and an arrow belong to the system: use Cmd. After the drop above, **Cmd →** made
the third box of the row:

![Client, with a line to Server on its right and one straight down to a second Client, which an arrow joins to a third one beside it](../../assets/studio/connect-flow-light.jpg)

**The pad.** One box selected shows a column of buttons beside its top right corner, past
its port: **Add a connected box**, which adds the copy to its right; **Connect to…**, which
opens the list that **A** opens; **Change the shape**, which offers Rectangle and Ellipse and
writes `shape`; and **Delete**. A button that does not apply to the box is left out: a box
that cannot be connected offers neither of the first two, and a text, a line or a drawing
does not offer a shape. The pad gives way while you drag, type words, choose a tool other
than Selection, or open a menu.

![Two boxes Order joined by an arrow; the second is selected, with its handles and ports, and beside it a column of four buttons: add, connect, shapes and delete](../../assets/studio/context-pad-light.jpg)

**The menu of the right button.** The right button on a box selects it, unless it is
selected already, and opens its menu at the pointer: Cut, Copy, Duplicate and Delete; Edit
the words, Connect to… and Add a connected box; Bring to front and Send to back; Group and
Ungroup. A line parts each group, and a command that does not apply stays in its place,
disabled, as Group with one box. The right button on the empty canvas opens the menu of the
canvas: Paste, Select all, Add a box here, Add a text here, which put what they add at the
pointer, and Show the whole scene. **Escape** or a click outside closes a menu.

![The menu of the right button open on the second box Order, listing Cut, Copy, Duplicate, Delete, Edit the words, Connect to, Add a connected box, Bring to front, Send to back, Group and Ungroup, with their keys](../../assets/studio/context-menu-light.jpg)

**Ctrl A**, or **Cmd A** on a Mac, selects every box and connector of the scene on screen, as
**Select all** does.

## Style what is selected

Select anything on the canvas, and the style panel opens over its left, as Excalidraw shows
the style of a selection. It offers the rows the things selected take, in this order:

| Row | Takes | Values |
|---|---|---|
| **Stroke** | Boxes, texts, connectors, lines, drawings, groups | Five quick swatches, the theme's own, foreground, vermilion, bluish green and blue, then the color chosen, which opens the picker (see below). The stroke of a text colors its words. |
| **Background** | Boxes, groups | The theme's own and four pale fills, then the color chosen, which opens the picker with every hue at its pale shade and the canvas. |
| **Stroke width** | Boxes, connectors, lines, groups | Thin, the theme's own; bold; extra bold. |
| **Stroke style** | Boxes, connectors, lines | Solid, dashed, dotted. |
| **Edges** | Rectangles and diamonds | Sharp, round, the default: the corners of the shape. |
| **Arrow type** | Connectors | Straight, curved, elbow. |
| **Start**, **End** | Connectors, lines | None, arrow, triangle and circle in the row; the button after them opens all fourteen arrowheads, and shows the one chosen when the row does not have it. |
| **Font size** | Boxes, texts | S 24, M 32, L 48 and XL 64 scene units. |
| **Text align**, **Text position** | Boxes, texts | Left, center, right; top, middle, bottom. |
| **Opacity** | Anything but a group | A slider from 0 to 100 by tens; the release of the thumb, or each arrow key, is one change. |
| **Layers** | Anything | Send to back, send backward, bring forward, bring to front. |
| **Align** | Two things or more | The six alignments, and with three or more the two distributions. |
| **Actions** | Anything | Duplicate, delete, and group two things or more or ungroup a group. |

A choice is written on every thing selected that takes its key, as one step of undo, and the
status line says it: "Background: Pale blue, on 2 things." The theme's own value removes the
key, so the document keeps only what differs from the theme. An option is pressed when the
things selected share it, and none is when they differ.

On 2026-12-14, in the document of [fixture 140](../language/build-a-plan.md), Queue selected
and **Dotted**, **Pale vermilion** and **L** said "Stroke style: Dotted.", "Background: Pale
vermilion." and "Font size: Large, 48.", and its line became
`<appearance entity="queue" shape="rectangle" at="320, 420" size="480, 240" font-size="48" fill="pale-vermilion" stroke="blue" stroke-width="4" line="dotted"/>`.
With Queue and Worker selected, the panel shows the rows of a box and the alignment of two
things; the stroke differs, so no stroke is pressed:

![The studio in the light theme: the style panel over the left of the canvas, with Stroke, Background, Stroke width, Stroke style, Font size, Text align, Text position and Layers, for Queue and Worker, both outlined](../../assets/studio/style-panel-light.jpg)

### Choose a color in the picker

The swatch after the quick ones shows the color chosen, and opens the picker of Excalidraw:

1.  **The colors the document uses**, when it writes colors of its own such as `#1f6feb`,
    the most used first.
2.  **Colors**, a grid of five a row: for a stroke the theme's own, foreground, muted and
    accent, then gray, vermilion, orange, yellow, bluish green, sky blue, blue and reddish
    purple. A letter takes a color of the grid, row by row: Q W E R T, A S D F G, Z X.
3.  **Shades**, the five of the hue chosen, from the lightest to the strongest: `faint-`,
    `pale-`, `soft-`, the hue, `deep-`. The keys 1 to 5 take them. A color that is not a hue,
    such as the theme's own, says "This color has no shades."
4.  **Hex code**, a color of its own, six digits and Enter; it does not change with the theme.

The picker stays open while you try colors; Escape or a press outside closes it. Every color
but the hex code is a word of the theme, so it changes with the light and the dark theme and
keeps its contrast. A shade that is light for a line says so in its tooltip, "under 3:1 on the
canvas", and one that is dark for words on a background, "under 4.5:1 with the text".

On 2026-12-15, in a document of four shapes, the diamond Review? selected, the swatch of the
stroke, then **S** and **5**, wrote `stroke="deep-orange"` on its line, and the picker showed
the five shades of orange with the strongest pressed
([the note](../../verification/2026-12-15-the-color-picker-of-the-style-panel.md)):

![The studio in the light theme: the diamond Review? selected, the style panel at the left with the rows Edges and Opacity, and the picker open beside it with the grid of colors, orange pressed, the five shades of orange with the strongest pressed, and the field Hex code](../../assets/studio/color-picker-light.jpg)

The same, in the dark theme, where each word is drawn from the dark tokens:

![The studio in the dark theme: the same picker over a dark canvas, the shades of orange from dark to light, the strongest pressed](../../assets/studio/color-picker-dark.jpg)

**Sharp** in **Edges** then wrote `edges="sharp"` on the diamond. The draft, at an opacity of
40, is drawn faint and can still be selected; its slider says 40:

![The studio in the light theme: Draft selected, drawn faint at 40, the slider of Opacity at 40, the diamond Review? with sharp corners and Plan with sharp corners](../../assets/studio/edges-and-opacity-light.jpg)

### Give it a drawn look

Three rows make a box look drawn by hand, for an idea that is not settled:

*   **Fill**, once a background is chosen: hachure, cross-hatch or solid.
*   **Sloppiness**, for a shape, a line or a connector: architect is clean, artist strays a
    little, cartoonist strays more.
*   **Font family**, for anything with words: hand-drawn, normal or code.

On 2026-12-15, in the OSI model, 4 Transport and 5 Session selected, **Pale blue**,
**Cross-hatch**, **Cartoonist** and **Hand-drawn** wrote on the line of Transport:

```xml
<appearance entity="transport" shape="rectangle" at="760, 490" size="400, 100" text="4 Transport" font-family="hand-drawn" fill="pale-blue" fill-style="cross-hatch" sloppiness="cartoonist"/>
```

Ctrl Z took each choice back. In [fixture 149](../language/build-a-plan.md#draw-a-box-by-hand),
the diamond selected shows its three choices pressed:

![The studio in the dark theme: the diamond Worth it? selected, filled with blue lines, its words handwritten, and the style panel with Hachure, Artist and Hand-drawn pressed](../../assets/studio/drawn-by-hand-dark.jpg)

The lines stay the same when the box moves, and in [an exported picture](#export-a-picture).
The handwriting is a font of your computer, so another computer may draw another one.

### Style a connector

The connector selected then, **Elbow** and **Many** from the arrowheads of the end wrote
`<appearance relation="queue-to-worker" stroke="blue" connector="elbow" line="dashed" head="crowfoot-many" tail="circle"/>`.
The tip takes the color of the line:

![The style panel of the connector from Queue to Worker: Stroke, Stroke width, Stroke style, Arrow type with Curved chosen, Start with Circle chosen, End with its button showing the outlined triangle, and the popover of every arrowhead open beside it](../../assets/studio/arrowheads-light.jpg)

A press within 6 pixels of a connector selects it, at any zoom. **Ctrl ]** (Cmd on a Mac)
brings what is selected forward and **Ctrl [** sends it backward; with **Shift**, to the front
and to the back. The layers are the order of the appearances in their view, which the canvas
draws in.

The inspector, folded at first, keeps every key, with those the panel does not offer, such as
a stroke width of 5 or a font size of 30. **Inspector** in the top bar unfolds it; it then
opens unfolded on the next visit. The same keys draw a `line` shape, whose ends have nothing
unless it says so. The language gives them in
[Build a plan](../language/build-a-plan.md#draw-the-line-and-the-ends-of-a-connector).

## Align and distribute

Select two boxes or more, then press **Alt** (Option on a Mac) with a letter: **A** for the
left edges, **H** for the centers across, **D** for the right edges, **W** for the tops,
**V** for the middles down, **S** for the bottoms. With three boxes or more, **Alt Shift H**
spaces them evenly across and **Alt Shift V** down; the two at the ends stay.

In this run, Session, Transport and Network of the OSI Model stood at 260, 890 and 1140
across, each 400 wide. With the three selected, Alt Shift H moved Transport to 700, halfway,
and said "Spaced Session, Transport and Network evenly across." Alt H then lined them up on
the middle of the box around them, and the code held `at: [700, 360]`, `[700, 490]` and
`[700, 620]`:

![The canvas after Alt H: 5 Session, 4 Transport and 3 Network selected and stacked one under the other, a little to the left of the other layers; lines 46 to 48 of the code say at 700](../../assets/studio/align-light.jpg)

Pressed again, Alt H changed nothing and said "Aligned the centers of Session, Transport
and Network across: they already are." Each arrangement is one step of undo.

## Zoom and pan

Press **plus** to zoom in on the middle of the canvas and **minus** to zoom out, or pinch on a
trackpad, or turn the wheel with **Ctrl** held, to zoom under the pointer. Scroll, or hold
**Space** and drag, or drag with the middle button, or drag with the **Hand**, to pan. **Shift 2** zooms to what is
selected, and **Shift 1** shows the whole scene again. The document does not change, and
undo does not see it.

The corner at the lower left of the canvas holds the same actions as buttons, as in
Excalidraw: **Zoom out**, the zoom itself, which a click turns back to the whole scene,
**Zoom in**, then **Undo** and **Redo**. A button that cannot act is greyed: Zoom in at
1600%, Zoom out at 25%, Undo before the first change and Redo when no undo came before it.

While the view is zoomed or moved, a minimap stands at the lower right of the canvas, as in
draw.io and the BPMN modelers. It draws the whole scene small, its boxes and connectors in
light lines, and frames the part in sight. A press on the minimap brings the view to that
place, and a drag moves the view with the pointer. At the whole scene the minimap goes
away, since the canvas shows everything already.

In this run, at 1440 by 900 pixels, in the OSI Model, two clicks on **Zoom in** said "Zoom
400%." and showed 480 by 270 units around Transport. The corner said 400%, Undo and Redo
were greyed, and the minimap framed Transport in the stack of layers:

![The canvas zoomed in on 4 Transport, with 5 Session above and 3 Network below; at the lower left the corner holds minus, 400% and plus, then Undo and Redo; at the lower right the minimap draws the seven layers small, with a blue frame around Transport](../../assets/studio/zoom-light.jpg)

A press near the lower right of the minimap moved the view to 1302, 736, the same 480 by 270
units, and **Shift 1** said "Zoom 100%, the whole scene." and took the minimap away. The file
was the golden one throughout.

## Find on the canvas

Press **Ctrl F**, or **Cmd F** on a Mac, with the focus anywhere but the code: **Find on the
canvas** opens over the top right of the canvas, as in draw.io. Type words. It finds the
boxes and connectors of the scene on screen whose words or identifier hold them, with no
regard to capitals or accents, in reading order: the row above first, then left to right. It
says which thing of how many is shown, lists the first eight with the words found marked,
and leaves out what the moment does not show yet. **Enter** goes to the next thing and
**Shift Enter** to the one before, a click on a thing of the list goes to it, and going to a
thing selects it and brings it into sight. **Escape** closes Find and gives the focus back to
the canvas. Ctrl F inside the code stays the search of the code.

In this run, zoomed in on the lower right of the OSI Model, Ctrl F and "trans" said "1 found"
and listed 4 Transport, with Trans marked. Enter selected Transport, said "1 of 1: 4
Transport." and brought the view back to it:

![Find on the canvas over the top right of the canvas: the words trans typed, 1 of 1 under them, and 4 Transport listed with Trans underlined; on the canvas 4 Transport is selected with its handles, at 400%](../../assets/studio/find-light.jpg)

When nothing holds the words, Find says "Nothing on this scene holds these words." and
Enter does nothing.

## Run a command from the palette

Press **Ctrl K**, or **Cmd K** on a Mac, or click **Search** in the top bar: the command
palette opens over the canvas, as in VS Code, Figma and Excalidraw. Type words: it finds the
commands of the studio by the start of their words or by other words they go by, the best
first, then the ones used lately. Each command shows its group and its keys, so the palette
also teaches the keys. **Enter** or a click runs the command and closes the palette; Escape
closes it with nothing run.

The palette holds every command of the studio: undo and redo, save, copy, cut, paste,
duplicate, delete, select all, group and ungroup, the four layers, each tool, the zoom, Find,
the panels, Export image and the two modes, the theme, each scene of the story, Play, all documents and the keys. A command
that cannot apply now is hidden, and when its whole name is typed it shows greyed, with why.

In this run, with Transport selected at 400%, Ctrl K and "zoom" listed four commands, each in
the group View with its key:

![The command palette over the canvas, the words zoom typed, 4 commands, and Zoom in with plus, Zoom out with minus, Zoom to the whole scene with Shift 1 and Zoom to what is selected with Shift 2, each in the group View](../../assets/studio/palette-light.jpg)

"zoom to the whole" and Enter closed the palette and said "Zoom 100%, the whole scene.".
Ctrl K, "find" and Enter opened Find with the focus in its field. With nothing selected,
"group" showed Group greyed, saying "Select two things or more to group them.".

## See every key

Press **?** with the focus on the canvas, or choose **Keys** in the main menu or in the
palette: a dialog lists every key of the studio in four groups, Tools, Edit, Arrange and
View, each with what it does. The keys show as the computer writes them: Ctrl on Windows and
Linux, the command sign on a Mac.

![The dialog Keys over the studio in four columns: Tools from Hand H to Back to Selection Escape, Edit from Undo to Move along one axis, Arrange from Group to Space evenly down, and View from Zoom in to Go to the next region, with Export image, Hide the panels and View only](../../assets/studio/keys-light.jpg)

## Export a picture

Press **Ctrl Shift E**, or **Cmd Shift E** on a Mac, or choose **Export image…** in the main
menu, in the menu of the right button or in the palette. A dialog shows the picture before it
is made:

| Choice | What it does |
|---|---|
| **Shows** | **Selection**: what is selected, with what its containers and groups hold and the connectors between its boxes. **Scene**: everything on screen at this moment. With nothing selected, the picture is the scene. |
| **Background** | **Canvas**: the color behind the boxes. **None**: transparent, to lay the picture over another; the dialog shows a checkerboard behind it. |
| **Scale of the PNG** | **1×**, **2×** or **3×**: the pixels for one unit of the scene. The size in pixels is written below. |

**Save PNG** and **Save SVG** give the file to your browser, which saves it where it saves
every download. **Copy PNG** puts the picture on the clipboard, in a browser that allows it.
The picture is cropped to what it shows, with a little room around it, takes the theme on
screen, and never holds handles, guides or the zoom.

In this run, in the golden presentation of the OSI model, a click on 4 Transport and a Shift
click on 5 Session selected two layers. Ctrl Shift E showed both, "PNG of 864 by 524 pixels.",
and **Save PNG** said "Made
the-osi-model-and-what-tcp-ip-implements-seven-layers-selection.png. Your browser saves it."
([the note](../../verification/2026-12-15-out-of-the-studio.md)):

![The dialog Export image over the studio: the picture of 5 Session and 4 Transport, Shows with Selection chosen, Background with Canvas chosen, Scale of the PNG with 2 times chosen, the size 864 by 524 pixels, what was saved, and the buttons Close, Copy PNG, Save SVG and Save PNG](../../assets/studio/export-image.jpg)

The player exports the whole frame of a moment, as PDF too, from its menu **Export frame**;
the studio exports a part of it.

## Hide the panels

Press **Alt Z**, **Option Z** on a Mac, to draw with the whole window: the top bar, the code,
the inspector, the storyboard, Layers and the style panel step aside. The tools, the pad
beside a box, the main menu and the corner stay, and every key and gesture of this page
works. **Alt Z** again, or **Show the panels** at the bottom of the canvas, brings the panels
back as they were.

![The studio without its panels: the tools at the top, the main menu, 4 Transport selected with its handles, ports and pad, the corner of the zoom, and the button Show the panels at the bottom](../../assets/studio/without-panels.jpg)

## Look without editing

Press **Alt R**, **Option R** on a Mac, before you show a drawing to someone, or to read one
without touching it. A drag moves the view instead of a box, the arrows move it too, and the
zoom, Find, Play and Export image work. Nothing can be selected, moved, connected, typed or
undone, and the tools, the panels and the ports of the boxes are gone. **Alt R** again, or **Edit again** at the bottom of the
canvas, goes back to editing.

In this run, a drag over 4 Transport moved the view, and Delete, Ctrl Z, an arrow, a double
click and the letters of the tools left the file as it was, byte for byte:

![The studio while only viewing: the seven layers with nothing selected, the top bar without the buttons of the panels, no tools, the corner of the zoom, and the button Edit again at the bottom](../../assets/studio/view-only.jpg)

Both modes end when the page is loaded again, so the studio always opens ready to edit.

## Type the words of a box

Select a box and press **Enter**, or double click it, a box just added by the tool **Box** or a
drawing just placed from the drawer included. A field takes the place of its words,
with them selected. It has no border and no background, as in Excalidraw: only the words and
the caret show, where the canvas draws them, and the canvas leaves out the words of the box
while the field is open. The field of a text widens as its words grow. In the field: type, then press **Enter** to keep the new words or **Escape** to leave
them. With an input method that composes characters, Enter first takes the candidate; the
next Enter keeps the words. If the view writes its own `text` for the box, that changes; if
the box shows the title of its thing, the title changes in every view. A box that shows no
thing and has no words, such as a rectangle of the drawer, gains its own `text`.

On 2026-12-13, a double click on a box just added and "Payment gateway" with Enter said
"Renamed Box 2 to Payment gateway in every view.", and a double click on a rectangle of the
drawer and "Queue" wrote `text="Queue"` on its appearance.

In this run, **Text** dragged across the top and "Order service, version two" typed showed
the words where they stand, wider than the text drawn, with the caret at their end; Enter
kept them and widened the text to hold them:

![The text being typed over the canvas: Order service, version two, with the caret after two, no border or background around the words, inside the outline and handles of the selected text; Box stands below](../../assets/studio/text-light.jpg)

Before that, Enter on Transport, a Japanese composition taken as `トランスポート`, " 4" and
Enter wrote `text: トランスポート 4` into line 47 and the file, and the status line said
"Changed the text of Transport to トランスポート 4." Escape after the double click left it so,
and Cmd Z gave back the golden file.

A text, of shape `text`, grows to hold its words when they are kept: its width becomes what
draws them at their full size, six tenths of its height, and it keeps its middle, in the same
step of undo. A text of 320 by 80 that takes "A browser asks a server" becomes 687 wide.

## Place the words of a box

**Text align** (`text-align`: `left`, `center`, `right`) and **Text position**
(`vertical-align`: `top`, `middle`, `bottom`), in the style panel and in the inspector under **Text**, stand the
words of a box where draw.io and Excalidraw offer them: in the middle by default, or against
a side, half their size away from it. The words of a drawing stand under it by default;
`top` puts them over it and `middle` on it. The field of text opens where the words stand.

On 2026-12-13, in the document of
[fixture 119](../language/build-a-plan.md#place-the-words-of-a-box), **Browser** selected
showed its Text position, bottom; **The network** stands at the top left of its area, and
**Server** at the top right:

![The studio in the light theme: a large area titled The network at its top left holds Browser, selected, its word at the bottom, and Server, its word at the top right; the inspector shows Text align not set and Text position bottom](../../assets/studio/text-align-light.jpg)

In the session, Box selected, Text position top and Text align left said "Changed text
position of Box to top." and "Changed text align of Box to left.", and the canvas drew its
word at 20, 40 of the box, anchored at its start.

## Undo a move

A drag is one step of undo, whatever its length: **Ctrl Z**, or **Cmd Z** on a Mac, or
**Undo** in the corner at the lower left of the canvas, puts every box it moved back, in the
code and in the file. In this run, Ctrl Z after the drag of
Transport gave back `at: [760, 490]`, and the file held it when read 1.4 seconds later.

## When a move is refused

The studio moves only what it can write honestly. When one box of a move cannot move,
nothing moves, and the status line read by screen readers says why:

| What you tried | What is said | What to do |
|---|---|---|
| Drag a connector | "A connector follows the boxes it joins. Move one of them." | Move a box it joins, or select the connector and drag a handle of its route |
| Drag a part of a view drawn from a Mermaid file | "A view of kind mermaid places its parts from its source. Change the source to move them." | Edit the `.mmd` file; its layout places the parts |
| Drag a box at a moment while a `move` of it goes on | "It is moving at this moment. Choose the moment after its move to change where it goes." | Choose the moment after that move in **In this scene**, or the end of the scene |
| Drag a box that a `move` places with other things, or through its group | "A move of this scene takes it with other things. Change the `to` of that move in the code." | Change that `to` in the code, or split the move |
| Drag a box that a `move` written in another file places | "A move of this scene places it, and that move is not written in this file. Change it where it is written." | Change the move in the file that writes it |
| Resize a box that a `move` places at the moment shown | "A move places it at this moment. Resize it at a moment before its move, or change its size in the code." | Choose a moment before the move, or change `size` in the code |
| Drag a box whose `at` is an expression | "Its place is an expression, which the studio does not solve from a drag yet. Change it in the code." | Change the expression in the code |
| Drag a part that no appearance draws, such as the diamond of a Mermaid flowchart | "This part is drawn by no appearance of the document, so it has no place to change." | Nothing: it has no place of its own |

If the compiler refuses the edit itself, the status line says "Not moved:" and the
compiler's reason, and the code is unchanged.

## Limits

*   **A move snaps, a resize does not yet.** The handles and the arrows place a box where
    they say; align and distribute arrive with the next branch
    ([design 10](../../architecture/designs/10-the-studio.md#4-build-steps)).
*   **One moment at a time.** The canvas shows the end of the scene chosen in
    [the storyboard](tell-the-story-in-the-storyboard.md), or the moment after an action
    chosen in **In this scene**, and a drag changes what places the box at that moment.
*   **A move of one box.** A drag changes the `to` of a `move` whose only target is the
    box. A move of several targets, or of a group, takes them together, so its `to` is
    changed in the code.
*   **The inspector's Position is the appearance's.** With a box a move places, the note
    above the fields says where the move puts it; the fields keep showing the `at` written
    in the view.
*   **Whole scene units.** A move is rounded to whole units of the scene, a turn to whole
    degrees.
*   **A turned box is resized in the code.** Its square handles come back at 0 degrees.
*   **A connector turns once between two of its points.** An elbow joins each two of its
    ends and bends with one turn, so a bend sets where the line turns; a segment of an
    elbow is not dragged alone, as in Excalidraw, but by the handle beside it, which adds a
    bend.
*   **An end moved joins the relation.** The relation of the model takes the box an end is
    dropped on, in every view that draws it; a view that does not show that box no longer
    draws the connector.
*   **A selection by area takes what is wholly inside.** A box the rectangle only crosses
    stays out, as in draw.io.
*   **A link of a Mermaid view has the style of its file.** `line`, `head` and `tail` style
    the connectors of a canvas view.
*   **An arrow joins two boxes.** The tool **Arrow** does not draw a free line, since a
    connector draws a relation between two things of the model; a drag that ends on the empty
    canvas adds a copy of its box there, connected. **Line** draws a line with its own ends, which
    joins no box.
*   **A line drawn by hand is one stroke of one width.** Its width does not follow the speed
    or the pressure of the pointer; the style panel sets its stroke and its width.
*   **A copy with Alt moves a box by its place.** A straight line, written by its `from` and
    `to`, is copied where it was.
*   **The style panel offers the values used most.** A stroke width, a font size or a
    color it does not offer is written in the inspector or in the code; the panel then
    presses no option of that row, or shows a color of its own on its More button.
*   **The style panel styles a canvas view.** A part of a Mermaid view, an entity of the
    model or an action is styled in the inspector or in its file.
*   **A connected copy goes the way of its port.** The pad's and the menu's **Add a
    connected box** put it to the right; the ports, Ctrl with an arrow and a connector dropped on
    the empty canvas choose the other sides. The copy is a new
    thing with the title of its box; rename it in the inspector or the code.
*   **The pad changes a box or a drawing into a rectangle, a diamond or an ellipse.** A text
    and a line keep their shape; a box takes a drawing with **Replace with an asset…**.
*   **The library is your browser's.** Another browser, or a private window, has its own; an
    entry keeps no connector between its boxes, and is not renamed or exported to a file.
*   **A picture shows one moment.** It holds what the canvas shows at the end of the scene, or
    at the action chosen, in the theme on screen, and it is not opened again as a document. A
    PNG of more than 16,777,216 pixels is not made: the dialog says so, and an SVG or a smaller
    scale is.
*   **View only protects from your own hand.** The file can still change: an edit made in
    another program shows on the canvas, as it does while editing.
*   **A press places in the free middle of the view.** When the view has no room for what is
    placed, it goes in the middle, over what is there; drag it where it goes, or make room
    with **Space** first.
*   **A container holds what its document lists.** A member dragged out of its frame by a
    move of the scene, or by a change in the code, stays a member; the drop of the studio is
    what changes membership. A container is not resized to its members.
*   **The eye of Layers is for this session.** What it hides is shown again when the studio
    is opened again, and the player always shows it.
*   **Space moves what has a place written.** What automatic layout placed stays where the
    layout puts it.
*   **A text grows, it does not wrap.** Its words stay on one line; a text never shrinks
    when words are taken away.

## What was measured

On 2026-12-12, in Google Chrome, at 1280 by 800 pixels: the work of each frame of a drag,
composing the moved plan and drawing it, took 0.10 milliseconds (median of 189 frames; the
slowest 2.4), and the code showed the new place 16.2 milliseconds after the release (median
of 10). The console had no message ([the note](../../verification/2026-12-12-the-move-on-the-canvas.md)).
A frame of a resize took 0.20 milliseconds of work (median of 40), and a handle answered the
pointer in a square of 24 pixels around its square of 8
([the handles](../../verification/2026-12-12-the-handles-on-the-canvas.md)). A frame of a
turn took 0.20 milliseconds (median of 30)
([the turn](../../verification/2026-12-12-the-turn-on-the-canvas.md)). A frame of a drag from
a port took 0.10 milliseconds (median of 32)
([the connection](../../verification/2026-12-12-the-connection-on-the-canvas.md)). Enter in the
field put the new words in the code 16.8 milliseconds after the key
([editing text](../../verification/2026-12-12-editing-text-on-the-canvas.md)). A frame of a
drag that snaps, with its guides, took 0.30 milliseconds of work (median of 43)
([snapping](../../verification/2026-12-12-snapping-on-the-canvas.md)). A step of a pinch,
zooming and drawing, took 0.60 milliseconds (median of 10)
([pan and zoom](../../verification/2026-12-12-pan-and-zoom-on-the-canvas.md)).

A drag of a box that a move places wrote that move's `to`, kept the appearance, and two
undos gave back the file byte for byte ([the drag of a moved box](../../verification/2026-12-12-the-drag-of-a-moved-box.md)).

On 2026-12-13, five sessions in Google Chrome, driven by real pointer and keyboard events,
selected, resized, moved, turned, added, connected, styled, grouped, named and deleted
boxes in new documents, each change checked in the file and undone
([the usability of the canvas](../../verification/2026-12-13-usability-of-the-canvas.md)).
A sixth used each tool, the double click on the empty canvas and the two alignments
([the tools of the canvas](../../verification/2026-12-13-the-tools-of-the-canvas.md)).
On 2026-12-14, a session styled a box and a connector from the style panel and chose the
theme and the background of the canvas from the main menu, each change checked in the file
([the style panel and the main menu](../../verification/2026-12-14-the-style-panel-and-the-main-menu.md)).
Another made eleven connected copies by clicking ports, none on another and none outside
the view; the copy reached the canvas 22.2 milliseconds after the click (median of 10), and
the menu of the right button opened 3.7 milliseconds after the press (median of 5)
([making from what is selected](../../verification/2026-12-14-making-from-what-is-selected.md)).
A third used every tool of the toolbar, the lock, Alt and Shift on a drag; a line drawn by
hand reached the canvas 21.6 milliseconds after the release (median of 10)
([the tools of drawing](../../verification/2026-12-14-the-tools-of-drawing.md)). A fourth
added, moved and removed a bend, fixed and moved an end, and undid it; the code showed a bend
moved 13.4 milliseconds after the release (median of 10), and no frame between the release
and the edit drew the route back where it was
([the route of a connector](../../verification/2026-12-14-the-route-of-a-connector.md)).
A fifth used the corner, the minimap, Find, the palette and the keys; the palette was drawn
12.4 milliseconds after Ctrl K (median of 20) and Find 2.9 milliseconds after Ctrl F (median
of 20) ([finding the way](../../verification/2026-12-14-finding-the-way.md)).
On 2026-12-15, a sixth drew a frame, moved a box from one lane to another, added a lane, made
room with Space, locked a box and hid the legend; the panel Layers was drawn 5.4 milliseconds
after its button (median of 10), and a frame reached the canvas 18.5 milliseconds after the
release of its drag (median of 5)
([structure on the canvas](../../verification/2026-12-15-structure-on-the-canvas.md)).
A seventh kept two boxes in the library, placed them in another document by a press and by a
drop, removed the entry, and replaced a connected box by a drawing and back; an entry reached
the canvas 12.5 milliseconds after its press (median of 5)
([a library and a replaced shape](../../verification/2026-12-15-a-library-and-a-replaced-shape.md)).
An eighth connected boxes from outside their outline, dropped a connector on the empty canvas
and added a box with Cmd and an arrow, beside the same drags in Excalidraw and draw.io
([the magnet of a connector](../../verification/2026-12-15-the-magnet-of-a-connector.md)).
A ninth saved and copied pictures of two layers, of a container and of a drawing, edited
with the panels hidden and tried to edit while only viewing; the dialog Export image was drawn
8.2 milliseconds after its key (median of 5)
([out of the studio](../../verification/2026-12-15-out-of-the-studio.md)).

## Related pages

*   [Edit a document in code](edit-a-document-in-code.md): the code, the selection both
    ways, undo and the save.
*   [The studio](../../reference/studio.md#the-move): every gesture and key of the move, the
    constants and each refusal.
*   [The shell of the studio](../../architecture/studio.md): why a drag edits the value that
    produced what is seen.

## History

| Date | What changed |
|---|---|
| 2026-12-15 | "Give it a drawn look": the rows Fill, Sloppiness and Font family ([the note](../../verification/2026-12-15-the-drawn-look.md)). |
| 2026-12-15 | "Look without editing": the ports of a box go too. |
| 2026-12-15 | "Connect two boxes" tells the magnet, the points of the sides and the line drawn as the connector will be; "Make from what is selected" gains a connector dropped on the empty canvas and Ctrl with an arrow ([the note](../../verification/2026-12-15-the-magnet-of-a-connector.md)). |
| 2026-12-15 | "Export a picture", "Hide the panels" and "Look without editing": the dialog Export image, the mode without panels and the mode to only view ([the note](../../verification/2026-12-15-out-of-the-studio.md)). |
| 2026-12-15 | "Keep boxes in your library" and "Replace a box by a drawing": Add to library, Your library in the asset drawer, and Replace with an asset… ([the note](../../verification/2026-12-15-a-library-and-a-replaced-shape.md)). |
| 2026-12-15 | "Hold boxes in a container": the tools Frame and Space, a box dropped in or out of a container, Add a lane, the lock and the panel Layers ([the note](../../verification/2026-12-15-structure-on-the-canvas.md)). |
| 2026-12-15 | "Choose a color in the picker", and the rows Edges and Opacity of the style panel ([the note](../../verification/2026-12-15-the-color-picker-of-the-style-panel.md)). |
| 2026-12-14 | "Zoom and pan" gains the corner of the zoom and the history and the minimap, in place of the readout of the zoom; "Find on the canvas", "Run a command from the palette" and "See every key"; Keys in the main menu ([the note](../../verification/2026-12-14-finding-the-way.md)). |
| 2026-12-14 | "Change the route of a connector": the handles of its ends and bends, a bend added, moved and removed, an end fixed to a side or moved to another box; an elbow goes around the boxes in its way ([the note](../../verification/2026-12-14-the-route-of-a-connector.md)). |
| 2026-12-14 | "Draw with the tools": Hand, Diamond, Ellipse, Line, Draw and the Eraser, the lock, Excalidraw's keys, Shift for a square and a level line, Alt to copy and Shift to keep one axis on a drag ([the note](../../verification/2026-12-14-the-tools-of-drawing.md)). |
| 2026-12-14 | "Make from what is selected": a click on a port adds a connected copy, the pad of the box selected, the menu of the right button, and Ctrl A ([the note](../../verification/2026-12-14-making-from-what-is-selected.md)). |
| 2026-12-14 | "Style what is selected", from the style panel, in place of "Style a connector" from the inspector, with arrow types, fourteen arrowheads and the keys of the layers; "Use the main menu"; the inspector opens folded ([the note](../../verification/2026-12-14-the-style-panel-and-the-main-menu.md)). |
| 2026-12-13 | A drag of **Box** or **Text** draws the size of what it makes; the field of text has no border or background and the canvas leaves out the words it holds ([the note](../../verification/2026-12-13-drawing-the-size-of-a-box.md)). |
| 2026-12-13 | "Use the tools over the canvas": Selection, Box, Arrow and Text, with their keys, in place of Add a box in the top bar; a double click on the empty canvas puts a text; a text grows to hold its words; "Place the words of a box" ([the note](../../verification/2026-12-13-the-tools-of-the-canvas.md)). |
| 2026-12-13 | A selection by area; faint boxes the moment does not show yet; a drawing selected inside its box; the handles and the ports of one box together, the round handle at the top right corner; Delete removes what names the box from groups and actions, and the inspector offers Delete, Group and Ungroup; the ports show on the box selected, any box connects, and a connector is an elbow; "Style a connector"; double click writes the words of any box ([the note](../../verification/2026-12-13-usability-of-the-canvas.md)). |
| 2026-12-12 | A drag of a box that a `move` places changes that move's `to`, at the moment shown; "Drag a box that a move places" ([the note](../../verification/2026-12-12-the-drag-of-a-moved-box.md)). |
| 2026-12-12 | The canvas shows the scene chosen in the storyboard, and a box an earlier scene moves is refused naming that scene. |
| 2026-12-12 | Zoom and pan, from a run in Chrome ([the note](../../verification/2026-12-12-pan-and-zoom-on-the-canvas.md)). |
| 2026-12-12 | Align and distribute, from a run in Chrome ([the note](../../verification/2026-12-12-align-and-distribute-on-the-canvas.md)). |
| 2026-12-12 | A drag snaps, with guides; the example of a drag is from a new run ([the note](../../verification/2026-12-12-snapping-on-the-canvas.md)). |
| 2026-12-12 | Type the words of a box, from a run in Chrome ([the note](../../verification/2026-12-12-editing-text-on-the-canvas.md)). |
| 2026-12-12 | Connect two boxes, from a run in Chrome ([the note](../../verification/2026-12-12-the-connection-on-the-canvas.md)). |
| 2026-12-12 | Group and ungroup, from a run in Chrome |
| 2026-12-12 | Duplicate, copy and paste, from a run in Chrome |
| 2026-12-12 | Delete what is selected, from a run in Chrome |
| 2026-12-12 | Turn with the round handle ([the note](../../verification/2026-12-12-the-turn-on-the-canvas.md)). |
| 2026-12-12 | Resize with the handles; the page is titled Select, move and resize on the canvas ([the note](../../verification/2026-12-12-the-handles-on-the-canvas.md)). |
| 2026-12-12 | Dragging the frame of a group moves its members. |
| 2026-12-12 | First written, with the select and move tool of the canvas ([the note](../../verification/2026-12-12-the-move-on-the-canvas.md)). |
