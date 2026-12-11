"""Tests of the license check of npm packages."""

import json

from check_npm_licenses import ROOT, allowed_licenses, findings, main

ALLOWED = allowed_licenses(ROOT / "deny.toml")


def entry(name: str) -> dict:
    return {"name": name, "versions": ["1.0.0"]}


def test_permissive_licenses_pass() -> None:
    packages = {"MIT": [entry("vite")], "Apache-2.0": [entry("typescript")], "PSF-2.0": [entry("argparse")]}
    assert findings(packages, {}, ALLOWED) == []


def test_a_strong_copyleft_license_fails() -> None:
    assert findings({"GPL-3.0-only": [entry("some-tool")]}, {}, ALLOWED) == [
        "some-tool 1.0.0 is under GPL-3.0-only, which the policy does not allow."
    ]


def test_the_reviewed_build_tool_passes_with_its_license_only() -> None:
    reviewed = {"MPL-2.0": [entry("lightningcss"), entry("lightningcss-linux-x64-gnu")]}
    assert findings(reviewed, {}, ALLOWED) == []
    # The exception names the license: the same package under another license fails.
    assert len(findings({"LGPL-3.0": [entry("lightningcss")]}, {}, ALLOWED)) == 1
    # Another package under the same license is not excused.
    assert len(findings({"MPL-2.0": [entry("other")]}, {}, ALLOWED)) == 1


def test_an_exception_never_covers_what_the_player_ships() -> None:
    shipped = {"MPL-2.0": [entry("lightningcss")]}
    assert findings({}, shipped, ALLOWED) == [
        "lightningcss is shipped with the player and is under MPL-2.0: only an allowed license may be bundled."
    ]


def test_main_reads_files(tmp_path, capsys) -> None:
    file = tmp_path / "licenses.json"
    file.write_text(json.dumps({"MIT": [entry("vite")], "AGPL-3.0": [entry("bad")]}))
    assert main(["--file", str(file)]) == 1
    assert "bad 1.0.0 is under AGPL-3.0" in capsys.readouterr().out
