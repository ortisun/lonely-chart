"""Report commit messages that do not follow Conventional Commits as this project writes them.

The rules are in ``docs/contributing/development.md``: a first line
``<type>(<scope>): <summary>`` of at most 72 characters, with a known type and scope, a
summary that starts in lowercase and has no final period, a blank line before the body, and
a breaking change marked both by ``!`` and by a ``BREAKING CHANGE:`` footer, and no
``Co-Authored-By`` trailer, by the owner's choice. A merge commit
written by Git (its first line starts with ``Merge ``) is accepted as it is.

It ends with 1 when a message breaks a rule, so that the hook refuses the commit and the
check of a pull request fails.

    uv run python tools/check_commits.py --file .git/COMMIT_EDITMSG
    uv run python tools/check_commits.py --range origin/develop..HEAD
"""

import argparse
import re
import subprocess
import sys
from pathlib import Path

TYPES = ("feat", "fix", "perf", "docs", "refactor", "test", "build", "ci", "chore", "revert")
SCOPES = (
    "lcl",
    "package",
    "cli",
    "studio",
    "runtime",
    "renderer",
    "player",
    "editor",
    "design-system",
    "adapters",
    "domains",
    "knowledge",
    "repository",
    "agent",
    "libraries",
    "examples",
    "docs",
    "tools",
)
FIRST_LINE = 72
GUIDE = "docs/contributing/development.md#the-commit-messages"

_HEADER = re.compile(
    r"(?P<type>[a-z]+)(?:\((?P<scope>[^()]*)\))?(?P<breaking>!)?:(?P<space> ?)(?P<summary>.*)"
)
_BREAKING = re.compile(r"^BREAKING[ -]CHANGE: \S", re.M)
_CO_AUTHOR = re.compile(r"^co-authored-by:", re.M | re.I)
_SCISSORS = "# ------------------------ >8 ------------------------"


def cleaned(message: str) -> str:
    """The message as Git stores it: no comment lines, nothing after the scissors line."""
    message = message.split(_SCISSORS, 1)[0]
    lines = [line.rstrip() for line in message.splitlines() if not line.startswith("#")]
    return "\n".join(lines).strip("\n")


def problems(message: str) -> list[str]:
    """What breaks the rules in one message. An empty list means it follows them."""
    text = cleaned(message)
    if not text.strip():
        return ["the message is empty"]
    lines = text.splitlines()
    header = lines[0]
    if header.startswith("Merge "):
        return []
    match = _HEADER.fullmatch(header)
    if not match:
        return [f"the first line is not `<type>(<scope>): <summary>`: `{header}`"]
    found: list[str] = []
    if match["type"] not in TYPES:
        found.append(f"type `{match['type']}` is not one of: {', '.join(TYPES)}")
    scope = match["scope"]
    if scope is not None and scope not in SCOPES:
        found.append(f"scope `{scope}` is not one of: {', '.join(SCOPES)}")
    summary = match["summary"]
    if not summary.strip():
        found.append("the summary is empty")
    elif not match["space"]:
        found.append("one space follows the colon")
    else:
        first_word = summary.split()[0]
        is_acronym = len(first_word) > 1 and first_word.isupper()
        if summary[0].isupper() and not is_acronym:
            found.append("the summary starts in lowercase")
        if summary.endswith("."):
            found.append("the summary has no final period")
    if len(header) > FIRST_LINE:
        found.append(f"the first line has {len(header)} characters, more than {FIRST_LINE}")
    if len(lines) > 1 and lines[1].strip():
        found.append("a blank line separates the first line from the body")
    has_footer = bool(_BREAKING.search("\n".join(lines[1:])))
    if match["breaking"] and not has_footer:
        found.append("a breaking change `!` needs a `BREAKING CHANGE:` footer that says what breaks")
    if has_footer and not match["breaking"]:
        found.append("a `BREAKING CHANGE:` footer needs `!` after the type or the scope")
    if _CO_AUTHOR.search("\n".join(lines[1:])):
        found.append("a commit has no `Co-Authored-By` trailer: the history names no co-author")
    return found


def _git(*arguments: str) -> str:
    return subprocess.run(
        ["git", *arguments], check=True, capture_output=True, text=True
    ).stdout


def messages_of(revisions: str) -> list[tuple[str, str]]:
    """The commits of a range such as ``develop..HEAD``, oldest first, with their messages."""
    commits = _git("rev-list", "--reverse", revisions).split()
    return [(commit, _git("show", "-s", "--format=%B", commit)) for commit in commits]


def main(arguments: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    source = parser.add_mutually_exclusive_group(required=True)
    source.add_argument("--file", type=Path, help="a message file, as the commit-msg hook gets")
    source.add_argument("--range", dest="revisions", help="a range of commits, as A..B")
    options = parser.parse_args(arguments)
    if options.file:
        checked = [("message", options.file.read_text(encoding="utf-8"))]
    else:
        checked = [(commit[:10], text) for commit, text in messages_of(options.revisions)]
    failed = 0
    for name, text in checked:
        found = problems(text)
        failed += bool(found)
        for problem in found:
            print(f"{name}: {problem}", file=sys.stderr)
    if failed:
        print(f"{failed} of {len(checked)} messages break the rules of {GUIDE}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
