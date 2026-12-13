"""Tests of tools/import_logos.py, on a package of Simple Icons written here."""

from __future__ import annotations

import doctest
import json
from pathlib import Path

import pytest

import check_content
import import_logos
from import_logos import Refused, import_logos as run_import, read_logos

DRAWING = '<svg role="img" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><title>{title}</title><path d="M0 0h24v24H0z"/></svg>'


def package(folder: Path, entries: list[dict], drawings: dict[str, str] | None = None) -> Path:
    """A package of Simple Icons with the given entries and a drawing of each."""
    (folder / "data").mkdir(parents=True)
    (folder / "icons").mkdir()
    (folder / "data" / "simple-icons.json").write_text(json.dumps(entries), encoding="utf-8")
    (folder / "LICENSE.md").write_text("CC0 1.0 Universal\n\nStatement of Purpose\n", encoding="utf-8")
    (folder / "package.json").write_text(json.dumps({"name": "simple-icons", "version": "16.40.0"}), encoding="utf-8")
    for entry in entries:
        text = (drawings or {}).get(entry["slug"], DRAWING.format(title=entry["title"].replace("&", "&amp;")))
        (folder / "icons" / f"{entry['slug']}.svg").write_text(text, encoding="utf-8")
    return folder


ENTRIES = [
    {"title": "PostgreSQL", "slug": "postgresql", "hex": "4169E1", "source": "https://www.postgresql.org",
     "guidelines": "https://www.postgresql.org/about/policies/trademarks/", "aliases": {"aka": ["Postgres"]}},
    {"title": "Apache Kafka", "slug": "apachekafka", "hex": "231F20", "source": "https://kafka.apache.org", "license": {"type": "Apache-2.0"}},
    {"title": "Thirty", "slug": "thirty", "hex": "5395FD", "source": "https://thirty.org/logo.svg", "license": {"type": "CC-BY-4.0"}},
    {"title": "Shared", "slug": "shared", "hex": "000000", "source": "https://shared.org", "license": {"type": "CC-BY-SA-4.0"}},
    {"title": "Copyleft", "slug": "copyleft", "hex": "000000", "source": "https://copyleft.org", "license": {"type": "GPL-3.0-only"}},
    {"title": "Own Terms", "slug": "ownterms", "hex": "112233", "source": "https://own.org", "license": {"type": "custom", "url": "https://own.org/terms"}},
    {"title": "A&B", "slug": "aandb", "hex": "445566", "source": "https://ab.org"},
]


def test_the_doctests_pass():
    assert doctest.testmod(import_logos).failed == 0


def test_a_logo_takes_the_badge_s_identifier_its_color_and_the_terms_simple_icons_records(tmp_path):
    logos = {logo.id: logo for logo in read_logos(package(tmp_path / "package", ENTRIES))}
    assert sorted(logos) == ["a-and-b", "apache-kafka", "copyleft", "own-terms", "postgresql", "shared", "thirty"]
    assert logos["postgresql"].color == "#4169E1"
    assert logos["postgresql"].tags == ["logo", "postgres"]
    assert logos["postgresql"].license is None
    assert logos["apache-kafka"].license == "Apache-2.0"
    # A license in the owner's own words is the owner's rules.
    assert logos["own-terms"].license is None
    assert logos["own-terms"].guidelines == "https://own.org/terms"
    assert logos["a-and-b"].svg == (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">'
        '<title>A&amp;B</title><path d="M0 0h24v24H0z"/></svg>\n'
    )


def test_a_drawing_that_is_not_paths_alone_is_refused(tmp_path):
    drawing = '<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><title>X</title><image href="x.png"/></svg>'
    folder = package(tmp_path / "package", [{"title": "X", "slug": "x", "hex": "000000", "source": "https://x.org"}], {"x": drawing})
    with pytest.raises(Refused, match="not a path"):
        read_logos(folder)


def test_the_set_written_passes_make_assets_with_its_notice_and_marks_the_restrictive_ones(tmp_path):
    root = tmp_path / "assets"
    root.mkdir()
    page = tmp_path / "logo-catalog.md"
    page.write_text(
        f"# Catalog\n\n{import_logos.RESTRICTED_BEGIN}\n{import_logos.RESTRICTED_END}\n\n"
        f"{import_logos.BEGIN}\n{import_logos.END}\n",
        encoding="utf-8",
    )
    assert run_import(package(tmp_path / "package", ENTRIES), "16.40.0", root, page) == len(ENTRIES)
    folder = root / "logos"
    allowed = check_content.allowed_licenses(check_content.ROOT / "deny.toml")
    assert check_content.check_set(folder, allowed) == []
    assert check_content.check_reference(page, root) == []
    assert not (folder / "manifest.yaml").exists()
    manifest = (folder / "manifest.xml").read_text(encoding="utf-8")
    assert ' license="LicenseRef-Trademark">\n' in manifest
    assert ' attribution="The logo of Thirty, by its owner, from https://thirty.org/logo.svg, under CC BY 4.0"' in manifest
    assert manifest.count("<logo ") == len(ENTRIES)
    notice = (folder / "LICENSE").read_text(encoding="utf-8")
    assert "NOT under the MIT license of lonely-chart" in notice
    assert "GPL-3.0-only (restrictive), https://spdx.org/licenses/GPL-3.0-only.html:\n    copyleft" in notice
    catalog = page.read_text(encoding="utf-8")
    assert "| `logos.copyleft` | Copyleft | GPL-3.0-only |" in catalog
    assert "| `logos.shared` | Shared | CC-BY-SA-4.0 |" in catalog
    assert "| `logos.apache-kafka` |" not in catalog
