---
title: "Play a story"
type: guide
area: player
date: 2026-12-11
summary: "Start the player from the repository, open a plan, follow a story with the controls and the keyboard, open the hooks of a drawing by hand, take a choice and reduce motion."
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
http://127.0.0.1:5173/play.html?plan=/plans/examples/golden/osi-model/document.plan.json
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
| E | Opens or closes the source of the story beside the stage, in `serve` and in an offline file ([Edit a presentation](edit-a-presentation.md)) |

**Reduce motion** starts checked when the system asks for reduced motion
(`prefers-reduced-motion`), and the viewer can change it at any time.

To watch a step again, press **Reverse** and **Play**: the story plays backward through the
same frames, and the outline takes back each step as its time passes. Choices are not shown
while the story passes backward through the end of a scene; it stops at the start of the
story. At 2×, the OSI Model plays backward from its end to its start in 10.8 seconds
([the note](../../verification/2026-12-11-speed-and-reverse.md)).

## Present it in full screen

To show the story to a room, press **Present** in the header, or F5: the story fills the
screen on black and the keys of PowerPoint's Slide Show drive it, one scene a press of Next,
until Escape. **From this scene**, or Shift+F5, starts from the scene on the page. The keys,
the toolbar and the black screen are in [Present a story](present-a-story.md).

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

The name of the scene is announced by a screen reader when the scene changes. It is the
scene's `title` when the document writes one, so the last scene of the OSI Model reads
"What TCP/IP implements", and otherwise its identifier in words.

## Move around the canvas with the keyboard

The canvas can be read object by object without a mouse. Press Tab until the canvas has the
focus (it comes before the controls); a frame is drawn around it, and a dashed ring around
its first object. Then:

| Key, on the canvas | Action |
|---|---|
| Up, Down, Left, Right arrow | Move the ring to the nearest object that way, keeping to the row or the column when there is one |
| Enter | Explore the object under the ring, when it is an entity ([Explore an entity](#explore-an-entity)), or open the hook when the ring is on a hook mark ([Open the hooks of a drawing](#open-the-hooks-of-a-drawing)) |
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

## Explore an entity

You can leave the story at any moment to look at one entity: what it is, what it is related
to, and the other views that show it. Then you return to the exact moment you left.

1.  **Select an entity.** Click it on the canvas, or move the ring to it with the arrow keys
    and press Enter. The pointer turns into a hand over what can be selected. The story
    pauses, the entity keeps its solid stroke, its relations and their other ends stay
    lit, and the rest dims. A panel titled **Exploring** opens above the outline.
2.  **Read the panel.** It gives the title, the scene and time where the story waits, the
    entity's description, its state now when it has one ("Now: 0110 1001 …" for the
    message), its relations, the views it is **Seen in**, the current one marked, and, in a
    story whose claims cite a repository, its **Evidence**
    ([Read what a claim rests on](#read-what-a-claim-rests-on)).
3.  **Go further.** A relation selects the entity at its other end; when the current view
    does not show it, the canvas changes to a view that does. A view of **Seen in** shows the
    same entity in that view. A click on another entity of the canvas selects it.
4.  **Go back.** **Back** (Backspace) returns to the entity and view before.
5.  **Return.** **Return to the story** (Escape) shows the frame you left, paused at the same
    time. Any control of the story, such as **Play**, **Next**, a scene of the list, or the
    time slider, also returns first and then does what it says.

At the end of "Down the sender", clicking the sender's Transport, then the relation in the
panel, then Escape, goes like this:

| Action | Canvas | Panel |
|---|---|---|
| Click Transport | The view Hosts, Transport pointed at, the other layers dimmed | **Transport**, "The story waits at Down the sender, 4.4 s.", "Delivery from one program to another", the relation "TCP/IP transport layer covers Transport", **Seen in** Stack, Hosts (marked), Models |
| Click "TCP/IP transport layer covers Transport" | The view Models, the TCP/IP transport layer and its arrow to Transport pointed at, Transport half lit | **TCP/IP transport layer**, the same relation, **Seen in** Models |
| Escape | The frame of 4.4 s in "Down the sender", as before the click | Hidden |

A screen reader hears "Transport, selected, in the view Hosts. 1 relation. Escape returns
to the story." on selecting, and "Back in the story: Down the sender, at 4.4 seconds." on
return. After a button of the panel, the focus goes to the panel's title, since the panel is
built again.

Only entities can be selected: a box drawn with a text of its own, such as the receiver's
layers in the view Hosts, is a drawing and not part of the model, so clicking it does
nothing.

## Open the hooks of a drawing

A view drawn in Excalidraw, Draw.io or BPMN can carry hooks: a tag of the drawing that opens a
picture or another diagram beside it, or dives into a view of its own
([Open a hook of a drawing](../language/open-a-hook-of-a-drawing.md)). The story opens them as
it plays; you open them yourself whenever the story is paused. The story's position does not
move: what you open is exploring, and **Return to the story** or Escape brings you back.

1.  **Pause the story.** A round mark appears at the top-right corner of each hook's region.
    Its glyph says what it opens: a picture, two boxes joined for a diagram, a magnifier for a
    zoom into a view. The outline lists the same hooks under **In this view**.
2.  **Open a hook.** Click its mark, press its button in **In this view**, or move the ring of
    the keyboard to the mark with the arrows and press Enter. A picture or a diagram grows out
    of its region into a callout beside it, and a second press closes it. A zoom dives into
    its view, and a breadcrumb at the top-left of the stage shows where you are.
3.  **Go deeper.** The view you dived into has marks of its own. A BPMN subprocess with a
    diagram of its own dives by itself, so a process opens level by level.
4.  **Come back.** Escape closes the innermost thing first: the callout, then the last dive.
    A name of the breadcrumb rises straight to its view. One more Escape, once nothing is
    open, returns to the story.

A mark you opened shows a tick beside its glyph, so you see by shape what you explored. While
a callout is open, the marks its panel covers are hidden with their regions, and come back
when it closes. When you select an entity, the panel of exploring lists the hooks that hang on
it under **Opens**.

![The player paused at the first scene of fixture 134, in the light theme: the Excalidraw sketch "Refund journey" with two round blue marks, a diagram glyph at the corner of the check and a magnifier at the corner of the refund, and the outline listing them under In this view as "Diagram: The refund policy" and "Zoom into: Process".](../../assets/player/hooks-by-hand-marks.jpg)

In fixture 134, paused at the start, a click on each mark in turn, then the breadcrumb, goes
like this in Chrome, with what a screen reader hears:

| Action | Canvas | What is said | Breadcrumb |
|---|---|---|---|
| Click the mark of the check | The policy grows into a callout under the check, the camera following | "Opened The refund policy." | None |
| Click the mark of the refund | The camera zooms into the refund and the BPMN process fills the stage | "Entered Process, inside Journey. Escape returns." | Journey › Process |
| Click the mark of the return's check | One level deeper, into the subprocess's own diagram | "Entered Check the return, inside Process. Escape returns." | Journey › Process › Check the return |
| Click **Journey** in the breadcrumb | The view shrinks back into the region of the refund | "Back in Journey." | None |

![The callout opened by hand: the policy, two boxes "Within 30 days of delivery" and "With a receipt or an order number", drawn under the check of the sketch with the caption "The refund policy", the check outlined in blue and its mark ringed twice, with a tick.](../../assets/player/hooks-by-hand-callout.jpg)

![Two dives down by hand: the diagram of the subprocess "Check the return" fills the stage, from "Parcel arrives" to "Inspect the item" to "Checked", with the breadcrumb "Journey › Process › Check the return" at the top-left and the dashed ring of the keyboard on its first object.](../../assets/player/hooks-by-hand-two-levels.jpg)

With the keyboard alone, press Tab to the canvas: the ring reaches the marks after the
objects of the view, each said by its words, such as "Diagram: The refund policy." Enter
opens it and the ring stays on the mark. After a dive the ring is on the first object of the
view entered; after a rise it is back on the mark you dived through.

During a slide show the marks show too, and a click on one opens its hook rather than going
to the next slide, so you can open a hook live while you present
([Present a story](present-a-story.md)).

On a screen narrower than 600 pixels of stage, such as a phone, a callout is a sheet over the
lower half of the stage, the region still outlined above it, its caption made smaller when
it would be wider than the sheet, and the marks are 44 pixels across for a finger. A mark the
camera leaves out while the sheet is open is hidden: tap the open mark again to close the
sheet, and the others come back. The page scrolls, with the stage on top and the outline below the
controls.

![The same callout on a phone 375 pixels wide: the check of the sketch outlined at the top of the stage with its mark and tick, and the policy in a sheet over the lower half, with its caption "The refund policy".](../../assets/player/hooks-by-hand-small-sheet.jpg)

The golden presentation "A refund, from the sketch to the process" is a story to try all of
this on: an Excalidraw sketch whose marks open a picture of the refund page, a Draw.io
drawing of the services and the BPMN process, two levels deep
([the presentation](../../../examples/golden/refund-journey/README.md)).

![The refund page of the golden presentation on a phone: the box "Refund page" of the sketch outlined at the top with its mark and tick, and the picture of the page in a sheet over the lower half, with its caption "The refund page, as the customer fills it in" inside the sheet.](../../assets/drawings/refund-journey-phone-page.jpg)

## Read what a claim rests on

A story generated from a repository, or written with
[evidence](../language/cite-evidence.md), says for each entity what it rests on. Explore an
entity, and the panel's **Evidence** lists every record it cites, in the order it cites
them:

1.  **The class in words,** in bold: "Cited as observed", "Cited as source-backed",
    "Cited as documented", "Cited as unverified". The player says a claim is cited as such, never that it is
    verified, since the compiler checks how a record is written, not whether it holds.
2.  **What the record points at:** a symbol and its lines ("capturePayment, lines 58 to
    65"), an operation ("POST /payments/{id}/capture"), the names of a test, from its
    group to the test, or for a capture the element, its page and what a click on it sent
    ("[data-test="pay"] on GET /, which sent POST /payments, then ...").
3.  **Where:** the file, and the first seven characters of the revision it was read at.
    When the repository's `url` is on GitHub, GitLab or Codeberg, the file is a link to its
    lines at that revision, with the host beside it: "src/payments.ts on github.com, at
    076d833". The link opens in a new tab and sends no referrer. On any other host, or with
    no `url`, the file is plain text with the repository's name: "src/a.ts in shop, at
    2222222".
4.  **The picture of a capture,** when the page carries it: the page as the browser saw
    it, cropped around the element, which a ring of the accent outlines, with "Seen at
    GET /, the element outlined." under it. Its alternative text says the same for a person
    who does not see it. The offline file and `serve` carry each picture the story's
    captures name, read from the story's folder; a picture that is missing, not a PNG or
    larger than 6 MiB is left out, and the record is listed without it.
5.  **A note,** and "Held last at 1a2b3c4" when the record no longer holds.

In the section Repositories of [the showroom](browse-the-showroom.md), open "What
discovery read in payment-platform", go to Part 5 and click capturePayment: the panel lists
seven records, its source, its operation and the five tests that call it.

![The player in the light theme, exploring capturePayment in the story discover wrote from the sample payment platform: capturePayment and its relations are lit on the canvas, and the panel lists its relations, the view Code, and its evidence, the first record "Cited as unverified, capturePayment, lines 58 to 65, src/payments.ts on github.com, at 076d833", the second "Cited as documented, POST /payments/{id}/capture".](../../assets/player/evidence-light.jpg)

Open "What the button Pay sends" in the same section and click Pay: its one record is a
capture of the sample's checkout page, the button outlined.

![The player in the light theme, exploring Pay in the story "What the button Pay sends": Pay is lit on the canvas between The checkout page and Capture the payment, and the panel lists its evidence, "Cited as observed, [data-test="pay"] on GET /, which sent POST /payments, then POST /payments/{id}/authorize, then POST /payments/{id}/capture", with the picture of the checkout page cropped around the blue button Pay, outlined, and the caption "Seen at GET /, the element outlined."](../../assets/player/capture-light.jpg)

Every text of a record is shown as text: a note written as markup, such as
`<img src=x onerror=...>`, reads as those characters, since a record comes from a
repository the author may not control. A screen reader hears the number of records on
selecting, "capturePayment, selected, in the view Code. 3 relations. 7 records of evidence.
Escape returns to the story." A story with no evidence has no list; in one that has, an
entity that cites none reads "Cites no evidence."

## Take a choice

A scene that ends in a choice stops there, and the choices appear as buttons above the
controls. Fixture 09 offers two at the end of its first scene:

```bash
cargo run -q -p lonely-chart -- build tests/fixtures/valid/09-checkpoints-and-choices
```

```text
http://127.0.0.1:5173/play.html?plan=/plans/tests/fixtures/valid/09-checkpoints-and-choices/document.plan.json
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

To choose the theme whatever the system asks for, name it in the address with `theme`, as
the images of these documents are taken:

```text
http://127.0.0.1:5173/play.html?plan=/plans/examples/golden/osi-model/document.plan.json&theme=light
```

`theme` is `light` or `dark`; any other value is ignored, and a theme named this way stays
when the system changes its appearance. The offline file reads it too, after its name:
`osi-model.html?theme=dark`.

## Limits

*   **The development server runs only from a clone of the repository.** Outside it, play a
    folder with `lonely-chart serve` ([Preview a folder with serve](preview-a-folder-with-serve.md))
    or a story's offline file ([Share a story as one file](share-a-story-as-one-file.md)).
*   **Exploring selects entities, not branches.** Trying a choice that the story did not
    take and coming back from it (the other half of the "Exploring" state of
    [design 2, contract 2](../../architecture/designs/02-the-studio-and-the-player.md#3-contracts))
    is not built; take the choice and use **Previous** to come back. A relation itself, or a
    connector, cannot be selected; the panel lists the relations.
*   **The evidence of a relation is not shown.** A relation cannot be selected, so the
    records it cites are in the plan but not in the panel.
*   **A link is made for GitHub, GitLab and Codeberg only,** whose form of link the player
    knows; a repository elsewhere, or behind an address with a user, a port, a query or a
    fragment, gets its file as text.
*   **The panel comes after the controls in the order of Tab.** From the canvas, Tab passes
    the playback controls before it reaches the panel; Escape and Backspace work from
    anywhere.
*   **A hook mark moves aside from another mark, not from a label it covers.** During a slide
    show a hook opens by a click only, since the keys of the show win.
*   **A diagram in a callout on a phone can lose its labels:** a label under 6 pixels on the
    screen is not drawn, so a small sheet may show the boxes of the policy without their
    words. Its caption is drawn, and the outline names the hook.
*   **The arrow keys reach objects, not their parts or their connectors.** The relations
    between objects are named in the outline and in the panel of exploring.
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
*   [Edit a presentation](edit-a-presentation.md): the source beside the stage, saved and
    continued.
*   [Design 2](../../architecture/designs/02-the-studio-and-the-player.md): the player as
    specified.

## History

| Date | What changed |
|---|---|
| 2026-12-14 | Corrected: marks stood over an open callout, and a long caption ran past the sheet of a phone. The marks a callout covers are hidden until it closes, and a caption shrinks to the sheet's width; the golden presentation of a refund journey is the example to try ([the note](../../verification/2026-12-14-the-refund-journey.md)). |
| 2026-12-14 | A viewer opens the hooks of a drawing by hand: the marks, the keyboard, Escape, the breadcrumb, **In this view**, **Opens**, the slide show, and the sheet of a small stage. Correction: on a screen narrower than 800 pixels the stage keeps 62% of the screen's height and the page scrolls; the stage used to shrink to nothing above the outline ([the note](../../verification/2026-12-14-hooks-by-hand.md)). |
| 2026-12-13 | The panel of evidence shows the picture of a capture, cropped around its element and outlined ([decision record 48](../../architecture/decisions/0048-explore-captures-the-running-application-with-a-headless-chromium-in-the-sandbox.md)). |
| 2026-12-12 | E opens the source of the story in `serve` and in an offline file ([Edit a presentation](edit-a-presentation.md)). |
| 2026-12-12 | **Present** and **From this scene** start a slide show in full screen ([Present a story](present-a-story.md)). |
| 2026-12-12 | Exploring an entity lists the evidence it cites, with a link to the line on a host the player knows (design 26, Build step 4, [the section](#read-what-a-claim-rests-on)). |
| 2026-12-11 | The outline and the list of scenes name a scene by its title ([the brief](../../project/briefs/2026-12-11-the-dimmed-labels-and-the-scene-titles-are-decided.md)). |
| 2026-12-11 | The player of a story is at `/play.html`; the showroom took `/`, and an old address `/?plan=` goes on to `/play.html` ([Browse the showroom](browse-the-showroom.md)). |
| 2026-12-11 | The address may name the theme with `?theme=light` or `?theme=dark`. |
| 2026-12-11 | Correction: dragging the time slider moves the story to the time dragged to; it used to pause and stay where it was ([the note](../../verification/2026-12-11-the-browser-playthrough.md)). |
| 2026-12-11 | A viewer explores an entity: selects it by a click or Enter, reads its panel, follows its relations and views, goes back, and returns to the frame they left ([the note](../../verification/2026-12-11-exploring.md)). |
| 2026-12-11 | A plan can be dropped on the page to play it, with an invitation while it is dragged and a message for a file that is not a plan ([the note](../../verification/2026-12-11-a-plan-dropped-on-the-page.md)). |
| 2026-12-11 | The canvas is navigable with the keyboard: the arrow keys move a ring between its objects, and O opens the outline ([the note](../../verification/2026-12-11-the-canvas-by-keyboard.md)). |
| 2026-12-11 | The dark theme, followed from the system's appearance ([the note](../../verification/2026-12-11-the-dark-theme.md)). |
| 2026-12-11 | `serve` is built: the limit on the development server points to it ([the note](../../verification/2026-12-11-serve.md)). |
| 2026-12-11 | Speed and reverse: the controls **Reverse** and the speed menu, and the keys R, `<` and `>` ([the note](../../verification/2026-12-11-speed-and-reverse.md)). |
| 2026-12-11 | The offline file is built: the limit "runs only from a clone" now points to it ([Share a story as one file](share-a-story-as-one-file.md)). |
| 2026-12-11 | First written, with the player of milestone 1 ([the note](../../verification/2026-12-11-the-player-plays-the-osi-model.md)). |
