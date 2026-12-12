"""Import the technology icons of Tabler Icons as the asset set ``libraries/assets/icons/``.

Tabler Icons (https://tabler.io/icons) is under the MIT license. Its package
``@tabler/icons`` holds every outline icon as an SVG of ``<path>`` elements on a 24 by 24 grid,
stroked in ``currentColor`` with a width of 2, and ``icons.json``, which gives each icon a
category and tags. The import keeps the outline icons of the technology categories, and of the
category ``Document`` only the files of a type and of code, and never the category ``Brand``, whose icons are drawings of other companies' logos (design 27). It
changes three things in each file, the same for every icon, and nothing in a path:

*   it drops the first path, ``M0 0h24v24H0z``, which is stroked and filled with ``none`` and
    only marks the frame of the grid;
*   it drops ``class``, ``width`` and ``height``, which ``make assets`` does not allow and the
    renderer does not read;
*   it adds a ``<title>``, the name of the icon in words.

    uv run --with ruamel.yaml python tools/import_tabler_icons.py <package folder> \\
        --version 3.57.0 [--root libraries/assets] [--catalog docs/reference/icon-catalog.md]

``<package folder>`` is the ``package`` folder of the archive that npm serves, already checked
against the integrity that npm records for it. The import writes the folder ``icons`` whole,
with its manifest, README and ``LICENSE``, and the rows of the catalog page between its two
markers; it refuses a package whose files it does not recognize, and writes nothing then.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import re
import shutil
import sys
import tempfile
import xml.etree.ElementTree as ElementTree
from dataclasses import dataclass
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

import check_content  # noqa: E402  (the rules an asset must meet live there)

ROOT = check_content.ROOT
FOLDER = "icons"
SET = f"lonely-chart/{FOLDER}"
SVG = "http://www.w3.org/2000/svg"

# The categories of Tabler that hold what a story about technology draws, in the order the set
# lists them. `Brand` is never taken: its icons are other companies' logos, redrawn.
CATEGORIES = ("Development", "Database", "Computers", "Devices", "System", "Version control",
              "Charts", "Electrical", "Logic", "Document")
REFUSED_CATEGORIES = ("Brand",)
# Of a category kept only in part, the beginnings of the names taken: of Document, the files of
# a type, such as `file-type-ts`, a page with the letters of its extension, and the files of
# code, which show a language or a format without a logo.
PARTS = {"Document": ("file-type-", "file-code", "file-text-code", "folder-code")}

# The first path of every Tabler icon: the frame of the grid, drawn in `none`.
FRAME = "M0 0h24v24H0z"
# The attributes of the root that the import keeps, and those it drops.
ROOT_KEPT = ("viewBox", "fill", "stroke", "stroke-width", "stroke-linecap", "stroke-linejoin")
ROOT_DROPPED = ("class", "width", "height")
PATH_KEPT = ("d", "fill", "stroke", "stroke-width")
AUTHOR = "Paweł Kuna and the contributors of Tabler Icons"
# The words of Tabler's names that a person reads as letters or writes another way, as the
# title spells them, so that a screen reader says "API" and not a word "Api".
SPELLED = {"2fa": "2FA", "3d": "3D", "ai": "AI", "api": "API", "cpu": "CPU", "gpu": "GPU",
           "http": "HTTP", "id": "ID", "imac": "iMac", "ipad": "iPad", "nfc": "NFC", "pc": "PC",
           "sd": "SD", "sim": "SIM", "tv": "TV", "usb": "USB", "vip": "VIP", "wifi": "Wi-Fi",
           "xbox": "Xbox"}
BEGIN = "<!-- The rows of lonely-chart/icons, written by tools/import_tabler_icons.py. -->"
END = "<!-- The end of the rows of lonely-chart/icons. -->"


class Refused(Exception):
    """The package is not one the import recognizes; nothing is written."""


@dataclass
class Icon:
    """One icon to import: its name in Tabler, its category and its tags."""

    name: str
    category: str
    tags: list[str]


def title_of(name: str) -> str:
    """The name of an icon in words, as a person reads it.

    >>> title_of("device-desktop-analytics")
    'Device desktop analytics'
    >>> title_of("api-app-off")
    'API app off'
    >>> title_of("device-ipad-horizontal")
    'Device iPad horizontal'
    """
    words = [SPELLED.get(word, word) for word in name.split("-")]
    first = words[0] if words[0] in SPELLED.values() else words[0][:1].upper() + words[0][1:]
    return " ".join([first, *words[1:]])


def tag_of(word: str) -> str | None:
    """A tag of Tabler as ``make assets`` writes one, or None when nothing of it is left.

    >>> tag_of("Version control")
    'version-control'
    >>> tag_of("e-mail")
    'e-mail'
    >>> tag_of("&") is None
    True
    """
    words = re.findall(r"[a-z0-9]+", word.lower())
    return "-".join(words) if words else None


def tags_of(icon: Icon) -> list[str]:
    """The tags of an icon: its category, then its own tags, each once, in that order."""
    found: list[str] = []
    for word in [icon.category, *icon.tags]:
        tag = tag_of(word)
        if tag and tag not in found and check_content.TAG.match(tag):
            found.append(tag)
    return found


def read_icons(package: Path) -> list[Icon]:
    """The icons of the kept categories, in the order of ``CATEGORIES`` and then of their names.

    Raises :class:`Refused` when ``icons.json`` is missing or not of the form Tabler writes.
    """
    path = package / "icons.json"
    if not path.is_file():
        raise Refused(f"{path} does not exist: give the `package` folder of @tabler/icons.")
    data = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(data, dict):
        raise Refused("icons.json is not an object of icons by name.")
    icons = []
    for name, entry in data.items():
        if not isinstance(entry, dict) or entry.get("name") != name:
            raise Refused(f"icons.json: the entry `{name}` is not of the form Tabler writes.")
        category = entry.get("category")
        if category in REFUSED_CATEGORIES or category not in CATEGORIES:
            continue
        if category in PARTS and not name.startswith(PARTS[category]):
            continue
        if "outline" not in entry.get("styles", {}):
            continue
        if not check_content.IDENTIFIER.match(name):
            raise Refused(f"icons.json: the name `{name}` is not an identifier of a set.")
        tags = [str(tag) for tag in entry.get("tags", []) if isinstance(tag, (str, int))]
        icons.append(Icon(name, category, tags))
    icons.sort(key=lambda icon: (CATEGORIES.index(icon.category), icon.name))
    return icons


def convert(text: str, title: str) -> str:
    """The SVG of an icon as the set holds it: the frame path and the root's ``class``,
    ``width`` and ``height`` dropped, a ``<title>`` added, every path kept as it is.

    Raises :class:`Refused` for an element, an attribute or a frame it does not expect.
    """
    root = ElementTree.fromstring(text)
    if root.tag != f"{{{SVG}}}svg" or root.get("viewBox") != "0 0 24 24":
        raise Refused("the root is not an svg of 24 by 24")
    for name in root.attrib:
        if name not in ROOT_KEPT and name not in ROOT_DROPPED:
            raise Refused(f"the root has the attribute `{name}`")
    paths = list(root)
    if not paths or paths[0].get("d") != FRAME or paths[0].get("stroke") != "none":
        raise Refused("the first path is not the frame of the grid")
    kept = []
    for path in paths[1:]:
        if path.tag != f"{{{SVG}}}path" or len(path):
            raise Refused(f"an element `{path.tag}` that is not a path")
        for name in path.attrib:
            if name not in PATH_KEPT:
                raise Refused(f"a path has the attribute `{name}`")
        for name in ("fill", "stroke"):
            if path.get(name) not in (None, *check_content.COLORS):
                raise Refused(f"a path has the color `{path.get(name)}`")
        kept.append("<path " + " ".join(f'{name}="{path.get(name)}"' for name in PATH_KEPT if path.get(name) is not None) + "/>")
    if not kept:
        raise Refused("nothing is left to draw")
    head = " ".join(f'{name}="{root.get(name)}"' for name in ROOT_KEPT if root.get(name) is not None)
    title_text = title.replace("&", "&amp;").replace("<", "&lt;")
    return f'<svg xmlns="{SVG}" {head}><title>{title_text}</title>{"".join(kept)}</svg>\n'


def _yaml_text(manifest: dict) -> str:
    from io import StringIO

    from ruamel.yaml import YAML
    from ruamel.yaml.comments import CommentedMap, CommentedSeq

    document = CommentedMap()
    for key in ("set", "version", "license"):
        document[key] = manifest[key]
    entries = CommentedSeq()
    for asset in manifest["assets"]:
        entry = CommentedMap()
        for key, value in asset.items():
            if key == "tags":
                tags = CommentedSeq(value)
                tags.fa.set_flow_style()
                entry[key] = tags
            else:
                entry[key] = value
        entries.append(entry)
    document["assets"] = entries
    writer = YAML()
    writer.width = 4096
    writer.indent(mapping=2, sequence=4, offset=2)
    stream = StringIO()
    writer.dump(document, stream)
    return stream.getvalue()


def _readme(version: str, counts: dict[str, int], total: int) -> str:
    rows = "\n".join(f"| {category}{' (the files of a type and of code)' if category in PARTS else ''} | {counts.get(category, 0)} |" for category in CATEGORIES)
    return f"""# lonely-chart/icons

The icons a story about technology draws: computers and devices, development, databases,
systems, version control, charts, electricity, logic, and files of a type, such as a file of
TypeScript or SQL. A document imports the set as
`- {{assets: lonely-chart/icons, version: 0.1.0}}` and places an icon as `asset: icons.server`.
Every icon is drawn in the theme's color, or in the color of the appearance's `stroke`
([Place an asset on a canvas](../../../docs/guide/language/place-an-asset.md)).

The {total} icons are the outline icons of [Tabler Icons](https://tabler.io/icons) {version}, under
the MIT license, in the categories below. They were imported by `tools/import_tabler_icons.py`
from the package `@tabler/icons` that npm serves. The import changed three things in each file
and nothing in a path: it dropped the first path, `M0 0h24v24H0z`, drawn in `none`, which only
marks the frame of the grid; it dropped the attributes `class`, `width` and `height`; and it
added a `<title>`, the name of the icon in words. To change the icons, import a newer package
again; never edit a file by hand.

| Category of Tabler | Icons |
|---|---|
{rows}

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
| 0.1.0 | Imported from Tabler Icons {version}, {total} icons. |
"""


def catalog_rows(manifest: dict) -> list[str]:
    """The heading and the table of the set, as the catalog page lists them."""
    rows = [f"### {manifest['set']} {manifest['version']}", "", "| Id | Title | Tags |", "|---|---|---|"]
    rows += [f"| `{asset['id']}` | {asset['title']} | {', '.join(asset['tags'])} |" for asset in manifest["assets"]]
    return rows


def write_catalog(page: Path, rows: list[str]) -> None:
    """Replace the text between the two markers of the catalog page with the rows."""
    text = page.read_text(encoding="utf-8")
    if text.count(BEGIN) != 1 or text.count(END) != 1:
        raise Refused(f"{page} does not hold each marker of the rows once.")
    before, rest = text.split(BEGIN)
    _, after = rest.split(END)
    page.write_text(before + BEGIN + "\n\n" + "\n".join(rows) + "\n\n" + END + after, encoding="utf-8")


def import_icons(package: Path, version: str, root: Path, catalog: Path | None) -> int:
    """Write the set ``root/icons`` from the package, whole; gives the number of icons."""
    icons = read_icons(package)
    license_text = (package / "LICENSE").read_text(encoding="utf-8")
    if not license_text.startswith("MIT License"):
        raise Refused("the LICENSE of the package is not the MIT license.")
    assets = []
    counts: dict[str, int] = {}
    with tempfile.TemporaryDirectory(dir=root) as scratch:
        folder = Path(scratch) / FOLDER
        folder.mkdir()
        for icon in icons:
            source = package / "icons" / "outline" / f"{icon.name}.svg"
            try:
                svg = convert(source.read_text(encoding="utf-8"), title_of(icon.name))
            except (Refused, ElementTree.ParseError) as reason:
                raise Refused(f"{source.name}: {reason}") from None
            (folder / f"{icon.name}.svg").write_text(svg, encoding="utf-8")
            counts[icon.category] = counts.get(icon.category, 0) + 1
            assets.append({
                "id": icon.name,
                "file": f"{icon.name}.svg",
                "title": title_of(icon.name),
                "tags": tags_of(icon),
                "sha256": hashlib.sha256(svg.encode()).hexdigest(),
                "source": f"Tabler Icons {version}, icons/outline/{icon.name}.svg",
                "author": AUTHOR,
            })
        manifest = {"set": SET, "version": "0.1.0", "license": "MIT", "assets": assets}
        (folder / "manifest.yaml").write_text(_yaml_text(manifest), encoding="utf-8")
        (folder / "README.md").write_text(_readme(version, counts, len(assets)), encoding="utf-8")
        (folder / "LICENSE").write_text(license_text, encoding="utf-8")
        target = root / FOLDER
        if target.exists():
            shutil.rmtree(target)
        shutil.move(str(folder), target)
    if catalog is not None:
        write_catalog(catalog, catalog_rows(manifest))
    return len(assets)


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=(__doc__ or "").splitlines()[0])
    parser.add_argument("package", type=Path, help="the package folder of @tabler/icons")
    parser.add_argument("--version", required=True, help="the version of the package, such as 3.57.0")
    parser.add_argument("--root", type=Path, default=ROOT / "libraries" / "assets")
    parser.add_argument("--catalog", type=Path, default=ROOT / "docs" / "reference" / "icon-catalog.md")
    arguments = parser.parse_args(argv)
    try:
        count = import_icons(arguments.package, arguments.version, arguments.root, arguments.catalog)
    except Refused as reason:
        print(f"Refused, nothing written: {reason}")
        return 1
    print(f"Wrote {SET}: {count} icons, and their rows in {arguments.catalog}.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
