---
title: "Open a hook of a drawing"
type: guide
area: language
date: 2026-12-13
summary: "Hang hooks on the tags of a drawing or on an appearance, and let the story open another view beside it or dive into it, then close it and rise back."
---

# Open a hook of a drawing

A drawing you already have, an Excalidraw sketch, a Draw.io diagram or a BPMN process, can
be the overview of a story that goes deeper where it needs to. You hang a **hook** on a tag
of the drawing, and when the story reaches that place it pulls in another view: drawn whole
in a **callout** beside the tagged region, or entered by a **dive**, a zoom into the region
while the other view grows out of it. `close` puts the callout away, or rises back to the
drawing. This page builds a story over a refund: a sketch of the journey whose decision
opens the refund policy beside it, and whose payment dives into the BPMN process that pays
the refund back. Then it explains what the compiler checks and what it reports.

## What it does

A view of any kind lists its hooks under `hooks`. Each hook hangs on one thing and opens one
other view of the document:

*   **What it hangs on.** `tag`, the parts of the drawing a tag marks; `part`, one part of
    the drawing by its id; or `on`, an appearance of the view, so a canvas or a Mermaid view
    has hooks too.
*   **What it opens.** `view`, a view drawn whole in a callout beside the region; or `dive`,
    a view entered by a zoom into the region: a sub-diagram.

The compiler works out every place: the region around what the hook hangs on, and where the
callout stands. The plan holds those places, and the player only draws them.

```mermaid
flowchart LR
    doc["document.lcl.xml<br/>hooks of a view,<br/>open and close in scenes"] -- "names a tag, a part<br/>or an appearance" --> compiler["the compiler<br/>checks every hook and path,<br/>places each callout"]
    drawing["drawings/refund.excalidraw<br/>tags on its shapes"] -- "the region of a tag" --> compiler
    compiler -- "View.hooks with region and callout,<br/>open-hook, close-hook,<br/>transitions dive and rise" --> plan["document.plan.json"]
    plan --> player["the player<br/>grows the callout,<br/>zooms into the region"]
```

The diagram shows what goes where: the document names what each hook hangs on and what it
opens, the drawing gives the region of each tag, and the compiler writes both places into
the plan, so the player never searches a drawing.

## Hang hooks on the drawing

Start from a drawn view whose parts are tagged
([Draw a view from an Excalidraw file](draw-a-view-from-an-excalidraw-file.md) shows how to
tag a sketch). The sketch of this example tags its decision `#check` and its payment
`#refund`. Add a `hooks` list to the view, after its appearances:

```xml
<excalidraw id="journey" source="drawings/refund.excalidraw">
  <appearances>
    <appearance entity="customer" tag="customer"/>
    <appearance entity="request" tag="request"/>
    <appearance entity="check" tag="check"/>
    <appearance entity="payment" tag="refund"/>
    <appearance relation="asks" part="asks"/>
    <appearance relation="checks" part="checks"/>
    <appearance relation="approves" part="approves"/>
  </appearances>
  <hooks>
    <hook tag="check" view="policy" caption="The refund policy"/>
    <hook id="into-the-process" tag="refund" dive="process"/>
  </hooks>
</excalidraw>
```

The first hook opens the view `policy` beside the tag `#check`, with a caption; the second
dives from the tag `#refund` into the view `process`. A hook is named by its `id`, otherwise
by what it hangs on: the first is `check`, the second `into-the-process`. Give a hook an
`id` when the tag's name would say less than the action, or when two hooks hang on the same
thing.

The views a hook opens are ordinary views of the document. Here `policy` is a small canvas
and `process` a BPMN process:

```xml
<canvas id="policy" size="1920, 1080">
  <appearances>
    <appearance entity="window" shape="rectangle" at="160, 400" size="700, 280" text="Within 30 days of delivery"/>
    <appearance entity="receipt" shape="rectangle" at="1060, 400" size="700, 280" text="With a receipt or an order number"/>
  </appearances>
</canvas>

<bpmn id="process" source="diagrams/refund.bpmn">
  <appearances>
    <appearance entity="payment" tag="payment"/>
    <appearance entity="ledger" part="DataStoreReference_ledger"/>
    <appearance relation="records" part="DataOutputAssociation_1"/>
  </appearances>
  <hooks>
    <hook id="rules" on="payment" view="policy" caption="What the payment checks"/>
  </hooks>
</bpmn>
```

The process has a hook of its own, `rules`, hung `on` its appearance `payment`: a view
entered by a dive has hooks too.

In YAML, a hook is a mapping in the list `hooks`, and `close` takes an empty mapping. These
are the views and the story of a document that compiles, its model left out:

```yaml
views:
  - id: system
    kind: canvas
    appearances:
      - {entity: service, shape: rectangle, at: [560, 440], size: [320, 160]}
      - {entity: database, shape: ellipse, at: [1080, 440], size: [240, 200]}
    hooks:
      - {on: database, view: schema, caption: What the database holds}
stories:
  - id: main
    scenes:
      - id: the-system
        view: system
        actions:
          - reveal: [service, database]
          - open: database
          - wait: 2s
          - close: {}
```

## Open a view beside the drawing

In a scene, `open` names a hook of the view on screen:

```xml
<scene id="the-policy" covers="follow-a-refund">
  <actions>
    <reveal target="checks check"/>
    <open hook="check"/>
  </actions>
</scene>
```

The camera moves to frame the region of `#check` and the place of its callout, and the
callout grows out of the region in 0.8 seconds, with the policy drawn whole inside it. The
region keeps an outline, and a line leads from it to the callout, so the eye finds what the
callout explains:

![The callout of the policy halfway open: the panel growing out of the outlined decision "Within 30 days?", the policy faint inside it, the caption under it](../../assets/drawings/hooks-callout-growing.jpg)

![The callout open: the decision outlined in blue, a leader line down to a panel that holds the two rules of the policy, and the caption "The refund policy" under it](../../assets/drawings/hooks-callout.jpg)

The callout stays open until the scene ends, unless a `close` closes it first or another
`open` replaces it. A scene that opens the same hook again keeps it open.

## Dive into a view, and rise back

`open` of a hook written with `dive` enters its view:

```xml
<scene id="the-payment" covers="follow-a-refund">
  <actions>
    <reveal target="approves payment"/>
    <open hook="into-the-process" duration="1.2s"/>
    <reveal target="payment records ledger"/>
    <spotlight target="payment"/>
  </actions>
</scene>
```

The camera zooms into the region of `#refund` while the process grows out of it; the
region's outline stays as a frame until the process fills the screen. The payment, which
both views show, moves from its box in the sketch to its task in the process. After the dive,
the actions act on the process: `reveal` and `spotlight` name its appearances.

![The dive: the camera close on the sketch, the outlined region holding the BPMN process growing out of it, the task "Pay back" moving to its place in the process](../../assets/drawings/hooks-dive.jpg)

`close` rises back. In the last scene, the story opens the process's own hook, closes it,
then closes again, which rises to the sketch, to where the camera was before the dive:

```xml
<scene id="back-to-the-sketch" covers="follow-a-refund">
  <actions>
    <open hook="rules"/>
    <close/>
    <close/>
  </actions>
</scene>
```

`close` closes the callout open, otherwise rises out of the last dive. A dive inside a dive
goes one level deeper, and each `close` climbs one level.

![The rise: the process shrinking back into the region of the payment while the sketch returns around it](../../assets/drawings/hooks-rise.jpg)

## Check it and read the plan

The whole document is [fixture 134](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/valid/134-hooks-open-a-view-and-dive),
with the sketch and the process beside it. Copy its folder, then validate and build it:

```console
$ lonely-chart validate document.lcl.xml
Checked 1 file: no problems.
$ lonely-chart build document.lcl.xml
Wrote `document.plan.json`.
Checked 1 file: no problems. Built 1 plan.
```

The view `journey` in the plan holds its hooks with their places: the region of `#check` and
the callout beside it, below the region, the first side of the order where it fits, and the
region of `#refund`:

```json
"hooks": [
  {"id": "check", "kind": "view", "target": "policy", "region": [980, 440, 200, 130],
   "caption": "The refund policy", "callout": [720, 610, 720, 405]},
  {"id": "into-the-process", "kind": "dive", "target": "process", "region": [1280, 460, 180, 90]}
]
```

The scenes hold the steps that `open` and `close` became. The `open` of a callout is an
`open-hook` step of 0.8 seconds, and the dive a `transition` with the effect `dive`, the
payment matched, and the region as its `anchor`:

```json
{"startMs": 500, "durationMs": 800, "easing": "ease-out", "action": "open-hook", "view": "journey", "hook": "check"}
{"startMs": 500, "durationMs": 1200, "easing": "ease-in-out", "action": "transition", "from": "journey", "to": "process",
 "effect": "dive", "matched": ["payment"], "reduced": {"effect": "crossfade", "durationMs": 200, "highlight": ["payment"]},
 "anchor": [1280, 460, 180, 90]}
```

`lonely-chart build --html document.lcl.xml` writes the offline file that plays it; the
pictures on this page come from it. With reduced motion, a callout fades in where it stands
and a dive or a rise is a short crossfade.

## Where the callout stands

The compiler sizes the callout to the view it shows, keeping its proportions: at most half
the width and two thirds of the height of the drawing's view. It places the callout 40 units
from the region, on the first side that holds it inside the view, in the order right, below,
left, above, trying a smaller callout on each side before the next. When no side holds it,
the callout stands to the right of the view, and the camera frames the region and the
callout together. The order is fixed, so the same document gives the same places everywhere
and a viewer learns where to look.

## When it goes wrong

The compiler checks the hooks first, then every path of the story. Here the hook's view is
written `polcy`:

```text
error[LCL-R091]: The document has no view `polcy` to open. Write `policy`.
  --> wrong/document.lcl.xml:40:33
   |
40 |         <hook tag="check" view="polcy" caption="The refund policy"/>
   |                                 ^^^^^
   = fix: replace it with `policy`

Checked 1 file: 1 error, 0 warnings, 0 info.
```

Once the view is corrected, the `open` of that scene, written `chek`, names no hook of the
view on screen:

```text
error[LCL-V023]: The view `journey`, on screen here, has no hook `chek`. Its hooks are `check` and `into-the-process`.
  --> wrong/document.lcl.xml:82:25
   |
82 |             <open hook="chek"/>
   |                         ^^^^

Checked 1 file: 1 error, 0 warnings, 0 info.
```

| What you see | Why | What to do |
|---|---|---|
| `` error[LCL-R090]: `drawings/refund.excalidraw` has no part tagged `chek` to hang this hook on. Write `check`. `` | The `tag`, `part` or `on` names nothing of the view, or a `tag` or `part` is written on a view that is not drawn from a file | Accept the fix, or hang the hook `on` an appearance |
| `` error[LCL-R091]: This hook opens `journey`, its own view: ... `` | The view or dive is not another view of the document | Name another view |
| `` error[LCL-R092]: This hook writes both `view` and `dive`, ... `` | Two anchors or two targets, none, two hooks of a view with the same name, or more than 64 hooks | Keep one of each; give one hook another `id` |
| `` error[LCL-R093]: The appearance `window` moves in a scene, ... `` | The hook hangs on an appearance that a `move` moves or that a signal places | Hang it on an appearance that stands still |
| `` error[LCL-V023]: The view `journey`, on screen here, has no hook `chek`. ... `` | Along some path, the view on screen there has no such hook | Open it once the story is in its view, or name one of the hooks listed |
| `` error[LCL-V024]: Nothing is open here to close: ... `` | `close` with no callout open and no dive to rise from | Remove it; a callout closes by itself at the end of its scene |
| `` error[LCL-V025]: The dives of this document go round: ... `` | A view dives, through others, back into itself | Remove one dive, or open that view beside with `view` |
| `` error[LCL-V026]: This dive is the fourth of a chain, ... `` | More than 3 dives from the top | Dive from a view higher up, or open it beside with `view` |

[Diagnostics](../../reference/diagnostics.md#lcl-r090-a-hook-hangs-on-nothing) explains each
code with an example.

## Limits

*   **The story opens hooks; a viewer cannot yet.** The hook marks on the drawing, opening a
    hook by a click or the keyboard, the breadcrumb of a dive, Escape, the outline's list
    **In this view** and the sheet of a small screen are build step 5 of
    [design 30](../../architecture/designs/30-drawings-with-hooks.md), not built.
*   **No image hook yet.** A hook that shows a picture beside the region, `image`, is build
    step 4b; today a hook opens a view.
*   **A collapsed subprocess does not dive by itself yet.** A BPMN file's drill-down diagrams
    are views you write, opened by a hook you write (decision 12 of the design, not built).
*   **No warnings for depth or size.** The didactic pass does not yet warn at a third dive,
    nor about a callout whose labels would be too small to read: the hard limit of 3 dives
    is checked.
*   **The place is fixed.** A callout's place is worked out once; a hook cannot hang on an
    appearance that moves.

## What was verified

On 2026-12-13 ([the note](../../verification/2026-12-13-hooks.md)): fixtures 134 to 136, the
runtime's and the renderer's tests of callouts, dives and rises, this page's example and its
two wrong versions, and the story played in Chrome, moment by moment.

## Related pages

*   [Draw a view from an Excalidraw file](draw-a-view-from-an-excalidraw-file.md),
    [a Draw.io file](draw-a-view-from-a-drawio-file.md) and
    [a BPMN file](draw-a-view-from-a-bpmn-file.md): the drawings that hooks hang on.
*   [The plan](../../reference/plan.md#a-hook): what a hook holds, and the steps `open-hook`
    and `close-hook`.
*   [The player](../../reference/player.md#a-hook-in-a-story): how a callout, a dive and a
    rise are drawn.
*   [Diagnostics](../../reference/diagnostics.md): `LCL-R090` to `LCL-R093` and `LCL-V023`
    to `LCL-V026`.
*   [Design 30](../../architecture/designs/30-drawings-with-hooks.md), decisions 11 to 16: why
    hooks work this way.

## History

| Date | What changed |
|---|---|
| 2026-12-13 | First written, with hooks that open a view and dive ([design 30](../../architecture/designs/30-drawings-with-hooks.md), build step 4). |
