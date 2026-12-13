---
title: "Import an Excalidraw library"
type: guide
area: libraries
date: 2026-12-12
summary: "Turn an Excalidraw library into a new asset set with tools/import_excalidrawlib.py, read what the import changed, list the set in the reference and pass make assets."
---

# Import an Excalidraw library

An Excalidraw library, a `.excalidrawlib` file, holds drawings someone made in Excalidraw:
icons, shapes, small diagrams. `tools/import_excalidrawlib.py` turns one into a new asset set
under `libraries/assets/`, one SVG for each drawing, drawn clean in the theme's color. This
page imports a library step by step, reads what the import changed, and ends with a set that
`make assets` accepts. It is for a maintainer adding an official set.

A document places the drawings of an imported set with `asset`
([Place an asset on a canvas](../language/place-an-asset.md)); a new set is also added to the
list the compiler carries ([Add an asset to a set](add-an-asset.md#compile-it-into-the-compiler)).

## What it does

```mermaid
flowchart LR
    lib["library.excalidrawlib<br/>items of elements"] --> read["read: limits,<br/>version 1 or 2"]
    read --> draw["draw each item:<br/>paths in currentColor,<br/>words and images dropped"]
    draw --> check["tools/check_content.py<br/>on a hidden folder"]
    check --> set["libraries/assets/&lt;set&gt;/<br/>manifest.xml, README, SVG files"]
    draw --> report["the report:<br/>what changed in each item"]
```

The diagram reads left to right: the importer reads the library within its limits, draws
each item as an asset may be drawn, checks the set it wrote in a hidden folder and moves it
into place whole. What it could not keep is in the report, never silently lost.

An asset holds only shapes in the theme's color, so an import changes the drawings:

| In the library | In the set |
|---|---|
| Shapes, lines, arrows, free drawing | Paths drawn clean, with the set's stroke of 2 |
| Colors | The theme's color; a fill becomes a pale fill under the shape |
| The hand-drawn wobble | Clean lines |
| Words | Dropped, and quoted in the report |
| Images, frames, links | Dropped, and named or counted in the report |

The full table is in [the reference](../../reference/assets.md#how-an-item-is-drawn).

## Choose the library and its license

Take a library whose license allows it: `CC0-1.0`, `CC-BY-4.0` with its attribution, or a
license of `deny.toml` such as MIT ([decision record 9](../../architecture/decisions/0009-the-product-is-open-source-under-the-mit-license.md)).
Note where it comes from and who made it: a library from outside records both. Prefer a
library of generic drawings to one of product logos, which are trademarks.

## Import it

Give the file, the name of the new set, and the license. This run imports the library of
the tests, which holds one item of each case, into a set named `every-case`:

```bash
uv run python tools/import_excalidrawlib.py \
  tests/conformance/excalidraw-library/every-case.excalidrawlib \
  --set every-case --license CC0-1.0 --tag sample
```

```text
every-case.excalidrawlib: item 2 "Decision" as `decision`: the hachure fill of a `diamond` is drawn as a pale fill.
every-case.excalidrawlib: item 7 "Labeled box" as `labeled-box`: the text "Server <b>A</b>" is dropped; an asset holds only shapes.
every-case.excalidrawlib: item 8 "Picture": refused: nothing is left to draw.
every-case.excalidrawlib: item 9 "Colors & widths" as `colors-widths`: 1 deleted element is left out; 1 link is dropped; the hand-drawn strokes are drawn clean; its 2 colors become one, the theme's; say in the story what they told apart; its 2 widths of stroke become one, of 2.
every-case.excalidrawlib: item 10 "Box" as `box-2`: its id is `box-2`, since `box` was taken.
Imported 9 of 10 items into libraries/assets/every-case: 1 refused, 4 changed.
Add these rows to docs/reference/assets.md:
### lonely-chart/every-case 0.1.0

| Id | Title | Tags |
|---|---|---|
| `box` | Box | box, sample |
| `decision` | Decision | decision, sample |
...
```

Each line names an item and what the import changed in it; an item that changed nothing has
no line. The item "Picture" held only an image, so nothing was left to draw and it was
refused. The others are in `libraries/assets/every-case/`, with their entries in its
`manifest.xml`, one `<asset>` a line, which names the XSD of the checkout relative to the
folder of the set, so an editor checks it
([the manifest of an asset set](../../reference/asset-manifest.md)):

```xml
  <asset id="box" file="box.svg" title="Box" tags="box sample" sha256="76dd33df28f3a992e4cf8e9c72386e41937b0a6dfa75ca1629579ba5c81e5960"/>
  <asset id="decision" file="decision.svg" title="Decision" tags="decision sample" sha256="675862345fe593fd77203897f91a867b70585acefed97b19ae9152d091589a1c"/>
```

The diamond of "Decision", whose hachure fill became a pale fill, is this file:

```xml
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 87" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
  <path d="M60 2L118 43.4L60 84.9L2 43.4Z" fill="currentColor" stroke="none" opacity="0.15"/>
  <path d="M60 2L118 43.4L60 84.9L2 43.4Z" vector-effect="non-scaling-stroke"/>
</svg>
```

A library from outside also takes `--source` and `--author`, and `--attribution` under
`CC-BY-4.0`. Under a license whose text travels with the drawings, such as MIT or Apache 2.0,
it takes `--license-file`, the license as the library's author wrote it, which the importer
writes into the set's `LICENSE`. `--report report.json` writes the same findings as JSON, with the library's
sha256 and the elements of each item by type.

## Read what changed

Open the set's `README.md`: its table "What the import changed" has one row for each asset,
and "Items not imported" one for each refusal. Look at the drawings in both themes, for
instance in the showroom's section of assets, and ask of each change:

*   **Did the words carry the meaning?** A labeled box is now a box. Put the words in the
    story, as the label of the appearance.
*   **Did the colors tell parts apart?** They are one color now. If the drawing no longer
    reads, leave the item out.
*   **Is the drawing still the right size?** Every drawing is scaled so its longer side is 120
    units; a line of three boxes is wide and short.

To change a drawing, change the library and import it again into a new folder, then replace
the old one. Do not edit the SVG files by hand: the set would no longer be its library's
import.

## List it in the reference and check it

Paste the rows the import printed into
[the reference of the asset sets](../../reference/assets.md#the-sets), under a sentence that
says what the set is for, then run the check:

```bash
make assets
```

```text
uv run --with ruamel.yaml==0.19.1 python tools/check_content.py --reference docs/reference/assets.md --reference docs/reference/icon-catalog.md --reference docs/reference/badge-catalog.md --reference docs/reference/logo-catalog.md
Checked 8 asset sets with 8489 assets: no problems.
```

The count is the seven sets of the repository and the nine assets of `every-case`.

The set `lonely-chart/infrastructure` was made this way, from a library drawn for the project
that the tests keep, `tests/conformance/excalidraw-library/infrastructure.excalidrawlib`:

![The eight assets of lonely-chart/infrastructure in the light theme, each in a pale square with its id below: cable, a wavy line between two plugs; cloud, an outline with three lobes and a flat bottom; computer, a monitor on a stand; container, an isometric cube; lock, a padlock with a keyhole; queue, three rounded boxes and an arrow; server, a rack of three units, each with a line and a dot; user, a head above shoulders.](../../assets/libraries/infrastructure-light.png)

## When it goes wrong

| What you see | Why | What to do |
|---|---|---|
| ``not imported: the folder `every-case` already exists; import into a new set.`` | The importer never writes into a set | Choose another name, or remove the old folder first |
| `not imported: an asset under MIT comes from outside: give --source and --author.` | A library from outside records its origin | Give both |
| `not imported: an asset under MIT travels with the text of its license: give --license-file, the library's license as its author wrote it.` | The text of MIT, Apache 2.0 and the like travels with every page the product builds | Save the library's license to a file and give it |
| ``refused: the key `type` appears twice in one object.`` | The file is broken or was changed by hand | Export the library again from Excalidraw |
| `refused: it has more than the 4194304 bytes a library may have.` | The file is larger than any library of shapes | Split it, or leave out its images |
| `item 3 "Logo": refused: nothing is left to draw.` | The item held only words or an image | Draw it with shapes, or leave it out |
| `item 5 "Rack": refused: element 2, a `line`: it has 5001 points, more than the 5000 an element may have.` | A free drawing too detailed to be an asset | Simplify it in Excalidraw |

Every refusal is listed in [the reference](../../reference/assets.md#what-it-refuses).

## Limits

*   **A maintainer tool, not a command of the product.** The studio cannot import a library;
    its asset drawer offers the official sets only, an imported one once it is added to them
    ([design 24](../../architecture/designs/24-excalidraw-libraries.md#6-open-questions)).
*   **No words in an asset.** Text is dropped; a drawing whose meaning is in its words does
    not survive the import.
*   **One stroke and one color.** What widths and colors told apart is lost.
*   **No hand-drawn look.** The drawings are clean, as the other sets are.

## Related pages

*   [The asset sets](../../reference/assets.md#the-importer-of-excalidraw-libraries): the
    options, the drawing of each element, the refusals.
*   [Add an asset to a set](add-an-asset.md): to draw one asset by hand.
*   [Design 24](../../architecture/designs/24-excalidraw-libraries.md) and
    [decision record 30](../../architecture/decisions/0030-an-excalidraw-library-is-imported-by-a-maintainer-tool.md):
    why the importer works this way.

## History

| Date | What changed |
|---|---|
| 2026-12-13 | Correction: the manifest names the XSD relative to the folder the set is written in, wherever it is in the repository; it named the folder of a set of `libraries/assets/` whatever the folder. |
| 2026-12-13 | The import writes `manifest.xml` and needs no ruamel.yaml; the example was run again ([decision record 45](../../architecture/decisions/0045-the-manifest-of-an-asset-set-is-xml-checked-by-an-xsd-of-its-own.md)). |
| 2026-12-12 | `--license-file`, which a library under MIT or Apache 2.0 needs. |
| 2026-12-12 | The asset drawer offers the official sets only. |
| 2026-12-12 | A document places the drawings of a set ([decision record 35](../../architecture/decisions/0035-a-document-places-an-asset-of-an-imported-set.md)). |
| 2026-12-12 | First written, with the importer and the set `lonely-chart/infrastructure`. |
