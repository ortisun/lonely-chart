---
title: "Place an asset on a canvas"
type: guide
area: language
date: 2026-12-12
summary: "Import an asset set, draw a box of a canvas view with one of its drawings, color it with the theme, read the drawing in the plan, and correct what the compiler reports."
---

# Place an asset on a canvas

The asset sets of `libraries/assets/` hold drawings an author places in a story: shapes,
marks that point and group, and infrastructure such as a server, a user or a lock. You
import a set once at the top of a document and draw a box with one of its drawings, so a
server looks like a server without a picture of your own. This page imports
`lonely-chart/infrastructure`, draws three boxes with it, and corrects what the compiler
reports when a name is wrong.

## What it does

An import names the set and the version your document was written for. The compiler holds
the official sets, as it holds the official libraries, so it reads no file. An appearance
that writes `asset: <alias>.<identifier>` is drawn by that drawing, fitted into its box with
its proportions kept, in the color of its `stroke` or of the theme, and its `text` stands
under the drawing ([decision record 35](../../architecture/decisions/0035-a-document-places-an-asset-of-an-imported-set.md)).

```mermaid
flowchart LR
    import["imports:<br/>assets: lonely-chart/infrastructure"] --> set["the set,<br/>compiled into the compiler"]
    appearance["asset: infrastructure.server"] --> set
    set --> plan["the plan's assets:<br/>the drawing as paths"]
    plan --> player["the player fits the paths<br/>into the box"]
```

The import and the appearance on the left are what you write; the compiler finds the set,
reads the drawing into paths, and the player draws them in the box.

## Import the set and draw a box

1.  Add the set to `imports`, with the version of [the asset sets](../../reference/assets.md):

    ```yaml
    imports:
      - assets: lonely-chart/infrastructure
        version: 0.1.0
    ```

2.  In a canvas view, write `asset` on an appearance, after the alias of the set, which is
    the last part of its name:

    ```yaml
    - {entity: server, asset: infrastructure.server, at: [680, 110], size: [120, 140], text: Server}
    ```

3.  Check it with `lonely-chart validate`.

The names of every drawing, as a document writes them, are in the section Assets of
[the showroom](../player/browse-the-showroom.md) and in [the asset sets](../../reference/assets.md).

## A worked example

Fixture 60, `tests/fixtures/valid/60-asset-on-a-canvas/document.lcl`, draws a user asking a
server, and a padlock of its own:

```yaml
imports:
  - assets: lonely-chart/infrastructure
    version: 0.1.0

model:
  entities:
    - {id: user, title: User}
    - {id: server, title: Server}
  relations:
    - {id: asks, from: user, to: server, label: GET /}

views:
  - id: request
    kind: canvas
    size: [960, 400]
    appearances:
      - {entity: user, asset: infrastructure.user, at: [120, 120], size: [120, 140], text: User}
      - {entity: server, asset: infrastructure.server, at: [680, 110], size: [120, 140], text: Server}
      - {relation: asks}
      - {id: lock, asset: infrastructure.lock, at: [450, 40], size: [60, 70], stroke: accent}
```

Checked and built in a copy of its folder:

```console
$ lonely-chart validate document.lcl
Checked 1 file: no problems.
$ lonely-chart build document.lcl
Wrote `document.plan.json`.
Checked 1 file: no problems. Built 1 plan.
```

The plan lists each drawing once, under the name the appearances write, in the order they
first use it: `infrastructure.user`, `infrastructure.server`, `infrastructure.lock`. The
server's entry begins:

```json
{
  "id": "infrastructure.server",
  "set": "lonely-chart/infrastructure",
  "version": "0.1.0",
  "title": "Server",
  "license": "CC0-1.0",
  "drawing": {
    "view_box": [0.0, 0.0, 101.0, 120.0],
    "stroke_width": 2.0,
    "paths": [
      {
        "d": "M26.2 2 L74.5 2 C87.87 2 98.7 12.83 98.7 26.2 L98.7 93.8 C98.7 107.17 87.87 118 74.5 118 L26.2 118 C12.83 118 2 107.17 2 93.8 L2 26.2 C2 12.83 12.83 2 26.2 2 Z",
        "filled": false,
        "stroked": true
      },
```

The rounded corners of the file's arcs are now cubic curves `C`, the only curves a plan
holds. Played, the scene draws the user and the server in the line color of the theme, the
connector between their boxes, and the padlock in the accent color:

![The canvas of fixture 60 in the light theme: a user on the left, a server on the right with three slots, the connector GET / between them, and a blue padlock above, each label under its drawing](../../assets/language/asset-on-a-canvas-light.jpg)

## Color, size and text

| Key | What it does to an asset |
|---|---|
| `size` | The box the drawing is fitted into, its proportions kept and centered; 200 by 80 when absent |
| `stroke` | The color of every path: a quoted hexadecimal, or a word of the theme such as `accent` or `muted`, which follows the light and dark themes |
| `stroke-width` | The width of its lines, in scene units; the drawing's own width when absent |
| `text` | A label under the drawing, which may run nearly twice as wide as the box |
| `rotate` | Turns the box and its drawing |

A word of the theme keeps the contrast of both themes; a hexadecimal is drawn as written in
both, so check it against the dark canvas too.

## When it goes wrong

Fixtures 61 to 63 hold every refusal. Fixture 63 gives:

```text
error[LCL-R006]: `lonely-chart/annotations` 0.2.0 is not available: the asset set is at version 0.1.0. Ask for `0.1.0`, and check the set's history for what changed.
error[LCL-R001]: `annotations` is an asset set, and `component` takes a component of a library. Draw the entity with the asset in its appearance, as `asset: annotations.callout-rounded`.
error[LCL-R001]: `networking` is a library of components, and `asset` takes an asset of a set. Import the set with `assets:`, or give the entity the component.
error[LCL-R001]: No asset set of this document is imported as `annotation`. Did you mean `annotations`?
error[LCL-R001]: `check` names no asset set. Write it after the alias of its set, as `annotations.check`.
```

| What you see | Why | What to do |
|---|---|---|
| `LCL-R060` There is no asset set | The name is not one the compiler holds | Use the name the message offers, or one of [the asset sets](../../reference/assets.md) |
| `LCL-R001` The asset set imported as `x` has no asset | The set holds no drawing of that name | Use the nearest name the message offers |
| `LCL-S017` An appearance is drawn by its `shape` or by an `asset` | The appearance also writes `shape`, `fill`, `from`, `to`, `connector` or `relation` | Remove the key the message names |
| `LCL-S018` An import brings one thing | An import names a library and a set at once | Write one import for each |

Each code is in [the diagnostics](../../reference/diagnostics.md).

## Limits

*   **Only the official sets.** A set of your own, or an SVG of your own beside the
    document, cannot be placed yet; the compiler holds the sets of `libraries/assets/`.
*   **An asset is a box of a canvas view.** A Mermaid view draws its own boxes, and a
    relation is a line, so neither takes an asset.
*   **One color a drawing.** Every path takes the stroke; a drawing is never in two colors.
*   **No change of drawing in a scene.** `set-state` changes the text of a component, not
    the asset of a box.

## Related pages

*   [The asset sets](../../reference/assets.md): every set, its rules and its drawings.
*   [Add an asset to a set](../libraries/add-an-asset.md): draw a new one and check it.
*   [Use a component from a library](use-a-library.md): the import of a library, which an
    import of a set follows.
*   [The plan](../../reference/plan.md): the `assets` of a plan, key by key.

## History

| Date | Change |
|---|---|
| 2026-12-12 | Written, with fixtures 60 to 63 ([the note](../../verification/2026-12-12-assets-on-a-canvas.md)). |
