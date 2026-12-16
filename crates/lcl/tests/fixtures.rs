//! Runs the compiler on every fixture of `tests/fixtures` (design 3) and compares its
//! diagnostics with `expected.json`, for the passes of the pipeline that are built.
//!
//! A fixture's document is `document.lcl.xml`, in XML, or `document.lcl` for the fixtures
//! kept in YAML (decision record 43, `tests/fixtures/README.md`). `LCL_WRITE_FIXTURES=1`
//! writes the diagnostics of every `expected.json` again, to be read before it is committed.

use std::fmt::Write as _;
use std::path::{Path, PathBuf};

use lcl::syntax::{TokenKind, parse_as};
use lcl::{Diagnostic, LineIndex, Span, Syntax};
use serde_json::{Value, json};

/// The document of a fixture: `document.lcl` when the fixture is kept in YAML, which wins
/// over the twin of XML beside it, and `document.lcl.xml` otherwise.
fn document_of(folder: &Path) -> PathBuf {
    let yaml = folder.join("document.lcl");
    if yaml.is_file() {
        yaml
    } else {
        folder.join("document.lcl.xml")
    }
}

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
        129,
        "design 3 lists 30 fixtures, the imports added four, groups and pan six, the corrections of the language three, the scene's title one, automatic layout three, the didactic pass two, Mermaid views ten, libraries of the author's own four, evidence four, the corrections of milestone 4 one, generated layers five, assets four, product marks two, the states a component declares two, technology icons one, name badges two, the files of XML three, product logos two, expressions six, the icons of the clouds one, Draw.io views six, Excalidraw views four, BPMN views four, hooks three, image hooks two, drill-downs one, the line and ends of a connector one, the capture of a page one, where the words of a box stand one, the style of a box one, the diamond and a line drawn by hand two, the bends of a connector two, the opacity and the edges of an appearance two, containers two, and the drawn look of an appearance one"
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

/// The order in which `expected.json` writes the keys of an object, the order of design 3:
/// a reader meets the summary first, and in a diagnostic its code before its place.
const KEY_ORDER: &[&str] = &[
    "summary",
    "xsd",
    "diagnostics",
    "code",
    "severity",
    "message",
    "span",
    "start",
    "end",
    "line",
    "column",
    "text",
    "related",
    "fix",
    "replacement",
];

/// Write a value as `serde_json::to_string_pretty` does, with the keys in [`KEY_ORDER`].
fn ordered(value: &Value, depth: usize, out: &mut String) {
    let pad = "  ".repeat(depth + 1);
    match value {
        Value::Object(map) => {
            let mut keys: Vec<&String> = map.keys().collect();
            keys.sort_by_key(|key| {
                (
                    KEY_ORDER
                        .iter()
                        .position(|known| known == key)
                        .unwrap_or(usize::MAX),
                    (*key).clone(),
                )
            });
            if keys.is_empty() {
                out.push_str("{}");
                return;
            }
            out.push_str("{\n");
            for (at, key) in keys.iter().enumerate() {
                let _ = write!(out, "{pad}{}: ", Value::String((*key).clone()));
                ordered(&map[*key], depth + 1, out);
                out.push_str(if at + 1 < keys.len() { ",\n" } else { "\n" });
            }
            let _ = write!(out, "{}}}", "  ".repeat(depth));
        }
        Value::Array(items) if !items.is_empty() => {
            out.push_str("[\n");
            for (at, item) in items.iter().enumerate() {
                out.push_str(&pad);
                ordered(item, depth + 1, out);
                out.push_str(if at + 1 < items.len() { ",\n" } else { "\n" });
            }
            let _ = write!(out, "{}]", "  ".repeat(depth));
        }
        scalar => out.push_str(&scalar.to_string()),
    }
}

#[test]
fn every_fixture_gives_its_expected_diagnostics() {
    let write = std::env::var_os("LCL_WRITE_FIXTURES").is_some();
    let mut failures = String::new();
    for (name, path) in fixtures() {
        let file = document_of(&path);
        let source = std::fs::read_to_string(&file).unwrap();
        let syntax = Syntax::of_path(&file).expect("a document of LCL");
        let written: Value =
            serde_json::from_str(&std::fs::read_to_string(path.join("expected.json")).unwrap())
                .unwrap();
        let expected: Vec<Value> = written["diagnostics"]
            .as_array()
            .unwrap()
            .iter()
            .filter(|item| lcl::PASSES.contains(&pass_of(item["code"].as_str().unwrap())))
            .cloned()
            .collect();
        let index = LineIndex::new(&source);
        let package = lcl::resolution::Folder(path.clone());
        let actual: Vec<Value> = lcl::compile_as(&source, syntax, &package)
            .diagnostics
            .iter()
            .map(|d| diagnostic_json(&source, &index, d))
            .collect();
        if write {
            let mut written = written.clone();
            written["diagnostics"] = Value::Array(actual);
            let mut text = String::new();
            ordered(&written, 0, &mut text);
            text.push('\n');
            std::fs::write(path.join("expected.json"), text).unwrap();
            continue;
        }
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
        let file = document_of(&path);
        let source = std::fs::read_to_string(&file).unwrap();
        let tree = parse_as(&source, Syntax::of_path(&file).expect("a document of LCL"));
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

/// The fixtures kept in YAML, the second spelling (decision record 43): fixture 2, whose
/// subject is the layout a person gives a file of YAML, which the formatter of YAML and the
/// editor of the studio read; fixture 7, whose subject is the rule of decision record 3 that
/// a scalar of YAML takes its type from its field and never from its spelling; and the
/// invalid fixtures whose error has no writing in XML: an
/// anchor, a tag, several documents, a key twice, a tab, a text over two lines without a
/// block, the depth of a YAML collection, a missing `lcl:` line, a `#` read as a comment, a
/// marker before the document and a comma that splits an expression. Every other fixture is
/// in XML, and the test `xml` writes each in YAML to check that it means the same.
const KEPT_IN_YAML: &[&str] = &[
    "invalid/13-anchor-and-alias",
    "invalid/14-tag",
    "invalid/15-several-documents",
    "invalid/16-duplicate-key",
    "invalid/17-tab-indentation",
    "invalid/18-multiline-plain-scalar",
    "invalid/19-depth-limit",
    "invalid/20-missing-version",
    "invalid/25-color-read-as-comment",
    "invalid/41-marker-before-the-document",
    "invalid/43-expression-split-by-a-comma",
    "valid/02-comments-and-layout",
    "valid/07-scalars-typed-by-schema",
];

#[test]
fn every_fixture_is_in_xml_but_the_ones_kept_in_yaml() {
    let mut in_yaml = Vec::new();
    for (name, path) in fixtures() {
        let yaml = path.join("document.lcl").is_file();
        let xml = path.join("document.lcl.xml").is_file();
        assert!(yaml || xml, "{name} has no document");
        if yaml {
            in_yaml.push(name.clone());
        }
        // Only fixture 2 holds both: its YAML and its twin of XML.
        assert!(
            !(yaml && xml) || name == "valid/02-comments-and-layout",
            "{name} holds a document in both spellings: keep one"
        );
    }
    assert_eq!(
        in_yaml, KEPT_IN_YAML,
        "the fixtures kept in YAML are the set of tests/fixtures/README.md"
    );
}
