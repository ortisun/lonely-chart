---
title: "Build a plan"
type: guide
area: language
date: 2026-12-11
summary: "Compile a document into its plan with lonely-chart build, read the JSON it writes, and know when no plan is written."
---

# Build a plan

`lonely-chart build` compiles a document of LCL and writes its plan: the JSON that the
player plays, with every view, every step of every scene, and every time in milliseconds.
This page builds the plan of a short story, reads what the command wrote, and shows what
happens when the document has an error. [Play a story](../player/play-a-story.md) opens
the plan in the player.

## What it does

The command runs every pass of [the compiler](../../architecture/compiler.md) on each
document, as [`validate`](check-a-document.md) does, and prints the same diagnostics. When a
document has no error, its plan is written beside it: the plan of `document.lcl` is
`document.plan.json`. The plan holds what the document leaves out, such as the duration of
an action that names none, so the player never has to choose
([decision record 10](../../architecture/decisions/0010-the-compiled-plan-is-versioned-json-generated-from-the-rust-types.md)).

```mermaid
flowchart LR
    doc["document.lcl"] --> passes["every pass<br/>of the compiler"]
    passes -- "an error" --> report["diagnostics,<br/>no plan, status 1"]
    passes -- "no error" --> plan["document.plan.json"]
    plan --> player["the player"]
```

## Build the plan of a story

This story reveals a payment request, moves it toward the validation, and draws attention
to the validation:

```yaml
lcl: 1.0
document:
  id: payment
  title: How a payment is checked

model:
  entities:
    - {id: request, title: Payment request}
    - {id: validation, title: Validation}

views:
  - id: flow
    kind: canvas
    size: [1920, 1080]
    appearances:
      - {entity: request, shape: rectangle, at: [200, 480], size: [360, 120], text: Request}
      - {entity: validation, shape: rectangle, at: [1200, 480], size: [360, 120], text: Validation}

stories:
  - id: main
    scenes:
      - id: arrive
        title: The request arrives
        view: flow
        actions:
          - reveal: [request, validation]
          - move: {target: request, to: [700, 480], duration: 1.2s}
          - spotlight: validation
```

Build it:

```bash
lonely-chart build payment
```

```text
Wrote `payment/document.plan.json`.
Checked 1 file: no problems. Built 1 plan.
```

The status is 0.

## Read the plan

The plan starts with the version of its form, then the document and its model (the entities,
relations and components), then the views, then the stories. This is the scene of the story,
from the file the command wrote:

```json
{
  "id": "arrive",
  "title": "The request arrives",
  "view": "flow",
  "durationMs": 2200,
  "steps": [
    {"startMs": 0, "durationMs": 500, "easing": "ease-out", "action": "reveal", "targets": ["request", "validation"], "source": "stories/main/scenes/arrive/actions/#1"},
    {"startMs": 500, "durationMs": 1200, "easing": "ease-in-out", "action": "move", "targets": ["request"], "to": [700, 480], "source": "stories/main/scenes/arrive/actions/#2"},
    {"startMs": 1700, "durationMs": 500, "easing": "ease-in-out", "action": "spotlight", "targets": ["validation"], "source": "stories/main/scenes/arrive/actions/#3"}
  ],
  "checkpoints": [],
  "next": [],
  "choices": [],
  "fromCheckpoint": null
}
```

The file is indented with two spaces and one value a line; the steps are shown here on one
line each to fit the page. Read it this way:

| In the plan | Where it comes from |
|---|---|
| `"plan": 0` at the top | The version of the form. It is 0 while the form may still change |
| `"title": "The request arrives"` | The scene's title, as written. A scene without one has `null`, and the player names it after its identifier |
| `"view": "flow"` | The scene names its view |
| The reveal lasts `500` ms, with `ease-out` | The document names no duration and no easing: 500 ms is the default, and what enters eases out |
| The move starts at `500` | Actions run one after another: the move starts when the reveal ends |
| The move lasts `1200` ms | `duration: 1.2s`, in milliseconds |
| `"durationMs": 2200` for the scene | The end of its last step |
| `"source": "stories/main/scenes/arrive/actions/#2"` | The action of the text that wrote the step, as a transaction names it: the second item of the scene's `actions`. The studio uses it to find what to change |
| `"at": [200, 480]` in the appearance | The point as numbers, not as the text `[200, 480]` |

[The plan](../../reference/plan.md) lists every key of the file.

## Group appearances and follow them with the camera

A group lets a scene take several appearances as one, and `pan` lets the camera follow
something at the scale it has. In this version of the payment story, the validation and the
fraud check sit in one framed group, `checks`; the camera comes close to the request and
follows it while it moves:

```yaml
lcl: 1.0
document:
  id: payment
  title: How a payment is checked

model:
  entities:
    - {id: request, title: Payment request}
    - {id: validation, title: Validation}
    - {id: fraud, title: Fraud check}

views:
  - id: flow
    kind: canvas
    size: [1920, 1080]
    appearances:
      - {entity: request, shape: rectangle, at: [200, 480], size: [360, 120], text: Request}
      - {entity: validation, shape: rectangle, at: [1200, 380], size: [360, 120], text: Validation}
      - {entity: fraud, shape: rectangle, at: [1200, 580], size: [360, 120], text: Fraud check}
      - {id: checks, members: [validation, fraud], shape: rectangle}

stories:
  - id: main
    scenes:
      - id: arrive
        view: flow
        actions:
          - reveal: [request, checks]
          - zoom: {target: request}
          - together:
              - move: {target: request, to: [700, 480], duration: 1.2s, easing: linear}
              - pan: {target: request, duration: 1.2s, easing: linear}
          - zoom: {}
          - spotlight: checks
```

1.  **Make the group.** An appearance with `members` is a group: it names appearances of the
    same view, by their `id`, entity or relation, and may name another group. It has an `id`
    and takes its place and size from its members, unless it writes its own, which makes it a
    container ([below](#hold-boxes-in-a-container)).
2.  **Give it a frame, or not.** `shape: rectangle` draws a line around the members, 20 units
    away from them, in the stroke of a connector unless `stroke`, `stroke-width` or `fill`
    say otherwise. Without `shape`, the group is not drawn and only groups.
3.  **Act on the group.** `reveal: checks` shows the frame and both checks; `spotlight:
    checks` lights both. Every action takes a group as its members, and `move` of a group
    takes the top-left corner of the members to `to`, each member keeping its place.
4.  **Zoom, then pan.** `zoom` brings the camera close to the request. `pan` keeps that
    scale and moves the camera so the request stays in its middle. With the same duration
    and easing as the move, the camera follows the request exactly, since both end where
    the request is when they end. `zoom: {}` shows the whole view again.

Build it:

```bash
lonely-chart build payment
```

```text
Wrote `payment/document.plan.json`.
Checked 1 file: no problems. Built 1 plan.
```

In the plan, the group is an appearance with `members`, and the move and the pan start
together:

```json
{"name": "checks", "entity": null, "relation": null, "members": ["validation", "fraud"], "properties": {"shape": "rectangle"}}
{"startMs": 1000, "durationMs": 1200, "easing": "linear", "action": "move", "targets": ["request"], "to": [700, 480], "source": "stories/main/scenes/arrive/actions/#3/together/#1"}
{"startMs": 1000, "durationMs": 1200, "easing": "linear", "action": "pan", "targets": ["request"], "source": "stories/main/scenes/arrive/actions/#3/together/#2"}
```

What the compiler refuses, and what it warns about:

| You write | The compiler says |
|---|---|
| `from`, `to`, `rotate` or another key of a line or a box that a group does not take, `shape: ellipse`, or `at` without `size` | [`LCL-S013`](../../reference/diagnostics.md#lcl-s013-a-group-has-a-key-that-a-group-may-not-have) |
| A member that the view of the group does not show | [`LCL-R007`](../../reference/diagnostics.md#lcl-r007-a-group-holds-what-its-view-does-not-show) |
| Two groups that hold each other | [`LCL-V004`](../../reference/diagnostics.md#lcl-v004-a-group-holds-itself) |
| The same member twice in one group | [`LCL-V005`](../../reference/diagnostics.md#lcl-v005-a-group-lists-a-member-twice) |
| A `pan` right after a transition, before any zoom | The warning [`LCL-L002`](../../reference/diagnostics.md#lcl-l002-a-pan-has-no-camera-to-move): the camera shows the whole view, so the pan does nothing |

The OSI Model of `examples/golden/` frames each host's stack as a group, and follows the
bits across the cable with a pan.

## Hold boxes in a container

A container is a group that writes its own place and size: a box drawn where it is written,
with its title at its top left, that holds the boxes inside it, as a swimlane of a BPMN
modeler or a frame of Excalidraw holds its shapes. A lane is a container inside another one.
Fixture 127 draws a company with two lanes, the shop and the warehouse, and a legend locked
under them:

```xml
<appearance id="legend" shape="rectangle" at="120, 900" size="560, 100" text="Each lane is one team." fill="pale-yellow" locked="true"/>
<appearance id="company" members="shop warehouse" shape="rectangle" at="120, 120" size="1680, 720" text="The company" stroke="muted"/>
<appearance id="shop" members="order pay" shape="rectangle" at="160, 180" size="1600, 300" text="The shop"/>
<appearance id="warehouse" members="pick ship" shape="rectangle" at="160, 500" size="1600, 300" text="The warehouse"/>
<appearance entity="order" shape="rectangle" at="360, 280" size="280, 100"/>
```

1.  **Write its place, its size and its title.** `at` and `size` go together: the frame
    stands there whatever its members do, and `text` is its title. A group without them is
    still the frame of design 6, 20 units around its members.
2.  **List what it holds.** `members` names the boxes and the lanes inside it, as for any
    group. A container may hold nothing yet, `members=""`, as a new lane does.
3.  **Act on it as one.** `reveal: company` shows the company, both lanes and the four steps;
    `move` of a lane takes its frame and its members together, each keeping its place in it.
4.  **Lock what the studio should not pick up.** `locked="true"`, on any appearance of a
    canvas view, makes the studio pass it by: a click, a drag over an area and Tab leave it,
    until the right button on it unlocks it. The player ignores the key.

Build it:

```bash
lonely-chart build company
```

```text
Wrote `company/document.plan.json`.
Checked 1 file: no problems. Built 1 plan.
```

From that run on 2026-12-15, the plan keeps the container's place, size and title with its
members, and the lock as the word `true`, since a property of the plan holds no Boolean:

```json
{"name": "shop", "entity": null, "relation": null, "members": ["order", "pay"], "properties": {"shape": "rectangle", "at": [160, 180], "size": [1600, 300], "text": "The shop"}}
{"name": "legend", "entity": null, "relation": null, "properties": {"shape": "rectangle", "at": [120, 900], "size": [560, 100], "text": "Each lane is one team.", "fill": "pale-yellow", "locked": "true"}}
```

![The studio at the start of the scene in the light theme: the company, a large frame titled The company, holds two lanes, The shop with Take the order and Take the payment, and The warehouse with Pick the items and Ship the parcel, joined by arrows; under the company, a pale yellow legend says Each lane is one team.](../../assets/studio/structure-containers.jpg)

A container with `at` and no `size` is refused, with what to do, from fixture 148; the XSD
accepts it, since the two keys are each optional:

```text
error[LCL-S013]: A container takes its place and its size together, so a group with `at` needs `size` too. Give it `size`, or remove `at` to take its bounds from its members.
  --> nosize/document.lcl.xml:30:74
   |
30 |         <appearance id="warehouse" members="pick ship" shape="rectangle" at="160, 500" text="The warehouse"/>
   |                                                                          ^^
```

In the studio, the tool Frame draws a container, a box dropped in it joins it, Add a lane
puts a lane under one, and Ctrl Shift L locks what is selected
([Hold boxes in a container](../studio/select-and-move-on-the-canvas.md#hold-boxes-in-a-container)).
The choices are in [design 11](../../architecture/designs/11-structure-on-the-canvas.md).

## Let the compiler lay out a view

A box of a canvas view that writes no `at` is placed by the compiler: it arranges the boxes
in layers along their relations, with few crossings, and writes each place into the plan
([design 8](../../architecture/designs/08-automatic-layout.md)). In this version of the
payment story no box writes `at`, and `layout: right` asks for the relations to run from left
to right:

```yaml
lcl: 1.0
document:
  id: payment
  title: How a payment is checked

model:
  entities:
    - {id: request, title: Payment request}
    - {id: validation, title: Validation}
    - {id: fraud, title: Fraud check}
    - {id: ledger, title: Ledger}
  relations:
    - {id: validates, from: request, to: validation}
    - {id: screens, from: request, to: fraud}
    - {id: records, from: validation, to: ledger}
    - {id: clears, from: fraud, to: ledger}

views:
  - id: flow
    kind: canvas
    size: [1920, 1080]
    layout: right
    appearances:
      - {entity: request, shape: rectangle, text: Request}
      - {entity: validation, shape: rectangle, text: Validation}
      - {entity: fraud, shape: rectangle, text: Fraud check}
      - {entity: ledger, shape: rectangle, text: Ledger}
      - {relation: validates}
      - {relation: screens}
      - {relation: records}
      - {relation: clears}

stories:
  - id: main
    scenes:
      - id: arrive
        title: The request arrives
        view: flow
        actions:
          - reveal: request
          - reveal: [validates, screens, validation, fraud]
      - id: settle
        title: The payment is recorded
        actions:
          - reveal: [records, clears, ledger]
```

Build it:

```bash
lonely-chart build payment
```

```text
Wrote `payment/document.plan.json`.
Checked 1 file: no problems. Built 1 plan.
```

Each box gains `placed`, its top-left corner and its size, beside the `properties` the
document wrote. The request stands first, the validation and the fraud check share the next
layer, one above the other, and the ledger closes the row; the drawing is centered in the
view of 1920 by 1080:

| Box | `placed.at` | `placed.size` |
|---|---|---|
| `request` | `[580, 500]` | `[200, 80]` |
| `validation` | `[860, 440]` | `[200, 80]` |
| `fraud` | `[860, 560]` | `[200, 80]` |
| `ledger` | `[1140, 500]` | `[200, 80]` |

The first appearance of the plan:

```json
{
  "name": "request",
  "entity": "request",
  "relation": null,
  "properties": {
    "shape": "rectangle",
    "text": "Request"
  },
  "placed": {
    "at": [580, 500],
    "size": [200, 80]
  }
}
```

What decides the places:

*   **The direction.** `layout` takes `down`, the default, `right`, `up` or `left`, and
    belongs to a canvas view only: on a Mermaid or an image view it is the error
    [`LCL-S016`](../../reference/diagnostics.md#lcl-s016-a-view-that-is-not-a-canvas-asks-for-a-layout).
*   **The size.** A box keeps its own `size`, otherwise it is 200 by 80.
*   **A box that writes `at`** keeps it and moves no other box: give a box `at` and the
    others stay where they were. The layout does not avoid it, so check that it meets no
    laid-out box.
*   **A loop** is drawn in the direction of the layout from the box written first, and its
    arrows keep their way.
*   **Boxes no relation links** stand side by side, in the order of their first box.
*   **The same document** gives the same places on every build, natively and in the
    browser.
*   **Past 500 boxes** in one view, the boxes go on a grid in the order written, with the
    warning
    [`LCL-L004`](../../reference/diagnostics.md#lcl-l004-a-view-has-too-many-boxes-to-lay-out-as-a-graph).

Each connector between two laid-out boxes gains `route`, the points of an orthogonal line
the player draws. `validates` leaves the request from a port a third of the way down its
right side, turns in the middle of the gap, and enters the validation halfway down its left
side:

```json
{
  "name": "validates",
  "entity": null,
  "relation": "validates",
  "properties": {},
  "route": [[780, 526], [820, 526], [820, 480], [860, 480]]
}
```

What decides the routes:

*   **The ports.** The edges that leave one side of a box are spread evenly along it, in the
    order of where they go, and so are the edges that enter it. An edge between adjacent
    layers runs straight when one of its ends has no other edge on that side.
*   **The turns** fall in the gaps between layers, and two turns in one gap whose spans
    overlap take separate tracks.
*   **A long edge** passes beside the boxes of the layers it crosses, never through them, and
    an edge that closes a loop keeps its arrow pointing the way the relation goes.
*   **A box that moves.** After a `move`, its connectors run from edge to edge, as they do
    between boxes placed by hand, and the others keep their routes.
*   **A box with `at`.** A connector that reaches it runs from edge to edge.

## Color an appearance

`stroke` and `fill` of an appearance, a group's frame included, take a color in one of two
forms:

*   **A word of the theme**, drawn in the color of the theme the player shows, so it changes
    with the light and the dark theme: `foreground`, `background`, `muted`, `accent`, and the
    categorical palette `blue`, `orange`, `teal`, `vermilion`, `purple`, `sky`, `yellow` and
    `gray`, and four more shades of each color of the palette, the row of five shades that
    the color picker of the studio offers, from the lightest to the strongest:

    | Shade | Word | What it is for |
    |---|---|---|
    | 1 | `faint-blue` | A quiet fill: the theme's text keeps 4.5:1 on it |
    | 2 | `pale-blue` | The fill of a box, as the backgrounds of Excalidraw: the text keeps 4.5:1 on it |
    | 3 | `soft-blue` | A stronger fill, halfway to the hue: the text still keeps 4.5:1 on it |
    | 4 | `blue` | A line or a stroke: 3:1 or more on the canvas |
    | 5 | `deep-blue` | A line that stands out from the canvas more than the hue |

    The same prefixes go before `orange`, `teal`, `vermilion`, `purple`, `sky`, `yellow` and
    `gray`. Each shade has its own value in each theme, so `deep-blue` is darker than `blue`
    on the light canvas and lighter on the dark one. The showroom's theme section shows each
    word beside its token and its value.
*   **A quoted hexadecimal color**, such as `"#E8F1FD"`, drawn as written in both themes. It
    is quoted, because after a space `#` starts a comment (`LCL-S012`).

Leave the key out to take the theme's color for a node. The `stroke` of a `text` shape colors
its words, as the stroke of a text does in Excalidraw. A view's `background` takes the same
words. A word that is not one of the
44 is an error, because the browser would draw nothing for it. This document writes
`grey` for the second box:

```yaml
    appearances:
      - {entity: request, shape: rectangle, at: [460, 490], size: [300, 100], stroke: accent}
      - {entity: response, shape: rectangle, at: [1160, 490], size: [300, 100], stroke: grey, fill: "#E8F1FD"}
```

```bash
lonely-chart build colors
```

```text
error[LCL-S014]: `stroke` takes a color, and `grey` is not a color of the theme. Write a quoted hexadecimal color such as `"#6B7280"`, one of `foreground`, `background`, `muted`, `accent`, `blue`, `orange`, `teal`, `vermilion`, `purple`, `sky`, `yellow`, `gray`, or a shade of a color of the palette, `faint-`, `pale-`, `soft-` or `deep-` before it, such as `pale-blue`.
  --> colors/document.lcl:18:89
   |
18 |       - {entity: response, shape: rectangle, at: [1160, 490], size: [300, 100], stroke: grey, fill: "#E8F1FD"}
   |                                                                                         ^^^^

Checked 1 file: 1 error, 0 warnings, 0 info. Built 0 plans; 1 document with an error has no plan.
```

Write `gray`, and the plan is written. It keeps each color as the document wrote it,
`stroke: "accent"` and `fill: "#E8F1FD"`, and the player resolves the word in its theme
([the reference of the plan](../../reference/plan.md)).

## Draw the line and the ends of a connector

A connector of a canvas view, and a `line` shape, take the keys that say how they are
drawn, as the style of an arrow does in draw.io or Excalidraw:

| Key | Values | When absent |
|---|---|---|
| `connector` | `straight`; `elbow`, which turns at right angles; `curved`, which rounds the turns of the elbow into one smooth curve | `straight` |
| `line` | `solid`, `dashed`, `dotted` | `solid` |
| `head` | what the end, at the relation's `to`, is drawn with: `arrow`, `open`, `triangle`, `triangle-outline`, `bar`, `circle`, `circle-outline`, `diamond`, `diamond-outline`, `crowfoot-one`, `crowfoot-many`, `crowfoot-one-or-many`, `cross` or `none` | `arrow` for a connector, `none` for a line |
| `tail` | the same words, for the start | `none` |

A tip takes the color of its line; an outlined tip is filled with the canvas. The three
crow's feet say how many, as in a diagram of entities and relations: exactly one, many,
or one or many. A box takes `line` too, dashed or dotted, and a `font-size` in scene units for
its words, which a text keeps as it grows.

A dashed line often says "later" or "maybe", a dotted one "reads" or "depends on", and an
arrow at both ends a talk both ways. Say it with a label too, since a line style alone is
not read by everyone. This document, fixture 117, draws a request, a read both ways and a
write that happens later, and a dashed rule with a cross at its end:

```xml
<appearance relation="asks" connector="straight"/>
<appearance relation="reads" connector="straight" line="dotted" head="arrow" tail="arrow"/>
<appearance relation="writes" connector="elbow" line="dashed" head="open"/>
<appearance id="note" shape="line" from="200, 900" to="1720, 900" line="dashed" head="cross" tail="none"/>
```

```bash
lonely-chart build lines
```

```text
Wrote `lines/document.plan.json`.
Checked 1 file: no problems. Built 1 plan.
```

The plan keeps each key as written in the appearance's `properties`, and only when written:
`asks` holds `{"connector": "straight"}`, `reads`
`{"connector": "straight", "line": "dotted", "head": "arrow", "tail": "arrow"}`. The player
draws them so:

![The player at the end of the scene in the light theme: Client asks Server with a solid arrow, Server reads Cache with a dotted line and an arrow at each end, Server writes later to Log with a dashed elbow and an open arrowhead, and a dashed rule with a cross at its right end under them](../../assets/language/connector-line-and-ends-light.jpg)

Fixture 120 styles a box, an ellipse, a curved connector and a text with these keys and the
pale fills:

```xml
<appearance id="zone" shape="rectangle" at="120, 120" size="1680, 840" text="Planned" text-align="left" vertical-align="top" font-size="24" stroke="gray" line="dashed"/>
<appearance entity="queue" shape="rectangle" at="320, 420" size="480, 240" fill="pale-blue" stroke="blue" stroke-width="4"/>
<appearance entity="worker" shape="ellipse" at="1120, 420" size="480, 240" font-size="48" fill="pale-orange" stroke="orange" line="dotted"/>
<appearance relation="queue-to-worker" stroke="blue" connector="curved" line="dashed" head="triangle-outline" tail="circle"/>
<appearance id="title" shape="text" at="320, 780" size="1280, 120" text="Colors, lines and sizes from the style panel" font-size="56"/>
```

```bash
lonely-chart build style
```

```text
Wrote `style/document.plan.json`.
Checked 1 file: no problems. Built 1 plan.
```

From that run on 2026-12-14, the plan keeps `queue-to-worker` as
`{"stroke": "blue", "connector": "curved", "line": "dashed", "head": "triangle-outline", "tail": "circle"}`
and `worker` with `"font-size": 48`. The two boxes stand level, so the curve has no turn to
round and is drawn straight. The player draws them so:

![The player at the end of the scene in the light theme: a dashed gray area titled Planned in small words at its top left, Queue in pale blue with a thick blue border, Worker in a pale orange ellipse with a dotted border and larger words, a dashed blue connector from a filled circle at Queue to an outlined triangle at Worker, and the title in large words under them](../../assets/language/style-of-a-box-light.jpg)

In the studio, the style panel offers these keys for what is selected
([Style what is selected](../studio/select-and-move-on-the-canvas.md#style-what-is-selected)). A drawing
of an asset is a box, so it takes none of them (`LCL-S017`). A link of a Mermaid view takes
its line and its ends from its file.

## Draw a decision and a line by hand

A box takes the shape `diamond`, which a flowchart and BPMN use for a decision, beside
`rectangle`, `ellipse` and `text`. A `line` takes `points` instead of `from` and `to` when it
was drawn by hand, as the tool Draw of the studio writes it: each point is `x,y` from the
line's `at`, the points separated by spaces, as SVG writes the points of a polyline. In YAML
they are pairs: `points: [[240, 0], [364, 19], ...]`. Two points or more, of two numbers each.

Fixture 121 draws an order that leads to a decision, and a line by hand around the decision:

```xml
<appearance entity="paid" shape="diamond" at="1040, 380" size="400, 280" fill="pale-yellow"/>
<appearance relation="order-to-paid" connector="elbow"/>
<appearance id="circled" shape="line" at="1000, 340" points="240,0 364,19 441,93 480,180 455,273 356,330 240,360 116,341 40,267 0,180 25,87 124,30 273,1" stroke="vermilion" stroke-width="4"/>
```

```bash
lonely-chart build decision
```

```text
Wrote `decision/document.plan.json`.
Checked 1 file: no problems. Built 1 plan.
```

From that run on 2026-12-14, the plan keeps `paid` as
`{"shape": "diamond", "at": [1040, 380], "size": [400, 280], "fill": "pale-yellow"}`, and
`circled` with its `points` as pairs of numbers, `[[240, 0], [364, 19], ...]`, from its `at`.
The player draws the line through `at` plus each point, its box the box around them, and the
elbow stops at the left corner of the diamond:

![The player at the end of the scene in the light theme: Order in a white box with an arrow to a pale yellow diamond named Paid?, and a vermilion line drawn by hand around the diamond](../../assets/language/diamond-and-a-line-drawn-by-hand-light.jpg)

A line of one point draws nothing, so the compiler refuses it, with the form it expects:

```text
error[LCL-S006]: `points` takes points `x,y x,y ...`, two numbers each and two points or more, and `40,0` is not one.
  --> decision/document.lcl.xml:22:70
   |
22 |         <appearance id="circled" shape="line" at="1000, 340" points="40,0" stroke="vermilion" stroke-width="4"/>
   |                                                                      ^^^^
```

In the studio, the tools Diamond and Draw write these keys
([Draw with the tools](../studio/select-and-move-on-the-canvas.md#draw-with-the-tools)).

## Bend a connector, fix its sides, and route it around

A connector leaves and enters its two boxes where its route chooses: a straight one on their
outlines, an elbow on the sides that face each other. Three keys of its appearance change
that, as an edge of draw.io takes waypoints and fixed points:

| Key | Values | What it does |
|---|---|---|
| `via` | Bends, each `x,y` in units of the scene, separated by spaces; in YAML `[[x, y], ...]`. One or more | The connector passes through each bend in turn. A straight one runs from bend to bend; an elbow joins each two points with one turn |
| `from-side` | `top`, `right`, `bottom`, `left` | The connector leaves the middle of that side of the box it starts from |
| `to-side` | `top`, `right`, `bottom`, `left` | The connector enters the middle of that side of the box it ends on |

An elbow whose ends are fixed to the sides it would take by itself keeps its route, turning
halfway between the two boxes. Fixed to another side, or when it would cross another box of
its view, an elbow with no bends goes around instead. It
keeps 24 units from every box, runs 24 units straight out of the side it leaves, and takes the
way of least length, each turn counting as 60 units of length. A box that overlaps one of its two ends,
such as a frame drawn around them, is not gone around. An elbow with bends leaves and enters
the sides whose route is shortest with the fewest turns, never one that turns back on itself
or crosses a box.

Fixture 123 puts a firewall between a client and a server, and a monitor above them:

```xml
<appearance relation="request" connector="elbow"/>
<appearance relation="reply" connector="elbow" line="dashed" from-side="bottom" to-side="bottom"/>
<appearance relation="watches" line="dotted" via="1600,180"/>
```

```bash
lonely-chart build network
```

```text
Wrote `network/document.plan.json`.
Checked 1 file: no problems. Built 1 plan.
```

From that run on 2026-12-14, the plan keeps each key as written:
`{"connector": "elbow", "line": "dashed", "from-side": "bottom", "to-side": "bottom"}` for the
reply, and `{"line": "dotted", "via": [[1600, 180]]}` for the watch. The player draws the
request over the firewall, from the right side of the client to the left side of the server,
24 units above the firewall; the reply under it, from the bottom of the server to the bottom of
the client; and the watch from the monitor across to its bend above the server, then down:

![The player at the end of the scene in the light theme: Client, a pale vermilion Firewall and Server in a row, Monitor above; the request leaves Client to the right, rises over Firewall and drops into Server; the dashed reply leaves the bottom of Server, runs under Firewall and enters the bottom of Client; the dotted watch runs from Monitor across to above Server and down into it](../../assets/language/connectors-bent-fixed-and-routed-around-light.jpg)

A bend of one number has no place, so the compiler refuses it, with the form it expects, and
so does the XSD:

```text
error[LCL-S006]: `via` takes bends `x,y ...`, two numbers each and one point or more, and `1600,180 40` is not one.
  --> bend/document.lcl.xml:29:59
   |
29 |         <appearance relation="watches" line="dotted" via="1600,180 40"/>
   |                                                           ^^^^^^^^^^^
```

The three keys belong to a connector: the inspector of a box does not offer them. In the
studio, the handles of a connector selected write them
([Change the route of a connector](../studio/select-and-move-on-the-canvas.md#change-the-route-of-a-connector)).

## Place the words of a box

A box of a canvas view takes two keys that say where its words stand, as the text
alignment of draw.io does, and the inspector shows them under **Text**:

| Key | Values | When absent |
|---|---|---|
| `text-align` | `left`, `center`, `right`: across the box | `center` |
| `vertical-align` | `top`, `middle`, `bottom`: up and down the box | `middle`; under the drawing of an asset |

Words against a side stand half their size away from it, and at least 8 units. The title
of an area belongs at its top left, out of the way of what the area holds. This document,
fixture 119, puts a network around a browser and a server:

```xml
<appearance id="zone" shape="rectangle" at="120, 120" size="1680, 840" text="The network" text-align="left" vertical-align="top"/>
<appearance entity="browser" shape="rectangle" at="320, 420" size="480, 240" vertical-align="bottom"/>
<appearance entity="server" shape="rectangle" at="1120, 420" size="480, 240" text-align="right" vertical-align="top"/>
```

```bash
lonely-chart build words
```

```text
Wrote `words/document.plan.json`.
Checked 1 file: no problems. Built 1 plan.
```

The plan keeps the keys as written, and only when written: `browser` holds
`{"vertical-align": "bottom"}` beside its shape, place and size. The player draws them so:

![The player at the end of the scene in the light theme: the area The network with its title at its top left, Browser with its word at the bottom middle, Server with its word at the top right, and a caption in the middle under them](../../assets/language/text-align-in-a-box-light.jpg)

A value out of the lists is refused by the schema, with the values it takes. On the drawing
of an asset, `vertical-align="top"` puts its words over it, and `middle` on it.

## Fade a thing and square its corners

An appearance of a canvas view takes two more keys, as the style panel of Excalidraw sets
them:

| Key | Values | When absent |
|---|---|---|
| `opacity` | A number from 0 to 100, the percent of the thing that is seen, its words included | `100` |
| `edges` | `sharp` or `round`: the corners of a rectangle or a diamond | `round` |

The player multiplies `opacity` with how far an action has revealed the thing, so a draft at
40 fades in to 40 and not further, and a thing at 0 is still on the canvas, where the studio
selects it. A box of a Mermaid file keeps its own corners. This document, fixture 145, draws
a draft half seen beside a plan with sharp corners, each in a shade of blue:

```xml
<appearance entity="plan" shape="rectangle" at="1120, 440" size="400, 200" fill="soft-blue" edges="sharp"/>
<appearance entity="draft" shape="rectangle" at="400, 440" size="400, 200" fill="faint-blue" stroke="deep-blue" opacity="40"/>
<appearance relation="becomes" opacity="40"/>
```

```bash
lonely-chart build document.lcl.xml
```

```text
Wrote `document.plan.json`.
Checked 1 file: no problems. Built 1 plan.
```

The plan keeps the keys as written: `draft` holds `"opacity": 40` and `plan` holds
`"edges": "sharp"`. An opacity outside 0 to 100 is refused, and so is it by the XSD, as
fixture 146 shows:

```text
error[LCL-S006]: `opacity` takes a number from 0 to 100, and `140` is not one.
```

## Draw a box by hand

Three more keys give an appearance of a canvas the look of a sketch, which says that an idea is
not settled yet:

| Key | Values | When absent |
|---|---|---|
| `fill-style` | `hachure`, `cross-hatch` or `solid`: how the `fill` of a rectangle, a diamond or an ellipse is drawn | `solid` |
| `sloppiness` | `architect`, `artist` or `cartoonist`: how far the line of a shape or a connector strays, as by hand | `architect`, a clean line |
| `font-family` | `hand-drawn`, `normal` or `code`: the letters of the words | `normal` |

This document, fixture 149, draws an idea and a question by hand, and the service that comes
out of them clean, with its address in the letters of code:

```xml
<appearance entity="idea" shape="ellipse" at="120, 430" size="420, 220" font-family="hand-drawn" fill="soft-yellow" fill-style="cross-hatch" sloppiness="cartoonist"/>
<appearance entity="choice" shape="diamond" at="740, 390" size="420, 300" font-family="hand-drawn" fill="soft-blue" fill-style="hachure" sloppiness="artist"/>
<appearance entity="service" shape="rectangle" at="1380, 440" size="420, 200" font-family="code" fill="pale-teal" fill-style="solid" sloppiness="architect"/>
<appearance relation="asks" sloppiness="cartoonist" connector="curved"/>
<appearance relation="builds" font-family="hand-drawn" sloppiness="artist"/>
```

```bash
lonely-chart build document.lcl.xml
```

```text
Wrote `document.plan.json`.
Checked 1 file: no problems. Built 1 plan.
```

![Fixture 149 in the studio, the diamond Worth it? selected: an ellipse crossed by yellow lines and a diamond by blue ones, both with a line drawn by hand, then a clean box with POST /orders in the letters of code](../../assets/studio/drawn-by-hand-light.jpg)

The lines come from the name of the thing, so they are the same at each play and in an exported
picture. A pale shade makes a light hatching and a `soft-` one a stronger one that keeps the
words readable in both themes. The handwriting is a font the computer already has, so it
differs from one computer to another, and a PDF writes it in Helvetica.

A fill style without a `fill` draws nothing. Another word is refused:

```text
error[LCL-S006]: `sloppiness` takes one of `architect`, `artist`, `cartoonist`, and `messy` is not one of them.
```

## When no plan is written

A document with an error gets no plan. Here the spotlight names `validator`, which the
document does not declare:

```bash
lonely-chart build broken
```

```text
error[LCL-R001]: Nothing in this document is named `validator`. Did you mean `validation`?
  --> broken/document.lcl:27:24
   |
27 |           - spotlight: validator
   |                        ^^^^^^^^^
   = fix: replace it with `validation`

Checked 1 file: 1 error, 0 warnings, 0 info. Built 0 plans; 1 document with an error has no plan.
```

The status is 1, and no file is written. Correct the error and build again. A warning or an
information does not stop the plan: it is printed, and the plan is written.

### A view shows each thing once

A view shows each entity and each relation once. The player knows a box on the stage by the
entity it shows, and an action such as `spotlight: request` names the entity, so a second
appearance of `request` in the view `flow` would never be drawn, and no action could say
which of the two it meant. Here a third appearance shows `request` again, as a retry:

```text
error[LCL-V017]: The view `flow` already shows the entity `request`, and a view shows each entity once: the player would draw only one of them. Remove this appearance, or make it show an entity of its own.
  --> payment/document.lcl:18:18
   |
18 |       - {entity: request, id: retry, shape: rectangle, at: [200, 800], size: [360, 120], text: Retry}
   |                  ^^^^^^^
   = related at 16:18: `request` first appears here.

Checked 1 file: 1 error, 0 warnings, 0 info. Built 0 plans; 1 document with an error has no plan.
```

To show a second thing, declare a second entity, such as `{id: retry, title: Retry}`, and
give the appearance `entity: retry`. Another view may show `request` again: the rule holds
within one view. The studio follows it too: a duplicate on the canvas makes a new entity.

## What it writes

| File | What happens to it |
|---|---|
| `<name>.plan.json` beside each `<name>.lcl` without an error | Written, or replaced when it is a regular file |
| `<name>.plan.json` that is a symbolic link or a special file | Not written: the command stops with the status 2 |
| The documents | Read, never changed |

Building again a document that did not change writes the same bytes, so a plan can be
compared with an earlier one. The repository ignores `*.plan.json`: a plan is built, not
kept.

## Limits

*   **The plan of a folder is one file a document**, beside each. There is no option to
    choose the name or the folder of the plan.
*   **`--package` writes a bundle beside the plan**, explained in
    [Move a story to another machine](move-a-story-to-another-machine.md).
*   **Imports are not resolved**, so a document that imports a library cannot be built
    whole.
*   **A container does not follow its members.** A member moved out of its frame stays a
    member until the document or the studio says otherwise; the compiler does not check
    that a member stands inside.
*   **The frame of a group keeps 20 units from its members**, a number of the player, not a
    token of the theme, and it is a rectangle with the rounded corners of the theme.
*   **A color is a word of the theme or a hexadecimal**, with no second form such as
    `rgb(...)`, and no other token of the theme, such as `panel`, has a word
    ([design 3, question 4](../../architecture/designs/03-the-lcl-subset-of-yaml-and-the-language-fixtures.md)).
*   **Automatic layout does not lay out a group as one box**, and a box with `at` does not
    steer the others, so a laid-out box may meet it, and a connector to it may cross a box
    ([design 8, build step 3](../../architecture/designs/08-automatic-layout.md#4-build-steps)).
*   **Only an elbow goes around.** A straight connector runs through what stands in its way,
    as a straight arrow of Excalidraw does, and a connector with bends goes where its bends
    put it, its sides chosen to keep it out of the boxes it can.
*   **A fixed side is fixed at its middle.** An end fixed to a side leaves or enters the
    middle of that side, not another point of it.
*   **The route of automatic layout comes first.** A connector of a laid-out view keeps the
    route the layout gave it while both its boxes stand where the layout put them, and that
    route may cross a box; `via`, `from-side` or `to-side` replace it.
*   **`LCL-L002` is given only after a transition.** At the start of a scene the camera may
    come from the scene before, on one path and not another, so the compiler does not warn
    there.

## What was measured

Laying out and routing 50 boxes and 80 relations adds a median of 0.45 milliseconds to a
compile in WebAssembly, and 200 boxes add 2.9 milliseconds, measured on 2026-12-12
([connector routing](../../verification/2026-12-12-connector-routing.md)).

On 2026-12-14, a route around the boxes of a view, searched again and not remembered, took a
median of 0.30 milliseconds among 10 boxes, 1.16 among 40 and 3.71 among 100, in Node.js on an
Apple M3 Max; a route already found is remembered, so a frame that moves nothing searches
none ([the route of a connector](../../verification/2026-12-14-the-route-of-a-connector.md)).

Writing the plan of a document of 1,000 entities takes a median of 0.32 milliseconds, and
the plan is 364,113 bytes, 10,652 with gzip. The plans of the 12 valid fixtures and of the
OSI Model all conform to the schema, measured on 2026-12-11
([the written plan](../../verification/2026-12-11-the-written-plan.md)).

## Related pages

*   [Commands](../../reference/commands.md#build): the complete entry of `build`.
*   [The plan](../../reference/plan.md): every key of the file.
*   [The compiler](../../architecture/compiler.md#what-the-lowering-gives-the-player): how
    the lowering lays out the timeline.
*   [Check a document](check-a-document.md): how to read a diagnostic.

## History

| Date | What changed |
|---|---|
| 2026-12-15 | "Draw a box by hand": `fill-style`, `sloppiness` and `font-family`, with fixture 149 ([the note](../../verification/2026-12-15-the-drawn-look.md)). |
| 2026-12-15 | An elbow fixed to the sides it takes by itself turns halfway between its boxes, not close to the one it enters. |
| 2026-12-15 | "Hold boxes in a container": a group with `at`, `size` and `text` is a container, `locked` on an appearance, and `LCL-S013` for `at` without `size`, with fixtures 147 and 148 ([design 11](../../architecture/designs/11-structure-on-the-canvas.md)). |
| 2026-12-14 | "Fade a thing and square its corners": `opacity` and `edges`, with fixtures 145 and 146. |
| 2026-12-14 | "Color an appearance": the five shades of each color of the palette, `faint-`, `pale-`, `soft-`, the hue and `deep-`, as the color picker offers them. |
| 2026-12-14 | "Bend a connector, fix its sides, and route it around": the keys `via`, `from-side` and `to-side`, and an elbow that goes around the boxes in its way, with fixtures 143 and 144 ([the note](../../verification/2026-12-14-the-route-of-a-connector.md)). |
| 2026-12-14 | "Draw a decision and a line by hand": the shape `diamond` and the `points` of a line, with fixtures 141 and 142. |
| 2026-12-14 | The pale fills of the theme; the stroke of a text colors its words; a connector `curved`; fourteen arrowheads in the color of the line; a box dashed or dotted, with a `font-size`, with fixture 140 ([the note](../../verification/2026-12-14-the-style-panel-and-the-main-menu.md)). |
| 2026-12-13 | "Place the words of a box": `text-align` and `vertical-align`, with fixture 119. |
| 2026-12-13 | "Draw the line and the ends of a connector": `line`, `head` and `tail`, with fixture 117. |
| 2026-12-12 | Each step names its `source`. The first example reveals the validation before its spotlight, and the layout example records the payment in a second scene, since the didactic pass warned about both (`LCL-D005`, `LCL-D004`); both now build with no problem. |
| 2026-12-12 | "A view shows each thing once": a second appearance of one entity or relation in a view is `LCL-V017`. |
| 2026-12-12 | `--package` is built; its limit is gone ([Move a story to another machine](move-a-story-to-another-machine.md)). |
| 2026-12-12 | The routes of the connectors of a laid-out view, with the route of the worked example ([the note](../../verification/2026-12-12-connector-routing.md)). |
| 2026-12-12 | "Let the compiler lay out a view": `layout`, `placed`, and the limits of automatic layout ([decision record 14](../../architecture/decisions/0014-automatic-layout-runs-in-the-compiler.md)). |
| 2026-12-11 | The worked example gives its scene a title, and the plan carries it ([the brief](../../project/briefs/2026-12-11-the-dimmed-labels-and-the-scene-titles-are-decided.md)). |
| 2026-12-11 | The compiler's "stage" is called "pass", as decided with the owner's delegation, so that "stage" names only the stage of a timeline ([the brief](../../project/briefs/2026-12-11-the-owner-delegates-the-pending-decisions.md)). |
| 2026-12-11 | Corrected: a word of the theme, such as `muted`, was drawn as written, which draws nothing. "Color an appearance" gives the twelve words, resolved in the current theme, and `LCL-S014` for another word. |
| 2026-12-11 | Groups of appearances and the action `pan` ([design 6](../../architecture/designs/06-groups-and-pan.md)). |
| 2026-12-11 | The player plays the plan ([Play a story](../player/play-a-story.md)). |
| 2026-12-11 | The plan holds the document, the model, and the choices of a scene. |
| 2026-12-11 | First written, with the command `build`. |
