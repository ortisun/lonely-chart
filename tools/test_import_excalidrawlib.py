"""Tests of tools/import_excalidrawlib.py, from the fixtures of tests/conformance/excalidraw-library/."""

from __future__ import annotations

import json
import os
from pathlib import Path

import pytest

import asset_manifest
import check_content
import import_excalidrawlib as importer
from import_excalidrawlib import Item, Options, Refusal, convert, import_library, read_library

FIXTURES = importer.ROOT / "tests" / "conformance" / "excalidraw-library"
EVERY_CASE = FIXTURES / "every-case.excalidrawlib"


def library(*items: list, version: int = 2) -> bytes:
    """The bytes of a library of the given items, each a list of elements."""
    if version == 1:
        return json.dumps({"type": "excalidrawlib", "version": 1, "library": list(items)}).encode()
    entries = [{"name": f"Item {n}", "elements": elements} for n, elements in enumerate(items, 1)]
    return json.dumps({"type": "excalidrawlib", "version": 2, "libraryItems": entries}).encode()


def box(**changes) -> dict:
    element = {"type": "rectangle", "x": 0, "y": 0, "width": 100, "height": 50}
    element.update(changes)
    return element


def run(tmp_path: Path, data: bytes | Path, folder: str = "imported", **options) -> importer.Result:
    path = data if isinstance(data, Path) else tmp_path / "library.excalidrawlib"
    if not isinstance(data, Path):
        path.write_bytes(data)
    return import_library(path, tmp_path / "sets", Options(folder, options.pop("license", "CC0-1.0"), **options))


def files_of(folder: Path) -> dict[str, bytes]:
    return {path.name: path.read_bytes() for path in sorted(folder.iterdir())}


def test_the_fixture_imports_into_the_set_written_beside_it(tmp_path: Path) -> None:
    result = run(tmp_path, EVERY_CASE, "every-case", tags=["sample"])
    assert result.written
    imported = files_of(tmp_path / "sets" / "every-case")
    # Outside the repository the importer names the XSD as from a folder of libraries/assets/;
    # beside the library, one folder deeper, it names the XSD of the checkout from there.
    located = asset_manifest.schema_location_for(FIXTURES / "every-case")
    imported["manifest.xml"] = imported["manifest.xml"].replace(
        asset_manifest.SCHEMA_LOCATION.encode(), located.encode()
    )
    assert located.endswith(" ../../../../packages/contracts/asset-manifest-1.0.xsd")
    assert imported == files_of(FIXTURES / "every-case")
    assert result.lines[-1] == (
        f"Imported 9 of 10 items into {tmp_path / 'sets' / 'every-case'}: 1 refused, 4 changed."
    )


def test_the_imported_set_passes_the_check_of_the_asset_sets(tmp_path: Path) -> None:
    run(tmp_path, EVERY_CASE, "every-case")
    allowed = check_content.allowed_licenses(importer.ROOT / "deny.toml")
    assert check_content.check_set(tmp_path / "sets" / "every-case", allowed) == []


def test_a_library_of_version_1_gives_the_same_drawings(tmp_path: Path) -> None:
    run(tmp_path, EVERY_CASE, "two")
    run(tmp_path, FIXTURES / "every-case-version-1.excalidrawlib", "one")
    two = sorted(data for name, data in files_of(tmp_path / "sets" / "two").items() if name.endswith(".svg"))
    one = sorted(data for name, data in files_of(tmp_path / "sets" / "one").items() if name.endswith(".svg"))
    assert one == two


def test_two_imports_give_the_same_bytes(tmp_path: Path) -> None:
    run(tmp_path, EVERY_CASE, "first")
    run(tmp_path, EVERY_CASE, "second")
    first = files_of(tmp_path / "sets" / "first")
    second = files_of(tmp_path / "sets" / "second")
    for name in ("README.md", "manifest.xml"):
        first[name] = first[name].replace(b"lonely-chart/first", b"lonely-chart/second")
    assert first == second


def test_the_report_lists_what_changed_and_what_was_refused(tmp_path: Path) -> None:
    result = run(tmp_path, EVERY_CASE, "every-case")
    assert 'every-case.excalidrawlib: item 8 "Picture": refused: nothing is left to draw.' in result.lines
    assert ('every-case.excalidrawlib: item 7 "Labeled box" as `labeled-box`: the text "Server <b>A</b>" is '
            "dropped; an asset holds only shapes.") in result.lines
    refused = [item for item in result.report["items"] if "refused" in item]
    assert refused == [{"index": 8, "title": "Picture", "refused": "nothing is left to draw",
                        "findings": ["the element `image` is dropped: an asset loads no file"]}]
    assert result.report["library"]["imported"] == 9


@pytest.mark.parametrize(
    ("data", "reason"),
    [
        (b"\xff", "it is not UTF-8 from byte 0 on"),
        (b"{", "it is not JSON: Expecting property name enclosed in double quotes at line 1, column 2"),
        (b'{"type": "excalidraw", "version": 2}', 'it is not an Excalidraw library: its `type` is not "excalidrawlib"'),
        (b'{"type": "excalidrawlib", "version": 3}', "its `version` is 3; the versions read are 1 and 2"),
        (b'{"type": "excalidrawlib", "type": "excalidrawlib"}', "the key `type` appears twice in one object"),
        (b'{"type": "excalidrawlib", "version": 2, "libraryItems": [{"elements": [{"x": NaN}]}]}',
         "it holds `NaN`, which is not a JSON number"),
        (b'{"type": "excalidrawlib", "version": 2, "libraryItems": []}', "it has no item"),
        (b'{"type": "excalidrawlib", "version": 2, "libraryItems": ' + b"[" * 40 + b"]" * 40 + b"}",
         "it is nested deeper than 32 levels"),
        (json.dumps({"type": "excalidrawlib", "version": 2, "x": "a" * (64 * 1024 + 1)}).encode(),
         "it holds a string of more than 65536 bytes"),
        (library(*([box()] for _ in range(501))), "it has 501 items, more than the 500 a library may have"),
        (library(*([box()] * 1000 for _ in range(21))), "it has 21000 elements, more than the 20000 a library may have"),
    ],
)
def test_a_broken_or_hostile_file_is_refused_whole(tmp_path: Path, data: bytes, reason: str) -> None:
    with pytest.raises(Refusal) as refusal:
        read_library(data)
    assert str(refusal.value) == reason
    result = run(tmp_path, data)
    assert result.lines == [f"library.excalidrawlib: refused: {reason}."]
    assert not (tmp_path / "sets" / "imported").exists()


def test_a_file_larger_than_the_limit_is_refused_before_it_is_read(tmp_path: Path) -> None:
    path = tmp_path / "large.excalidrawlib"
    path.write_bytes(b" " * (importer.FILE_BYTES + 1))
    result = import_library(path, tmp_path / "sets", Options("large", "CC0-1.0"))
    assert result.lines == ["large.excalidrawlib: refused: it has more than the 4194304 bytes a library may have."]


def test_a_symbolic_link_is_refused(tmp_path: Path) -> None:
    real = tmp_path / "real.excalidrawlib"
    real.write_bytes(library([box()]))
    link = tmp_path / "link.excalidrawlib"
    os.symlink(real, link)
    result = import_library(link, tmp_path / "sets", Options("linked", "CC0-1.0"))
    assert result.lines == ["link.excalidrawlib: refused: it is a symbolic link; give the file it points to."]


@pytest.mark.parametrize(
    ("elements", "reason"),
    [
        ([box(x=1e7)], "element 1, a `rectangle`: its `x` is 10000000.0, beyond the 1e+06 a coordinate may reach"),
        ([box(width="wide")], "element 1, a `rectangle`: its `width` is not a number"),
        ([box(x=True)], "element 1, a `rectangle`: its `x` is not a number"),
        ([{"type": "line", "x": 0, "y": 0, "points": [[0, 0]] * 5001}],
         "element 1, a `line`: it has 5001 points, more than the 5000 an element may have"),
        ([{"type": "freedraw", "x": 0, "y": 0, "points": [[n, 0] for n in range(4000)]}] * 6,
         "it has more than the 20000 points an item may have"),
        ([box()] * 1001, "it has 1001 elements, more than the 1000 an item may have"),
        ([{"x": 0}], "element 1 is not an object with a `type`"),
        ([{"type": "text", "x": 0, "y": 0, "text": "only words"}], "nothing is left to draw"),
        ([box(width=0, height=0)], "its drawing has no size"),
    ],
)
def test_an_item_past_a_limit_or_with_nothing_to_draw_is_refused(elements: list, reason: str) -> None:
    assert convert(Item("Item", elements)).refused == reason


def test_a_refused_item_leaves_the_others_and_strict_writes_nothing(tmp_path: Path) -> None:
    data = library([box()], [box(x=1e9)])
    result = run(tmp_path, data, "kept")
    assert result.written
    assert sorted(files_of(tmp_path / "sets" / "kept")) == ["README.md", "item-1.svg", "manifest.xml"]
    strict = run(tmp_path, data, "strict", strict=True)
    assert not strict.written
    assert strict.lines[-1] == "library.excalidrawlib: nothing written: --strict refuses a library with a refused item."
    assert not (tmp_path / "sets" / "strict").exists()


def test_nothing_from_the_file_reaches_the_drawing_as_text() -> None:
    hostile = box(strokeColor='"/><script>alert(1)</script>', backgroundColor="url(javascript:x)",
                  link="javascript:alert(1)", customData={"onload": "alert(1)"}, strokeStyle="<x>")
    converted = convert(Item('<img src=x onerror=alert(1)>', [hostile]))
    assert converted.svg is not None
    for word in ("script", "javascript", "alert", "onload", "url(", "<x>", "img"):
        assert word not in converted.svg
    assert "1 link is dropped" in converted.findings


def test_a_link_is_reported_by_count_never_by_its_value() -> None:
    converted = convert(Item("Linked", [box(link="https://example.com/secret")]))
    assert all("example" not in finding for finding in converted.findings)


def test_names_become_identifiers_that_are_safe_as_file_names(tmp_path: Path) -> None:
    data = json.dumps({"type": "excalidrawlib", "version": 2, "libraryItems": [
        {"name": "../../etc/passwd", "elements": [box()]},
        {"name": "CON", "elements": [box()]},
        {"name": "Ünïcödé \u202eevil", "elements": [box()]},
        {"name": "42", "elements": [box()]},
        {"name": "", "elements": [box()]},
    ]}).encode()
    result = run(tmp_path, data, "names")
    assert result.written
    names = sorted(files_of(tmp_path / "sets" / "names"))
    assert names == ["README.md", "con-asset.svg", "etc-passwd.svg", "item-42.svg", "item-5.svg",
                     "manifest.xml", "unicode-evil.svg"]
    manifest = (tmp_path / "sets" / "names" / "manifest.xml").read_text(encoding="utf-8")
    assert "\u202e" not in manifest


def test_an_existing_folder_is_never_written_into(tmp_path: Path) -> None:
    (tmp_path / "sets" / "taken").mkdir(parents=True)
    result = run(tmp_path, library([box()]), "taken")
    assert result.lines == ["library.excalidrawlib: not imported: the folder `taken` already exists; import into a new set."]


@pytest.mark.parametrize(
    ("options", "line"),
    [
        ({"license": "GPL-3.0-only"}, "the license `GPL-3.0-only` is not allowed (decision record 9)"),
        ({"license": "MIT", "license_file": importer.ROOT / "LICENSE"},
         "an asset under MIT comes from outside: give --source and --author"),
        ({"license": "CC-BY-4.0", "source": "s", "author": "a"},
         "an asset under CC-BY-4.0 needs --attribution, the text a story that uses it must show"),
        ({"tags": ["Not A Tag"]}, "the tag `Not A Tag` is not lowercase words joined by `-`"),
    ],
)
def test_the_options_follow_the_rules_of_a_manifest(tmp_path: Path, options: dict, line: str) -> None:
    result = run(tmp_path, library([box()]), **options)
    assert result.lines == [f"library.excalidrawlib: not imported: {line}."]


def test_a_library_from_outside_records_its_source_and_author(tmp_path: Path) -> None:
    text = tmp_path / "LICENSE.txt"
    text.write_text("MIT License\n\nCopyright (c) Someone\n", encoding="utf-8")
    result = run(tmp_path, library([box()]), "outside", license="MIT", source="https://example.com/lib",
                 author="Someone", license_file=text)
    assert result.written
    manifest = (tmp_path / "sets" / "outside" / "manifest.xml").read_text(encoding="utf-8")
    assert ' source="https://example.com/lib"' in manifest
    assert ' author="Someone"' in manifest
    assert (tmp_path / "sets" / "outside" / "LICENSE").read_text(encoding="utf-8").startswith("MIT License")


def test_a_library_under_mit_without_its_license_text_is_refused(tmp_path: Path) -> None:
    result = run(tmp_path, library([box()]), "outside", license="MIT", source="https://example.com/lib",
                 author="Someone")
    assert not result.written
    assert result.lines == [
        "library.excalidrawlib: not imported: an asset under MIT travels with the text of its license: "
        "give --license-file, the library's license as its author wrote it."
    ]


def test_each_element_is_drawn_with_the_shapes_an_asset_allows() -> None:
    kinds = [
        box(roundness={"type": 3}),
        {"type": "ellipse", "x": 0, "y": 0, "width": 40, "height": 20, "angle": 1},
        {"type": "diamond", "x": 0, "y": 0, "width": 40, "height": 20, "backgroundColor": "#ff0000"},
        {"type": "arrow", "x": 0, "y": 0, "points": [[0, 0], [50, 0]], "endArrowhead": "crowfoot_many",
         "startArrowhead": "bar"},
        {"type": "line", "x": 0, "y": 0, "points": [[0, 0], [40, 0], [40, 40], [0, 0]], "backgroundColor": "#000"},
        {"type": "freedraw", "x": 0, "y": 0, "points": [[0, 0], [1, 0.1], [2, 0], [30, 30]]},
        {"type": "frame", "x": 0, "y": 0, "width": 10, "height": 10},
        {"type": "embeddable", "x": 0, "y": 0, "width": 10, "height": 10},
    ]
    converted = convert(Item("All", kinds))
    assert converted.svg is not None
    assert "the arrowhead `crowfoot_many` is not drawn" in converted.findings
    assert "the element `frame` is dropped: its elements are kept" in converted.findings
    assert "the element `embeddable` is dropped: it is not a shape the importer draws" in converted.findings
    # A shape filled in another color than its stroke has a pale fill drawn under it.
    assert 'fill="currentColor" stroke="none" opacity="0.15"' in converted.svg


def test_the_infrastructure_set_is_the_import_of_its_library(tmp_path: Path) -> None:
    run(tmp_path, FIXTURES / "infrastructure.excalidrawlib", "infrastructure", tags=["infrastructure"])
    committed = importer.ROOT / "libraries" / "assets" / "infrastructure"
    assert files_of(tmp_path / "sets" / "infrastructure") == files_of(committed)
