"""The check that a creation or a correction of what a person sees updates the showroom, one rule a test."""

import subprocess
from pathlib import Path

import check_showroom_follow


def test_a_feature_with_an_entry_passes() -> None:
    commits = [("a1", "feat(runtime): draw a star"), ("b2", "feat(player): show the star in the showroom")]
    files = ["packages/visual-runtime/src/mobject/geometry.ts", "packages/player/src/showroom/capabilities/geometry.ts"]
    assert check_showroom_follow.problems(commits, files) == []


def test_a_feature_without_an_entry_is_reported() -> None:
    commits = [("a1b2c3d4e5f6", "feat(runtime): draw a star")]
    found = check_showroom_follow.problems(commits, ["packages/visual-runtime/src/mobject/geometry.ts"])
    assert len(found) == 1
    assert "a1b2c3d4e5 feat(runtime): draw a star" in found[0]
    assert "packages/player/src/showroom/" in found[0]


def test_a_correction_and_a_breaking_change_need_an_entry_too() -> None:
    for header in ("fix(renderer): close the path", "refactor(player)!: rename the controls"):
        assert check_showroom_follow.problems([("a1", header)], ["packages/renderer-svg/src/index.ts"])


def test_a_scope_no_person_sees_needs_no_entry() -> None:
    for header in ("feat(lcl): parse a flow mapping", "fix(tools): read the range", "feat(docs): add the glossary", "feat: start"):
        assert check_showroom_follow.problems([("a1", header)], ["crates/lcl/src/lib.rs"]) == []


def test_commits_that_create_and_correct_nothing_need_no_entry() -> None:
    commits = [("a1", "test(runtime): cover arcs"), ("b2", "perf(runtime): cache paths"), ("c3", "docs: tidy")]
    assert check_showroom_follow.problems(commits, ["packages/visual-runtime/src/math/bezier.ts"]) == []


def test_assets_and_golden_presentations_enter_by_themselves() -> None:
    files = ["libraries/assets/shapes/star.svg", "libraries/assets/shapes/manifest.json", "examples/golden/kubernetes/document.lcl", "docs/guide/libraries/add-an-asset.md"]
    assert check_showroom_follow.problems([("a1", "feat(libraries): add a star")], files) == []


def test_merge_commits_are_ignored() -> None:
    assert check_showroom_follow.problems([("a1", "Merge branch 'feature/x' into develop")], ["packages/player/src/main.ts"]) == []


def test_an_empty_range_passes() -> None:
    assert check_showroom_follow.problems([], []) == []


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
    (tmp_path / "packages" / "renderer-svg").mkdir(parents=True)
    (tmp_path / "packages" / "renderer-svg" / "index.ts").write_text("export {};\n")
    git("add", ".")
    git("commit", "-q", "-m", "fix(renderer): close the path")
    assert check_showroom_follow.main(["--repository", str(tmp_path), "--range", "develop..feature/x"]) == 1
    showroom = tmp_path / "packages" / "player" / "src" / "showroom"
    showroom.mkdir(parents=True)
    (showroom / "paths.ts").write_text("export {};\n")
    git("add", ".")
    git("commit", "-q", "-m", "test(player): show the closed path")
    assert check_showroom_follow.main(["--repository", str(tmp_path), "--range", "develop..feature/x"]) == 0
