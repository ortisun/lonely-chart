---
title: "Open a hook of a drawing"
type: guide
area: language
date: 2026-12-13
summary: "Hang hooks on the tags of a drawing or on an appearance, and let the story open a view or a picture beside it or dive into another view, then close it and rise back."
---

# Open a hook of a drawing

A drawing you already have, an Excalidraw sketch, a Draw.io diagram or a BPMN process, can
be the overview of a story that goes deeper where it needs to. You hang a **hook** on a tag
of the drawing, and when the story reaches that place it pulls in another view or a
picture: drawn whole in a **callout** beside the tagged region, or, for a view, entered by a
**dive**, a zoom into the region while the other view grows out of it. `close` puts the
callout away, or rises back to the drawing. This page builds a story over a refund: a sketch
of the journey whose decision opens the refund policy beside it, and whose payment dives
into the BPMN process that pays the refund back. Then it shows a picture at each step, a
screenshot of the form and a scan of the receipt, and explains what the compiler checks and
what it reports.

## What it does

A view of any kind lists its hooks under `hooks`. Each hook hangs on one thing and opens one
other view of the document:

*   **What it hangs on.** `tag`, the parts of the drawing a tag marks; `part`, one part of
    the drawing by its id; or `on`, an appearance of the view, so a canvas or a Mermaid view
    has hooks too.
*   **What it opens.** `view`, a view drawn whole in a callout beside the region; `image`, a
    PNG, JPEG or WebP picture of the document's folder shown in a callout; or `dive`, a view
    entered by a zoom into the region: a sub-diagram.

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

A BPMN view has hooks you do not write: each collapsed subprocess whose file has a diagram
of its own dives into it, by the subprocess's `id`, as `<open hook="SubProcess_return"/>`.
A hook you write on the subprocess takes its place.
[Draw a view from a BPMN file](draw-a-view-from-a-bpmn-file.md#dive-into-a-subprocess)
shows how.

## Show a picture beside the drawing

A step often reads better with what it looks like: the form a customer fills in, the receipt
a check reads. A hook written with `image` shows a picture of the document's folder in its
callout. Its `caption` is required: it is the picture's text alternative, which a screen
reader and the outline read, so write what the picture shows.

```xml
<hooks>
  <hook id="the-form" tag="request" image="screens/refund-form.png" caption="The form the customer fills in"/>
  <hook id="the-receipt" tag="check" image="screens/receipt.jpg" caption="The receipt the check reads"/>
  <hook id="the-ledger" tag="refund" image="screens/ledger.webp" caption="The line the payment adds to the ledger"/>
</hooks>
```

A scene opens it with `open`, as it opens a view:

```xml
<scene id="the-request" view="journey" covers="see-each-step">
  <actions>
    <reveal target="customer asks request"/>
    <open hook="the-form"/>
  </actions>
</scene>
```

The callout takes the proportions of the picture and grows out of the region in 0.8
seconds, the picture fading in as it grows:

![The callout of the form halfway open: the picture of the form growing out of the outlined box "Ask for a refund", half transparent, its caption under it](../../assets/drawings/hooks-image-form-growing.jpg)

![The callout open: the picture of the form, with its fields and its button, beside the outlined box, and the caption "The form the customer fills in" centered under it](../../assets/drawings/hooks-image-form.jpg)

![The last scene: the picture of the ledger, with its new line highlighted, beside the outlined task "Pay back"](../../assets/drawings/hooks-image-ledger.jpg)

What a picture may be, and why:

| The picture | What the compiler does | Why |
|---|---|---|
| A PNG, a JPEG or a WebP file, its name ending in `.png`, `.jpg`, `.jpeg` or `.webp` | Reads it, and checks that its first bytes are those of the type its name says | The browser draws these three everywhere, and a name that lies about the bytes would let one file pass for another |
| Up to 2 MiB, 8,192 pixels a side and 16,777,216 pixels | Shows it | A browser holds a picture decoded, 4 bytes a pixel; the plan's images together stop at 16 MiB and 67,108,864 pixels |
| With EXIF, XMP, a text chunk, a comment or Photoshop's data | Shows a copy without them, and warns with `LCL-R095` | A photograph's EXIF can hold where and when it was taken, which a shared story should not carry without the author knowing |
| An SVG drawing | Refuses it with `LCL-R094` | An SVG can hold a script and links; a drawing enters a story as an asset of a set, which is sanitized |
| An animated PNG or WebP | Refuses it with `LCL-R094` | Its motion would play on the browser's clock, outside the story's, and past reduced motion |
| A JPEG whose EXIF orientation is not 1 | Refuses it with `LCL-R094` | The copy leaves the EXIF out, so the picture would be drawn turned |

The plan lists what each picture is, never its bytes:

```json
"images": [
  {"path": "screens/ledger.webp", "type": "image/webp", "width": 720, "height": 400},
  {"path": "screens/receipt.jpg", "type": "image/jpeg", "width": 560, "height": 420},
  {"path": "screens/refund-form.png", "type": "image/png", "width": 800, "height": 520}
]
```

The bytes travel beside the plan: `build --html` puts the cleaned copy of each picture in the
offline file, and `serve` in the page it sends. A plan played alone, dropped on the player
without its pictures, shows the caption and the words "The image is not with this plan." in
the callout. The whole document is
[fixture 137](https://github.com/ortisun/lonely-chart/tree/develop/tests/fixtures/valid/137-hook-opens-an-image),
with its three pictures.

## Open it by hand

Every hook a view declares is also open to the viewer, with no line more in the document.
When the story is paused, the player draws a round mark at the top-right corner of each
hook's region, and lists the hooks under **In this view** in its outline. A click on a mark,
or Enter with the keyboard's ring on it, opens the hook; Escape closes it again, and a dive
shows a breadcrumb that rises back. In fixture 134 the marks of the sketch read "Diagram: The
refund policy" and "Zoom into: Process": the caption names a callout, and the title of the
view names a dive, so give a hook a `caption` that says what it shows. How a viewer uses the
marks, with the keys and what a screen reader hears, is in
[Play a story](../player/play-a-story.md#open-the-hooks-of-a-drawing).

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
| `` error[LCL-R092]: This hook writes both `view` and `dive`, ... `` | Two anchors or two targets, none, two hooks of a view with the same name, more than 64 hooks, or an image hook with no `caption` | Keep one of each; give one hook another `id`; write what the picture shows |
| `` error[LCL-R093]: The appearance `window` moves in a scene, ... `` | The hook hangs on an appearance that a `move` moves or that a signal places | Hang it on an appearance that stands still |
| `` error[LCL-R094]: The image `screens/diagram.svg` cannot be shown: it is an SVG drawing, ... `` | The picture is not a PNG, JPEG or WebP file, its bytes are not those of its type, it is too large, animated or turned, or the plan's images together pass their limits | Export it again as the message says |
| `` warning[LCL-R095]: The image `screens/receipt.jpg` carries EXIF, ... `` | The picture carries metadata, which the copy in the plan leaves out | Nothing, if the copy is what you want; save the picture without it to quiet the warning |
| `` warning[LCL-R096]: The image `screens/form.png` was not read here: ... `` | A compiler in a page, such as the studio's, was given the picture's path and not its bytes | Nothing; play the offline file or `serve`, which carry it |
| `` error[LCL-V023]: The view `journey`, on screen here, has no hook `chek`. ... `` | Along some path, the view on screen there has no such hook | Open it once the story is in its view, or name one of the hooks listed |
| `` error[LCL-V024]: Nothing is open here to close: ... `` | `close` with no callout open and no dive to rise from | Remove it; a callout closes by itself at the end of its scene |
| `` error[LCL-V025]: The dives of this document go round: ... `` | A view dives, through others, back into itself | Remove one dive, or open that view beside with `view` |
| `` error[LCL-V026]: This dive is the fourth of a chain, ... `` | More than 3 dives from the top | Dive from a view higher up, or open it beside with `view` |

A picture is checked when it is read. Here the receipt is replaced by an SVG drawing:

```text
error[LCL-R094]: The image `screens/diagram.svg` cannot be shown: it is an SVG drawing, and a drawing enters a story as an asset of a set, which is sanitized: export it as a PNG, or add it to a set.
  --> wrong/document.lcl.xml:37:51
   |
37 |         <hook id="the-receipt" tag="check" image="screens/diagram.svg" caption="The receipt the check reads"/>
   |                                                   ^^^^^^^^^^^^^^^^^^^

Checked 1 file: 1 error, 0 warnings, 0 info.
```

A photograph with EXIF is shown, without it, and the compiler says so:

```text
warning[LCL-R095]: The image `screens/receipt.jpg` carries EXIF, which the plan's copy leaves out, so a picture does not carry where, when and with what it was made.
  --> wrong3/document.lcl.xml:37:51
   |
37 |         <hook id="the-receipt" tag="check" image="screens/receipt.jpg" caption="The receipt the check reads"/>
   |                                                   ^^^^^^^^^^^^^^^^^^^

Checked 1 file: 0 errors, 1 warning, 0 info.
```

[Diagnostics](../../reference/diagnostics.md#lcl-r090-a-hook-hangs-on-nothing) explains each
code with an example.

## Limits

*   **A picture plays where its bytes travel.** The offline file and `serve` carry them; a
    plan dropped on the player alone, a bundle (`.lcpkg`) and the studio do not yet, and show
    the caption with the words "The image is not with this plan."; the studio's compiler
    warns with `LCL-R096`. The PDF export refuses a scene that holds a picture.
*   **No GIF, AVIF or SVG picture.** A picture is a PNG, a JPEG or a WebP file; a drawing
    enters as an asset of a set.
*   **No warnings for depth or size.** The didactic pass does not yet warn at a third dive,
    nor about a callout whose labels would be too small to read: the hard limit of 3 dives
    is checked.
*   **The place is fixed.** A callout's place is worked out once; a hook cannot hang on an
    appearance that moves.

## What was verified

On 2026-12-13 ([the note](../../verification/2026-12-13-hooks.md)): fixtures 134 to 136, the
runtime's and the renderer's tests of callouts, dives and rises, this page's example and its
two wrong versions, and the story played in Chrome, moment by moment. On the same day
([the note on pictures](../../verification/2026-12-13-image-hooks.md)): fixtures 137 and 138,
the copy without metadata in both offline files, the section on pictures and its wrong
versions, and the three pictures played in Chrome. On 2026-12-14
([the note on drill-downs](../../verification/2026-12-14-bpmn-drill-downs.md)): fixture 139,
two levels of drill-downs dived and risen in Chrome. On the same day
([the note on the refund journey](../../verification/2026-12-14-the-refund-journey.md)): the
golden presentation, eight scenes over an Excalidraw sketch, a picture, a Draw.io drawing
and a BPMN process, played in Chrome and on a phone.

## Related pages

*   [A refund, from the sketch to the process](../../../examples/golden/refund-journey/README.md):
    a whole story told over hooks, from one sketch to a process two levels deep, to read or
    copy from.

*   [Draw a view from an Excalidraw file](draw-a-view-from-an-excalidraw-file.md),
    [a Draw.io file](draw-a-view-from-a-drawio-file.md) and
    [a BPMN file](draw-a-view-from-a-bpmn-file.md): the drawings that hooks hang on.
*   [The plan](../../reference/plan.md#a-hook): what a hook holds, and the steps `open-hook`
    and `close-hook`.
*   [Play a story](../player/play-a-story.md#open-the-hooks-of-a-drawing): how a viewer opens
    the hooks by hand.
*   [The player](../../reference/player.md#a-hook-in-a-story): how a callout, a dive and a
    rise are drawn.
*   [Diagnostics](../../reference/diagnostics.md): `LCL-R090` to `LCL-R096` and `LCL-V023`
    to `LCL-V026`.
*   [Design 30](../../architecture/designs/30-drawings-with-hooks.md), decisions 11 to 18: why
    hooks and their pictures work this way.

## History

| Date | What changed |
|---|---|
| 2026-12-13 | First written, with hooks that open a view and dive ([design 30](../../architecture/designs/30-drawings-with-hooks.md), build step 4a). |
| 2026-12-13 | Hooks that show a picture, the limits and the cleaning of pictures, `LCL-R094` to `LCL-R096` (build step 4b). |
| 2026-12-14 | The hooks of a BPMN view that no line writes, its drill-downs (build step 4c); `open` is checked in a document with no hook. |
| 2026-12-14 | A viewer opens every hook by hand, from its mark, the keyboard or the outline (build step 5): the limit that said a viewer could not is gone, and "Open it by hand" points to the player's guide. |
| 2026-12-14 | The golden presentation of a refund journey, a whole story over hooks, under "What was verified" and the related pages. |
