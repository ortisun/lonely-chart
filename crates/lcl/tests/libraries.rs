//! The reference of the libraries, `docs/reference/libraries.md`, lists every official
//! library with its version, and every component with its states and transitions.

use std::path::Path;

use lcl::library::OFFICIAL;
use lcl::syntax::Node;

fn items<'a>(node: &'a Node, key: &str) -> &'a [Node] {
    node.get(key).and_then(Node::items).unwrap_or_default()
}

fn text<'a>(node: &'a Node, key: &str) -> &'a str {
    node.get(key)
        .and_then(Node::scalar)
        .map_or("", |scalar| scalar.value.as_str())
}

#[test]
fn the_reference_lists_every_library_component_state_and_transition() {
    let path = Path::new(env!("CARGO_MANIFEST_DIR")).join("../../docs/reference/libraries.md");
    let page = std::fs::read_to_string(path).expect("the reference of the libraries exists");
    let mut missing = Vec::new();
    for library in OFFICIAL {
        let version = library.version().expect("a library has a version");
        let heading = format!("\n## `{}` {version}\n", library.name);
        if !page.contains(&heading) {
            missing.push(heading);
        }
        let tree = lcl::parse(library.source);
        for component in items(&tree.root, "components") {
            let heading = format!(
                "\n### `{}` {}\n",
                text(component, "id"),
                text(component, "title")
            );
            if !page.contains(&heading) {
                missing.push(heading);
            }
            for state in items(component, "states") {
                let name = text(state, "name");
                let goes_to: Vec<String> = items(component, "transitions")
                    .iter()
                    .filter(|transition| text(transition, "from") == name)
                    .map(|transition| format!("`{}`", text(transition, "to")))
                    .collect();
                // A state that goes nowhere is the end of a component's life: "None".
                let goes_to = if goes_to.is_empty() {
                    "None".to_owned()
                } else {
                    goes_to.join(", ")
                };
                let row = format!(
                    "| `{name}` | `{}` | {goes_to} |",
                    text(state, "text").replace('|', "\\|"),
                );
                if !page.contains(&row) {
                    missing.push(row);
                }
            }
        }
    }
    assert!(
        missing.is_empty(),
        "docs/reference/libraries.md lacks:\n{}",
        missing.join("\n")
    );
}
