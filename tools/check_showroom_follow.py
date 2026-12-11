"""Report a range of commits that creates or corrects what a person sees but leaves the showroom as it was.

The owner's rule (``CLAUDE.md``, and the section "What a change shows" of
``docs/contributing/development.md``): a creation or a correction of what a person sees
adds or updates its entry in the showroom, in the same branch. A commit of type ``feat`` or
``fix``, or any commit marked ``!``, whose scope is one a person sees (the runtime, the
renderer, the player, the libraries, the examples, the studio and its editor, the design
system, the domains and the adapters) therefore needs at least one changed file under
``packages/player/src/showroom/`` somewhere in the range. Other commits need none, and merge
commits are skipped.

The assets of ``libraries/assets/`` and the golden presentations of ``examples/golden/``
enter the showroom by themselves, so a range whose every visible file is one of those passes.
It ends with 1 when it found something.

    uv run python tools/check_showroom_follow.py --range develop..HEAD
"""

import argparse
import subprocess
import sys

from check_commits import _HEADER, cleaned

RULE = "docs/contributing/development.md#what-a-change-shows"
SHOWROOM = "packages/player/src/showroom/"
BEHAVIOR = ("feat", "fix")
VISIBLE = ("runtime", "renderer", "player", "libraries", "examples", "studio", "editor", "design-system", "domains", "adapters")
# Files that enter the showroom by themselves: a new asset or golden presentation is shown
# without an entry of its own.
SHOWN_BY_THEMSELVES = ("libraries/assets/", "examples/golden/")


def needs_showroom(message: str) -> bool:
    """True when the commit creates or corrects what a person sees, by its Conventional Commits header."""
    header = cleaned(message).split("\n", 1)[0]
    if header.startswith("Merge "):
        return False
    match = _HEADER.fullmatch(header)
    if match is None:
        return False
    if match["scope"] not in VISIBLE:
        return False
    return match["type"] in BEHAVIOR or bool(match["breaking"])


def problems(commits: list[tuple[str, str]], files: list[str]) -> list[str]:
    """What the range lacks: its commits as (hash, message), and the files it changes."""
    if any(name.startswith(SHOWROOM) for name in files):
        return []
    visible = [name for name in files if not name.startswith(("docs/", *SHOWN_BY_THEMSELVES))]
    if not visible:
        return []
    found = []
    for commit, message in commits:
        if needs_showroom(message):
            header = cleaned(message).split("\n", 1)[0]
            found.append(
                f"{commit[:10]} {header}: the range changes nothing under {SHOWROOM}. "
                f"Add or update the entry of the showroom that shows it ({RULE})"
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
