"""Tests of tools/import_tabler_icons.py, on a package of three icons written here."""

from __future__ import annotations

import json
from pathlib import Path

import pytest

import check_content
import import_tabler_icons as importer
from import_tabler_icons import Icon, Refused, convert, import_icons, read_icons, tags_of, title_of

HEAD = (
    '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" '
    'stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" '
    'class="icon icon-tabler icons-tabler-outline icon-tabler-{name}">'
    '<path stroke="none" d="M0 0h24v24H0z" fill="none"/>'
)
DATABASE = HEAD.format(name="database") + '<path d="M12 6m-8 0a8 3 0 1 0 16 0a8 3 0 1 0 -16 0" /><path d="M4 6v6a8 3 0 0 0 16 0v-6" /></svg>'
SERVER = HEAD.format(name="server") + '<path d="M3 7a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3v-2" /></svg>'
BRAND = HEAD.format(name="brand-github") + '<path d="M9 19c-4.3 1.4 -4.3 -2.5 -6 -3" /></svg>'


def package(folder: Path, icons: dict[str, tuple[str, list[str], str]]) -> Path:
    """A package of Tabler with the given icons, each a category, tags and an SVG."""
    (folder / "icons" / "outline").mkdir(parents=True)
    data = {}
    for name, (category, tags, svg) in icons.items():
        data[name] = {"name": name, "category": category, "tags": tags, "styles": {"outline": {}}}
        (folder / "icons" / "outline" / f"{name}.svg").write_text(svg, encoding="utf-8")
    (folder / "icons.json").write_text(json.dumps(data), encoding="utf-8")
    (folder / "LICENSE").write_text("MIT License\n\nCopyright (c) 2020-2026 Paweł Kuna\n", encoding="utf-8")
    return folder


THREE = {
    "server": ("System", ["Storage", "rack"], SERVER),
    "database": ("Database", ["data", "storage", "storage"], DATABASE),
    "brand-github": ("Brand", ["git"], BRAND),
    "file-type-ts": ("Document", ["typescript"], SERVER.replace("server", "file-type-ts")),
    "file-invoice": ("Document", ["bill"], SERVER.replace("server", "file-invoice")),
}


def test_the_title_is_the_name_in_words():
    assert title_of("device-desktop") == "Device desktop"
    assert title_of("git-branch") == "Git branch"
    # Letters a person spells, and names written another way, as they are written.
    assert title_of("cpu-2") == "CPU 2"
    assert title_of("wifi-off") == "Wi-Fi off"
    assert title_of("3d-cube-sphere") == "3D cube sphere"


def test_the_tags_are_the_category_then_tablers_own_each_once():
    assert tags_of(Icon("database", "Version control", ["Git", "git", "e-mail", "(c)", "C++"])) == ["version-control", "git", "e-mail", "c"]


def test_the_brand_category_is_never_imported(tmp_path):
    icons = read_icons(package(tmp_path, THREE))
    # Of the category Document, only the files of a type and of code.
    assert [icon.name for icon in icons] == ["database", "server", "file-type-ts"]


def test_a_file_loses_its_frame_class_and_size_and_gains_a_title():
    svg = convert(DATABASE, "Database")
    assert svg == (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" '
        'stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><title>Database</title>'
        '<path d="M12 6m-8 0a8 3 0 1 0 16 0a8 3 0 1 0 -16 0"/><path d="M4 6v6a8 3 0 0 0 16 0v-6"/></svg>\n'
    )


@pytest.mark.parametrize(
    ("svg", "reason"),
    [
        (DATABASE.replace('<path stroke="none" d="M0 0h24v24H0z" fill="none"/>', ""), "the first path is not the frame of the grid"),
        (DATABASE.replace("</svg>", '<circle cx="1" cy="1" r="1"/></svg>'), "that is not a path"),
        (DATABASE.replace('<path d="M4', '<path fill="#FF0000" d="M4'), "the color `#FF0000`"),
        (DATABASE.replace('<path d="M4', '<path onload="x" d="M4'), "the attribute `onload`"),
        (DATABASE.replace('viewBox="0 0 24 24"', 'viewBox="0 0 48 48"'), "not an svg of 24 by 24"),
    ],
)
def test_a_file_it_does_not_recognize_is_refused(svg, reason):
    with pytest.raises(Refused, match=reason.replace("(", r"\(").replace("`", "`")):
        convert(svg, "Database")


def test_the_set_it_writes_passes_make_assets_and_carries_the_license(tmp_path):
    root = tmp_path / "assets"
    root.mkdir()
    catalog = tmp_path / "catalog.md"
    catalog.write_text(f"# Catalog\n\n{importer.BEGIN}\nold rows\n{importer.END}\n\n## History\n", encoding="utf-8")
    count = import_icons(package(tmp_path / "package", THREE), "3.57.0", root, catalog)
    assert count == 3
    folder = root / "icons"
    assert sorted(path.name for path in folder.iterdir()) == ["LICENSE", "README.md", "database.svg", "file-type-ts.svg", "manifest.yaml", "server.svg"]
    assert (folder / "LICENSE").read_text(encoding="utf-8").startswith("MIT License")
    assert check_content.check_set(folder, check_content.allowed_licenses(importer.ROOT / "deny.toml")) == []
    text = catalog.read_text(encoding="utf-8")
    assert "old rows" not in text
    assert "| `database` | Database | database, data, storage |" in text
    assert "| `server` | Server | system, storage, rack |" in text
    assert text.endswith("## History\n")
    assert check_content.check_reference(catalog, root) == []


def test_a_package_that_is_not_mit_writes_nothing(tmp_path):
    root = tmp_path / "assets"
    root.mkdir()
    source = package(tmp_path / "package", THREE)
    (source / "LICENSE").write_text("GNU GENERAL PUBLIC LICENSE\n", encoding="utf-8")
    with pytest.raises(Refused, match="not the MIT license"):
        import_icons(source, "3.57.0", root, None)
    assert list(root.iterdir()) == []


def test_the_examples_of_the_module_run():
    import doctest

    assert doctest.testmod(importer).failed == 0
