"""Check the language fixtures in tests/fixtures without running the compiler.

A fixture is a folder with a document and the diagnostics the compiler must give for it
(expected.json). The document is document.lcl.xml, in XML, or document.lcl for a fixture
kept in YAML (tests/fixtures/README.md). This script checks what can be checked without the
compiler: the layout of the folders, the shape of every expected diagnostic, that each code
is in the registry (codes.json) with the same severity, and that each span points at the
text it claims. With --yaml it also loads every valid document of YAML with a YAML 1.2
parser, because every LCL file of YAML is valid YAML. With --reference it checks that the
reference of diagnostics has an entry (a heading ``### `LCL-P001` ...``) for every code of
the registry, and no entry for a code the registry does not have. With --locations it
checks that every file of XML under tests/ and examples/ names its XSD by a path that is
the file of packages/contracts/, relative to it, so that an editor finds the XSD.

Usage: python tools/check_fixtures.py [--root tests/fixtures] [--yaml] [--reference PAGE]
       [--locations REPOSITORY]
Exits 1 when a problem is found. The rules are in design 3,
docs/architecture/designs/03-the-lcl-subset-of-yaml-and-the-language-fixtures.md.
"""

from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

DEFAULT_ROOT = Path(__file__).resolve().parent.parent / "tests" / "fixtures"
DEFAULT_REFERENCE = Path(__file__).resolve().parent.parent / "docs" / "reference" / "diagnostics.md"
DEFAULT_REPOSITORY = Path(__file__).resolve().parent.parent
YAML_DOCUMENT, XML_DOCUMENT = "document.lcl", "document.lcl.xml"
XSD_VERDICTS = ("accepts", "refuses")
# The XSD each kind of file of XML names, by its namespace: a document of LCL and the
# manifest of an asset set (decision records 39 and 45).
SCHEMAS = {
    ".lcl.xml": ("https://github.com/ortisun/lonely-chart/lcl/1.0", "lcl-1.0.xsd"),
    "manifest.xml": ("https://github.com/ortisun/lonely-chart/asset-manifest/1.0", "asset-manifest-1.0.xsd"),
}
LOCATION = re.compile(r'xsi:schemaLocation="(?P<namespace>\S+)\s+(?P<location>[^"\s]+)"')
# Folders that hold no file of the repository's own, and the fixtures of the reader of XML
# that are refused on purpose, some for the very lack of a namespace.
SKIPPED_FOLDERS = {"node_modules", "target", "dist", "site"}
REFUSED_ON_PURPOSE = Path("tests") / "fixtures" / "xml" / "invalid"
ENTRY = re.compile(r"^### `(?P<code>LCL-[A-Z]\d{3})`", re.M)
GROUPS = ("valid", "invalid")
FOLDER = re.compile(r"^(?P<number>\d{2,3})-[a-z0-9]+(-[a-z0-9]+)*$")
CODE = re.compile(r"^LCL-(?P<letter>[PSRVDL])\d{3}$")
PASS_OF_LETTER = {
    "P": "parse",
    "S": "schema",
    "R": "resolution",
    "V": "semantic",
    "D": "didactic",
    "L": "lowering",
}
SEVERITIES = ("error", "warning", "info")
DIAGNOSTIC_KEYS = {"code", "severity", "message", "span", "related", "fix"}
REQUIRED_KEYS = {"code", "severity", "message", "span"}


def load_codes(root: Path, problems: list[str]) -> dict:
    path = root / "codes.json"
    try:
        codes = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, ValueError) as error:
        problems.append(f"{path}: cannot be read as JSON: {error}")
        return {}
    for code, entry in codes.items():
        match = CODE.match(code)
        if not match:
            problems.append(f"{path}: {code} is not of the form LCL-<P|S|R|V|D|L><three digits>")
            continue
        if set(entry) != {"pass", "severity", "title"}:
            problems.append(f"{path}: {code} needs exactly pass, severity and title")
            continue
        if entry["pass"] != PASS_OF_LETTER[match["letter"]]:
            problems.append(f"{path}: {code} has pass {entry['pass']}, and its letter says {PASS_OF_LETTER[match['letter']]}")
        if entry["severity"] not in SEVERITIES:
            problems.append(f"{path}: {code} has severity {entry['severity']}, not one of {', '.join(SEVERITIES)}")
        # A didactic finding is an opinion on teaching, which never stops a story from
        # compiling (decision record 26).
        if match["letter"] == "D" and entry["severity"] == "error":
            problems.append(f"{path}: {code} is a didactic finding, which is a warning or an info, never an error")
    return codes


def offset_of(lines: list[str], point: object) -> int | None:
    """Return the offset in characters of a {line, column} point, or None if it is outside the text."""
    if not isinstance(point, dict) or set(point) != {"line", "column"}:
        return None
    line, column = point["line"], point["column"]
    if not isinstance(line, int) or not isinstance(column, int) or line < 1 or column < 1:
        return None
    if line > len(lines) or column - 1 > len(lines[line - 1]):
        return None
    return sum(len(item) + 1 for item in lines[: line - 1]) + column - 1


def check_span(span: object, text: str, where: str, problems: list[str]) -> tuple[int, int] | None:
    if not isinstance(span, dict) or set(span) != {"start", "end", "text"}:
        problems.append(f"{where}: a span needs exactly start, end and text")
        return None
    lines = text.split("\n")
    start, end = offset_of(lines, span["start"]), offset_of(lines, span["end"])
    if start is None or end is None:
        problems.append(f"{where}: the span {span['start']} to {span['end']} is outside the document")
        return None
    if start > end:
        problems.append(f"{where}: the span starts after it ends")
        return None
    if text[start:end] != span["text"]:
        problems.append(f"{where}: the span covers {text[start:end]!r}, and its text says {span['text']!r}")
        return None
    return span["start"]["line"], span["start"]["column"]


def check_diagnostic(item: object, text: str, codes: dict, where: str, problems: list[str]) -> tuple | None:
    if not isinstance(item, dict):
        problems.append(f"{where}: a diagnostic is a JSON object")
        return None
    missing, unknown = REQUIRED_KEYS - set(item), set(item) - DIAGNOSTIC_KEYS
    if missing or unknown:
        problems.append(f"{where}: missing keys {sorted(missing)}, unknown keys {sorted(unknown)}")
        return None
    code = item["code"]
    if code not in codes:
        problems.append(f"{where}: {code} is not in codes.json")
        return None
    if item["severity"] != codes[code]["severity"]:
        problems.append(f"{where}: {code} has severity {item['severity']}, and codes.json says {codes[code]['severity']}")
    message = item["message"]
    if not isinstance(message, str) or not message.strip() or message[-1] not in ".?":
        problems.append(f"{where}: the message is one or more sentences, ending with a period or a question mark")
    position = check_span(item["span"], text, where, problems)
    for index, related in enumerate(item.get("related", [])):
        here = f"{where}, related {index + 1}"
        if not isinstance(related, dict) or set(related) != {"message", "span"}:
            problems.append(f"{here}: a related span needs exactly message and span")
            continue
        check_span(related["span"], text, here, problems)
    if "fix" in item:
        fix = item["fix"]
        if not isinstance(fix, dict) or set(fix) != {"replacement"} or not isinstance(fix["replacement"], str):
            problems.append(f"{where}: a fix is {{\"replacement\": <text>}}")
    if position is None:
        return None
    return position, item["severity"], codes[code]["pass"]


def document_of(folder: Path) -> Path:
    """The document of a fixture: document.lcl when it is kept in YAML, else document.lcl.xml."""
    yaml = folder / YAML_DOCUMENT
    return yaml if yaml.is_file() else folder / XML_DOCUMENT


def check_fixture(folder: Path, group: str, codes: dict, problems: list[str]) -> None:
    document, expected_path = document_of(folder), folder / "expected.json"
    if not document.is_file() or not expected_path.is_file():
        problems.append(f"{folder}: a fixture has {XML_DOCUMENT}, or {YAML_DOCUMENT} when it is kept in YAML, and expected.json")
        return
    try:
        text = document.read_bytes().decode("utf-8")
    except UnicodeDecodeError:
        problems.append(f"{document}: is not UTF-8")
        return
    try:
        expected = json.loads(expected_path.read_text(encoding="utf-8"))
    except ValueError as error:
        problems.append(f"{expected_path}: cannot be read as JSON: {error}")
        return
    # An invalid fixture of XML says whether the XSD accepts it or refuses it, as the
    # fixtures of the reader of XML do: the XSD says some errors, the compiler all of them.
    in_xml = document.name == XML_DOCUMENT
    keys = {"summary", "xsd", "diagnostics"} if in_xml and group == "invalid" else {"summary", "diagnostics"}
    if not isinstance(expected, dict) or set(expected) != keys:
        problems.append(f"{expected_path}: needs exactly {', '.join(sorted(keys))}")
        return
    if "xsd" in keys and expected["xsd"] not in XSD_VERDICTS:
        problems.append(f"{expected_path}: xsd is one of {', '.join(XSD_VERDICTS)}")
    if not isinstance(expected["summary"], str) or not expected["summary"].strip():
        problems.append(f"{expected_path}: the summary says what the fixture tests")
    if not isinstance(expected["diagnostics"], list):
        problems.append(f"{expected_path}: diagnostics is a list")
        return

    checked = []
    for index, item in enumerate(expected["diagnostics"]):
        result = check_diagnostic(item, text, codes, f"{expected_path}, diagnostic {index + 1}", problems)
        if result is not None:
            checked.append(result)
    positions = [position for position, _, _ in checked]
    if positions != sorted(positions):
        problems.append(f"{expected_path}: diagnostics are listed in the order of their spans")
    errors = [name for _, severity, name in checked if severity == "error"]
    if group == "valid" and errors:
        problems.append(f"{expected_path}: a valid fixture has no diagnostic of severity error")
    if group == "invalid":
        if not errors:
            problems.append(f"{expected_path}: an invalid fixture has at least one diagnostic of severity error")
        elif len(set(errors)) > 1:
            problems.append(f"{expected_path}: errors come from one pass, because a pass with an error stops the pipeline")


def check_yaml(root: Path, problems: list[str]) -> None:
    try:
        from ruamel.yaml import YAML
        from ruamel.yaml.error import YAMLError
    except ImportError:
        problems.append("--yaml needs ruamel.yaml: run it with `uv run --with ruamel.yaml python tools/check_fixtures.py --yaml`")
        return
    parser = YAML(typ="safe", pure=True)
    for document in sorted((root / "valid").glob(f"*/{YAML_DOCUMENT}")):
        try:
            parser.load(document.read_text(encoding="utf-8"))
        except YAMLError as error:
            problems.append(f"{document}: a valid document is valid YAML 1.2, and the parser says: {error}")


def check_reference(page: Path, codes: dict, problems: list[str]) -> None:
    """Every code of the registry has one entry in the reference, and every entry a code."""
    if not page.is_file():
        problems.append(f"{page}: missing, and it explains every code of codes.json")
        return
    entries = ENTRY.findall(page.read_text(encoding="utf-8"))
    for code in sorted(set(codes) - set(entries)):
        problems.append(f"{page}: no entry `### `{code}`` for a code of codes.json")
    for code in sorted(set(entries) - set(codes)):
        problems.append(f"{page}: the entry {code} is not in codes.json")
    for code in sorted({code for code in entries if entries.count(code) > 1}):
        problems.append(f"{page}: {code} has two entries")


def files_of_xml(repository: Path) -> list[Path]:
    """Every document of LCL in XML and every manifest under tests/ and examples/."""
    found = []
    for top in ("tests", "examples"):
        for path in sorted((repository / top).rglob("*.xml")):
            parts = path.relative_to(repository).parts
            if any(part in SKIPPED_FOLDERS or part.startswith(".") for part in parts[:-1]):
                continue
            if path.name.endswith(".lcl.xml") or path.name == "manifest.xml":
                found.append(path)
    return found


def check_locations(repository: Path, problems: list[str]) -> int:
    """Every file of XML names its XSD by the file of packages/contracts/, relative to it.

    An editor reads `xsi:schemaLocation` to find the XSD that completes and checks what a
    person types. A location that misses the file, or one on the web, leaves the editor
    without the XSD of the checkout. Returns the count of files checked.
    """
    files = files_of_xml(repository)
    for path in files:
        kind = ".lcl.xml" if path.name.endswith(".lcl.xml") else "manifest.xml"
        namespace, xsd = SCHEMAS[kind]
        where = path.relative_to(repository)
        match = LOCATION.search(path.read_text(encoding="utf-8", errors="replace"))
        if match is None:
            if not where.is_relative_to(REFUSED_ON_PURPOSE):
                problems.append(f"{where}: names no XSD; write xsi:schemaLocation=\"{namespace} <path to packages/contracts/{xsd}>\"")
            continue
        if match["namespace"] != namespace:
            problems.append(f"{where}: xsi:schemaLocation names the namespace {match['namespace']}, and the file is in {namespace}")
        location = match["location"]
        wanted = repository / "packages" / "contracts" / xsd
        if "://" in location:
            problems.append(f"{where}: xsi:schemaLocation names {location}; name the file of the checkout, relative to this file")
        elif (path.parent / location).resolve() != wanted.resolve():
            relative = Path(*[".."] * len(where.parts[:-1])) / "packages" / "contracts" / xsd
            problems.append(f"{where}: xsi:schemaLocation names {location}, which is not packages/contracts/{xsd}; write {relative.as_posix()}")
    return len(files)


def check(root: Path, yaml: bool = False, reference: Path | None = None) -> list[str]:
    problems: list[str] = []
    codes = load_codes(root, problems)
    numbers: dict[str, Path] = {}
    for group in GROUPS:
        base = root / group
        if not base.is_dir():
            problems.append(f"{base}: missing")
            continue
        for folder in sorted(path for path in base.iterdir() if path.is_dir()):
            match = FOLDER.match(folder.name)
            if not match:
                problems.append(f"{folder}: a fixture folder is named <two or three digits>-<words-joined-by-hyphens>")
                continue
            if match["number"] in numbers:
                problems.append(f"{folder}: number {match['number']} is also used by {numbers[match['number']]}")
            numbers[match["number"]] = folder
            check_fixture(folder, group, codes, problems)
    if yaml:
        check_yaml(root, problems)
    if reference is not None:
        check_reference(reference, codes, problems)
    return problems


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Check the language fixtures in tests/fixtures.")
    parser.add_argument("--root", type=Path, default=DEFAULT_ROOT, help="the folder of the fixtures")
    parser.add_argument("--yaml", action="store_true", help="also load every valid document with a YAML 1.2 parser")
    parser.add_argument(
        "--reference",
        type=Path,
        nargs="?",
        const=DEFAULT_REFERENCE,
        help="also check the reference of diagnostics, by default docs/reference/diagnostics.md",
    )
    parser.add_argument(
        "--locations",
        type=Path,
        nargs="?",
        const=DEFAULT_REPOSITORY,
        help="also check the location of the XSD in every file of XML under tests/ and examples/ of the repository",
    )
    arguments = parser.parse_args(argv)
    problems = check(arguments.root, arguments.yaml, arguments.reference)
    located = check_locations(arguments.locations, problems) if arguments.locations is not None else None
    for problem in problems:
        print(problem)
    folders = [folder for group in GROUPS for folder in (arguments.root / group).glob("*") if folder.is_dir()]
    in_yaml = sum(1 for folder in folders if (folder / YAML_DOCUMENT).is_file())
    print(f"{len(folders)} fixtures, {len(folders) - in_yaml} in XML and {in_yaml} in YAML", end="")
    print(f", {located} files of XML located" if located is not None else "", end="")
    print(f", {len(problems)} problems")
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
