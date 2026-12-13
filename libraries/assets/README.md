# Asset sets

The asset bank: drawings an author drags onto a canvas from the studio's asset drawer.
Each folder is a set with a `manifest.xml` that lists every file with its title, tags,
license and checksum, a `README.md` with its history, a `LICENSE` when a license asks for its
text to travel with the drawings, and the files themselves
([the monorepo, the asset bank](../../docs/architecture/monorepo.md#the-asset-bank)). The
manifest is checked by its own XSD, `packages/contracts/asset-manifest-1.0.xsd`, in `make xml`,
and against the files by `make assets`
([the manifest of an asset set](../../docs/reference/asset-manifest.md)). A folder may not hold
a `manifest.yaml` beside it, the spelling of the sets before
[decision record 45](../../docs/architecture/decisions/0045-the-manifest-of-an-asset-set-is-xml-checked-by-an-xsd-of-its-own.md).

A document imports a set and places its drawings with `asset`, as `asset:
infrastructure.server` ([Place an asset on a canvas](../../docs/guide/language/place-an-asset.md)).
The command line carries every file of every set in `lcl::assets::OFFICIAL`, which its build
script, `crates/lcl/build.rs`, writes from these folders, and a test refuses a file of a folder
that the list leaves out. The compiler in a page carries only each set's name and version, and
receives a set's files as a bundle when a document imports it
([how a set reaches the compiler](../../docs/reference/assets.md#how-a-set-reaches-the-compiler)).

| Set | Version | What it holds |
|---|---|---|
| [`badges/`](badges/README.md) | 0.1.0 | 3,537 badges of products, each the product's name on its brand color, from the data of Simple Icons under CC0, with 60 products named without a color; no file, listed in [the badge catalog](../../docs/reference/badge-catalog.md) |
| [`logos/`](logos/README.md) | 0.1.0 | 3,477 logos of products from Simple Icons, each in its brand color, the trademarks of their owners **outside the project's licenses**, with a notice in [`logos/LICENSE`](logos/LICENSE); listed in [the logo catalog](../../docs/reference/logo-catalog.md) |
| [`aws/`](aws/README.md) | 0.1.0 | 763 icons of the AWS Architecture Icons, the services, categories, groups and resources, each in its owner's colors, trademarks of Amazon Web Services **outside the project's licenses**; listed in [the catalog of the clouds' icons](../../docs/reference/cloud-catalog.md) |
| [`azure/`](azure/README.md) | 0.1.0 | 644 icons of the Azure Public Service Icons, in their colors, trademarks of Microsoft **outside the project's licenses** |
| [`gcp/`](gcp/README.md) | 0.1.0 | 216 icons of the Google Cloud products, in their colors, trademarks of Google **outside the project's licenses** |
| [`brands/`](brands/README.md) | 0.1.0 | 2,085 logos of products in all their colors, from gilbarbara/logos, trademarks of their owners **outside the project's licenses** |
| [`icons/`](icons/README.md) | 0.1.0 | 1,430 technology icons of Tabler Icons under MIT: computers and devices, development, databases, systems, version control, charts, electricity and logic, listed in [the icon catalog](../../docs/reference/icon-catalog.md) |
| [`shapes/`](shapes/README.md) | 0.1.0 | Geometric and diagram shapes: boxes, an ellipse, a diamond, a cylinder, a page, block arrows |
| [`annotations/`](annotations/README.md) | 0.1.0 | Marks that point at, group or judge: callouts, a brace, a bracket, a ring, an underline, a pointer, a check and a cross |
| [`infrastructure/`](infrastructure/README.md) | 0.1.0 | Servers and networks: a server, a computer, a cloud, a container, a lock, a queue, a user and a cable, imported from an Excalidraw library |
| [`messaging/`](messaging/README.md) | 0.1.0 | Messaging and streaming: a queue, a topic, a partition, an event, a stream, a producer and a consumer, and the official logo of Apache Kafka |

Every asset and every rule are listed in
[the reference of the asset sets](../../docs/reference/assets.md), every element of a manifest
in [the manifest of an asset set](../../docs/reference/asset-manifest.md), and how to add one is in
[Add an asset to a set](../../docs/guide/libraries/add-an-asset.md).

## The checks

`make assets` runs `tools/check_content.py`. It fails for:

*   a file without an entry, an entry without a file, or a checksum that differs;
*   a license outside the policy of decision record 9, or an asset from outside without its
    `source`, `author` and, under CC BY 4.0, its `attribution`;
*   a set under MIT, Apache 2.0 or another license of deny.toml without its `LICENSE`;
*   an SVG that holds anything but shapes, writes a color of its own, declares an entity or
    is larger than 16 KiB;
*   a reference page that does not list the sets, their versions and their assets: the
    reference of the asset sets, the icon catalog for `icons`, the badge catalog for
    `badges`, the logo catalog for `logos` and the catalog of the clouds' icons for `aws`,
    `azure`, `gcp` and `brands`;
*   in `logos`, a license other than `LicenseRef-Trademark`, an entry that is not a mark, a
    logo over 64 KiB, or a folder without its notice; and `LicenseRef-Trademark` anywhere
    else but `aws`, `azure`, `gcp` and `brands`;
*   `colors="kept"` on a manifest that holds no `<logo>` or outside those five folders, and
    in a set that keeps its colors, a fill or a stroke not written as `#RRGGBB` or a file
    over 128 KiB;
*   a badge without a name, with a name longer than 40 characters, with a file, or with a
    color not written as `#` and six uppercase hexadecimal digits.

## Versions

Each set carries its own version, by
[Semantic Versioning](https://semver.org/spec/v2.0.0.html). A new asset raises the minor
version, a changed drawing the patch version. While the major number is 0, removing or
renaming an asset also raises the minor version, with a line in the history that says so.

## License

The drawings of the project are dedicated to the public domain under
[CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/), so a story made from
them owes no attribution. The icons of `icons/` are under the MIT license of Tabler Icons,
whose text is in [`icons/LICENSE`](icons/LICENSE) and travels in every page the product
builds; a story drawn with them owes no credit on its slides. The names and colors of
`badges/` come from the data of Simple Icons, under CC0; a badge draws no logo, and its name
stays its owner's trademark, shown only to refer to the product. A product mark, such as `messaging/kafka.svg`, is under its owner's
license, named in its entry of the manifest, and remains its owner's trademark. It is drawn
as its owner draws it, in the owner's color, never in the theme's
([decision record 38](../../docs/architecture/decisions/0038-a-product-mark-is-drawn-as-its-owner-draws-it.md)).

**The logos of `logos/` are under none of the project's licenses.** They are the trademarks
of their owners, drawn by Simple Icons; the project gives no license to them, and some carry
share-alike, non-commercial, no-derivatives or GPL terms. Read [`logos/LICENSE`](logos/LICENSE)
and the owner's rules before publishing a story that shows one
([decision record 44](../../docs/architecture/decisions/0044-the-logos-of-products-are-held-as-trademarks-outside-the-projects-licenses.md)).

**The drawings of `aws/`, `azure/`, `gcp/` and `brands/` are under none of the project's
licenses either.** They are the icons the clouds publish for their services and logos of
products, drawn in their owners' colors. AWS and Microsoft allow their icons in diagrams and
documentation and grant no redistribution; the owner of the project chose to hold them and
took that risk. Read each folder's `LICENSE` before publishing a story that shows one
([decision record 46](../../docs/architecture/decisions/0046-the-icons-of-the-clouds-and-the-logos-in-color-keep-their-owners-colors.md)).
