//! LCL in XML (decision record 39): the committed XSD is the one the schema gives, every
//! document reads the same in both spellings, the reader refuses what a safe reader of XML
//! refuses, and the compiler accepts exactly what the XSD accepts wherever the XSD can say
//! it.
//!
//! The checks against the XSD run `xmllint` (libxml2, MIT license) when it is installed, and
//! are skipped when it is not, unless `LCL_REQUIRE_XMLLINT` is set, as continuous integration
//! sets it. `LCL_WRITE_SCHEMA=1` writes the XSD of LCL and the XSD of an asset manifest again; `LCL_WRITE_FIXTURES=1` writes the
//! `expected.json` of the fixtures of XML, to be read before it is committed.

use std::fmt::Write as _;
use std::path::{Path, PathBuf};
use std::process::Command;

use lcl::resolution::Folder;
use lcl::syntax::{TokenKind, parse_as};
use lcl::transaction::{Operation, Transaction, Value, apply};
use lcl::{Diagnostic, LineIndex, Severity, Span, Syntax};
use serde_json::{Value as Json, json};

fn repository() -> PathBuf {
    Path::new(env!("CARGO_MANIFEST_DIR")).join("../..")
}

fn xsd_file() -> PathBuf {
    repository()
        .join("packages/contracts")
        .join(lcl::xml::SCHEMA_FILE)
}

/// The folders of a group of fixtures, sorted.
fn folders(group: &Path) -> Vec<PathBuf> {
    let mut found: Vec<PathBuf> = std::fs::read_dir(group)
        .expect("the folder of fixtures exists")
        .map(|entry| entry.expect("a readable entry").path())
        .filter(|path| path.is_dir())
        .collect();
    found.sort();
    found
}

fn name(folder: &Path) -> String {
    folder.file_name().unwrap().to_string_lossy().into_owned()
}

/// True when `xmllint` runs here. Without it the checks against the XSD are skipped, except
/// where `LCL_REQUIRE_XMLLINT` asks for them.
fn xmllint() -> bool {
    let found = Command::new("xmllint")
        .arg("--version")
        .output()
        .is_ok_and(|output| output.status.success());
    assert!(
        found || std::env::var_os("LCL_REQUIRE_XMLLINT").is_none(),
        "LCL_REQUIRE_XMLLINT is set and xmllint is not installed: install libxml2-utils"
    );
    found
}

/// What `xmllint` says of a text against the XSD: `Ok` when it validates, its messages when
/// it does not.
fn xsd_verdict(text: &str, label: &str) -> Result<(), String> {
    let folder = Path::new(env!("CARGO_TARGET_TMPDIR")).join("xml");
    std::fs::create_dir_all(&folder).unwrap();
    let file = folder.join(format!("{}.lcl.xml", label.replace('/', "-")));
    std::fs::write(&file, text).unwrap();
    let output = Command::new("xmllint")
        .args(["--noout", "--nonet", "--schema"])
        .arg(xsd_file())
        .arg(&file)
        .output()
        .expect("xmllint runs");
    if output.status.success() {
        Ok(())
    } else {
        Err(String::from_utf8_lossy(&output.stderr).into_owned())
    }
}

fn errors(diagnostics: &[Diagnostic]) -> Vec<&str> {
    let mut codes: Vec<&str> = diagnostics
        .iter()
        .filter(|diagnostic| diagnostic.severity == Severity::Error)
        .map(|diagnostic| diagnostic.code)
        .collect();
    codes.sort_unstable();
    codes.dedup();
    codes
}

#[test]
fn the_committed_xsd_is_the_one_the_schema_gives() {
    let generated = lcl::xml::xsd();
    if std::env::var_os("LCL_WRITE_SCHEMA").is_some() {
        std::fs::write(xsd_file(), &generated).expect("the XSD is written");
    }
    let committed = std::fs::read_to_string(xsd_file()).expect("the XSD is committed");
    assert!(
        committed == generated,
        "packages/contracts/{} differs from the schema of the compiler. Write it again with `LCL_WRITE_SCHEMA=1 cargo test -p lcl --test xml`.",
        lcl::xml::SCHEMA_FILE
    );
}

fn manifest_xsd_file() -> PathBuf {
    repository()
        .join("packages/contracts")
        .join(lcl::assets::manifest::SCHEMA_FILE)
}

/// The XSD of an asset manifest is generated from its definition in
/// `crates/lcl/src/assets/manifest.rs`, as the XSD of LCL from the schema (decision record 45).
#[test]
fn the_committed_xsd_of_a_manifest_is_the_one_its_definition_gives() {
    let generated = lcl::assets::manifest::xsd();
    if std::env::var_os("LCL_WRITE_SCHEMA").is_some() {
        std::fs::write(manifest_xsd_file(), &generated).expect("the XSD is written");
    }
    let committed = std::fs::read_to_string(manifest_xsd_file()).expect("the XSD is committed");
    assert!(
        committed == generated,
        "packages/contracts/{} differs from the definition of a manifest. Write it again with `LCL_WRITE_SCHEMA=1 cargo test -p lcl --test xml`.",
        lcl::assets::manifest::SCHEMA_FILE
    );
}

/// Every manifest of `libraries/assets/` is in XML, alone in its folder, and validates against
/// its XSD, as `make xml` checks it.
#[test]
fn every_asset_manifest_is_in_xml_and_validates() {
    let lint = xmllint();
    let root = repository().join("libraries/assets");
    let mut found = 0;
    for folder in folders(&root) {
        let label = format!("libraries/assets/{}", name(&folder));
        assert!(
            !folder.join(lcl::assets::manifest::YAML_FILE).exists(),
            "{label} holds a manifest.yaml: convert it with `uv run --with ruamel.yaml python tools/asset_manifest.py convert {label}`"
        );
        let file = folder.join(lcl::assets::manifest::FILE);
        assert!(file.is_file(), "{label} has no manifest.xml");
        found += 1;
        if !lint {
            continue;
        }
        let output = Command::new("xmllint")
            .args(["--noout", "--nonet", "--schema"])
            .arg(manifest_xsd_file())
            .arg(&file)
            .output()
            .expect("xmllint runs");
        assert!(
            output.status.success(),
            "{label}/manifest.xml does not validate against the XSD of a manifest: {}",
            String::from_utf8_lossy(&output.stderr)
        );
    }
    assert_eq!(found, lcl::assets::OFFICIAL.len());
}

#[test]
fn the_xsd_is_a_schema_xmllint_compiles() {
    if !xmllint() {
        return;
    }
    let minimal = format!(
        "<lcl xmlns=\"{}\" version=\"1.0\"><document id=\"x\" title=\"y\"/></lcl>\n",
        lcl::xml::NAMESPACE
    );
    xsd_verdict(&minimal, "minimal").expect("the XSD compiles and a minimal document validates");
}

/// The location of the XSD that a document of `folder` names: the file of the checkout,
/// relative to the folder, so that an editor finds it.
fn local_location(folder: &Path) -> String {
    let depth = folder
        .strip_prefix(repository())
        .expect("a folder of the repository")
        .components()
        .count();
    format!(
        "{}packages/contracts/{}",
        "../".repeat(depth),
        lcl::xml::SCHEMA_FILE
    )
}

/// Write a document of a fixture in the other spelling, with the files of its folder. XML
/// written from YAML names the XSD of the checkout, as the fixtures of XML do.
fn written_in(source: &str, from: Syntax, folder: &Path) -> Result<String, Vec<Diagnostic>> {
    let to = match from {
        Syntax::Yaml => Syntax::Xml,
        Syntax::Xml => Syntax::Yaml,
    };
    let written = lcl::convert::convert_in(source, from, to, Some(&Folder(folder.to_path_buf())))?;
    Ok(written.replace(lcl::xml::SCHEMA_LOCATION, &local_location(folder)))
}

/// The document of a fixture and its spelling: `document.lcl` for a fixture kept in YAML,
/// `document.lcl.xml` for every other.
fn document_of(folder: &Path) -> (String, Syntax) {
    match std::fs::read_to_string(folder.join("document.lcl")) {
        Ok(yaml) => (yaml, Syntax::Yaml),
        Err(_) => (
            std::fs::read_to_string(folder.join("document.lcl.xml")).expect("a document"),
            Syntax::Xml,
        ),
    }
}

/// Every valid fixture means the same in both spellings: its document, written in the other
/// spelling, reads into the same plan with the same diagnostics, and its XML written in YAML
/// and in XML again gives the same text. Its XML is in the canonical form, every byte of it in a token, and validates
/// against the XSD. Fixture 2, kept in YAML for its layout, holds its twin of XML,
/// `document.lcl.xml`, which is its YAML in XML, comments included.
#[test]
fn every_valid_fixture_means_the_same_in_both_spellings() {
    let lint = xmllint();
    let mut failures = String::new();
    let mut twins = 0;
    for folder in folders(&repository().join("tests/fixtures/valid")) {
        let label = name(&folder);
        let (source, syntax) = document_of(&folder);
        let package = Folder(folder.clone());
        let other = match written_in(&source, syntax, &folder) {
            Ok(other) => other,
            Err(errors) => {
                let _ = writeln!(failures, "{label}: not converted: {errors:?}");
                continue;
            }
        };
        let (yaml, xml) = match syntax {
            Syntax::Yaml => (source.clone(), other.clone()),
            Syntax::Xml => (other.clone(), source.clone()),
        };
        let from_yaml = lcl::compile_as(&yaml, Syntax::Yaml, &package);
        let from_xml = lcl::compile_as(&xml, Syntax::Xml, &package);
        if errors(&from_yaml.diagnostics) != errors(&from_xml.diagnostics) {
            let _ = writeln!(failures, "{label}: the diagnostics differ");
        }
        // The pointers of a plan into its source differ where YAML lists the actions of a
        // `together` under `actions` and XML holds them in the element itself.
        let plans = (
            from_yaml
                .plan
                .map(|plan| plan.to_json().replace("/together/actions/", "/together/")),
            from_xml.plan.map(|plan| plan.to_json()),
        );
        if plans.0 != plans.1 {
            let _ = writeln!(failures, "{label}: the plans differ");
        }
        if let (Syntax::Yaml, Ok(twin)) = (
            syntax,
            std::fs::read_to_string(folder.join("document.lcl.xml")),
        ) {
            if twin != xml {
                let _ = writeln!(
                    failures,
                    "{label}: its twin is not its YAML in XML; write it again with `lonely-chart convert --to xml`"
                );
            }
            twins += 1;
        }
        // The canonical XML, written in YAML and in XML again, is the same text.
        let again = written_in(&xml, Syntax::Xml, &folder)
            .and_then(|back| written_in(&back, Syntax::Yaml, &folder));
        if again.as_ref() != Ok(&xml) {
            let _ = writeln!(failures, "{label}: XML, YAML and XML again differ");
        }
        if lcl::xml::format(&xml).as_deref() != Ok(xml.as_str()) {
            let _ = writeln!(failures, "{label}: its XML is not in the canonical form");
        }
        let tree = parse_as(&xml, Syntax::Xml);
        assert_eq!(tree.to_text(), xml, "{label}");
        let mut at = 0;
        for token in &tree.tokens {
            assert_eq!(
                token.span.start, at,
                "{label}: the tokens leave a gap at {at}"
            );
            at = token.span.end;
            assert_ne!(token.kind, TokenKind::Skipped, "{label}");
        }
        assert_eq!(at, xml.len(), "{label}");
        if lint && let Err(message) = xsd_verdict(&xml, &label) {
            let _ = writeln!(failures, "{label}: the XSD refuses it: {message}");
        }
    }
    assert!(failures.is_empty(), "{failures}");
    assert_eq!(twins, 1, "fixture 02, kept in YAML, holds a twin of XML");
}

/// The golden presentations are written in XML. Each, written in YAML and read again, gives
/// the plan its XML gives, byte for byte, and is in the canonical form.
#[test]
fn every_golden_presentation_gives_the_same_plan_in_both_spellings() {
    let lint = xmllint();
    for folder in folders(&repository().join("examples/golden")) {
        let label = name(&folder);
        let xml = std::fs::read_to_string(folder.join("document.lcl.xml"))
            .expect("a golden presentation is written in XML");
        let package = Folder(folder.clone());
        let from_xml = lcl::compile_as(&xml, Syntax::Xml, &package);
        let plan = from_xml
            .plan
            .expect("a golden presentation compiles")
            .to_json();
        let yaml = lcl::convert::convert_in(&xml, Syntax::Xml, Syntax::Yaml, Some(&package))
            .expect("it is written in YAML");
        let back = lcl::convert::convert_in(&yaml, Syntax::Yaml, Syntax::Xml, Some(&package))
            .expect("and in XML again")
            // YAML has no place for the location of the XSD: the XML written from it names the
            // published one.
            .replace(
                lcl::xml::SCHEMA_LOCATION,
                "../../../packages/contracts/lcl-1.0.xsd",
            );
        let again = lcl::compile_as(&back, Syntax::Xml, &package)
            .plan
            .expect("it compiles");
        assert_eq!(
            again.to_json(),
            plan,
            "{label}: the plan of the XML written from YAML"
        );
        assert_eq!(back, xml, "{label}: the XML written from its YAML");
        assert_eq!(
            lcl::format::format_as(&xml, Syntax::Xml).as_deref(),
            Ok(xml.as_str()),
            "{label}: not in the canonical form"
        );
        if lint {
            xsd_verdict(&xml, &label).expect("a golden presentation validates");
        }
    }
}

/// What the `expected.json` of a fixture's folder says of the XSD: `"accepts"` or
/// `"refuses"`, or nothing for a fixture of YAML.
fn xsd_expected(folder: &Path) -> Option<String> {
    let text = std::fs::read_to_string(folder.join("expected.json")).ok()?;
    let expected: Json = serde_json::from_str(&text).ok()?;
    expected["xsd"].as_str().map(str::to_owned)
}

/// The compiler accepts exactly what the XSD accepts, where the XSD can say it. Each invalid
/// fixture in XML is refused by the XSD when its `expected.json` says `"xsd": "refuses"`, an
/// error the XSD says too, and accepted when it says `"accepts"`, an error only the compiler
/// sees: a reference, a file, a library, a layer, an expression or a rule of the story. It
/// means the same in YAML: written in YAML, it gives the same errors. Each invalid fixture
/// kept in YAML is one whose error has no writing in XML, which the converter refuses.
/// The one invalid fixture kept in YAML although its error has a writing in XML: its subject
/// is the fix of `LCL-S001`, the line `lcl: 1.0` before the first key.
const MISSING_VERSION: &str = "20-missing-version";

#[test]
fn the_compiler_and_the_xsd_agree_on_every_invalid_fixture() {
    let lint = xmllint();
    let mut failures = String::new();
    let mut refused = 0;
    for folder in folders(&repository().join("tests/fixtures/invalid")) {
        let label = name(&folder);
        let (source, syntax) = document_of(&folder);
        let package = Folder(folder.clone());
        if syntax == Syntax::Yaml {
            let written = written_in(&source, syntax, &folder);
            if label == MISSING_VERSION {
                // Kept in YAML for its fix, the line `lcl: 1.0`. Written in XML, the root
                // has no `version` and the error stays, in the words of XML and with no fix.
                match written {
                    Ok(xml) => {
                        let compiled = lcl::compile_as(&xml, Syntax::Xml, &package);
                        let codes = errors(&compiled.diagnostics);
                        if codes != ["LCL-S001"]
                            || !xml.contains("<lcl ")
                            || xml.contains("\n     version=")
                        {
                            let _ =
                                writeln!(failures, "{label}: in XML it gives {codes:?}:\n{xml}");
                        }
                    }
                    Err(errors) => {
                        let _ = writeln!(failures, "{label}: not written in XML: {errors:?}");
                    }
                }
            } else if written.is_ok() {
                let _ = writeln!(
                    failures,
                    "{label}: kept in YAML, and its error has a writing in XML: write it in XML with `lonely-chart convert --to xml`"
                );
            }
            continue;
        }
        let compiled = lcl::compile_as(&source, Syntax::Xml, &package);
        assert!(
            !errors(&compiled.diagnostics).is_empty(),
            "{label}: it gives no error"
        );
        match written_in(&source, Syntax::Xml, &folder) {
            Ok(yaml) => {
                let in_yaml = lcl::compile_as(&yaml, Syntax::Yaml, &package);
                if errors(&in_yaml.diagnostics) != errors(&compiled.diagnostics) {
                    let _ = writeln!(failures, "{label}: written in YAML, its errors differ");
                }
            }
            Err(errors) => {
                let _ = writeln!(failures, "{label}: not written in YAML: {errors:?}");
            }
        }
        let wanted = xsd_expected(&folder);
        if wanted.as_deref() == Some("refuses") {
            refused += 1;
        }
        if !lint {
            continue;
        }
        let said = if xsd_verdict(&source, &label).is_ok() {
            "accepts"
        } else {
            "refuses"
        };
        if wanted.as_deref() != Some(said) {
            let _ = writeln!(
                failures,
                "{label}: the XSD {said} it, and its `expected.json` says `\"xsd\": {wanted:?}`"
            );
        }
    }
    assert!(failures.is_empty(), "{failures}");
    assert_eq!(refused, 14, "the XSD says the error of 14 invalid fixtures");
}

fn span_json(source: &str, index: &LineIndex, span: Span) -> Json {
    let start = index.position(source, span.start);
    let end = index.position(source, span.end);
    json!({
        "start": {"line": start.line, "column": start.column},
        "end": {"line": end.line, "column": end.column},
        "text": span.text(source),
    })
}

fn diagnostic_json(source: &str, index: &LineIndex, diagnostic: &Diagnostic) -> Json {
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

/// The fixtures of XML, `tests/fixtures/xml/`: each document gives the diagnostics of its
/// `expected.json`, every byte is in a token, and the XSD gives the verdict `"xsd"` names.
#[test]
fn every_fixture_of_xml_gives_its_expected_diagnostics() {
    let lint = xmllint();
    let write = std::env::var_os("LCL_WRITE_FIXTURES").is_some();
    let mut failures = String::new();
    let root = repository().join("tests/fixtures/xml");
    let mut count = 0;
    for group in ["valid", "invalid"] {
        for folder in folders(&root.join(group)) {
            count += 1;
            let label = format!("{group}/{}", name(&folder));
            let source = std::fs::read_to_string(folder.join("document.lcl.xml")).unwrap();
            let index = LineIndex::new(&source);
            let package = Folder(folder.clone());
            let compiled = lcl::compile_as(&source, Syntax::Xml, &package);
            let actual: Vec<Json> = compiled
                .diagnostics
                .iter()
                .map(|diagnostic| diagnostic_json(&source, &index, diagnostic))
                .collect();
            let path = folder.join("expected.json");
            let expected: Json = std::fs::read_to_string(&path)
                .ok()
                .and_then(|text| serde_json::from_str(&text).ok())
                .unwrap_or_else(|| json!({"summary": "", "xsd": "refuses", "diagnostics": []}));
            if write {
                let mut written = expected.clone();
                written["diagnostics"] = Json::Array(actual.clone());
                let text = serde_json::to_string_pretty(&written).unwrap() + "\n";
                std::fs::write(&path, text).unwrap();
                continue;
            }
            if expected["diagnostics"].as_array() != Some(&actual) {
                let _ = writeln!(
                    failures,
                    "{label}\n  expected: {}\n  actual:   {}",
                    serde_json::to_string_pretty(&expected["diagnostics"]).unwrap(),
                    serde_json::to_string_pretty(&actual).unwrap()
                );
            }
            let has_error = !errors(&compiled.diagnostics).is_empty();
            assert_eq!(has_error, group == "invalid", "{label}");
            let tree = parse_as(&source, Syntax::Xml);
            let mut at = 0;
            for token in &tree.tokens {
                assert_eq!(
                    token.span.start, at,
                    "{label}: the tokens leave a gap at {at}"
                );
                at = token.span.end;
            }
            assert_eq!(at, source.len(), "{label}");
            if lint {
                let verdict = xsd_verdict(&source, &label);
                let wanted = expected["xsd"].as_str().unwrap_or("");
                let said = if verdict.is_ok() {
                    "accepts"
                } else {
                    "refuses"
                };
                if wanted != said {
                    let _ = writeln!(
                        failures,
                        "{label}: the XSD {said} it, and `xsd` says {wanted:?}"
                    );
                }
                // Where the XSD refuses, the compiler refuses.
                if verdict.is_err() && !has_error {
                    let _ = writeln!(
                        failures,
                        "{label}: the XSD refuses what the compiler accepts"
                    );
                }
            }
        }
    }
    assert!(count > 0, "tests/fixtures/xml holds fixtures");
    assert!(
        failures.is_empty(),
        "fixtures of XML that differ:\n{failures}"
    );
}

/// Every document of XML of the repository validates against the XSD, the fixtures that are
/// invalid on purpose apart: those of `tests/fixtures/xml/invalid/`, and those whose
/// `expected.json` says `"xsd": "refuses"`. Each names the XSD by a location that is a file
/// of the checkout, relative to it, so that an editor finds it, or the published one.
#[test]
fn every_document_of_xml_in_the_repository_validates() {
    if !xmllint() {
        return;
    }
    let root = repository();
    let mut pending = vec![root.clone()];
    let mut found = 0;
    while let Some(folder) = pending.pop() {
        for entry in std::fs::read_dir(&folder).unwrap() {
            let path = entry.unwrap().path();
            let file = path.file_name().unwrap().to_string_lossy().into_owned();
            if path.is_dir() {
                let skipped = file.starts_with('.')
                    || ["target", "node_modules", "dist", "site"].contains(&file.as_str())
                    || path.ends_with("tests/fixtures/xml/invalid");
                if !skipped {
                    pending.push(path);
                }
            } else if file.ends_with(".lcl.xml") {
                found += 1;
                let text = std::fs::read_to_string(&path).unwrap();
                let label = path
                    .strip_prefix(&root)
                    .unwrap()
                    .to_string_lossy()
                    .into_owned();
                if xsd_expected(&folder).as_deref() == Some("refuses") {
                    continue;
                }
                if let Err(message) = xsd_verdict(&text, &label) {
                    panic!("{label} does not validate against the XSD: {message}");
                }
            }
        }
    }
    assert!(found > 0, "the repository holds documents of XML");
}

// The reader is safe: it refuses what a safe reader of XML refuses, keeps the limits of the
// reader of YAML, and gives every diagnostic a place.

fn document(inner: &str) -> String {
    format!(
        "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<lcl xmlns=\"{}\" version=\"1.0\">\n  <document id=\"x\" title=\"y\"/>\n{inner}</lcl>\n",
        lcl::xml::NAMESPACE
    )
}

fn codes(source: &str) -> Vec<&'static str> {
    let tree = parse_as(source, Syntax::Xml);
    for diagnostic in &tree.diagnostics {
        let span = diagnostic.span;
        assert!(
            span.end <= source.len(),
            "{}: its span is past the end",
            diagnostic.code
        );
    }
    tree.diagnostics
        .iter()
        .map(|diagnostic| diagnostic.code)
        .collect()
}

#[test]
fn a_document_type_and_its_entities_are_refused_and_never_expanded() {
    let laughs = "<?xml version=\"1.0\"?>\n<!DOCTYPE lcl [\n  <!ENTITY a \"aaaaaaaaaa\">\n  <!ENTITY b \"&a;&a;&a;&a;&a;&a;&a;&a;&a;&a;\">\n]>\n<lcl version=\"1.0\"><document id=\"x\" title=\"&b;\"/></lcl>\n";
    let found = codes(laughs);
    assert!(found.contains(&"LCL-P019"), "{found:?}");
    assert!(found.contains(&"LCL-P020"), "{found:?}");
    let external = "<!DOCTYPE lcl SYSTEM \"file:///etc/passwd\">\n<lcl version=\"1.0\"/>\n";
    assert!(codes(external).contains(&"LCL-P019"));
    let tree = parse_as(laughs, Syntax::Xml);
    let title = tree
        .root
        .get("document")
        .and_then(|d| d.get("title"))
        .and_then(|t| t.scalar());
    assert_ne!(
        title.map(|t| t.value.len()),
        Some(100),
        "an entity was expanded"
    );
}

#[test]
fn a_processing_instruction_other_than_the_declaration_is_refused() {
    let source = document("  <?xml-stylesheet href=\"style.css\"?>\n");
    assert_eq!(codes(&source), ["LCL-P021"]);
    let late = format!(" {}", document(""));
    assert!(
        codes(&late).contains(&"LCL-P018"),
        "a declaration after the start is refused"
    );
}

#[test]
fn only_the_five_entities_and_numeric_references_are_read() {
    let source = document(
        "  <model><entities><entity id=\"a\" title=\"&lt;&amp;&gt;&quot;&apos;&#x41;&#66;\"/></entities></model>\n",
    );
    let tree = parse_as(&source, Syntax::Xml);
    assert!(tree.diagnostics.is_empty(), "{:?}", tree.diagnostics);
    let entity = &tree
        .root
        .get("model")
        .unwrap()
        .get("entities")
        .unwrap()
        .items()
        .unwrap()[0];
    assert_eq!(
        entity.get("title").unwrap().scalar().unwrap().value,
        "<&>\"'AB"
    );
    assert_eq!(
        codes(&document(
            "  <model><entities><entity id=\"a\" title=\"&nbsp;\"/></entities></model>\n"
        )),
        ["LCL-P020"]
    );
    assert!(
        codes(&document(
            "  <model><entities><entity id=\"a\" title=\"&#0;\"/></entities></model>\n"
        ))
        .contains(&"LCL-P018")
    );
}

#[test]
fn the_limits_of_the_reader_of_yaml_hold_for_xml() {
    // Depth: 65 elements inside each other.
    let deep = format!("{}{}", "<a>".repeat(70), "</a>".repeat(70));
    assert!(codes(&document(&format!("  <ext>{deep}</ext>\n"))).contains(&"LCL-P011"));
    // The element past the limit is passed over a character at a time: text of several bytes
    // inside it, found by the fuzzer, is no place to cut the file.
    let deep = format!("{}é{}", "<a>".repeat(70), "</a>".repeat(70));
    assert!(codes(&document(&format!("  <ext>{deep}</ext>\n"))).contains(&"LCL-P011"));
    // Size.
    let large = " ".repeat(lcl::syntax::MAX_FILE_BYTES + 1);
    assert!(codes(&large).contains(&"LCL-P012"));
    // The count of diagnostics: 300 refused references give 100, then `LCL-P017`.
    let many = format!(
        "  <model><entities><entity id=\"a\" title=\"{}\"/></entities></model>\n",
        "&nbsp;".repeat(300)
    );
    let diagnostics = lcl::check(&document(&many));
    assert_eq!(diagnostics.len(), 101);
    assert_eq!(diagnostics.last().unwrap().code, "LCL-P017");
}

#[test]
fn every_diagnostic_of_the_reader_has_a_place_in_the_text() {
    let broken = [
        "<lcl version=\"1.0\"><document id=\"x\"></lcl>",
        "<lcl xmlns=\"urn:other\" version=\"1.0\"/>",
        "<lcl version=\"1.0\" version=\"1.0\"/>",
        "<?xml version=\"1.1\"?><lcl/>",
        "<?xml version=\"1.0\" encoding=\"ISO-8859-1\"?><lcl/>",
        "<lcl><!-- a -- b --></lcl>",
        "<lcl>text</lcl>",
        "<lcl><![CDATA[x]]></lcl>",
        "<lcl a=\"<\"/>",
        "",
        "<",
    ];
    for source in broken {
        let tree = parse_as(source, Syntax::Xml);
        assert!(!tree.diagnostics.is_empty(), "{source:?} is refused");
        for diagnostic in &tree.diagnostics {
            assert!(
                diagnostic.span.end <= source.len(),
                "{source:?}: {}",
                diagnostic.code
            );
            assert!(
                source.is_empty()
                    || diagnostic.span.end > diagnostic.span.start
                    || diagnostic.span.start < source.len(),
                "{source:?}: {} has no place",
                diagnostic.code
            );
        }
        assert_eq!(tree.to_text(), source);
    }
}

// The formatter and the transactions keep a document of XML in XML.

#[test]
fn the_formatter_keeps_the_comments_of_xml() {
    let source = format!(
        "<lcl version='1.0' xmlns='{}'>\n<!-- The name. -->\n<document title='A' id='x'/>\n\n\n<!-- The model,\n     on two lines. -->\n<model><entities><entity id='a' title='A'><description>First.</description></entity></entities></model></lcl>",
        lcl::xml::NAMESPACE
    );
    let formatted = lcl::format::format(&source).expect("it formats");
    assert!(formatted.contains("  <!-- The name. -->\n  <document id=\"x\" title=\"A\"/>\n\n  <!-- The model,\n       on two lines. -->\n  <model>"), "{formatted}");
    assert!(formatted.contains("<description>First.</description>"));
    assert_eq!(
        lcl::format::format(&formatted).as_deref(),
        Ok(formatted.as_str())
    );
}

/// Found by the fuzzer on fixture 94 in XML: an element inside `<views>` whose name is no
/// kind of view is read as a view of that kind, and was written back with `kind` as an
/// attribute as well, which the next reading read twice, so each formatting added one more.
#[test]
fn a_view_of_a_kind_the_schema_does_not_know_formats_to_itself() {
    let source = format!(
        "<lcl xmlns=\"{}\" version=\"1.0\">\n  <document id=\"x\" title=\"y\"/>\n  <views>\n    <imports>\n      <import library=\"acme/billing\" version=\"0.2.0\"/>\n    </imports>\n  </views>\n</lcl>\n",
        lcl::xml::NAMESPACE
    );
    let once = lcl::format::format(&source).expect("it formats");
    assert!(once.contains("<imports>\n"), "{once}");
    assert!(!once.contains("kind="), "{once}");
    assert_eq!(lcl::format::format(&once).as_deref(), Ok(once.as_str()));
}

/// Found by the fuzzer on fixture 84 in XML: a view whose kind is no name, `<mermaXd>`, is
/// written `<view kind="mermaXd">`, which must read back as that kind and not as `view`.
#[test]
fn a_view_whose_kind_is_no_name_formats_to_itself() {
    let source = format!(
        "<lcl xmlns=\"{}\" version=\"1.0\">\n  <document id=\"x\" title=\"y\"/>\n  <views>\n    <mermaXd id=\"flow\" source=\"flow.mmd\"/>\n  </views>\n</lcl>\n",
        lcl::xml::NAMESPACE
    );
    let once = lcl::format::format(&source).expect("it formats");
    assert!(
        once.contains("<view kind=\"mermaXd\" id=\"flow\""),
        "{once}"
    );
    assert_eq!(lcl::format::format(&once).as_deref(), Ok(once.as_str()));
    let codes = |text: &str| {
        lcl::check(text)
            .into_iter()
            .map(|diagnostic| diagnostic.code)
            .collect::<Vec<_>>()
    };
    assert_eq!(codes(&once), codes(&source));
}

#[test]
fn a_transaction_on_xml_changes_only_what_it_names_and_its_inverse_is_exact() {
    let source =
        std::fs::read_to_string(repository().join("examples/golden/osi-model/document.lcl.xml"))
            .unwrap();
    let transaction = Transaction::new(vec![Operation::Set {
        path: "model/entities/physical/title".into(),
        value: Value::text("Physical layer"),
    }]);
    let applied = apply(&source, &transaction).expect("the transaction applies");
    assert!(
        applied.source.starts_with("<?xml"),
        "the document stays in XML"
    );
    assert!(
        applied
            .source
            .contains("<entity id=\"physical\" title=\"Physical layer\">")
    );
    assert_eq!(
        applied.splices,
        vec![Operation::Splice {
            start: source.find("title=\"Physical\"").unwrap() + "title=\"Physical".len(),
            end: source.find("title=\"Physical\"").unwrap() + "title=\"Physical".len(),
            text: " layer".into(),
        }]
    );
    assert!(applied.diagnostics.is_empty());
    let undone = apply(&applied.source, &applied.inverse).expect("the inverse applies");
    assert_eq!(undone.source, source);
}
