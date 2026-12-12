//! The rehearsal of a studio's session, run on a document by the native answers and by the
//! tests: the same edits, the answers of each, and undo back to the first text.

use serde_json::{Value, json};

/// Edit `source` as a studio would, then undo every edit that applied. Gives the steps, each
/// with what was asked and the answer as JSON text, and the text at the end.
pub fn rehearse(source: &str, files: &[&str], texts: &[(&str, &str)]) -> (Vec<Value>, String) {
    let units = |text: &str| text.encode_utf16().count();
    let (mut editing, opened) = lcl_wasm::Editing::open_with(source, files, texts);
    let mut steps = vec![json!({ "kind": "open", "answer": opened })];
    let mut inverses: Vec<Value> = Vec::new();
    let mut apply = |editing: &mut lcl_wasm::Editing, steps: &mut Vec<Value>, input: Value| {
        let answer = editing.apply(&input.to_string());
        let parsed: Value = serde_json::from_str(&answer).expect("the answer is JSON");
        if !parsed["applied"].is_null() {
            // An undo is made of splices and puts back a text that was there, so it is sent
            // accepting a text that does not parse, as a studio sends it.
            inverses.push(json!({
                "acceptUnparsed": true,
                "operations": parsed["applied"]["inverse"]["operations"],
            }));
        }
        steps.push(json!({ "kind": "apply", "input": input.to_string(), "answer": answer }));
    };
    // A comment at the start, in the spelling of the document: after the declaration of XML,
    // which nothing may come before.
    let (at, comment) = if lcl::Syntax::of_text(source) == lcl::Syntax::Xml {
        let at = if source.starts_with("<?xml") {
            source.find('\n').map_or(0, |end| units(&source[..=end]))
        } else {
            0
        };
        (at, "<!-- Opened in the studio. -->\n")
    } else {
        (0, "# Opened in the studio.\n")
    };
    apply(
        &mut editing,
        &mut steps,
        json!({ "operations": [
            { "op": "splice", "start": at, "end": at, "text": comment }
        ]}),
    );
    apply(
        &mut editing,
        &mut steps,
        json!({ "operations": [
            { "op": "set", "path": "document/title", "value": { "text": "Edited in the studio: 🧅" } }
        ]}),
    );
    apply(
        &mut editing,
        &mut steps,
        json!({ "operations": [
            { "op": "add", "path": "model/entities", "value": { "source": "{id: added-in-the-studio, title: Added}" } }
        ]}),
    );
    steps.push(json!({ "kind": "locate", "path": "document/title", "answer": editing.locate("document/title") }));
    let at = editing
        .source()
        .find("Edited")
        .map_or(0, |byte| units(&editing.source()[..byte]));
    steps.push(json!({ "kind": "pathAt", "index": at, "answer": editing.path_at(at) }));
    let end = units(editing.source());
    apply(
        &mut editing,
        &mut steps,
        json!({ "acceptUnparsed": true, "operations": [
            { "op": "splice", "start": end, "end": end, "text": "half a ke" }
        ]}),
    );
    apply(
        &mut editing,
        &mut steps,
        json!({ "operations": [
            { "op": "rename", "from": "added-in-the-studio", "to": "renamed" }
        ]}),
    );
    while let Some(inverse) = inverses.pop() {
        let answer = editing.apply(&inverse.to_string());
        steps.push(json!({ "kind": "apply", "input": inverse.to_string(), "answer": answer }));
    }
    // What the inspector asks, after the undo, so the steps before keep their numbers.
    for path in ["document", "model/entities/#1", "views/#1/appearances/#1"] {
        steps.push(json!({ "kind": "describe", "path": path, "answer": editing.describe(path) }));
    }
    (steps, editing.source().to_owned())
}
