//! The references of the diagram gallery, `libraries/diagrams/` (design 25): each compiles in
//! its folder with no diagnostic at all, and gives the fidelity report written beside it,
//! `fidelity.json`: every appearance of each view, with what it draws and, for a part of a
//! foreign file, the part the reader mapped. A reader that maps a reference differently fails
//! here, which makes the gallery the conformance suite of the notations it holds.
//!
//! After a change of a reference or of a reader that is meant, write the reports again with
//! `LONELY_CHART_WRITE_GALLERY=1 cargo test -p lcl --test gallery`, and read the difference.

use std::path::{Path, PathBuf};

use lcl::lowering::{Appearance, Plan};
use serde_json::{Map, Value, json};

/// The folders of `libraries/diagrams/` that hold a `document.lcl.xml`, by name.
fn references() -> Vec<(String, PathBuf)> {
    let root = Path::new(env!("CARGO_MANIFEST_DIR")).join("../../libraries/diagrams");
    let mut found: Vec<(String, PathBuf)> = std::fs::read_dir(&root)
        .expect("the gallery exists")
        .map(|entry| entry.expect("a readable entry").path())
        .filter(|path| path.join("document.lcl.xml").is_file())
        .map(|path| {
            (
                path.file_name().unwrap().to_string_lossy().into_owned(),
                path,
            )
        })
        .collect();
    found.sort();
    let names: Vec<&str> = found.iter().map(|(name, _)| name.as_str()).collect();
    assert_eq!(
        names,
        [
            "block-diagram",
            "bpmn",
            "drawio",
            "excalidraw",
            "flowchart",
            "sequence"
        ],
        "design 25 lists one reference for each notation the compiler reads"
    );
    found
}

/// What an appearance draws: `entity <id>`, `relation <id>`, or `its own` for a shape or a
/// part with a name of its own.
fn draws(appearance: &Appearance) -> String {
    match (&appearance.entity, &appearance.relation) {
        (Some(entity), _) => format!("entity {entity}"),
        (None, Some(relation)) => format!("relation {relation}"),
        (None, None) => "its own".to_owned(),
    }
}

/// One line of the report: an appearance, what it draws, and the part of the file it maps or
/// what automatic layout made of it. Positions are left out: they belong to the layout, which
/// the tests of the layout check.
fn line_of(appearance: &Appearance) -> Value {
    let mut line = Map::new();
    line.insert("name".into(), json!(appearance.name));
    line.insert("draws".into(), json!(draws(appearance)));
    if let Some(part) = &appearance.part {
        let mut mapped = Map::new();
        mapped.insert("kind".into(), json!(part.kind));
        mapped.insert("address".into(), json!(part.address));
        if part.backdrop {
            mapped.insert("backdrop".into(), json!(true));
        }
        for (key, value) in [
            ("shape", &part.shape),
            ("text", &part.text),
            ("line", &part.line),
            ("head", &part.head),
            ("tail", &part.tail),
            ("border", &part.border),
            ("title", &part.title),
        ] {
            if let Some(value) = value {
                mapped.insert(key.into(), json!(value));
            }
        }
        if !part.markers.is_empty() {
            mapped.insert("markers".into(), json!(part.markers));
        }
        if !part.tags.is_empty() {
            mapped.insert("tags".into(), json!(part.tags));
        }
        line.insert("part".into(), Value::Object(mapped));
    } else if appearance.placed.is_some() {
        line.insert("laid out".into(), json!("box"));
    } else if appearance.route.is_some() {
        line.insert("laid out".into(), json!("connector"));
    }
    Value::Object(line)
}

/// The fidelity report of a compiled reference.
fn report(plan: &Plan) -> Value {
    let views: Vec<Value> = plan
        .views
        .iter()
        .map(|view| {
            let source = view
                .properties
                .iter()
                .find(|(key, _)| key == "source")
                .map(|(_, value)| serde_json::to_value(value).expect("a value serializes"));
            let mut entry = Map::new();
            entry.insert("id".into(), json!(view.id));
            entry.insert("kind".into(), json!(view.kind));
            if let Some(source) = source {
                entry.insert("source".into(), source);
            }
            entry.insert(
                "appearances".into(),
                Value::Array(view.appearances.iter().map(line_of).collect()),
            );
            Value::Object(entry)
        })
        .collect();
    json!({ "views": views })
}

#[test]
fn every_reference_compiles_and_gives_its_fidelity_report() {
    let write = std::env::var_os("LONELY_CHART_WRITE_GALLERY").is_some();
    let mut failures = Vec::new();
    for (name, folder) in references() {
        let source = std::fs::read_to_string(folder.join("document.lcl.xml")).unwrap();
        let compilation = lcl::compile_in(&source, &lcl::resolution::Folder(folder.clone()));
        assert!(
            compilation.diagnostics.is_empty(),
            "{name}: a reference is correct, and gives no diagnostic: {:?}",
            compilation.diagnostics
        );
        let plan = compilation.plan.expect("a reference has a plan");
        let actual = report(&plan);
        let file = folder.join("fidelity.json");
        if write {
            let text = serde_json::to_string_pretty(&actual).unwrap() + "\n";
            std::fs::write(&file, text).unwrap();
            continue;
        }
        let expected: Value = serde_json::from_str(
            &std::fs::read_to_string(&file)
                .unwrap_or_else(|_| panic!("{name} has its fidelity.json")),
        )
        .unwrap();
        if actual != expected {
            failures.push(format!(
                "{name}\n  expected: {}\n  actual:   {}",
                serde_json::to_string_pretty(&expected).unwrap(),
                serde_json::to_string_pretty(&actual).unwrap()
            ));
        }
    }
    assert!(
        failures.is_empty(),
        "references whose report differs:\n{}",
        failures.join("\n")
    );
}

#[test]
fn every_reference_has_a_readme_and_only_the_files_it_needs() {
    for (name, folder) in references() {
        assert!(
            folder.join("README.md").is_file(),
            "{name} has its README.md"
        );
        let source = std::fs::read_to_string(folder.join("document.lcl.xml")).unwrap();
        // Every Mermaid file of its folder is the source of one of its views, so an author who
        // copies the folder copies nothing unused.
        let diagrams = folder.join("diagrams");
        if diagrams.is_dir() {
            for entry in std::fs::read_dir(&diagrams).unwrap() {
                let file = entry.unwrap().file_name().to_string_lossy().into_owned();
                assert!(
                    source.contains(&format!("source=\"diagrams/{file}\"")),
                    "{name}: diagrams/{file} is the source of no view"
                );
            }
        }
    }
}

#[test]
fn the_reference_page_lists_every_appearance_of_every_reference() {
    let page = std::fs::read_to_string(
        Path::new(env!("CARGO_MANIFEST_DIR")).join("../../docs/reference/diagram-gallery.md"),
    )
    .expect("the page of the gallery exists");
    for (name, folder) in references() {
        let heading = format!("### `{name}`");
        let start = page
            .find(&heading)
            .unwrap_or_else(|| panic!("the page has a section {heading}"));
        let section = &page[start + heading.len()..];
        let section = &section[..section.find("\n### ").unwrap_or(section.len())];
        let report: Value =
            serde_json::from_str(&std::fs::read_to_string(folder.join("fidelity.json")).unwrap())
                .unwrap();
        for view in report["views"].as_array().unwrap() {
            for appearance in view["appearances"].as_array().unwrap() {
                let shown = format!("| `{}` |", appearance["name"].as_str().unwrap());
                assert!(
                    section.contains(&shown),
                    "the section of {name} lists {shown}"
                );
            }
        }
    }
}
