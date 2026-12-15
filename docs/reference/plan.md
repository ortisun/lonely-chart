---
title: "The plan"
type: reference
area: reference
date: 2026-12-11
summary: "Every key of the written plan, the JSON that lonely-chart build writes and the player reads, with its type and its meaning."
---

# The plan

This page lists every key of the written plan: the JSON file that
[`lonely-chart build`](commands.md#build) writes beside a document and the player reads. It
is complete for version 0 of the form. The keys are in the order the file writes them, from
the top of the file down. [Build a plan](../guide/language/build-a-plan.md) builds one and
reads it.

## How to read an entry

Each part of the plan has a table: the key, the type of its value in JSON, and what it
means. A type such as `string or null` means the key is always written, with `null` when
there is no value. Times are integers of milliseconds, measured from the start of the scene.

The JSON Schema of the form is `packages/contracts/plan.schema.json`, generated from the
Rust types of `crates/lcl/src/lowering/`. A test fails when the two differ, so this page,
the schema and the types change together.

## The file

| Key | Type | Meaning |
|---|---|---|
| `plan` | integer | The version of the form, [`PLAN_VERSION`](#the-version). Today `0` |
| `document` | [document](#the-document) | What the document is |
| `repositories` | array of [repositories](#a-repository) | The repositories the evidence points into, in the order written; empty when none |
| `evidence` | array of [records of evidence](#a-record-of-evidence) | The records that entities and relations cite, in the order written; empty when none |
| `model` | [model](#the-model) | The entities, relations and components the views show |
| `views` | array of [views](#a-view) | The views of the document, in the order written |
| `stories` | array of [stories](#a-story) | The stories of the document, in the order written |
| `assets` | array of [assets](#an-asset), absent when no appearance places one | The drawings of the asset sets that appearances place, each once, in the order of their first appearance ([decision record 35](../architecture/decisions/0035-a-document-places-an-asset-of-an-imported-set.md)) |
| `images` | array of [images](#an-image), absent when no hook shows one | The pictures the hooks show, each once, sorted by path: what each is, never its bytes ([design 30](../architecture/designs/30-drawings-with-hooks.md), decision 18) |

## The document and its model

### The document

| Key | Type | Meaning |
|---|---|---|
| `id` | string | The identifier of the document |
| `title` | string | Its title |
| `language` | string or null | The language of its text, such as `en` |

### The model

| Key | Type | Meaning |
|---|---|---|
| `entities` | array of [entities](#an-entity) | The entities, in the order written |
| `relations` | array of [relations](#a-relation) | The relations, in the order written |
| `components` | array of [components](#a-component) | The components the document declares, then the components of imported libraries that an entity names. In LCL they sit beside `model`; in the plan they sit with the entities that use them |
| `signals` | array of [signals](#a-signal) | The signals, in the order written |

### A signal

| Key | Type | Meaning |
|---|---|---|
| `id` | string | The identifier an expression reads it by |
| `initial` | number or null | The value of an input signal before any `set`, or `null` when it writes none |
| `range` | array of two numbers, or null | The lowest and the highest value it is meant to take, as a slider would offer them |
| `value` | [binding](#a-value) or null | The expression of a derived signal, or `null` for an input signal |

### An entity

| Key | Type | Meaning |
|---|---|---|
| `id` | string | The identifier of the entity, which its appearances share |
| `title` | string or null | Its title, which the outline of a scene reads |
| `description` | string or null | Its description |
| `component` | string or null | The component it is drawn with, as the `id` of a component of the plan |
| `evidence` | array of strings | The `id` of each [record of evidence](#a-record-of-evidence) it rests on, in the order written; empty when it cites none |

### A relation

| Key | Type | Meaning |
|---|---|---|
| `id` | string | The identifier of the relation |
| `from` | string | The entity it starts from |
| `to` | string | The entity it leads to |
| `label` | string or null | The label drawn on it |
| `evidence` | array of strings | The `id` of each [record of evidence](#a-record-of-evidence) it rests on; empty when it cites none |

An appearance of a relation is drawn between the appearances of its two entities in the same
view.

### A component

| Key | Type | Meaning |
|---|---|---|
| `id` | string | The identifier of the component; for a component of a library, the import's alias and its identifier, such as `networking.packet` ([the libraries](libraries.md)) |
| `title` | string or null | Its title |
| `initial` | string or null | The state an entity starts in: the one the component names, otherwise its first state |
| `states` | array of objects | Each state: `name`, a string, and `text`, the text an entity shows in it, a string or null |

### A repository

| Key | Type | Meaning |
|---|---|---|
| `id` | string | The identifier of the repository, which records name |
| `title` | string or null | Its title |
| `revision` | string | The full hash of the commit its claims were read at |
| `url` | string or null | The `https` address of its home page |
| `root` | string or null | The folder of the repository that the paths of its evidence start from |

### A record of evidence

What a claim rests on ([decision record 32](../architecture/decisions/0032-a-story-cites-its-evidence-in-the-document.md)).
The compiler checks how a record is written, never whether it still holds.

| Key | Type | Meaning |
|---|---|---|
| `id` | string | The identifier of the record |
| `kind` | `"source"`, `"interface"`, `"test"`, `"document"` or `"capture"` | What it points at |
| `claim` | `"observed"`, `"source-backed"`, `"test-backed"`, `"documented"`, `"inferred"` or `"unverified"` | How strong a claim it backs; a player says "cited as", never "verified" |
| `repository` | string | The `id` of the repository it points into |
| `path` | string | The file, relative to the repository's root |
| `symbol` | string or null | For a `source`, the symbol, such as `PaymentStore.save` |
| `lines` | `[first, last]` or null | For a `source`, its first and last line, from 1 |
| `operation` | string or null | For an `interface`, the operation, such as `POST /payments` |
| `test` | array of strings or null | For a `test`, its names, from the outermost group to the test |
| `image` | string or null | For a `capture`, its picture, relative to the folder of the document that reads it, such as `generated/captures/root.png` |
| `route` | string or null | For a `capture`, the page, as an operation, such as `GET /` |
| `selector` | string or null | For a `capture`, how it finds its element, such as `[data-test="pay"]` |
| `region` | `[x, y, width, height]` or null | For a `capture`, where the element is in the picture, in whole pixels of the picture |
| `requests` | array of strings or null | For a `capture`, the operations a click on the element sent, in order |
| `revision` | string or null | The revision it was read at, when it is not the repository's |
| `stale` | string or null | The last revision where it held, when it no longer does |
| `note` | string or null | A note for the reader |

## The scene description

### A view

| Key | Type | Meaning |
|---|---|---|
| `id` | string | The identifier of the view; for the view of a drill-down of a BPMN view, `<view>.<subprocess id>`, which no document can write, so it never meets a view of the document |
| `kind` | string | `canvas`, `mermaid`, `drawio`, `excalidraw`, `bpmn` or `image` |
| `size` | array of two whole numbers, absent for a view of 1920 by 1080 | The size of a Mermaid or a Draw.io view whose drawing does not fit 1920 by 1080 with a margin of 40: the drawing and its margins at 16:9, in scene units. The player reads it when `properties` has no `size` ([design 23](../architecture/designs/23-mermaid-views.md), decision 14). Example: `[2304, 1296]` |
| `properties` | object of [values](#a-value) | The other keys of the view as written, such as `size`, `background`, `layout` or `source`, in the order of the schema, then the keys it does not know in the order written: the order of [the canonical form](../guide/language/format-a-document.md), so formatting a document never changes its plan. The view of a drill-down has the `source` of the view it comes from, the subprocess as its `diagram`, and the subprocess's name as its `title` |
| `appearances` | array of [appearances](#an-appearance) | The appearances, in the order they are drawn |
| `hooks` | array of [hooks](#a-hook), absent when the view has none | The hooks of the view, in the order written, then its drill-downs: the places of the drawing that open another view |

The views of the drill-downs come after the views of the document, each after the view it is
drawn in, and every one of their appearances is of the backdrop
([design 30](../architecture/designs/30-drawings-with-hooks.md), decision 12).

### A hook

A hook of a view opens another view or a picture from a region of it, beside it, or another
view by a zoom into it ([design 30](../architecture/designs/30-drawings-with-hooks.md),
decisions 11 to 18). The compiler works out every place, so the player never searches a
drawing.

| Key | Type | Meaning |
|---|---|---|
| `id` | string | The name of the hook, which `open-hook` and `close-hook` name: its `id` as written, otherwise its `tag`, `part` or `on`; for a drill-down, the subprocess's `id` |
| `kind` | string | `view` for a view drawn whole in a callout beside the region, `image` for a picture shown in a callout, `dive` for a view entered by a zoom into the region |
| `target` | string | The view it opens, or for `image` the path of the picture, as in [`images`](#an-image) |
| `region` | array of four whole numbers | `[x, y, width, height]` of the smallest rectangle around what the hook hangs on, in scene units of its view: every part a tag marks, the part, or the appearance's box |
| `caption` | string, absent when written none | The line shown under the callout and read by a screen reader and the outline; always present for `image`, as the picture's text alternative |
| `callout` | array of four whole numbers, absent for a dive | `[x, y, width, height]` of the callout, in scene units of the hook's view: the target view or the picture drawn at the scale that fits it, keeping its proportions (16 by 9 for a picture whose bytes the compiler was not given), at most half the width and two thirds of the height of the view, 40 from the region on the first side that holds it, in the order right, below, left, above, otherwise to the right of the view |

The hooks of the view `journey` of [fixture 134](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/valid/134-hooks-open-a-view-and-dive):

```json
[
  {"id": "check", "kind": "view", "target": "policy", "region": [980, 440, 200, 130],
   "caption": "The refund policy", "callout": [720, 610, 720, 405]},
  {"id": "into-the-process", "kind": "dive", "target": "process", "region": [1280, 460, 180, 90]}
]
```

The drill-down of the view `process` of [fixture 139](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/valid/139-bpmn-subprocess-dives-by-itself),
which writes no hook, and the head of the view it dives into:

```json
{"id": "SubProcess_return", "kind": "dive", "target": "process.SubProcess_return", "region": [660, 740, 200, 160]}
```

```json
{"id": "process.SubProcess_return", "kind": "bpmn",
 "properties": {"source": "diagrams/refund.bpmn", "diagram": "SubProcess_return", "title": "Check the return"}}
```

A hook that shows a picture, of [fixture 137](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/valid/137-hook-opens-an-image):

```json
{"id": "the-form", "kind": "image", "target": "screens/refund-form.png", "region": [700, 460, 180, 90],
 "caption": "The form the customer fills in", "callout": [920, 193, 960, 624]}
```

### An image

A picture a hook shows. The plan says what it is; its bytes, with their metadata removed,
travel beside the plan: in the offline file and in the page `serve` sends, as a `data:`
address by path, never inside the plan
([design 30](../architecture/designs/30-drawings-with-hooks.md), decision 18).

| Key | Type | Meaning |
|---|---|---|
| `path` | string | Its path in the document's folder, as the hook writes it |
| `type` | string | `image/png`, `image/jpeg` or `image/webp`, read from its bytes |
| `width`, `height` | whole numbers | Its size in pixels, from its header: at most 8,192 a side and 16,777,216 in all |

The images of fixture 137:

```json
"images": [
  {"path": "screens/ledger.webp", "type": "image/webp", "width": 720, "height": 400},
  {"path": "screens/receipt.jpg", "type": "image/jpeg", "width": 560, "height": 420},
  {"path": "screens/refund-form.png", "type": "image/png", "width": 800, "height": 520}
]
```

### An appearance

| Key | Type | Meaning |
|---|---|---|
| `name` | string | The name a reference gives it after the view and a slash: its own `id`, otherwise its entity, otherwise its relation |
| `entity` | string or null | The entity it shows |
| `relation` | string or null | The relation it shows |
| `members` | array of strings, absent when it is not a group | For a group, the appearances it holds, as written: each one a name of the same view, which may be another group. A group is drawn only as its frame, when `properties` has a `shape`. A group whose `properties` hold `at` and `size` is a container: its frame stands there, titled by its `text`, whatever its members do ([build a plan](../guide/language/build-a-plan.md#hold-boxes-in-a-container)) |
| `placed` | object, absent when the box writes `at` or the view is not laid out | Where automatic layout put a box of a canvas view that writes no `at`: `at`, its top-left corner, and `size`, its own `size` or 200 by 80, each an array of two whole numbers in scene units. The player draws the box at `properties.at`, otherwise at `placed.at` ([design 8](../architecture/designs/08-automatic-layout.md)). Example: `{"at": [600, 260], "size": [200, 80]}` |
| `route` | array of points, absent unless automatic layout placed both boxes of a relation | For the appearance of a relation, the points of the connector the layout routed, each an array of two whole numbers in scene units: an orthogonal line from the side of the box of the relation's `from` to the side of the box of its `to`. The player draws it while both boxes stand at their `placed` places and the appearance writes none of `via`, `from-side` and `to-side`, otherwise a line from edge to edge, or an elbow that goes around the boxes in its way. Example: `[[666, 740], [666, 700], [560, 700], [560, 540], [666, 540], [666, 500]]` |
| `part` | object, absent outside a Mermaid view | The [part of the Mermaid file](#a-part-of-a-diagram) it draws. Every part of the file is an appearance: the ones the document names under their own name, the others, the backdrop, under `~` and their address, such as `~cart>check`. A box also writes `placed`, a link `route` |
| `properties` | object of [values](#a-value) | Its other keys as written, such as `shape`, `at`, `size` or `text`, in the order of the schema, then the keys it does not know in the order written. For a group, only the keys of its frame: `shape`, `stroke`, `stroke-width` and `fill` |

### An asset

The drawing of an asset set that an appearance places with `asset` in its `properties`. The
player fits its paths into the box of the appearance, its proportions kept, and draws each
in the appearance's `stroke` or the line color of the theme; the mark of a product, which
gives `mark`, in its owner's color. A badge, which gives `badge`, has a drawing with a frame
and no paths: the player draws the product's name on its color in that frame.

| Key | Type | Meaning |
|---|---|---|
| `id` | string | The name the appearances write, `alias.identifier`. Example: `"infrastructure.server"` |
| `set` | string | The set it comes from. Example: `"lonely-chart/infrastructure"` |
| `version` | string | The version of the set the compiler holds |
| `title` | string | What it shows, from the set's manifest |
| `license` | string | Its SPDX license, its own or the set's. Example: `"CC0-1.0"` |
| `attribution` | string, absent when none | The text a story that shows it must show, for an asset under CC BY 4.0 |
| `mark.owner` | string, absent when the drawing is not a mark or its set does not record the owner | For the mark of a product, the company or foundation that owns it. Example: `"The Apache Software Foundation"`. A logo of `lonely-chart/logos` has none ([decision record 44](../architecture/decisions/0044-the-logos-of-products-are-held-as-trademarks-outside-the-projects-licenses.md)) |
| `mark.color` | string | The color the player draws the mark in, `#` and six uppercase hexadecimal digits, whatever the theme or the appearance's `stroke`; on a plate of the theme's text color when it has less than 3:1 against the canvas ([decision record 38](../architecture/decisions/0038-a-product-mark-is-drawn-as-its-owner-draws-it.md)). Example: `"#231F20"` |
| `mark.guidelines` | string, absent when none | The address of the owner's rules for the mark |
| `badge.name` | string, absent when the asset is not a badge | For a badge, the product's name it shows. Example: `"PostgreSQL"` |
| `badge.color` | string, absent when the product has none | The product's brand color the badge is filled with, `#` and six uppercase hexadecimal digits; the name is written in `#FFFFFF` or `#000000`, whichever reads on it, and a badge without a color is drawn in the theme's colors ([decision record 41](../architecture/decisions/0041-a-product-without-a-licensed-logo-is-named-by-a-badge.md)). Example: `"#4169E1"` |
| `drawing.view_box` | array of four numbers | The `viewBox` of its file: x, y, width, height. For a badge, its frame: 40 high and wide enough for its name |
| `drawing.stroke_width` | number | The width of its lines in the file, which the player keeps when the appearance writes no `stroke-width` |
| `drawing.paths` | array of objects | Its paths in the order of the file, each `d`, path data of the absolute commands `M`, `L`, `C` and `Z` only, `filled` and `stroked`. The player refuses path data of another form |
| `drawing.paths[].fill`, `.stroke` | string, absent in a drawing of one color | For a drawing of a set that keeps its owners' colors, the color of the path's fill or line, `#` and six uppercase hexadecimal digits; the player draws it whatever the theme ([decision record 46](../architecture/decisions/0046-the-icons-of-the-clouds-and-the-logos-in-color-keep-their-owners-colors.md)) |
| `drawing.paths[].fill_opacity`, `.stroke_opacity` | number from 0 to 1, absent when 1 | The opacity of the fill or the line of that path |
| `drawing.paths[].stroke_width` | number, absent when the drawing's | The width of the path's line, in the units of the `viewBox`, its transform already applied |
| `drawing.paths[].even_odd` | `true`, absent when false | The path fills by the rule even-odd, so a shape inside another cuts a hole |

Three examples. A badge of [fixture 103](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/valid/103-name-badges), as the compiler writes it:

```json
{"id": "badges.python", "set": "lonely-chart/badges", "version": "0.1.0", "title": "Python", "license": "CC0-1.0", "badge": {"name": "Python", "color": "#3776AB"}, "drawing": {"view_box": [0.0, 0.0, 104.0, 40.0], "stroke_width": 0.0, "paths": []}}
```

The first path of AWS Lambda of [fixture 116](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/valid/116-cloud-icons), a drawing that keeps its colors:

```json
{"d": "M0 0 L80 0 L80 80 L0 80 Z", "filled": true, "stroked": false, "fill": "#ED7100", "even_odd": true}
```

The first path of the server of [fixture 60](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/valid/60-asset-on-a-canvas), a drawing in the theme's color, for comparison:

```json
{"d": "M26.2 2 L74.5 2 C87.87 2 98.7 12.83 98.7 26.2 L98.7 93.8 C98.7 107.17 87.87 118 74.5 118 L26.2 118 C12.83 118 2 107.17 2 93.8 L2 26.2 C2 12.83 12.83 2 26.2 2 Z", "filled": false, "stroked": true}
```

### A part of a diagram

What an appearance of a Mermaid, a Draw.io, an Excalidraw or a BPMN view draws, placed by
the compiler from the file
([design 23](../architecture/designs/23-mermaid-views.md),
[design 30](../architecture/designs/30-drawings-with-hooks.md)). A part of a Draw.io or a BPMN
file stands where the file puts it, at twice its size; a part of an Excalidraw file at its
size.

| Key | Type | Meaning |
|---|---|---|
| `kind` | string | `node` or `edge` in a flowchart and in a drawing; `participant`, `message` or `note` in a sequence diagram |
| `address` | string | Its address in the file: a name, `from>to`, `from>to#n` for the n-th of several links between the same two, or `note-n`; in a drawing, the id of its cell or element, or the id and `~n` for the n-th of an id that several share |
| `backdrop` | `true`, absent when false | Drawn from the first frame of the view and out of reach of actions, because no appearance of the document names it. A backdrop link is drawn once both its ends are |
| `text` | string, absent for a link with no label | Its label in the file, as plain text, or its name when it has none. With `autonumber`, a message's number comes first, as `3. No session`. A label of a drawing keeps its line breaks as `\n`, and the player wraps each line to its box |
| `shape` | string, absent for a link | `rectangle`, `rounded`, `ellipse`, `diamond` or `note`; in a drawing also `text`, a label with no box, `frame`, a lane or a container with its label at its top, and `cylinder`, a store; in a BPMN view also `circle`, an event, `page`, a data object with a folded corner, and `bracket`, an annotation's open bracket |
| `joins` | array of two strings, absent for a box and for a line of a drawing with a free end | For a link, the names of the appearances of its two ends, from and to |
| `line` | string, absent for a box | `solid`, `dashed`, `dotted` or `thick` |
| `head` | string, absent for a box | What its end is drawn with: `arrow`, `open`, `triangle`, `hollow-triangle`, `diamond`, `hollow-diamond`, `circle`, `hollow-circle`, `bar`, `slash`, `cross` or `none` |
| `tail` | string, absent when its start has nothing | For a line of a drawing, what its start is drawn with, in the words of `head` |
| `tags` | array of strings, absent when empty | The tags the drawing gives the part, in lowercase, which a document binds it by |
| `border` | string, absent but in a BPMN view | The outline of a BPMN box: `thin`, `thick`, `double`, `dashed`, `dotted` or `dashed-double`, as an event's outline says where it stands and whether it interrupts; absent for a plain outline |
| `markers` | array of strings, absent when empty | The marks of BPMN drawn on the box, from a closed list: the definition of an event, such as `message-catch` or `timer-catch`; a gateway's `exclusive`, `parallel`, `inclusive`, `event-based` or `complex`; a task's kind, such as `user-task`; and `loop`, `sequential-instances`, `parallel-instances`, `compensation`, `collapsed`, `ad-hoc`, `data-input` and `data-output` |
| `title` | string, absent but for a titled frame of a BPMN view | Where a frame's title stands: `left`, along the band at the left of a pool or a lane, read from bottom to top, or `top` |
| `label` | object, absent but for a line of a drawing with a label and a BPMN event, gateway or data element with a name | Where the drawing puts the label of a line, or of a BPMN shape whose label stands outside it: `at` and `size`, the box of its text in scene units. A BPMN shape whose diagram gives no box has one of 90 by 20 centered under it |
| `lifeline` | whole number, absent but for a participant | How far below the participant's box its lifeline reaches, in scene units |

An example, the diamond and an edge of [fixture 82](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/valid/82-mermaid-flowchart-and-canvas):

```json
{"name": "stock-check", "part": {"kind": "node", "address": "check", "text": "In stock?", "shape": "diamond"}}
{"name": "~check>wait", "part": {"kind": "edge", "address": "check>wait", "backdrop": true, "text": "no", "joins": ["stock-check", "~wait"], "line": "solid", "head": "arrow"}}
```

A box and a line of the Draw.io file of [fixture 121](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/valid/121-drawio-pages-containers-and-routes):

```json
{"name": "payment", "part": {"kind": "node", "address": "pay-back", "text": "Pay back", "shape": "rounded", "tags": ["refund", "money"]}}
{"name": "records", "part": {"kind": "edge", "address": "records", "text": "records", "joins": ["payment", "ledger"], "line": "dotted", "head": "hollow-diamond", "tail": "circle", "label": {"at": [1157, 775], "size": [107, 30]}}}
```

A pool, an event and a message flow of the BPMN file of [fixture 130](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/valid/130-bpmn-view):

```json
{"name": "~Participant_shop", "part": {"kind": "node", "address": "Participant_shop", "backdrop": true, "text": "Shop", "shape": "frame", "title": "left"}}
{"name": "request", "part": {"kind": "node", "address": "StartEvent_request", "text": "Request received", "shape": "circle", "tags": ["request"], "label": {"at": [218, 517], "size": [85, 14]}, "border": "thin", "markers": ["message-catch"]}}
{"name": "~Flow_request", "part": {"kind": "edge", "address": "Flow_request", "backdrop": true, "text": "refund request", "joins": ["~Participant_customer", "request"], "line": "dashed", "head": "hollow-triangle", "tail": "hollow-circle", "label": {"at": [309, 307], "size": [74, 14]}}}
```

### A value

A value of `properties` is typed by the schema of LCL, so the player reads values, never
LCL.

| Written in LCL | In the plan |
|---|---|
| A number or a length: `40` | A number: `40` |
| An angle: `45deg` | A number of degrees: `45` |
| A duration: `1.2s` | A number of milliseconds: `1200` |
| A point, a size, a region or a range: `[200, 480]` | An array of numbers: `[200, 480]` |
| The `points` of a line drawn by hand: `0,0 12,4 30,9` in XML, `[[0, 0], [12, 4], [30, 9]]` in YAML | An array of points, each an array of two numbers from the line's `at`: `[[0, 0], [12, 4], [30, 9]]` |
| The `via` of a connector: `1600,180` in XML, `[[1600, 180]]` in YAML | An array of bends, each an array of two numbers in units of the scene: `[[1600, 180]]`. With `from-side` and `to-side`, a word of `top`, `right`, `bottom`, `left`, it replaces the `route` of the layout ([build a plan](../guide/language/build-a-plan.md#bend-a-connector-fix-its-sides-and-route-it-around)) |
| A Boolean: `locked="true"` in XML, `locked: true` in YAML | The word as a string: `"true"`, since a value of `properties` holds no Boolean. The studio reads `"true"` as locked; the player ignores the key |
| An expression: `=height * 2` | A binding: `{"expression": "=height * 2", "tree": {"op": "*", "args": [{"signal": "height"}, {"number": 2}]}}`, the text as written and the tree the runtime evaluates ([the expressions](expressions.md#in-the-plan)) |
| A text, a color or a word of a choice: `rectangle` | A string: `"rectangle"`. A color stays as written, `"#E8F1FD"` or a word of the theme such as `"accent"`, which the renderer draws in the color of its theme (`COLOR_WORDS` of `@lonely-chart/visual-runtime`) |

A number without a fraction is written as an integer: `560`, not `560.0`.

## The execution plan

### A story

| Key | Type | Meaning |
|---|---|---|
| `id` | string | The identifier of the story |
| `title` | string or null | Its title |
| `scenes` | array of [scenes](#a-scene) | The scenes in the order written. The first one starts the story |

### A scene

| Key | Type | Meaning |
|---|---|---|
| `id` | string | The identifier of the scene, which is also the checkpoint at its end |
| `title` | string or null | What a viewer reads as the scene's name, as the document writes it; `null` when it writes none, and the player then names the scene after its identifier |
| `view` | string or null | The view the scene starts in: the one it names, otherwise the one every path into it leaves it in. `null` when the paths disagree, and the player then keeps the view it shows |
| `durationMs` | integer | The time from the start of the scene to its end |
| `steps` | array of [steps](#a-step) | The actions, each placed on the timeline of the scene |
| `checkpoints` | array of [checkpoints](#a-checkpoint) | The checkpoints the scene declares, besides the one at its end |
| `next` | array of strings | The scenes it leads to: its `next`, its choices, or the scene after it |
| `choices` | array of objects | The choices offered at its end, in the order written: `label`, what the viewer reads, and `scene`, where it leads |
| `fromCheckpoint` | string or null | The scene whose end it starts from, instead of the end of the scene before it on the viewer's path |

### A checkpoint

| Key | Type | Meaning |
|---|---|---|
| `id` | string | The identifier of the checkpoint |
| `atMs` | integer | Its time from the start of the scene |

### A step

A step holds its place on the timeline and, beside it, the keys of its action.

| Key | Type | Meaning |
|---|---|---|
| `startMs` | integer | When the action starts |
| `durationMs` | integer | How long it lasts. When the document names no duration: 800 for `open-hook` and `close-hook`, 1,200 for a dive or a rise, 500 otherwise |
| `easing` | string | `linear`, `ease-in`, `ease-out` or `ease-in-out`. When the document names none: `ease-out` for what enters, `ease-in` for what leaves, `ease-in-out` for what moves or changes |
| `action` | string | The name of the action, which says which other keys the step has |
| `source` | string, null or absent | The path of the action of the document that wrote the step, as a [transaction](compiler.md#a-transaction) names it: `stories/main/scenes/two-hosts/actions/#2`, or `stories/main/scenes/two-hosts/actions/#3/together/#1` inside a group written as a list, `.../together/actions/#1` inside one written with `actions`. The compiler always writes it; a step that no text wrote, such as one an engine timeline stages, has none. The studio finds with it the action to change |

### The actions

| `action` | Its other keys | What it does |
|---|---|---|
| `reveal` | `targets`: array of references | Shows the targets. A target that is a group stands for the group and every member it holds, through the groups it holds; so do the targets of every action below |
| `hide` | `targets` | Hides the targets |
| `spotlight` | `targets` | Draws attention to the targets and dims the rest |
| `zoom` | `targets` | Frames the targets where they are when the zoom ends, kept inside the view, or the whole view when there are none |
| `pan` | `targets` | Moves the camera, at its scale, so the targets are in its middle where they are when the pan ends, kept inside the view. Does nothing while the camera shows the whole view |
| `fade` | `targets`; `to`: number from 0 to 1 | Changes the opacity of the targets |
| `move` | `targets`; `to`: array of two numbers | Moves the targets to a point, in scene units. For a group, `to` is where the top-left corner of its members' bounds goes, and each member keeps its place relative to that corner |
| `set-state` | `target`: string; `state`: string | Changes the state of an entity that has a component |
| `set` | `signal`: string; `to`: number or [binding](#a-value) | Moves a signal to a number, or to the value of an expression read as the steps before it in the scene leave the signals, with the easing of the step ([in the player](expressions.md#in-the-player)) |
| `transition` | `from`: string or null; `to`: string; `effect`; `matched`: array of strings; `reduced`; `anchor`: absent, or array of four whole numbers | Changes the view |
| `open-hook` | `view`: string; `hook`: string | Opens the callout of a [hook](#a-hook) of kind `view` of the view on screen: the camera frames the region, the callout and its caption, and the callout grows out of the region to its place. Another callout open gives way. Written `open` in a document |
| `close-hook` | `view`; `hook` | The callout shrinks back into its region; the camera stays. Written `close` in a document |

A reference is an identifier, or a view and an identifier joined by `/`, such as
`hosts/receiver-network`.

In a `transition`, `effect` is `morph`, `crossfade`, `zoom`, `cut`, `dive` or `rise`;
`matched` lists, for a morph, a dive or a rise, the entities both views show, in the order of
the new view; `from` is `null` when the view before is not known when compiling. A `dive` is
what `open` writes for a hook of kind `dive`: the camera zooms into the hook's region while
the view it opens grows out of it, and `anchor` is that region, in scene units of the view
left. A `rise` is what `close` writes after a dive: the way back, with the same `anchor`. A
callout open at the end of a scene closes when the next scene starts, unless that scene opens
it again. `reduced` is what the player plays when the viewer asks for reduced motion:

| Key | Type | Meaning |
|---|---|---|
| `effect` | string | `cut` or `crossfade` |
| `durationMs` | integer | `0` for a cut, `200` otherwise |
| `highlight` | array of strings | The entities to highlight in the new view |

`wait`, `together`, `then` and `checkpoint` are not steps: they place the steps on the
timeline, and a checkpoint becomes an entry of `checkpoints`.

## The version

The form is at version `0` while it may still change. It becomes `1` when the first golden
presentation plays from it; after that, a change to the form raises the version and comes
with a migration of stored plans
([decision record 10](../architecture/decisions/0010-the-compiled-plan-is-versioned-json-generated-from-the-rust-types.md)).

## History

| Date | What changed |
|---|---|
| 2026-12-15 | A container, a group with `at`, `size` and `text` in its `properties`, and `locked` kept as the string `"true"`, with fixture 127. |
| 2026-12-14 | The `via` of a connector, an array of bends in units of the scene, and its `from-side` and `to-side`, which replace the `route` of the layout, with fixture 123. |
| 2026-12-14 | The `points` of a line drawn by hand, an array of pairs from its `at`, with fixture 121. |
| 2026-12-14 | The views and hooks of the drill-downs of a BPMN view ([design 30](../architecture/designs/30-drawings-with-hooks.md), decision 12). |
| 2026-12-13 | A record of evidence of kind `capture`, with `image`, `route`, `selector`, `region` and `requests`, and the class `observed` ([decision record 48](../architecture/decisions/0048-explore-captures-the-running-application-with-a-headless-chromium-in-the-sandbox.md)). |
| 2026-12-13 | `images` of the file, and a hook of kind `image` whose `target` is a picture's path (design 30, build step 4b). |
| 2026-12-13 | A view's `hooks`, the actions `open-hook` and `close-hook`, and a transition's effects `dive` and `rise` with its `anchor` ([design 30](../architecture/designs/30-drawings-with-hooks.md), build step 4). |
| 2026-12-13 | A view of kind `bpmn`; a part of a diagram has the shapes `circle`, `page` and `bracket`, and the keys `border`, `markers` and `title`, and an event's `label` ([design 30](../architecture/designs/30-drawings-with-hooks.md)). |
| 2026-12-13 | A view of kind `excalidraw` ([design 30](../architecture/designs/30-drawings-with-hooks.md)). |
| 2026-12-13 | A view of kind `drawio`, and the keys `tail`, `tags` and `label` of a part of a diagram, with its new shapes, lines and ends ([design 30](../architecture/designs/30-drawings-with-hooks.md)). |
| 2026-12-13 | The keys `fill`, `stroke`, `fill_opacity`, `stroke_opacity`, `stroke_width` and `even_odd` of a path of a drawing that keeps its owners' colors, with the first path of AWS Lambda ([decision record 46](../architecture/decisions/0046-the-icons-of-the-clouds-and-the-logos-in-color-keep-their-owners-colors.md)). |
| 2026-12-12 | `mark.owner` is absent for a logo of `lonely-chart/logos` ([decision record 44](../architecture/decisions/0044-the-logos-of-products-are-held-as-trademarks-outside-the-projects-licenses.md)). |
| 2026-12-12 | An asset gives the `badge` of a product, a name and a color drawn in the frame of a drawing without paths ([decision record 41](../architecture/decisions/0041-a-product-without-a-licensed-logo-is-named-by-a-badge.md)). |
| 2026-12-12 | An asset gives the `mark` of a product, which the player draws in its owner's color ([decision record 38](../architecture/decisions/0038-a-product-mark-is-drawn-as-its-owner-draws-it.md)). |
| 2026-12-12 | The `to` of a `set` is read as the steps before it leave the signals. |
| 2026-12-12 | `signals` of the model; an expression is a binding with its tree, and the `to` of a `set` a number or a binding ([the expressions](expressions.md)). |
| 2026-12-12 | `assets`, the drawings of the asset sets the appearances place ([decision record 35](../architecture/decisions/0035-a-document-places-an-asset-of-an-imported-set.md)). |
| 2026-12-12 | `source` of a step: the path of the action that wrote it. |
| 2026-12-12 | `repositories` and `evidence` of the file, and `evidence` of an entity and a relation ([decision record 32](../architecture/decisions/0032-a-story-cites-its-evidence-in-the-document.md)). |
| 2026-12-12 | `size` of a view and `part` of an appearance, the drawing of a Mermaid file ([design 23](../architecture/designs/23-mermaid-views.md)). |
| 2026-12-12 | `route` of an appearance, the points of a connector between two laid-out boxes ([the note](../verification/2026-12-12-connector-routing.md)). |
| 2026-12-12 | `placed` of an appearance, the place automatic layout gave a box that writes no `at` ([decision record 14](../architecture/decisions/0014-automatic-layout-runs-in-the-compiler.md)). |
| 2026-12-11 | The title of a scene enters the plan ([the brief](../project/briefs/2026-12-11-the-dimmed-labels-and-the-scene-titles-are-decided.md)). |
| 2026-12-11 | An image view names its file with `source`, as every view backed by a file does. A color in `properties` is kept as written, a hexadecimal or a word of the theme, which the player resolves. |
| 2026-12-11 | Groups and pan: `members` of an appearance, the action `pan`, and a zoom framed where its targets are when it ends ([design 6](../architecture/designs/06-groups-and-pan.md)). |
| 2026-12-11 | The properties of a view and of an appearance take the order of the schema, so a document and its formatted text give the same plan; found by the fuzzer ([the note](../verification/2026-12-11-the-fuzzer.md)). |
| 2026-12-11 | `components` also holds the components of imported libraries that entities name, under their qualified identifier ([the libraries](libraries.md)). |
| 2026-12-11 | The document, the model, the title of a story, and the choices and `fromCheckpoint` of a scene enter the plan, for the player. |
| 2026-12-11 | First written, with version 0 of the form and the command `build`. |
