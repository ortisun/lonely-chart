---
title: "Add an asset to a set"
type: guide
area: libraries
date: 2026-12-11
summary: "Draw an SVG that takes its color from the theme, add its entry and checksum to the set's manifest.xml, list it in the reference, and read what make assets reports."
---

# Add an asset to a set

An asset is a small drawing, such as a cylinder for a database or a callout for a note,
that the studio's asset drawer offers to authors. Assets live in sets under
`libraries/assets/`, and every file of a set has an entry in its manifest with its license
and checksum. This page adds a `queue` shape to the `shapes` set, step by step, and shows
what `make assets` reports at each step until it passes.

A document places an asset of a set after importing the set
([Place an asset on a canvas](../language/place-an-asset.md)), and the studio's asset drawer
offers it once the compiler carries it ([Place an asset from the drawer](../studio/place-an-asset-from-the-drawer.md)).

## What it does

`make assets` reads every set of `libraries/assets/` and compares three things that must
agree: the files of the folder, the entries of its `manifest.xml`, and the tables of
[the reference of the asset sets](../../reference/assets.md). It also reads each SVG and
refuses anything but shapes that take their color from the theme. `make xml` checks the
manifest against its XSD
([the manifest of an asset set](../../reference/asset-manifest.md)).

```mermaid
flowchart LR
    svg["queue.svg"] --> check["make assets"]
    manifest["manifest.xml:<br/>id, title, tags, sha256"] --> check
    page["docs/reference/assets.md:<br/>one row per asset"] --> check
    check -- "they agree" --> pass["Checked 7 asset sets"]
    check -- "they differ" --> problem["one line per problem,<br/>exit status 1"]
```

The diagram shows the three sources the check compares. A file, its entry and its row are
added together, in the same commit, or the check fails.

## Draw the file

Draw the asset in a vector editor or by hand, on a `viewBox` sized to the shape, and leave
the color to the theme: `fill` and `stroke` are `currentColor` or `none`. Use the stroke of
the set (2 for shapes, 3 for annotations) with `vector-effect="non-scaling-stroke"`, so the
line keeps its width at any size. Save it as `libraries/assets/shapes/queue.svg`:

```xml
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 80" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
  <rect x="2" y="2" width="116" height="76" rx="12" vector-effect="non-scaling-stroke"/>
  <path d="M40 2 V78 M64 2 V78 M88 2 V78" vector-effect="non-scaling-stroke"/>
</svg>
```

Remove what an editor adds beyond shapes: a `style`, an `id`, a `class`, metadata or an
embedded image are refused (the rules are in
[what an SVG of a set holds](../../reference/assets.md#what-an-svg-of-a-set-holds)).

Run the check:

```bash
make assets
```

```text
shapes/queue.svg: the file has no entry in manifest.xml. Add an entry with its id, title, tags and sha256, or remove the file.
1 problem in 7 asset sets.
```

The file is there, and the manifest does not know it yet.

## Add its entry

Compute the checksum of the file:

```bash
shasum -a 256 libraries/assets/shapes/queue.svg
```

```text
adba2a897a8673732ce5754532719925026064be2ecd368c28a8d368beaf844e  libraries/assets/shapes/queue.svg
```

Add an `<asset>` on one line before `</manifest>` in `libraries/assets/shapes/manifest.xml`,
and raise the `version` of the set to 0.2.0, because a new asset is a new feature of the set:

```xml
<?xml version="1.0" encoding="UTF-8"?>
<manifest xmlns="https://github.com/ortisun/lonely-chart/asset-manifest/1.0"
          xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
          xsi:schemaLocation="https://github.com/ortisun/lonely-chart/asset-manifest/1.0 ../../../packages/contracts/asset-manifest-1.0.xsd"
          set="lonely-chart/shapes" version="0.2.0" license="CC0-1.0">
  <!-- ... the entries already there -->
  <asset id="queue" file="queue.svg" title="Queue" tags="queue buffer messaging" sha256="adba2a897a8673732ce5754532719925026064be2ecd368c28a8d368beaf844e"/>
</manifest>
```

The `title` says what the asset shows, for a search and for a person who cannot see it. The
`tags` are the words a search should find it by, separated by spaces. Your own drawing takes
the set's license, `CC0-1.0`; an asset you did not draw also records its `license`, `source`
and `author`. Every attribute an entry may take is in
[`<asset>`](../../reference/asset-manifest.md#asset). An editor that reads
`xsi:schemaLocation`, such as Visual Studio Code with the XML extension of Red Hat, checks the
entry as you type it. Check it against the XSD:

```bash
xmllint --noout --nonet --schema packages/contracts/asset-manifest-1.0.xsd libraries/assets/shapes/manifest.xml
```

```text
libraries/assets/shapes/manifest.xml validates
```

## List it in the reference

The check now finds the reference out of date:

```text
assets.md and icon-catalog.md and badge-catalog.md and logo-catalog.md: the sets are ['lonely-chart/annotations 0.1.0', 'lonely-chart/badges 0.1.0', 'lonely-chart/icons 0.1.0', 'lonely-chart/infrastructure 0.1.0', 'lonely-chart/logos 0.1.0', 'lonely-chart/messaging 0.1.0', 'lonely-chart/shapes 0.1.0'], while the manifests give ['lonely-chart/annotations 0.1.0', 'lonely-chart/badges 0.1.0', 'lonely-chart/icons 0.1.0', 'lonely-chart/infrastructure 0.1.0', 'lonely-chart/logos 0.1.0', 'lonely-chart/messaging 0.1.0', 'lonely-chart/shapes 0.2.0'].
1 problem in 7 asset sets.
```

In `docs/reference/assets.md`, change the heading of the set to
`### lonely-chart/shapes 0.2.0`. The check then names the row that is missing:

```text
assets.md and icon-catalog.md and badge-catalog.md and logo-catalog.md: the set `lonely-chart/shapes` has no row for `queue: Queue: queue, buffer, messaging`.
1 problem in 7 asset sets.
```

Add the row at the same place as the entry in the manifest, the end of the table:

```markdown
| `queue` | Queue | queue, buffer, messaging |
```

Then add a line for version 0.2.0 to the history of `libraries/assets/shapes/README.md` and a
row to the history of the reference page. The check passes:

```text
Checked 7 asset sets with 8481 assets: no problems.
```

## Place it in a document

The compiler holds every drawing of every set, so a document can place it without reading a
file ([decision record 35](../../architecture/decisions/0035-a-document-places-an-asset-of-an-imported-set.md)).
Its build script, `crates/lcl/build.rs`, reads the folders of `libraries/assets/` with their
manifests, so the new file needs no line of code: the next build compiles it in, and reading
the manifest checks it again. Import the set at its new version and place the asset:

```yaml
lcl: 1.0
document:
  id: queue
  title: A queue
imports:
  - {assets: lonely-chart/shapes, version: 0.2.0}
views:
  - id: canvas
    kind: canvas
    size: [400, 300]
    appearances:
      - {id: q, asset: shapes.queue, at: [40, 40], size: [120, 80]}
```

```bash
cargo run -q -p lonely-chart -- validate story.lcl
```

```text
Checked 1 file: no problems.
```

Run `cargo test -p lcl assets`. A test reads every drawing of every set into paths, and
refuses a file with an element other than a shape, a color of its own or a transform.

Look at the asset in both themes before you commit, on the canvas color of each
(`#f6f6f3` and `#15181e`) with the stroke color of each (`#4a5263` and `#9aa3b3`), as
[the note on the first asset sets](../../verification/2026-12-11-the-first-asset-sets.md)
did. Commit the file, the manifest, the README and the reference page together, with a
message such as `feat(libraries): add a queue to the shapes set`.

## When it goes wrong

| What you see | Why | What to do |
|---|---|---|
| ``asset `queue`: the sha256 of `queue.svg` is feb2…7e31, not the one written.`` | The file changed after you wrote its sum | Compute the sum again and write it, if the change is meant |
| ``shapes/queue.svg: `stroke` is `#1d5bd1`; an asset takes its color from the theme, so it is `currentColor` or `none`.`` | The editor wrote a color into the file | Replace the color with `currentColor` |
| ``shapes/queue.svg: the attribute `style` of `svg` is not allowed.`` | The editor added a style | Remove it; write the stroke as attributes |
| ``shapes/manifest.xml: asset `queue`: the file `queue.svg` does not exist.`` | The entry names a file that is not in the folder | Fix the `file`, or add the file |
| ``shapes/manifest.xml: asset `queue`: the license `CC-BY-SA-4.0` is not allowed.`` | The asset is under share-alike terms | Find another source; decision record 9 refuses such terms |
| ``shapes/manifest.xml: `<asset>` `queue`: the attribute `tag` is not part of `<asset>`. Its attributes are id, file, title, tags, sha256, license, source, author and attribution.`` | A misspelled attribute | Write it as the XSD names it, `tags` |
| ``shapes: the folder holds its manifest in both spellings, manifest.xml and manifest.yaml.`` | A `manifest.yaml` of an earlier version is still there | Remove it once `manifest.xml` says the same |

Every message is listed in
[the problems the check reports](../../reference/assets.md#the-problems-the-check-reports).

## Limits

*   **Only official sets are placed.** A document imports the sets of `libraries/assets/`,
    which the compiler carries; a set of an author's own is not read yet.
*   **SVG only.** A raster image needs the budget for large files of
    [the monorepo, rule 6](../../architecture/monorepo.md#the-rules) first.
*   **No `fetch` recipe.** A set whose owner forbids redistribution, which rule 3 keeps out
    of the repository, cannot be described yet.
*   **The color is the drawer's to choose.** The file says `currentColor`; which token a
    shape or an annotation is drawn with will be decided where it is placed.

## Related pages

*   [The asset sets](../../reference/assets.md): every rule, message and asset.
*   [The manifest of an asset set](../../reference/asset-manifest.md): every element and
    attribute of `manifest.xml`, and its XSD.
*   [The monorepo](../../architecture/monorepo.md#the-asset-bank): where the asset bank
    sits and the rules of its content.
*   [The note on the first asset sets](../../verification/2026-12-11-the-first-asset-sets.md):
    the first two sets drawn in both themes.
*   [Import an Excalidraw library](import-an-excalidraw-library.md): to make a whole set from
    drawings made in Excalidraw.

## History

| Date | What changed |
|---|---|
| 2026-12-13 | The manifest is `manifest.xml`, checked by its XSD; the example was run again with the seven sets, and a new file is compiled in by the build script with no line of code ([decision record 45](../../architecture/decisions/0045-the-manifest-of-an-asset-set-is-xml-checked-by-an-xsd-of-its-own.md)). |
| 2026-12-12 | The studio's asset drawer offers a new asset once the compiler carries it. |
| 2026-12-12 | A document places an asset, and a new file is compiled into the compiler ([decision record 35](../../architecture/decisions/0035-a-document-places-an-asset-of-an-imported-set.md)). |
| 2026-12-12 | The counts of the check include the imported set `infrastructure`, and the page links to the importer. |
| 2026-12-11 | First written, with the `shapes` and `annotations` sets and `make assets`. |
