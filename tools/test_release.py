"""The release tool, one rule a test."""

import subprocess
from pathlib import Path

import pytest

import release
from release import Change

REPOSITORY = "https://github.com/example/lonely-chart"
CARGO = f'''[workspace]
members = ["apps/cli"]

[workspace.package]
version = "0.0.0"
repository = "{REPOSITORY}"

[workspace.dependencies]
version = "not this one"
'''
CHANGELOG = """# Changelog

Text before the sections.

## [Unreleased]

[Unreleased]: https://github.com/example/lonely-chart/commits/develop
"""


def change(kind: str, summary: str = "do a thing", scope: str | None = None, breaking: str | None = None) -> Change:
    return Change(kind, scope, summary, breaking)


@pytest.mark.parametrize(
    ("version", "changes", "expected"),
    [
        ("0.0.0", [change("docs"), change("ci"), change("test")], None),
        ("0.0.0", [change("fix")], "0.0.1"),
        ("0.0.0", [change("fix"), change("feat")], "0.1.0"),
        ("0.1.3", [change("perf")], "0.1.4"),
        ("0.1.3", [change("feat", breaking="It breaks.")], "0.2.0"),
        ("1.4.2", [change("fix", breaking="It breaks.")], "2.0.0"),
        ("1.4.2", [change("feat")], "1.5.0"),
        ("1.4.2", [change("revert")], "1.4.3"),
    ],
)
def test_the_next_version_follows_the_types_of_the_commits(version: str, changes: list, expected: str | None) -> None:
    assert release.bump(version, changes) == expected


def test_a_commit_message_becomes_a_change() -> None:
    message = "feat(lcl)!: type every scalar by its field\n\nBody.\n\nBREAKING CHANGE: `title: no` is\ntext now.\n"
    assert release.change_of(message) == Change("feat", "lcl", "type every scalar by its field", "`title: no` is text now.")
    assert release.change_of("Merge branch 'release/0.1.0'") is None
    assert release.change_of("WIP") is None


def test_the_notes_group_changes_as_keep_a_changelog_does() -> None:
    text = release.notes(
        [
            change("fix", "refuse a tab", "lcl"),
            change("feat", "play a story", "player"),
            change("docs", "write the guide"),
            change("feat", "type scalars by field", "lcl", breaking="Quote nothing."),
        ]
    )
    assert text == (
        "### Added\n\n- player: play a story\n\n"
        "### Changed\n\n- **Breaking.** lcl: type scalars by field. Quote nothing.\n\n"
        "### Fixed\n\n- lcl: refuse a tab"
    )
    assert release.notes([change("ci")]) == "No change that a user of the product would notice."


def test_the_first_section_goes_under_unreleased_with_its_links() -> None:
    text = release.with_section(CHANGELOG, "0.1.0", "2027-03-01", "### Added\n\n- cli: validate", None, REPOSITORY)
    assert text == (
        "# Changelog\n\nText before the sections.\n\n"
        "## [Unreleased]\n\n## [0.1.0] - 2027-03-01\n\n### Added\n\n- cli: validate\n\n"
        f"[Unreleased]: {REPOSITORY}/compare/v0.1.0...HEAD\n"
        f"[0.1.0]: {REPOSITORY}/releases/tag/v0.1.0\n"
    )
    second = release.with_section(text, "0.1.1", "2027-03-09", "### Fixed\n\n- lcl: a span", "0.1.0", REPOSITORY)
    assert "## [Unreleased]\n\n## [0.1.1] - 2027-03-09\n\n### Fixed\n\n- lcl: a span\n\n## [0.1.0] - 2027-03-01" in second
    assert second.endswith(
        f"[Unreleased]: {REPOSITORY}/compare/v0.1.1...HEAD\n"
        f"[0.1.1]: {REPOSITORY}/compare/v0.1.0...v0.1.1\n"
        f"[0.1.0]: {REPOSITORY}/releases/tag/v0.1.0\n"
    )
    assert release.section_of(second, "0.1.0") == "### Added\n\n- cli: validate"
    assert release.section_of(second, "0.1.1") == "### Fixed\n\n- lcl: a span"


def test_text_written_under_unreleased_becomes_the_section() -> None:
    written = CHANGELOG.replace("## [Unreleased]\n", "## [Unreleased]\n\n### Added\n\n- Written by hand.\n")
    text = release.with_section(written, "0.1.0", "2027-03-01", "drafted", None, REPOSITORY)
    assert release.section_of(text, "0.1.0") == "### Added\n\n- Written by hand."
    with pytest.raises(release.ReleaseError, match="already has a section"):
        release.with_section(text, "0.1.0", "2027-03-01", "drafted", None, REPOSITORY)


def test_only_the_version_of_the_workspace_is_read() -> None:
    assert release.read_version(CARGO) == "0.0.0"
    assert release.repository_of(CARGO) == REPOSITORY


@pytest.fixture
def repository(tmp_path: Path, monkeypatch) -> Path:
    def git(*arguments: str) -> None:
        subprocess.run(["git", *arguments], cwd=tmp_path, check=True, capture_output=True)

    git("init", "--initial-branch=develop")
    git("config", "user.email", "test@example.com")
    git("config", "user.name", "Test")
    (tmp_path / "Cargo.toml").write_text(CARGO, encoding="utf-8")
    (tmp_path / "CHANGELOG.md").write_text(CHANGELOG, encoding="utf-8")
    git("add", ".")
    git("commit", "-m", "build: start the workspace")
    git("commit", "--allow-empty", "-m", "feat(cli): validate a document")
    git("commit", "--allow-empty", "-m", "docs: describe validate")
    git("switch", "-c", "release/0.1.0")
    monkeypatch.chdir(tmp_path)
    return tmp_path


def test_prepare_then_check_on_the_release_branch(repository: Path, capsys) -> None:
    assert release.main(["next"]) == 0
    assert "0.1.0 (from 0.0.0, 3 commits since the start)" in capsys.readouterr().out
    assert release.main(["check", "0.1.0"]) == 1
    assert release.main(["prepare", "0.1.0"]) == 0
    assert 'version = "0.1.0"' in (repository / "Cargo.toml").read_text(encoding="utf-8")
    assert 'version = "not this one"' in (repository / "Cargo.toml").read_text(encoding="utf-8")
    assert "### Added\n\n- cli: validate a document" in (repository / "CHANGELOG.md").read_text(encoding="utf-8")
    assert release.main(["check", "0.1.0"]) == 0
    capsys.readouterr()
    assert release.main(["section", "0.1.0"]) == 0
    assert capsys.readouterr().out == "### Added\n\n- cli: validate a document\n"


def test_prepare_refuses_a_version_below_the_commits_or_on_another_branch(repository: Path, capsys) -> None:
    assert release.main(["prepare", "0.0.1"]) == 1
    assert "need at least 0.1.0, not 0.0.1" in capsys.readouterr().err
    assert release.main(["prepare", "0.2.0"]) == 1
    assert "not on `release/0.1.0`" in capsys.readouterr().err


def test_the_last_tag_starts_the_next_range(repository: Path, capsys) -> None:
    subprocess.run(["git", "tag", "v0.1.0"], cwd=repository, check=True)
    subprocess.run(["git", "commit", "--allow-empty", "-m", "fix(lcl): keep a comment"], cwd=repository, check=True, capture_output=True)
    assert release.main(["next"]) == 0
    assert "0.1.1 (from 0.1.0, 1 commits since v0.1.0)" in capsys.readouterr().out
