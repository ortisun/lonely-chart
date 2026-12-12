//! The resolution pass on its own: identifiers, references and the files of a package.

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

const IMPORT: &str = "imports:\n  - library: lonely-chart/networking\n    version: 0.1.0\n";

fn first(source: &str) -> lcl::Diagnostic {
    lcl::check(source).into_iter().next().expect("a diagnostic")
}

#[test]
fn an_import_takes_its_alias_from_as_or_from_the_name_of_its_library() {
    let entity = "model:\n  entities:\n    - {id: message, component: networking.packet}\n";
    assert!(lcl::check(&format!("{HEAD}{IMPORT}{entity}")).is_empty());
    let aliased = format!("{HEAD}{IMPORT}    as: net\n{entity}");
    let diagnostic = first(&aliased);
    assert_eq!(diagnostic.code, "LCL-R001");
    assert_eq!(
        diagnostic.message,
        "No import of this document is named `networking`. Did you mean `net`?"
    );
    assert_eq!(diagnostic.fix.as_deref(), Some("net.packet"));
    assert!(lcl::check(&aliased.replace("networking.packet", "net.packet")).is_empty());
}

#[test]
fn an_alias_is_an_identifier_of_the_document() {
    // Two imports under one alias, and an alias that is also an entity.
    let twice = format!("{HEAD}{IMPORT}{}", IMPORT.replace("imports:\n", ""));
    assert_eq!(codes(&twice), ["LCL-R002"]);
    let entity = format!("{HEAD}{IMPORT}model:\n  entities:\n    - id: networking\n");
    let diagnostic = first(&entity);
    assert_eq!(diagnostic.code, "LCL-R002");
    assert_eq!(
        diagnostic.message,
        "The identifier `networking` already names an import. Give this entity another identifier."
    );
}

#[test]
fn a_library_with_no_close_name_is_reported_with_the_list_of_libraries() {
    let source = format!(
        "{HEAD}{}",
        IMPORT.replace("lonely-chart/networking", "acme/databases")
    );
    let diagnostic = first(&source);
    assert_eq!(diagnostic.code, "LCL-R005");
    assert_eq!(
        diagnostic.message,
        "There is no library `acme/databases`. The libraries are `lonely-chart/kubernetes` and `lonely-chart/networking`."
    );
    assert_eq!(diagnostic.fix, None);
}

#[test]
fn the_version_the_library_has_is_accepted_and_a_newer_or_breaking_one_is_not() {
    assert!(lcl::check(&format!("{HEAD}{IMPORT}")).is_empty());
    // 0.0.9 asks for the 0.0 line, 0.2.0 for a later minor version that may break, 1.0.0
    // for a major version, and 0.1.1 for a newer patch than the library has.
    for asked in ["0.0.9", "0.2.0", "1.0.0", "0.1.1"] {
        let source = format!("{HEAD}{}", IMPORT.replace("0.1.0", asked));
        assert_eq!(codes(&source), ["LCL-R006"], "{asked}");
    }
}

#[test]
fn a_transition_the_library_does_not_declare_points_at_the_import() {
    let source = format!(
        "{HEAD}{IMPORT}model:\n  entities:\n    - {{id: message, component: networking.packet}}\nstories:\n  - id: main\n    scenes:\n      - id: one\n        actions:\n          - set-state: {{target: message, state: frame}}\n"
    );
    let diagnostic = first(&source);
    assert_eq!(diagnostic.code, "LCL-V001");
    assert_eq!(
        diagnostic.message,
        "`networking.packet` declares no transition from `data` to `frame`. From `data` it can go to `segment`."
    );
    let related = &diagnostic.related[0];
    assert_eq!(
        related.message,
        "The transitions of `networking.packet` are declared in the library `lonely-chart/networking`, imported here."
    );
    assert_eq!(
        &source[related.span.start..related.span.end],
        "lonely-chart/networking"
    );
}

#[test]
fn renaming_an_alias_changes_the_import_and_every_component_named_with_it() {
    use lcl::transaction::{Operation, Transaction, apply};

    let source = format!(
        "{HEAD}{IMPORT}    as: net\nmodel:\n  entities:\n    - {{id: message, component: net.packet}}\n"
    );
    let transaction = Transaction {
        operations: vec![Operation::rename("net", "wire")],
    };
    let applied = apply(&source, &transaction).expect("the rename applies");
    assert!(applied.source.contains("as: wire\n"));
    assert!(applied.source.contains("component: wire.packet}"));
    assert!(applied.diagnostics.is_empty(), "{:?}", applied.diagnostics);
}

/// A package that knows its paths and gives no text, as a browser that listed the files of a
/// folder without reading them.
struct Listed(&'static [&'static str]);

impl lcl::resolution::Package for Listed {
    fn contains(&self, path: &str) -> bool {
        self.0.contains(&path)
    }
}

#[test]
fn a_mermaid_view_whose_file_was_not_read_is_drawn_as_a_note_with_a_warning() {
    let source = "lcl: 1.0\ndocument: {id: x, title: y}\nmodel:\n  entities:\n    - {id: ask, title: Ask}\nviews:\n  - id: flow\n    kind: mermaid\n    source: flow.mmd\n    appearances:\n      - {entity: ask, node: ask}\nstories:\n  - id: main\n    scenes:\n      - id: one\n        view: flow\n        actions:\n          - reveal: ask\n";
    let compilation = lcl::compile_in(source, &Listed(&["flow.mmd"]));
    let found: Vec<(&str, lcl::diagnostic::Severity)> = compilation
        .diagnostics
        .iter()
        .map(|d| (d.code, d.severity))
        .collect();
    assert_eq!(found, [("LCL-R042", lcl::diagnostic::Severity::Warning)]);
    assert_eq!(
        compilation.diagnostics[0].message,
        "The Mermaid file `flow.mmd` was not read here: this compiler was given its path and not its text, so the view is drawn as a note and its `node` and `edge` are not checked. `lonely-chart validate` reads it."
    );
    let plan = compilation.plan.expect("a warning leaves the plan");
    let names: Vec<&str> = plan.views[0]
        .appearances
        .iter()
        .map(|a| a.name.as_str())
        .collect();
    assert_eq!(names, ["~unread", "ask"]);
}
