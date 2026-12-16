---
title: "The runtime and the player"
type: concept
area: architecture
date: 2026-12-11
summary: "How the player turns a plan and a time into a frame: the position, the state of a scene, the folding of steps, the frame, the SVG renderer, the one clock, and the offline file."
---

# The runtime and the player

The player shows a story by asking one question again and again: what does the canvas show
at this time of this story? The runtime answers it from the plan alone, the renderer draws
the answer into SVG, and the player owns the only clock that moves the time. This page
explains the position, how the state at a position is computed, how a frame is composed and
drawn, the rules the three packages keep, and how the player and a plan become one offline
file. How to use the player is in
[Play a story](../guide/player/play-a-story.md); every function is in
[the reference](../reference/player.md).

## The idea

A **position** is a story, the path of scenes taken from its first scene, and a time in the
last of them: `{story: "main", path: ["seven-layers", "two-hosts"], timeMs: 600}`. The
runtime computes the frame at a position as a pure function of the plan and that position.
It keeps no timer, reads no page and remembers nothing that changes the answer. This is
[rule 3 of the architecture](architecture.md#the-rules), one clock: playing to 600
milliseconds, jumping there, and coming back there after the end all give the same frame, so
seeking, going back and a visual test need nothing more.

The path, not only the scene, is part of the position, because a story with choices reaches
a scene by more than one way. Fixture 09 reaches "Summary" after "Scheduling" or after
"Failure", and the path says which.

## The parts

```mermaid
flowchart LR
    plan["document.plan.json"] --> index["PlanIndex<br/>checks the form,<br/>indexes the plan"]
    subgraph runtime["@lonely-chart/visual-runtime (pure)"]
        index --> entry["entry state<br/>of each scene<br/>(cached)"]
        entry --> fold["fold the steps<br/>up to the time"]
        fold --> state["WorldState"]
        state --> compose["compose"]
        compose --> frame["Frame"]
        state --> outline["outlineAt"]
    end
    subgraph renderer["@lonely-chart/renderer-svg"]
        frame --> draw["render:<br/>keyed groups,<br/>one transform each"]
    end
    subgraph player["@lonely-chart/player"]
        clock["one clock<br/>requestAnimationFrame"] -- "position" --> index
        controls["controls<br/>and keyboard"] -- "position" --> index
    end
    draw --> svg["the canvas (SVG)"]
    outline --> text["the outline (text)"]
```

The diagram shows the three packages and what flows between them. The player gives a
position, the runtime turns it into a frame and an outline, and the renderer draws the frame.
Arrows go one way: the runtime never calls the player, and the renderer never reads the page
to learn the state.

**`PlanIndex`** reads a plan once. It refuses a plan whose `plan` field is not the form it
reads, with a message that says to build the document again, and it indexes views,
appearances, entities, relations, components and scenes by identifier.

**The state** (`WorldState`) is what is true at a position: the current view, what is shown
and how much, where each node is, the state of each component, what a spotlight points at,
the camera, and the transition under way. Every node has a **key**: the identifier of its
entity, otherwise of its relation, otherwise `<view>/<name>` for an annotation of one view.
Keys are how a morph knows that a box of one view and a box of another are the same thing
([rule 2](architecture.md#the-rules)).

**The frame** (`Frame`) is the drawing: the camera rectangle, the background, and one
`NodeFrame` per visible node with its shape, place, size, labels, opacity, dimming and emphasis.
A box stands where a `move` put it, otherwise at the `at` its document writes, otherwise at
the `placed` place the compiler's automatic layout gave it (`appearanceAt`, `appearanceSize`);
the runtime computes no layout of its own
([decision record 14](decisions/0014-automatic-layout-runs-in-the-compiler.md)). A connector
follows the `route` the compiler gave it while both its boxes stand where the layout put
them; once a `move` takes one away, or when no layout placed them, `connect` draws it from
the outlines of its two boxes, as described in [the line between two boxes](#the-line-between-two-boxes).
The label of a routed connector sits halfway along its route.

**The renderer** keeps one SVG group per key from frame to frame and changes only what
differs. **The player** builds the page, owns the clock, and turns controls and keys into
positions.

## How a state is computed

1.  **The entry state of a scene.** The first scene of a story starts from the initial state
    of the story, in the scene's view. Any other scene starts from the end state of the scene
    before it on the path, or, when it names `from-checkpoint`, from the end state of that
    scene as the path last reached it. End states are computed once per plan and kept, so
    the cost of a seek does not grow with the length of the story.
2.  **The steps up to the time.** The compiler gave every step its start and its duration
    ([the plan](../reference/plan.md)). Each step that has started is applied with its eased
    progress, from 0 at its start to 1 at its end; a step that has not started changes
    nothing. A reveal raises the presence of its targets, a move interpolates the place, a
    zoom interpolates the camera, a pan moves it at its scale, a state change crossfades the
    two texts. A target that is a group stands for the group and every member it holds,
    through the groups it holds. A move of a group takes the top-left corner of its
    members' bounds, read where the members are when the move starts, to the point, and
    gives each member the same offset.
3.  **Where a camera goes.** A zoom and a pan go to where their targets are when they end,
    so a camera that pans with the same duration and easing as a move follows the moving
    target at every time, and a seek or a reverse gives the same camera. To know that place,
    the runtime replays only the moves and transitions of the scene up to the end of the
    step, from the entry state, and keeps the result by time. The camera stays inside the
    view: a zoom's frame and a pan's middle are moved in when they would leave it, so a pan
    after a zoom moves only along. A pan keeps the camera where it is while the camera shows
    the whole view.
4.  **Transitions between views.** A morph interpolates the place and the size of every key
    that both views show, and fades what only one of them shows. A crossfade fades the old
    view out and the new one in; a node of the old view that the new one also shows is drawn
    twice for that time, once under the key `<key>~before`, so that keys stay unique.
5.  **Signals and bindings.** A `set` moves a signal with the eased progress of its step,
    from the value it has to the value of its `to`. A value of an appearance that is a
    binding is worked out when the frame is composed, from the signals of the state, so a
    part bound to `h` follows `h` at every time and a seek gives the same place. A value that
    is not a finite number is left out, as if the part did not write it
    ([the expressions](../reference/expressions.md#in-the-player)).
6.  **Hooks.** `open-hook` frames the hook's region and its callout with the camera and
    raises the callout's progress; `close-hook` lowers it, and the camera stays. The state
    keeps one callout, which a change of view or a scene that does not open it again closes.
    A dive and a rise are transitions that carry an `anchor`, the region they pass through.
    At the end of a dive the state pushes the view it left and its camera onto `dives`; a
    rise pops them and returns to that camera; any other change of view empties `dives`.
    While a dive or a rise plays, the frame draws both views at once: the view entered placed
    inside the region by a `place` on each of its nodes, `[scale, dx, dy]`, the camera
    zooming between the two at an even rate (`zoomRect`), and an entity both show moved from
    one place to the other, as a morph moves it
    ([a hook in a story](../reference/player.md#a-hook-in-a-story)). A hook of kind `image`
    opens as a callout of a view does; its panel holds an image mark from the address
    `PlanIndex.imageAddress` gives for the path, or the words "The image is not with this
    plan." when the page gave none.
7.  **Reduced motion.** With reduced motion, each step plays its `reduced` form, which the
    compiler wrote: a cut or a short crossfade, and a highlight of the matched nodes that
    lasts as long as the motion it replaces. A callout fades in where it stands, without
    growing out of its region.

```mermaid
stateDiagram-v2
    direction LR
    state "in a view" as view
    state "a callout open" as callout
    state "dived, one level deeper" as dived
    [*] --> view
    view --> callout: open-hook
    callout --> view: close-hook, the next scene, a change of view
    callout --> callout: open-hook of another hook
    view --> dived: transition dive, push the view and its camera
    dived --> view: transition rise, pop them
    dived --> dived: a dive inside a dive
```

The diagram shows what a hook changes in the state: a callout is open or not, and each dive
pushes the view it left onto a stack that each rise pops, so `close` always knows the way
back.

A spotlight dims what it does not name, apart from its opacity: each `NodeFrame` carries
`dimmed`, from 0 to 1, and the renderer takes half of the shape's opacity at 1
(`SPOTLIGHT_DIM`) and turns the label from the text color to the muted color at full
opacity. The rule is that a label stays readable, because WCAG 2.2 gives no exception for
text dimmed on purpose and the context behind a spotlight is still read. A dimmed label
reaches 6.05 to 1 in the light theme and 7.23 to 1 in the dark one, at the end of every
scene of the OSI Model, against 2.16 to 1 when the whole node was dimmed by opacity
([the note](../verification/2026-12-11-the-spotlight-keeps-its-labels-readable.md)). The named nodes keep their label in the text color and the focus stroke,
so the spotlight still reads as focus by three cues: the stroke, the dimmed shapes, and
labels falling from about 16 to 6 to 1.

## How a frame is drawn

The renderer keeps the three rules that [the renderer spike](../verification/2026-12-11-the-renderer-spike.md)
measured:

*   **A node moves by one `transform`.** Its shape and its labels are inside a group that is
    translated, so a move changes one attribute.
*   **A label smaller than 6 pixels on the screen is not drawn,** because drawing labels is
    most of the cost of a frame of many nodes and such a label cannot be read.
*   **A node wholly outside the camera is not drawn.**

A group of the document draws its frame, when it has one, as a node of the shape `frame`:
the bounds of its members' nodes with 20 units around them (`FRAME_PADDING`), with the
rounded corners of the theme and the stroke of a connector, at the group's place in the list
of appearances. Its opacity is never above the most visible of its members, so it is not
drawn while every member is hidden. The outline and the keyboard cursor skip a frame, since
its members are read and reached each in its place.

A part of a Mermaid view is a node like any other, with the shape the file gave it:
`rectangle`, `rounded` (a pill, its corners half its height), `ellipse`, `diamond` (a path)
or `note` (the canvas color with a quiet stroke). A link carries its `line` and its `head`:
a dashed line has the dashes `DASH`, 10 and 6 units; a thick line twice the connector's
stroke; the tip is the marker `lc-arrow`, `lc-open` or `lc-cross`, or none. A participant
draws its `lifeline`, a dashed line in the connector's color from the bottom of its box,
which moves with it. A link is drawn along the route the compiler placed while both its
ends stand still, otherwise from edge to edge, as a relation is. The **backdrop**, the parts
the document does not name, is drawn at full opacity from the first frame, and a backdrop
link takes the opacity of the fainter of its ends, so a message appears with its
participants ([design 23](designs/23-mermaid-views.md)).

A part of a Draw.io view is drawn the same way, with what Draw.io adds. A box may also be a
`cylinder`, a store drawn as a path, a `text` with no box, or a `frame` whose label stands at
its top, as a lane's title does (`titled`). Its rounded corners are 15% of its shorter side
(`rounding`), as Draw.io draws them, not a pill's. Its label is wrapped between words to its
box, keeping the breaks the drawing wrote (`wrap`). A line may be `dotted`, has a tip at its
start as well as at its end (`tail`), from twelve kinds of which three are hollow, and its
label stands where the drawing put it (`labelAt`), on a halo of the canvas color. The places
come from the file, so the player lays nothing out
([design 30](designs/30-drawings-with-hooks.md)). A part of an Excalidraw view is drawn the
same way, with corners of a quarter of a rounded box's shorter side, as Excalidraw rounds
them, and in the theme's clean lines and font rather than Excalidraw's hand-drawn ones. A
part of a BPMN view adds the notation of BPMN: a `circle` for an event, a `page` for a data
object and a `bracket` for an annotation; an outline (`border`) thin, thick, double, dashed,
dotted or dashed and double, as an event's outline says where it stands; the `markers` of an
event's definition, a gateway, a task's kind and a loop, which the renderer draws as paths
over the box; a pool's or a lane's title along its left side (`titleSide`); and the label of
an event, a gateway or a data element under it (`labelAt`). Its rounded corners are an
eighth of the shorter side, and its pools and closed pools are square.

```mermaid
flowchart LR
    part["Appearance.part<br/>shape, line, head,<br/>lifeline, backdrop"] --> frame["NodeFrame<br/>of viewNodes"]
    frame --> box["a box:<br/>rect, path of a diamond,<br/>its lifeline"]
    frame --> link["a link:<br/>polyline, DASH or<br/>a thick stroke, a tip"]
```

The diagram shows how the plan's part becomes a node of the frame, and how the renderer
draws it: the same path as any appearance, with the shapes and lines of the file.

### The line between two boxes

A connector of a canvas runs between the outlines of its boxes, never their corners or
middles, so its tip shows where it arrives, as draw.io and Excalidraw draw an arrow:

*   **Straight** (`connector: straight`, or absent). The line points from the center of one
    box to the center of the other, and leaves and reaches each box where that line crosses
    its outline: the rectangle's sides, the true curve of an ellipse, the four edges of a
    diamond.
*   **Elbow** (`connector: elbow`, what the studio writes). The line leaves and reaches the
    sides that face each other, across the axis on which the boxes stand further apart.
    When the boxes share at least `ELBOW_STRAIGHT_OVERLAP` (24) units across that axis, it
    is one straight segment through the middle of what they share; otherwise it turns
    twice, halfway between them, in a Z. Boxes that overlap on both axes get an L.
*   **The gap.** The end stops `CONNECTOR_END_GAP` (6) units before the outline it reaches,
    so the tip of the arrow is not drawn into the box's stroke.

The look of the line comes after its route. A node with a `hand` keeps the points above, and
the renderer draws its path through `roughPath`, seeded by the key of the node, with its ends
pinned and its arrowhead on the clean line. A box is drawn the same way over its own shape,
which keeps its ground and takes the pointer
([design 14](designs/14-the-drawn-look.md#3-the-lines)).

```mermaid
flowchart LR
    boxes["two NodeFrames<br/>shape, place, size"] --> facing{"elbow?"}
    facing -- "no" --> straight["center to center,<br/>clipped by each outline"]
    facing -- "yes" --> overlap{"share 24 units<br/>across?"}
    overlap -- "yes" --> one["one segment<br/>through what they share"]
    overlap -- "no" --> z["a Z, turning halfway"]
    straight --> gap["end pulled back<br/>CONNECTOR_END_GAP"]
    one --> gap
    z --> gap
```

The diagram follows `connect(from, to, elbow)` of `packages/visual-runtime/src/frame.ts`:
the choice of the route, then the gap at the end. Its tests are in
`packages/visual-runtime/test/runtime.test.ts`, "a connector between two boxes".

A connector of a canvas, and a `line` shape, carry the `line`, `head` and `tail` their
appearance writes, and only those, so a document that writes none draws as before: a solid
line, the arrow `lc-arrow` at the end of a connector and no tip on a line. `dotted` is drawn
as dots 9 units apart (`DOTS`), dashes of no length that the round cap of the line makes
round. The marker of `tail` is the marker of the same word, which `orient="auto-start-reverse"`
turns to point out of the start; the PDF export turns it the same way. A link of a Mermaid
view says so with `link`, so its label stands where Mermaid places it, while the label of a
connector of a canvas stands above a line that runs across and beside one that runs up or
down, never on it.

**For the editor.** `frameAt` takes `{ghost}`: a node the moment does not show is then kept,
at that opacity and marked `ghost`, so the studio can select and change it; the player never
passes it, so the frame it draws is unchanged.

A node's group is created once and kept while its key is in the frame. Its content is
rebuilt only when what it draws changes, which a signature of its shape, size, labels and
colors detects. Order follows the frame, so what a frame puts later is drawn on top.

A frame also carries **marks**, which a timeline of the animation engine gives and a story
does not: a path, a text or an image, each with a key. The renderer draws them in a layer
over the nodes, one element for each key, kept from frame to frame and moved to the place
the frame gives it. A path keeps its data, a text its matrix and its letters, and the
renderer resolves the paints of each with the color tokens of the theme. A text that is
being written shows its first letters and keeps the rest in place, unseen. An image is
drawn only from the page itself or from a `data:image` address, so a frame cannot make
the page fetch anything ([the animation engine](animation-engine.md)). A story's frame has
marks too while a hook is open: the region's outline, the leader line and the caption, in
`color.focus` and `color.text`, and the picture of a hook of kind `image`. A node with a `place` is drawn inside the matrix of its
place, so the nodes of a callout or of a view a dive enters keep their own size and labels
and are moved all at once.

## The themes

The player draws with one of two themes of `libraries/themes/`: the light one by default,
the dark one when the system asks for a dark appearance through the media query
`prefers-color-scheme`. Both are files of design tokens with the same 25 tokens, so the page
and the renderer read the same names in either. Eight of them, `color.category.*`, are the
categorical palette that the objects of a timeline take; the renderer keeps every color
token of the theme by its path, and resolves with it each paint a mark names
([the animation engine](animation-engine.md#the-rules)).

```mermaid
flowchart LR
    system["the system's appearance<br/>prefers-color-scheme"] -- "dark or light" --> choose["theme.ts<br/>preferredTheme"]
    tokens["libraries/themes/<br/>light and dark tokens"] --> choose
    choose -- "CSS variables<br/>and color-scheme" --> page["the page:<br/>header, controls, outline"]
    choose -- "Theme" --> renderer["renderer-svg:<br/>the canvas"]
    system -. "change event" .-> redraw["Player.setTheme:<br/>the same frame again"]
    redraw --> renderer
```

The diagram shows where a theme comes from and the two places it goes. The module
`theme.ts` of `@lonely-chart/player` reads the media query, sets the CSS variables of the
page and its `color-scheme`, which also makes the browser draw its own slider and list in
the same appearance, and gives the renderer its `Theme`. When the system changes its
appearance, the page sets the variables again and calls `Player.setTheme`, which gives the
renderer the new theme and draws the current frame again: the position, the speed and the
clock are kept. The renderer forgets what it drew for each node, so every node takes the new
colors on that frame.

Every pair of colors that a person needs to tell apart has its contrast written in the README
of `libraries/themes/`, and `theme.test.ts` computes each again from the tokens, so a token
that breaks a pair, or a README that drifts from the tokens, fails `make check`
([the dark theme](../verification/2026-12-11-the-dark-theme.md)). The offline file carries
both themes and follows the system the same way.

## The canvas by keyboard

The canvas can be read object by object with the arrow keys
([design 2, contract 5](designs/02-the-studio-and-the-player.md#3-contracts)). The runtime
says which objects there are and which one an arrow reaches; the player keeps the cursor
and says where it is; the renderer draws the ring.

```mermaid
flowchart LR
    key["arrow key<br/>on the canvas"] --> player["Player.moveCursor"]
    player -- "position" --> objects["runtime: objectsAt<br/>named nodes, reading order"]
    objects --> nearest["runtime: nearest<br/>same row or column first"]
    nearest -- "the object" --> player
    player -- "describeObject" --> status["status line,<br/>read by a screen reader"]
    player -- "setCursor(key)" --> renderer["renderer: dashed ring<br/>outside the node"]
```

The diagram shows one press of an arrow key. The objects are computed from the position, as
a frame is, so the cursor needs no state of its own beyond the key of its object: when the
story moves, the next press asks for the objects again, and a cursor whose object is gone
starts from the first. The ring is drawn only while the canvas has the focus, like a focus
outline, and its dashes and its gap tell it from a spotlight without relying on color.

## The offline file

The offline file is the player and one plan in one HTML page, which plays with no server and
no network. The player is TypeScript and the command line is a Rust binary, so the player
reaches the binary as a template built ahead of time
([decision record 11](decisions/0011-the-command-line-carries-the-player-as-a-generated-page.md)).

```mermaid
flowchart LR
    subgraph repository["In the repository: pnpm offline"]
        source["packages/player<br/>(TypeScript, CSS)"] -- "Vite, in memory" --> built["one script,<br/>one style sheet"]
        built -- "SHA-256 of each,<br/>offlineTemplate" --> template["apps/cli/assets/<br/>offline-player.html"]
    end
    subgraph cli["In the binary: lonely-chart build --html"]
        template -- "include_str!" --> fill["offline::page:<br/>title escaped as HTML,<br/>plan with &lt; escaped"]
        doc["document.lcl"] -- "compile" --> fill
        fill --> page["document.html"]
    end
```

The diagram shows the two moments: the template is made in the repository when the player
changes, and filled by the binary each time a document is built. `pnpm offline:check`, run by
`make check`, builds the player again and fails when the committed template differs, so the
binary always carries the player that the tests run.

The template holds seven markers, each once and in this order: `<!--lonely-chart:policy-->`
after the hash of the script in the policy, `<!--lonely-chart:title-->` in `<title>`,
`<!--lonely-chart:plan-->` in `<script id="lc-plan" type="application/json">`,
`<!--lonely-chart:images-->` in `<script id="lc-images" type="application/json">`, the
pictures of the hooks by path, `<!--lonely-chart:edit-->` in
`<script id="lc-edit" type="application/json">`,
`<!--lonely-chart:pictures-->` in `<script id="lc-pictures" type="application/json">` and
`<!--lonely-chart:compiler-->` in `<script id="lc-compiler" type="application/wasm">`.
The command line replaces them with the rest of the policy for the kind of page, the title,
escaped as HTML, the plan, the source and the pictures of the captures as `data:` addresses
by path ([decision record 48](decisions/0048-explore-captures-the-running-application-with-a-headless-chromium-in-the-sandbox.md)), with every `<` written as `\u003c`, and the
compiler in base64 ([editing a presentation](#editing-a-presentation)). JSON reads that escape as the same character, and no text of a document
can then close the element or open a comment in it. A browser never runs a script element of
the type `application/json`, so the plan is data in the page and nothing else.

The page's content security policy names the script and the style sheet by their SHA-256 and
allows nothing more but the compilation of the WebAssembly module it carries
(`'wasm-unsafe-eval'`, left out with `--play-only`), images at the `blob:` addresses the
page makes itself, which draw the PNG of **Export frame**, and the pictures of hooks at the
`data:` addresses the page carries: `default-src 'none'` and
`connect-src 'none'`. The page makes no request, so it plays without a
network, and a plan's text could not load anything even if it reached the markup. The
renderer sets no `style` attribute, which is what lets the policy leave out
`'unsafe-inline'`. In Chrome, playing every scene of the OSI Model raised no violation of the
policy, and a request made from inside the page was refused
([the note](../verification/2026-12-11-the-offline-file-plays-without-a-network.md)).

## Exploring

A viewer can leave the story to explore an entity and return to the moment they left
([design 2, contract 2](designs/02-the-studio-and-the-player.md#3-contracts)). The player
keeps two things apart: the position of the story, which exploring never changes, and an
exploration, the entity selected and the view it is seen in, with the trail of the ones
before.

```mermaid
stateDiagram-v2
    [*] --> Following
    Following --> Exploring: click or Enter on an entity<br/>(the clock stops, the position stays)
    Exploring --> Exploring: a relation, a view, another entity, Back
    Exploring --> Following: Escape, Return to the story,<br/>or any control of the story
```

The diagram shows the states as the player builds them: Paused is Following with the clock
stopped, so it is left out. While exploring, the frame is `exploreFrame` of the position
and the exploration; after it, `frameAt` of the same position. Both are pure, and
`exploreState` builds new records instead of changing the state it starts from, so the
frame on return is the frame that was left: the runtime test computes every scene of the OSI
Model at four times, explores three entities in each, and compares the frame before and
after. That is verification 3 of design 2, checked by a test rather than by eye.

The exploring frame reuses the spotlight: the selection and its relations are pointed at,
its neighbors are half dimmed, and the rest is dimmed as a spotlight dims it, so a viewer
reads the same visual language in both states. In the story's view, what the story shows
stays; another view is shown whole, since the story placed nothing in it yet. The states of
components come from the story either way, so the message reads what it reads at that
moment.

The panel of exploring also says what the entity rests on, when the plan holds records of
evidence ([design 26](designs/26-from-a-repository-to-a-story.md), Build step 4).
`evidenceOf` turns each record the entity cites into words, and `sourceLink` makes a link
only for a host whose form of link it knows, GitHub, GitLab and Codeberg, so no address of a
record is followed blindly:

```mermaid
flowchart LR
    record["record of evidence<br/>in the plan"] --> words["evidenceOf:<br/>class, what, place"]
    repository["repository<br/>url, root, revision"] --> link{"sourceLink:<br/>known host,<br/>plain https address?"}
    record --> link
    link -- "yes" --> anchor["a link to the lines,<br/>host shown, no referrer"]
    link -- "no" --> plain["the path as text"]
    words --> panel["the panel, every text<br/>as textContent"]
    anchor --> panel
    plain --> panel
```

Boxes are values; the diamond is the check that decides whether a link is made. The panel
says "Cited as source-backed", never "verified", since the compiler checks how a record is
written and not whether it holds, and it writes every text of a record as text, never as
markup, since a record comes from a repository the author may not control.

### Hooks opened by hand

A viewer opens the hooks of a drawing by hand ([design 30](designs/30-drawings-with-hooks.md),
decision 16), and that is exploring too: an exploration also holds the hook whose callout is
open and the dives that led to its view, and its entity may be null when the viewer selected
nothing. Each action is a pure function from one exploration to the next, so the position of
the story stays as it was, and the frame on return is the frame that was left:

```mermaid
stateDiagram-v2
    [*] --> Story: paused, the marks show
    Story --> Callout: openHook, an image or a view
    Story --> Dived: openHook, a dive
    Callout --> Dived: openHook, a dive
    Dived --> Dived: openHook, one level deeper
    Dived --> Callout: openHook, an image or a view
    Callout --> Story: closeInnermost (Escape)
    Dived --> Story: closeInnermost or riseTo,<br/>back to the first view
    Story --> [*]: Escape, Return to the story
```

The states are those of the exploration; Story is the view the story showed when the viewer
paused, with what it had open, which `storyHooks` gives. `openHook`, `closeInnermost` and
`riseTo` give the next exploration, and `trail` the breadcrumb of its dives.

The motion between two explorations, a callout growing or a dive zooming, plays on a clock of
the player's own, apart from the story's clock, which is stopped. The player asks for
`exploreFrame` with a `HandMotion`, `{ from, progress }`, and the runtime draws it as it
draws the story's own `open`, `close`, dive and rise: the same callout, and the same
transition with the hook's region as its anchor, which a `DiveState` now keeps so that a
rise by hand shrinks back into the region the viewer dived through. So a hook looks the same
whoever opened it, and the frame is still a function of what is given: the plan, the
position, the exploration and the progress.

The marks and the breadcrumb are a layer of the player, HTML over the canvas in screen
pixels, not part of the frame: they are buttons a pointer, a finger and a screen reader can
reach, and an exported frame does not hold them. So is the sheet of a small stage: the
player passes the stage's proportions as `FrameOptions.sheet`, and `compose` places the
callout over the lower half of a camera that frames the region in the upper half. The plan
does not change with the size of the screen.

## The golden playthrough

Every golden presentation of `examples/golden/` plays from its first scene to its last and
back in every check, with the same frame at every checkpoint on every run, which is the
first criterion that closes a milestone
([the roadmap](../project/roadmap.md#what-closes-any-milestone)). The test is
`packages/player/test/golden.test.ts`, in the job `typescript` of continuous integration.

```mermaid
flowchart LR
    plan["the plan,<br/>built by the command line"] --> points["the checkpoints:<br/>declared, and each scene's end"]
    points --> snap["frameAt at each one"] -- "compared with" --> file["test/golden/&lt;name&gt;.checkpoints.json"]
    points --> play["Player on its own clock,<br/>60 frames a second,<br/>forward then backward"]
    play -- "SVG at each checkpoint<br/>compared with" --> jump["a second Player<br/>that jumps there"]
```

The diagram shows the two halves. The first keeps the frames of the runtime at every
checkpoint in a file, so a change that draws a checkpoint differently fails until the file is
written again on purpose. The second plays through the player as a viewer does, landing
exactly on each checkpoint, and compares what the renderer drew with what a fresh player
draws there: the renderer keeps its elements between frames, so this is where a node left
behind by the way a viewer came would show. The stage is given 1280 by 720 pixels so that
labels are drawn and compared too.

The path is the one the story plays by itself, taking the first way at a choice. Exploring
is checked apart, by the tests of [exploring](#exploring).

## The browser playthrough

jsdom, where the golden playthrough runs, has no layout, no fonts, no style cascade and no
policy. `packages/player/test/browser.test.ts` opens the offline file of the OSI Model, as
`build --html` writes it, in Google Chrome headless at 1280 by 800 pixels, and checks what
only a browser can show.

| Check | What it refuses |
|---|---|
| The policy | A request for anything but the file, an error or a warning in the console, an exception |
| The playthrough | A story that, played at 2× on Chrome's animation frames, does not pass its scenes in order to the end and back to the start |
| The same frame | An end, reached by playing, whose canvas differs from the one a jump to the end draws; a start, reached by coming back, that differs from the canvas the page opened with |
| The labels | A label of a shape wider or taller than its shape in Chrome's measure, at the end of every scene |
| The contrast | A text of the page or a label of the canvas below 4.5:1, or 3:1 when large, against what is behind it, at the end of every scene, in the light and the dark theme |

Chrome is driven by `packages/player/test/chrome.ts` over the Chrome DevTools Protocol, on
the WebSocket that Node carries, so the test adds no package. A script given to the page
before its own makes the player's clock read each frame's time times 5: Chrome draws every
frame, and the story plays in about 2 seconds. The renderer sizes a label by assuming letters
0.56 of their size wide; the labels check is where a font wider than that would show.
Every label counts in the contrast check, the context behind a spotlight included, and it
is measured against its shape at the shape's own opacity
([the note](../verification/2026-12-11-the-spotlight-keeps-its-labels-readable.md)).

The test runs in `make check` when Chrome is installed, found at its usual place or named
in `LONELY_CHART_CHROME`, and is skipped otherwise. In continuous integration it is never
skipped: a runner without Chrome fails. Each test has 60 seconds, and starting or closing
Chrome as long. A wait inside a test, such as the story arriving at its end, has 20 seconds
and fails by naming the scenes it saw. The test takes about 8 seconds on an idle machine, and
vitest's default of 5 seconds a test once cut the playthrough short while the machine was
busy, with no word of where the story was.

## The slide show

The slide show presents a story in full screen, after PowerPoint's Slide Show
([Present a story](../guide/player/present-a-story.md)). It is a mode of the same player, not
a second player: the story keeps its one clock, its position and its frames, and the show adds
what a presenter needs around them. The module `presentation.ts` owns that layer, and talks to
the player only through a narrow interface, `SlideShowHost`.

```mermaid
flowchart LR
    keys["keys, clicks,<br/>the pointer"] --> show["SlideShow<br/>(presentation.ts)"]
    fs["Fullscreen API<br/>fullscreenchange"] <--> show
    show -- "advance, retreat,<br/>goToScene, play, pause, end" --> player["Player<br/>(one clock, one position)"]
    player -- "where, playing,<br/>update after each draw" --> show
    player -- "frame, fitted to the camera" --> canvas["the canvas<br/>(SVG, letterboxed)"]
    show --> layer["layer over the stage:<br/>toolbar, curtain, shortcuts"]
```

The diagram shows the two halves: the show reads the keys and the screen and asks the player
to move, and the player moves its one clock and tells the show where it is after each frame.

*   **One clock, one position.** The show never keeps a time of its own. Next, Previous, Home,
    End and a number call the player, which moves its position as any control does, so a
    scene in a show is the frame of the same time outside it.
*   **A scene is a slide.** While a show runs, the clock stops at the end of a scene instead
    of going on to the next one, and Next goes on. This is the only change to the clock, and
    it ends with the show.
*   **The canvas is fitted, never cropped.** During a show the player sizes the SVG to the
    camera of each frame, as large as the stage holds, and the stage's black shows around it.
    The size of the stage is read when it changes, by the `ResizeObserver` the player already
    has, so a frame reads no layout.
*   **Full screen is asked for, never required.** A browser may refuse it: in a frame without
    `allowfullscreen`, on an iPhone, or without a gesture of the person. The show then fills
    the window with the same layout, and says so in the live region. When the browser leaves
    full screen by itself, the show ends, so the page is never left half in a show.
*   **Its keys win, but not over a field or a button.** During a show its key map replaces the
    player's; a key typed in a field still belongs to the field, and Space or Enter on a
    focused button presses that button, which is how a choice is taken.
*   **The words are the player's.** The show speaks through the live region of the stage, the
    one the keyboard cursor uses, so a screen reader hears one voice.

## Exporting a frame

**Export frame** saves the frame on screen as a file: an SVG, a PNG or a PDF
([design 22](designs/22-scene-export.md)). The renderer is the only part that knows how a
frame looks, so every format starts from one SVG that it draws, and nothing else decides a
color, a label size or a spotlight.

```mermaid
flowchart LR
    frame["Frame<br/>(runtime)"] -- "exportSvg: a renderer of its own, no viewport" --> svg["detached svg<br/>(every label, no cursor)"]
    svg -- "svgFile" --> fsvg["file.svg"]
    svg -- "pngOf: img at blob:, canvas, 2 px a unit" --> fpng["file.png"]
    light["Frame drawn again<br/>in the light theme"] -- "exportSvg" --> svg2["detached svg"]
    svg2 -- "pdfFromSvg: the renderer's elements only" --> fpdf["file.pdf"]
```

The diagram shows the three ways out. The SVG and the PNG are in the theme on screen; the PDF
is drawn again in the light theme, because it is for printing.

*   **A fresh element, never the canvas.** The canvas of the player keeps its elements from
    frame to frame, holds the ring of the keyboard cursor, and hides labels too small for
    the screen. `exportSvg` draws the frame into a new element with no viewport, so every
    label is drawn and the same frame gives the same bytes whatever was played before.
*   **The PNG is the browser's drawing of the SVG.** The page puts the SVG at a `blob:`
    address, draws it as an image on a canvas at 2 pixels a unit, and encodes it. This needs
    `img-src blob:` in the policy of each page, the offline file's included; the address is
    one the page made itself from its own drawing
    ([decision record 28](decisions/0028-a-frame-exports-from-the-renderers-svg-and-the-pdf-is-written-by-hand.md)).
*   **The PDF is written by hand, from the SVG.** `pdfFromSvg` reads the few elements the
    renderer writes and turns each into the operators of a PDF page: a rectangle with round
    corners into four curves, an opacity into a graphics state, a faded node into one
    transparency group, the arrow of a connector into the marker's path turned along its last
    segment. Text uses Helvetica, one of the 14 fonts every PDF reader holds, centered with
    the widths of Adobe's font metrics. Anything else, an image or a character outside
    Windows-1252, is refused with a sentence that says to export SVG or PNG instead, never
    drawn wrong.

In Chrome 158 the last scene of the OSI Model exports as an SVG of 8,018 bytes in under a
millisecond, a PNG of 3,840 by 2,160 pixels in 132 milliseconds, and a PDF of 10,300 bytes in
2 milliseconds; Poppler and Ghostscript read the PDF
([the note](../verification/2026-12-12-scene-export.md)).

## The accessibility checks

The criteria of WCAG 2.2 that a machine can judge on the page are checked in every run of
`make check`, by `packages/player/test/accessibility.test.ts`, on each state of the page: the
start of a story, the end of a scene, exploring in the story's view and in another, a scene
that offers choices, the page without a plan, a message, and the invitation to drop.

| Criterion | What the check refuses |
|---|---|
| 1.3.1 Info and Relationships | Not exactly one first-level heading; a heading that skips a level; a navigation, a labeled section, a group or a toolbar without a name |
| 2.4.3 Focus Order | A `tabindex` above 0 |
| 2.4.6 Headings and Labels | An empty heading that is not a live region filled later |
| 3.1.1 Language of Page | A page of the player, of the offline file or of `serve` whose `<html>` does not give `lang="en"` |
| 4.1.2 Name, Role, Value | A control or a focusable element without an accessible name; a file input without its label; `aria-pressed` off a button or with a wrong value; a wrong `aria-current`; something focusable inside `aria-hidden`; an `id` used twice |
| 1.4.3 and 1.4.11, contrast | Checked apart: from the tokens of both themes by `theme.test.ts`, and on every text of the page and the canvas in Chrome by [the browser playthrough](#the-browser-playthrough) |

The checks are written in the test rather than taken from axe-core, the usual library,
because axe-core is under the Mozilla Public License 2.0, a weak copyleft license that the
project admits only after the license review
([decision record 9](decisions/0009-the-product-is-open-source-under-the-mit-license.md)).
They cover what the page of the player uses, not every rule of WCAG: a screen reader pass
and the usability sessions judge what a machine cannot, such as whether an announcement is
clear or a focus order makes sense.

## Where a plan comes from

The same player serves the development server, the pages of `serve` and the offline file.
Only where the plan comes from differs, and `main.ts` decides it once, at start:

```mermaid
flowchart TD
    start["main.ts starts"] --> embedded{"element lc-plan<br/>in the page?"}
    embedded -- "yes: offline file, serve" --> play["new Player(plan)"]
    embedded -- "no" --> drops["acceptDrops(document)"]
    drops --> address{"?plan= ?"}
    address -- "yes" --> fetch["fetch, same origin"] --> play
    address -- "no" --> empty["empty state:<br/>Open a plan"]
    empty -- "file chosen" --> play
    drops -- "file dropped,<br/>choosePlan" --> play
```

The diagram shows the order: a plan held by the page wins, and such a page takes no other,
because the offline file is one story and `serve` gives each document its own page. Any other
page listens for dropped files before it loads anything, so a plan can be dropped while the
address loads, on the empty state, on a message, or over a story that plays. A new plan
disposes the player before it builds the next one, and so does a message, so no clock or key
of an old story outlives it. Every source reads the plan in the browser; none sends it.

## Inside another page

With `?embed` in its address the page is a frame of another page
([Put a story in a page](../guide/player/put-a-story-in-a-page.md)). It is the same class
`Player` with the same parts: `build` makes them all, and puts fewer of them on the page. So
every function works the same, and nothing is drawn that has no room.

```mermaid
stateDiagram-v2
    [*] --> Waiting
    Waiting: Waiting (first scene at its end, the story at 0)
    Playing: The story
    Side: The side open (outline, or what is explored)
    Waiting --> Playing: Play, a scene, the slider
    Waiting --> Side: Outline, a click on a box
    Playing --> Side: Outline, a click on a box
    Side --> Waiting: Close, when the story never moved
    Side --> Playing: Close
```

The diagram shows the one state the whole player does not have. Four rules make it:

*   **A frame that waits shows a picture.** Most scenes start empty, and an empty box in a page
    of text reads as a picture that failed. The position is at the end of the first scene and
    `waiting` is true; the controls and the words say 0, and any change of the scene or the
    time ends the wait.
*   **The sizes are asked of the player's own box**, with container queries, so a frame, a
    column and a tile of the showroom follow the same rules.
*   **The side covers nothing it can stand beside.** From 640 pixels the stage shrinks and
    stays whole, so the box explored is in view; under that there is no room for both.
*   **The keys of the page around are its own.** The player listens on its root, not on the
    window, so two of them in one document do not both answer Space.

The page of `serve` sends `frame-ancestors 'none'` and cannot be framed: a page that could
frame it could trick a person into a click that saves a document. The offline file holds one
plan and reaches nothing, so any page may frame it.

## Playing a folder

`lonely-chart serve` puts the same player in front of a folder while its documents are
written. It is a thin layer of the command line: no state but the session's secret, and no
cache.

```mermaid
sequenceDiagram
    participant B as The browser
    participant S as lonely-chart serve
    participant F as The folder
    B->>S: GET /secret/play/osi/document.lcl
    S->>S: Host is 127.0.0.1 or localhost, secret matches
    S->>F: list the documents, read osi/document.lcl
    S->>S: compile, then fill the template of the offline file
    S-->>B: 200, the player with the plan
```

The diagram shows one request: the server checks it, finds the document among those the
folder holds, compiles it, and answers with the page of [the offline file](#the-offline-file).
Because the page is made for each request, a reload shows the file as saved, and a document
with an error gets the player with no plan and its source open on the errors. The policy of
this page adds `'wasm-unsafe-eval'` and `connect-src 'self'`, so its source reads and saves
the document through the server and loads the compiler from it, and the page holds neither
the text nor the secret.

## Editing a presentation

Every page that plays a story edits its source: the player of `serve` and an offline file
written without `--play-only` ([design 28](designs/28-edit-a-presentation.md)). The panel
`EditPanel` of `@lonely-chart/player` holds the text in CodeMirror, compiles it with the
compiler in WebAssembly, gives each plan to a new player at the position of the old one, and
saves through one of two storages.

```mermaid
sequenceDiagram
    participant P as The person
    participant E as EditPanel
    participant C as The compiler (WebAssembly)
    participant Pl as Player
    participant S as The storage
    P->>E: types
    E->>C: open(text, files, texts), 500 ms after the last key
    C-->>E: the plan, or diagnostics
    E->>Pl: new Player(plan), then resume(the old position)
    E->>S: save(text, last plan), 1 s later in serve, or on Save
    S-->>E: saved, a conflict, cancelled or failed
```

The diagram shows one edit: the panel compiles, the story moves to the new plan at the same
moment, and the storage writes. The two storages:

| Storage | Reads | Saves | Compiler |
|---|---|---|---|
| `servedStorage` | `GET /<secret>/api/documents/<path>`, the address found from the page's own location | `PUT` with `If-Match`; a `412` is held as a conflict | `/<secret>/studio/lcl_wasm.wasm`, and each asset set the document imports from `/<secret>/studio/sets/<folder>.json` |
| `fileStorage` | The element `lc-edit` | A new page: `ownTemplate` reads the template back from the page's markup, the script and style sheet whose SHA-256 its policy names and the notices, and `fillPage` fills it as `offline::page` does, with the same `sets`; then `showSaveFilePicker`, or a download | The element `lc-compiler`, decoded from base64 when **Edit** is first pressed, and the asset sets under `sets` in `lc-edit` |

The rules:

*   **The compiler holds no drawing of an asset set.** The panel asks the storage for the
    sets the document imports before it compiles it, and again when a compilation says a set
    has not arrived (`LCL-R063`), each set once. An offline file has only the sets its
    document imported when it was built, since it makes no request
    ([decision record 42](decisions/0042-asset-sets-reach-the-browser-as-bundles-loaded-on-demand.md)).
*   **A copy is built from strings, never from the DOM.** The page a story played in has
    changed; a copy rebuilt from the template is byte for byte what `build --html` writes
    for the same text, which `packages/player/test/edit.test.ts` checks, so a copy can be
    edited and saved again without drifting.
*   **The policy decides what each page can do.** Only the page of `serve` connects, to its
    own origin; an offline file compiles its module and makes no request. No page allows
    `'unsafe-eval'` or `'unsafe-inline'`: CodeMirror's rules go to an adopted style sheet,
    as in the studio.
*   **The last plan that compiled stays.** A text with errors never stops the story, and a
    copy of an offline file carries that plan with the text that does not compile yet.
*   **No secret and no text in the markup of `serve`.** The page reads them through the
    server, which checks each request as it checks the studio's. The rules of the server are in
[the commands](../reference/commands.md#serve) and its defenses in
[the threat model](threat-model.md).

## The showroom

The showroom is the third page of the player, beside the player of a story and the page of
timelines. It shows on one page everything the product can do, and the owner's rule is that
every creation or correction of what a person sees updates it
([the brief](../project/briefs/2026-12-11-the-owner-asks-for-a-showroom.md)). It adds no new
way of drawing: each tile is the runtime's frame drawn by the same renderer, and **Open**
hands the same timeline or plan to `TimelinePlayer` or `Player`.

```mermaid
flowchart LR
    golden["examples/golden/*/document.lcl.xml"] -- "lonely-chart build,<br/>when the page is built" --> stories["virtual:golden-stories"]
    gallery["the gallery"] --> page["the showroom<br/>(index.html)"]
    specimens["the specimens,<br/>one file per area"] --> page
    assets["libraries/assets/*/*.svg"] -- "import.meta.glob" --> page
    tokens["libraries/themes/*/tokens.json"] --> page
    controls["packages/design-system,<br/>its specimens"] -- "rendered to markup,<br/>when the page is built" --> page
    stories --> page
    page -- "Play: frames on its own clock" --> tile["a tile"]
    page -- "Open" --> players["TimelinePlayer or Player,<br/>in a dialog"]
    test["showroom.test.ts"] -. "refuses a name of the engine<br/>no specimen shows" .-> specimens
```

The diagram shows where each section comes from. Five of the six sources enter by
themselves: a golden presentation, an asset, a color token or a control of the design system
added to its folder appears without a change to the page. The controls are rendered to
static markup in Node, so the page shows them and loads no React
([the design system](design-system.md)). The specimens are the one part written by hand, and the
dashed arrow is what keeps them complete: the test reads the exports of the engine and
refuses one that no specimen names, so a new object or animation cannot be added without
its example.

A golden presentation shows the capabilities of the language by playing them, so its tile
also says which ones to look for: under its counts, a line such as "Uses groups, reveal,
spotlight, move, zoom, pan, states of a component, morph, checkpoints.", read from its plan
by `storyFeatures` (`packages/player/src/showroom/stories.ts`). A new action or key of the
language that a golden presentation uses appears in that line.

Three choices keep the page light. A tile records its timeline only when it comes within
one screen of the viewport, so opening the page does not record every timeline. The browser
calls back every tile that comes near in one task and recording is synchronous, so the page
puts those tiles in a queue that records one per task: the longest freeze is then one tile,
not a section ([the note](../verification/2026-12-11-the-offline-showroom.md)). Recording stays on the main thread,
because the measure of text and MathJax need the page. MathJax is
loaded once, when the first tile that typesets TeX comes near. A golden presentation is
compiled by the command line when the page is built, never in the page, so the page needs
neither the compiler's module nor a server route.

The showroom is the root of the development server, and `pnpm showroom` writes it into one
offline file, `showroom.html`, as the offline file of a story holds its player. The build puts
MathJax and its fonts in the one script and every asset in a data address, so the file
fetches nothing; its policy lets in only its own script and style sheet, by their hashes,
style attributes and data pictures. The cost is its size, about 11 MiB, nearly all MathJax.

## The rules

*   **The runtime is pure.** It has no clock, no DOM and no randomness, so the frame at a
    position can be computed in a test without a browser, and the tests of
    `packages/visual-runtime` do exactly that.
*   **Exploring never moves the story.** It stops the clock and keeps the position, and
    every control of the story returns to the story before it acts, so no control acts on a
    position the viewer cannot see.
*   **There is one clock, in the player.** Each animation frame moves the time by what
    elapsed since the last one, times the speed, forward or backward. Forward, at the end of
    a scene the clock goes on to the next scene, and it stops where the viewer must decide:
    a choice, or the end of the story. Backward, at the start of a scene it takes the scene
    off the path and goes on from the end of the one before, and it stops at the start of
    the story. Speed and direction belong to the clock only: the runtime is asked for the
    same positions, so a story played backward or at 2× passes through the frames it shows
    forward at 1×.
*   **Text is text.** Every title and label reaches the page through `textContent`, never as
    markup, so a label written as `<img src=x onerror=...>` is drawn as those characters
    ([the threat model](threat-model.md)). The page has a content security policy that allows
    only its own scripts and connections; the policy of the offline file allows no
    connection at all, and images only at the `blob:` addresses the page makes to draw a PNG.
*   **The page reads only tokens.** The colors, the fonts and the strokes come from the
    tokens of the light or the dark theme of `libraries/themes/`, through `themeFromTokens`
    for the canvas and CSS variables for the page, so a theme changes no code.
*   **Two texts are never read on top of each other.** When a label changes, the old text
    fades out over the first half of the change and the new one in over the second.
*   **The canvas is described in words.** The outline lists what is shown and what the scene
    did, and a screen reader announces the title of each new scene. On the canvas, the arrow
    keys reach each object, and a status line says its name and its state
    ([the canvas by keyboard](#the-canvas-by-keyboard)).
*   **A record of evidence is text, and its link is built, never copied.** The player writes
    each text of a record with `textContent`, and makes a link only from the parts of a
    repository's address that it checked, for a host it knows, each part of the path
    percent-encoded, opened with `rel="noopener noreferrer"`; a record cannot carry markup
    or an address of its own choosing onto the page.

## What it is not

*   **Not a theme switcher.** The page follows the system's appearance and has no control of
    its own to choose a theme; a theme a document imports is not applied.
*   **Not the studio.** The player edits the text of its document and nothing else: no
    canvas, inspector or storyboard, and no history shared with them. Those are the
    studio's ([the shell of the studio](studio.md)).
*   **Not two engines.** The runtime plays the plans of lonely-chart, whose steps are the
    actions of the language, and records timelines of objects and animations written as
    programs, after Manim. Both give one type of frame, drawn by one renderer and played by
    one clock ([the animation engine](animation-engine.md),
    [decision record 13](decisions/0013-one-engine-records-timelines-after-manim-in-the-runtime.md)).
*   **Not a renderer of files on a server.** A frame exports in the browser, from the player.
    The command line draws no picture, and a handout of every scene of a story is not built.
*   **Not the compiler.** The player reads a plan that the command line wrote. It loads the
    compiler, through `@lonely-chart/compiler`
    ([the compiler](compiler.md#how-it-runs-in-the-browser)), only when the person presses
    **Edit**: a viewer who only plays never loads it.

## Related pages

*   [Play a story](../guide/player/play-a-story.md): the player in use.
*   [Share a story as one file](../guide/player/share-a-story-as-one-file.md): the offline
    file in use.
*   [Edit a presentation](../guide/player/edit-a-presentation.md): the source beside the
    stage in use.
*   [The player](../reference/player.md): every control, key, message and function.
*   [The plan](../reference/plan.md): what the runtime reads.
*   [The animation engine](animation-engine.md): the timelines the runtime also records.
*   [The compiler](compiler.md#what-the-lowering-gives-the-player): how the plan's times and
    reduced forms are computed.
*   [Design 2](designs/02-the-studio-and-the-player.md): the player as specified.

## History

| Date | What changed |
|---|---|
| 2026-12-16 | "Inside another page": the state that waits, the side, and why the keys and the sizes are those of the player's box ([the note](../verification/2026-12-16-the-player-inside-a-page.md)). |
| 2026-12-15 | "The line between two boxes": how a line and a box are drawn by hand ([design 14](designs/14-the-drawn-look.md)). |
| 2026-12-14 | Hooks opened by hand: the exploration's callout and dives, the motion on the player's own clock, the marks and the breadcrumb as a layer of the player, and the sheet of a small stage (design 30, build step 5). |
| 2026-12-13 | "The line between two boxes": the outline of each shape, the elbow from the facing sides, the gap before the end, `line`, `head` and `tail` of a canvas, and the ghosts of a frame for the editor ([the note](../verification/2026-12-13-usability-of-the-canvas.md)). |
| 2026-12-13 | The offline file carries the pictures of captures in a sixth marker, `lc-pictures` ([decision record 48](decisions/0048-explore-captures-the-running-application-with-a-headless-chromium-in-the-sandbox.md)). |
| 2026-12-13 | The pictures of hooks: the element `lc-images`, its marker, `img-src data:`, the player's second reading of each picture's first bytes, and the image mark of a callout (design 30, build step 4b). |
| 2026-12-13 | Hooks: the callout, the dives of the state, the frame of a dive or a rise, and the marks of a story ([design 30](designs/30-drawings-with-hooks.md), build step 4a). |
| 2026-12-13 | The parts of a BPMN view, in the notation of BPMN ([design 30](designs/30-drawings-with-hooks.md)). |
| 2026-12-13 | The parts of an Excalidraw view, with Excalidraw's corners ([design 30](designs/30-drawings-with-hooks.md)). |
| 2026-12-13 | The parts of a Draw.io view: the store, the text, the titled frame, Draw.io's rounding, wrapped labels, dotted lines, tips at both ends and labels where the drawing puts them ([design 30](designs/30-drawings-with-hooks.md)). |
| 2026-12-12 | The storages give the editor the asset sets a document imports, which the compiler no longer holds ([decision record 42](decisions/0042-asset-sets-reach-the-browser-as-bundles-loaded-on-demand.md)). |
| 2026-12-12 | The golden presentations are written in XML, `document.lcl.xml` ([decision record 39](decisions/0039-xml-is-the-primary-syntax-of-lcl-and-its-xsd-the-normative-contract.md)). |
| 2026-12-12 | Editing a presentation: the five markers of the template, the policy of each kind of page, the panel and its two storages, and the player loading the compiler on **Edit** ([design 28](designs/28-edit-a-presentation.md)). |
| 2026-12-12 | The slide show: its layer over the player, its interface, and the rules of its clock, canvas and screen ([the note](../verification/2026-12-12-the-slide-show.md)). |
| 2026-12-12 | Signals and bindings: a `set` moves a signal and a bound value follows it at every frame. |
| 2026-12-12 | The panel of exploring lists the evidence of an entity, with the diagram of how a link is made and the rule that a record is text ([design 26](designs/26-from-a-repository-to-a-story.md), Build step 4). |
| 2026-12-12 | The shapes, lines, tips and lifelines of a Mermaid view, and its backdrop ([design 23](designs/23-mermaid-views.md)). |
| 2026-12-12 | Only the studio compiles a document in the browser ([the shell of the studio](studio.md)). |
| 2026-12-12 | Exporting a frame: one SVG drawn by the renderer, a PNG drawn from it at a `blob:` address, and a PDF written by hand from its elements ([design 22](designs/22-scene-export.md)). |
| 2026-12-12 | The showroom shows the controls of the studio, rendered from the design system when it is built ([the design system](design-system.md)). |
| 2026-12-12 | A connector follows its route while its boxes stay, and its label sits halfway along it ([the note](../verification/2026-12-12-connector-routing.md)). |
| 2026-12-12 | A box without `at` stands at the place automatic layout wrote into the plan ([decision record 14](decisions/0014-automatic-layout-runs-in-the-compiler.md)). |
| 2026-12-11 | A spotlight dims the shape and turns the label to the muted color, so every label passes the contrast check, which no longer leaves dimmed labels out; the outline reads a group as its members in the list of its action ([the note](../verification/2026-12-11-the-spotlight-keeps-its-labels-readable.md)). |
| 2026-12-11 | Groups and pan: an action on a group acts on its members, a group draws its frame, a zoom and a pan go to where their targets are when they end and keep inside the view, and the showroom lists what each golden presentation uses ([design 6](designs/06-groups-and-pan.md)). |
| 2026-12-11 | The browser playthrough gives each test 60 seconds, so a busy machine no longer cuts it short. |
| 2026-12-11 | The showroom records the tiles that come near one per task. |
| 2026-12-11 | The showroom is the root of the development server and one offline file. |
| 2026-12-11 | The showroom: where its sections come from, and what keeps its specimens complete ([the brief](../project/briefs/2026-12-11-the-owner-asks-for-a-showroom.md)). |
| 2026-12-11 | The runtime also records timelines of the animation engine: a frame carries marks beside its nodes, the renderer draws them and resolves their paints, and the themes have 25 tokens with the categorical palette. The sentence "not a general animation library" is replaced ([decision record 13](decisions/0013-one-engine-records-timelines-after-manim-in-the-runtime.md)). |
| 2026-12-11 | The browser playthrough: the offline file of the OSI Model played to its end and back in Google Chrome, with its policy, its labels and its contrast measured there ([the note](../verification/2026-12-11-the-browser-playthrough.md)). |
| 2026-12-11 | The accessibility checks: the criteria of WCAG 2.2 judged on every state of the page, and why they are written in the test ([the note](../verification/2026-12-11-the-accessibility-checks.md)). |
| 2026-12-11 | The golden playthrough: the frames at every checkpoint kept in a file, and the player played to the end and back against a player that jumps ([the note](../verification/2026-12-11-the-golden-playthrough.md)). |
| 2026-12-11 | Exploring: the position kept apart from the exploration, the state diagram, the frame on return checked by a test, and the rule that exploring never moves the story ([the note](../verification/2026-12-11-exploring.md)). |
| 2026-12-11 | Where a plan comes from: the page's own plan, then `?plan=`, **Open a plan** or a dropped file ([the note](../verification/2026-12-11-a-plan-dropped-on-the-page.md)). |
| 2026-12-11 | The canvas by keyboard: the runtime gives the objects and the nearest one, the player keeps the cursor, the renderer rings it ([the note](../verification/2026-12-11-the-canvas-by-keyboard.md)). |
| 2026-12-11 | The dark theme: the page follows `prefers-color-scheme` and redraws the same frame when it changes ([the note](../verification/2026-12-11-the-dark-theme.md)). |
| 2026-12-11 | The page says that the compiler runs in a browser and that the player does not load it. |
| 2026-12-11 | `serve` plays a folder with the page of the offline file ([the note](../verification/2026-12-11-serve.md)). |
| 2026-12-11 | The clock runs at a speed and backward ([the note](../verification/2026-12-11-speed-and-reverse.md)). |
| 2026-12-11 | The offline file: the template, how the command line fills it, and its policy ([decision record 11](decisions/0011-the-command-line-carries-the-player-as-a-generated-page.md); [the note](../verification/2026-12-11-the-offline-file-plays-without-a-network.md)). |
| 2026-12-11 | First written, with the player of milestone 1 ([the note](../verification/2026-12-11-the-player-plays-the-osi-model.md)). |
