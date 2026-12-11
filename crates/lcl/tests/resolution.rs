//! The resolution stage on its own: identifiers, references and the files of a package.

use std::path::Path;

use lcl::resolution::Folder;

const HEAD: &str = "lcl: 1.0\ndocument:\n  id: example\n  title: An example\n";

fn codes(source: &str) -> Vec<&'static str> {
    lcl::check(source)
        .iter()
        .map(|diagnostic| diagnostic.code)
        .collect()
}

#[test]
fn a_path_is_checked_against_the_folder_of_the_document() {
    let folder =
        Path::new(env!("CARGO_MANIFEST_DIR")).join("../../tests/fixtures/valid/11-mermaid-view");
    let found = format!(
        "{HEAD}views:\n  - id: flow\n    kind: mermaid\n    source: diagrams/payment.mmd\n"
    );
    assert!(lcl::check_in(&found, &Folder(folder.clone())).is_empty());
    let missing = found.replace("payment.mmd", "refund.mmd");
    let diagnostics = lcl::check_in(&missing, &Folder(folder));
    assert_eq!(diagnostics.len(), 1);
    assert_eq!(diagnostics[0].code, "LCL-R004");
    // Without a package, only the shape of a path is checked.
    assert!(lcl::check(&missing).is_empty());
}

#[test]
fn a_checkpoint_is_an_identifier_and_a_scene_can_start_from_it() {
    let source = format!(
        "{HEAD}stories:\n  - id: main\n    scenes:\n      - id: one\n        actions:\n          - checkpoint: half-way\n      - id: two\n        from-checkpoint: half-way\n"
    );
    assert!(lcl::check(&source).is_empty());
    let twice = source.replace("- id: two", "- id: half-way");
    assert!(codes(&twice).contains(&"LCL-R002"));
}

#[test]
fn a_reference_to_an_identifier_used_twice_is_not_reported_again() {
    let source = format!(
        "{HEAD}model:\n  entities:\n    - id: overview\nstories:\n  - id: main\n    scenes:\n      - id: overview\n        actions:\n          - reveal: overview\n"
    );
    assert_eq!(codes(&source), ["LCL-R002"]);
}

#[test]
fn a_reference_through_a_view_names_the_view_and_the_thing() {
    let source = format!(
        "{HEAD}model:\n  entities:\n    - id: pod\nviews:\n  - id: cluster\n    kind: canvas\n    appearances:\n      - entity: pod\nstories:\n  - id: main\n    scenes:\n      - id: one\n        actions:\n          - reveal: cluster/pod\n          - reveal: clutser/pod\n"
    );
    let diagnostics = lcl::check(&source);
    assert_eq!(diagnostics.len(), 1);
    assert_eq!(diagnostics[0].fix.as_deref(), Some("cluster"));
}

#[test]
fn nested_actions_are_resolved() {
    let source = format!(
        "{HEAD}stories:\n  - id: main\n    scenes:\n      - id: one\n        actions:\n          - together:\n              - then:\n                  - reveal: ghost\n"
    );
    assert_eq!(codes(&source), ["LCL-R001"]);
}
