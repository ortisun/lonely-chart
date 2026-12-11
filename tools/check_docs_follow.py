"""Report a range of commits that changes what the system does but no page under ``docs/``.

The project's rule (``CLAUDE.md``, and the section "What a change documents" of
``docs/contributing/documentation-standard.md``): a feature, a correction, a change of
performance and a breaking change each bring their documents in the same branch. A commit of
type ``feat``, ``fix`` or ``perf``, or any commit marked ``!``, therefore needs at least one
changed page under ``docs/`` somewhere in the range. Commits that change no behavior
(``test``, ``ci``, ``build``, ``chore``, ``refactor`` without ``!``, ``docs``) need none, and
merge commits are skipped.

The check sees only the files a page could describe: a range whose every file is already
under ``docs/`` passes. It ends with 1 when it found something.

    uv run python tools/check_docs_follow.py --range develop..HEAD
"""

import argparse
import subprocess
import sys

from check_commits import _HEADER, cleaned

STANDARD = "docs/contributing/documentation-standard.md#what-a-change-documents"
BEHAVIOR = ("feat", "fix", "perf")


def needs_pages(message: str) -> bool:
    """True when the commit changes what the system does, by its Conventional Commits header."""
    header = cleaned(message).split("\n", 1)[0]
    if header.startswith("Merge "):
        return False
    match = _HEADER.fullmatch(header)
    if match is None:
        return False
    return match["type"] in BEHAVIOR or bool(match["breaking"])


def problems(commits: list[tuple[str, str]], files: list[str]) -> list[str]:
    """What the range lacks: its commits as (hash, message), and the files it changes."""
    outside = [name for name in files if not name.startswith("docs/")]
    if not outside or len(outside) < len(files):
        return []
    found = []
    for commit, message in commits:
        if needs_pages(message):
            header = cleaned(message).split("\n", 1)[0]
            found.append(
                f"{commit[:10]} {header}: the range changes no page under docs/. "
                f"Update the page that owns the subject ({STANDARD})"
            )
    return found


def _git(repository: str, *arguments: str) -> str:
    return subprocess.run(
        ["git", "-C", repository, *arguments], check=True, capture_output=True, text=True
    ).stdout


def main(arguments: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=(__doc__ or "").split("\n\n")[0])
    parser.add_argument("--range", dest="revisions", required=True, help="a range of commits, as A..B")
    parser.add_argument("--repository", default=".", help="the repository, by default this one")
    options = parser.parse_args(arguments)
    hashes = _git(options.repository, "rev-list", "--reverse", "--no-merges", options.revisions).split()
    commits = [(commit, _git(options.repository, "show", "-s", "--format=%B", commit)) for commit in hashes]
    files = _git(options.repository, "diff", "--name-only", options.revisions.replace("..", "...", 1)).split()
    found = problems(commits, files)
    for problem in found:
        print(problem, file=sys.stderr)
    return 1 if found else 0


if __name__ == "__main__":
    sys.exit(main())
