//! Runs the compiler on every fixture of `tests/fixtures` (design 3) and compares its
//! diagnostics with `expected.json`, for the passes of the pipeline that are built.

use std::fmt::Write as _;
use std::path::{Path, PathBuf};

use lcl::syntax::TokenKind;
use lcl::{Diagnostic, LineIndex, Span};
use serde_json::{Value, json};

fn fixtures() -> Vec<(String, PathBuf)> {
    let root = Path::new(env!("CARGO_MANIFEST_DIR")).join("../../tests/fixtures");
    let mut found = Vec::new();
    for group in ["valid", "invalid"] {
        for entry in std::fs::read_dir(root.join(group)).expect("the fixture folder exists") {
            let path = entry.expect("a readable entry").path();
            let name = format!("{group}/{}", path.file_name().unwrap().to_string_lossy());
            found.push((name, path));
        }
    }
    found.sort();
    assert_eq!(
        found.len(),
        96,
        "design 3 lists 30 fixtures, the imports added four, groups and pan six, the corrections of the language three, the scene's title one, automatic layout three, the didactic pass two, Mermaid views ten, libraries of the author's own four, evidence four, the corrections of milestone 4 one, generated layers five, assets four, product marks two, the states a component declares two, technology icons one, name badges two, the files of XML three, product logos two, expressions six, and the icons of the clouds one"
    );
    found
}

fn pass_of(code: &str) -> &'static str {
    match code.as_bytes().get(4) {
        Some(b'P') => "parse",
        Some(b'S') => "schema",
        Some(b'R') => "resolution",
        Some(b'V') => "semantic",
        Some(b'D') => "didactic",
        Some(b'L') => "lowering",
        _ => "unknown",
    }
}

fn span_json(source: &str, index: &LineIndex, span: Span) -> Value {
    let start = index.position(source, span.start);
    let end = index.position(source, span.end);
    json!({
        "start": {"line": start.line, "column": start.column},
        "end": {"line": end.line, "column": end.column},
        "text": span.text(source),
    })
}

fn diagnostic_json(source: &str, index: &LineIndex, diagnostic: &Diagnostic) -> Value {
    let mut value = json!({
        "code": diagnostic.code,
        "severity": diagnostic.severity.as_str(),
        "message": diagnostic.message,
        "span": span_json(source, index, diagnostic.span),
    });
    if !diagnostic.related.is_empty() {
        value["related"] = diagnostic
            .related
            .iter()
            .map(|related| json!({"message": related.message, "span": span_json(source, index, related.span)}))
            .collect();
    }
    if let Some(fix) = &diagnostic.fix {
        value["fix"] = json!({"replacement": fix});
    }
    value
}

#[test]
fn every_fixture_gives_its_expected_diagnostics() {
    let mut failures = String::new();
    for (name, path) in fixtures() {
        let source = std::fs::read_to_string(path.join("document.lcl")).unwrap();
        let expected: Value =
            serde_json::from_str(&std::fs::read_to_string(path.join("expected.json")).unwrap())
                .unwrap();
        let expected: Vec<Value> = expected["diagnostics"]
            .as_array()
            .unwrap()
            .iter()
            .filter(|item| lcl::PASSES.contains(&pass_of(item["code"].as_str().unwrap())))
            .cloned()
            .collect();
        let index = LineIndex::new(&source);
        let package = lcl::resolution::Folder(path.clone());
        let actual: Vec<Value> = lcl::check_in(&source, &package)
            .iter()
            .map(|d| diagnostic_json(&source, &index, d))
            .collect();
        if actual != expected {
            let _ = writeln!(
                failures,
                "{name}\n  expected: {}\n  actual:   {}",
                serde_json::to_string_pretty(&expected).unwrap(),
                serde_json::to_string_pretty(&actual).unwrap()
            );
        }
    }
    assert!(failures.is_empty(), "fixtures that differ:\n{failures}");
}

#[test]
fn every_fixture_is_written_back_byte_for_byte() {
    for (name, path) in fixtures() {
        let source = std::fs::read_to_string(path.join("document.lcl")).unwrap();
        let tree = lcl::parse(&source);
        assert_eq!(tree.to_text(), source, "{name}");
        let mut at = 0;
        for token in &tree.tokens {
            assert_eq!(
                token.span.start, at,
                "{name}: tokens leave a gap or overlap at byte {at}"
            );
            at = token.span.end;
        }
        assert_eq!(at, source.len(), "{name}");
        if name.starts_with("valid/") {
            let skipped: Vec<&str> = tree
                .tokens
                .iter()
                .filter(|token| token.kind == TokenKind::Skipped)
                .map(|token| token.span.text(&source))
                .collect();
            assert!(
                skipped.is_empty(),
                "{name}: the parser passed over {skipped:?}"
            );
        }
    }
}
