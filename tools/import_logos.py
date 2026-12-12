"""Write the asset set ``libraries/assets/logos/``: the logo of each product Simple Icons holds.

A logo is the mark of a product, drawn as its owner draws it, in its brand color (decision
record 38). The drawings come from Simple Icons, whose package is under CC0 1.0 but whose
logos remain the trademarks of their owners, some under a license of their own. The project
holds them in a folder of their own, outside its MIT and CC0 licenses, each recorded as a
trademark with its source, its color, its owner's rules when Simple Icons gives them and its
license when Simple Icons records one (decision record 43). The identifiers are those of
`lonely-chart/badges`, so that `logos.postgresql` and `badges.postgresql` name one product.

    uv run --with ruamel.yaml python tools/import_logos.py <package folder> --version 16.40.0 \\
        [--root libraries/assets] [--catalog docs/reference/logo-catalog.md]

``<package folder>`` is the ``package`` folder of the archive ``simple-icons`` that npm serves.
The import writes the folder ``logos`` whole, with its manifest, README and ``LICENSE``, and
the rows of the catalog page between its markers; it refuses a package or a drawing it does
not recognize, and writes nothing then.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import shutil
import sys
import tempfile
import xml.etree.ElementTree as ElementTree
from dataclasses import dataclass, field
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

import check_content  # noqa: E402  (the rules an asset must meet live there)
import import_badges  # noqa: E402  (the identifiers of the products live there)

ROOT = check_content.ROOT
FOLDER = "logos"
SET = f"lonely-chart/{FOLDER}"
VERSION = "0.1.0"
SVG = "http://www.w3.org/2000/svg"
BEGIN = "<!-- The rows of lonely-chart/logos, written by tools/import_logos.py. -->"
END = "<!-- The end of the rows of lonely-chart/logos. -->"
RESTRICTED_BEGIN = "<!-- The logos under restrictive terms, written by tools/import_logos.py. -->"
RESTRICTED_END = "<!-- The end of the logos under restrictive terms. -->"
Refused = import_badges.Refused


def restricted(license_name: str | None) -> bool:
    """Whether a license asks what the project's own content never asks: to share alike, to
    use without commerce, to keep unchanged, or the terms of the GPL.

    >>> [restricted(name) for name in ("CC-BY-SA-4.0", "CC-BY-NC-4.0", "GPL-3.0-only", "MIT", None)]
    [True, True, True, False, False]
    """
    if license_name is None:
        return False
    return any(part in license_name for part in ("-SA-", "-NC", "-ND-", "GPL"))


@dataclass
class Logo:
    """One logo to write: the entry of its manifest and the text of its file."""

    id: str
    title: str
    color: str
    source: str
    svg: str
    tags: list[str] = field(default_factory=list)
    license: str | None = None
    guidelines: str | None = None

    @property
    def file(self) -> str:
        return f"{self.id}.svg"


def convert(text: str, title: str) -> str:
    """The SVG of a logo as the set holds it: its frame and its paths, drawn in
    ``currentColor``, which the player sets to the mark's color.

    >>> convert('<svg role="img" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">'
    ...         '<title>A&amp;B</title><path d="M0 0h24v24H0z"/></svg>', "A&B")
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><title>A&amp;B</title><path d="M0 0h24v24H0z"/></svg>\\n'
    """
    root = ElementTree.fromstring(text)
    if root.tag != f"{{{SVG}}}svg" or not root.get("viewBox"):
        raise Refused(f"`{title}`: the root is not an svg with a viewBox")
    for name in root.attrib:
        if name not in ("viewBox", "role"):
            raise Refused(f"`{title}`: the root has the attribute `{name}`")
    paths = []
    for child in root:
        name = child.tag.removeprefix(f"{{{SVG}}}")
        if name == "title":
            continue
        if name != "path" or len(child) or set(child.attrib) != {"d"}:
            raise Refused(f"`{title}`: an element `{name}` that is not a path of one `d`")
        paths.append(f'<path d="{child.get("d")}"/>')
    if not paths:
        raise Refused(f"`{title}`: nothing is left to draw")
    title_text = title.replace("&", "&amp;").replace("<", "&lt;")
    return (
        f'<svg xmlns="{SVG}" viewBox="{root.get("viewBox")}" fill="currentColor">'
        f"<title>{title_text}</title>{''.join(paths)}</svg>\n"
    )


def read_logos(package: Path) -> list[Logo]:
    """The logos of the package, in the order of their identifiers."""
    entries = import_badges.read_entries(package)
    logos = []
    for entry, name in zip(entries, import_badges.identifiers(entries), strict=True):
        path = package / "icons" / f"{entry['slug']}.svg"
        if not path.is_file():
            raise Refused(f"`{entry['title']}` has no icons/{entry['slug']}.svg.")
        source = entry.get("source")
        if not isinstance(source, str) or not source:
            raise Refused(f"`{entry['title']}` records no source.")
        license_data = entry.get("license") or {}
        kind = license_data.get("type")
        guidelines = entry.get("guidelines")
        # A license of the owner's own words is the owner's rules: it goes where they go.
        if kind == "custom":
            kind = None
            guidelines = guidelines or license_data.get("url")
        if guidelines is not None and not str(guidelines).startswith("https://"):
            guidelines = None
        logos.append(Logo(
            id=name,
            title=entry["title"],
            color=f"#{entry['hex']}",
            source=source,
            svg=convert(path.read_text(encoding="utf-8"), entry["title"]),
            tags=["logo", *import_badges.tags_of(entry, name)],
            license=kind,
            guidelines=guidelines,
        ))
    return sorted(logos, key=lambda logo: logo.id)


def entry_line(logo: Logo) -> str:
    """One line of the manifest, a flow mapping, so that 3,500 entries stay small.

    >>> line = entry_line(Logo("go", "Go", "#00ADD8", "https://go.dev", "<svg/>", ["logo"], "BSD-3-Clause"))
    >>> line.startswith('  - {id: "go", file: "go.svg", title: "Go", tags: [logo], sha256: "')
    True
    >>> line.split('", ', 4)[-1]
    'license: "BSD-3-Clause", source: "https://go.dev", trademark: true, color: "#00ADD8"}'
    """
    quoted = import_badges.quoted
    digest = hashlib.sha256(logo.svg.encode("utf-8")).hexdigest()
    parts = [
        f"id: {quoted(logo.id)}",
        f"file: {quoted(logo.file)}",
        f"title: {quoted(logo.title)}",
        f"tags: [{', '.join(logo.tags)}]",
        f"sha256: {quoted(digest)}",
    ]
    if logo.license:
        parts.append(f"license: {quoted(logo.license)}")
    parts.append(f"source: {quoted(logo.source)}")
    if logo.license and logo.license.startswith("CC-BY"):
        parts.append(f"attribution: {quoted(attribution(logo))}")
    parts += ["trademark: true", f"color: {quoted(logo.color)}"]
    if logo.guidelines:
        parts.append(f"guidelines: {quoted(logo.guidelines)}")
    return "  - {" + ", ".join(parts) + "}"


def attribution(logo: Logo) -> str:
    """The text a story that shows a logo under a Creative Commons license with attribution shows.

    >>> attribution(Logo("x", "X", "#000000", "https://x.org/logo.svg", "", [], "CC-BY-4.0"))
    'The logo of X, by its owner, from https://x.org/logo.svg, under CC BY 4.0'
    """
    words = (logo.license or "").replace("-", " ")
    return f"The logo of {logo.title}, by its owner, from {logo.source}, under {words}"


def manifest_text(logos: list[Logo], version: str) -> str:
    """The manifest of the set."""
    head = (
        f"# The logos of {len(logos)} products, written by tools/import_logos.py from Simple\n"
        f"# Icons {version}. Each is a trademark of its owner, outside the project's licenses:\n"
        "# read LICENSE before using one (decision record 43).\n"
        f"set: {SET}\nversion: {VERSION}\nlicense: {check_content.TRADEMARK_LICENSE}\nassets:\n"
    )
    return head + "\n".join(entry_line(logo) for logo in logos) + "\n"


def licenses_of(logos: list[Logo]) -> dict[str, list[Logo]]:
    """The logos by the license Simple Icons records for them, the most used first."""
    found: dict[str, list[Logo]] = {}
    for logo in logos:
        if logo.license:
            found.setdefault(logo.license, []).append(logo)
    return dict(sorted(found.items(), key=lambda item: (-len(item[1]), item[0])))


def license_text(logos: list[Logo], version: str) -> str:
    """The notice of the set: whose marks these are, and the license of each that has one."""
    groups = licenses_of(logos)
    recorded = sum(len(group) for group in groups.values())
    lines = [
        "The logos of lonely-chart/logos",
        "",
        f"The {len(logos):,} files of this folder are the logos of products, drawn by Simple Icons",
        f"{version} (https://simpleicons.org) after their owners' own drawings. The work of Simple",
        "Icons is under CC0 1.0, but each logo is a trademark of its owner and may be protected by",
        "copyright. The logos are NOT under the MIT license of lonely-chart nor under the CC0 1.0",
        "of its content: the project gives no license to them, and no right to use them.",
        "",
        "Using a logo to refer to its product, in the colors and proportions its owner gives, is",
        "how Simple Icons and the owners' rules mostly allow it. A story that shows a logo does not",
        "say that the owner endorses it. Before showing a logo in a product, a publication or an",
        "advertisement, read the owner's rules: the manifest gives their address under",
        "`guidelines` when Simple Icons records it, and the drawing's origin under `source`.",
        "",
        f"Simple Icons records a license for {recorded} of the logos. Those under a Creative Commons",
        "license with attribution carry their `attribution`, the text a story must show beside them.",
        "Those marked below as restrictive ask what the project's own content never asks: to share",
        "alike, not to sell, not to change, or the terms of the GPL. Check them before you publish.",
        "",
    ]
    for name, group in groups.items():
        mark = " (restrictive)" if restricted(name) else ""
        lines.append(f"{name}{mark}, https://spdx.org/licenses/{name}.html:")
        lines.append("    " + ", ".join(logo.id for logo in group))
        lines.append("")
    return "\n".join(lines)


def readme_text(logos: list[Logo], version: str) -> str:
    """The README of the set."""
    groups = licenses_of(logos)
    hard = sum(len(group) for name, group in groups.items() if restricted(name))
    return f"""# lonely-chart/logos

The logo of each of {len(logos):,} products, from [Simple Icons](https://simpleicons.org)
{version}, in its brand color. A document places one as it places any asset, with
`asset: logos.postgresql`, and the drawer finds it by its name. The identifiers are those of
`lonely-chart/badges`. The list is in [the logo catalog](../../../docs/reference/logo-catalog.md).

**These logos are trademarks of their owners, outside the project's licenses.** The code of
lonely-chart is under MIT and its content under CC0 1.0; this folder is under neither, and
[`LICENSE`](LICENSE) says what that means (decision record 43). {hard} logos carry terms the
project's own content never carries, share-alike, non-commercial, no-derivatives or the GPL;
the catalog lists them.

A logo is drawn as its owner draws it: in its color, never in the theme's, on a plate where
the canvas would hide it (decision record 38). Simple Icons does not hold the logos whose
owners asked it to remove them, such as Amazon Web Services, Microsoft Azure, Java and OpenAI;
`lonely-chart/badges` names those.

`tools/import_logos.py` writes this folder whole; do not edit it by hand.
"""


def catalog_rows(logos: list[Logo]) -> list[str]:
    """The heading and the table of the set, as ``make assets`` compares them.

    >>> catalog_rows([Logo("go", "Go", "#00ADD8", "", "", ["logo", "golang"])])[-1]
    '| `go` | Go | logo, golang |'
    """
    rows = [f"### {SET} {VERSION}", "", "| Identifier | Title | Tags |", "|---|---|---|"]
    rows += [f"| `{logo.id}` | {logo.title} | {', '.join(logo.tags)} |" for logo in logos]
    return rows


def restricted_rows(logos: list[Logo]) -> list[str]:
    """The table of the logos under restrictive terms, in the order of their identifiers."""
    rows = ["| Logo | Product | License |", "|---|---|---|"]
    rows += [f"| `logos.{logo.id}` | {logo.title} | {logo.license} |" for logo in logos if restricted(logo.license)]
    return rows


def replace_between(text: str, begin: str, end: str, rows: list[str], page: Path) -> str:
    """The text with what lies between the two markers replaced by the rows."""
    if text.count(begin) != 1 or text.count(end) != 1:
        raise Refused(f"{page} does not hold each marker `{begin}` once.")
    before, rest = text.split(begin)
    _, after = rest.split(end)
    return before + begin + "\n\n" + "\n".join(rows) + "\n\n" + end + after


def write_catalog(page: Path, logos: list[Logo]) -> None:
    """Write the two tables of the catalog page between their markers."""
    text = page.read_text(encoding="utf-8")
    text = replace_between(text, RESTRICTED_BEGIN, RESTRICTED_END, restricted_rows(logos), page)
    text = replace_between(text, BEGIN, END, catalog_rows(logos), page)
    page.write_text(text, encoding="utf-8")


def import_logos(package: Path, version: str, root: Path, catalog: Path | None) -> int:
    """Write the set ``root/logos`` from the package, whole; gives the number of logos."""
    found = json.loads((package / "package.json").read_text(encoding="utf-8")).get("version")
    if found != version:
        raise Refused(f"the package is Simple Icons {found}, not {version}.")
    logos = read_logos(package)
    with tempfile.TemporaryDirectory(dir=root) as scratch:
        folder = Path(scratch) / FOLDER
        folder.mkdir()
        for logo in logos:
            (folder / logo.file).write_text(logo.svg, encoding="utf-8")
        (folder / "manifest.yaml").write_text(manifest_text(logos, version), encoding="utf-8")
        (folder / "README.md").write_text(readme_text(logos, version), encoding="utf-8")
        (folder / "LICENSE").write_text(license_text(logos, version), encoding="utf-8")
        problems = check_content.check_set(folder, check_content.allowed_licenses(ROOT / "deny.toml"))
        if problems:
            raise Refused("the set does not pass make assets:\n" + "\n".join(problems[:20]))
        target = root / FOLDER
        if target.exists():
            shutil.rmtree(target)
        shutil.move(str(folder), target)
    if catalog is not None:
        write_catalog(catalog, logos)
    return len(logos)


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=(__doc__ or "").splitlines()[0])
    parser.add_argument("package", type=Path, help="the package folder of the simple-icons archive")
    parser.add_argument("--version", required=True, help="the version of Simple Icons the folder holds")
    parser.add_argument("--root", type=Path, default=ROOT / "libraries" / "assets")
    parser.add_argument("--catalog", type=Path, help="the catalog page whose rows to write")
    arguments = parser.parse_args(argv)
    try:
        count = import_logos(arguments.package, arguments.version, arguments.root, arguments.catalog)
    except Refused as error:
        print(f"The import wrote nothing: {error}", file=sys.stderr)
        return 1
    print(f"Wrote {SET}: {count} logos.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
