"""The check that a feature or a correction brings its documents along, one rule a test."""

import subprocess
from pathlib import Path

import check_docs_follow


def test_a_feature_with_a_page_passes() -> None:
    commits = [("a1", "feat(lcl): parse a flow mapping"), ("b2", "docs: describe flow mappings")]
    files = ["crates/lcl/src/syntax/parser.rs", "docs/reference/diagnostics.md"]
    assert check_docs_follow.problems(commits, files) == []


def test_a_feature_without_a_page_is_reported() -> None:
    commits = [("a1b2c3d4e5f6", "feat(lcl): parse a flow mapping")]
    found = check_docs_follow.problems(commits, ["crates/lcl/src/syntax/parser.rs"])
    assert len(found) == 1
    assert "a1b2c3d4e5 feat(lcl): parse a flow mapping" in found[0]
    assert "docs/" in found[0]


def test_a_correction_and_a_breaking_change_need_a_page_too() -> None:
    for header in ("fix(cli): print the version once", "refactor(lcl)!: rename the tree"):
        assert check_docs_follow.problems([("a1", header)], ["apps/cli/src/main.rs"])


def test_a_performance_change_needs_a_page() -> None:
    assert check_docs_follow.problems([("a1", "perf(lcl): read lines once")], ["crates/lcl/src/lib.rs"])


def test_commits_that_change_no_behavior_need_no_page() -> None:
    commits = [("a1", "test(lcl): cover tabs"), ("b2", "ci: cache cargo"), ("c3", "chore: tidy")]
    assert check_docs_follow.problems(commits, ["crates/lcl/tests/parser.rs"]) == []


def test_a_change_of_the_documents_alone_passes() -> None:
    assert check_docs_follow.problems([("a1", "feat(docs): add the glossary")], ["docs/reference/glossary.md"]) == []


def test_merge_commits_are_ignored() -> None:
    commits = [("a1", "Merge branch 'feature/x' into develop")]
    assert check_docs_follow.problems(commits, ["crates/lcl/src/lib.rs"]) == []


def test_an_empty_range_passes() -> None:
    assert check_docs_follow.problems([], []) == []


def test_a_range_in_a_repository(tmp_path: Path) -> None:
    def git(*arguments: str) -> None:
        subprocess.run(["git", "-C", str(tmp_path), *arguments], check=True, capture_output=True)

    git("init", "-q", "-b", "develop")
    git("config", "user.email", "agent@example.invalid")
    git("config", "user.name", "Agent")
    (tmp_path / "README.md").write_text("start\n")
    git("add", ".")
    git("commit", "-q", "-m", "docs: start")
    git("switch", "-q", "-c", "feature/x")
    (tmp_path / "code.rs").write_text("fn main() {}\n")
    git("add", ".")
    git("commit", "-q", "-m", "feat(cli): add main")
    assert check_docs_follow.main(["--repository", str(tmp_path), "--range", "develop..feature/x"]) == 1
    (tmp_path / "docs").mkdir()
    (tmp_path / "docs" / "guide.md").write_text("# Guide\n")
    git("add", ".")
    git("commit", "-q", "-m", "docs: describe main")
    assert check_docs_follow.main(["--repository", str(tmp_path), "--range", "develop..feature/x"]) == 0
