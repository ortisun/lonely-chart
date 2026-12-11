"""The report of the documents: one small tree for each thing it names."""

from pathlib import Path

import check_docs

INDEXES = {
    "docs/README.md": "[g](guide/README.md) [p](project/README.md) [a](architecture/README.md) "
    "[v](verification/README.md)",
    "docs/guide/README.md": "[Candles](candles.md)",
    "docs/project/README.md": "[Timeline](timeline.md) [Briefs](briefs/README.md)",
    "docs/project/briefs/README.md": "",
    "docs/architecture/README.md": "[d](designs/README.md) [r](decisions/README.md)",
    "docs/architecture/designs/README.md": "",
    "docs/architecture/decisions/README.md": "",
    "docs/verification/README.md": "",
}
NAVIGATION = "nav:\n" + "".join(
    f"  - {name.removeprefix('docs/')}\n"
    for name in (*INDEXES, "docs/guide/candles.md", "docs/project/timeline.md")
)
HISTORY = "\n## History\n\n| Date | What changed |\n|---|---|\n| 2026-11-28 | First written. |\n"


def page(title: str, kind: str, body: str = "", **fields: str) -> str:
    front = {"title": f'"{title}"', "type": kind, "area": "guide", "date": "2026-11-28"}
    if kind not in check_docs.NO_SUMMARY:
        front["summary"] = '"What the reader finds."'
    front.update(fields)
    lines = "".join(f"{name}: {value}\n" for name, value in front.items() if value)
    return f"---\n{lines}---\n\n# {title}\n\n{body}\n"


def tree(root: Path, files: dict[str, str]) -> Path:
    """A repository with the pages given, a home page, an index of the guide, a navigation
    file and a timeline that is up to date."""
    whole = {
        "mkdocs.yml": NAVIGATION,
        **{name: page("An index", "index", body) for name, body in INDEXES.items()},
        "docs/guide/candles.md": page("Candles", "guide", HISTORY),
        **files,
    }
    for name, text in whole.items():
        (root / name).parent.mkdir(parents=True, exist_ok=True)
        (root / name).write_text(text, encoding="utf-8")
    if "docs/project/timeline.md" not in files:
        check_docs.main(["--write-timeline", str(root)])
    return root


def messages(root: Path, path: str) -> list[str]:
    return [found.message for found in check_docs.findings(root) if found.path == path]


def test_a_tree_that_follows_the_standard_has_no_finding(tmp_path: Path) -> None:
    assert check_docs.findings(tree(tmp_path, {})) == []


def test_the_front_matter_is_read_with_its_quotes_taken_off() -> None:
    fields, body = check_docs.front_matter(
        '---\ntitle: "A \\"word\\": more"\ntype: guide\n---\n\n# x\n'
    )
    assert fields == {"title": 'A "word": more', "type": "guide"}
    assert body == "\n# x\n"
    assert check_docs.front_matter("# no block\n") == (None, "# no block\n")


def test_a_page_without_front_matter_and_a_missing_field_are_named(tmp_path: Path) -> None:
    root = tree(
        tmp_path,
        {
            "docs/guide/README.md": page(
                "The guide", "index", "[Candles](candles.md) [Bare](bare.md) [Thin](thin.md)"
            ),
            "docs/guide/bare.md": "# Bare\n",
            "docs/guide/thin.md": page("Thin", "guide", HISTORY, summary=""),
        },
    )
    assert "has no front matter" in messages(root, "guide/bare.md")
    assert "front matter has no `summary`" in messages(root, "guide/thin.md")


def test_a_title_that_differs_a_long_summary_and_a_wrong_status_are_named(tmp_path: Path) -> None:
    long = '"' + "x" * 201 + '"'
    root = tree(
        tmp_path,
        {
            "docs/guide/candles.md": page("Candles", "guide", HISTORY, summary=long).replace(
                "# Candles", "# The `candles` of [an exchange](x.md)"
            ),
            "docs/architecture/decisions/README.md": page("An index", "index", "[1](0001-spot.md)"),
            "docs/architecture/decisions/0001-spot.md": page(
                "0001: Spot", "decision", number="1", status="built"
            ),
        },
    )
    found = messages(root, "guide/candles.md")
    assert "title differs from the first heading (`The candles of an exchange`)" in found
    assert "summary has 201 characters, more than 200" in found
    assert "status `built` is not one of a decision" in messages(
        root, "architecture/decisions/0001-spot.md"
    )


def test_a_link_that_leads_nowhere_is_named_and_one_inside_code_is_not(tmp_path: Path) -> None:
    body = (
        "[gone](missing.md) [web](https://example.org/x.md) [here](#history) `[c](code.md)`\n\n"
        "```markdown\n[fenced](fenced.md)\n```\n" + HISTORY
    )
    root = tree(tmp_path, {"docs/guide/candles.md": page("Candles", "guide", body)})
    assert messages(root, "guide/candles.md") == ["link to `missing.md` leads nowhere"]


def test_a_page_no_index_lists_and_one_the_navigation_lacks_are_named(tmp_path: Path) -> None:
    root = tree(tmp_path, {"docs/guide/books.md": page("Books", "guide", HISTORY)})
    assert messages(root, "guide/books.md") == [
        "`guide/README.md` does not list this page",
        "`mkdocs.yml` does not name this page",
    ]


def test_a_living_page_without_history_and_one_at_the_root_are_named(tmp_path: Path) -> None:
    root = tree(
        tmp_path,
        {
            "docs/guide/candles.md": page("Candles", "guide"),
            "docs/stray.md": page("Stray", "guide", HISTORY),
        },
    )
    assert messages(root, "guide/candles.md") == ["a living page ends with a `## History` section"]
    assert "a page does not live at the root of `docs/`: it belongs to a folder" in messages(
        root, "stray.md"
    )


def test_a_record_is_named_by_its_day_and_lives_in_its_folder(tmp_path: Path) -> None:
    root = tree(
        tmp_path,
        {
            "docs/verification/README.md": page(
                "The register", "index", "[a](V1-depth.md) [b](2026-11-27-late.md)"
            ),
            "docs/verification/V1-depth.md": page("Depth", "record"),
            "docs/verification/2026-11-27-late.md": page("Late", "record"),
            "docs/guide/2026-11-28-lost.md": page("Lost", "record"),
        },
    )
    assert "the name of a record starts with its day, as `2026-11-28-...`" in messages(
        root, "verification/V1-depth.md"
    )
    assert messages(root, "verification/2026-11-27-late.md") == [
        "the day of the name differs from `date` (2026-11-28)"
    ]
    assert "a record belongs in `verification/`" in messages(root, "guide/2026-11-28-lost.md")


def test_the_timeline_lists_the_records_by_day_and_a_stale_one_is_named(tmp_path: Path) -> None:
    files = {
        "docs/verification/README.md": page("The register", "index", "[a](2026-11-28-run.md)"),
        "docs/verification/2026-11-28-run.md": page("A run", "record"),
        "docs/architecture/decisions/README.md": page("An index", "index", "[1](0001-spot.md)"),
        "docs/architecture/decisions/0001-spot.md": page(
            "0001: Spot", "decision", number="1", status="withdrawn", date="2026-11-07"
        ),
    }
    root = tree(tmp_path, files)
    written = (root / "docs/project/timeline.md").read_text(encoding="utf-8")
    first, second = written.index("## 2026-11-07"), written.index("## 2026-11-28")
    assert first < second
    assert (
        "*   **Decided.** [0001: Spot](../architecture/decisions/0001-spot.md) (withdrawn)"
        in written
    )
    assert "*   **Measured.** [A run](../verification/2026-11-28-run.md)" in written
    assert not messages(root, "project/timeline.md")
    (root / "docs/verification/2026-11-28-run.md").write_text(
        page("Another run", "record"), encoding="utf-8"
    )
    assert "is out of date: run `tools/check_docs.py --write-timeline`" in messages(
        root, "project/timeline.md"
    )


def test_it_ends_with_zero_unless_strict(tmp_path: Path) -> None:
    root = tree(tmp_path, {"docs/guide/candles.md": page("Candles", "guide")})
    assert check_docs.main([str(root)]) == 0
    assert check_docs.main(["--strict", str(root)]) == 1
