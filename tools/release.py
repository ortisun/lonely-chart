"""Compute, prepare and check a release of lonely-chart from its commit messages.

The rules are in ``docs/operations/release.md``. The version follows Semantic Versioning
2.0.0 and is computed from the Conventional Commits since the last tag ``v<version>``: a
breaking change raises the major number (the minor one while the major is 0), ``feat``
raises the minor number, ``fix``, ``perf`` and ``revert`` raise the patch number, and the
other types raise nothing. The changelog follows Keep a Changelog 1.1.0.

    uv run python tools/release.py next
    uv run python tools/release.py notes
    uv run python tools/release.py prepare 0.1.0
    uv run python tools/release.py check 0.1.0
    uv run python tools/release.py section 0.1.0

``prepare`` writes the version into ``Cargo.toml`` and the release's section into
``CHANGELOG.md``. It creates no branch, no commit and no tag: the owner does that.
"""

from __future__ import annotations

import argparse
import datetime
import re
import subprocess
import sys
from dataclasses import dataclass
from pathlib import Path

from check_commits import _BREAKING, _HEADER, cleaned

CARGO = Path("Cargo.toml")
CHANGELOG = Path("CHANGELOG.md")
RUNBOOK = "docs/operations/release.md"

VERSION = re.compile(r"^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$")
WORKSPACE_VERSION = re.compile(r'(?ms)^(\[workspace\.package\]\n(?:(?!^\[).)*?^version = ")([^"]*)(")')
REPOSITORY = re.compile(r'(?m)^repository = "([^"]+)"')
SECTION = re.compile(r"(?m)^## \[(?P<name>[^\]]+)\](?: - (?P<date>\d{4}-\d{2}-\d{2}))?[ \t]*$")
LINK = re.compile(r"\[(?P<name>[^\]]+)\]: (?P<url>\S+)\s*")

PATCH_TYPES = ("fix", "perf", "revert")


class ReleaseError(Exception):
    """A release cannot be computed, prepared or checked, with the reason."""


@dataclass(frozen=True)
class Change:
    kind: str
    scope: str | None
    summary: str
    breaking: str | None

    def line(self) -> str:
        where = f"{self.scope}: " if self.scope else ""
        text = f"- {where}{self.summary}"
        if self.breaking:
            text = f"- **Breaking.** {where}{self.summary}. {self.breaking}"
        return text


def parse(version: str) -> tuple[int, int, int]:
    match = VERSION.match(version)
    if not match:
        raise ReleaseError(f"`{version}` is not a version of the form MAJOR.MINOR.PATCH")
    return int(match[1]), int(match[2]), int(match[3])


def git(*arguments: str) -> str:
    result = subprocess.run(["git", *arguments], capture_output=True, text=True)
    if result.returncode != 0:
        raise ReleaseError(f"git {' '.join(arguments)} failed: {result.stderr.strip()}")
    return result.stdout


def last_tag() -> str | None:
    """The newest tag ``v<version>`` reachable from HEAD, or None before the first release."""
    tags = [tag for tag in git("tag", "--merged", "HEAD", "--list", "v*").split() if VERSION.match(tag[1:])]
    return max(tags, key=lambda tag: parse(tag[1:])) if tags else None


def change_of(message: str) -> Change | None:
    """The change a commit message announces, or None for a merge or a message out of form."""
    text = cleaned(message)
    header = text.splitlines()[0] if text else ""
    match = _HEADER.fullmatch(header)
    if header.startswith("Merge ") or not match:
        return None
    breaking = None
    footer = _BREAKING.search(text)
    if match["breaking"]:
        breaking = text[footer.start():].split(":", 1)[1].strip() if footer else "See the commit."
        breaking = " ".join(breaking.split())
    return Change(match["type"], match["scope"], match["summary"].strip(), breaking)


def changes_since(tag: str | None) -> list[Change]:
    revisions = f"{tag}..HEAD" if tag else "HEAD"
    commits = git("rev-list", "--reverse", "--no-merges", revisions).split()
    found = (change_of(git("show", "-s", "--format=%B", commit)) for commit in commits)
    return [change for change in found if change is not None]


def bump(version: str, changes: list[Change]) -> str | None:
    """The next version after ``version`` for these changes, or None when none is released."""
    major, minor, patch = parse(version)
    if any(change.breaking for change in changes):
        return f"{major + 1}.0.0" if major > 0 else f"0.{minor + 1}.0"
    if any(change.kind == "feat" for change in changes):
        return f"{major}.{minor + 1}.0"
    if any(change.kind in PATCH_TYPES for change in changes):
        return f"{major}.{minor}.{patch + 1}"
    return None


def notes(changes: list[Change]) -> str:
    """The body of a changelog section, in the groups of Keep a Changelog.

    ``feat`` is Added, ``fix`` is Fixed, ``perf`` and ``revert`` are Changed, and a breaking
    change of any type is Changed. The other types are not for a user of the product.
    """
    groups: dict[str, list[str]] = {"Added": [], "Changed": [], "Fixed": []}
    for change in changes:
        if change.breaking or change.kind in ("perf", "revert"):
            groups["Changed"].append(change.line())
        elif change.kind == "feat":
            groups["Added"].append(change.line())
        elif change.kind == "fix":
            groups["Fixed"].append(change.line())
    parts = [f"### {title}\n\n" + "\n".join(lines) for title, lines in groups.items() if lines]
    return "\n\n".join(parts) if parts else "No change that a user of the product would notice."


def current() -> tuple[str, str | None, list[Change]]:
    """The released version, its tag, and the changes since it."""
    tag = last_tag()
    released = tag[1:] if tag else "0.0.0"
    return released, tag, changes_since(tag)


def read_version(cargo: str) -> str:
    match = WORKSPACE_VERSION.search(cargo)
    if not match:
        raise ReleaseError(f"{CARGO} has no `version` in `[workspace.package]`")
    return match[2]


def repository_of(cargo: str) -> str:
    match = REPOSITORY.search(cargo)
    if not match:
        raise ReleaseError(f"{CARGO} has no `repository` in `[workspace.package]`")
    return match[1].rstrip("/")


def split_links(changelog: str) -> tuple[str, list[str]]:
    """The changelog without its link references at the end, and those references."""
    lines = changelog.rstrip("\n").split("\n")
    cut = len(lines)
    while cut > 0 and (LINK.fullmatch(lines[cut - 1]) or not lines[cut - 1].strip()):
        cut -= 1
    return "\n".join(lines[:cut]).rstrip("\n"), [line for line in lines[cut:] if line.strip()]


def with_section(changelog: str, version: str, day: str, body: str, previous: str | None, repository: str) -> str:
    """The changelog with a section for ``version`` under Unreleased, and its links.

    Text written by hand under Unreleased becomes the section. Without it, ``body`` does.
    """
    text, links = split_links(changelog)
    sections = list(SECTION.finditer(text))
    if not sections or sections[0]["name"] != "Unreleased":
        raise ReleaseError(f"{CHANGELOG} must start its sections with `## [Unreleased]`")
    if any(section["name"] == version for section in sections):
        raise ReleaseError(f"{CHANGELOG} already has a section for {version}")
    end = sections[1].start() if len(sections) > 1 else len(text)
    written = text[sections[0].end() : end].strip()
    older = text[end:].strip()
    updated = text[: sections[0].start()] + f"## [Unreleased]\n\n## [{version}] - {day}\n\n{written or body}\n"
    if older:
        updated += "\n" + older + "\n"
    compare = f"compare/v{previous}...v{version}" if previous else f"releases/tag/v{version}"
    new_links = [f"[Unreleased]: {repository}/compare/v{version}...HEAD", f"[{version}]: {repository}/{compare}"]
    new_links += [line for line in links if not line.startswith("[Unreleased]:")]
    return updated + "\n" + "\n".join(new_links) + "\n"


def section_of(changelog: str, version: str) -> str:
    """The text of the section of ``version`` in the changelog, without its heading."""
    text, _ = split_links(changelog)
    sections = list(SECTION.finditer(text))
    for index, section in enumerate(sections):
        if section["name"] == version:
            if not section["date"]:
                raise ReleaseError(f"the section of {version} in {CHANGELOG} has no date")
            end = sections[index + 1].start() if index + 1 < len(sections) else len(text)
            return text[section.end() : end].strip()
    raise ReleaseError(f"{CHANGELOG} has no section `## [{version}] - <date>`")


def prepare(version: str, day: str, branch: str) -> list[str]:
    """Write the version and the changelog section. Returns what was done, line by line."""
    released, tag, changes = current()
    lowest = bump(released, changes)
    if lowest is None:
        raise ReleaseError(f"no commit since {tag or 'the start'} carries a release: only types that change no version")
    if parse(version) < parse(lowest):
        raise ReleaseError(f"the commits since {tag or 'the start'} need at least {lowest}, not {version}")
    if branch not in (f"release/{version}", f"hotfix/{version}"):
        raise ReleaseError(f"prepare {version} on `release/{version}` or `hotfix/{version}`, not on `{branch}`")
    cargo = CARGO.read_text(encoding="utf-8")
    CARGO.write_text(WORKSPACE_VERSION.sub(rf"\g<1>{version}\g<3>", cargo, count=1), encoding="utf-8")
    changelog = CHANGELOG.read_text(encoding="utf-8")
    previous = released if tag else None
    updated = with_section(changelog, version, day, notes(changes), previous, repository_of(cargo))
    CHANGELOG.write_text(updated, encoding="utf-8")
    return [
        f"{CARGO}: version {read_version(cargo)} -> {version}",
        f"{CHANGELOG}: section {version} - {day}, drafted from {len(changes)} commits since {tag or 'the start'}",
        "Next: edit the section for a reader, run `make check`, and commit it as `build: release <version>`.",
    ]


def check(version: str) -> list[str]:
    """What is wrong with the release of ``version``. An empty list means it is ready."""
    problems = []
    parse(version)
    cargo_version = read_version(CARGO.read_text(encoding="utf-8"))
    if cargo_version != version:
        problems.append(f"{CARGO} says version {cargo_version}, not {version}")
    try:
        section_of(CHANGELOG.read_text(encoding="utf-8"), version)
    except ReleaseError as error:
        problems.append(str(error))
    tag = last_tag()
    if tag and tag != f"v{version}" and parse(version) <= parse(tag[1:]):
        problems.append(f"{version} is not above the last release, {tag}")
    return problems


def main(arguments: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Compute, prepare and check a release of lonely-chart.")
    commands = parser.add_subparsers(dest="command", required=True)
    commands.add_parser("next", help="print the next version, computed from the commits")
    commands.add_parser("notes", help="print the changelog section drafted from the commits")
    for name, text in (
        ("prepare", "write the version into Cargo.toml and its section into CHANGELOG.md"),
        ("check", "check that Cargo.toml and CHANGELOG.md are ready for this version"),
        ("section", "print the section of this version from CHANGELOG.md"),
    ):
        commands.add_parser(name, help=text).add_argument("version")
    options = parser.parse_args(arguments)
    try:
        if options.command == "next":
            released, tag, changes = current()
            following = bump(released, changes)
            since = tag or "the start"
            if following is None:
                print(f"No release: no commit since {since} is a feat, a fix, a perf, a revert or a breaking change.")
            else:
                print(f"{following} (from {released}, {len(changes)} commits since {since})")
        elif options.command == "notes":
            print(notes(current()[2]))
        elif options.command == "prepare":
            branch = git("branch", "--show-current").strip()
            for line in prepare(options.version, datetime.date.today().isoformat(), branch):
                print(line)
        elif options.command == "check":
            problems = check(options.version)
            for problem in problems:
                print(problem, file=sys.stderr)
            if problems:
                print(f"{options.version} is not ready: see {RUNBOOK}", file=sys.stderr)
                return 1
            print(f"{options.version} is ready to release")
        elif options.command == "section":
            print(section_of(CHANGELOG.read_text(encoding="utf-8"), options.version))
    except ReleaseError as error:
        print(f"{error}. See {RUNBOOK}.", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
