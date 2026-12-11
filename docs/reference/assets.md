---
title: "The asset sets"
type: reference
area: reference
date: 2026-12-11
summary: "Every asset set under libraries/assets/: the keys of a manifest, what an SVG of a set may hold, every problem the content check reports, and each asset of the shapes and annotations sets."
---

# The asset sets

This page lists every asset set of the repository, with the keys of its manifest, the rules
its files follow and each asset it holds. The list is complete: `make assets` compares the
tables of this page with the manifests and fails when they differ. How to add an asset is
in [Add an asset to a set](../guide/libraries/add-an-asset.md), and why every asset carries
a license is in [the monorepo, rule 2](../architecture/monorepo.md#the-rules).

No document can place an asset yet. The sets are what the studio's asset drawer will search
([design 2](../architecture/designs/02-the-studio-and-the-player.md), build step 9), and a
story will name them when the language gains a key for it.

## A set

A set is a folder of `libraries/assets/` with three kinds of file:

| File | What it is |
|---|---|
| `manifest.yaml` | The name, version and license of the set, and one entry for every file |
| `README.md` | What the set is for and the history of its versions |
| `<id>.svg` | One asset, listed in the manifest |

Any other file in the folder is a problem of the check. A set is versioned on its own, by
[Semantic Versioning](https://semver.org/): a new asset raises the minor version, a changed
drawing the patch version, and a removed or renamed asset is a breaking change.

## The keys of a manifest

| Key | Type | Required | What it is |
|---|---|---|---|
| `set` | Text | Yes | `lonely-chart/<folder>`, the name of the folder after `lonely-chart/` |
| `version` | Version `MAJOR.MINOR.PATCH` | Yes | The version of the set |
| `license` | SPDX identifier | Yes | The license of every asset that does not give its own. The project's own drawings are under `CC0-1.0` |
| `assets` | List of entries | Yes | One entry for each file of the set |

## The keys of an entry

| Key | Type | Required | What it is |
|---|---|---|---|
| `id` | Lowercase words joined by `-` | Yes | The name of the asset, unique in its set |
| `file` | File name | Yes | The file in the set's folder, an `.svg` file |
| `title` | Text | Yes | What the asset shows, for a person who searches or cannot see it |
| `tags` | List of lowercase words | Yes | The words a search finds it by, at least one |
| `sha256` | 64 hexadecimal digits | Yes | The checksum of the file, so a change to a file is a change to its manifest too |
| `license` | SPDX identifier | No | The asset's own license, when it is not the set's |
| `source` | Text | For an asset from outside | Where the file was taken from |
| `author` | Text | For an asset from outside | Who made it |
| `attribution` | Text | For `CC-BY-4.0` | The text a story that uses the asset must show |
| `trademark` | `true` or `false` | No | Whether the asset is a product mark, so an export can warn the author |

An asset whose license is not `CC0-1.0`, or that gives a `source`, comes from outside and
records `source` and `author`. An asset may be under `CC0-1.0`, `CC-BY-4.0` with its
attribution, or a license of `deny.toml`; share-alike, non-commercial and no-derivatives
terms are refused ([decision record 9](../architecture/decisions/0009-the-product-is-open-source-under-the-mit-license.md)).

```yaml
set: lonely-chart/shapes
version: 0.1.0
license: CC0-1.0
assets:
  - id: cylinder
    file: cylinder.svg
    title: Cylinder
    tags: [cylinder, database, storage]
    sha256: <the sum that shasum -a 256 cylinder.svg prints>
```

## What an SVG of a set holds

An asset is drawn by whoever places it, so it holds shapes and nothing that can run, reach
outside the file or fix its own color. The check refuses, rather than removes, anything else.

| Rule | Why |
|---|---|
| The root is `svg` of the SVG namespace, with a `viewBox` | A drawing without a `viewBox` cannot be scaled to the size a scene gives it |
| The elements are `svg`, `g`, `path`, `rect`, `circle`, `ellipse`, `line`, `polyline`, `polygon`, `title` and `desc` | A `script`, a `foreignObject`, an `image` or a `use` can run code or load another file |
| The attributes are those of geometry, `transform`, `fill`, `stroke`, the `stroke-` attributes, `fill-rule`, `opacity` and `vector-effect` | An `on` attribute runs code, and an `href` or a `style` can reach the network |
| `fill` and `stroke` are `currentColor` or `none` | The theme gives the color, so one file serves the light and the dark theme |
| No document type and no entity | An entity can expand without end when the file is read |
| At most 16,384 bytes | A file larger than that is an illustration pasted in, not a shape |

The drawings of the project also set `vector-effect="non-scaling-stroke"`, so a line keeps
the width of the theme's stroke at any size, and use a stroke of 2 for shapes and 3 for
annotations.

## The problems the check reports

`make assets` runs `tools/check_content.py`, which prints one line for each problem, with the
file it is in, and ends with 1 when there is one:

| Problem | Message |
|---|---|
| A file without an entry | `shapes/stray.svg: the file has no entry in manifest.yaml. Add an entry with its id, title, tags and sha256, or remove the file.` |
| An entry without a file | ``shapes/manifest.yaml: asset `box`: the file `box.svg` does not exist.`` |
| A checksum that differs | ``shapes/manifest.yaml: asset `box`: the sha256 of `box.svg` is <sum>, not the one written. Write the new sum if the change is meant.`` |
| A license outside the policy | ``shapes/manifest.yaml: the license `CC-BY-SA-4.0` is not allowed. An asset may be under CC0-1.0, CC-BY-4.0 with its attribution, or a license of deny.toml (decision record 9).`` |
| An asset from outside without its origin | ``shapes/manifest.yaml: asset `box`: an asset under CC-BY-4.0 comes from outside, so it records `source` and `author`.`` |
| An attribution missing | ``shapes/manifest.yaml: asset `box`: an asset under CC-BY-4.0 records its `attribution`, the text a story that uses it must show.`` |
| A set named after another folder | ``shapes/manifest.yaml: `set` is `lonely-chart/shape`; the set in the folder `shapes` is `lonely-chart/shapes`.`` |
| An unknown key | ``shapes/manifest.yaml: asset `box`: the key `colour` is not part of an asset entry. The keys are id, file, title, tags, sha256, license, source, author, attribution and trademark.`` |
| Two entries with one id | ``shapes/manifest.yaml: the id `box` is used by two assets.`` |
| A version that is not semantic | ``shapes/manifest.yaml: `version` is `1.0`, not a semantic version such as `0.1.0`.`` |
| An element that is not a shape | ``shapes/box.svg: the element `script` is not allowed; an asset holds only shapes: svg, g, path, rect, circle, ellipse, line, polyline, polygon, title and desc.`` |
| An attribute that is not allowed | ``shapes/box.svg: the attribute `onclick` of `rect` is not allowed.`` |
| A color written in the file | ``shapes/box.svg: `stroke` is `#1d5bd1`; an asset takes its color from the theme, so it is `currentColor` or `none`.`` |
| A document type or an entity | `shapes/box.svg: the file declares a document type or an entity; an asset has neither.` |
| No `viewBox` | ``shapes/box.svg: the root `svg` has no `viewBox`, so the asset cannot be scaled.`` |
| A file that is not XML | `shapes/box.svg: the file is not well-formed XML: unclosed token: line 1, column 190.` |
| A file too large | `shapes/box.svg: the file has 20204 bytes, more than the 16384 an asset of a set may have.` |
| This page misses an asset | ``assets.md: the set `lonely-chart/shapes` has no row for `box: Box: box, container`.`` |
| This page has an asset too many | ``assets.md: the set `lonely-chart/shapes` has a row for `cube: Cube: cube`, which its manifest does not have.`` |
| This page names another version | `assets.md: the sets are ['lonely-chart/shapes 0.2.0'], while the manifests give ['lonely-chart/shapes 0.1.0'].` |

Each line of this table is a test of `tools/test_check_content.py`. A set with no problem
gives:

```text
Checked 2 asset sets with 20 assets: no problems.
```

## The sets

Both sets are drawn for the project and dedicated to the public domain under `CC0-1.0`. The
pictures of both, in the light and the dark theme, are in
[the note on the first asset sets](../verification/2026-12-11-the-first-asset-sets.md).

### lonely-chart/shapes 0.1.0

Geometric and diagram shapes, in `libraries/assets/shapes/`, drawn with a stroke of 2.

| Id | Title | Tags |
|---|---|---|
| `rectangle` | Rectangle | rectangle, box, process |
| `rounded-rectangle` | Rounded rectangle | rectangle, box, step, terminal |
| `ellipse` | Ellipse | ellipse, circle, state, event |
| `diamond` | Diamond | diamond, decision, choice |
| `triangle` | Triangle | triangle, warning, direction |
| `hexagon` | Hexagon | hexagon, preparation, component |
| `parallelogram` | Parallelogram | parallelogram, input, output, data |
| `cylinder` | Cylinder | cylinder, database, storage |
| `page` | Page with a folded corner | page, document, file |
| `arrow-right` | Block arrow to the right | arrow, direction, flow |
| `arrow-left-right` | Block arrow both ways | arrow, exchange, flow |

### lonely-chart/annotations 0.1.0

Marks that point at, group or judge what a scene shows, in `libraries/assets/annotations/`,
drawn with a stroke of 3 and round ends.

| Id | Title | Tags |
|---|---|---|
| `callout-rounded` | Rounded callout | callout, speech, note |
| `callout-square` | Square callout | callout, speech, label |
| `brace` | Curly brace | brace, group, span |
| `bracket` | Square bracket | bracket, group, span |
| `ring` | Ring drawn by hand | ring, highlight, circle |
| `underline` | Wavy underline | underline, highlight, emphasis |
| `arrow-curved` | Curved pointer | arrow, pointer, look-here |
| `check` | Check mark | check, correct, done |
| `cross` | Cross mark | cross, wrong, refused |

## History

| Date | What changed |
|---|---|
| 2026-12-11 | First written, with `lonely-chart/shapes` 0.1.0, `lonely-chart/annotations` 0.1.0 and the content check. |
