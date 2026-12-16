//! The resolution pass on its own: identifiers, references and the files of a package.

use std::fmt::Write as _;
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
        IMPORT.replace("lonely-chart/networking", "databases")
    );
    let diagnostic = first(&source);
    assert_eq!(diagnostic.code, "LCL-R005");
    assert_eq!(
        diagnostic.message,
        "There is no library `databases`. The libraries are `lonely-chart/kubernetes` and `lonely-chart/networking`."
    );
    assert_eq!(diagnostic.fix, None);
}

#[test]
fn the_version_the_library_has_is_accepted_and_a_newer_or_breaking_one_is_not() {
    assert!(lcl::check(&format!("{HEAD}{IMPORT}")).is_empty());
    // The library is at 0.1.1, so 0.1.0 and 0.1.1 are accepted. 0.0.9 asks for the 0.0 line,
    // 0.2.0 for a later minor version that may break, 1.0.0 for a major version, and 0.1.2
    // for a newer patch than the library has.
    assert!(lcl::check(&format!("{HEAD}{}", IMPORT.replace("0.1.0", "0.1.1"))).is_empty());
    for asked in ["0.0.9", "0.2.0", "1.0.0", "0.1.2"] {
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

#[test]
fn a_drawio_view_whose_file_was_not_read_is_drawn_as_a_note_with_a_warning() {
    let source = r#"<lcl xmlns="https://github.com/ortisun/lonely-chart/lcl/1.0" version="1.0">
  <document id="x" title="y"/>
  <model>
    <entities><entity id="api" title="API"/><entity id="db" title="Store"/></entities>
    <relations><relation id="reads" from="api" to="db"/></relations>
  </model>
  <views>
    <drawio id="services" source="services.drawio">
      <appearances>
        <appearance entity="api" tag="api"/>
        <appearance entity="db" part="store"/>
        <appearance relation="reads" part="reads"/>
      </appearances>
    </drawio>
  </views>
  <stories><story id="main"><scenes><scene id="one" view="services">
    <actions><reveal target="api db reads"/></actions>
  </scene></scenes></story></stories>
</lcl>
"#;
    let compilation = lcl::compile_in(source, &Listed(&["services.drawio"]));
    let found: Vec<(&str, lcl::diagnostic::Severity)> = compilation
        .diagnostics
        .iter()
        .map(|d| (d.code, d.severity))
        .collect();
    assert_eq!(found, [("LCL-R087", lcl::diagnostic::Severity::Warning)]);
    assert_eq!(
        compilation.diagnostics[0].message,
        "The Draw.io file `services.drawio` was not read here: this compiler was given its path and not its text, so the view is drawn as a note and its `part` and `tag` are not checked. `lonely-chart validate` reads it."
    );
    let plan = compilation.plan.expect("a warning leaves the plan");
    let view = &plan.views[0];
    let names: Vec<&str> = view.appearances.iter().map(|a| a.name.as_str()).collect();
    assert_eq!(names, ["~unread", "api", "db", "reads"]);
    assert_eq!(
        view.appearances[0]
            .part
            .as_ref()
            .and_then(|part| part.text.as_deref()),
        Some("The Draw.io file services.drawio was not read here")
    );
    // The two boxes stand in a row; the line between them is drawn from edge to edge.
    assert!(view.appearances[1].placed.is_some() && view.appearances[2].placed.is_some());
    assert!(view.appearances[3].placed.is_none());
}

#[test]
fn a_library_of_the_authors_own_not_given_to_the_compiler_is_an_error_of_its_own() {
    let source = "lcl: 1.0\ndocument: {id: own, title: Own, language: en}\nimports:\n  - {library: acme/billing, version: 0.1.0}\nmodel:\n  entities:\n    - {id: bill, title: The bill, component: billing.invoice}\n";
    // Without a folder, as `lcl::compile` runs.
    let compilation = lcl::compile(source);
    let codes: Vec<&str> = compilation.diagnostics.iter().map(|d| d.code).collect();
    assert_eq!(
        codes,
        ["LCL-R045"],
        "the reference to its component is not reported again"
    );
    assert!(
        compilation.diagnostics[0]
            .message
            .contains("without its folder")
    );
    assert!(compilation.plan.is_none());
    // With the path of the file and not its text, as a browser that lists a folder.
    let listed = Listed(&["libraries/acme/billing/library.lcl"]);
    let compilation = lcl::compile_in(source, &listed);
    let codes: Vec<&str> = compilation.diagnostics.iter().map(|d| d.code).collect();
    assert_eq!(codes, ["LCL-R045"]);
    assert!(
        compilation.diagnostics[0]
            .message
            .contains("and not its text")
    );
}

#[test]
fn a_path_written_in_another_case_than_the_folder_is_refused() {
    let folder = Path::new(env!("CARGO_TARGET_TMPDIR")).join("own-library-case");
    let _ = std::fs::remove_dir_all(&folder);
    std::fs::create_dir_all(folder.join("libraries/Acme/billing")).unwrap();
    std::fs::write(
        folder.join("libraries/Acme/billing/library.lcl"),
        "lcl: 1.0\ndocument: {id: billing, title: Billing, version: 0.1.0}\ncomponents:\n  - {id: invoice, title: Invoice, states: [{name: draft}]}\n",
    )
    .unwrap();
    let source = "lcl: 1.0\ndocument: {id: own, title: Own, language: en}\nimports:\n  - {library: acme/billing, version: 0.1.0}\n";
    let codes: Vec<&str> = lcl::check_in(source, &Folder(folder.clone()))
        .iter()
        .map(|d| d.code)
        .collect();
    // A system blind to case finds the file and is told it is written otherwise; one that
    // tells case apart does not find it at all. Neither takes it.
    assert!(codes == ["LCL-R043"] || codes == ["LCL-R005"], "{codes:?}");
    if codes == ["LCL-R043"] {
        let message = &lcl::check_in(source, &Folder(folder))[0].message;
        assert!(
            message.contains("the folder writes `Acme` where the path says `acme`"),
            "{message}"
        );
    }
}

/// A page gives the WebAssembly module each asset set a document imports (decision record 42).
/// Until it does, the import says so once, and the names written after its alias are not
/// checked, so one missing set gives one error and not one for each asset placed.
#[test]
fn a_set_whose_drawings_have_not_arrived_is_reported_once_until_it_is_given() {
    let source = std::fs::read_to_string(
        Path::new(env!("CARGO_MANIFEST_DIR"))
            .join("../../tests/fixtures/valid/60-asset-on-a-canvas/document.lcl.xml"),
    )
    .expect("the fixture");
    assert!(lcl::check(&source).is_empty());
    let bundle = lcl::assets::bundle("lonely-chart/infrastructure").expect("compiled in natively");
    lcl::assets::hide_compiled(true);
    let missing = lcl::check(&source);
    let reported: Vec<_> = missing.iter().map(|diagnostic| diagnostic.code).collect();
    assert_eq!(reported, ["LCL-R063"], "{missing:?}");
    assert!(missing[0].message.contains("`lonely-chart/infrastructure`"));
    assert_eq!(
        &source[missing[0].span.start..missing[0].span.end],
        "lonely-chart/infrastructure"
    );
    assert_eq!(
        lcl::assets::missing(&source),
        ["lonely-chart/infrastructure"]
    );
    assert_eq!(
        lcl::assets::provide(&bundle),
        Ok("lonely-chart/infrastructure")
    );
    assert!(lcl::check(&source).is_empty());
    assert!(lcl::assets::missing(&source).is_empty());
    lcl::assets::hide_compiled(false);
}

/// A bundle is outside data: each way it can be wrong is refused in words, and nothing is kept.
#[test]
fn a_bundle_that_is_not_a_set_the_compiler_knows_is_refused() {
    let good: serde_json::Value =
        serde_json::from_str(&lcl::assets::bundle("lonely-chart/shapes").expect("compiled in"))
            .expect("JSON");
    let with = |key: &str, value: serde_json::Value| {
        let mut bundle = good.clone();
        bundle[key] = value;
        bundle.to_string()
    };
    lcl::assets::hide_compiled(true);
    let refusals = [
        ("[]".to_owned(), "is not in the form of a bundle"),
        (
            with("set", "lonely-chart/nothing".into()),
            "There is no asset set `lonely-chart/nothing`",
        ),
        (
            with("version", "9.9.9".into()),
            "the compiler knows it at version",
        ),
        (with("files", serde_json::json!({})), "is not in the set"),
        (
            with(
                "files",
                serde_json::json!({"cylinder.svg": "<svg><script/></svg>"}),
            ),
            "lonely-chart/shapes",
        ),
        (
            " ".repeat(lcl::assets::MAX_BUNDLE_BYTES + 1),
            "more than the",
        ),
    ];
    for (bundle, said) in refusals {
        let refused = lcl::assets::provide(&bundle).expect_err("refused");
        assert!(refused.contains(said), "{refused}");
        assert!(
            !lcl::assets::find("lonely-chart/shapes")
                .unwrap()
                .is_loaded()
        );
    }
    lcl::assets::hide_compiled(false);
}

/// A bundle carries the manifest in XML since decision record 45, without the attributes only
/// `make assets` reads; a bundle written before, whose manifest is YAML, is still read, and a
/// manifest of XML that breaks the format is refused in words.
#[test]
fn a_bundle_carries_its_manifest_in_xml_and_one_of_yaml_is_still_read() {
    let good: serde_json::Value =
        serde_json::from_str(&lcl::assets::bundle("lonely-chart/shapes").expect("compiled in"))
            .expect("JSON");
    let manifest = good["manifest"].as_str().expect("the text of the manifest");
    assert!(manifest.starts_with("<?xml"), "{manifest}");
    assert!(manifest.contains(lcl::assets::manifest::NAMESPACE));
    assert!(!manifest.contains("sha256=") && !manifest.contains("<!--"));
    let set = lcl::assets::find("lonely-chart/shapes").expect("an official set");
    let mut yaml =
        String::from("set: lonely-chart/shapes\nversion: 0.1.0\nlicense: CC0-1.0\nassets:\n");
    for asset in set.assets() {
        let _ = writeln!(
            yaml,
            "  - id: {}\n    file: {}.svg\n    title: {}\n    tags: [{}]",
            asset.id,
            asset.id,
            asset.title,
            asset.tags.join(", ")
        );
    }
    let expected: Vec<String> = set
        .assets()
        .iter()
        .map(|asset| format!("{asset:?}"))
        .collect();
    let with = |manifest: &str| {
        let mut bundle = good.clone();
        bundle["manifest"] = manifest.into();
        bundle.to_string()
    };
    lcl::assets::hide_compiled(true);
    let broken = manifest.replacen("<asset ", "<asset colour=\"red\" ", 1);
    let refused = lcl::assets::provide(&with(&broken)).expect_err("refused");
    assert!(refused.contains("`colour`"), "{refused}");
    assert!(!set.is_loaded());
    assert_eq!(
        lcl::assets::provide(&with(&yaml)),
        Ok("lonely-chart/shapes")
    );
    let read: Vec<String> = set
        .assets()
        .iter()
        .map(|asset| format!("{asset:?}"))
        .collect();
    assert_eq!(read, expected);
    lcl::assets::hide_compiled(false);
}
