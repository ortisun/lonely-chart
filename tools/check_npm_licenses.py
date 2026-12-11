"""Report npm packages whose license the policy of decision record 9 does not allow.

The allowed licenses are those of ``deny.toml``, the policy of the Rust dependencies, plus
three permissive licenses that only npm packages use here. A package with any other license
fails the check, unless it is named in ``EXCEPTIONS`` with the reason the license review
gave. A package that the player ships (a production dependency) must have an allowed
license: an exception covers a tool of the build, never something bundled.

It reads the output of ``pnpm licenses list --json``, or a file of that output, and ends
with 1 when a package breaks the policy.

    uv run python tools/check_npm_licenses.py
    uv run python tools/check_npm_licenses.py --file licenses.json --prod-file prod.json
"""

import argparse
import fnmatch
import json
import subprocess
import sys
import tomllib
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

# Permissive licenses that no Rust dependency uses yet: argparse (a dependency of js-yaml,
# itself a dependency of json-schema-to-typescript) is under the Python license, and
# lru-cache is under the Blue Oak Model License.
NPM_ALLOWED = ("Python-2.0", "PSF-2.0", "BlueOak-1.0.0")

# A weak copyleft license is allowed for a tool used unmodified, once the license review
# records what a distribution must carry (decision record 9).
EXCEPTIONS = {
    "lightningcss": (
        "MPL-2.0",
        "The CSS tool of Vite, used unmodified at build time. None of its code is in the "
        "player, so a distribution of the player carries nothing of it.",
    ),
    "lightningcss-*": ("MPL-2.0", "The native build of lightningcss for one platform."),
}


def allowed_licenses(deny: Path) -> set[str]:
    """Read the allowed licenses of ``deny.toml`` and add those of npm packages."""
    with deny.open("rb") as file:
        policy = tomllib.load(file)
    return set(policy["licenses"]["allow"]) | set(NPM_ALLOWED)


def exception(name: str, license_name: str) -> bool:
    """Whether a package is excused from the policy for this license."""
    return any(
        fnmatch.fnmatchcase(name, pattern) and license_name == expected
        for pattern, (expected, _) in EXCEPTIONS.items()
    )


def findings(packages: dict, production: dict, allowed: set[str]) -> list[str]:
    """Every package that breaks the policy, as a sentence."""
    found = []
    for license_name, entries in sorted(packages.items()):
        if license_name in allowed:
            continue
        for entry in entries:
            name = entry["name"]
            if not exception(name, license_name):
                versions = ", ".join(entry.get("versions", []))
                found.append(
                    f"{name} {versions} is under {license_name}, which the policy does not allow."
                )
    for license_name, entries in sorted(production.items()):
        if license_name in allowed:
            continue
        for entry in entries:
            found.append(
                f"{entry['name']} is shipped with the player and is under {license_name}: "
                "only an allowed license may be bundled."
            )
    return found


def pnpm(*arguments: str) -> dict:
    """The licenses pnpm reports, as a mapping from a license to its packages."""
    result = subprocess.run(
        ["pnpm", "licenses", "list", "--json", *arguments],
        cwd=ROOT,
        capture_output=True,
        text=True,
        check=False,
    )
    text = result.stdout.strip()
    # pnpm says so in a sentence, not in JSON, when no package has a license to list.
    if not text.startswith("{"):
        return {}
    return json.loads(text)


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--file", type=Path, help="The output of `pnpm licenses list --json`")
    parser.add_argument("--prod-file", type=Path, help="The same output with `--prod`")
    arguments = parser.parse_args(argv)
    packages = json.loads(arguments.file.read_text()) if arguments.file else pnpm()
    if arguments.prod_file:
        production = json.loads(arguments.prod_file.read_text())
    elif arguments.file:
        production = {}
    else:
        production = pnpm("--prod")
    found = findings(packages, production, allowed_licenses(ROOT / "deny.toml"))
    for line in found:
        print(line)
    count = sum(len(entries) for entries in packages.values())
    if found:
        print(f"{len(found)} of {count} npm packages break the license policy.")
        return 1
    print(f"Checked {count} npm packages: every license is allowed.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
