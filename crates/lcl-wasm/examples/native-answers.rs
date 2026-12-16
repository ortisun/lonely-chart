//! The native answers of the compiler, to compare with the WebAssembly module's: for each
//! document given, the answer of `compile_in` with the folder of the document, as the command
//! line compiles it, of `format`, and of the rehearsal of a studio's session. Prints one JSON
//! object, from each path to its answers, each the JSON text the module would give.
//!
//! `cargo run -q -p lcl-wasm --example native-answers -- <document.lcl>...`

use std::path::Path;

#[path = "shared/rehearsal.rs"]
mod rehearsal;

fn main() {
    let mut answers = serde_json::Map::new();
    for argument in std::env::args().skip(1) {
        let file = Path::new(&argument);
        let source = std::fs::read_to_string(file).expect("the document is UTF-8 text");
        let folder = file.parent().unwrap_or(Path::new(".")).to_path_buf();
        let formatted = lcl_wasm::format(&source);
        let files = files_under(&folder);
        let listed: Vec<&str> = files.iter().map(String::as_str).collect();
        // A studio gives the texts of the files the compilation reads, the Mermaid files, the
        // drawings and the libraries of the author's own, and leaves out a file it cannot
        // decode as UTF-8, as a page that reads it into a string must.
        let texts: Vec<(String, String)> = files
            .iter()
            .filter(|file| {
                std::path::Path::new(file)
                    .extension()
                    .is_some_and(|extension| {
                        extension.eq_ignore_ascii_case("mmd")
                            || extension.eq_ignore_ascii_case("drawio")
                            || extension.eq_ignore_ascii_case("excalidraw")
                            || extension.eq_ignore_ascii_case("bpmn")
                            || extension.eq_ignore_ascii_case("bpmn2")
                    })
                    || file.to_ascii_lowercase().ends_with(".bpmn20.xml")
                    || lcl::library::name_at(file)
                        .is_some_and(|name| lcl::library::paths_of(&name).contains(*file))
            })
            .filter_map(|file| {
                Some((
                    file.clone(),
                    std::fs::read_to_string(folder.join(file)).ok()?,
                ))
            })
            .collect();
        let given: Vec<(&str, &str)> = texts
            .iter()
            .map(|(p, t)| (p.as_str(), t.as_str()))
            .collect();
        let compiled = lcl_wasm::compile_with(&source, &listed, &given);
        let (session, _) = rehearsal::rehearse(&source, &listed, &given);
        answers.insert(
            argument,
            serde_json::json!({ "compile": compiled, "format": formatted, "session": session }),
        );
    }
    println!(
        "{}",
        serde_json::to_string(&answers).expect("the answers are JSON")
    );
}

/// The paths of the files under a folder, relative to it, as the tests list them for the
/// module.
fn files_under(folder: &Path) -> Vec<String> {
    let mut files = Vec::new();
    let mut folders = vec![folder.to_path_buf()];
    while let Some(next) = folders.pop() {
        let Ok(entries) = std::fs::read_dir(&next) else {
            continue;
        };
        for entry in entries.flatten() {
            let path = entry.path();
            match entry.file_type() {
                Ok(kind) if kind.is_dir() => folders.push(path),
                Ok(kind) if kind.is_file() => {
                    let relative = path.strip_prefix(folder).unwrap_or(&path);
                    files.push(relative.to_string_lossy().replace('\\', "/"));
                }
                _ => {}
            }
        }
    }
    files.sort();
    files
}
