"""The check of commit messages, one rule a test."""

import subprocess
from pathlib import Path

import pytest

import check_commits


@pytest.mark.parametrize(
    "message",
    [
        "docs: add the roadmap",
        "feat(lcl): parse a flow mapping",
        "fix(design-system): keep focus visible on the command palette",
        "feat(renderer): SVG export of one scene",
        "feat(lcl)!: type every scalar by its field\n\nBREAKING CHANGE: `title: no` is text.",
        "build(cli): add clap\n\nThe parser of arguments.\n\nRefs: design 1",
        "Merge branch 'release/0.1.0'",
        "test: cover the hook\n# Please enter the commit message for your changes.\n",
        "ci: check commits\n\n# ------------------------ >8 ------------------------\nnot: Part",
    ],
)
def test_a_message_that_follows_the_rules_has_no_problem(message: str) -> None:
    assert check_commits.problems(message) == []


@pytest.mark.parametrize(
    ("message", "expected"),
    [
        ("", "the message is empty"),
        ("Add the roadmap", "the first line is not"),
        ("feature: add the roadmap", "type `feature` is not one of"),
        ("feat(parser): read a key", "scope `parser` is not one of"),
        ("feat: ", "the summary is empty"),
        ("docs:add the roadmap", "one space follows the colon"),
        ("docs: Add the roadmap", "the summary starts in lowercase"),
        ("docs: add the roadmap.", "the summary has no final period"),
        ("docs: " + "a" * 70, "the first line has 76 characters"),
        ("docs: add the roadmap\nwith a body", "a blank line separates"),
        ("feat(lcl)!: drop anchors", "needs a `BREAKING CHANGE:` footer"),
        ("feat: drop anchors\n\nBREAKING CHANGE: anchors refused", "needs `!` after"),
        ("build: add clap\n\nCo-Authored-By: A <a@b.c>", "no `Co-Authored-By` trailer"),
        ("build: add clap\n\nco-authored-by: A <a@b.c>", "no `Co-Authored-By` trailer"),
    ],
)
def test_a_message_that_breaks_a_rule_names_it(message: str, expected: str) -> None:
    found = check_commits.problems(message)
    assert any(expected in problem for problem in found), found


def test_the_file_of_the_hook_is_refused_with_its_problem(tmp_path: Path, capsys) -> None:
    message = tmp_path / "COMMIT_EDITMSG"
    message.write_text("Update stuff\n", encoding="utf-8")
    assert check_commits.main(["--file", str(message)]) == 1
    assert "the first line is not" in capsys.readouterr().err


def test_a_range_is_checked_commit_by_commit(tmp_path: Path, monkeypatch, capsys) -> None:
    def git(*arguments: str) -> None:
        subprocess.run(["git", *arguments], cwd=tmp_path, check=True, capture_output=True)

    git("init", "--initial-branch=develop")
    git("config", "user.email", "test@example.com")
    git("config", "user.name", "Test")
    git("commit", "--allow-empty", "-m", "chore: start")
    git("commit", "--allow-empty", "-m", "docs: add the roadmap")
    git("commit", "--allow-empty", "-m", "WIP")
    monkeypatch.chdir(tmp_path)
    assert check_commits.main(["--range", "HEAD~2..HEAD"]) == 1
    err = capsys.readouterr().err
    assert "1 of 2 messages break the rules" in err
    assert check_commits.main(["--range", "HEAD~2..HEAD~1"]) == 0
