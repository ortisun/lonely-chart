"""Tests of tools/import_cloud.py and tools/svg_colors.py on small packages written here."""

from __future__ import annotations

import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent))

import import_cloud  # noqa: E402
import svg_colors  # noqa: E402

GRADIENT = (
    '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18"><defs><linearGradient id="g">'
    '<stop offset="0" stop-color="#000000"/><stop offset="1" stop-color="#FFFFFF"/></linearGradient>'
    '<clipPath id="c"><rect width="1" height="1"/></clipPath></defs>'
    '<g opacity="0.5" clip-path="url(#c)"><path d="M0 0h18v18H0z" fill="url(#g)"/></g>'
    '<text>AWS</text></svg>'
)


def test_a_gradient_is_drawn_in_the_mean_color_of_its_stops_and_clipping_is_left_out():
    normalized = svg_colors.normalize(GRADIENT.replace("<text>AWS</text>", ""), "Box")
    assert 'fill="#808080"' in normalized.text
    assert 'fill-opacity="0.5"' in normalized.text
    assert "clip" not in normalized.text
    assert 'viewBox="0 0 18 18"' in normalized.text


def test_a_file_that_holds_text_is_refused():
    with pytest.raises(svg_colors.Refused, match="text"):
        svg_colors.normalize(GRADIENT, "Box")


def package_of_aws(root: Path) -> Path:
    icons = root / "Architecture-Service-Icons_07312026" / "Arch_Compute" / "64"
    icons.mkdir(parents=True)
    (icons / "Arch_AWS-Lambda_64.svg").write_text(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><g fill="none">'
        '<rect fill="#ED7100" width="80" height="80"/></g></svg>'
    )
    (root / "Architecture-Service-Icons_07312026" / "Arch_Compute" / "32").mkdir()
    (root / "Architecture-Service-Icons_07312026" / "Arch_Compute" / "32" / "Arch_AWS-Lambda_32.svg").write_text("x")
    groups = root / "Architecture-Group-Icons_07312026"
    groups.mkdir()
    (groups / "AWS-Cloud_32.svg").write_text(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><style>.a{fill:#232f3e}</style>'
        '<path class="a" d="M0 0 L32 0 L32 32 Z"/></svg>'
    )
    (groups / "AWS-Cloud_32_Dark.svg").write_text("x")
    return root


def test_the_set_of_aws_takes_the_services_at_64_and_the_groups_in_their_light_version(tmp_path):
    package = package_of_aws(tmp_path / "package")
    written, refused = import_cloud.import_set("aws", package, "2026-07-31", root=tmp_path / "repo")
    assert (written, refused) == (2, {})
    folder = tmp_path / "repo" / "libraries" / "assets" / "aws"
    assert sorted(path.name for path in folder.glob("*.svg")) == ["aws-lambda.svg", "group-aws-cloud.svg"]
    manifest = (folder / "manifest.xml").read_text()
    assert 'license="LicenseRef-Trademark" colors="kept"' in manifest
    assert 'id="aws-lambda" file="aws-lambda.svg" title="AWS Lambda"' in manifest
    assert 'owner="Amazon Web Services" color="#ED7100"' in manifest
    assert 'fill="#232F3E"' in (folder / "group-aws-cloud.svg").read_text()
    assert "Amazon Web Services" in (folder / "LICENSE").read_text()
