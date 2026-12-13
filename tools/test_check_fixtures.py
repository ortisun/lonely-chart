"""The check of the language fixtures, one rule a test."""

import json
import shutil
from pathlib import Path

import pytest

import check_fixtures

REAL_ROOT = Path(__file__).resolve().parent.parent / "tests" / "fixtures"
DOCUMENT = "lcl: 1.0\ndocument:\n  id: café\n  title: A title\n"


def span(line: int, column: int, text: str) -> dict:
    return {
        "start": {"line": line, "column": column},
        "end": {"line": line, "column": column + len(text)},
        "text": text,
    }


def error(**changes) -> dict:
    item = {
        "code": "LCL-S009",
        "severity": "error",
        "message": "`café` is not an identifier.",
        "span": span(3, 7, "café"),
    }
    item.update(changes)
    return item


CODES = {
    "LCL-P001": {"pass": "parse", "severity": "error", "title": "An anchor is refused"},
    "LCL-S009": {"pass": "schema", "severity": "error", "title": "A value is not an identifier"},
    "LCL-S011": {"pass": "schema", "severity": "warning", "title": "No installed plugin declares an extension"},
}


def make(tmp_path: Path, group: str, name: str, diagnostics: list, document: str = DOCUMENT) -> Path:
    root = tmp_path / "fixtures"
    for each in check_fixtures.GROUPS:
        (root / each).mkdir(parents=True, exist_ok=True)
    (root / "codes.json").write_text(json.dumps(CODES), encoding="utf-8")
    folder = root / group / name
    folder.mkdir()
    (folder / "document.lcl").write_text(document, encoding="utf-8")
    expected = {"summary": "What the fixture tests.", "diagnostics": diagnostics}
    (folder / "expected.json").write_text(json.dumps(expected, ensure_ascii=False), encoding="utf-8")
    return root


def test_the_fixtures_of_the_repository_have_no_problem() -> None:
    assert check_fixtures.check(REAL_ROOT) == []


def test_an_invalid_fixture_with_a_correct_span_has_no_problem(tmp_path: Path) -> None:
    root = make(tmp_path, "invalid", "01-bad-identifier", [error()])
    assert check_fixtures.check(root) == []


@pytest.mark.parametrize(
    ("group", "diagnostics", "expected"),
    [
        ("invalid", [error(span=span(3, 6, "café"))], "the span covers ' caf'"),
        ("invalid", [error(span=span(9, 1, "café"))], "is outside the document"),
        ("invalid", [error(code="LCL-X999")], "LCL-X999 is not in codes.json"),
        ("invalid", [error(severity="warning")], "codes.json says error"),
        ("invalid", [error(message="no final period")], "ending with a period"),
        ("invalid", [error(fix="café")], "a fix is"),
        ("invalid", [], "at least one diagnostic of severity error"),
        ("valid", [error()], "a valid fixture has no diagnostic of severity error"),
        (
            "invalid",
            [error(), {"code": "LCL-P001", "severity": "error", "message": "An anchor.", "span": span(4, 3, "title")}],
            "errors come from one pass",
        ),
        (
            "invalid",
            [error(span=span(4, 3, "title")), error()],
            "in the order of their spans",
        ),
    ],
)
def test_a_fixture_that_breaks_a_rule_names_it(tmp_path: Path, group: str, diagnostics: list, expected: str) -> None:
    root = make(tmp_path, group, "01-some-fixture", diagnostics)
    problems = check_fixtures.check(root)
    assert any(expected in problem for problem in problems), problems


def test_a_warning_is_allowed_in_a_valid_fixture(tmp_path: Path) -> None:
    warning = {
        "code": "LCL-S011",
        "severity": "warning",
        "message": "No installed plugin declares `café`.",
        "span": span(3, 7, "café"),
    }
    root = make(tmp_path, "valid", "01-with-warning", [warning])
    assert check_fixtures.check(root) == []


def test_a_folder_name_and_a_number_are_checked(tmp_path: Path) -> None:
    root = make(tmp_path, "valid", "01-first", [])
    shutil.copytree(root / "valid" / "01-first", root / "invalid" / "01-second")
    shutil.copytree(root / "valid" / "01-first", root / "valid" / "Second")
    problems = check_fixtures.check(root)
    assert any("number 01 is also used" in problem for problem in problems), problems
    assert any("a fixture folder is named" in problem for problem in problems), problems


def test_a_number_of_three_digits_follows_99(tmp_path: Path) -> None:
    root = make(tmp_path, "valid", "100-past-ninety-nine", [])
    assert check_fixtures.check(root) == []
    shutil.copytree(root / "valid" / "100-past-ninety-nine", root / "valid" / "1000-too-long")
    problems = check_fixtures.check(root)
    assert any("1000-too-long: a fixture folder is named" in problem for problem in problems), problems


def test_the_yaml_check_refuses_a_valid_document_that_is_not_yaml(tmp_path: Path) -> None:
    pytest.importorskip("ruamel.yaml")
    root = make(tmp_path, "valid", "01-not-yaml", [], document="lcl: 1.0\ndocument: [unclosed\n")
    problems = check_fixtures.check(root, yaml=True)
    assert any("is valid YAML 1.2" in problem for problem in problems), problems


def test_the_reference_of_the_repository_explains_every_code() -> None:
    codes = json.loads((REAL_ROOT / "codes.json").read_text(encoding="utf-8"))
    problems: list[str] = []
    check_fixtures.check_reference(check_fixtures.DEFAULT_REFERENCE, codes, problems)
    assert problems == []


def test_a_code_without_an_entry_and_an_entry_without_a_code_are_reported(tmp_path: Path) -> None:
    page = tmp_path / "diagnostics.md"
    page.write_text("### `LCL-P001` An anchor\n\n### `LCL-S009` x\n\n### `LCL-X999` y\n### `LCL-P001` again\n", encoding="utf-8")
    problems: list[str] = []
    check_fixtures.check_reference(page, CODES, problems)
    assert any("LCL-S011" in problem and "no entry" in problem for problem in problems)
    assert any("LCL-X999" in problem for problem in problems)
    assert any("LCL-P001 has two entries" in problem for problem in problems)


def test_the_files_of_xml_of_the_repository_name_the_xsd_of_the_checkout() -> None:
    problems: list[str] = []
    assert check_fixtures.check_locations(check_fixtures.DEFAULT_REPOSITORY, problems) > 0
    assert problems == []


LCL = "https://github.com/ortisun/lonely-chart/lcl/1.0"


def located(location: str) -> str:
    return f'<lcl xmlns="{LCL}" xmlns:xsi="x" xsi:schemaLocation="{LCL} {location}" version="1.0"/>\n'


@pytest.mark.parametrize(
    ("location", "expected"),
    [
        ("../../../packages/contracts/lcl-1.0.xsd", None),
        ("../../packages/contracts/lcl-1.0.xsd", "write ../../../packages/contracts/lcl-1.0.xsd"),
        ("https://example.org/lcl-1.0.xsd", "name the file of the checkout"),
    ],
)
def test_a_location_that_misses_the_xsd_is_reported(tmp_path: Path, location: str, expected: str | None) -> None:
    folder = tmp_path / "tests" / "fixtures" / "story"
    folder.mkdir(parents=True)
    (tmp_path / "examples").mkdir()
    (tmp_path / "packages" / "contracts").mkdir(parents=True)
    (tmp_path / "packages" / "contracts" / "lcl-1.0.xsd").write_text("<xs:schema/>\n", encoding="utf-8")
    (folder / "document.lcl.xml").write_text(located(location), encoding="utf-8")
    problems: list[str] = []
    assert check_fixtures.check_locations(tmp_path, problems) == 1
    if expected is None:
        assert problems == []
    else:
        assert any(expected in problem for problem in problems), problems


def test_a_document_without_a_location_is_reported_unless_refused_on_purpose(tmp_path: Path) -> None:
    for folder in ("tests/fixtures/valid/01-story", "tests/fixtures/xml/invalid/05-no-namespace", "examples"):
        (tmp_path / folder).mkdir(parents=True)
    bare = '<lcl version="1.0"/>\n'
    (tmp_path / "tests/fixtures/valid/01-story/document.lcl.xml").write_text(bare, encoding="utf-8")
    (tmp_path / "tests/fixtures/xml/invalid/05-no-namespace/document.lcl.xml").write_text(bare, encoding="utf-8")
    problems: list[str] = []
    check_fixtures.check_locations(tmp_path, problems)
    assert len(problems) == 1 and "01-story/document.lcl.xml: names no XSD" in problems[0], problems


def test_an_invalid_fixture_of_xml_says_what_the_xsd_does(tmp_path: Path) -> None:
    root = make(tmp_path, "invalid", "01-bad-identifier", [error()])
    folder = root / "invalid" / "01-bad-identifier"
    (folder / "document.lcl").rename(folder / "document.lcl.xml")
    problems = check_fixtures.check(root)
    assert any("needs exactly diagnostics, summary, xsd" in problem for problem in problems), problems
    expected = json.loads((folder / "expected.json").read_text(encoding="utf-8"))
    expected["xsd"] = "refuses"
    (folder / "expected.json").write_text(json.dumps(expected, ensure_ascii=False), encoding="utf-8")
    assert check_fixtures.check(root) == []
