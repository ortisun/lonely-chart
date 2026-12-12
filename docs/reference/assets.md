---
title: "The asset sets"
type: reference
area: reference
date: 2026-12-11
summary: "Every asset set under libraries/assets/: the keys of a manifest, what an SVG may hold, the check, the importers of Excalidraw libraries and of Tabler Icons, and each asset."
---

# The asset sets

This page lists every asset set of the repository, with the keys of its manifest, the rules
its files follow and each asset it holds. The list is complete: `make assets` compares the
tables of this page with the manifests and fails when they differ. The 1,430 technology icons
of `lonely-chart/icons` are listed on a page of their own, [the icon catalog](icon-catalog.md),
the 3,537 badges of `lonely-chart/badges` on another, [the badge catalog](badge-catalog.md),
and the 3,477 logos of `lonely-chart/logos` on a third, [the logo catalog](logo-catalog.md),
which the same check compares. The logos are trademarks of their owners, outside the
project's licenses ([decision record 44](../architecture/decisions/0044-the-logos-of-products-are-held-as-trademarks-outside-the-projects-licenses.md)). How to add an asset is
in [Add an asset to a set](../guide/libraries/add-an-asset.md), and why every asset carries
a license is in [the monorepo, rule 2](../architecture/monorepo.md#the-rules).

A document places a drawing of a set after importing the set: `- {assets:
lonely-chart/infrastructure, version: 0.1.0}` under `imports`, then `asset:
infrastructure.server` on an appearance of a canvas view
([Place an asset on a canvas](../guide/language/place-an-asset.md), [decision record 35](../architecture/decisions/0035-a-document-places-an-asset-of-an-imported-set.md)).
The compiler knows every official set, so the name a document writes is the last part of the
set's name, a dot and the asset's `id` from the tables below. The command line holds every
drawing; the compiler in a browser receives a set's drawings when a document imports it
([How a set reaches the compiler](#how-a-set-reaches-the-compiler)). The studio's
asset drawer shows every drawing of these sets and writes the import and the appearance for
the author ([Place an asset from the drawer](../guide/studio/place-an-asset-from-the-drawer.md)).

## How a document places an asset

| Where | Key | Value |
|---|---|---|
| An entry of `imports` | `assets` | The name of a set, such as `lonely-chart/shapes`, with `version`, matched as a library's is, and an optional `as` for another alias |
| An appearance of a canvas view | `asset` | `<alias>.<id>`, such as `shapes.cylinder`. It replaces `shape`, and takes no `fill`, `from`, `to` or `connector` (`LCL-S017`). On the mark of a product it takes no `stroke` or `stroke-width` either (`LCL-R061`), nor on a badge (`LCL-R062`) |

The compiler reads the drawing into paths of the commands `M`, `L`, `C` and `Z`, which the
plan carries once for each asset placed ([the plan](plan.md#an-asset)), and which the player
fits into the box in the color of the appearance's `stroke` or of the theme. The mark of a
product is the exception: the player draws it in its owner's color, and on a plate of the
theme's text color when that color has less than 3:1 against the canvas
([decision record 38](../architecture/decisions/0038-a-product-mark-is-drawn-as-its-owner-draws-it.md)). That is why a
file of a set holds only shapes in `currentColor`: the reader of the compiler refuses any
other element, a color of its own, a transform and a reference, and a test reads every
drawing of every set.

A badge is the other exception, and has no file: the player draws the product's name, bold,
in the theme's typeface, on the product's color, in a box as round as it is high, with the name
in white or black, whichever reads on that color
([lonely-chart/badges](#lonely-chartbadges-a-product-by-its-name)).

## How a set reaches the compiler

The build script of `crates/lcl` writes the list of the sets from the folders of
`libraries/assets/`. For the native binary it compiles in each set's manifest, without the
keys only `make assets` reads, and its files, so `validate`, `build` and the tests read no
file of a set. For the WebAssembly module it compiles in each set's name and version only
([decision record 42](../architecture/decisions/0042-asset-sets-reach-the-browser-as-bundles-loaded-on-demand.md)):

```mermaid
flowchart LR
    folders["libraries/assets/&lt;folder&gt;"] -->|build.rs: name, version, manifest, files| native["lonely-chart,<br/>the native binary"]
    folders -->|build.rs: name, version| module["lcl_wasm.wasm"]
    native -->|"GET studio/sets/&lt;folder&gt;.json"| worker["the studio's worker,<br/>the editor of a page of serve"]
    native -->|"build --html: the sets imported"| file["an editable offline file"]
    worker -->|provideSet| module
    file -->|provideSet| module
```

The binary holds every drawing and gives each set as a bundle; the pages that run the module
give it the bundles they need.

| Where | What it gets of a set | When |
|---|---|---|
| The command line and the native tests | Every set, compiled in | Always |
| The studio | The bundle from `GET /<token>/studio/sets/<folder>.json` | Before it opens a document that imports the set, when the drawer opens, and after a transaction that imports it; once a session |
| The editor of a page of `serve` | The same address | When it opens the document, and when an import is typed |
| An editable offline file | The bundles in its element `lc-edit`, under `sets` | The sets its document imported when `build --html` wrote it; the file makes no request |

A bundle is JSON: `{"files", "manifest", "set", "version"}`, the SVG files by name, the text
of the manifest, the set's name and its version ([the compiler's reference](compiler.md#a-bundle-of-an-asset-set)).
The module refuses one over 32 MiB or 20,000 files, of a set it does not know, of another
version, or with a drawing that does not read, and keeps one it accepted for the life of the
page. A document that imports a set the module does not hold gets `LCL-R063` until it arrives.

| Set | Bundle | In gzip |
|---|---|---|
| `lonely-chart/annotations` | 3,967 bytes | 910 bytes |
| `lonely-chart/badges` | 235,287 bytes | 53,200 bytes |
| `lonely-chart/icons` | 931,857 bytes | 111,856 bytes |
| `lonely-chart/infrastructure` | 6,877 bytes | 1,593 bytes |
| `lonely-chart/logos` | 6,106,876 bytes | 2,299,773 bytes |
| `lonely-chart/messaging` | 12,762 bytes | 3,586 bytes |
| `lonely-chart/shapes` | 4,781 bytes | 948 bytes |

The sizes were measured on 2026-12-12 ([the note](../verification/2026-12-12-asset-sets-loaded-on-demand.md),
and [the note of the logos](../verification/2026-12-12-product-logos.md)). The module reads the
bundle of the logos in about 245 ms, so the drawer's first opening, which fetches every set,
takes about 400 ms; the next takes about 10 ms.

## A set

A set is a folder of `libraries/assets/` with these files:

| File | What it is |
|---|---|
| `manifest.yaml` | The name, version and license of the set, and one entry for every file |
| `README.md` | What the set is for and the history of its versions |
| `LICENSE` | The text of a license that asks for it to travel with the drawings, such as MIT or Apache 2.0. Required when the set or one of its assets is under such a license; not needed for CC0 1.0, and not for CC BY 4.0, whose attribution each asset records. In `logos`, the notice that the logos are their owners' trademarks, with each listed by its license |
| `<id>.svg` | One asset, listed in the manifest. A set of `kind: badges` has none |

Any other file in the folder is a problem of the check. The compiler holds every folder of
`libraries/assets/`: its build script, `crates/lcl/build.rs`, lists them in the order of their
names into `lcl::assets::OFFICIAL`, so a new folder needs no line of code. The manifest it
compiles in leaves out the keys `sha256`, `source` and `author` of each entry, which only the
check reads. The version of a set is written by the build script, so a compilation reads no
manifest to know it: a compilation of a document that imports `lonely-chart/badges` takes
0.13 ms in a release build, not the 26 ms it took when each one parsed the 3,537 entries of
the manifest for the version
([the note](../verification/2026-12-12-the-tests-that-failed-at-random.md)). Every page the
product builds that carries the compiler or the drawings of a plan
carries each set's `LICENSE` with the notices of what it bundles: the offline file of
`build --html`, the studio's worker and the showroom. A set is versioned on its own, by
[Semantic Versioning](https://semver.org/): a new asset raises the minor version, a changed
drawing the patch version, and a removed or renamed asset is a breaking change.

## The keys of a manifest

| Key | Type | Required | What it is |
|---|---|---|---|
| `set` | Text | Yes | `lonely-chart/<folder>`, the name of the folder after `lonely-chart/` |
| `version` | Version `MAJOR.MINOR.PATCH` | Yes | The version of the set |
| `license` | SPDX identifier | Yes | The license of every asset that does not give its own. The project's own drawings are under `CC0-1.0`; `logos` alone is under `LicenseRef-Trademark`, the trademarks of their owners outside the project's licenses |
| `kind` | `drawings` or `badges` | No | What the set holds: drawings, one SVG file for each entry, when absent; or badges, entries without files ([the keys of a badge](#lonely-chartbadges-a-product-by-its-name)) |
| `assets` | List of entries | Yes | One entry for each file of the set, or for each badge |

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
| `attribution` | Text | For a license `CC-BY-*` | The text a story that uses the asset must show |
| `trademark` | `true` or `false` | No | Whether the asset is the mark of a product, a trademark of its owner. A mark is drawn in its owner's `color`, never the theme's |
| `owner` | Text | With `trademark: true`, except in `logos` | The company or foundation that owns the mark, such as `The Apache Software Foundation`. Simple Icons, where the logos come from, does not record it |
| `color` | `"#"` and six uppercase hexadecimal digits, quoted | With `trademark: true` | The color the owner draws the mark in, such as `"#231F20"` |
| `guidelines` | An `https://` address | No, only with `trademark: true` | The owner's rules for the mark |

An asset whose license is not `CC0-1.0`, or that gives a `source`, comes from outside and
records `source` and `author`. An asset may be under `CC0-1.0`, `CC-BY-4.0` with its
attribution, or a license of `deny.toml`; share-alike, non-commercial and no-derivatives
terms are refused ([decision record 9](../architecture/decisions/0009-the-product-is-open-source-under-the-mit-license.md)),
except in `logos`, whose entries record whatever license Simple Icons gives and no `author`
([decision record 44](../architecture/decisions/0044-the-logos-of-products-are-held-as-trademarks-outside-the-projects-licenses.md)).
A product mark also records `source`, `owner` and `color`, and a mark is taken only after
its owner's rules were read
([design 27](../architecture/designs/27-technology-icons-and-brand-marks.md)):

```yaml
  - id: kafka
    file: kafka.svg
    title: Apache Kafka
    tags: [kafka, apache, streaming, broker, product]
    sha256: <the sum of kafka.svg>
    license: Apache-2.0
    source: https://apache.org/logos, as the path of Simple Icons 16.40.0
    author: The Apache Software Foundation
    trademark: true
    owner: The Apache Software Foundation
    color: "#231F20"
    guidelines: https://www.apache.org/foundation/marks
```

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

## lonely-chart/badges: a product by its name

A set of `kind: badges` holds badges, each a product's name on its brand color, and no file
([decision record 41](../architecture/decisions/0041-a-product-without-a-licensed-logo-is-named-by-a-badge.md)).
`lonely-chart/badges` is the only one; its 3,537 badges are listed in
[the badge catalog](badge-catalog.md). Its manifest writes each entry on one line, as
`tools/import_badges.py` writes it:

```yaml
set: lonely-chart/badges
version: 0.1.0
license: CC0-1.0
kind: badges
assets:
  - {id: "postgresql", title: "PostgreSQL", color: "#4169E1", tags: [postgres]}
  - {id: "aws", title: "AWS", tags: [amazon-web-services, cloud]}
```

| Key | Type | Required | What it is |
|---|---|---|---|
| `id` | Lowercase words joined by `-` | Yes | The name of the badge, unique in its set, such as `node-js` for Node.js |
| `title` | Text of at most 40 characters | Yes | The name the badge shows, which a screen reader says too |
| `color` | `#` and six uppercase hexadecimal digits | No | The product's brand color. A badge without one is drawn in the theme's colors |
| `tags` | List of lowercase words | No | Other names the drawer finds it by, such as `postgres` |

The compiler gives a badge a frame 40 units high and wide enough for its name, at about 0.6 of
half the height for each character and 0.4 of the height on each side, and no paths: the plan
carries `badge`, with the name and the color ([the plan](plan.md#an-asset)). The player fits
the frame into the box with its proportions kept. It writes the name at half the height, or
smaller when it is long, in `#FFFFFF` or `#000000`, whichever has the more contrast with the
color: one of the two has 4.58:1 or more against any color. It outlines the badge in the
theme's line when the color has less than 3:1 against the canvas, and draws a badge without a
color as a box of the theme. The names are trademarks of their owners; a story shows them to
refer to the products, and is not endorsed by those owners.

## lonely-chart/logos: the logo of a product

`lonely-chart/logos` holds the logo of each of the 3,477 products of Simple Icons 16.40.0, in
its brand color, listed in [the logo catalog](logo-catalog.md). **The logos are trademarks of
their owners, outside the project's licenses**: the set is under `LicenseRef-Trademark`, and
its `LICENSE` is a notice, not a license
([decision record 44](../architecture/decisions/0044-the-logos-of-products-are-held-as-trademarks-outside-the-projects-licenses.md)). Its
identifiers are those of `lonely-chart/badges`, so `logos.postgresql` and `badges.postgresql`
name one product. Its manifest writes each entry on one line, as `tools/import_logos.py`
writes it:

```yaml
set: lonely-chart/logos
version: 0.1.0
license: LicenseRef-Trademark
assets:
  - {id: "postgresql", file: "postgresql.svg", title: "PostgreSQL", tags: [logo], sha256: "<the sum>", source: "https://wiki.postgresql.org/wiki/Logo", trademark: true, color: "#4169E1", guidelines: "https://www.postgresql.org/about/policies/trademarks/"}
```

`make assets` keeps the exception to this folder: it refuses `LicenseRef-Trademark` in any
other set, asks every entry of `logos` to be a mark with its `color` and `source`, takes the
`license` Simple Icons records whatever it is, asks a logo under a license `CC-BY-*` for its
`attribution`, and lets a logo weigh 64 KiB. 75 logos carry terms the project's own content
never carries, share-alike, non-commercial, no-derivatives or the GPL; the catalog lists them
in a table of their own. A logo is drawn as any mark is: in its color, on a plate where the
canvas would hide it, and with no `stroke` (`LCL-R061`, which calls it "the mark of a product"
since its owner is not recorded).

## What an SVG of a set holds

An asset is drawn by whoever places it, so it holds shapes and nothing that can run, reach
outside the file or fix its own color. The check refuses, rather than removes, anything else.

| Rule | Why |
|---|---|
| The root is `svg` of the SVG namespace, with a `viewBox` | A drawing without a `viewBox` cannot be scaled to the size a scene gives it |
| The elements are `svg`, `g`, `path`, `rect`, `circle`, `ellipse`, `line`, `polyline`, `polygon`, `title` and `desc` | A `script`, a `foreignObject`, an `image` or a `use` can run code or load another file |
| The attributes are those of geometry, `transform`, `fill`, `stroke`, `stroke-width`, `stroke-linecap`, `stroke-linejoin`, `stroke-dasharray`, `fill-rule`, `opacity` and `vector-effect` | An `on` attribute runs code, and an `href` or a `style` can reach the network. `fill-opacity` and `stroke-opacity` are not among them: a pale fill is a shape of its own with `opacity` |
| `fill` and `stroke` are `currentColor` or `none` | The theme gives the color, so one file serves the light and the dark theme |
| No document type and no entity | An entity can expand without end when the file is read |
| At most 16,384 bytes, and 65,536 for a logo of `logos` | A file larger than that is an illustration pasted in, not a shape. A logo is drawn as its owner draws it, and the largest, Elsevier's, has 54,166 bytes; the compiler bounds the path data of one drawing at 128 KiB |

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
| An unknown key | ``shapes/manifest.yaml: asset `box`: the key `colour` is not part of an asset entry. The keys are id, file, title, tags, sha256, license, source, author, attribution, trademark, owner, color and guidelines.`` |
| A mark without its owner, color or source | ``shapes/manifest.yaml: asset `box`: a product mark records owner, color and source: who owns it, the color it is drawn in, and where it was taken from.`` |
| A key of a mark on a drawing that is not one | ``shapes/manifest.yaml: asset `box`: `color` belongs to a product mark; write `trademark: true`, or remove it.`` |
| A color of a mark written another way | ``shapes/manifest.yaml: asset `box`: `color` is `#231f20`; it is written as `#` and six uppercase hexadecimal digits, such as `#231F20`.`` |
| Guidelines that are not an address | ``shapes/manifest.yaml: asset `box`: `guidelines` is the https address of the owner's rules.`` |
| Two entries with one id | ``shapes/manifest.yaml: the id `box` is used by two assets.`` |
| A version that is not semantic | ``shapes/manifest.yaml: `version` is `1.0`, not a semantic version such as `0.1.0`.`` |
| An element that is not a shape | ``shapes/box.svg: the element `script` is not allowed; an asset holds only shapes: svg, g, path, rect, circle, ellipse, line, polyline, polygon, title and desc.`` |
| An attribute that is not allowed | ``shapes/box.svg: the attribute `onclick` of `rect` is not allowed.`` |
| A license whose text is missing | `shapes: assets under MIT need the text of the license beside them. Add it to LICENSE, which a page the product builds carries.` |
| A color written in the file | ``shapes/box.svg: `stroke` is `#1d5bd1`; an asset takes its color from the theme, so it is `currentColor` or `none`.`` |
| A document type or an entity | `shapes/box.svg: the file declares a document type or an entity; an asset has neither.` |
| No `viewBox` | ``shapes/box.svg: the root `svg` has no `viewBox`, so the asset cannot be scaled.`` |
| A file that is not XML | `shapes/box.svg: the file is not well-formed XML: unclosed token: line 1, column 190.` |
| A file too large | `shapes/box.svg: the file has 20204 bytes, more than the 16384 an asset of a set may have.` |
| This page misses an asset | ``assets.md: the set `lonely-chart/shapes` has no row for `box: Box: box, container`.`` |
| This page has an asset too many | ``assets.md: the set `lonely-chart/shapes` has a row for `cube: Cube: cube`, which its manifest does not have.`` |
| This page names another version | `assets.md: the sets are ['lonely-chart/shapes 0.2.0'], while the manifests give ['lonely-chart/shapes 0.1.0'].` |
| A set in two pages | ``icon-catalog.md: the set `lonely-chart/icons 0.1.0` has a second section.`` |
| A set of an unknown kind | ``badges/manifest.yaml: `kind` is `logos`; a set holds drawings and badges.`` |
| A badge with a file | ``badges/manifest.yaml: badge `x`: the key `file` is not part of a badge. The keys are id, title, color and tags; a badge has no file.`` |
| A badge without a name | ``badges/manifest.yaml: badge `x`: the title, the name the badge shows, is missing or empty.`` |
| A name too long for a badge | ``badges/manifest.yaml: badge `x`: the name has 41 characters; a badge shows at most 40.`` |
| A badge's color written another way | ``badges/manifest.yaml: badge `x`: `color` is `#4169e1`; it is written as `#` and six uppercase hexadecimal digits, such as `#4169E1`.`` |

Each line of this table is a test of `tools/test_check_content.py`. A set with no problem
gives:

```text
Checked 6 asset sets with 5003 assets: no problems.
```

`make assets` gives `--reference` once for each page that lists sets, this one, the icon
catalog and the badge catalog, and reads them together: each set has its section in one of
them. A row of a set of badges gives the color in code, or `none`, where a row of drawings
gives the tags.

## The importer of Excalidraw libraries

`tools/import_excalidrawlib.py` writes a new set from an Excalidraw library, a
`.excalidrawlib` file of version 1 or 2: one SVG for each item, the manifest, and a README
whose table says what the import changed in each item
([Import an Excalidraw library](../guide/libraries/import-an-excalidraw-library.md),
[design 24](../architecture/designs/24-excalidraw-libraries.md)). It needs no Excalidraw
code, and the set it writes passes the check of this page before it is moved into place.

```bash
uv run --with ruamel.yaml python tools/import_excalidrawlib.py <file> --set <folder> --license <spdx> [options]
```

| Option | Required | What it gives |
|---|---|---|
| `<file>` | Yes | The library: a regular file, not a symbolic link |
| `--set` | Yes | The new folder under `libraries/assets/`, lowercase words joined by `-`. A folder that exists is refused, so an import never writes into a set |
| `--license` | Yes | The license of the library, allowed as an asset's license is above |
| `--source`, `--author` | Unless the license is `CC0-1.0` with no source | Where the library was taken from and who made it, written into every entry |
| `--attribution` | For `CC-BY-4.0` | The text a story that uses an asset must show |
| `--license-file` | For a license other than `CC0-1.0` and `CC-BY-4.0`, such as `MIT` | The text of the library's license, written into the set's `LICENSE` |
| `--tag` | No, repeatable | A word every asset is found by, after the words of its name |
| `--root` | No | Another folder of sets, for a try outside the repository |
| `--report` | No | A file for the report as JSON: the library's sha256, and for each item its id, bytes, `viewBox`, elements by type and what changed, or why it was refused |
| `--strict` | No | Write nothing when one item is refused |

It ends with 0 when it wrote the set and prints the rows this page needs, and with 1 when it
wrote nothing.

### How an item is drawn

| In the library | In the SVG |
|---|---|
| `rectangle`, with `roundness` | A path; rounded corners of a quarter of the shorter side, 32 units at most |
| `ellipse`, `diamond` | A path of two half ellipses; a path of four corners |
| `line`, `arrow` | A path through its points; with `roundness`, a smooth curve through them; closed when its last point is its first |
| An arrowhead `arrow` or `bar` | Two strokes, or one across the line |
| An arrowhead `triangle`, `dot`, `circle` or `diamond` | A shape filled in `currentColor`; its `_outline` form unfilled |
| Another arrowhead, such as `crowfoot_many` | Not drawn, and reported |
| `freedraw` | A path through its points, simplified to within 0.5 units, of one width |
| `angle` | Turned into the points, so no `transform` is written |
| `strokeStyle` dashed or dotted | `stroke-dasharray` `8 8` or `0 6` |
| `strokeColor` | `currentColor`; an item of several colors is reported, since color told its parts apart |
| `backgroundColor` | Nothing when `transparent`; `currentColor` when the stroke's color with a solid fill; otherwise a pale fill, the same shape in `currentColor` at an opacity of 0.15, under it |
| `strokeWidth` | The stroke of 2 of every set, with `vector-effect="non-scaling-stroke"`; an item of several widths is reported |
| `roughness` | Drawn clean, and reported |
| `opacity` | `opacity`, rounded to 0.05; an element at 0 is left out |
| `text` | Dropped, its words quoted in the report: words belong to the story, where they are read and translated |
| `image`, `frame`, `embeddable`, `iframe`, another type | Dropped, and reported; the elements of a frame are kept |
| `link`, `customData`, `groupIds`, bindings | Never copied; links are counted in the report, never quoted |
| `isDeleted` | Left out, and counted |

The drawing is scaled so its longer side is 116 units, with 2 units around it, so the longer
side of the `viewBox` is 120. Coordinates have one decimal. The same library gives the same
bytes on every run, and nothing from the file is written into an SVG but numbers.

### What it refuses

| Refused | Limit or reason | Example message |
|---|---|---|
| The whole file | More than 4 MiB, not UTF-8, not JSON, a `type` other than `excalidrawlib`, a `version` other than 1 or 2, a key twice in one object, `NaN` or `Infinity`, nested deeper than 32, a string of more than 64 KiB, more than 500 items or 20,000 elements, no item, a symbolic link | ``library.excalidrawlib: refused: the key `type` appears twice in one object.`` |
| One item | More than 1,000 elements, 5,000 points in one element or 20,000 in the item, a coordinate beyond 1,000,000 or not a number, nothing left to draw, an SVG over 16,384 bytes | `every-case.excalidrawlib: item 8 "Picture": refused: nothing is left to draw.` |
| The command | A folder that exists, a license outside the policy, a library from outside without `--source` and `--author`, a license such as MIT without `--license-file`, a tag that is not lowercase words | ``library.excalidrawlib: not imported: the folder `taken` already exists; import into a new set.`` |

Each line of these tables is a test of `tools/test_import_excalidrawlib.py`, on the libraries
of `tests/conformance/excalidraw-library/`.

## The importer of Tabler Icons

`tools/import_tabler_icons.py` writes `lonely-chart/icons` from the package `@tabler/icons`
that npm serves, after its integrity is checked against the one npm records:

```bash
uv run --with ruamel.yaml python tools/import_tabler_icons.py <package folder> --version 3.57.0
```

It keeps the outline icons of nine categories of Tabler (Development, Database, Computers,
Devices, System, Version control, Charts, Electrical and Logic), the files of a type and of
code of the category Document, such as `file-type-ts` and `file-code`, and never the category
Brand,
whose icons are drawings of other companies' logos
([decision record 40](../architecture/decisions/0040-the-technology-icons-are-tablers-compiled-into-the-compiler.md)).
In each file it drops the first path, `M0 0h24v24H0z`, drawn in `none`, which only marks the
grid; drops the attributes `class`, `width` and `height`; and adds a `<title>`, the name in
words, so `device-desktop` becomes "Device desktop". Every path stays as Tabler draws it. The
tags of an entry are the category, then Tabler's own tags, each written as a tag of the check
and kept once. Each entry records `license: MIT`, the file it came from as `source`, and the
authors of Tabler Icons as `author`. The import writes the whole folder, with Tabler's
`LICENSE`, and the rows of [the icon catalog](icon-catalog.md) between its two markers; it
refuses a package whose license is not MIT, an element that is not a path, an attribute or a
color it does not expect and a grid that is not 24 by 24, and then writes nothing:

```text
Wrote lonely-chart/icons: 1430 icons, and their rows in docs/reference/icon-catalog.md.
```

Its tests, in `tools/test_import_tabler_icons.py`, build a package of three icons, one of them
in the category Brand, and check the set it writes with `make assets`.

## The importer of badges

`tools/import_badges.py` writes `lonely-chart/badges` from the package `simple-icons` that npm
serves:

```bash
uv run --with ruamel.yaml python tools/import_badges.py <package folder> --version 16.40.0
```

It reads only the `title`, `slug`, `hex` and aliases of each entry of
`data/simple-icons.json`, which the package publishes under CC0 1.0, and no drawing. The
identifier is the title in lowercase ASCII words joined by `-`, with `+` read as `plus`, `#`
as `sharp`, `&` as `and`, a leading `.` as `dot` and a leading digit spelled; the second of
two products of one name takes the words of Simple Icons' slug. The tags are the names the
entry is also known by. It then adds the 60 products of its list `ADDED`, which Simple Icons
does not hold, without a color, and refuses a product of that list that Simple Icons holds
again. It writes the whole folder and the rows of [the badge catalog](badge-catalog.md)
between its two markers; it refuses a package of another version or license, and an
identifier taken twice, and then writes nothing:

```text
Wrote lonely-chart/badges: 3537 badges.
```

Its tests, in `tools/test_import_badges.py`, build a package of five entries, two of them of
one name and one with a quote in its name, and check the set it writes with `make assets`.

## The importer of logos

`tools/import_logos.py` writes the folder `logos` whole from the package `simple-icons` that
npm serves: a drawing of each entry of `data/simple-icons.json`, as a `path` of `d` alone in
`currentColor`, its entry, the README, the notice in `LICENSE`, and the two tables of
[the logo catalog](logo-catalog.md) between their markers.

```bash
uv run --with ruamel.yaml python tools/import_logos.py <package folder> --version 16.40.0 \
    --catalog docs/reference/logo-catalog.md
```

```text
Wrote lonely-chart/logos: 3477 logos.
```

It refuses, and writes nothing, for a package of another version or not under CC0, an entry
without a drawing or a source, and a drawing with anything but paths. A license that Simple
Icons gives in the owner's own words, `custom`, is written as the logo's `guidelines`.

## The sets

`badges` holds 3,537 badges, the names and brand colors of 3,477 products from the data of
[Simple Icons](https://simpleicons.org) 16.40.0 under CC0 1.0 and 60 named by the project
without a color, listed in [the badge catalog](badge-catalog.md).
`icons` holds 1,430 technology icons of [Tabler Icons](https://tabler.io/icons) 3.57.0 under
the MIT license, listed in [the icon catalog](icon-catalog.md).
`shapes` and `annotations` are drawn for the project by hand. `infrastructure` is imported
from an Excalidraw library drawn for the project,
`tests/conformance/excalidraw-library/infrastructure.excalidrawlib`, and a test imports it
again and compares the bytes. All three are dedicated to the public domain under `CC0-1.0`.
`messaging` holds concepts drawn for the project under `CC0-1.0` and the official logo of
Apache Kafka under `Apache-2.0`.
The pictures of the first two, in the light and the dark theme, are in
[the note on the first asset sets](../verification/2026-12-11-the-first-asset-sets.md), and
those of the third in [the note on Excalidraw libraries](../verification/2026-12-12-excalidraw-libraries.md).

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

### lonely-chart/infrastructure 0.1.0

The parts of a system a story about computers shows, in `libraries/assets/infrastructure/`,
imported from an Excalidraw library and drawn clean with a stroke of 2.

| Id | Title | Tags |
|---|---|---|
| `server` | Server | server, infrastructure |
| `computer` | Computer | computer, infrastructure |
| `cloud` | Cloud | cloud, infrastructure |
| `user` | User | user, infrastructure |
| `container` | Container | container, infrastructure |
| `cable` | Cable | cable, infrastructure |
| `queue` | Queue | queue, infrastructure |
| `lock` | Lock | lock, infrastructure |

### lonely-chart/messaging 0.1.0

Messaging and streaming, in `libraries/assets/messaging/`: seven concepts drawn for the
project with a stroke of 2, then the official logo of Apache Kafka, filled, as the ASF
publishes it ([design 27](../architecture/designs/27-technology-icons-and-brand-marks.md)).

| Id | Title | Tags |
|---|---|---|
| `queue` | Queue | queue, fifo, message, broker |
| `topic` | Topic | topic, log, partitions, publish-subscribe |
| `partition` | Partition | partition, log, offset, append |
| `event` | Event | event, fact, trigger, notification |
| `stream` | Stream | stream, flow, real-time, continuous |
| `producer` | Producer | producer, publisher, sender, application |
| `consumer` | Consumer | consumer, subscriber, receiver, application |
| `kafka` | Apache Kafka | kafka, apache, streaming, broker, product |

The mark, a trademark of its owner, drawn in its owner's color:

| Mark | Owner | Color | License of the drawing | Owner's rules |
|---|---|---|---|---|
| Apache Kafka | The Apache Software Foundation | `#231F20` | Apache-2.0 | [ASF trademark policy](https://www.apache.org/foundation/marks) |

The logo is the whole of `kafka.pdf` of [the ASF's logos](https://apache.org/logos/), the
symbol and the word, its paths written as SVG with nothing changed, because the ASF asks for
"the unmodified ASF product logo". The marks left out, Apache Pulsar and RabbitMQ among them,
and why, are in the set's README and in
[the note on product marks](../verification/2026-12-12-product-marks.md).

## History

| Date | What changed |
|---|---|
| 2026-12-12 | `lonely-chart/logos`, the 3,477 logos of Simple Icons as trademarks outside the project's licenses, its importer, its bundle and the exception of `make assets` ([decision record 44](../architecture/decisions/0044-the-logos-of-products-are-held-as-trademarks-outside-the-projects-licenses.md)). |
| 2026-12-12 | A compilation reads no manifest for the version of a set; each compilation of a document that imports the badges used to parse their manifest again ([the note](../verification/2026-12-12-the-tests-that-failed-at-random.md)). |
| 2026-12-12 | How a set reaches the compiler: compiled into the command line, and given to the WebAssembly module as a bundle when a document imports it ([decision record 42](../architecture/decisions/0042-asset-sets-reach-the-browser-as-bundles-loaded-on-demand.md)). |
| 2026-12-12 | `lonely-chart/badges` 0.1.0, 3,537 badges of products, listed in [the badge catalog](badge-catalog.md), with the key `kind` of a manifest, the keys of a badge, their problems, the importer of badges and `LCL-R062` ([decision record 41](../architecture/decisions/0041-a-product-without-a-licensed-logo-is-named-by-a-badge.md)). |
| 2026-12-12 | `lonely-chart/icons` 0.1.0, 1,430 technology icons of Tabler Icons under MIT, listed in [the icon catalog](icon-catalog.md), with the importer of Tabler Icons, the file `LICENSE` of a set and its check, and the compiler's list of sets written from the folders ([decision record 40](../architecture/decisions/0040-the-technology-icons-are-tablers-compiled-into-the-compiler.md)). `lonely-chart/messaging` carries the text of the Apache License 2.0 for the logo of Kafka. |
| 2026-12-12 | `lonely-chart/messaging` 0.1.0 with the logo of Apache Kafka, the keys `owner`, `color` and `guidelines` of a product mark, and the rule that a mark is drawn in its owner's color ([decision record 38](../architecture/decisions/0038-a-product-mark-is-drawn-as-its-owner-draws-it.md)). |
| 2026-12-12 | The studio's asset drawer offers the sets. |
| 2026-12-12 | How a document places an asset, and the name a document writes ([decision record 35](../architecture/decisions/0035-a-document-places-an-asset-of-an-imported-set.md)). |
| 2026-12-12 | The importer of Excalidraw libraries and `lonely-chart/infrastructure` 0.1.0, imported with it ([design 24](../architecture/designs/24-excalidraw-libraries.md)). The rule on attributes names the four `stroke-` attributes the check allows, where it said all of them. |
| 2026-12-11 | First written, with `lonely-chart/shapes` 0.1.0, `lonely-chart/annotations` 0.1.0 and the content check. |
