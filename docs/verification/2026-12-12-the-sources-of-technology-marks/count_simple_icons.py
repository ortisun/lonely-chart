"""Count the marks of a Simple Icons release and the licenses its marks give of their own.

Run with the `data/simple-icons.json` of the npm package as its one argument:

    curl -sSL -o si.tgz https://registry.npmjs.org/simple-icons/-/simple-icons-16.40.0.tgz
    tar xzf si.tgz
    python3 -I count_simple_icons.py package/data/simple-icons.json

It shares no code with lonely-chart. The policy it applies is decision record 9: CC0, the
permissive software licenses and CC BY 4.0 are allowed; anything else a mark gives of its
own is counted as refused.
"""

import json
import sys

ALLOWED = {
    "CC0-1.0", "CC-BY-4.0", "MIT", "ISC", "BSD-2-Clause", "BSD-3-Clause",
    "Apache-2.0", "0BSD", "Zlib",
}
NAMES = [
    "Apache Kafka", "Apache Pulsar", "RabbitMQ", "NATS.io", "Redis", "PostgreSQL",
    "Google Cloud", "Amazon Web Services", "Microsoft Azure", "OpenAI", "Anthropic",
    "Claude", "Hugging Face", "Figma", "Storybook", "Python", "Go", "TypeScript", "Rust",
    "Java", "Kubernetes", "Docker",
]


def main(path: str) -> None:
    with open(path, encoding="utf-8") as file:
        data = json.load(file)
    icons = data if isinstance(data, list) else data["icons"]
    own = [icon for icon in icons if icon.get("license")]
    refused = [icon for icon in own if icon["license"].get("type") not in ALLOWED]
    print(f"marks: {len(icons)}")
    print(f"with guidelines: {sum(1 for icon in icons if icon.get('guidelines'))}")
    print(f"with a license of their own: {len(own)}")
    print(f"of those, refused by the policy: {len(refused)}")
    by_title = {icon["title"]: icon for icon in icons}
    for name in NAMES:
        icon = by_title.get(name)
        if icon is None:
            print(f"{name}: absent")
            continue
        license_type = (icon.get("license") or {}).get("type", "none of its own")
        guidelines = "guidelines" if icon.get("guidelines") else "no guidelines"
        print(f"{name}: present, #{icon['hex']}, license {license_type}, {guidelines}")


if __name__ == "__main__":
    main(sys.argv[1])
