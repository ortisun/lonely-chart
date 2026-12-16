---
title: "Design 13: Out of the studio"
type: design
area: architecture
number: 13
status: built
date: 2026-12-15
summary: "What is selected exported as a PNG or an SVG from the studio, a mode without panels, and a mode to only view, each with the key Excalidraw gives it."
---

# Design 13: Out of the studio

*   **Status:** Drafted and decided on 2026-12-15 by an agent, under the owner's delegation of
    the pending decisions
    ([the brief](../../project/briefs/2026-12-11-the-owner-delegates-the-pending-decisions.md))
    and the instruction to build every wave without stopping
    ([the brief](../../project/briefs/2026-12-12-the-owner-asks-to-build-everything.md)), and
    built the same day (section 7).
*   **Owner's request:** the eighth and last wave of
    [the brief of 2026-12-13](../../project/briefs/2026-12-13-the-owner-asks-for-the-best-of-the-drawing-tools.md):
    "The selection exported as PNG or SVG, a mode to only view, a mode without panels", from
    Excalidraw and draw.io.
*   **Builds on:** [design 10, the studio](10-the-studio.md), whose menus, palette and keys it
    extends, and [design 22, scene export](22-scene-export.md), whose picture it reuses.
*   **The pages for a user:** [the canvas](../../guide/studio/select-and-move-on-the-canvas.md#export-a-picture)
    and [the reference of the studio](../../reference/studio.md#export-image).

## 1. Goals

*   **Goal 1. A part of a drawing leaves the studio as a picture.** An author who needs two
    boxes of a story in a page, a message or a slide selects them and saves them, without a
    screenshot cut by hand.
*   **Goal 2. The canvas takes the screen when the author wants it.** The panels step aside
    with one key and come back with the same key.
*   **Goal 3. A document is looked at without the risk of changing it.** While the author
    shows a drawing to someone, a slip of the hand moves the view, not a box.

Out of scope: a picture imported back as a document, a link that opens a document for another
person to view, a picture with the source of the document inside, and a mode kept for the next
visit.

## 2. Decisions

**Decision 1. Export image is one dialog that shows the picture it makes.** Ctrl Shift E, the
main menu, both menus of the right button and the command palette open it. It shows what is
selected, or the whole scene when nothing is; the background of the canvas, or none; and a
PNG at 1, 2 or 3 pixels a unit. It saves a PNG or an SVG, and copies the PNG where the browser
allows it. The picture is cropped to what it shows, with 16 units around it, in the theme on
screen, and it is drawn by the export of the renderer, which the player already uses for a
frame. A selection takes with it what its groups and containers hold, and a connector whose
two ends are both in it.

*Why:* Excalidraw and draw.io both show the picture before it is saved, so a wrong background
or a missing box is seen at once, and one drawing code means that the studio and the player
make the same picture. *Refused:* a command a format in the menus, which shows nothing before
the file exists; and a picture of the pixels on screen, which would hold the handles, the
guides and the zoom.

**Decision 2. A mode without panels hides what surrounds the canvas, and editing goes on.**
Alt Z, the menus and the palette hide the top bar, the code, the inspector, the storyboard,
the panel of the layers and the style panel. The tools, the pad beside a box, the main menu
and the corner stay. A button at the bottom of the canvas, **Show the panels**, ends the mode,
as the same key does, and each panel comes back as it was.

*Why:* Excalidraw's zen mode is for drawing with more room, so it takes away what describes,
not what draws, and a person who pressed the key by mistake finds the way back on screen.
*Refused:* the full screen of the browser, which keeps the panels and which every browser
already offers with its own key.

**Decision 3. A mode to only view selects nothing and writes nothing.** Alt R, the menus and
the palette turn it on. A drag moves the view, the zoom, Find, Play and Export image work, and
the tools, the panels, the pad, undo and every command that edits are gone. The arrows move
the view, and Tab walks through the controls as in any page. **Edit again**, at the bottom of
the canvas, or the same key, ends it. Neither mode is kept when the page is loaded again.

*Why:* a mode is safe when nothing in it can edit, so the canvas is given no way to edit
instead of a check in each gesture, and a studio that opened in a mode chosen days before
would look broken. *Refused:* a greyed toolbar, which fills the screen with what cannot be
used; and the player for this use, which tells the story in time and does not show a scene to
point at.

## 3. Contracts

| Contract | Change |
|---|---|
| The language and the plan | Unchanged: neither the export nor a mode writes into the document |
| The policy of the studio's page | `img-src` also allows `blob:`, since a PNG is made by drawing the SVG from an address the page itself makes ([the policy](../../reference/studio.md#the-policy-of-the-page)) |
| The browser's storage | Unchanged: the choices of the dialog and the modes are not kept |
| The studio | Export image, Hide the panels and View only, with their keys ([the studio](../../reference/studio.md#export-image)) |

## 4. Build steps

1.  The rules of the picture and of the modes as functions without state, with their tests on
    the golden presentation of the OSI model and on fixtures 60 and 147.
2.  The dialog, the menus, the keys, the palette and the two modes.
3.  The showroom, the pages, and a session in Chrome.

## 5. Verifications

*   The tests of the studio cover what a picture of a selection holds, its region with a box
    turned and the words under a drawing, its name and its size; and each mode, by its key, its
    button and what it leaves out.
*   A session in Chrome saves and copies pictures and opens the files, edits with the panels
    hidden, and tries to edit while only viewing
    ([the note](../../verification/2026-12-15-out-of-the-studio.md)).

## 6. Open questions

*   Whether an SVG should carry the text of the boxes it shows, so that it is edited again when
    it is opened, as Excalidraw and draw.io offer.
*   Whether the dialog should offer the other theme, for a picture in a page of another color.

## 7. What the build changed

Built on 2026-12-15 on the branch `feature/out`, as decided, with these specifics:

*   The policy of the studio's page refused `blob:` pictures, so no PNG could be made until
    `img-src` allowed it.
*   A mode takes the focus from what it hides: it goes to the canvas, so the keys go on
    answering.
*   The pad of a box did not follow it when a panel or a mode changed the size of the canvas;
    it is placed again on each change of size.
*   The region of a picture asks the renderer where it draws each label, since the words of a
    drawing, of a BPMN event and of a connector stand outside their boxes or their lines.
*   A dialog of the design system now stays inside a narrow or a short window and scrolls, and
    the dialog **Keys**, which the three new keys made taller than the window, shows a column
    for each of its groups.
