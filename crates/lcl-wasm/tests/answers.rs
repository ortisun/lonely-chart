//! The answers of the compiler on the fixtures of the language: JSON, a plan only without an
//! error, and places that a JavaScript string and an editor can use.

use std::path::{Path, PathBuf};

use serde_json::Value;

/// Each fixture's source and its answer, compiled with its folder as the command line does.
fn answers() -> Vec<(PathBuf, String, Value)> {
    let fixtures = Path::new(env!("CARGO_MANIFEST_DIR")).join("../../tests/fixtures");
    let mut answers = Vec::new();
    for kind in ["valid", "invalid"] {
        for entry in std::fs::read_dir(fixtures.join(kind)).expect("the fixtures are listed") {
            let folder = entry.expect("an entry is read").path();
            // A fixture's document is in XML, or in YAML for the fixtures kept in YAML.
            let Ok(source) = std::fs::read_to_string(folder.join("document.lcl"))
                .or_else(|_| std::fs::read_to_string(folder.join("document.lcl.xml")))
            else {
                continue;
            };
            let answer = lcl_wasm::compile_in(&source, &lcl::resolution::Folder(folder.clone()));
            let value = serde_json::from_str(&answer).expect("the answer is JSON");
            answers.push((folder, source, value));
        }
    }
    answers
}

#[test]
fn every_fixture_gets_a_plan_only_without_an_error() {
    let answers = answers();
    assert_eq!(answers.len(), 110);
    for (folder, _, value) in answers {
        let errors = value["diagnostics"]
            .as_array()
            .expect("a list of diagnostics")
            .iter()
            .filter(|diagnostic| diagnostic["severity"] == "error")
            .count();
        let invalid = folder
            .parent()
            .is_some_and(|kind| kind.ends_with("invalid"));
        assert_eq!(value["plan"].is_null(), errors > 0, "{}", folder.display());
        assert_eq!(invalid, errors > 0, "{}", folder.display());
    }
}

#[test]
fn every_place_counts_bytes_units_of_utf16_lines_and_characters() {
    let mut places = 0;
    for (folder, source, value) in answers() {
        let index = lcl::LineIndex::new(&source);
        for diagnostic in value["diagnostics"]
            .as_array()
            .expect("a list of diagnostics")
        {
            let related = diagnostic["related"].as_array().expect("a list").iter();
            let ends = std::iter::once(diagnostic)
                .chain(related)
                .flat_map(|item| [&item["start"], &item["end"]]);
            for place in ends {
                let offset = usize::try_from(place["offset"].as_u64().expect("an offset"))
                    .expect("an offset fits");
                let position = index.position(&source, offset);
                assert_eq!(
                    place["index"].as_u64(),
                    u64::try_from(source[..offset].encode_utf16().count()).ok(),
                    "{}",
                    folder.display()
                );
                assert_eq!(place["line"].as_u64(), u64::try_from(position.line).ok());
                assert_eq!(
                    place["column"].as_u64(),
                    u64::try_from(position.column).ok()
                );
                places += 1;
            }
        }
    }
    assert!(places >= 36, "the invalid fixtures have places: {places}");
}
