---
title: "Present a story"
type: guide
area: player
date: 2026-12-12
summary: "Present a story in full screen as PowerPoint's Slide Show does: F5 or Present, one scene a press of Next, the keys of a pager, black and white screens, the toolbar and the shortcuts."
---

# Present a story

The player presents a story the way PowerPoint presents slides: the story fills the screen on
black, the page around it goes away, and the keys you already know from a slide show drive it,
one scene a press. This page starts a show of the OSI Model, walks through the keys, the
toolbar and the black screen, and says what the show does with a choice, a click and the end
of the story.

## What it does

A show is a mode of the same player, not another page: the story, its clock and its frames are
the ones of [Play a story](play-a-story.md), so a scene looks the same in a show and on the
page. What the show changes is around the story:

*   **The screen.** The player asks the browser for full screen. When the browser refuses, as
    in a frame without `allowfullscreen` or on an iPhone, the show fills the whole window
    instead, and says so.
*   **The canvas.** It is as large as the screen holds without being cut, centered, with black
    bands where its shape differs from the screen's (letterboxed).
*   **The keys.** The keys of PowerPoint's Slide Show win over the player's own until the show
    ends.
*   **The pace.** Each scene is a slide: it plays its animation, then waits at its end for the
    next press, instead of going on by itself.

```mermaid
stateDiagram-v2
    [*] --> Playing: F5 or Present
    Playing --> Waiting: the scene ends
    Playing --> Waiting: Next completes the scene
    Waiting --> Playing: Next, to the next scene
    Waiting --> Choosing: Next, at a choice
    Choosing --> Playing: a choice is taken
    Waiting --> EndOfShow: Next, after the last scene
    EndOfShow --> Waiting: Previous
    EndOfShow --> [*]: Next, a click or Escape
    Playing --> Curtain: B or W
    Waiting --> Curtain: B or W
    Curtain --> Playing: any key, if it was playing
    Curtain --> Waiting: any key, if it was waiting
```

The diagram shows the states of a show from the first press to the last. Previous, Home, End
and a number then Enter move between scenes from the states Playing and Waiting, and Escape
ends the show from any of them.

## Start the show

Build the offline file of the OSI Model and open it, or open the story in the player of the
repository ([Play a story](play-a-story.md#start-the-player)):

```bash
cargo run -q -p lonely-chart -- build --html examples/golden/osi-model
open examples/golden/osi-model/document.html
```

```text
Wrote `examples/golden/osi-model/document.plan.json`.
Wrote `examples/golden/osi-model/document.html`.
Checked 1 file: no problems. Built 1 plan.
```

The header of the player holds two buttons before **Export frame**, as the tab Slide Show of
PowerPoint does:

| Control | Key | What it does |
|---|---|---|
| **Present** | F5 | Presents from the first scene, which plays |
| **From this scene** | Shift+F5 | Presents from the start of the scene on the page, which plays |

Press F5. The screen turns to the first scene, and a screen reader hears, from the player's
live region:

```text
Presenting The OSI model, and what TCP/IP implements in full screen. Scene 1 of 6: Seven layers. Press F1 for the shortcuts, Escape to end the show.
```

When the browser refuses full screen, the second sentence says "in the whole window, since the
browser did not allow full screen" instead; everything else works the same.

## Move through the scenes

Next does what PowerPoint's Next does with animations: a press during an animation completes
it, and a press at the end of a scene goes on to the next one, which plays. Previous goes to
the scene before, shown as it ends, as PowerPoint shows the slide before with its animations
done.

| Keys | What they do |
|---|---|
| Right, Down, Page Down, Space, Enter, N, a click on the stage | Next: plays the scene, completes it while it plays, or goes on to the next scene |
| Left, Up, Page Up, Backspace, P | Previous: the scene before, as it ends; at the first scene, its start |
| Home | The first scene, which plays |
| End | The last scene of the document, which plays |
| A number, then Enter | The scene of that number, which plays: 3 then Enter goes to "Down the sender" |
| B or `.` | Black screen; any key, a click or B again returns |
| W or `,` | White screen; any key, a click or W again returns |
| A | Keeps the pointer shown, or lets it hide when idle again |
| Ctrl+H | Hides the pointer, and the toolbar with it |
| Ctrl+A | Shows the pointer |
| F1 or `?` | Shows or hides the shortcuts |
| Escape | Ends the show |

A pager sold for presentations sends Page Down, Page Up, B, F5 and Escape, so its buttons work
as they do in PowerPoint. F5 during a show is taken and does nothing, so a pager's start
button pressed twice never reloads the page.

With the OSI Model, from the start of the show: Right completes "Seven layers", Right again
plays "Two hosts" and the live region says "Scene 2 of 6: Two hosts.", and 3 then Enter
plays "Down the sender". While you type the number, a small box above the toolbar says "Go to
scene 3: press Enter". A number with no scene says, for 9, "There is no scene 9: this story has
6 scenes." and moves nothing. Another key forgets the number and does what it does.

## Use the toolbar

Move the pointer and a toolbar appears at the bottom left, as in PowerPoint. It goes away
3 seconds after the pointer stops, unless the pointer is on it or the keyboard is in it; Tab
reaches it at any time.

![A slide show of the OSI Model in the light theme, in full screen: the end of "Down the sender" fills the width of the screen between two black bands, and the toolbar at the bottom left shows Previous, Next, "Scene 3 of 6", Black screen, Shortcuts and End show.](../../assets/player/slide-show-light.jpg)

| Control | What it does |
|---|---|
| **Previous**, **Next** | As their keys |
| "Scene 3 of 6" | Where the story is |
| **Black screen** | A switch: down while the screen is black |
| **Shortcuts** | Opens the list of the keys |
| **End show** | Ends the show |

## Black out the screen

Press B to turn the screen black while you talk, or W for white, as on a whiteboard. The story
waits behind the screen: what played stops, and plays on when the screen returns. Any key, a
click, or the same letter again returns; the key does nothing else, so Right on a black screen
does not move the story. A screen reader hears "Black screen. Press any key to return." and,
on the way back, "Back to the story. Scene 3 of 6: Down the sender."

## Read the shortcuts

Press F1 or `?` to see every key in a box over the story. The box keeps the focus on its
**Close** button, and the story does not move under it. F1, `?` or **Close** closes it, and so
does Escape when the show fills the window; in full screen Escape also makes the browser leave
full screen, which ends the show.

![The shortcuts of a slide show over the OSI Model, in the light theme: a box titled "Slide show shortcuts" with a table of keys and what they do, from "Right, Down, Page Down, Space, Enter, N, a click" for Next to "Escape" for End the show, and a Close button.](../../assets/player/slide-show-shortcuts-light.jpg)

## Take a choice in a show

A scene that ends in a choice waits, and Next offers the choice: the buttons appear over the
bottom of the stage, the focus moves to the first one, and a screen reader hears "Choose what
comes next: What if the Pod fails?, or Continue." for fixture 09. Enter or a click takes the
focused choice, which plays, and the keys go back to the show. Next alone never takes a choice
for you, since the story's author left it to the audience.

## End the show

Escape, **End show**, or the browser leaving full screen (Escape, F11, or a gesture of the
system) ends the show. After the last scene, Next shows a black screen that says "End of the
show. Press Next or click to leave, Previous to go back, or Escape.", as PowerPoint does. On
the way out the page comes back as it was: the header, the controls, the outline and the list
of scenes, the story paused at the scene where the show ended, the direction of the clock as
it was before, and the focus on the control that had it. A screen reader hears "The show ended
at scene 3 of 6: Down the sender."

## Why a click advances, even on an entity

Outside a show, a click on an entity explores it ([Explore an entity](play-a-story.md#explore-an-entity)).
In a show a click anywhere on the stage is Next, entity or not. A presenter's click, or a
remote's, means "go on", and exploring would open a panel that the show hides, leaving the
story paused for no visible reason. To explore during a talk, end the show with Escape,
explore, and press Shift+F5 to present again from the same scene.

A hook mark is the one exception. In a view drawn with hooks, the marks show during the show,
and a click on one opens its hook, a callout or a dive, rather than going to the next slide,
so you can open a hook live; a click on a name of the breadcrumb rises back
([Open the hooks of a drawing](play-a-story.md#open-the-hooks-of-a-drawing)). The next click
on the stage goes on with the story, closing what you opened.

## Limits

*   **No presenter view.** PowerPoint's view of notes and the next slide on a second screen
    needs speaker notes, and a plan has none: the mode table of
    [design 2](../../architecture/designs/02-the-studio-and-the-player.md) lists presenter
    notes for the studio, and they are not built.
*   **No overview of the scenes, no zoom, no pen and no laser pointer.** The keys PowerPoint
    gives them, such as `-` for the overview, are not keys of a show.
*   **No timings.** A scene never goes on by itself; the presenter presses Next.
*   **The wheel of the mouse does not move the story,** since a touchpad sends many wheel
    events for one gesture.
*   **F5 on the page presents** instead of reloading it, as the owner asked; Ctrl+F5, Command+R
    or the button of the browser still reload.
*   **The toolbar shows for 3 seconds when the show starts,** then hides until the pointer
    moves, so a presenter sees once where it is.

## What was measured

On 2026-12-12, in headless Chrome driven by the keys of the keyboard, F5 put the offline file
of the OSI Model in full screen at 1280 by 800 pixels with the canvas 1280 by 720, centered
between two black bands of 40 pixels, and Escape ended the show and full screen together
([the note](../../verification/2026-12-12-the-slide-show.md)).

The same day the show ran in Firefox 162 and in WebKit 27.2, the engine of Safari, both
headless and driven by Playwright: F5 gave real full screen in both, every key of the map
above answered, the toolbar showed on a move and hid 3 seconds later, and the end of the show
and Escape behaved as this page says, in 62 checks each. Firefox makes its full screen 1366
by 768 pixels, a shape a little wider than 16 by 9, so the canvas there is 1365 by 768 with
half a pixel of black at each side instead of bands above and below. In a frame that may not
use full screen, all three filled the window and said so
([the note](../../verification/2026-12-12-the-slide-show-in-firefox-and-webkit.md)). Safari
itself, an iPhone and a real pager have not been tried.

## Related pages

*   [The player](../../reference/player.md#the-slide-show): every key, control and sentence of
    a show, and `present`, `advance`, `retreat` and `goToScene`.
*   [Play a story](play-a-story.md): the player outside a show.
*   [Browse the showroom](browse-the-showroom.md): the tile The slide show, with each state of
    a show in both themes.
*   [Design 2](../../architecture/designs/02-the-studio-and-the-player.md): "Present in full
    screen" in the flow of a first story.

## History

| Date | What changed |
|---|---|
| 2026-12-14 | A click on a hook mark opens its hook during the show instead of going to the next slide ([the note](../../verification/2026-12-14-hooks-by-hand.md)). |
| 2026-12-12 | The show measured in Firefox 162 and WebKit 27.2 ([the note](../../verification/2026-12-12-the-slide-show-in-firefox-and-webkit.md)). |
| 2026-12-12 | First written, with the slide show of the player ([the note](../../verification/2026-12-12-the-slide-show.md)). |
