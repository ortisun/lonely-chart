"""The check that every action of a workflow is pinned by the hash of a commit, one rule a test."""

import check_actions

SHA = "11d5960a326750d5838078e36cf38b85af677262"


def test_an_action_pinned_by_a_commit_passes() -> None:
    assert check_actions.problems("ci.yml", f"steps:\n  - uses: actions/checkout@{SHA} # v4.4.0\n") == []


def test_an_action_pinned_by_a_tag_or_a_branch_is_reported_with_its_line() -> None:
    text = f"steps:\n  - uses: actions/checkout@{SHA}\n  - uses: astral-sh/setup-uv@v6\n    with: {{}}\n  - uses: org/action@main\n"
    found = check_actions.problems("ci.yml", text)
    assert len(found) == 2
    assert found[0].startswith("ci.yml:3: `astral-sh/setup-uv@v6`")
    assert found[1].startswith("ci.yml:5: `org/action@main`")


def test_a_short_hash_and_an_action_without_a_version_are_reported() -> None:
    assert check_actions.problems("ci.yml", "  - uses: actions/checkout@11d5960\n  - uses: actions/checkout\n")[1:]


def test_a_local_action_and_a_container_by_digest_pass() -> None:
    text = "  - uses: ./.github/actions/setup\n  - uses: 'docker://alpine@sha256:" + "a" * 64 + "'\n"
    assert check_actions.problems("ci.yml", text) == []
