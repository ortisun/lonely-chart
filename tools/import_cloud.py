"""Import the official icons of AWS, Azure and Google Cloud and the logos in color of
gilbarbara/logos into the sets ``aws``, ``azure``, ``gcp`` and ``brands`` (decision record 46).

The four sets keep the colors their owners draw in (``colors="kept"`` in the manifest). Each
drawing is a trademark of its owner, held outside the project's licenses under
``LicenseRef-Trademark`` as the logos of decision record 44 are, and the owner of the project
took the risk of the vendors' terms on 2026-12-13. Each file is brought to the shapes the
compiler reads by :mod:`svg_colors`; a file it refuses is left out and named in the report.

Run it on the packages as their owners publish them, unpacked into folders:

    uv run python tools/import_cloud.py aws <Icon-package folder> --version 2026-07-31 \\
        --catalog docs/reference/cloud-catalog.md

and the same with ``azure`` and the ``Azure_Public_Service_Icons`` folder (``V25``), ``gcp``
and the folder of ``google-cloud-icons.zip`` (``2021-10-15``), and ``brands`` and the folder
``logos-main`` of gilbarbara/logos (``2026-12-13``).

Each run rewrites the set's folder: its SVG files, ``manifest.xml``, ``LICENSE`` and
``README.md``, and, with ``--catalog``, the set's rows in the catalog.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import re
import sys
from dataclasses import dataclass, field
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

import asset_manifest  # noqa: E402
import svg_colors  # noqa: E402
from import_badges import words_of  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
VERSION = "0.1.0"
TRADEMARK_LICENSE = "LicenseRef-Trademark"
# The largest file the importer writes: a drawing the compiler reads grows as it writes its
# path data in absolute commands, and must stay under its bound of 128 KiB.
LARGEST = 100 * 1024
# Words written in capitals in a title made from a file name.
ACRONYMS = {
    "ai", "api", "apis", "aws", "cdn", "cli", "cpu", "dms", "dns", "ebs", "ec2", "ecr", "ecs",
    "efs", "eks", "emr", "gke", "gpu", "hpc", "iam", "id", "ids", "iot", "ip", "kms", "ml",
    "msk", "nat", "nfs", "rds", "s3", "sdk", "ses", "sns", "sql", "sqs", "ssh", "ssl", "sso",
    "tpu", "vm", "vms", "vpc", "vpn", "waf", "xr", "dr", "hsm", "mq", "os", "ui", "url", "ar",
    "vr", "b2b", "b2c", "bi", "crm", "erp", "etl", "faq", "hr", "http", "https", "tls", "ad",
    "sap", "sftp", "ftp", "qa", "devops", "rpa", "llm", "nlp",
}
SPECIAL = {"devops": "DevOps", "bigquery": "BigQuery", "bigtable": "Bigtable",
           "cloudsql": "Cloud SQL", "automl": "AutoML", "apigee": "Apigee", "dataproc": "Dataproc"}


@dataclass
class Source:
    """What a set says of where it comes from and who owns it."""

    folder: str
    title: str
    owner: str | None
    source: str
    terms: str
    tags: tuple[str, ...]


SOURCES = {
    "aws": Source(
        folder="aws",
        title="the AWS Architecture Icons",
        owner="Amazon Web Services",
        source="https://aws.amazon.com/architecture/icons/",
        terms=(
            "AWS publishes these icons so that customers and partners draw architecture "
            "diagrams with them. It grants no other license, and its trademark guidelines ask "
            "that an icon be shown as it is drawn, in its colors."
        ),
        tags=("aws", "amazon"),
    ),
    "azure": Source(
        folder="azure",
        title="the Azure Architecture Icons",
        owner="Microsoft",
        source="https://learn.microsoft.com/en-us/azure/architecture/icons/",
        terms=(
            "Microsoft permits the use of these icons in architecture diagrams, training "
            "materials and documentation, asks that they be shown as they appear in Azure, "
            "without cropping, flipping or rotating, and reserves all other rights."
        ),
        tags=("azure", "microsoft"),
    ),
    "gcp": Source(
        folder="gcp",
        title="the Google Cloud icons",
        owner="Google",
        source="https://cloud.google.com/icons",
        terms=(
            "Google publishes these icons for diagrams of Google Cloud and states no terms of "
            "use on the page that offers them; Google's trademark guidelines apply to its marks."
        ),
        tags=("gcp", "google", "cloud"),
    ),
    "brands": Source(
        folder="brands",
        title="gilbarbara/logos",
        owner=None,
        source="https://github.com/gilbarbara/logos",
        terms=(
            "The collection gilbarbara/logos dedicates its files to the public domain under "
            "CC0 1.0, and says that every logo is the property of its owner."
        ),
        tags=("logo",),
    ),
}


@dataclass
class Drawing:
    """A drawing chosen from a package, before it is brought to the shapes of a set."""

    path: Path
    id: str
    title: str
    tags: list[str]
    source: str
    license: str | None = None
    text: str = ""
    color: str = ""
    extra: dict = field(default_factory=dict)


def title_of(words: str) -> str:
    """A title from the words of a file name.

    >>> title_of("cloud_gpu"), title_of("Amazon-EC2"), title_of("bigquery")
    ('Cloud GPU', 'Amazon EC2', 'BigQuery')
    """
    parts = [part for part in re.split(r"[-_\s]+", words) if part]
    out = []
    for part in parts:
        low = part.lower()
        if low in SPECIAL:
            out.append(SPECIAL[low])
        elif low in ACRONYMS:
            out.append(part.upper() if part.islower() or part.isupper() else part)
        elif part.islower():
            out.append(part.capitalize())
        else:
            out.append(part)
    return " ".join(out)


def tag_words(*texts: str) -> list[str]:
    """The words of the texts as tags: lowercase, each once, in their order."""
    tags: list[str] = []
    for text in texts:
        for word in re.split(r"[^a-z0-9]+", text.lower()):
            if word and word not in tags and not word.isdigit():
                tags.append(word)
    return tags


def unique(drawings: list[Drawing]) -> list[Drawing]:
    """The drawings with each identifier once: a second of one name takes a number."""
    seen: dict[str, int] = {}
    out = []
    for drawing in drawings:
        if drawing.id in seen:
            seen[drawing.id] += 1
            drawing.id = f"{drawing.id}-{seen[drawing.id]}"
        else:
            seen[drawing.id] = 1
        out.append(drawing)
    return out


def aws_drawings(package: Path, source: Source) -> list[Drawing]:
    """The service icons at 64, the categories at 64, the groups at 32 and the resources at
    48, in their light version, of the AWS Architecture Icons."""
    found = []
    for path in sorted(package.rglob("*.svg")):
        parts = path.parts
        if "__MACOSX" in parts or path.name.startswith("."):
            continue
        stem = path.stem
        if "Architecture-Service-Icons" in str(path) and "/64/" in str(path):
            name = re.sub(r"^Arch_|_64$", "", stem)
            category = path.parent.parent.name.removeprefix("Arch_")
            found.append(Drawing(path, words_of(name), title_of(name),
                                 [*source.tags, "service", *tag_words(category, name)], source.source))
        elif "Category-Icons" in str(path) and stem.endswith("_64"):
            name = re.sub(r"^Arch-Category_|_64$", "", stem)
            found.append(Drawing(path, "category-" + words_of(name), f"{title_of(name)} (category)",
                                 [*source.tags, "category", *tag_words(name)], source.source))
        elif "Architecture-Group-Icons" in str(path) and not stem.endswith("_Dark"):
            name = re.sub(r"_32$", "", stem)
            found.append(Drawing(path, "group-" + words_of(name), f"{title_of(name)} (group)",
                                 [*source.tags, "group", *tag_words(name)], source.source))
        elif "Resource-Icons" in str(path) and stem.endswith("_48"):
            name = re.sub(r"^Res_|_48$", "", stem)
            category = path.parent.name.removeprefix("Res_")
            if category.startswith("48_"):
                category = path.parent.parent.name.removeprefix("Res_")
            found.append(Drawing(path, words_of(name), title_of(name.replace("_", " ")),
                                 [*source.tags, "resource", *tag_words(category, name)], source.source))
    return unique(found)


def azure_drawings(package: Path, source: Source) -> list[Drawing]:
    """Every icon of the Azure public service icons; an icon held by two categories once."""
    found = []
    seen = set()
    for path in sorted(package.rglob("*.svg")):
        if "__MACOSX" in path.parts or path.name.startswith("."):
            continue
        name = re.sub(r"^\d+-icon-service-", "", path.stem)
        key = name.lower()
        if key in seen:
            continue
        seen.add(key)
        category = path.parent.name
        found.append(Drawing(path, words_of(name), title_of(name),
                             [*source.tags, *tag_words(category, name)], source.source))
    return unique(found)


def gcp_drawings(package: Path, source: Source) -> list[Drawing]:
    """The icon of each product of the Google Cloud icons, one folder a product."""
    found = []
    for path in sorted(package.rglob("*.svg")):
        if "__MACOSX" in path.parts or path.name.startswith("."):
            continue
        name = path.parent.name if path.parent != package else path.stem
        found.append(Drawing(path, words_of(name), title_of(name),
                             [*source.tags, *tag_words(name)], source.source))
    return unique(found)


def brands_drawings(package: Path, source: Source) -> list[Drawing]:
    """Every file of gilbarbara/logos, named and titled after ``logos.json``: the logo of a
    product, and its icon alone where the collection draws one."""
    folder = package / "logos"
    data = json.loads((package / "logos.json").read_text(encoding="utf-8"))
    named: dict[str, dict] = {}
    for entry in data:
        for file in entry.get("files", []):
            named[file] = entry
    found = []
    for path in sorted(folder.glob("*.svg")):
        entry = named.get(path.name, {})
        name = entry.get("name") or path.stem
        icon = path.stem.endswith("-icon")
        title = f"{name} icon" if icon else name
        identifier = words_of(path.stem)
        url = entry.get("url")
        tags = [*source.tags, *tag_words(name, path.stem)]
        found.append(Drawing(path, identifier, title, tags,
                             url if isinstance(url, str) and url.startswith("https://") else source.source,
                             license="CC0-1.0"))
    return unique(found)


READERS = {"aws": aws_drawings, "azure": azure_drawings, "gcp": gcp_drawings,
           "brands": brands_drawings}


def entry(drawing: Drawing, source: Source) -> dict:
    """The entry of the manifest of a drawing, a `<logo>`."""
    found = {
        "id": drawing.id,
        "file": f"{drawing.id}.svg",
        "title": drawing.title,
        "tags": list(dict.fromkeys(drawing.tags)),
        "sha256": hashlib.sha256(drawing.text.encode("utf-8")).hexdigest(),
        "source": drawing.source,
        "color": drawing.color,
        "trademark": True,
    }
    if drawing.license:
        found["license"] = drawing.license
    if source.owner:
        found["owner"] = source.owner
    return found


def manifest_text(drawings: list[Drawing], source: Source, version: str) -> str:
    comment = [
        f"{len(drawings)} drawings of {source.title} ({version}), written by",
        "tools/import_cloud.py. Each keeps its owner's colors and is a trademark of its owner,",
        "outside the project's licenses: read LICENSE before using one (decision record 46).",
    ]
    manifest = {
        "set": f"lonely-chart/{source.folder}",
        "version": VERSION,
        "license": TRADEMARK_LICENSE,
        "colors": "kept",
        "assets": [entry(drawing, source) for drawing in drawings],
    }
    return asset_manifest.write_xml(manifest, comment)


def license_text(drawings: list[Drawing], source: Source, version: str) -> str:
    owner = source.owner or "its owner"
    return f"""The drawings of this folder are not under the project's licenses.

They are the {len(drawings)} drawings of {source.title}, release {version}, taken from
{source.source} and brought to the shapes lonely-chart reads: each shape keeps its color, a
gradient is drawn in the mean color of its stops, and clipping, masks and filters are left out.

Each drawing is a trademark or a product icon of {owner}. {source.terms}

The owner of lonely-chart chose on 2026-12-13 to hold these drawings in the repository and
took the risk of those terms (decision record 46). Using one of them in a story does not make
it yours, and does not mean that its owner endorses the story. Read the owner's terms before
you publish a story that shows one.
"""


def readme_text(drawings: list[Drawing], source: Source, version: str, refused: dict[str, str]) -> str:
    lines = [
        f"# lonely-chart/{source.folder}",
        "",
        f"The {len(drawings)} drawings of {source.title}, release {version}, in their owners' colors,",
        "written by `tools/import_cloud.py`. They are trademarks of their owners, outside the",
        "project's licenses: read [LICENSE](LICENSE) and",
        "[decision record 46](../../../docs/architecture/decisions/0046-the-icons-of-the-clouds-and-the-logos-in-color-keep-their-owners-colors.md).",
        "",
        "A story imports the set and names a drawing by its identifier:",
        "",
        "```yaml",
        "imports:",
        f"  - assets: lonely-chart/{source.folder}",
        "```",
        "",
        f"and then `asset: {source.folder}.{drawings[0].id}`.",
        "",
    ]
    if refused:
        lines += [f"The importer left out {len(refused)} files it cannot bring to the shapes of a set:", ""]
        lines += [f"*   `{name}`: {reason}." for name, reason in sorted(refused.items())]
        lines.append("")
    return "\n".join(lines)


def markers(name: str) -> tuple[str, str]:
    """The comments between which the catalog holds the rows of a set."""
    return (f"<!-- The rows of lonely-chart/{name}, written by tools/import_cloud.py. -->",
            f"<!-- The end of the rows of lonely-chart/{name}. -->")


def catalog_rows(drawings: list[Drawing]) -> list[str]:
    """The rows of a set in the catalog: identifier, title and tags, as `make assets` reads
    them."""
    rows = ["| Identifier | Drawing | Tags |", "|---|---|---|"]
    for drawing in drawings:
        title = drawing.title.replace("|", "\\|")
        rows.append(f"| `{drawing.id}` | {title} | {', '.join(dict.fromkeys(drawing.tags))} |")
    return rows


def write_catalog(page: Path, name: str, drawings: list[Drawing]) -> None:
    """Write the rows of the set between its markers in the catalog page."""
    begin, end = markers(name)
    text = page.read_text(encoding="utf-8")
    if begin not in text or end not in text:
        raise SystemExit(f"{page} has no markers for lonely-chart/{name}.")
    head, rest = text.split(begin, 1)
    _, tail = rest.split(end, 1)
    page.write_text(head + begin + "\n\n" + "\n".join(catalog_rows(drawings)) + "\n\n" + end + tail,
                    encoding="utf-8")


def import_set(name: str, package: Path, version: str, root: Path = ROOT,
               catalog: Path | None = None) -> tuple[int, dict[str, str]]:
    """Write the set ``name`` from the package; the number written and the files left out."""
    source = SOURCES[name]
    chosen = READERS[name](package, source)
    drawings = []
    refused: dict[str, str] = {}
    for drawing in chosen:
        try:
            normalized = svg_colors.normalize(drawing.path.read_text(encoding="utf-8", errors="replace"),
                                              drawing.title)
        except svg_colors.Refused as reason:
            refused[drawing.path.name] = str(reason)
            continue
        if len(normalized.text.encode("utf-8")) > LARGEST:
            refused[drawing.path.name] = f"it is larger than {LARGEST // 1024} KiB once its shapes are written out"
            continue
        drawing.text = normalized.text
        drawing.color = normalized.color
        drawings.append(drawing)
    folder = root / "libraries" / "assets" / source.folder
    folder.mkdir(parents=True, exist_ok=True)
    for old in folder.glob("*.svg"):
        old.unlink()
    for drawing in drawings:
        (folder / f"{drawing.id}.svg").write_text(drawing.text, encoding="utf-8")
    (folder / asset_manifest.XML_FILE).write_text(manifest_text(drawings, source, version), encoding="utf-8")
    (folder / "LICENSE").write_text(license_text(drawings, source, version), encoding="utf-8")
    (folder / "README.md").write_text(readme_text(drawings, source, version, refused), encoding="utf-8")
    if catalog is not None:
        write_catalog(catalog, name, drawings)
    return len(drawings), refused


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    parser.add_argument("set", choices=sorted(SOURCES))
    parser.add_argument("package", type=Path, help="the unpacked package of the owner")
    parser.add_argument("--version", required=True, help="the release of the package")
    parser.add_argument("--catalog", type=Path, help="the catalog page whose rows of the set to write")
    arguments = parser.parse_args(argv)
    written, refused = import_set(arguments.set, arguments.package, arguments.version,
                                  catalog=arguments.catalog)
    print(f"lonely-chart/{arguments.set}: {written} drawings, {len(refused)} files left out.")
    for name, reason in sorted(refused.items()):
        print(f"  {name}: {reason}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
