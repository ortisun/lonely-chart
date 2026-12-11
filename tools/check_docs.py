"""Report where the documents depart from the documentation standard.

The standard is ``docs/contributing/documentation-standard.md``. This tool reads every page
under ``docs/`` and prints one line for each thing that does not follow it: a field missing from
the front matter, a title that differs from the first heading, a summary that is too long, a
link that leads nowhere, a page its folder's index does not list, a living page that is not in
the navigation or has no history section, a record whose name does not start with its day, and
a timeline that is out of date.

It reports and refuses nothing: it ends with 0 whatever it found, unless ``--strict`` is given.
``--write-timeline`` writes ``docs/project/timeline.md`` again from the front matter of the
briefs, the designs, the decision records and the verification notes.

    uv run python tools/check_docs.py [--strict] [--write-timeline] [root]
"""

import argparse
import os
import re
import sys
from collections import defaultdict
from dataclasses import dataclass
from pathlib import Path

LIVING = ("concept", "guide", "tutorial", "reference", "runbook", "plan", "standard")
RECORDS = ("brief", "design", "decision", "record")
KINDS = (*LIVING, *RECORDS, "index", "template")
STATUSES = {
    "design": ("drafted", "partly-built", "built"),
    "decision": ("proposed", "accepted", "amended", "superseded", "withdrawn"),
}
NO_SUMMARY = ("record", "decision")
FOLDER_OF = {
    "design": "architecture/designs",
    "decision": "architecture/decisions",
    "brief": "project/briefs",
    "record": "verification",
}
SUMMARY_LENGTH = 200
TIMELINE = "project/timeline.md"
NAVIGATION = "mkdocs.yml"

_DAY = re.compile(r"\d{4}-\d{2}-\d{2}")
_FENCE = re.compile(r"^(```|~~~).*?^\1[^\n]*$", re.M | re.S)
_CODE = re.compile(r"`[^`\n]*`")
_LINK = re.compile(r"\]\(([^)\s]+)\)")
_DEFINITION = re.compile(r"^\[[^\]]+\]:\s+(\S+)", re.M)
_MARKS = re.compile(r"\[([^\]]+)\]\([^)]*\)")


@dataclass(frozen=True, slots=True)
class Page:
    """One page: its path under ``docs/``, the fields of its front matter and its text."""

    path: str
    fields: dict[str, str]
    body: str

    @property
    def kind(self) -> str:
        return self.fields.get("type", "")


@dataclass(frozen=True, slots=True)
class Finding:
    path: str
    message: str


def front_matter(text: str) -> tuple[dict[str, str] | None, str]:
    """The fields of a page's front matter and the text after it. A page without the block
    gives ``None``. A value is taken as written, without the quotes around it."""
    if not text.startswith("---\n"):
        return None, text
    end = text.find("\n---\n", 4)
    if end < 0:
        return None, text
    fields: dict[str, str] = {}
    for line in text[4:end].splitlines():
        name, found, value = line.partition(":")
        if not found or not name.strip():
            continue
        value = value.strip()
        if len(value) > 1 and value[0] == value[-1] == '"':
            value = value[1:-1].replace('\\"', '"').replace("\\\\", "\\")
        fields[name.strip()] = value
    return fields, text[end + 5 :]


def read_pages(docs: Path) -> list[Page]:
    found: list[Page] = []
    for file in sorted(docs.rglob("*.md")):
        fields, body = front_matter(file.read_text(encoding="utf-8"))
        found.append(Page(file.relative_to(docs).as_posix(), fields or {}, body))
    return found


def plain(text: str) -> str:
    """A heading or a title without its marks of emphasis, code and links."""
    return re.sub(r"\s+", " ", re.sub(r"[*`]", "", _MARKS.sub(r"\1", text))).strip()


def first_heading(body: str) -> str:
    for line in _FENCE.sub("", body).splitlines():
        if line.startswith("# "):
            return plain(line[2:])
    return ""


def links_of(body: str) -> list[str]:
    """The targets of the links of a page that lead to a file: no address of the web, no
    anchor of the page itself, and nothing inside code."""
    text = _CODE.sub("", _FENCE.sub("", body))
    targets = [*_LINK.findall(text), *_DEFINITION.findall(text)]
    return [
        target.partition("#")[0]
        for target in targets
        if not re.match(r"[a-z][a-z0-9+.-]*:", target) and not target.startswith("#")
    ]


def _resolved(page: str, target: str) -> str:
    """Where a link of a page leads, as a path from ``docs/`` (it may start with ``..``)."""
    return os.path.normpath(os.path.join(os.path.dirname(page), target)).replace(os.sep, "/")


def front_matter_findings(page: Page) -> list[str]:
    fields = page.fields
    if not fields:
        return ["has no front matter"]
    found: list[str] = []
    kind = page.kind
    required = ["title", "type", "area", "date"]
    if kind not in NO_SUMMARY:
        required.append("summary")
    if kind in STATUSES:
        required += ["number", "status"]
    found += [f"front matter has no `{name}`" for name in required if not fields.get(name)]
    if kind and kind not in KINDS:
        found.append(f"type `{kind}` is not a kind of page")
    if fields.get("status") and fields["status"] not in STATUSES.get(kind, ()):
        found.append(f"status `{fields['status']}` is not one of a {kind or 'page'}")
    if fields.get("date") and not _DAY.fullmatch(fields["date"]):
        found.append(f"date `{fields['date']}` is not a day written as 2026-11-28")
    heading = first_heading(page.body)
    if fields.get("title") and plain(fields["title"]) != heading:
        found.append(f"title differs from the first heading (`{heading}`)")
    summary = fields.get("summary", "")
    if len(summary) > SUMMARY_LENGTH:
        found.append(f"summary has {len(summary)} characters, more than {SUMMARY_LENGTH}")
    if summary.startswith("This page"):
        found.append("summary begins with `This page`")
    return found


def place_findings(page: Page) -> list[str]:
    found: list[str] = []
    folder, _, name = page.path.rpartition("/")
    kind = page.kind
    wanted = FOLDER_OF.get(kind)
    if wanted and folder != wanted:
        found.append(f"a {kind} belongs in `{wanted}/`")
    if not folder and name != "README.md":
        found.append("a page does not live at the root of `docs/`: it belongs to a folder")
    if kind == "record":
        day = name[:10]
        if not _DAY.fullmatch(day) or name[10:11] != "-":
            found.append("the name of a record starts with its day, as `2026-11-28-...`")
        elif page.fields.get("date") and page.fields["date"] != day:
            found.append(f"the day of the name differs from `date` ({page.fields['date']})")
    if kind in LIVING and "\n## History\n" not in page.body:
        found.append("a living page ends with a `## History` section")
    return found


def navigation_of(root: Path) -> set[str]:
    """The pages the navigation file names, as paths from ``docs/``."""
    file = root / NAVIGATION
    if not file.is_file():
        return set()
    return set(re.findall(r"[\w./-]+\.md", file.read_text(encoding="utf-8")))


def findings(root: Path) -> list[Finding]:
    """Everything that departs from the standard, in the order of the pages."""
    docs = root / "docs"
    pages = read_pages(docs)
    known = {page.path for page in pages}
    navigation = navigation_of(root)
    listed: dict[str, set[str]] = defaultdict(set)
    found: list[Finding] = []
    for page in pages:
        messages = front_matter_findings(page) + place_findings(page)
        for target in links_of(page.body):
            resolved = _resolved(page.path, target)
            if page.path.endswith("README.md"):
                listed[page.path].add(resolved.rstrip("/"))
            if not (docs / resolved).exists():
                messages.append(f"link to `{target}` leads nowhere")
        found += [Finding(page.path, message) for message in messages]
    for page in pages:
        folder, _, name = page.path.rpartition("/")
        prefix = f"{folder}/" if folder else ""
        if name == "README.md":
            if not folder:
                continue
            parent = folder.rpartition("/")[0]
            index = f"{parent}/README.md" if parent else "README.md"
            if not {page.path, folder} & listed[index]:
                found.append(Finding(page.path, f"`{index}` does not list this folder"))
        elif f"{prefix}README.md" not in known:
            found.append(Finding(page.path, "its folder has no `README.md` to list it"))
        elif page.path not in listed[f"{prefix}README.md"]:
            found.append(Finding(page.path, f"`{prefix}README.md` does not list this page"))
        if (
            page.kind in (*LIVING, "index")
            and page.path not in navigation
            and "/templates/" not in page.path
        ):
            found.append(Finding(page.path, f"`{NAVIGATION}` does not name this page"))
    timeline = docs / TIMELINE
    if not timeline.is_file() or timeline.read_text(encoding="utf-8") != timeline_text(pages):
        found.append(
            Finding(TIMELINE, "is out of date: run `tools/check_docs.py --write-timeline`")
        )
    return found


_SAYS = {"brief": "Asked", "design": "Specified", "decision": "Decided", "record": "Measured"}


def timeline_text(pages: list[Page]) -> str:
    """The page that lists every brief, design, decision and note under its day."""
    days: dict[str, list[Page]] = defaultdict(list)
    for page in pages:
        if page.kind in RECORDS and _DAY.fullmatch(page.fields.get("date", "")):
            days[page.fields["date"]].append(page)
    lines = [
        "---",
        'title: "The timeline of the project"',
        "type: index",
        "area: project",
        f"date: {min(days) if days else '1970-01-01'}",
        'summary: "Every brief, design, decision and verification note under the day it is of, '
        'oldest first."',
        "---",
        "",
        "# The timeline of the project",
        "",
        "What was asked, specified, decided and measured, under the day each is of, oldest",
        "first. Read it to follow how the project came to be what it is, or to find what else",
        "happened around a decision. The system as it is now is in",
        "[the guide](../guide/README.md); this page is the order in which it was made.",
        "",
        "This page is written by `tools/check_docs.py --write-timeline` from the front matter of",
        "the pages it lists. It is not edited by hand: a new brief, design, decision or note",
        "enters it when the tool is run.",
        "",
        "| Word | The kind of page | Its folder |",
        "|---|---|---|",
        "| Asked | A brief of the owner, or its review | [briefs](briefs/README.md) |",
        "| Specified | A design, under the day of its first draft | "
        "[designs](../architecture/designs/README.md) |",
        "| Decided | A decision record | [decisions](../architecture/decisions/README.md) |",
        "| Measured | A verification note | [the register](../verification/README.md) |",
        "",
    ]
    for day in sorted(days):
        lines += [f"## {day}", ""]
        ordered = sorted(days[day], key=lambda page: (RECORDS.index(page.kind), page.path))
        for page in ordered:
            target = os.path.relpath(page.path, os.path.dirname(TIMELINE)).replace(os.sep, "/")
            title = page.fields.get("title", page.path)
            status = page.fields.get("status", "")
            state = f" ({status})" if status in ("withdrawn", "superseded", "drafted") else ""
            lines.append(f"*   **{_SAYS[page.kind]}.** [{title}]({target}){state}")
        lines.append("")
    return "\n".join(lines)


def main(arguments: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        description="Report where the documents depart from the documentation standard."
    )
    parser.add_argument("root", nargs="?", default=".", type=Path)
    parser.add_argument("--strict", action="store_true", help="end with 1 when something is found")
    parser.add_argument("--write-timeline", action="store_true")
    options = parser.parse_args(arguments)
    root: Path = options.root
    if options.write_timeline:
        pages = read_pages(root / "docs")
        timeline = root / "docs" / TIMELINE
        timeline.parent.mkdir(parents=True, exist_ok=True)
        timeline.write_text(timeline_text(pages), encoding="utf-8")
    pages = read_pages(root / "docs")
    found = findings(root)
    by_kind: dict[str, int] = defaultdict(int)
    for page in pages:
        by_kind[page.kind or "no type"] += 1
    for finding in found:
        print(f"docs/{finding.path}: {finding.message}")
    counted = ", ".join(f"{count} {kind}" for kind, count in sorted(by_kind.items()))
    print(f"{len(pages)} pages ({counted})")
    print(f"{len(found)} findings in {len({finding.path for finding in found})} pages")
    return 1 if found and options.strict else 0


if __name__ == "__main__":
    sys.exit(main())
