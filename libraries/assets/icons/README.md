# lonely-chart/icons

The icons a story about technology draws: computers and devices, development, databases,
systems, version control, charts, electricity, logic, and files of a type, such as a file of
TypeScript or SQL. A document imports the set as
`- {assets: lonely-chart/icons, version: 0.1.0}` and places an icon as `asset: icons.server`.
Every icon is drawn in the theme's color, or in the color of the appearance's `stroke`
([Place an asset on a canvas](../../../docs/guide/language/place-an-asset.md)).

The 1430 icons are the outline icons of [Tabler Icons](https://tabler.io/icons) 3.57.0, under
the MIT license, in the categories below. They were imported by `tools/import_tabler_icons.py`
from the package `@tabler/icons` that npm serves. The import changed three things in each file
and nothing in a path: it dropped the first path, `M0 0h24v24H0z`, drawn in `none`, which only
marks the frame of the grid; it dropped the attributes `class`, `width` and `height`; and it
added a `<title>`, the name of the icon in words. To change the icons, import a newer package
again; never edit a file by hand.

| Category of Tabler | Icons |
|---|---|
| Development | 74 |
| Database | 65 |
| Computers | 44 |
| Devices | 392 |
| System | 737 |
| Version control | 20 |
| Charts | 40 |
| Electrical | 23 |
| Logic | 8 |
| Document (the files of a type and of code) | 27 |

Tabler's category Brand is not imported: its icons are drawings of other companies' logos, and
a drawing made from a logo is still the logo, with no license of its owner
([design 27](../../../docs/architecture/designs/27-technology-icons-and-brand-marks.md)).

Every icon is listed with its tags in [the icon catalog](../../../docs/reference/icon-catalog.md).

## License

The icons are under the MIT license of Tabler Icons, whose text is in [`LICENSE`](LICENSE). A
page the product builds carries that text with the notices of what it bundles.

## Versions

| Version | What changed |
|---|---|
| 0.1.0 | Imported from Tabler Icons 3.57.0, 1430 icons. |
