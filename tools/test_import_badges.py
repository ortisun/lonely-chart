"""Tests of tools/import_badges.py, on a package of Simple Icons written here."""

from __future__ import annotations

import doctest
import json
from pathlib import Path

import pytest

import check_content
import import_badges
from import_badges import ADDED, Refused, import_badges as run_import, read_badges, words_of


def package(folder: Path, entries: list[dict], version: str = "16.40.0") -> Path:
    """A package of Simple Icons with the given entries in its data file."""
    (folder / "data").mkdir(parents=True)
    (folder / "data" / "simple-icons.json").write_text(json.dumps(entries), encoding="utf-8")
    (folder / "LICENSE.md").write_text("CC0 1.0 Universal\n\nStatement of Purpose\n", encoding="utf-8")
    (folder / "package.json").write_text(json.dumps({"name": "simple-icons", "version": version}), encoding="utf-8")
    return folder


ENTRIES = [
    {"title": "PostgreSQL", "slug": "postgresql", "hex": "4169E1", "source": "https://example.org"},
    {"title": "Backstage", "slug": "backstage", "hex": "9BF0E1", "source": "https://example.org"},
    {"title": "Backstage", "slug": "backstage_casting", "hex": "2560FF", "source": "https://example.org"},
    {"title": "Node.js", "slug": "nodedotjs", "hex": "5FA04E", "source": "https://example.org", "aliases": {"aka": ["Node"]}},
    {"title": 'Say "Hi"', "slug": "sayhi", "hex": "000000", "source": "https://example.org"},
]


def test_the_doctests_pass():
    assert doctest.testmod(import_badges).failed == 0


def test_identifiers_are_words_of_the_name_and_a_second_product_of_one_name_takes_its_slug(tmp_path):
    badges = {badge.id: badge for badge in read_badges(package(tmp_path / "package", ENTRIES))}
    assert badges["postgresql"].color == "#4169E1"
    assert badges["backstage"].color == "#9BF0E1"
    assert badges["backstage-casting"].color == "#2560FF"
    assert badges["node-js"].tags == ["node"]
    # The products the project adds have no color.
    assert badges["aws"].color is None
    assert badges["java"].title == "Java"


def test_a_product_simple_icons_holds_again_is_refused_from_the_added_list(tmp_path):
    entries = [*ENTRIES, {"title": ADDED[0][0], "slug": "x", "hex": "000000", "source": "https://example.org"}]
    with pytest.raises(Refused, match="remove it from ADDED"):
        read_badges(package(tmp_path / "package", entries))


def test_a_package_of_another_version_or_license_is_refused(tmp_path):
    folder = package(tmp_path / "package", ENTRIES, version="16.41.0")
    with pytest.raises(Refused, match="not 16.40.0"):
        run_import(folder, "16.40.0", tmp_path, None)
    (folder / "LICENSE.md").write_text("MIT License\n", encoding="utf-8")
    with pytest.raises(Refused, match="not CC0"):
        read_badges(folder)


def test_the_set_written_passes_make_assets_and_its_catalog_lists_every_badge(tmp_path):
    root = tmp_path / "assets"
    root.mkdir()
    page = tmp_path / "badge-catalog.md"
    page.write_text(f"# Catalog\n\n{import_badges.BEGIN}\n{import_badges.END}\n", encoding="utf-8")
    count = run_import(package(tmp_path / "package", ENTRIES), "16.40.0", root, page)
    assert count == len(ENTRIES) + len(ADDED)
    allowed = check_content.allowed_licenses(check_content.ROOT / "deny.toml")
    assert check_content.check_set(root / "badges", allowed) == []
    assert check_content.check_reference(page, root) == []
    manifest = (root / "badges" / "manifest.xml").read_text(encoding="utf-8")
    assert '  <badge id="say-hi" title="Say &quot;Hi&quot;" color="#000000"/>' in manifest
    assert words_of("Say \"Hi\"") == "say-hi"
