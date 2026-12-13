//! Evidence in a document (decision record 32): the keys of each kind, the plan's records,
//! and a compiler that never opens a repository.

use std::path::Path;

/// The document of a fixture, written in XML.
fn fixture(name: &str) -> String {
    std::fs::read_to_string(
        Path::new(env!("CARGO_MANIFEST_DIR"))
            .join(format!("../../tests/fixtures/{name}/document.lcl.xml")),
    )
    .expect("the fixture reads")
}

fn codes(source: &str) -> Vec<(&'static str, String)> {
    lcl::check(source)
        .into_iter()
        .map(|diagnostic| (diagnostic.code, diagnostic.message))
        .collect()
}

const HEAD: &str = "lcl: 1.0\ndocument: {id: kinds, title: Kinds}\nrepositories:\n  - {id: platform, revision: 076d833c88aebe2da6ed245dddd7b36daf2badcd}\nevidence:\n";

#[test]
fn each_kind_of_evidence_has_its_own_keys() {
    // A source names its symbol.
    let found = codes(&format!(
        "{HEAD}  - {{id: a, kind: source, claim: source-backed, repository: platform, path: src/a.ts}}\n"
    ));
    assert_eq!(found.len(), 1, "{found:?}");
    assert_eq!(found[0].0, "LCL-S005");
    assert_eq!(
        found[0].1,
        "`symbol` is missing, and all evidence of the kind `source` needs it."
    );

    // A test is named by `test`, and has no `operation`.
    let found = codes(&format!(
        "{HEAD}  - {{id: a, kind: test, claim: unverified, repository: platform, path: test/a.test.ts, test: [a test], operation: GET /a}}\n"
    ));
    assert_eq!(found.len(), 1, "{found:?}");
    assert_eq!(found[0].0, "LCL-S004");
    assert!(
        found[0]
            .1
            .starts_with("Evidence of the kind `test` has no key `operation`."),
        "{}",
        found[0].1
    );

    // There is no kind `screenshot` yet: `capture` enters with `explore`.
    let found = codes(&format!(
        "{HEAD}  - {{id: a, kind: screenshot, claim: unverified, repository: platform, path: src/page.ts}}\n"
    ));
    assert_eq!(found[0].0, "LCL-S006");

    // A test names at least one name.
    let found = codes(&format!(
        "{HEAD}  - {{id: a, kind: test, claim: unverified, repository: platform, path: test/a.test.ts, test: []}}\n"
    ));
    assert_eq!(found[0].0, "LCL-S006");

    // `stale` is a key, not a class.
    let found = codes(&format!(
        "{HEAD}  - {{id: a, kind: document, claim: stale, repository: platform, path: README.md}}\n"
    ));
    assert_eq!(found[0].0, "LCL-S006");
}

#[test]
fn the_plan_carries_every_record_as_written() {
    let compilation = lcl::compile(&fixture("valid/96-evidence"));
    assert!(
        compilation.diagnostics.is_empty(),
        "{:?}",
        compilation.diagnostics
    );
    let plan = compilation.plan.expect("a plan");
    assert_eq!(plan.repositories.len(), 1);
    assert_eq!(
        plan.repositories[0].root.as_deref(),
        Some("examples/repositories/payment-platform")
    );
    let ids: Vec<&str> = plan
        .evidence
        .iter()
        .map(|record| record.id.as_str())
        .collect();
    assert_eq!(
        ids,
        [
            "capture-source",
            "capture-operation",
            "capture-test",
            "authorize-source",
            "life-of-a-payment"
        ]
    );
    assert_eq!(plan.evidence[0].lines, Some([58, 65]));
    assert_eq!(
        plan.evidence[2].test.as_deref(),
        Some(&["a captured payment cannot be captured again".to_owned()][..])
    );
    let capture = plan
        .model
        .entities
        .iter()
        .find(|entity| entity.id == "capture")
        .unwrap();
    assert_eq!(
        capture.evidence,
        ["capture-source", "capture-operation", "capture-test"]
    );
    assert_eq!(plan.model.relations[0].evidence, ["life-of-a-payment"]);
    let json = plan.to_json();
    assert!(
        json.contains("\"claim\":\"source-backed\"")
            || json.contains("\"claim\": \"source-backed\""),
        "classes are written in kebab case"
    );
}

#[test]
fn the_compiler_never_opens_a_repository() {
    // The folder of the fixture holds no repository, and its paths name files that do not
    // exist there: with the package of the folder, as the command line compiles, there is
    // still no diagnostic, since a path of evidence is not a path of the story's folder.
    let folder =
        Path::new(env!("CARGO_MANIFEST_DIR")).join("../../tests/fixtures/valid/96-evidence");
    assert!(!folder.join("src/payments.ts").exists());
    let diagnostics = lcl::check_in(
        &fixture("valid/96-evidence"),
        &lcl::resolution::Folder(folder),
    );
    assert!(diagnostics.is_empty(), "{diagnostics:?}");
}

#[test]
fn a_story_without_evidence_has_empty_lists() {
    let plan = lcl::compile(
        "lcl: 1.0\ndocument: {id: bare, title: Bare}\nmodel:\n  entities:\n    - {id: a}\n",
    )
    .plan
    .expect("a plan");
    assert!(plan.repositories.is_empty() && plan.evidence.is_empty());
    assert!(plan.model.entities[0].evidence.is_empty());
}
