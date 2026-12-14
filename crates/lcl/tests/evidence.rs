//! Evidence in a document (decision record 32): the keys of each kind, the plan's records,
//! a compiler that never opens a repository, and the captures of the running application
//! (decision record 48).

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

    // A picture of the application is of the kind `capture`, not `screenshot`.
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

/// A package that holds the files it lists.
struct Listed(&'static [&'static str]);

impl lcl::resolution::Package for Listed {
    fn contains(&self, path: &str) -> bool {
        self.0.contains(&path)
    }
}

/// A document whose entity `pay` cites one capture, written with `record`.
fn captured(record: &str) -> String {
    format!(
        "{HEAD}  - {{id: seen, kind: capture, repository: platform, path: src/page.ts, {record}}}\nmodel:\n  entities:\n    - {{id: pay, evidence: [seen]}}\n"
    )
}

#[test]
fn a_capture_carries_its_picture_page_element_and_requests_into_the_plan() {
    let source = captured(
        "claim: observed, image: captures/checkout.png, route: GET /, selector: '[data-test=\"pay\"]', region: [96, 412, 832, 82.4], requests: [POST /payments, 'POST /payments/{id}/authorize']",
    );
    let compilation = lcl::compile_in(&source, &Listed(&["captures/checkout.png"]));
    assert!(
        compilation.diagnostics.is_empty(),
        "{:?}",
        compilation.diagnostics
    );
    let plan = compilation.plan.expect("a plan");
    let record = &plan.evidence[0];
    assert_eq!(record.kind, lcl::lowering::EvidenceKind::Capture);
    assert_eq!(record.claim, lcl::lowering::Claim::Observed);
    assert_eq!(record.image.as_deref(), Some("captures/checkout.png"));
    assert_eq!(record.route.as_deref(), Some("GET /"));
    assert_eq!(record.selector.as_deref(), Some("[data-test=\"pay\"]"));
    assert_eq!(record.region, Some([96, 412, 832, 82]), "pixels are whole");
    assert_eq!(
        record.requests.as_deref(),
        Some(
            &[
                "POST /payments".to_owned(),
                "POST /payments/{id}/authorize".to_owned()
            ][..]
        )
    );
    let json = plan.to_json();
    assert!(json.contains("\"kind\":\"capture\"") || json.contains("\"kind\": \"capture\""));
}

#[test]
fn a_capture_needs_its_picture_and_page_and_backs_only_what_was_seen() {
    let package = Listed(&["captures/checkout.png"]);
    let found = |record: &str| -> Vec<(&'static str, String)> {
        lcl::check_in(&captured(record), &package)
            .into_iter()
            .map(|diagnostic| (diagnostic.code, diagnostic.message))
            .collect()
    };

    let missing = found("claim: observed, route: GET /");
    assert_eq!(missing.len(), 1, "{missing:?}");
    assert_eq!(missing[0].0, "LCL-S005");
    assert_eq!(
        missing[0].1,
        "`image` is missing, and all evidence of the kind `capture` needs it."
    );
    assert_eq!(
        found("claim: observed, image: captures/checkout.png")[0].0,
        "LCL-S005"
    );

    // A capture that sent nothing names no request, rather than an empty list.
    let empty = found("claim: observed, image: captures/checkout.png, route: GET /, requests: []");
    assert_eq!(
        empty,
        [("LCL-S006", "`requests` takes operations in the order they were sent, as a list such as `[POST /payments, POST /payments/{id}/capture]`, and this list is empty.".to_owned())]
    );

    // A capture shows what the application did, not what its source says.
    let strong = found("claim: source-backed, image: captures/checkout.png, route: GET /");
    assert_eq!(strong.len(), 1, "{strong:?}");
    assert_eq!(strong[0].0, "LCL-V016");
    for class in ["observed", "inferred", "unverified"] {
        let record = format!("claim: {class}, image: captures/checkout.png, route: GET /");
        assert!(found(&record).is_empty(), "{class}: {:?}", found(&record));
    }

    // Only a capture shows a claim as observed.
    let test = format!(
        "{HEAD}  - {{id: t, kind: test, claim: observed, repository: platform, path: test/a.test.ts, test: [a]}}\n"
    );
    let found_test = codes(&test);
    let wrong = found_test
        .iter()
        .find(|(code, _)| *code == "LCL-V016")
        .expect("the class does not fit");
    assert!(
        wrong
            .1
            .contains("Only a capture of the running application shows a claim as observed."),
        "{}",
        wrong.1
    );

    // Each request is an operation.
    let request = found(
        "claim: observed, image: captures/checkout.png, route: GET /, requests: [POST payments]",
    );
    assert_eq!(request[0].0, "LCL-S033", "{request:?}");

    // The picture is a file of the story's folder, as the source of a view.
    let outside = found("claim: observed, image: ../checkout.png, route: GET /");
    assert_eq!(outside[0].0, "LCL-R003", "{outside:?}");
    let absent = found("claim: observed, image: captures/other.png, route: GET /");
    assert_eq!(absent[0].0, "LCL-R004", "{absent:?}");
}

#[test]
fn the_requests_of_a_capture_are_one_element_each_in_xml() {
    let source = captured(
        "claim: observed, image: captures/checkout.png, route: GET /, region: [1, 2, 3, 4], requests: [POST /payments, 'POST /payments/{id}/capture']",
    );
    let xml =
        lcl::convert::convert(&source, lcl::Syntax::Yaml, lcl::Syntax::Xml).expect("it converts");
    assert!(
        xml.contains("<requests>\n        <operation>POST /payments</operation>\n        <operation>POST /payments/{id}/capture</operation>\n      </requests>"),
        "{xml}"
    );
    assert!(xml.contains(r#"region="1, 2, 3, 4""#), "{xml}");
    let package = Listed(&["captures/checkout.png"]);
    let from_yaml = lcl::compile_in(&source, &package).plan.expect("a plan");
    let from_xml = lcl::compile_in(&xml, &package).plan.expect("a plan");
    assert_eq!(from_yaml.evidence, from_xml.evidence);
}
