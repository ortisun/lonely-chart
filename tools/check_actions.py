"""Report a step of a workflow that runs an action by a tag or a branch instead of a commit.

A tag such as ``@v4`` can be moved by whoever controls the action's repository, and the job
then runs other code with the permissions of the workflow (the threat model, "Continuous
integration"). A step therefore names the full hash of a commit, 40 hexadecimal characters,
with the version it is in a comment: ``actions/checkout@11d5...7262 # v4.4.0``. A local
action (``./``) and a container (``docker://``) with a digest are allowed. It ends with 1
when it found something.

    uv run python tools/check_actions.py
"""

import re
import sys
from pathlib import Path

RULE = "docs/architecture/threat-model.md"
USES = re.compile(r"^\s*-?\s*uses:\s*([^\s#]+)", re.MULTILINE)
PINNED = re.compile(r"^[^@\s]+@[0-9a-f]{40}$")


def problems(name: str, text: str) -> list[str]:
    """The steps of one workflow that do not name an action by the hash of a commit."""
    found = []
    for match in USES.finditer(text):
        action = match.group(1).strip("'\"")
        if action.startswith("./") or (action.startswith("docker://") and "@sha256:" in action):
            continue
        if not PINNED.match(action):
            line = text.count("\n", 0, match.start(1)) + 1
            found.append(f"{name}:{line}: `{action}` is not pinned by the hash of a commit: write `@<40 hexadecimal characters> # <version>` ({RULE}).")
    return found


def main() -> int:
    found = []
    workflows = sorted(Path(".github/workflows").glob("*.y*ml"))
    for workflow in workflows:
        found += problems(str(workflow), workflow.read_text(encoding="utf-8"))
    for problem in found:
        print(problem)
    print(f"Checked {len(workflows)} workflows: {len(found) or 'no'} problem{'' if len(found) == 1 else 's'}.")
    return 1 if found else 0


if __name__ == "__main__":
    sys.exit(main())
