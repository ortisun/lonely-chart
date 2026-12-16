---
title: "Browse the showroom"
type: guide
area: player
date: 2026-12-11
summary: "Open the showroom at the root of the development server or as one offline file, play a tile or open it in the full player, find the example of a name, and add a specimen."
---

# Browse the showroom

The showroom is one page with everything lonely-chart can show today: the golden
presentations, the timelines of the gallery, a specimen of every object, animation and camera
move of the animation engine, the assets and the colors of both themes. It is the home page
of the development server and also one offline file. This page opens it,
plays what it holds, finds the example of a name, and adds a specimen. Every creation or
correction of what a person sees updates the showroom, so it is also where a change is seen
first ([what a change shows](../../contributing/development.md#what-a-change-shows)).

## What it holds

```mermaid
flowchart TB
    page["the showroom"]
    page --> stories["Stories<br/>3 golden presentations"]
    page --> layout["Automatic layout<br/>5 views the compiler lays out,<br/>3 of them from Mermaid files"]
    page --> diagrams["Diagram gallery<br/>3 references, one for each notation"]
    page --> repositories["Repositories<br/>3 stories whose claims cite evidence"]
    page --> bindings["Signals and bindings<br/>1 view bound to signals"]
    page --> hooks["Hooks<br/>3 drawings whose hooks open views,<br/>and one opened by hand"]
    page --> edits["Edits<br/>the editor of a presentation,<br/>2 drags, before and after their patch"]
    page --> timelines["Timelines<br/>8 of the gallery"]
    page --> capabilities["Capabilities<br/>66 specimens in 16 areas"]
    page --> components["Components<br/>3 components with their states"]
    page --> studio["Studio controls<br/>the shell, the home page, 11 controls, both themes"]
    page --> assets["Assets<br/>2 canvases drawn with assets,<br/>36 SVG files in 4 sets"]
    page --> themes["Themes<br/>33 color tokens, light and dark"]
```

The diagram lists the thirteen sections of the page with what they held when this page was
written. The counts change by themselves when a golden presentation, a component, an asset
or a token is added, and the line under the title of the page gives the counts of the day.

## Open the showroom

The showroom is served by the development server of the player, which needs Node 22 or
later, pnpm, and Rust with cargo, because the golden presentations are compiled by the
command line when the page is first served
([the development guide](../../contributing/development.md#set-up-the-repository)):

```bash
pnpm install
pnpm player
```

```text
  VITE v8.4.2  ready in 159 ms

  ➜  Local:   http://127.0.0.1:5173/
```

The showroom is the page at the root:

```text
http://127.0.0.1:5173/
```

The player of a story is at `/play.html`. An address written before the showroom took the
root, such as `/?plan=/plans/examples/golden/osi-model/document.plan.json`, goes on to
`/play.html` with the same plan.

![The top of the showroom in the light theme: the title Showroom, a line that counts 2 golden presentations, 5 views the compiler lays out, 3 references of the diagram gallery, 8 timelines, 66 specimens in 16 areas, 3 components, the studio's shell in 11 states and 11 controls of the studio, 28 assets and both themes, ten links to the sections, and the section Stories, whose text names Export frame, with a tile of Kubernetes internals showing its control plane and a tile of the OSI model showing its seven layers.](../../assets/showroom/showroom-light.jpg)

The links under the title go to the eleven sections. Each section and each area of the engine
has an anchor you can keep, such as `#area-solids`. Add `?theme=light` or `?theme=dark` to
choose the theme whatever the system asks for.

## See the slide show

After the tiles of the stories, the tile The slide show shows the player presenting the OSI
Model in six states, each in a light frame and a dark one: the show with its toolbar, a number
typed before Enter, the shortcuts, the black screen, the white screen and the end of the show.
Each frame is a screen of 1,280 by 720 drawn smaller, built by the player's own code over a
still of "Down the sender", and does not answer the pointer. Go to it with
`#story-slide-show`; to present a story for real, open it and press **Present**
([Present a story](present-a-story.md)).

## See a story inside another page

The next tile, A story inside another page, shows the player as a page of text frames it: waiting
and exploring in a column of 720 pixels, and waiting and with its outline open on a phone of
390, each in both themes. Each frame is the player itself, drawn at two thirds of its size, and
does not answer the pointer. Go to it with `#story-embedded`; to do it in a page of your own,
read [Put a story in a page](put-a-story-in-a-page.md).

## Start from a reference of the gallery

The section Diagram gallery shows each reference of `libraries/diagrams/` at the end of its
first scene: a flowchart and a sequence diagram from their Mermaid files, and a block diagram
the compiler lays out. Open plays the reference; copy its folder to start a story in that
notation ([Start from a reference of the diagram gallery](../libraries/start-from-a-diagram-reference.md)).
A reference added to the folder appears here by itself.

## Read what a claim rests on

The section Repositories shows three stories whose every entity and relation cites what it
rests on: fixture 96 of the language, with a record of each kind that reads a repository,
the story `lonely-chart discover` wrote from the sample payment platform, kept beside the
test of discovery, and fixture 118, "What the button Pay sends", whose records are captures
of the sample's checkout page. Open one, select an entity, and the panel lists its evidence
with a link to the line on GitHub, or for a capture its picture with the element outlined
([Read what a claim rests on](play-a-story.md#read-what-a-claim-rests-on)).
The tile names "evidence" among what the story uses.

## See the hooks of a drawing

The section Hooks shows the drawings whose tags open a picture, a diagram beside them, or a
dive into a view of their own: an Excalidraw sketch with a callout and a dive, a sketch with
three pictures, and a BPMN process whose subprocesses dive by themselves. Each tile shows
the moment its first hook is open. The last tile shows a viewer two dives down by hand, with
the breadcrumb, the words of the marks of the first view, and what the outline says when the
story dives, such as "Dives into Process." Open plays the story, and once it is paused its
marks open the hooks ([Open the hooks of a drawing](play-a-story.md#open-the-hooks-of-a-drawing)).
The golden presentation "A refund, from the sketch to the process", in the section Stories,
tells a whole story over hooks.

## See what an edit changes

The section Edits opens with the editor of a presentation: the OSI Model at scene 3, 1.5
seconds in, edited twice in the source beside its stage. The first edit adds ", layer by
layer" to the title of the scene, and the still shows the story with it. The second misspells
`message` as `mesage` in a `reveal`; the source underlines it and marks its line, and the
still shows the last version that compiled. Both were compiled by the compiler in
WebAssembly when the page was built ([Edit a presentation](edit-a-presentation.md)).

Then it shows each golden presentation at the end of its first scene twice: before
and after the patch of a drag of its first box of an entity, 160 units to the right. Under
the two stills, the tile gives the operation a canvas sends for that drag, such as
`set views/stack/appearances/application/at [920, 100]` for the OSI Model, and the one
appearance the patch replaces. Everything else in the plan stays the same object, which is
how the studio's canvas will know what to draw again
([the editor's core](../../architecture/editor.md)).

## See the controls of the studio

The section Studio controls opens with the tile The shell: the studio's top bar, code and
canvas, with the inspector beside it and the storyboard under it, in each of its twenty states, from "No document" and "Opening, after 300 ms" to "On the
canvas", "A selection", whose box carries its eight square handles and its round one, "Moved", where Transport and Session were dragged together and the
code holds their new `at`, and the inspector says that two things are selected, "Inspector, advanced", where the inspector of Transport shows its keys under "Advanced", "Moving a scene", where the card of What TCP/IP implements is held two places to the left in the storyboard, "A moment of the scene", where "In this scene" chooses the reveal of Transport and the canvas shows the layers revealed by then, "Moved by its move", where a drag of the message in Down the sender changed the `to` of its first move, "Connecting", where a drag from the bottom port of Transport draws its line to Network, outlined as the place to drop, "Snapping", where Transport held over its column shows the dots of the grid and the guides of the edges, the center and the equal gaps it snaps to, "Zoomed in", where Shift 2 on Transport shows it at 400% with the readout in the corner, "Last plan kept", "Not saved", "Changed on disk", "A Mermaid view", "Lanes of a choice" and "Asset drawer", where the drawer stands open over the left of the canvas with every drawing of the three sets, rendered from
`apps/studio` with the OSI Model, fixture 82 for "A Mermaid view", whose view the studio draws
from its Mermaid file, and Kubernetes Internals for the last, whose storyboard, made tall,
shows the two lanes of the choice of Into a Pod. The showroom draws the first scene of each into the canvas, and the
text of the document, with its problems underlined, into a read-only code view of the same
CodeMirror the studio edits with. Go to it with `#studio-shell`.

The tile The home page follows: the studio without a document, in six states, "Templates and
documents", "No document yet", "Reading the list, after 300 ms", "The list failed", "One file
served" and "Start from a template", where the dialog stands open with the title How a café
takes an order and the file it names. The showroom draws the picture of each template into
its card with the renderer and the framing the studio uses. Go to it with `#studio-home`.

The states of the shell with a scene show the tools over the top of the canvas, Selection in
use, and **Add a scene** at the head of the storyboard. "Words aligned, Text chosen" shows Text
in use and the box Application: HTTP, DNS, TLS with its words at its top left, its Text align
and Text position in the inspector. Two last states show the first steps: "First steps", on a blank story
with one box, one of three done, and "First steps, all done", on the OSI Model.

![The tile The shell in the light theme: rows No document, Opening after 300 ms and Could not be opened, each with the studio's top bar and its message in a light frame and a dark frame.](../../assets/showroom/studio-shell-light.jpg)

The tiles after it show each control of the studio's design system, such as the
main button, a tool of the rail, the menu, the dialog, the save state and the splitter, in
each of its states. A row is a state, with the control in the light theme on the left and in
the dark theme on the right, so you compare a state across the themes at a glance. Go to it
with `#studio`, or to one control with its anchor, such as `#control-save-state`:

```text
http://127.0.0.1:5173/#control-save-state
```

![The section Studio controls in the light theme: the tile Main button shows Play at rest, hovered, pressed, focused with its ring and disabled, in a light column and a dark column, and the tile Button does the same for Add scene.](../../assets/showroom/studio-controls-light.jpg)

The shell and the controls are rendered from `apps/studio` and `packages/design-system` when
the page is built, so a change to the shell, a control or a token shows here after the next
build. Hovered, pressed and focused cannot
be held by a pointer on a still page; each is shown by the mark React Aria sets for it, the
one the style sheet reads. What each control takes and which keys it answers are in
[the design system](../../reference/design-system.md) reference.

## Open the offline file

To look at the showroom with no server, or to give it to someone, write it into one file:

```bash
pnpm showroom
```

```text
Wrote showroom.html: 33.8 MiB. Open it in a browser.
```

`showroom.html` is at the root of the repository. Open it with a double click: it holds
everything, MathJax and the assets included, and fetches nothing, so it plays the same with
no network. It shows the product as it was when the command ran, so run it again after a
change. Add `?theme=light` or `?theme=dark` to its address to choose the theme. `make check`
writes it too, which proves that it still builds.

## Play a tile

Each tile of a timeline shows a still: a moment near its end where most of what it draws is
on the canvas. Under the canvas are its title, what it shows in words, and for a specimen
the names of the engine it uses.

![The area Geometry of the showroom: three tiles in a row, circles and arcs, lines and angles, arrows and vectors, each shape drawn above its class name, with the names it shows listed as code under the description and the buttons Play and Open.](../../assets/showroom/geometry-light.jpg)

*   **Play** plays the timeline in the tile, from its start, with the words of each step
    under the canvas. The button reads **Pause** while it plays; press it to stop where it
    is. A tile that starts stops the one that was playing. At the end, the still comes back.
*   **Open** opens the timeline in a dialog with the full player of timelines: its clock,
    its controls and its keys ([play a timeline](play-a-timeline.md)).
*   **Open the story**, on a golden presentation, opens it in a dialog with the player of a
    story, its outline and its keys ([play a story](play-a-story.md)). Above the button, the
    tile says what the story uses of the language and what the didactic pass of the compiler
    found in it: Kubernetes Internals shows one info, that a viewer who chooses **Continue**
    never meets the objective `recovery`, and the OSI Model shows "The didactic pass finds
    nothing to correct." ([check what a story teaches](../language/check-a-document.md#check-what-a-story-teaches)).
*   **Close** or Escape closes the dialog and stops its player.

A tile is recorded when it comes near the screen, one tile at a time, so a tile far down the
page shows its still a moment after you scroll to it, and the page keeps answering while it
records. The tiles of the area TeX wait for MathJax, which is loaded once, the first time one
of them comes near.

![The area Solids in the light theme: a sphere, a cylinder, a cone and a torus; a cube and a box; four regular polyhedra and a pyramid, each shaded by the same light and labeled with its class.](../../assets/showroom/solids-light.jpg)

## Find the example of a name

To see a name of the engine at work, such as `Star`, search the page for it with the find
of the browser: the specimen that shows it lists it under its description. Each specimen is
in `packages/player/src/showroom/specimens/<area>.ts`, and its program is the example to
copy. A name that draws nothing by itself, such as `formatNumber` or `computeLayout`, has
no specimen; `EXEMPT` in `packages/player/test/showroom.test.ts` gives the reason for each.

## Add a specimen

When the engine gains an object, an animation or a camera move, the test of the showroom
fails until a specimen shows it. Leaving `Star` out of the specimens, for example, gives:

```bash
pnpm vitest run packages/player/test/showroom.test.ts
```

```text
 FAIL  packages/player/test/showroom.test.ts > the showroom > shows every object, animation and camera move of the engine, or says why not
AssertionError: add a specimen that shows each of these names, or give the reason it needs none in EXEMPT: expected [ 'Star' ] to deeply equal []
```

1.  Open the file of the area, `packages/player/src/showroom/specimens/<area>.ts`, and add a
    specimen to the list it exports, or a name to the specimen it belongs with:

    ```ts
    const stars: Specimen = {
      id: "geometry-stars",
      area: "geometry",
      title: "Stars of five and seven points",
      description: "Two stars are drawn, one of five points and one of seven, side by side.",
      shows: ["Star"],
      construct(stage) {
        const five = new Star(5, { color: YELLOW, fillOpacity: 0.4 }).shift([-2, 0, 0]);
        stage.nextSection("Draw");
        stage.play(create(five), { caption: "A star of five points is drawn." });
      },
    };
    ```

2.  Keep it short and readable: between 3 and 12 seconds, a section name for each part, words
    for every step of 1 second or more, everything inside the frame, and the paints of the
    engine for its colors. The model is `specimens/text.ts`.
3.  Run the test again; it passes. It runs this example too.
    It also checks that each name of `shows` is used in the file, that
    the specimen gives the same frame forward and backward, and that it draws in both themes.
4.  Open the showroom and play the tile: the test cannot tell whether it reads well.

A correction works the same way: update the specimen that shows the corrected behavior, so
it shows it right. `make showroom-follow` refuses a branch whose `feat` or `fix` commits of
a visible scope leave the showroom as it was.

## When something goes wrong

| What you see | Why | What to do |
|---|---|---|
| The server stops at start with the diagnostics of a document | A golden presentation does not compile, and the showroom compiles them all | Correct the document; `lonely-chart validate examples/golden` shows the same diagnostics |
| A tile says "This timeline could not be recorded" and an error | Its program throws, for example with a TeX formula when no TeX renderer was given | Run the test of the showroom, which records every specimen and shows the error with its place |
| A tile stays faded, its buttons disabled | It is still being recorded, or MathJax is still loading for a TeX tile | Wait a moment; the first tile of TeX waits for MathJax to load |

## Limits

*   The golden presentations are compiled when the page is served or the file written, so
    both need cargo at that moment.
*   The offline file is about 34 MiB, most of it the 12,188 drawings of the asset sets with
    MathJax and its fonts, and shows the product as it was when it was written. The logos and
    the icons in color are images loaded as they come into view: with them loaded at once,
    Chrome took 117 seconds to finish loading the file on an Apple M3 Max; loaded as they
    come into view, it takes 2.2 seconds, and the page is ready to read after 1.3
    ([the note](../../verification/2026-12-13-the-icons-of-the-clouds.md)).
*   Recording a heavy tile still holds the page for a moment: the slowest, the solids of the
    gallery, takes about 0.15 seconds, and MathJax about 0.25 seconds to start, once.
*   A still is drawn once; on a narrow screen, the small text of a still is hard to read.
    **Open** shows the timeline at its full size.
*   The search for a name is the find of the browser; the page has no search of its own.
*   The showroom shows the studio's shell and controls as markup rendered when the page is
    built, not a studio that runs: the studio runs under `serve`
    ([Open a document in the studio](../studio/open-a-document-in-the-studio.md)).

## Related pages

*   [The player, "The showroom"](../../reference/player.md#the-showroom): every section,
    control and part of the page, and the tests that keep it complete.
*   [The runtime and the player, "The showroom"](../../architecture/runtime-and-player.md#the-showroom):
    where each section comes from.
*   [Animate with a timeline](../engine/animate-with-a-timeline.md): how to write a program
    of the engine.
*   [The brief](../../project/briefs/2026-12-11-the-owner-asks-for-a-showroom.md): the
    owner's request and the rule that came with it.

## History

| Date | What changed |
|---|---|
| 2026-12-16 | The tile A story inside another page, in four states and both themes ([the note](../../verification/2026-12-16-the-player-inside-a-page.md)). |
| 2026-12-14 | "See the hooks of a drawing": the section Hooks, its tile of hooks opened by hand with what the outline says, and a third golden presentation, the refund journey; the page has thirteen sections. |
| 2026-12-13 | The states show the tools over the canvas; "Words aligned, Text chosen". |
| 2026-12-13 | The section Repositories shows a third story, fixture 118, whose captures show their picture in the panel. |
| 2026-12-13 | The section Assets shows `aws`, `azure`, `gcp` and `brands`, each drawing in its owner's colors and on a plate only where none of its colors shows on the canvas; the logos load as they come into view, and the file grows to 33.8 MiB ([decision record 46](../../architecture/decisions/0046-the-icons-of-the-clouds-and-the-logos-in-color-keep-their-owners-colors.md)). |
| 2026-12-12 | The section Assets shows the 3,477 logos of `lonely-chart/logos`, each in its brand color and captioned "A trademark of its owner", and the file grows to 20.1 MiB ([decision record 44](../../architecture/decisions/0044-the-logos-of-products-are-held-as-trademarks-outside-the-projects-licenses.md)). |
| 2026-12-12 | The section Assets shows the set `messaging` and fixture 100, a product mark in its owner's color. The concepts are drawn in the theme's text color, so they show in the dark theme, where they were black; a mark stands on a plate where the canvas would hide it ([the note](../../verification/2026-12-12-product-marks.md)). |
| 2026-12-12 | The section Edits opens with the editor of a presentation: an edit that compiles and one with an error ([Edit a presentation](edit-a-presentation.md)). |
| 2026-12-12 | The tile The slide show, in six states and both themes ([the note](../../verification/2026-12-12-the-slide-show.md)). |
| 2026-12-12 | The section Signals and bindings plays fixture 10, whose places follow its signals; the page has twelve sections. |
| 2026-12-12 | The states First steps and First steps, all done. |
| 2026-12-12 | The states of the shell show **Add a box** and **Add a scene**. |
| 2026-12-12 | The tile The home page, in six states, with the picture of each template ([the note](../../verification/2026-12-12-the-home-page.md)). |
| 2026-12-12 | The shell shows "Asset drawer", in twenty states, and **Assets** in its top bar ([the note](../../verification/2026-12-12-the-asset-drawer.md)). |
| 2026-12-12 | The section Assets opens with a canvas drawn with assets, fixture 60, and names each SVG file as a document writes it, such as `shapes.cylinder` ([the note](../../verification/2026-12-12-assets-on-a-canvas.md)). |
| 2026-12-12 | "In this scene" offers Add a choice with nothing selected. |
| 2026-12-12 | The shell shows "Lanes of a choice", Kubernetes Internals with its lanes, in nineteen states. |
| 2026-12-12 | The inspector of every state with a document offers the actions "In this scene" adds. |
| 2026-12-12 | The shell shows "Moved by its move", in eighteen states. |
| 2026-12-12 | The shell shows "In this scene", in seventeen states with "A moment of the scene". |
| 2026-12-12 | The section Repositories shows two stories whose claims cite evidence; the page has eleven sections. The screenshot of the top is from before it. |
| 2026-12-12 | The shell shows the storyboard, in sixteen states with "Moving a scene". |
| 2026-12-12 | The shell shows the inspector, in fifteen states with "Inspector, advanced". |
| 2026-12-12 | The state Zoomed in of the studio's shell. |
| 2026-12-12 | The state Snapping of the studio's shell. |
| 2026-12-12 | The state Connecting ([the note](../../verification/2026-12-12-the-connection-on-the-canvas.md)). |
| 2026-12-12 | The guide of the canvas is renamed for copy and paste. |
| 2026-12-12 | The state A selection shows the round handle ([the note](../../verification/2026-12-12-the-turn-on-the-canvas.md)). |
| 2026-12-12 | The state A selection shows the eight handles of the box ([the note](../../verification/2026-12-12-the-handles-on-the-canvas.md)). |
| 2026-12-12 | The tile The shell shows eleven states, with Moved ([the note](../../verification/2026-12-12-the-move-on-the-canvas.md)). |
| 2026-12-12 | The tile The shell shows ten states, with A selection, and the top of the showroom is retaken ([the note](../../verification/2026-12-12-the-selection-in-the-studio.md)). |
| 2026-12-12 | The section Diagram gallery shows the three references of `libraries/diagrams/`; the page has ten sections. The screenshot was taken again. |
| 2026-12-12 | The tile The shell shows nine states, with the code of the document beside the canvas ([the note](../../verification/2026-12-12-the-code-editor-of-the-studio.md)). |
| 2026-12-12 | The section Assets shows the imported set `infrastructure`: 28 SVG files in 3 sets. |
| 2026-12-12 | The tile The shell shows seven states, the last a Mermaid view, with the top of the showroom retaken ([the note](../../verification/2026-12-12-mermaid-views-in-the-studio.md)). |
| 2026-12-12 | The section Automatic layout shows fixtures 82, 83 and 89, views drawn from a Mermaid flowchart and a sequence diagram, among its 5 views. The screenshot was taken again. |
| 2026-12-12 | The tile The shell opens the section Studio controls: the studio's shell in its six states, in both themes, with a screenshot. |
| 2026-12-12 | The section Studio controls: each control of the design system in each state and in both themes. The screenshot was taken again, and one of the new section added. |
| 2026-12-12 | The section Edits: a drag of each golden presentation, before and after its patch. The screenshot was taken again. |
| 2026-12-12 | A story tile lists what the didactic pass found in the story. |
| 2026-12-12 | The section Automatic layout: fixtures 55 and 56, laid out by the compiler with their connectors routed. The screenshot was taken again. |
| 2026-12-12 | The section Components: each component of the golden presentations with its states, and Kubernetes Internals among the stories. |
| 2026-12-11 | The tiles are recorded one at a time, and the speed of the offline file is stated. |
| 2026-12-11 | The showroom is the root of the development server and one offline file, `pnpm showroom`; the story player moved to `/play.html`. |
| 2026-12-11 | First written, with the showroom ([the brief](../../project/briefs/2026-12-11-the-owner-asks-for-a-showroom.md)). |
