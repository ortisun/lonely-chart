---
title: "Design 11: Structure on the canvas"
type: design
area: architecture
number: 11
status: built
date: 2026-12-14
summary: "Containers and lanes that carry what they hold, a lock on a box, a panel of the layers of a view, and a space tool, as the BPMN modelers and draw.io have them, with the two keys the language gains."
---

# Design 11: Structure on the canvas

*   **Status:** Drafted and decided on 2026-12-14 by an agent, under the owner's delegation of
    the pending decisions
    ([the brief](../../project/briefs/2026-12-11-the-owner-delegates-the-pending-decisions.md))
    and the instruction to build every wave without stopping
    ([the brief](../../project/briefs/2026-12-12-the-owner-asks-to-build-everything.md)), and
    built the same day (section 7).
*   **Owner's request:** the sixth wave of
    [the brief of 2026-12-13](../../project/briefs/2026-12-13-the-owner-asks-for-the-best-of-the-drawing-tools.md):
    "Containers and lanes that carry what they hold, a lock on a box, layers, a space tool",
    from the BPMN modelers and draw.io.
*   **Builds on:** [design 6, groups and pan](06-groups-and-pan.md), whose group a container
    is, and [design 10, the studio](10-the-studio.md), whose canvas, tools and menus it extends.
*   **The pages for a user:** [Build a plan](../../guide/language/build-a-plan.md#hold-boxes-in-a-container)
    and [the canvas](../../guide/studio/select-and-move-on-the-canvas.md#hold-boxes-in-a-container).

## 1. Goals

*   **Goal 1. A box can hold boxes.** A pool, a lane, a subsystem, a cluster: an author draws a
    region with a title, puts boxes in it, and moves it with what it holds, as in draw.io and
    the BPMN modelers.
*   **Goal 2. What is finished stays put.** A background, a legend or a frame drawn once is not
    picked up by a click meant for what stands on it, as Excalidraw's lock keeps it.
*   **Goal 3. A crowded view can be read and thinned.** The author sees every part of the view
    in the order it is drawn, which holds which, and can hide parts while working on the
    others.
*   **Goal 4. Room is made in one gesture.** Inserting a step in the middle of a process does
    not mean moving every box after it by hand, as the space tool of the BPMN modelers shows.

Out of scope: coordinates relative to a container, which design 6 refused for groups; a
container that lays out what it holds; layers that the player shows or hides; and lanes drawn
with their titles turned on their side.

## 2. Decisions

**Decision 1. A container is a group with its own place and size.** A group that writes `at`
and `size` is a container. Its frame is drawn where it is written, whatever its members do,
with `text` as its title at its top left, and it is drawn as soon as it is revealed, empty or
not. Its members keep their own places in the view, as in any group, so a container moved by a
`move` takes its frame to `to` and keeps each member's place in it. `at` without `size`, or
`size` without `at`, is `LCL-S013`.

```xml
<appearance id="warehouse" members="pick ship" shape="rectangle" at="160, 500" size="1600, 300" text="The warehouse"/>
```

*Why:* a container is what design 6 called a group with a frame, with the one thing that frame
lacked, a place that does not shrink to its members, so every action, reference and transaction
that works on a group works on it. *Refused:* a new element such as `<container>`, which would
duplicate the group under another name; members written inside the container, with places
relative to it, which design 6 refused for the reasons it gives; and a frame that grows to its
members, which a lane cannot be.

**Decision 2. What a container holds follows the drop.** In the studio, a box dropped wholly
inside a container joins the innermost container that holds it, and a box dragged wholly out of
its container leaves it, in the same step of undo as the move. The tool **Frame**, key F as in
Excalidraw, draws a container around what it covers, titled Frame, under what it holds.
Dragging a container moves it with what it holds; resizing it changes its frame only.

*Why:* draw.io and the BPMN modelers both decide membership by where a box is dropped, and a
person reads a box inside a frame as part of it. *Refused:* membership chosen in a menu, which
asks for a step that the drop already says; and a box that joins a container by touching it,
which would capture boxes merely passing over.

**Decision 3. A lock is written in the document.** `locked="true"`, on any appearance of a
canvas, keeps the studio from selecting it on the canvas: a click, a drag over an area, Tab and
the Eraser pass it by, and the right button on it offers only **Unlock**. Ctrl Shift L, or Cmd
Shift L, locks what is selected and unlocks it; the menu of the canvas offers **Unlock all**.
The player does not read it. The plan carries it as the word `true`, as it carries any word of a
choice.

*Why:* Excalidraw and draw.io keep the lock in the file, so it holds for whoever opens it next.
*Refused:* a lock kept in the browser, which a second author would not see.

**Decision 4. A lane is a container under another, made with room.** **Add a lane**, in the pad
and the menu of a container, adds a container under it, of its width and height, titled Lane,
in the container that holds it, if any; that container grows by the height of the lane, and
what stood under the first lane moves down to make room, by the rule of decision 6.

*Why:* a pool with lanes is containers in a container; the BPMN modelers add a lane by pushing
down what is under it. *Refused:* a key `lanes` that lays out containers, which would add a
second way to place a box.

**Decision 5. The layers are a panel of the view on screen, and hiding is the studio's own.**
**Layers**, in the top bar, opens a panel over the right of the canvas listing every part of
the view, the one drawn on top first, each container with what it holds under it. A row selects
its part; its lock writes `locked`; its eye hides the part on the canvas while the author works,
and nothing is written. The order is changed with Bring forward and Send backward.

*Why:* draw.io and Figma show the parts of a drawing as a list that says what is above what and
which part holds which, and the lock and the eye are where a person looks for them. A part
hidden for the work is not hidden for the viewer: hiding in the story is `hide`. *Refused:*
named layers written in the document, a second structure beside groups and the order of the
list, which the player would have to show or hide.

**Decision 6. The space tool makes room or takes it away.** **Space**, key S as in the BPMN
modelers, is a drag across the canvas. Its larger direction chooses the axis. Everything that
stands wholly beyond the line where the drag starts moves by the drag, a container across the
line grows or shrinks by it, and the bends of a connector beyond the line move with it; one
step of undo. A drag back takes room away, and a container does not shrink below 40 units.

*Why:* inserting a step in a process otherwise means selecting everything after it; the space
tool of bpmn-js is the gesture its users reach for. *Refused:* moving only what is selected,
which the selection already does.

## 3. Contracts

| Contract | Change |
|---|---|
| The language, [the XML reference](../../reference/xml.md) and the XSD | `at`, `size`, `text` and `locked` on a group; `locked` on every appearance of a canvas. Additive: no document that compiled stops compiling |
| `LCL-S013` | Also refuses `at` without `size` and `size` without `at` on a group ([the diagnostics](../../reference/diagnostics.md#lcl-s013-a-group-has-a-key-that-a-group-may-not-have)) |
| The plan | Unchanged in shape: a container is a group whose properties hold `at`, `size` and `text`, and `locked` is a property |
| The runtime | A container's frame is its own rectangle, with its title at its top left |
| The studio | The tools Frame and Space, the lock, Add a lane, the panel Layers ([the studio](../../reference/studio.md)) |

## 4. Build steps

1.  Fixtures 127, a company with two lanes and a locked legend, and 128, a container without
    its size; the compiler and the XSD.
2.  The runtime draws a container.
3.  The studio: the rules of structure as functions without state, with their tests; then the
    tools, the lock, the lanes and the panel on the canvas.
4.  The showroom, the pages, and a session in Chrome.

## 5. Verifications

*   Fixtures 127 and 128 pass the compiler and the XSD.
*   The runtime test of groups draws, reveals and moves a container.
*   The studio's tests of structure cover membership, the lock, the lanes and the space rule.
*   A session in Chrome draws a frame, drops a box in and out, adds a lane, makes room, locks,
    unlocks and hides, each change checked in the file
    ([the note](../../verification/2026-12-15-structure-on-the-canvas.md)).

## 6. Open questions

*   Whether a lane's title should stand on its side at its left, as BPMN draws it. It stands at
    its top left now, as every container's does.
*   Whether a locked part should show a mark on the canvas. It shows its lock in the panel
    Layers only, as Excalidraw shows nothing.

## 7. What the build changed

Built on 2026-12-14 and 2026-12-15 on the branch `feature/structure`, as decided, with these
specifics:

*   A container added by the tool Frame or by Add a lane is revealed at the end of the scene
    on screen, as a box added by a tool is.
*   A box that a `move` of the scene places keeps its container when it is dragged: the drag
    changes that move's `to`, by the rule of [the move](../../reference/studio.md#the-move),
    and not the place written in the view, which membership follows.
*   The session in Chrome showed the title of a frame drawn close around a box covered by
    the box. The tool Frame now grows the frame upward until its top stands 60 units above
    the highest box it holds.
*   The session also showed a lane pushing the legend under the view. Space and Add a lane
    now grow the view when what moves passes its edge, keeping the margin the view had, as
    draw.io grows its page; room taken away never shrinks it.
