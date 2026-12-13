"""Read and write the manifest of an asset set: ``manifest.xml``, or ``manifest.yaml`` as sets
were written before decision record 45.

A manifest of XML is in the namespace of the format 1.0 of a manifest, and validates against
``packages/contracts/asset-manifest-1.0.xsd``, which the compiler generates from its definition
in ``crates/lcl/src/assets/manifest.rs``. :data:`ATTRIBUTES` holds the same names, in the order
the tools write them, and a test compares the two. Both spellings read into the same data, the
mapping that ``tools/check_content.py`` checks:

*   ``<manifest set version license colors>`` holds the keys ``set``, ``version``, ``license``
    and, for a set whose drawings keep their owners' colors, ``colors: kept``;
*   ``<asset>`` is an entry of a set of drawings, and its ``<mark owner color guidelines>`` is
    ``trademark: true`` with those keys;
*   ``<badge>`` is an entry of a set of ``kind: badges``;
*   ``<logo>`` is an entry of a set of logos under ``LicenseRef-Trademark``, ``trademark: true``.

:func:`write_xml` writes the canonical text, one line an entry, and the importers of ``tools/``
use it. ``convert`` writes a set's ``manifest.xml`` from its ``manifest.yaml``, checks that the
two read the same, and removes the YAML, since a folder may not hold both:

    uv run --with ruamel.yaml python tools/asset_manifest.py convert libraries/assets/<folder>
"""

from __future__ import annotations

import argparse
import sys
import xml.etree.ElementTree as ElementTree
from pathlib import Path

NAMESPACE = "https://github.com/ortisun/lonely-chart/asset-manifest/1.0"
XSI = "http://www.w3.org/2001/XMLSchema-instance"
SCHEMA_FILE = "asset-manifest-1.0.xsd"
XML_FILE = "manifest.xml"
YAML_FILE = "manifest.yaml"
# A manifest of `libraries/assets/<folder>/` names the committed XSD by its relative path, so
# an editor finds it offline.
SCHEMA_LOCATION = f"{NAMESPACE} ../../../packages/contracts/{SCHEMA_FILE}"
REPOSITORY = Path(__file__).resolve().parent.parent
TRADEMARK_LICENSE = "LicenseRef-Trademark"

# The attributes of each element, in the order the tools write them, and those it requires.
ATTRIBUTES = {
    "manifest": ("set", "version", "license", "colors"),
    "asset": ("id", "file", "title", "tags", "sha256", "license", "source", "author", "attribution"),
    "mark": ("owner", "color", "guidelines"),
    "badge": ("id", "title", "color", "tags"),
    "logo": ("id", "file", "title", "tags", "sha256", "license", "source", "attribution", "owner",
             "color", "guidelines"),
}
REQUIRED = {
    "manifest": ("set", "version", "license"),
    "asset": ("id", "file", "title", "tags", "sha256"),
    "mark": ("owner", "color"),
    "badge": ("id", "title"),
    "logo": ("id", "file", "title", "tags", "sha256", "source", "color"),
}
ENTRIES = ("asset", "badge", "logo")
# The kind of set each entry makes, as `kind` says in YAML: a set of logos has no `kind` there.
KIND_OF = {"asset": "drawings", "badge": "badges", "logo": "logos"}


class ManifestError(Exception):
    """A manifest that cannot be read: not well-formed, or not a manifest at all."""


def words(items: tuple[str, ...]) -> str:
    """``a, b and c``, or ``a`` alone."""
    if len(items) == 1:
        return items[0]
    return ", ".join(items[:-1]) + " and " + items[-1]


def path_of(folder: Path) -> Path | None:
    """The manifest of a set's folder, ``manifest.xml`` or ``manifest.yaml``, or None.

    >>> path_of(Path("/nowhere")) is None
    True
    """
    xml, yaml = folder / XML_FILE, folder / YAML_FILE
    if xml.is_file() and yaml.is_file():
        raise ManifestError(
            f"the folder holds its manifest in both spellings, {XML_FILE} and {YAML_FILE}. Keep "
            f"one: remove {YAML_FILE} once {XML_FILE} says the same (decision record 45)."
        )
    if xml.is_file():
        return xml
    if yaml.is_file():
        return yaml
    return None


def read(path: Path, problems: list[str] | None = None) -> dict:
    """The manifest at ``path`` as data, in either spelling, by its name.

    Problems of the structure of XML, an element or an attribute the format does not have, are
    appended to ``problems``; a text that cannot be read at all raises :class:`ManifestError`.
    """
    text = path.read_text(encoding="utf-8")
    if path.name.endswith(".xml"):
        return read_xml(text, problems)
    return read_yaml(text)


def read_yaml(text: str) -> object:
    """The manifest of YAML as plain data."""
    from ruamel.yaml import YAML
    from ruamel.yaml.error import YAMLError

    try:
        return YAML(typ="safe", pure=True).load(text)
    except YAMLError as error:
        raise ManifestError(str(error)) from None


def read_xml(text: str, problems: list[str] | None = None) -> dict:
    """The manifest of XML as the data its YAML would give.

    >>> manifest = read_xml(f'<manifest xmlns="{NAMESPACE}" set="lonely-chart/x" version="0.1.0" '
    ...     'license="CC0-1.0"><badge id="aws" title="AWS" tags="cloud amazon"/></manifest>')
    >>> manifest["kind"], manifest["assets"]
    ('badges', [{'id': 'aws', 'title': 'AWS', 'tags': ['cloud', 'amazon']}])
    """
    found = [] if problems is None else problems
    if "<!DOCTYPE" in text or "<!ENTITY" in text:
        raise ManifestError("the manifest declares a document type or an entity; a manifest has neither")
    try:
        root = ElementTree.fromstring(text)
    except ElementTree.ParseError as error:
        raise ManifestError(f"the manifest is not well-formed XML: {error}") from None
    prefix = f"{{{NAMESPACE}}}"
    if root.tag != f"{prefix}manifest":
        raise ManifestError(
            f"the root element is `{root.tag}`, not `manifest` in the namespace {NAMESPACE}"
        )
    manifest: dict = _attributes(root, "manifest", found)
    kinds = []
    assets = []
    if (root.text or "").strip():
        found.append(f"`<manifest>` holds the text `{root.text.strip()}`; a manifest holds its values in attributes.")
    for element in root:
        if (element.tail or "").strip():
            found.append(f"`<manifest>` holds the text `{element.tail.strip()}`; a manifest holds its values in attributes.")
        name = element.tag.removeprefix(prefix)
        if name not in ENTRIES:
            found.append(f"`<{name}>` is not an entry of a manifest, which is `<asset>`, `<badge>` or `<logo>`.")
            continue
        kinds.append(KIND_OF[name])
        entry = _attributes(element, name, found)
        if "tags" in entry:
            entry["tags"] = entry["tags"].split()
        marks = [child for child in element if child.tag == f"{prefix}mark"]
        for child in element:
            if child.tag != f"{prefix}mark" or name != "asset" or len(marks) > 1:
                found.append(
                    f"`<{name}>` holds `<{child.tag.removeprefix(prefix)}>`, and only an `<asset>` "
                    "holds an element: one `<mark>`."
                )
                break
        if name == "logo" or (name == "asset" and marks):
            mark = _attributes(marks[0], "mark", found) if marks else {}
            entry["trademark"] = True
            entry.update(mark)
        assets.append(entry)
    if len(set(kinds)) > 1:
        found.append(f"the manifest holds entries of {words(tuple(sorted(set(kinds))))}; a set holds one kind.")
    kind = kinds[0] if kinds else "drawings"
    if kind != "drawings":
        manifest["kind"] = kind
    manifest["assets"] = assets
    return manifest


def _attributes(element: ElementTree.Element, name: str, problems: list[str]) -> dict:
    """The attributes of an element as keys, in the order of the format; an attribute the
    element does not have, or one it needs and lacks, is a problem."""
    label = f"`<{name}>`" + (f" `{element.get('id')}`" if element.get("id") else "")
    known = ATTRIBUTES[name]
    for attribute in element.attrib:
        if attribute.startswith(f"{{{XSI}}}"):
            continue
        if attribute not in known:
            problems.append(
                f"{label}: the attribute `{attribute}` is not part of `<{name}>`. Its attributes "
                f"are {words(known)}."
            )
    for attribute in REQUIRED[name]:
        if attribute not in element.attrib:
            problems.append(f"{label}: the attribute `{attribute}` is missing.")
    if (element.text or "").strip() and name != "manifest":
        problems.append(f"{label}: it holds the text `{element.text.strip()}`; a manifest holds its values in attributes.")
    return {key: element.get(key) for key in known if key in element.attrib}


def escape(value: str) -> str:
    """A value as an attribute of XML holds it, in double quotes; a line break and a tab are
    written as references, since XML reads them in an attribute as spaces.

    >>> escape('a "b" & <c>\\n')
    'a &quot;b&quot; &amp; &lt;c>&#10;'
    """
    return (value.replace("&", "&amp;").replace("<", "&lt;").replace('"', "&quot;")
            .replace("\n", "&#10;").replace("\t", "&#9;").replace("\r", "&#13;"))


def _value(value: object) -> str:
    if isinstance(value, list):
        return " ".join(str(item) for item in value)
    if isinstance(value, bool):
        return "true" if value else "false"
    return str(value)


def _tag(name: str, entry: dict, closed: bool = True) -> str:
    attributes = "".join(f' {key}="{escape(_value(entry[key]))}"' for key in ATTRIBUTES[name] if key in entry)
    return f"<{name}{attributes}{'/' if closed else ''}>"


def element_of(manifest: dict) -> str:
    """The element of the entries of a manifest given as data: `badge` for `kind: badges`,
    `logo` for a set under `LicenseRef-Trademark`, `asset` otherwise."""
    if manifest.get("kind") == "badges":
        return "badge"
    if manifest.get("license") == TRADEMARK_LICENSE or manifest.get("kind") == "logos":
        return "logo"
    return "asset"


def entry_line(name: str, entry: dict) -> str:
    """One entry of a manifest, on one line, or two more for the mark of an `<asset>`.

    >>> entry_line("badge", {"id": "postgresql", "title": "PostgreSQL", "color": "#4169E1", "tags": ["postgres"]})
    '  <badge id="postgresql" title="PostgreSQL" color="#4169E1" tags="postgres"/>'
    >>> print(entry_line("asset", {"id": "kafka", "file": "kafka.svg", "title": "Kafka", "tags": ["kafka"],
    ...     "sha256": "0", "trademark": True, "owner": "The ASF", "color": "#231F20"}))
      <asset id="kafka" file="kafka.svg" title="Kafka" tags="kafka" sha256="0">
        <mark owner="The ASF" color="#231F20"/>
      </asset>
    """
    if name == "asset" and entry.get("trademark") is True:
        return f"  {_tag(name, entry, closed=False)}\n    {_tag('mark', entry)}\n  </asset>"
    return f"  {_tag(name, entry)}"


def schema_location_for(folder: Path) -> str:
    """The ``xsi:schemaLocation`` of a manifest written in ``folder``: the XSD of the checkout,
    relative to the folder, when the folder is in the repository, so that an editor finds it
    at any depth; the location of a folder of ``libraries/assets/`` otherwise.

    >>> schema_location_for(REPOSITORY / "libraries" / "assets" / "shapes") == SCHEMA_LOCATION
    True
    >>> schema_location_for(REPOSITORY / "tests" / "conformance" / "excalidraw-library" / "every-case").split()[1]
    '../../../../packages/contracts/asset-manifest-1.0.xsd'
    """
    folder = folder.resolve()
    if not folder.is_relative_to(REPOSITORY):
        return SCHEMA_LOCATION
    depth = len(folder.relative_to(REPOSITORY).parts)
    return f"{NAMESPACE} {'../' * depth}packages/contracts/{SCHEMA_FILE}"


def write_xml(manifest: dict, comment: list[str] | None = None, location: str = SCHEMA_LOCATION) -> str:
    """The text of ``manifest.xml`` for a manifest given as the data its YAML gives, with the
    lines of ``comment`` before the root, naming its XSD by ``location``
    (:func:`schema_location_for`).

    >>> print(write_xml({"set": "lonely-chart/shapes", "version": "0.1.0", "license": "CC0-1.0",
    ...     "assets": [{"id": "box", "file": "box.svg", "title": "Box", "tags": ["box"], "sha256": "0"}]}))
    <?xml version="1.0" encoding="UTF-8"?>
    <manifest xmlns="https://github.com/ortisun/lonely-chart/asset-manifest/1.0"
              xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
              xsi:schemaLocation="https://github.com/ortisun/lonely-chart/asset-manifest/1.0 ../../../packages/contracts/asset-manifest-1.0.xsd"
              set="lonely-chart/shapes" version="0.1.0" license="CC0-1.0">
      <asset id="box" file="box.svg" title="Box" tags="box" sha256="0"/>
    </manifest>
    <BLANKLINE>
    """
    lines = ['<?xml version="1.0" encoding="UTF-8"?>']
    if comment:
        body = [line.replace("--", "- -") for line in comment]
        lines.append("<!-- " + body[0] + ("" if len(body) > 1 else " -->"))
        lines += ["     " + line for line in body[1:-1]]
        if len(body) > 1:
            lines.append("     " + body[-1] + " -->")
    head = " ".join(f'{key}="{escape(_value(manifest[key]))}"' for key in ATTRIBUTES["manifest"] if key in manifest)
    lines += [
        f'<manifest xmlns="{NAMESPACE}"',
        f'          xmlns:xsi="{XSI}"',
        f'          xsi:schemaLocation="{location}"',
        f"          {head}>",
    ]
    name = element_of(manifest)
    lines += [entry_line(name, entry) for entry in manifest.get("assets", [])]
    lines.append("</manifest>")
    return "\n".join(lines) + "\n"


def leading_comment(text: str) -> list[str]:
    """The lines of the comment a manifest of YAML opens with, without their `#`."""
    found = []
    for line in text.splitlines():
        if not line.startswith("#"):
            break
        found.append(line[1:].strip())
    return found


def comparable(manifest: dict) -> dict:
    """The data of a manifest as both spellings give it: `trademark: false` and the `kind` of a
    set of drawings say nothing, and a set of logos is told by its license.

    >>> comparable({"set": "x", "kind": "drawings", "assets": [{"id": "a", "trademark": False}]})
    {'set': 'x', 'assets': [{'id': 'a'}]}
    """
    kept = {key: value for key, value in manifest.items() if not (key == "kind" and value in ("drawings", "logos"))}
    kept["assets"] = [
        {key: value for key, value in entry.items() if not (key == "trademark" and value is False)}
        for entry in manifest.get("assets", [])
    ]
    return kept


def convert(folder: Path) -> Path:
    """Write ``manifest.xml`` of a set from its ``manifest.yaml``, and remove the YAML once the
    two read the same. Gives the path written."""
    yaml_path, xml_path = folder / YAML_FILE, folder / XML_FILE
    if xml_path.exists():
        raise ManifestError(f"{xml_path} exists already")
    text = yaml_path.read_text(encoding="utf-8")
    manifest = read_yaml(text)
    if not isinstance(manifest, dict):
        raise ManifestError(f"{yaml_path} is not a mapping")
    written = write_xml(manifest, leading_comment(text) or None)
    problems: list[str] = []
    again = read_xml(written, problems)
    if problems or comparable(again) != comparable(manifest):
        raise ManifestError(f"{folder.name}: the XML would not say what the YAML says: {problems}")
    xml_path.write_text(written, encoding="utf-8")
    yaml_path.unlink()
    return xml_path


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=(__doc__ or "").splitlines()[0])
    commands = parser.add_subparsers(dest="command", required=True)
    converting = commands.add_parser("convert", help="write manifest.xml from manifest.yaml, and remove the YAML")
    converting.add_argument("folders", type=Path, nargs="+", help="the folders of the sets")
    arguments = parser.parse_args(argv)
    for folder in arguments.folders:
        try:
            written = convert(folder)
        except (ManifestError, OSError) as error:
            print(f"{folder}: not converted: {error}", file=sys.stderr)
            return 1
        print(f"Wrote {written}, and removed {YAML_FILE}.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
