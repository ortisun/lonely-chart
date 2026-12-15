---
title: "Design 12: A library and a replaced shape"
type: design
area: architecture
number: 12
status: built
date: 2026-12-15
summary: "The author's library of boxes, kept in the browser and placed in any document from the asset drawer, and a box drawn with an asset in place, its connections kept."
---

# Design 12: A library and a replaced shape

*   **Status:** Drafted and decided on 2026-12-15 by an agent, under the owner's delegation of
    the pending decisions
    ([the brief](../../project/briefs/2026-12-11-the-owner-delegates-the-pending-decisions.md))
    and the instruction to build every wave without stopping
    ([the brief](../../project/briefs/2026-12-12-the-owner-asks-to-build-everything.md)), and
    built the same day (section 7).
*   **Owner's request:** the seventh wave of
    [the brief of 2026-12-13](../../project/briefs/2026-12-13-the-owner-asks-for-the-best-of-the-drawing-tools.md):
    "A selection kept for reuse, and a shape replaced while its connections stay", from
    Excalidraw and the BPMN modelers.
*   **Builds on:** [design 10, the studio](10-the-studio.md), whose clipboard, asset drawer,
    pad and menus it extends.
*   **The pages for a user:** [the canvas](../../guide/studio/select-and-move-on-the-canvas.md#keep-boxes-in-your-library)
    and [the reference of the studio](../../reference/studio.md#the-library).

## 1. Goals

*   **Goal 1. What was drawn once is drawn again in one gesture.** A labeled server, a pair of
    boxes that always go together, a legend: an author keeps them and places them in any
    document, as Excalidraw's library keeps them.
*   **Goal 2. A box changes what it looks like without losing what it means.** A rectangle
    that turns out to be a database becomes the drawing of a database, and the connectors, the
    actions of the story and the inspector's fields that name it still name it, as a task
    becomes a gateway in a BPMN modeler with its flows in place.

Out of scope: a library shared between authors, a library written in a document, connectors
kept in an entry, and an entry renamed in place.

## 2. Decisions

**Decision 1. The library is the author's, kept in the browser.** Each entry is kept in the
browser's storage, under `lonely-chart:studio:library`, newest first, at most 50. It is the
same for every document the studio opens in that browser.

*Why:* Excalidraw keeps its personal library in the browser, for one author's own pieces,
and the project already has a way to share pieces between documents and authors: a library of
the author's own, imported by name. *Refused:* a library written in the document, which
another document cannot see; and a file beside the documents written by `serve`, which would
add a route and a file format for what the browser already keeps.

**Decision 2. An entry holds what a copy holds.** **Add to library**, in the menu of the
right button and the command palette, keeps the boxes selected as a copy keeps them: the text
of each appearance and of the entity it shows, its place and size, and, for a drawing of an
asset, the set it comes from. Its title is the words of its boxes. A connector, a group and a
container are not kept, as a copy does not keep them, and the status line says so.

*Why:* the text is what the document writes, so an entry placed in another document writes
the same thing, and the rules of the clipboard (design 10) already say what a copy takes.
*Refused:* a picture of the boxes, which cannot be edited once placed.

**Decision 3. The library is the first part of the asset drawer.** The drawer shows **Your
library** above the sets, each entry as a tile with a sketch of its boxes and its title. A
press places the entry at the free place nearest the middle of the view; a drag places its
middle where it is let go; the cross on a tile removes the entry. The search finds an entry
by its title.

*Why:* Excalidraw shows the library in the same panel as the shapes it offers, and an author
looking for something to place looks in one place. *Refused:* a second panel, which would
take the room of the drawer for less.

**Decision 4. A placed entry fits the document it lands in.** Each box keeps its name when
the document does not use it, and takes the next free number otherwise. An entity the
document lacks is added with the box. A set of assets that the document does not import is
imported, and an asset is written after the alias the document gives its set. The boxes are
revealed at the end of the scene on screen and selected, in one step of undo.

*Why:* an entry kept from one document must place in another without an error to correct.
*Refused:* refusing an entry whose set is not imported, which asks the author for a step the
studio can take.

**Decision 5. Replace with an asset keeps the box.** **Replace with an asset…**, in the pad
of one box and in its menu, opens the drawer to replace: a press on a drawing writes `asset`
on the appearance, removes its `shape`, and gives it the size of the drawing around the same
middle. Its name, its entity, its words, its connectors and every action of the story that
names it stay. **Change the shape**, in the pad, turns a drawing back into a rectangle, a
diamond or an ellipse the same way, keeping its size.

*Why:* the BPMN modelers replace the type of an element in place because what points at it
must not break; here what points at a box is its name, so the name stays. *Refused:* delete
and add, which loses every reference; and a drawing dropped on a box, which a person also does
by mistake when placing a drawing next to it.

## 3. Contracts

| Contract | Change |
|---|---|
| The language and the plan | Unchanged: a replaced box writes `asset` as a placed drawing does |
| The browser's storage | `lonely-chart:studio:library`, the entries of the library ([what the studio keeps in the browser](../../reference/studio.md#what-the-studio-keeps-in-the-browser)) |
| The studio | Add to library, Your library in the asset drawer, Replace with an asset…, and Change the shape on a drawing ([the studio](../../reference/studio.md#the-library)) |

## 4. Build steps

1.  The rules of the library and of the replacement as functions without state, with their
    tests on fixture 2 and on the golden presentation of the OSI model.
2.  The drawer, the menus, the pad and the commands.
3.  The showroom, the pages, and a session in Chrome.

## 5. Verifications

*   The studio's tests of the library cover an entry kept, read back from the storage, placed
    in the same document and in another, with an entity added and a set imported, and a box
    replaced and turned back.
*   A session in Chrome keeps boxes in the library, places them by a press and by a drag in a
    second document, removes an entry, and replaces a box connected to another, each change
    checked in the file ([the note](../../verification/2026-12-15-a-library-and-a-replaced-shape.md)).

## 6. Open questions

*   Whether an entry should keep the connectors between its boxes, as Excalidraw's does. A
    connector names a relation of the model, which the entry would have to carry too.
*   Whether an entry should be renamed in place. Its title is the words of its boxes now.
*   Whether the library should be exported to a file and imported, as Excalidraw offers.

## 7. What the build changed

Built on 2026-12-15 on the branch `feature/library`, as decided, with these specifics:

*   An entry keeps the alias and the name of each set its drawings come from, not its
    version: a placement imports the version the studio offers.
*   A paste of a box whose entity the document lacks, from another document or from the
    library, now brings the entity with it; before, the compiler refused it.
*   A placement in a view with no free place for the whole entry puts it in the middle of the
    view, over what is there, as a drawing of the drawer is placed; the session in Chrome met
    it in fixture 60, a view of 960 by 400.
*   **Change the shape** of the pad is offered for a diamond and a drawing too, and on a
    drawing removes its `asset`.
