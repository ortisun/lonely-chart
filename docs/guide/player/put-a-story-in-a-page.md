---
title: "Put a story in a page"
type: guide
area: player
date: 2026-12-16
summary: "Show a story inside a page of text, such as an article, a wiki or a manual, with one frame and ?embed in its address."
---

# Put a story in a page

A story can stand inside a page of text, as a picture does: an article, a wiki, a manual. The
page names the story's offline file in an `<iframe>`, with `?embed` in its address, and the
player draws itself for that place. This page puts the OSI Model in an article, sizes its
frame, and says what the frame may do.

## What it does

The whole player is made for a window: a header, the stage, a column with the outline, and
two lines of controls. In a frame of 720 by 480 pixels it has no room for them, and its
controls end below the frame. With `?embed` the player keeps the stage over one line of
controls:

![A page titled How a message crosses a network, with a paragraph, then a frame with the story of the OSI model: its seven layers, and under them the buttons Play, Previous and Next, the slider, Scene 1 of 6, Outline and Present. A sentence on TCP/IP follows the frame.](../../assets/player/a-story-inside-a-page.jpg)

| Part | In a frame |
|---|---|
| The stage | All the height but the line of controls |
| Before the first **Play** | The first scene as it ends, so the page shows a picture and not an empty box. **Play** starts that scene from its beginning |
| **Play**, **Previous**, **Next**, the slider, the scene | One line. A frame narrower than 640 pixels leaves out the number of the scene, and one narrower than 400 leaves out **Previous** |
| **Outline** | Opens the outline and the list of scenes: beside the stage, or over it in a frame narrower than 640 pixels. O, Escape and **Close** work too |
| A click on a box | Explores it in the same place; **Close** or Escape returns to the story |
| **Present** | The slide show, in full screen when the page allows it, otherwise in the frame |

The speed, **Reverse**, **Reduce motion** and **Export frame** have no button there. `<`, `>` and
R still work, and a system set to reduced motion gets the reduced form.

## Write the file of the story

From the root of the repository, or with the binary `lonely-chart` anywhere:

```bash
lonely-chart build --html --play-only examples/golden/osi-model
```

`--play-only` leaves out the text of the document and the compiler, which a reader of the page
has no use for: the file is about a third of the size
([Share a story as one file](share-a-story-as-one-file.md#write-the-offline-file)). Copy
`document.html` beside the page, here as `osi-model.html`.

## Put it in the page

```html
<style>
  iframe { width: 100%; aspect-ratio: 3 / 2; border: 1px solid #c8c8c8; border-radius: 8px; }
</style>
<iframe src="osi-model.html?embed" title="The OSI model, and what TCP/IP implements"
  sandbox="allow-scripts" allow="fullscreen"></iframe>
```

*   **`title`** names the frame for a screen reader.
*   **`aspect-ratio: 3 / 2`** gives a canvas of 16 by 9 its height and the line of controls its
    own. Any size works down to 320 by 260 pixels.
*   **`sandbox="allow-scripts"`** lets the player run and gives it nothing of the page around:
    no cookie, no storage, no reading of the page. The story needs no more.
*   **`allow="fullscreen"`** lets **Present** fill the screen. Without it the show fills the
    frame.

Add `&theme=light` or `&theme=dark` when the page has a theme of its own; otherwise the story
follows the system.

## The keys stay apart

The player takes a key only when the focus is inside the frame: after a click in it, or
Tab. Space on the page around scrolls that page, and Space in the frame plays the story. The
wheel over the stage scrolls the page around.

## When it goes wrong

| What you see | Why | What to do |
|---|---|---|
| An empty frame, and "refused to connect" or "frame-ancestors" in the console | The address is one of `lonely-chart serve`, which refuses to be put in a frame, so that no other page can drive the documents of your folder | Use the file of `build --html` |
| The header and two lines of controls | `?embed` is missing from the address | Add it |
| An empty frame, and "scripts" blocked in the console | The `sandbox` has no `allow-scripts`, and the player is a script | Add it |
| "This plan cannot be played" | The file is damaged | Write it again |

## Limits

*   The player does not tell the page around its size, so the page chooses the height.
*   The editor of the source is not offered in a frame, even by a file that carries it.
*   Small text of a wide canvas is not drawn when it would be under 6 pixels: on a phone, a
    story with much text is read in **Present**.
*   Tried in Google Chrome only.

## What was measured

In a frame of 720 by 480 pixels the stage is 421 pixels high and the controls end at the
bottom edge; the whole player in the same frame gave the stage 298 and ended 46 pixels below
it ([the note](../../verification/2026-12-16-the-player-inside-a-page.md)).

## Related pages

*   [Share a story as one file](share-a-story-as-one-file.md): the file the frame shows.
*   [The player](../../reference/player.md#inside-another-page): the address, the parts and the
    option of `Player`.
*   [Present a story](present-a-story.md): what **Present** starts.

## History

| Date | What changed |
|---|---|
| 2026-12-16 | First written, with `?embed` ([the note](../../verification/2026-12-16-the-player-inside-a-page.md)). |
