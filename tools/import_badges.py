"""Write the asset set ``libraries/assets/badges/``: a badge of each product, its name on its color.

A badge shows a product by its name, written in the theme's typeface on the product's brand
color, the way a badge of shields.io names a technology. It holds no drawing of a logo, so the
project needs no license from the owner to show it: naming a product to refer to it is the
nominative use that trademark law allows, and the badge says nothing of endorsement
(decision record 41).

The names and the colors come from the data file of Simple Icons, ``data/simple-icons.json``,
which its package publishes under CC0 1.0 beside the drawings, whose licenses vary. The import
reads only the ``title``, ``slug``, ``hex`` and ``aliases`` of each entry, never a drawing.
Products that Simple Icons does not hold, because their owners asked it to remove their logos,
such as Amazon Web Services, Microsoft Azure, Java and OpenAI, are listed in ``ADDED`` below:
the project names them in words, without a color, so they are drawn in the theme's colors.

    uv run --with ruamel.yaml python tools/import_badges.py <package folder> --version 16.40.0 \\
        [--root libraries/assets] [--catalog docs/reference/badge-catalog.md]

``<package folder>`` is the ``package`` folder of the archive ``simple-icons`` that npm serves.
The import writes the folder ``badges`` whole, with its manifest and README, and the rows of
the catalog page between its two markers; it refuses a package it does not recognize, and
writes nothing then.
"""

from __future__ import annotations

import argparse
import json
import re
import shutil
import sys
import tempfile
import unicodedata
from dataclasses import dataclass, field
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

import check_content  # noqa: E402  (the rules an asset must meet live there)

ROOT = check_content.ROOT
FOLDER = "badges"
SET = f"lonely-chart/{FOLDER}"
VERSION = "0.1.0"
BEGIN = "<!-- The rows of lonely-chart/badges, written by tools/import_badges.py. -->"
END = "<!-- The end of the rows of lonely-chart/badges. -->"

# Products a story about technology names that the data of Simple Icons does not hold, most
# because their owners asked Simple Icons to remove their logos (design 27, Decision 3). The
# project takes a removal as a sign of risk, so it names these in words and gives them no
# color: they are drawn in the theme's colors. Each is a title and the words it is found by.
ADDED: tuple[tuple[str, tuple[str, ...]], ...] = (
    ("Amazon", ("cloud",)),
    ("Amazon API Gateway", ("aws", "api", "gateway")),
    ("Amazon Aurora", ("aws", "database", "sql")),
    ("Amazon Bedrock", ("aws", "ai", "model")),
    ("Amazon CloudFront", ("aws", "cdn")),
    ("Amazon CloudWatch", ("aws", "monitoring", "logs")),
    ("Amazon DynamoDB", ("aws", "database", "key-value")),
    ("Amazon EC2", ("aws", "virtual-machine", "compute")),
    ("Amazon ECS", ("aws", "containers")),
    ("Amazon EKS", ("aws", "kubernetes", "containers")),
    ("Amazon ElastiCache", ("aws", "cache", "redis")),
    ("Amazon EventBridge", ("aws", "events", "bus")),
    ("Amazon Kinesis", ("aws", "stream")),
    ("Amazon MSK", ("aws", "kafka", "stream")),
    ("Amazon RDS", ("aws", "database", "sql")),
    ("Amazon Redshift", ("aws", "warehouse", "analytics")),
    ("Amazon Route 53", ("aws", "dns")),
    ("Amazon S3", ("aws", "object-store", "storage")),
    ("Amazon SageMaker", ("aws", "machine-learning")),
    ("Amazon SNS", ("aws", "notifications", "publish-subscribe")),
    ("Amazon SQS", ("aws", "queue", "messaging")),
    ("AWS", ("amazon-web-services", "cloud")),
    ("AWS Fargate", ("aws", "containers", "serverless")),
    ("AWS IAM", ("aws", "identity", "security")),
    ("AWS Lambda", ("aws", "function", "serverless")),
    ("AWS Step Functions", ("aws", "workflow")),
    ("Azure Blob Storage", ("azure", "object-store", "storage")),
    ("Azure Cosmos DB", ("azure", "database")),
    ("Azure DevOps", ("azure", "ci", "pipelines")),
    ("Azure Event Hubs", ("azure", "stream", "events")),
    ("Azure Functions", ("azure", "function", "serverless")),
    ("Azure Kubernetes Service", ("azure", "aks", "kubernetes")),
    ("Azure OpenAI", ("azure", "ai", "model")),
    ("Azure Service Bus", ("azure", "queue", "messaging")),
    ("Azure SQL Database", ("azure", "database", "sql")),
    ("C#", ("c-sharp", "csharp", "language", "dotnet")),
    ("ChatGPT", ("openai", "ai", "assistant")),
    ("COBOL", ("language", "mainframe")),
    ("gRPC", ("rpc", "protocol", "api")),
    ("Heroku", ("cloud", "platform")),
    ("IBM", ("company",)),
    ("IBM Db2", ("ibm", "database", "sql")),
    ("Java", ("language", "jvm")),
    ("LinkedIn", ("social",)),
    ("Microsoft", ("company",)),
    ("Microsoft Azure", ("azure", "cloud")),
    ("Microsoft Excel", ("spreadsheet", "office")),
    ("Microsoft Fabric", ("analytics", "data")),
    ("Microsoft SQL Server", ("database", "sql", "mssql")),
    ("Microsoft Teams", ("chat", "meetings")),
    ("OpenAI", ("ai", "model", "gpt")),
    ("Oracle", ("company", "database")),
    ("Oracle Database", ("oracle", "database", "sql")),
    ("Power BI", ("microsoft", "analytics", "dashboard")),
    ("Salesforce", ("crm", "cloud")),
    ("Slack", ("chat", "messaging")),
    ("SQL", ("language", "query", "database")),
    ("Visual Studio", ("microsoft", "editor", "ide")),
    ("Visual Studio Code", ("vscode", "editor", "ide")),
    ("Windows", ("microsoft", "operating-system")),
)

NUMBERS = ("zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine")


class Refused(Exception):
    """The package is not one the import recognizes; nothing is written."""


@dataclass
class Badge:
    """One badge to write: its identifier, the name it shows, its color and its words."""

    id: str
    title: str
    color: str | None
    tags: list[str] = field(default_factory=list)


def words_of(text: str) -> str:
    """The identifier of a name: its letters in ASCII, lowercase, words joined by ``-``.

    A leading digit is spelled, since an identifier of LCL begins with a letter.

    >>> words_of("Node.js"), words_of("C++"), words_of(".NET"), words_of("Citroën")
    ('node-js', 'c-plus-plus', 'dot-net', 'citroen')
    >>> words_of("1Password"), words_of("C#"), words_of("AT&T")
    ('one-password', 'c-sharp', 'at-and-t')
    """
    text = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode().lower()
    text = text.replace("+", "-plus-").replace("#", "-sharp-").replace("&", "-and-")
    text = re.sub(r"^\.", "dot-", text)
    text = re.sub(r"[^a-z0-9]+", "-", text).strip("-")
    while text[:1].isdigit():
        text = f"{NUMBERS[int(text[0])]}-{text[1:]}".rstrip("-")
    return re.sub(r"-+", "-", text)


def identifiers(entries: list[dict]) -> list[str]:
    """The identifier of each entry of the data of Simple Icons, in the order of the file.

    The badges and the logos take the same identifiers, so `badges.postgresql` and
    `logos.postgresql` name one product. Two products of one name, such as two companies
    called Backstage, take the words of Simple Icons' slug for the second.

    >>> identifiers([{"title": "Backstage", "slug": "backstage", "hex": "9BF0E1"},
    ...              {"title": "Backstage", "slug": "backstage_casting", "hex": "F22F46"}])
    ['backstage', 'backstage-casting']
    """
    taken: set[str] = set()
    names = []
    for entry in entries:
        title, slug, color = entry.get("title"), entry.get("slug"), entry.get("hex")
        if not (isinstance(title, str) and isinstance(slug, str) and isinstance(color, str)):
            raise Refused(f"an entry has no title, slug or hex: {entry}.")
        if not re.fullmatch(r"[0-9A-F]{6}", color):
            raise Refused(f"`{title}`: the hex `{color}` is not six uppercase digits.")
        name = words_of(title)
        if name in taken:
            name = words_of(slug.replace("_", " "))
        if name in taken or not name:
            raise Refused(f"`{title}` gives the identifier `{name}`, which is taken.")
        taken.add(name)
        names.append(name)
    return names


def tags_of(entry: dict, name: str) -> list[str]:
    """The words a product is also known by, from the aliases of its entry, as tags.

    >>> tags_of({"aliases": {"aka": ["Postgres", "PostgreSQL"]}}, "postgresql")
    ['postgres']
    """
    tags: list[str] = []
    for alias in entry.get("aliases", {}).get("aka", []):
        tag = words_of(alias)
        if tag and tag != name and tag not in tags and check_content.TAG.match(tag):
            tags.append(tag)
    return tags


def read_entries(package: Path) -> list[dict]:
    """The entries of the data file of Simple Icons, after checking the package's license."""
    data_path = package / "data" / "simple-icons.json"
    if not data_path.is_file():
        raise Refused(f"{package} holds no data/simple-icons.json.")
    license_text = (package / "LICENSE.md").read_text(encoding="utf-8")
    if "CC0 1.0 Universal" not in license_text:
        raise Refused("the LICENSE.md of the package is not CC0 1.0.")
    entries = json.loads(data_path.read_text(encoding="utf-8"))
    if not isinstance(entries, list) or not all(isinstance(entry, dict) for entry in entries):
        raise Refused("data/simple-icons.json is not a list of entries.")
    return entries


def read_badges(package: Path) -> list[Badge]:
    """The badges of the data file of Simple Icons and of ``ADDED``, in the order of their ids."""
    entries = read_entries(package)
    badges: list[Badge] = []
    taken: set[str] = set()
    titles: set[str] = set()
    for entry, name in zip(entries, identifiers(entries), strict=True):
        taken.add(name)
        titles.add(entry["title"].casefold())
        badges.append(Badge(name, entry["title"], f"#{entry['hex']}", tags_of(entry, name)))
    for title, tags in ADDED:
        if title.casefold() in titles:
            raise Refused(f"`{title}` is in the data of Simple Icons now; remove it from ADDED.")
        name = words_of(title)
        if name in taken:
            raise Refused(f"`{title}` gives the identifier `{name}`, which is taken.")
        taken.add(name)
        badges.append(Badge(name, title, None, list(tags)))
    return sorted(badges, key=lambda badge: badge.id)


def quoted(text: str) -> str:
    """A double-quoted scalar of YAML.

    >>> quoted('say "hi"')
    '"say \\\\"hi\\\\""'
    """
    return '"' + text.replace("\\", "\\\\").replace('"', '\\"') + '"'


def entry_line(badge: Badge) -> str:
    """One line of the manifest, a flow mapping, so that 3,500 entries stay small.

    >>> entry_line(Badge("postgresql", "PostgreSQL", "#4169E1", ["postgres"]))
    '  - {id: "postgresql", title: "PostgreSQL", color: "#4169E1", tags: [postgres]}'
    >>> entry_line(Badge("aws", "AWS", None, []))
    '  - {id: "aws", title: "AWS"}'
    """
    parts = [f"id: {quoted(badge.id)}", f"title: {quoted(badge.title)}"]
    if badge.color:
        parts.append(f"color: {quoted(badge.color)}")
    if badge.tags:
        parts.append(f"tags: [{', '.join(badge.tags)}]")
    return "  - {" + ", ".join(parts) + "}"


def manifest_text(badges: list[Badge], version: str) -> str:
    """The manifest of the set."""
    head = (
        f"# The badges of {len(badges)} products, written by tools/import_badges.py from the\n"
        f"# data of Simple Icons {version}, under CC0 1.0, and the products it lists in ADDED.\n"
        f"set: {SET}\nversion: {VERSION}\nlicense: CC0-1.0\nkind: badges\nassets:\n"
    )
    return head + "\n".join(entry_line(badge) for badge in badges) + "\n"


def readme_text(badges: list[Badge], version: str) -> str:
    """The README of the set."""
    colored = sum(1 for badge in badges if badge.color)
    return f"""# lonely-chart/badges

A badge of each of {len(badges):,} products: its name, in the theme's typeface, on its brand color.
A document places one as it places any asset, with `asset: badges.postgresql`, and the drawer
finds it by its name. The list is in [the badge catalog](../../../docs/reference/badge-catalog.md).

*   **{colored:,} badges** take their names and colors from the data file of
    [Simple Icons](https://simpleicons.org) {version}, `data/simple-icons.json`, which is
    under CC0 1.0. The import reads no drawing of Simple Icons.
*   **{len(badges) - colored} badges** name products Simple Icons does not hold, most because
    their owners asked it to remove their logos: Amazon Web Services, Microsoft Azure, Java,
    OpenAI and others. The project names them in words and gives them no color, so they are
    drawn in the theme's colors (decision record 41).

A badge draws no logo. The names are trademarks of their owners, shown to refer to their
products; a story that shows them is not endorsed by those owners.

`tools/import_badges.py` writes this folder whole; do not edit it by hand.
"""


def write_catalog(page: Path, rows: list[str]) -> None:
    """Replace the text between the two markers of the catalog page with the rows."""
    text = page.read_text(encoding="utf-8")
    if text.count(BEGIN) != 1 or text.count(END) != 1:
        raise Refused(f"{page} does not hold each marker of the rows once.")
    before, rest = text.split(BEGIN)
    _, after = rest.split(END)
    page.write_text(before + BEGIN + "\n\n" + "\n".join(rows) + "\n\n" + END + after, encoding="utf-8")


def catalog_rows(badges: list[Badge]) -> list[str]:
    """The heading and the table of the set, as ``make assets`` compares them.

    >>> catalog_rows([Badge("aws", "AWS", None, [])])[-1]
    '| `aws` | AWS | none |'
    """
    rows = [f"### {SET} {VERSION}", "", "| Identifier | Name | Color |", "|---|---|---|"]
    rows += [f"| `{badge.id}` | {badge.title} | {f'`{badge.color}`' if badge.color else 'none'} |" for badge in badges]
    return rows


def import_badges(package: Path, version: str, root: Path, catalog: Path | None) -> int:
    """Write the set ``root/badges`` from the package, whole; gives the number of badges."""
    found = json.loads((package / "package.json").read_text(encoding="utf-8")).get("version")
    if found != version:
        raise Refused(f"the package is Simple Icons {found}, not {version}.")
    badges = read_badges(package)
    with tempfile.TemporaryDirectory(dir=root) as scratch:
        folder = Path(scratch) / FOLDER
        folder.mkdir()
        (folder / "manifest.yaml").write_text(manifest_text(badges, version), encoding="utf-8")
        (folder / "README.md").write_text(readme_text(badges, version), encoding="utf-8")
        problems = check_content.check_set(folder, check_content.allowed_licenses(ROOT / "deny.toml"))
        if problems:
            raise Refused("the set does not pass make assets:\n" + "\n".join(problems[:20]))
        target = root / FOLDER
        if target.exists():
            shutil.rmtree(target)
        shutil.move(str(folder), target)
    if catalog is not None:
        write_catalog(catalog, catalog_rows(badges))
    return len(badges)


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=(__doc__ or "").split("\n\n")[0])
    parser.add_argument("package", type=Path, help="the package folder of simple-icons")
    parser.add_argument("--version", required=True, help="the version of Simple Icons, such as 16.40.0")
    parser.add_argument("--root", type=Path, default=ROOT / "libraries" / "assets")
    parser.add_argument("--catalog", type=Path, default=ROOT / "docs" / "reference" / "badge-catalog.md")
    arguments = parser.parse_args(argv)
    try:
        count = import_badges(arguments.package, arguments.version, arguments.root, arguments.catalog)
    except Refused as reason:
        print(f"Refused: {reason}", file=sys.stderr)
        return 1
    print(f"Wrote {SET}: {count} badges.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
