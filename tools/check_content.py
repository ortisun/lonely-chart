"""Check the asset sets of ``libraries/assets/`` against rule 2 of the monorepo.

Each folder of ``libraries/assets/`` is a set: a manifest, ``manifest.xml``, or
``manifest.yaml`` as sets were written before decision record 45, a ``README.md``, the files
the manifest lists, and a ``LICENSE`` when an asset's license asks for its text to travel with
it. ``tools/asset_manifest.py`` reads both spellings into the same data. The check fails for a
folder that holds both, an element or an attribute a manifest of XML does not have, a file
without an entry, an entry without a file, a checksum that
differs, a license outside the policy of decision record 9, a set under MIT, Apache 2.0 or
another such license without its ``LICENSE``, a key it does not know, and an SVG that could run
code, reach the network or ignore the theme. A set of badges, ``<badge>`` or
``kind: badges``, holds no files: each entry is a product's name and, when it has one, its brand
color, which the renderer draws as a badge (decision record 41). The folders of
``TRADEMARK_SETS``, ``logos`` alone, hold the trademarks of their owners outside the project's
licenses (decision record 44): their set is under ``LicenseRef-Trademark``, every entry is a
mark with its source and color, ``<logo>`` in XML, records the
license its source gives whatever it is, may weigh 64 KiB, and the folder carries its notice in
``LICENSE``. With ``--reference``, given once for each page, it also compares the sets with the
tables of ``docs/reference/assets.md``, ``icon-catalog.md``, ``badge-catalog.md`` and
``logo-catalog.md``, where every set has its section.

It needs ruamel.yaml, which ``make assets`` provides, for a manifest of YAML, and ends with 1
when a set breaks a rule.

    uv run --with ruamel.yaml python tools/check_content.py
    uv run --with ruamel.yaml python tools/check_content.py --reference docs/reference/assets.md \\
        --reference docs/reference/icon-catalog.md --reference docs/reference/badge-catalog.md \\
        --reference docs/reference/logo-catalog.md
"""

from __future__ import annotations

import argparse
import hashlib
import re
import sys
import tomllib
import xml.etree.ElementTree as ElementTree
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

import asset_manifest  # noqa: E402  (the reader of both spellings of a manifest)

ROOT = Path(__file__).resolve().parent.parent
SVG = "{http://www.w3.org/2000/svg}"

# The project's own content is under CC0 1.0. An asset from outside may also be under
# CC BY 4.0, with its attribution, or under a permissive software license of deny.toml.
CONTENT_LICENSES = ("CC0-1.0", "CC-BY-4.0")

# What a file of a set may hold: shapes, never script, links, styles, images or text that
# the theme cannot reach. An unknown element or attribute is refused, not dropped.
ELEMENTS = ("svg", "g", "path", "rect", "circle", "ellipse", "line", "polyline", "polygon",
            "title", "desc")
ATTRIBUTES = {
    "viewBox", "width", "height", "d", "x", "y", "x1", "y1", "x2", "y2", "cx", "cy", "r",
    "rx", "ry", "points", "transform", "fill", "stroke", "stroke-width", "stroke-linecap",
    "stroke-linejoin", "stroke-dasharray", "fill-rule", "opacity", "vector-effect",
}
# The colors come from the theme: the player sets `color` from its tokens.
COLORS = ("currentColor", "none")
LARGEST = 16 * 1024
# The folders whose drawings are trademarks of their owners, outside the project's licenses
# (decision record 44): the set's license is this one, every entry is a mark and records the
# license its source gives, if any, and a logo may be as large as its owner draws it.
TRADEMARK_SETS = ("logos", "aws", "azure", "gcp", "brands")
TRADEMARK_LICENSE = "LicenseRef-Trademark"
TRADEMARK_LARGEST = 64 * 1024
SPDX = re.compile(r"^[A-Za-z0-9.+-]+$")
# A set of trademarks whose manifest says `colors: kept` keeps the colors its owners draw in,
# written in its files (decision record 46): a fill or a stroke is then `#` and six hexadecimal
# digits, and a shape may give its opacities.
KEPT_COLOR = re.compile(r"^#[0-9A-Fa-f]{6}$")
KEPT_ATTRIBUTES = {"fill-opacity", "stroke-opacity"}
KEPT_LARGEST = 128 * 1024
SUFFIXES = (".svg",)

SET_KEYS = ("set", "version", "license", "assets")
# A set may say what kind of asset it holds: drawings, the default, or badges, each a product's
# name on its color, with no file (decision record 41).
OPTIONAL_SET_KEYS = ("kind", "colors")
KINDS = ("drawings", "badges")
BADGE_KEYS = ("id", "title", "color", "tags")
ASSET_KEYS = ("id", "file", "title", "tags", "sha256", "license", "source", "author",
              "attribution", "trademark", "owner", "color", "guidelines")
# A product mark is drawn as its owner draws it (decision record 38): in its owner's color,
# written as six hexadecimal digits, never in the theme's.
MARK_COLOR = re.compile(r"^#[0-9A-F]{6}$")
REQUIRED = ("id", "file", "title", "tags", "sha256")
IDENTIFIER = re.compile(r"^[a-z][a-z0-9]*(-[a-z0-9]+)*$")
SEMANTIC = re.compile(r"^\d+\.\d+\.\d+$")
TAG = re.compile(r"^[a-z0-9]+(-[a-z0-9]+)*$")
SUM = re.compile(r"^[0-9a-f]{64}$")
KNOWN_FILES = (asset_manifest.XML_FILE, asset_manifest.YAML_FILE, "README.md", "LICENSE")
# The licenses whose text a set need not carry: CC0 asks for none, and CC BY 4.0 asks for the
# attribution each asset records. Any other license travels with its text, in `LICENSE`.
NO_TEXT_LICENSES = ("CC0-1.0", "CC-BY-4.0")


def allowed_licenses(deny: Path) -> set[str]:
    """The licenses an asset may have: those of content, and those of ``deny.toml``."""
    with deny.open("rb") as file:
        policy = tomllib.load(file)
    return set(policy["licenses"]["allow"]) | set(CONTENT_LICENSES)


def words(items: tuple[str, ...]) -> str:
    """``a, b and c``, or ``a`` alone."""
    if len(items) == 1:
        return items[0]
    return ", ".join(items[:-1]) + " and " + items[-1]


def load(path: Path, problems: list[str], where: str) -> object:
    """The manifest as plain data, in either spelling, or None after recording why it cannot be
    read. The problems of the structure of a manifest of XML are recorded, each after ``where``."""
    found: list[str] = []
    try:
        manifest = asset_manifest.read(path, found)
    except (asset_manifest.ManifestError, UnicodeDecodeError) as error:
        problems.append(f"{where}: the manifest cannot be read: {error}".replace("\n", " "))
        return None
    problems.extend(f"{where}: {problem}" for problem in found)
    return manifest


def check_svg(path: Path, where: str, problems: list[str], largest: int = LARGEST,
              kept: bool = False) -> None:
    """Refuse an SVG that runs code, reaches outside, hard-codes a color or is too large.

    A drawing of a set that keeps its colors (``kept``) writes its colors as ``#RRGGBB``."""
    data = path.read_bytes()
    if len(data) > largest:
        problems.append(
            f"{where}: the file has {len(data)} bytes, more than the {largest} an asset of a "
            "set may have."
        )
        return
    text = data.decode("utf-8", errors="replace")
    if "<!DOCTYPE" in text or "<!ENTITY" in text:
        problems.append(f"{where}: the file declares a document type or an entity; an asset has neither.")
        return
    try:
        root = ElementTree.fromstring(text)
    except ElementTree.ParseError as error:
        problems.append(f"{where}: the file is not well-formed XML: {error}.")
        return
    if root.tag != f"{SVG}svg":
        problems.append(f"{where}: the root element is `{root.tag}`, not `svg` of the SVG namespace.")
        return
    if "viewBox" not in root.attrib:
        problems.append(f"{where}: the root `svg` has no `viewBox`, so the asset cannot be scaled.")
    for element in root.iter():
        name = element.tag.removeprefix(SVG)
        if name not in ELEMENTS:
            problems.append(
                f"{where}: the element `{name}` is not allowed; an asset holds only shapes: "
                f"{words(ELEMENTS)}."
            )
            continue
        for attribute, value in element.attrib.items():
            if kept and attribute in KEPT_ATTRIBUTES:
                continue
            if attribute not in ATTRIBUTES:
                problems.append(f"{where}: the attribute `{attribute}` of `{name}` is not allowed.")
            elif kept and attribute in ("fill", "stroke"):
                if value != "none" and not KEPT_COLOR.match(value):
                    problems.append(
                        f"{where}: `{attribute}` is `{value}`; a drawing that keeps its colors "
                        "writes `#` and six hexadecimal digits, or `none` (decision record 46)."
                    )
            elif attribute in ("fill", "stroke") and value not in COLORS:
                problems.append(
                    f"{where}: `{attribute}` is `{value}`; an asset takes its color from the "
                    "theme, so it is `currentColor` or `none`."
                )


def check_mark(item: dict, label: str, problems: list[str], trademarks: bool = False,
               xml: bool = False) -> None:
    """Check the keys of a product mark: its owner, its color and its guidelines.

    In a set of trademarks the owner may be left out: Simple Icons, where those logos come
    from, does not record who owns each. In XML the element of the entry already asks for what
    it needs, `owner` and `color` of a `<mark>`, `source` and `color` of a `<logo>`.
    """
    mark = item.get("trademark") is True
    if trademarks and not mark:
        problems.append(
            f"{label}: every asset of this set is the trademark of its owner; write "
            + ("it as `<logo>`" if xml else "`trademark: true`") + " (decision record 44)."
        )
    if mark:
        needed = ("color", "source") if trademarks else ("owner", "color", "source")
        if xml:
            needed = () if trademarks else ("source",)
        missing = [key for key in needed if not item.get(key)]
        if missing and xml:
            problems.append(f"{label}: a product mark records its `source`, where it was taken from.")
        elif missing:
            problems.append(
                f"{label}: a product mark records {words(tuple(missing))}: who owns it, the "
                "color it is drawn in, and where it was taken from."
            )
    else:
        for key in ("owner", "color", "guidelines"):
            if key in item:
                problems.append(
                    f"{label}: `{key}` belongs to a product mark; write `trademark: true`, or "
                    "remove it."
                )
    color = item.get("color")
    if "color" in item and (not isinstance(color, str) or not MARK_COLOR.match(color)):
        problems.append(
            f"{label}: `color` is `{color}`; it is written as `#` and six uppercase "
            "hexadecimal digits, such as `#231F20`."
        )
    guidelines = item.get("guidelines")
    if "guidelines" in item and (
        not isinstance(guidelines, str) or not guidelines.startswith("https://")
    ):
        problems.append(f"{label}: `guidelines` is the https address of the owner's rules.")


def check_badge(item: object, where: str, problems: list[str], xml: bool = False) -> str | None:
    """Check one entry of a set of badges: an id, the product's name, and its color if any."""
    if not isinstance(item, dict):
        problems.append(f"{where}: a badge is a mapping of keys, not `{item}`.")
        return None
    name = item.get("id")
    label = f"{where}: badge `{name}`"
    for key in () if xml else item:
        if key not in BADGE_KEYS:
            problems.append(
                f"{label}: the key `{key}` is not part of a badge. The keys are "
                f"{words(BADGE_KEYS)}; a badge has no file."
            )
    if not isinstance(name, str) or not IDENTIFIER.match(name):
        problems.append(f"{label}: the id is not lowercase words joined by `-`.")
    title = item.get("title")
    if not isinstance(title, str) or not title.strip():
        problems.append(f"{label}: the title, the name the badge shows, is missing or empty.")
    elif len(title) > 40:
        problems.append(f"{label}: the name has {len(title)} characters; a badge shows at most 40.")
    color = item.get("color")
    if "color" in item and (not isinstance(color, str) or not MARK_COLOR.match(color)):
        problems.append(
            f"{label}: `color` is `{color}`; it is written as `#` and six uppercase "
            "hexadecimal digits, such as `#4169E1`."
        )
    tags = item.get("tags")
    if "tags" in item and (
        not isinstance(tags, list) or not tags
        or not all(isinstance(tag, str) and TAG.match(tag) for tag in tags)
    ):
        problems.append(f"{label}: `tags` is a list of lowercase words, at least one.")
    return name if isinstance(name, str) else None


def check_asset(item: object, folder: Path, allowed: set[str], set_license: object,
                where: str, problems: list[str], xml: bool = False, kept: bool = False) -> str | None:
    """Check one entry and its file. Returns the id, or None when the entry has none.

    An entry of a set of trademarks (``TRADEMARK_SETS``) records the license its source gives,
    whatever it is, and needs no author, since the owner drew it.
    """
    trademarks = folder.name in TRADEMARK_SETS
    if not isinstance(item, dict):
        problems.append(f"{where}: an asset is a mapping of keys, not `{item}`.")
        return None
    name = item.get("id")
    label = f"{where}: asset `{name}`"
    # In XML the reader of the manifest reports an attribute out of place or missing.
    for key in () if xml else item:
        if key not in ASSET_KEYS:
            problems.append(
                f"{label}: the key `{key}` is not part of an asset entry. The keys are "
                f"{words(ASSET_KEYS)}."
            )
    for key in () if xml else REQUIRED:
        if key not in item:
            problems.append(f"{label}: the key `{key}` is missing.")
    if not isinstance(name, str) or not IDENTIFIER.match(name):
        problems.append(f"{label}: the id is not lowercase words joined by `-`.")
    title = item.get("title")
    if "title" in item and (not isinstance(title, str) or not title.strip()):
        problems.append(f"{label}: the title is empty.")
    tags = item.get("tags")
    if "tags" in item and (
        not isinstance(tags, list) or not tags
        or not all(isinstance(tag, str) and TAG.match(tag) for tag in tags)
    ):
        problems.append(f"{label}: `tags` is a list of lowercase words, at least one.")
    if "trademark" in item and not isinstance(item["trademark"], bool):
        problems.append(f"{label}: `trademark` is true or false.")
    check_mark(item, label, problems, trademarks, xml)
    license_name = item.get("license", set_license)
    if trademarks:
        if "license" in item and not (isinstance(item["license"], str) and SPDX.match(item["license"])):
            problems.append(f"{label}: `license` is the SPDX identifier its source records.")
    elif "license" in item and item["license"] not in allowed:
        problems.append(f"{label}: the license `{item['license']}` is not allowed.")
    # A refused license is reported once, by the set or the entry, and asks for nothing more.
    if not trademarks and license_name in allowed and (license_name != "CC0-1.0" or "source" in item):
        missing = [key for key in ("source", "author") if not item.get(key)]
        if missing:
            problems.append(
                f"{label}: an asset under {license_name} comes from outside, so it records "
                "`source` and `author`."
            )
    if (
        isinstance(license_name, str) and license_name.startswith("CC-BY")
        and (trademarks or license_name in allowed) and not item.get("attribution")
    ):
        problems.append(
            f"{label}: an asset under {license_name} records its `attribution`, the text a story "
            "that uses it must show."
        )
    file_name = item.get("file")
    if not isinstance(file_name, str):
        return name if isinstance(name, str) else None
    path = folder / file_name
    if "/" in file_name or "\\" in file_name or file_name.startswith("."):
        problems.append(f"{label}: the file `{file_name}` is not a file of the set's folder.")
    elif not file_name.endswith(SUFFIXES):
        problems.append(f"{label}: `{file_name}` is not an SVG file; a set holds SVG files for now.")
    elif not path.is_file():
        problems.append(f"{label}: the file `{file_name}` does not exist.")
    else:
        found = hashlib.sha256(path.read_bytes()).hexdigest()
        written = item.get("sha256")
        if xml and written is None:
            pass  # The reader of the manifest reported the missing attribute.
        elif not isinstance(written, str) or not SUM.match(written):
            problems.append(f"{label}: `sha256` is 64 lowercase hexadecimal digits.")
        elif found != written:
            problems.append(
                f"{label}: the sha256 of `{file_name}` is {found}, not the one written. Write "
                "the new sum if the change is meant."
            )
        largest = KEPT_LARGEST if kept else TRADEMARK_LARGEST if trademarks else LARGEST
        check_svg(path, f"{folder.name}/{file_name}", problems, largest, kept)
    return name if isinstance(name, str) else None


def check_set(folder: Path, allowed: set[str]) -> list[str]:
    """Every problem of one set, each prefixed with the file it is in."""
    problems: list[str] = []
    try:
        manifest_path = asset_manifest.path_of(folder)
    except asset_manifest.ManifestError as error:
        return [f"{folder.name}: {error}"]
    if manifest_path is None:
        return [f"{folder.name}: the set has no {asset_manifest.XML_FILE}."]
    where = f"{folder.name}/{manifest_path.name}"
    xml = manifest_path.name == asset_manifest.XML_FILE
    manifest = load(manifest_path, problems, where)
    if manifest is None:
        return problems
    if not isinstance(manifest, dict):
        return [f"{where}: the manifest is a mapping with the keys {words(SET_KEYS)}."]
    for key in () if xml else manifest:
        if key not in SET_KEYS + OPTIONAL_SET_KEYS:
            problems.append(
                f"{where}: the key `{key}` is not part of a manifest. The keys are "
                f"{words(SET_KEYS + OPTIONAL_SET_KEYS)}."
            )
    kind = manifest.get("kind", "drawings")
    trademarks = folder.name in TRADEMARK_SETS
    kept = manifest.get("colors") == "kept"
    if "colors" in manifest and not kept:
        problems.append(f"{where}: `colors` is `{manifest['colors']}`; the one value is `kept`.")
    elif kept and not trademarks:
        problems.append(
            f"{where}: only the folders {words(TRADEMARK_SETS)} keep the colors written in their "
            "files, as the trademarks of their owners (decision record 46); a set here takes its "
            "color from the theme."
        )
        kept = False
    if xml and kind == "logos" and not trademarks:
        problems.append(
            f"{where}: only the folders {words(TRADEMARK_SETS)} hold `<logo>`, the trademarks of "
            "their owners outside the project's licenses (decision record 44); write each entry "
            "as `<asset>`."
        )
    elif not xml and kind not in KINDS:
        problems.append(f"{where}: `kind` is `{kind}`; a set holds {words(KINDS)}.")
    for key in () if xml else SET_KEYS:
        if key not in manifest:
            problems.append(f"{where}: the key `{key}` is missing.")
    expected = f"lonely-chart/{folder.name}"
    if "set" in manifest and manifest["set"] != expected:
        problems.append(
            f"{where}: `set` is `{manifest['set']}`; the set in the folder `{folder.name}` is "
            f"`{expected}`."
        )
    version = manifest.get("version")
    if "version" in manifest and not (isinstance(version, str) and SEMANTIC.match(version)):
        problems.append(f"{where}: `version` is `{version}`, not a semantic version such as `0.1.0`.")
    set_license = manifest.get("license")
    if trademarks and set_license != TRADEMARK_LICENSE:
        problems.append(
            f"{where}: `license` is `{TRADEMARK_LICENSE}`: the drawings of this set are the "
            "trademarks of their owners, outside the project's licenses (decision record 44)."
        )
    elif not trademarks and set_license == TRADEMARK_LICENSE:
        problems.append(
            f"{where}: only the folders {words(TRADEMARK_SETS)} hold trademarks outside the "
            "project's licenses (decision record 44); a set here is under a license of decision "
            "record 9."
        )
    elif not trademarks and "license" in manifest and set_license not in allowed:
        problems.append(
            f"{where}: the license `{set_license}` is not allowed. An asset may be under "
            "CC0-1.0, CC-BY-4.0 with its attribution, or a license of deny.toml (decision "
            "record 9)."
        )
    assets = manifest.get("assets", [])
    if not isinstance(assets, list):
        problems.append(f"{where}: `assets` is a list of entries.")
        assets = []
    seen: set[str] = set()
    listed: set[str] = set()
    for item in assets:
        if kind == "badges":
            name = check_badge(item, where, problems, xml)
        else:
            name = check_asset(item, folder, allowed, set_license, where, problems, xml, kept)
        if name in seen:
            problems.append(f"{where}: the id `{name}` is used by two assets.")
        if name is not None:
            seen.add(name)
        if isinstance(item, dict) and isinstance(item.get("file"), str):
            listed.add(item["file"])
    licenses = {set_license} | {item["license"] for item in assets if isinstance(item, dict) and "license" in item}
    needing = sorted(str(name) for name in licenses if name in allowed and name not in NO_TEXT_LICENSES)
    if trademarks and not (folder / "LICENSE").is_file():
        problems.append(
            f"{folder.name}: a set of trademarks carries its notice in LICENSE: whose marks they "
            "are, and the license of each that has one."
        )
    elif needing and not (folder / "LICENSE").is_file():
        problems.append(
            f"{folder.name}: assets under {words(tuple(needing))} need the text of the license beside them. "
            "Add it to LICENSE, which a page the product builds carries."
        )
    for path in sorted(folder.iterdir()):
        if path.name in KNOWN_FILES or path.name in listed:
            continue
        problems.append(
            f"{folder.name}/{path.name}: the file has no entry in {manifest_path.name}. Add an "
            "entry with its id, title, tags and sha256, or remove the file."
        )
    return problems


def manifests(root: Path) -> dict[str, dict]:
    """The readable manifests of the sets under ``root``, by set name."""
    found = {}
    for folder in sorted(path for path in root.iterdir() if path.is_dir()):
        try:
            path = asset_manifest.path_of(folder)
        except asset_manifest.ManifestError:
            continue
        manifest = load(path, [], "") if path else None
        if isinstance(manifest, dict) and isinstance(manifest.get("set"), str):
            found[manifest["set"]] = manifest
    return found


def check_reference(pages: Path | list[Path], root: Path) -> list[str]:
    """Compare the headings and rows of the reference pages with the manifests.

    The pages are read together: each set has its section in one of them, so a set of a
    thousand icons can have a page of its own, `docs/reference/icon-catalog.md`, beside the
    sets of `docs/reference/assets.md`.
    """
    pages = [pages] if isinstance(pages, Path) else pages
    page = pages[0] if len(pages) == 1 else Path(" and ".join(each.name for each in pages))
    sections: dict[str, list[str]] = {}
    problems = []
    for each in pages:
        current = None
        for line in each.read_text(encoding="utf-8").splitlines():
            heading = re.match(r"^### (lonely-chart/\S+ \S+)$", line)
            if heading:
                current = heading.group(1)
                if current in sections:
                    problems.append(f"{each.name}: the set `{current}` has a second section.")
                sections[current] = []
                continue
            row = re.match(r"^\| `([a-z0-9-]+)` \| (.+?) \| (.+?) \|$", line)
            if row and current:
                sections[current].append(f"{row.group(1)}: {row.group(2)}: {row.group(3)}")
    sets = manifests(root)
    written = sorted(sections)
    expected = sorted(f"{name} {manifest.get('version')}" for name, manifest in sets.items())
    if written != expected:
        return [*problems, f"{page.name}: the sets are {written}, while the manifests give {expected}."]
    for heading in written:
        name = heading.split(" ")[0]
        # A badge's row gives its color, or `none`, where a drawing's gives its tags.
        badges = sets[name].get("kind") == "badges"
        rows = [
            f"{item.get('id')}: {item.get('title')}: "
            + ((f"`{item['color']}`" if item.get("color") else "none") if badges else ", ".join(item.get("tags", [])))
            for item in sets[name].get("assets", [])
            if isinstance(item, dict)
        ]
        listed = sections[heading]
        for row in rows:
            if row not in listed:
                problems.append(f"{page.name}: the set `{name}` has no row for `{row}`.")
        for row in listed:
            if row not in rows:
                problems.append(
                    f"{page.name}: the set `{name}` has a row for `{row}`, which its manifest "
                    "does not have."
                )
        if sorted(listed) == sorted(rows) and listed != rows:
            problems.append(
                f"{page.name}: the set `{name}` lists its assets in another order than its "
                "manifest."
            )
    return problems


def check(root: Path, reference: Path | list[Path] | None = None) -> list[str]:
    """Every problem of every set under ``root``, and of the reference pages when given."""
    allowed = allowed_licenses(ROOT / "deny.toml")
    problems: list[str] = []
    for folder in sorted(path for path in root.iterdir() if path.is_dir()):
        problems.extend(check_set(folder, allowed))
    if reference is not None and not problems:
        problems.extend(check_reference(reference, root))
    return problems


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=(__doc__ or "").splitlines()[0])
    parser.add_argument("--root", type=Path, default=ROOT / "libraries" / "assets")
    parser.add_argument("--reference", type=Path, action="append", help="a reference page to compare; give it once for each page")
    arguments = parser.parse_args(argv)
    problems = check(arguments.root, arguments.reference)
    for problem in problems:
        print(problem)
    sets = [path for path in arguments.root.iterdir() if path.is_dir()]
    count = sum(len(manifest.get("assets", [])) for manifest in manifests(arguments.root).values())
    if problems:
        noun = "problem" if len(problems) == 1 else "problems"
        print(f"{len(problems)} {noun} in {len(sets)} asset sets.")
        return 1
    print(f"Checked {len(sets)} asset sets with {count} assets: no problems.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
