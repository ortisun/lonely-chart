//! A studio's session on every fixture and golden presentation: edits by splice and by path,
//! a text that does not parse, a refusal while it does not, and undo back to the first byte
//! (design 10, contract 1 and verification 2).

use std::path::{Path, PathBuf};

#[path = "../examples/shared/rehearsal.rs"]
mod rehearsal;

fn documents() -> Vec<PathBuf> {
    let root = Path::new(env!("CARGO_MANIFEST_DIR")).join("../..");
    let mut paths: Vec<PathBuf> = ["valid", "invalid"]
        .iter()
        .flat_map(|kind| {
            std::fs::read_dir(root.join("tests/fixtures").join(kind)).expect("fixtures")
        })
        // Both spellings: the fixtures in XML, those kept in YAML, and fixture 2 in both.
        .flat_map(|entry| {
            let folder = entry.expect("an entry").path();
            [folder.join("document.lcl"), folder.join("document.lcl.xml")]
        })
        .chain(
            std::fs::read_dir(root.join("examples/golden"))
                .expect("golden presentations")
                .map(|entry| entry.expect("an entry").path().join("document.lcl.xml")),
        )
        .filter(|path| path.is_file())
        .collect();
    paths.sort();
    paths
}

#[test]
fn every_edit_undone_gives_back_the_first_bytes() {
    let documents = documents();
    assert!(
        documents.len() >= 49,
        "fixtures and golden presentations: {}",
        documents.len()
    );
    for path in documents {
        let source = std::fs::read_to_string(&path).expect("UTF-8 text");
        let (steps, end) = rehearsal::rehearse(&source, &[], &[]);
        assert_eq!(end, source, "{}", path.display());
        assert!(steps.len() >= 8, "{}", path.display());
    }
}

#[test]
fn a_valid_document_takes_every_edit_and_refuses_a_path_while_it_does_not_parse() {
    let source = std::fs::read_to_string(
        Path::new(env!("CARGO_MANIFEST_DIR"))
            .join("../../examples/golden/osi-model/document.lcl.xml"),
    )
    .expect("the OSI Model");
    let (steps, _) = rehearsal::rehearse(&source, &[], &[]);
    let answer = |at: usize| -> serde_json::Value {
        serde_json::from_str(steps[at]["answer"].as_str().expect("an answer")).expect("JSON")
    };
    for at in 1..=3 {
        assert!(
            answer(at)["applied"].is_object(),
            "step {at}: {}",
            answer(at)
        );
    }
    // The title is a document change; the entity, a model change.
    assert_eq!(answer(2)["applied"]["patch"][0]["change"], "document");
    assert_eq!(answer(3)["applied"]["patch"][0]["change"], "model");
    assert_eq!(answer(4)["start"]["line"], 7);
    assert_eq!(answer(5)["path"], "document/title");
    // Half a key: accepted, with diagnostics and no patch.
    let typing = answer(6);
    assert!(typing["applied"]["patch"].is_null());
    assert_eq!(typing["applied"]["diagnostics"][0]["severity"], "error");
    // A rename while the text does not parse is refused, and says why.
    let rename = answer(7);
    assert!(rename["applied"].is_null());
    assert!(
        rename["refused"]["message"]
            .as_str()
            .unwrap_or_default()
            .contains("does not parse")
    );
}
