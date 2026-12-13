"""The reader and the writer of an asset manifest, and their agreement with the XSD."""

import doctest
import xml.etree.ElementTree as ElementTree
from pathlib import Path

import pytest

import asset_manifest

ROOT = Path(__file__).resolve().parent.parent
XS = "{http://www.w3.org/2001/XMLSchema}"


def test_the_doctests_pass():
    assert doctest.testmod(asset_manifest).failed == 0


def test_the_attributes_are_those_of_the_xsd():
    """The names of the Python reader and the XSD the compiler generates are the same."""
    schema = ElementTree.parse(ROOT / "packages" / "contracts" / asset_manifest.SCHEMA_FILE).getroot()
    types = {element.get("name"): element for element in schema.iter(f"{XS}complexType")}
    names = {"manifest": "Manifest", "asset": "Asset", "mark": "Mark", "badge": "Badge", "logo": "Logo"}
    assert set(types) == set(names.values())
    for element, type_name in names.items():
        attributes = list(types[type_name].iter(f"{XS}attribute"))
        assert tuple(attribute.get("name") for attribute in attributes) == asset_manifest.ATTRIBUTES[element]
        required = tuple(attribute.get("name") for attribute in attributes if attribute.get("use") == "required")
        assert required == asset_manifest.REQUIRED[element]
    assert schema.get("targetNamespace") == asset_manifest.NAMESPACE


YAML = """# A set written by hand.
# On two lines.
set: lonely-chart/messaging
version: 0.1.0
license: CC0-1.0
assets:
  - id: kafka
    file: kafka.svg
    title: Apache "Kafka" & <co>
    tags: [kafka, apache]
    sha256: aaaa
    license: Apache-2.0
    source: https://apache.org/logos
    author: The ASF
    trademark: true
    owner: The ASF
    color: "#231F20"
    guidelines: https://www.apache.org/foundation/marks
  - id: queue
    file: queue.svg
    title: Queue
    tags: [queue]
    sha256: bbbb
    trademark: false
"""


def test_convert_writes_the_same_set_in_xml_and_removes_the_yaml(tmp_path):
    folder = tmp_path / "messaging"
    folder.mkdir()
    (folder / "manifest.yaml").write_text(YAML)
    written = asset_manifest.convert(folder)
    assert written == folder / "manifest.xml"
    assert not (folder / "manifest.yaml").exists()
    text = written.read_text()
    assert text.startswith('<?xml version="1.0" encoding="UTF-8"?>\n<!-- A set written by hand.\n     On two lines. -->\n')
    assert ' title="Apache &quot;Kafka&quot; &amp; &lt;co>"' in text
    assert '    <mark owner="The ASF" color="#231F20" guidelines="https://www.apache.org/foundation/marks"/>\n  </asset>' in text
    assert "trademark" not in text
    read = asset_manifest.read(written)
    assert read["assets"][0]["title"] == 'Apache "Kafka" & <co>'
    assert read["assets"][0]["trademark"] is True
    assert "trademark" not in read["assets"][1]
    with pytest.raises(asset_manifest.ManifestError, match="exists already"):
        (folder / "manifest.yaml").write_text(YAML)
        asset_manifest.convert(folder)


def test_the_kinds_of_a_set_are_written_as_their_elements():
    badges = {"set": "lonely-chart/badges", "version": "0.1.0", "license": "CC0-1.0", "kind": "badges",
              "assets": [{"id": "aws", "title": "AWS", "tags": ["cloud"]}]}
    assert '  <badge id="aws" title="AWS" tags="cloud"/>\n' in asset_manifest.write_xml(badges)
    logos = {"set": "lonely-chart/logos", "version": "0.1.0", "license": "LicenseRef-Trademark",
             "assets": [{"id": "go", "file": "go.svg", "title": "Go", "tags": ["logo"], "sha256": "0",
                         "source": "https://go.dev", "trademark": True, "color": "#00ADD8"}]}
    text = asset_manifest.write_xml(logos)
    assert '  <logo id="go" file="go.svg" title="Go" tags="logo" sha256="0" source="https://go.dev" color="#00ADD8"/>\n' in text
    again = asset_manifest.read_xml(text)
    assert asset_manifest.comparable(again) == asset_manifest.comparable(logos)


def test_a_folder_holds_one_manifest(tmp_path):
    assert asset_manifest.path_of(tmp_path) is None
    (tmp_path / "manifest.yaml").write_text(YAML)
    assert asset_manifest.path_of(tmp_path) == tmp_path / "manifest.yaml"
    (tmp_path / "manifest.xml").write_text("<manifest/>")
    with pytest.raises(asset_manifest.ManifestError, match="in both spellings"):
        asset_manifest.path_of(tmp_path)


def test_every_manifest_of_the_repository_is_xml_and_reads_without_a_problem():
    for folder in sorted(path for path in (ROOT / "libraries" / "assets").iterdir() if path.is_dir()):
        path = asset_manifest.path_of(folder)
        assert path is not None and path.name == "manifest.xml", folder
        problems: list[str] = []
        asset_manifest.read(path, problems)
        assert problems == [], (folder, problems)
