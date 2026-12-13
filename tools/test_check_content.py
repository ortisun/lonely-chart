"""The check of the asset sets, one rule a test."""

import hashlib
from pathlib import Path

import pytest

import check_content

ROOT = Path(__file__).resolve().parent.parent
SHAPE = (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 80">'
    '<rect x="2" y="2" width="116" height="76" fill="none" stroke="currentColor" '
    'stroke-width="2" vector-effect="non-scaling-stroke"/></svg>\n'
)


def digest(text: str) -> str:
    return hashlib.sha256(text.encode()).hexdigest()


def write_set(folder: Path, manifest: str | None = None, files: dict | None = None) -> Path:
    files = {"box.svg": SHAPE} if files is None else files
    folder.mkdir(parents=True, exist_ok=True)
    for name, text in files.items():
        (folder / name).write_text(text)
    if manifest is None:
        manifest = (
            f"set: lonely-chart/{folder.name}\n"
            "version: 0.1.0\n"
            "license: CC0-1.0\n"
            "assets:\n"
            "  - id: box\n"
            "    file: box.svg\n"
            "    title: Box\n"
            "    tags: [box, container]\n"
            f"    sha256: {digest(SHAPE)}\n"
        )
    (folder / "manifest.yaml").write_text(manifest)
    return folder


def problems_of(folder: Path) -> list[str]:
    return check_content.check_set(folder, check_content.allowed_licenses(ROOT / "deny.toml"))


def test_the_real_sets_pass():
    assert check_content.check(ROOT / "libraries" / "assets") == []


def test_the_real_reference_matches_the_manifests():
    assert (
        check_content.check(
            ROOT / "libraries" / "assets",
            reference=[
                ROOT / "docs" / "reference" / "assets.md",
                ROOT / "docs" / "reference" / "icon-catalog.md",
                ROOT / "docs" / "reference" / "badge-catalog.md",
                ROOT / "docs" / "reference" / "logo-catalog.md",
                ROOT / "docs" / "reference" / "cloud-catalog.md",
            ],
        )
        == []
    )


def test_a_set_listed_in_no_reference_page_fails():
    problems = check_content.check(ROOT / "libraries" / "assets", reference=ROOT / "docs" / "reference" / "assets.md")
    assert len(problems) == 1
    assert "lonely-chart/icons 0.1.0" in problems[0]


def test_a_set_under_mit_carries_the_text_of_its_license(tmp_path):
    folder = write_set(tmp_path / "shapes")
    manifest = folder / "manifest.yaml"
    manifest.write_text(manifest.read_text().replace(
        "    title: Box\n", "    title: Box\n    license: MIT\n    source: https://example.org\n    author: Someone\n"))
    assert problems_of(folder) == [
        "shapes: assets under MIT need the text of the license beside them. Add it to LICENSE, "
        "which a page the product builds carries."
    ]
    (folder / "LICENSE").write_text("MIT License\n")
    assert problems_of(folder) == []


def test_a_set_under_cc0_needs_no_license_file(tmp_path):
    folder = write_set(tmp_path / "shapes")
    assert not (folder / "LICENSE").exists()
    assert problems_of(folder) == []


def test_a_correct_set_passes(tmp_path):
    assert problems_of(write_set(tmp_path / "shapes")) == []


def test_a_file_without_an_entry_fails(tmp_path):
    folder = write_set(tmp_path / "shapes", files={"box.svg": SHAPE, "stray.svg": SHAPE})
    assert problems_of(folder) == [
        "shapes/stray.svg: the file has no entry in manifest.yaml. Add an entry with its id, "
        "title, tags and sha256, or remove the file."
    ]


def test_an_entry_without_a_file_fails(tmp_path):
    folder = write_set(tmp_path / "shapes", files={})
    assert problems_of(folder) == [
        "shapes/manifest.yaml: asset `box`: the file `box.svg` does not exist."
    ]


def test_a_checksum_that_differs_fails(tmp_path):
    folder = write_set(tmp_path / "shapes")
    (folder / "box.svg").write_text(SHAPE.replace('x="2"', 'x="3"'))
    [problem] = problems_of(folder)
    assert problem.startswith("shapes/manifest.yaml: asset `box`: the sha256 of `box.svg` is ")
    assert problem.endswith(", not the one written. Write the new sum if the change is meant.")


@pytest.mark.parametrize("license_name", ["CC-BY-SA-4.0", "CC-BY-NC-4.0", "GPL-3.0-only"])
def test_a_license_outside_the_policy_fails(tmp_path, license_name):
    folder = write_set(tmp_path / "shapes")
    manifest = folder / "manifest.yaml"
    manifest.write_text(manifest.read_text().replace("CC0-1.0", license_name))
    assert problems_of(folder) == [
        f"shapes/manifest.yaml: the license `{license_name}` is not allowed. An asset may be "
        "under CC0-1.0, CC-BY-4.0 with its attribution, or a license of deny.toml "
        "(decision record 9)."
    ]


def test_an_asset_from_outside_records_its_source_and_author(tmp_path):
    folder = write_set(tmp_path / "shapes")
    manifest = folder / "manifest.yaml"
    manifest.write_text(manifest.read_text().replace("    title: Box\n", "    title: Box\n    license: CC-BY-4.0\n"))
    assert problems_of(folder) == [
        "shapes/manifest.yaml: asset `box`: an asset under CC-BY-4.0 comes from outside, so it "
        "records `source` and `author`.",
        "shapes/manifest.yaml: asset `box`: an asset under CC-BY-4.0 records its "
        "`attribution`, the text a story that uses it must show.",
    ]


def test_the_set_is_named_after_its_folder(tmp_path):
    folder = write_set(tmp_path / "shapes")
    manifest = folder / "manifest.yaml"
    manifest.write_text(manifest.read_text().replace("lonely-chart/shapes", "lonely-chart/shape"))
    assert problems_of(folder) == [
        "shapes/manifest.yaml: `set` is `lonely-chart/shape`; the set in the folder `shapes` "
        "is `lonely-chart/shapes`."
    ]


def test_an_unknown_key_fails(tmp_path):
    folder = write_set(tmp_path / "shapes")
    manifest = folder / "manifest.yaml"
    manifest.write_text(manifest.read_text().replace("    title: Box\n", "    title: Box\n    colour: red\n"))
    assert problems_of(folder) == [
        "shapes/manifest.yaml: asset `box`: the key `colour` is not part of an asset entry. "
        "The keys are id, file, title, tags, sha256, license, source, author, attribution, "
        "trademark, owner, color and guidelines."
    ]


MARK = (
    "    title: Box\n"
    "    trademark: true\n"
    "    owner: The Box Company\n"
    "    color: \"#231F20\"\n"
    "    guidelines: https://example.org/marks\n"
    "    source: https://example.org/logos\n"
    "    author: The Box Company\n"
)


def with_entry(folder: Path, lines: str) -> Path:
    manifest = folder / "manifest.yaml"
    manifest.write_text(manifest.read_text().replace("    title: Box\n", lines))
    return folder


def test_a_product_mark_with_its_owner_color_and_source_passes(tmp_path):
    folder = with_entry(write_set(tmp_path / "shapes"), MARK)
    assert problems_of(folder) == []


def test_a_product_mark_records_its_owner_color_and_source(tmp_path):
    folder = with_entry(write_set(tmp_path / "shapes"), "    title: Box\n    trademark: true\n")
    assert problems_of(folder) == [
        "shapes/manifest.yaml: asset `box`: a product mark records owner, color and source: "
        "who owns it, the color it is drawn in, and where it was taken from."
    ]


def test_a_mark_key_without_a_mark_fails(tmp_path):
    folder = with_entry(write_set(tmp_path / "shapes"), "    title: Box\n    color: \"#231F20\"\n")
    assert problems_of(folder) == [
        "shapes/manifest.yaml: asset `box`: `color` belongs to a product mark; write "
        "`trademark: true`, or remove it."
    ]


@pytest.mark.parametrize("color", ["#231f20", "#FFF", "red"])
def test_a_mark_color_that_is_not_six_uppercase_digits_fails(tmp_path, color):
    folder = with_entry(write_set(tmp_path / "shapes"), MARK.replace("#231F20", color))
    assert problems_of(folder) == [
        f"shapes/manifest.yaml: asset `box`: `color` is `{color}`; it is written as `#` and "
        "six uppercase hexadecimal digits, such as `#231F20`."
    ]


def test_guidelines_that_are_not_an_https_address_fail(tmp_path):
    folder = with_entry(write_set(tmp_path / "shapes"), MARK.replace("https://example.org/marks", "example.org"))
    assert problems_of(folder) == [
        "shapes/manifest.yaml: asset `box`: `guidelines` is the https address of the owner's "
        "rules."
    ]


def test_a_duplicate_id_fails(tmp_path):
    folder = write_set(tmp_path / "shapes")
    manifest = folder / "manifest.yaml"
    text = manifest.read_text()
    manifest.write_text(text + text[text.index("  - id: box"):])
    assert "shapes/manifest.yaml: the id `box` is used by two assets." in problems_of(folder)


def test_a_version_that_is_not_semantic_fails(tmp_path):
    folder = write_set(tmp_path / "shapes")
    manifest = folder / "manifest.yaml"
    manifest.write_text(manifest.read_text().replace("0.1.0", "1.0"))
    assert problems_of(folder) == [
        "shapes/manifest.yaml: `version` is `1.0`, not a semantic version such as `0.1.0`."
    ]


@pytest.mark.parametrize(
    ("svg", "problem"),
    [
        (
            SHAPE.replace("<rect", '<script>alert(1)</script><rect'),
            "the element `script` is not allowed; an asset holds only shapes: svg, g, path, "
            "rect, circle, ellipse, line, polyline, polygon, title and desc.",
        ),
        (
            SHAPE.replace("<rect", '<rect onclick="alert(1)"'),
            "the attribute `onclick` of `rect` is not allowed.",
        ),
        (
            SHAPE.replace("<rect", '<g href="https://example.com/track"><rect').replace(
                "</svg>", "</g></svg>"
            ),
            "the attribute `href` of `g` is not allowed.",
        ),
        (
            SHAPE.replace('stroke="currentColor"', 'stroke="#1d5bd1"'),
            "`stroke` is `#1d5bd1`; an asset takes its color from the theme, so it is "
            "`currentColor` or `none`.",
        ),
        (
            '<!DOCTYPE svg [<!ENTITY a "aaaa">]>' + SHAPE,
            "the file declares a document type or an entity; an asset has neither.",
        ),
        (
            SHAPE.replace(' viewBox="0 0 120 80"', ""),
            "the root `svg` has no `viewBox`, so the asset cannot be scaled.",
        ),
        (
            SHAPE.replace("</svg>", "<rect"),
            "the file is not well-formed XML: unclosed token: line 1, column 190.",
        ),
    ],
)
def test_an_unsafe_or_unthemed_svg_fails(tmp_path, svg, problem):
    folder = tmp_path / "shapes"
    write_set(folder, files={"box.svg": svg})
    manifest = folder / "manifest.yaml"
    manifest.write_text(manifest.read_text().replace(digest(SHAPE), digest(svg)))
    assert problems_of(folder) == [f"shapes/box.svg: {problem}"]


def test_a_large_svg_fails(tmp_path):
    svg = SHAPE.replace("<rect", "<!--" + "x" * 20_000 + "--><rect")
    folder = tmp_path / "shapes"
    write_set(folder, files={"box.svg": svg})
    manifest = folder / "manifest.yaml"
    manifest.write_text(manifest.read_text().replace(digest(SHAPE), digest(svg)))
    assert problems_of(folder) == [
        f"shapes/box.svg: the file has {len(svg.encode())} bytes, more than the 16384 an "
        "asset of a set may have."
    ]


def test_a_reference_that_misses_an_asset_fails(tmp_path):
    write_set(tmp_path / "shapes")
    page = tmp_path / "assets.md"
    page.write_text("### lonely-chart/shapes 0.1.0\n\n| Id | Title | Tags |\n|---|---|---|\n")
    assert check_content.check(tmp_path, reference=page) == [
        "assets.md: the set `lonely-chart/shapes` has no row for `box: Box: box, container`."
    ]


def test_a_reference_with_a_row_too_many_fails(tmp_path):
    write_set(tmp_path / "shapes")
    page = tmp_path / "assets.md"
    page.write_text(
        "### lonely-chart/shapes 0.1.0\n\n| Id | Title | Tags |\n|---|---|---|\n"
        "| `box` | Box | box, container |\n| `cube` | Cube | cube |\n"
    )
    assert check_content.check(tmp_path, reference=page) == [
        "assets.md: the set `lonely-chart/shapes` has a row for `cube: Cube: cube`, which its "
        "manifest does not have."
    ]


def test_a_reference_that_names_another_version_fails(tmp_path):
    write_set(tmp_path / "shapes")
    page = tmp_path / "assets.md"
    page.write_text(
        "### lonely-chart/shapes 0.2.0\n\n| Id | Title | Tags |\n|---|---|---|\n"
        "| `box` | Box | box, container |\n"
    )
    assert check_content.check(tmp_path, reference=page) == [
        "assets.md: the sets are ['lonely-chart/shapes 0.2.0'], while the manifests give "
        "['lonely-chart/shapes 0.1.0']."
    ]


BADGES = (
    "set: lonely-chart/badges\n"
    "version: 0.1.0\n"
    "license: CC0-1.0\n"
    "kind: badges\n"
    "assets:\n"
    '  - {id: "postgresql", title: "PostgreSQL", color: "#4169E1", tags: [postgres]}\n'
    '  - {id: "aws", title: "AWS"}\n'
)


def test_a_set_of_badges_holds_no_files_and_passes(tmp_path):
    assert problems_of(write_set(tmp_path / "badges", BADGES, files={})) == []


@pytest.mark.parametrize(
    ("entry", "problem"),
    [
        ('  - {id: "x", title: "X", file: "x.svg"}', "the key `file` is not part of a badge"),
        ('  - {id: "x", title: ""}', "the name the badge shows, is missing or empty"),
        ('  - {id: "x", title: "X", color: "#4169e1"}', "six uppercase"),
        ('  - {id: "X-Y", title: "X"}', "the id is not lowercase words"),
        ('  - {id: "x", title: "' + "a" * 41 + '"}', "a badge shows at most 40"),
    ],
)
def test_a_badge_breaking_a_rule_fails(tmp_path, entry, problem):
    manifest = BADGES.split("assets:\n")[0] + "assets:\n" + entry + "\n"
    problems = problems_of(write_set(tmp_path / "badges", manifest, files={}))
    assert any(problem in each for each in problems), problems


def test_an_unknown_kind_of_set_fails(tmp_path):
    manifest = BADGES.replace("kind: badges", "kind: logos")
    assert any("`kind` is `logos`" in each for each in problems_of(write_set(tmp_path / "badges", manifest, files={})))


def test_the_reference_of_badges_gives_each_color_or_none(tmp_path):
    root = tmp_path / "assets"
    write_set(root / "badges", BADGES, files={})
    page = tmp_path / "badge-catalog.md"
    rows = "### lonely-chart/badges 0.1.0\n\n| Identifier | Name | Color |\n|---|---|---|\n"
    page.write_text(rows + "| `postgresql` | PostgreSQL | `#4169E1` |\n| `aws` | AWS | none |\n")
    assert check_content.check_reference(page, root) == []
    page.write_text(rows + "| `postgresql` | PostgreSQL | `#000000` |\n| `aws` | AWS | none |\n")
    assert any("no row for `postgresql: PostgreSQL: `#4169E1``" in each for each in check_content.check_reference(page, root))


LOGO = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M0 0h24v24H0z"/></svg>\n'


def logo_set(folder: Path, entry: str = "", license_name: str = "LicenseRef-Trademark", notice: bool = True) -> Path:
    """A set of trademarks with one logo, in the form tools/import_logos.py writes."""
    line = (
        f'  - {{id: "go", file: "go.svg", title: "Go", tags: [logo], sha256: "{digest(LOGO)}", '
        f'source: "https://go.dev"{entry}, trademark: true, color: "#00ADD8"}}\n'
    )
    write_set(folder, f"set: lonely-chart/{folder.name}\nversion: 0.1.0\nlicense: {license_name}\nassets:\n{line}", {"go.svg": LOGO})
    if notice:
        (folder / "LICENSE").write_text("The logos are trademarks of their owners.\n")
    return folder


def test_the_folder_of_logos_holds_trademarks_outside_the_project_s_licenses(tmp_path):
    assert problems_of(logo_set(tmp_path / "logos")) == []
    # Whatever license its source records, even one the project's content may not carry.
    assert problems_of(logo_set(tmp_path / "logos-gpl" / "logos", ', license: "GPL-3.0-only"')) == []


def test_a_trademark_license_is_refused_outside_the_folder_of_logos(tmp_path):
    problems = problems_of(logo_set(tmp_path / "shapes"))
    assert any("only the folders logos, aws, azure, gcp and brands hold trademarks" in problem for problem in problems)


def test_the_folder_of_logos_takes_no_other_license_needs_its_notice_and_marks_only(tmp_path):
    problems = problems_of(logo_set(tmp_path / "a" / "logos", license_name="CC0-1.0"))
    assert any("`license` is `LicenseRef-Trademark`" in problem for problem in problems)
    problems = problems_of(logo_set(tmp_path / "b" / "logos", notice=False))
    assert any("carries its notice in LICENSE" in problem for problem in problems)
    folder = tmp_path / "c" / "logos"
    write_set(folder, "set: lonely-chart/logos\nversion: 0.1.0\nlicense: LicenseRef-Trademark\nassets:\n"
              f'  - {{id: "go", file: "go.svg", title: "Go", tags: [logo], sha256: "{digest(LOGO)}"}}\n', {"go.svg": LOGO})
    (folder / "LICENSE").write_text("notice\n")
    assert any("write `trademark: true`" in problem for problem in problems_of(folder))


def test_a_logo_under_creative_commons_with_attribution_records_it(tmp_path):
    problems = problems_of(logo_set(tmp_path / "logos", ', license: "CC-BY-3.0"'))
    assert any("under CC-BY-3.0 records its `attribution`" in problem for problem in problems)


def test_a_logo_may_weigh_64_kib_and_a_drawing_of_the_project_16(tmp_path):
    large = LOGO.replace("M0 0h24v24H0z", "M0 0h24v24H0z" + " h1" * 6000)
    assert 16 * 1024 < len(large) < 64 * 1024
    folder = logo_set(tmp_path / "logos")
    (folder / "go.svg").write_text(large)
    manifest = (folder / "manifest.yaml").read_text().replace(digest(LOGO), digest(large))
    (folder / "manifest.yaml").write_text(manifest)
    assert problems_of(folder) == []


# A manifest of XML, `manifest.xml`, the spelling of decision record 45. The rules are those of
# YAML; the reader of the manifest reports what is out of place in the structure, in the words
# of XML.

NAMESPACE = "https://github.com/ortisun/lonely-chart/asset-manifest/1.0"


def xml_set(folder: Path, entries: str | None = None, license_name: str = "CC0-1.0",
            files: dict | None = None) -> Path:
    """A set whose manifest is XML; by default one box, as the set of YAML above."""
    if entries is None:
        entries = (f'  <asset id="box" file="box.svg" title="Box" tags="box container" '
                   f'sha256="{digest(SHAPE)}"/>\n')
    files = {"box.svg": SHAPE} if files is None else files
    folder.mkdir(parents=True, exist_ok=True)
    for name, text in files.items():
        (folder / name).write_text(text)
    (folder / "manifest.xml").write_text(
        f'<?xml version="1.0" encoding="UTF-8"?>\n<manifest xmlns="{NAMESPACE}" '
        f'set="lonely-chart/{folder.name}" version="0.1.0" license="{license_name}">\n{entries}</manifest>\n'
    )
    return folder


def test_a_set_in_xml_passes(tmp_path):
    assert problems_of(xml_set(tmp_path / "shapes")) == []


def test_a_folder_with_its_manifest_in_both_spellings_fails(tmp_path):
    folder = write_set(tmp_path / "shapes")
    xml_set(folder)
    assert problems_of(folder) == [
        "shapes: the folder holds its manifest in both spellings, manifest.xml and manifest.yaml. "
        "Keep one: remove manifest.yaml once manifest.xml says the same (decision record 45)."
    ]


def test_a_folder_without_a_manifest_fails(tmp_path):
    (tmp_path / "shapes").mkdir()
    assert problems_of(tmp_path / "shapes") == ["shapes: the set has no manifest.xml."]


def test_a_stray_file_beside_a_manifest_of_xml_names_it(tmp_path):
    folder = xml_set(tmp_path / "shapes")
    (folder / "stray.svg").write_text(SHAPE)
    assert problems_of(folder) == [
        "shapes/stray.svg: the file has no entry in manifest.xml. Add an entry with its id, "
        "title, tags and sha256, or remove the file."
    ]


BOX = f'id="box" file="box.svg" title="Box" tags="box" sha256="{digest(SHAPE)}"'


@pytest.mark.parametrize(
    ("entries", "problem"),
    [
        (f'  <asset {BOX} colour="red"/>\n',
         "shapes/manifest.xml: `<asset>` `box`: the attribute `colour` is not part of `<asset>`. Its "
         "attributes are id, file, title, tags, sha256, license, source, author and attribution."),
        ('  <asset id="box" file="box.svg" title="Box" tags="box"/>\n',
         "shapes/manifest.xml: `<asset>` `box`: the attribute `sha256` is missing."),
        (f'  <asset {BOX}>\n    <mark color="#231F20"/>\n  </asset>\n',
         "shapes/manifest.xml: `<mark>`: the attribute `owner` is missing."),
        (f'  <asset {BOX}>\n    <mark owner="Someone" color="#231F20"/>\n  </asset>\n',
         "shapes/manifest.xml: asset `box`: a product mark records its `source`, where it was taken from."),
        (f'  <asset {BOX}/>\n  <badge id="aws" title="AWS"/>\n',
         "shapes/manifest.xml: the manifest holds entries of badges and drawings; a set holds one kind."),
        (f'  <icon {BOX}/>\n',
         "shapes/manifest.xml: `<icon>` is not an entry of a manifest, which is `<asset>`, `<badge>` or `<logo>`."),
        (f'  <asset {BOX}>A box</asset>\n',
         "shapes/manifest.xml: `<asset>` `box`: it holds the text `A box`; a manifest holds its values in attributes."),
        (f'  <asset {BOX}/>\n  <asset {BOX}/>\n', "shapes/manifest.xml: the id `box` is used by two assets."),
        (f'  <asset {BOX} license="CC-BY-SA-4.0"/>\n',
         "shapes/manifest.xml: asset `box`: the license `CC-BY-SA-4.0` is not allowed."),
        (f'  <asset {BOX.replace(digest(SHAPE), "0" * 64)}/>\n',
         f"shapes/manifest.xml: asset `box`: the sha256 of `box.svg` is {digest(SHAPE)}, not the one "
         "written. Write the new sum if the change is meant."),
    ],
)
def test_a_manifest_of_xml_breaking_a_rule_fails(tmp_path, entries, problem):
    problems = problems_of(xml_set(tmp_path / "shapes", entries))
    assert problem in problems, problems


def test_a_manifest_of_xml_that_cannot_be_read_fails(tmp_path):
    folder = xml_set(tmp_path / "shapes")
    (folder / "manifest.xml").write_text("<manifest>")
    [problem] = problems_of(folder)
    assert problem.startswith("shapes/manifest.xml: the manifest cannot be read: the manifest is not well-formed XML")
    (folder / "manifest.xml").write_text('<!DOCTYPE m [<!ENTITY a "a">]><manifest/>')
    assert problems_of(folder) == [
        "shapes/manifest.xml: the manifest cannot be read: the manifest declares a document type "
        "or an entity; a manifest has neither"
    ]


LOGO_ENTRY = f'  <logo id="go" file="go.svg" title="Go" tags="logo" sha256="{digest(LOGO)}" source="https://go.dev" color="#00ADD8"/>\n'


def test_a_set_of_logos_in_xml_holds_logo_entries(tmp_path):
    folder = xml_set(tmp_path / "logos", LOGO_ENTRY, "LicenseRef-Trademark", {"go.svg": LOGO})
    (folder / "LICENSE").write_text("The logos are trademarks of their owners.\n")
    assert problems_of(folder) == []
    as_asset = LOGO_ENTRY.replace("<logo", "<asset").replace(' source="https://go.dev" color="#00ADD8"', "")
    folder = xml_set(tmp_path / "b" / "logos", as_asset, "LicenseRef-Trademark", {"go.svg": LOGO})
    (folder / "LICENSE").write_text("notice\n")
    assert any("write it as `<logo>`" in problem for problem in problems_of(folder))


def test_a_logo_outside_the_folder_of_logos_fails(tmp_path):
    problems = problems_of(xml_set(tmp_path / "shapes", LOGO_ENTRY, files={"go.svg": LOGO}))
    assert any("only the folders logos, aws, azure, gcp and brands hold `<logo>`" in problem for problem in problems), problems


def test_a_set_of_badges_in_xml_passes_and_gives_its_rows(tmp_path):
    root = tmp_path / "assets"
    xml_set(root / "badges", '  <badge id="postgresql" title="PostgreSQL" color="#4169E1" tags="postgres"/>\n'
            '  <badge id="aws" title="AWS"/>\n', files={})
    assert problems_of(root / "badges") == []
    page = tmp_path / "badge-catalog.md"
    page.write_text("### lonely-chart/badges 0.1.0\n\n| Identifier | Name | Color |\n|---|---|---|\n"
                    "| `postgresql` | PostgreSQL | `#4169E1` |\n| `aws` | AWS | none |\n")
    assert check_content.check_reference(page, root) == []


COLORED = ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><rect width="80" height="80" '
           'fill="#ED7100"/><path d="M20 20 L60 60" fill="none" stroke="#FFFFFF" stroke-width="2" '
           'stroke-opacity="0.5" transform="matrix(1 0 0 1 2 2)"/></svg>')
COLORED_ENTRY = (f'  <logo id="lambda" file="lambda.svg" title="AWS Lambda" tags="aws lambda" '
                 f'sha256="{digest(COLORED)}" source="https://aws.amazon.com/architecture/icons/" '
                 'owner="Amazon Web Services" color="#ED7100"/>\n')


def kept_set(folder: Path, files: dict | None = None) -> Path:
    """A set of trademarks in XML whose manifest says `colors="kept"`."""
    folder = xml_set(folder, COLORED_ENTRY, "LicenseRef-Trademark", files or {"lambda.svg": COLORED})
    manifest = folder / "manifest.xml"
    manifest.write_text(manifest.read_text().replace('license="LicenseRef-Trademark"',
                                                     'license="LicenseRef-Trademark" colors="kept"'))
    (folder / "LICENSE").write_text("The icons are trademarks of Amazon Web Services.\n")
    return folder


def test_a_set_that_keeps_its_colors_holds_colors_written_in_its_files(tmp_path):
    assert problems_of(kept_set(tmp_path / "aws")) == []


def test_a_color_of_another_form_in_a_set_that_keeps_its_colors_fails(tmp_path):
    named = COLORED.replace("#ED7100", "orange")
    problems = problems_of(kept_set(tmp_path / "aws", {"lambda.svg": named}))
    assert any("writes `#` and six hexadecimal digits" in problem for problem in problems), problems


def test_a_set_that_does_not_keep_its_colors_refuses_them(tmp_path):
    folder = kept_set(tmp_path / "aws")
    manifest = folder / "manifest.xml"
    manifest.write_text(manifest.read_text().replace(' colors="kept"', ""))
    problems = problems_of(folder)
    assert any("takes its color from the theme" in problem for problem in problems), problems


def test_only_a_set_of_trademarks_keeps_its_colors(tmp_path):
    folder = kept_set(tmp_path / "shapes")
    problems = problems_of(folder)
    assert any("keep the colors written in their files" in problem for problem in problems), problems
