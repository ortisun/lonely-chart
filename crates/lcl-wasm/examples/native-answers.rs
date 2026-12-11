//! The native answers of the compiler, to compare with the WebAssembly module's: for each
//! document given, the answer of `compile_in` with the folder of the document, as the command
//! line compiles it, and of `format`. Prints one JSON object, from each path to its two
//! answers, each the JSON text the module would give.
//!
//! `cargo run -q -p lcl-wasm --example native-answers -- <document.lcl>...`

use std::path::Path;

fn main() {
    let mut answers = serde_json::Map::new();
    for argument in std::env::args().skip(1) {
        let file = Path::new(&argument);
        let source = std::fs::read_to_string(file).expect("the document is UTF-8 text");
        let folder = file.parent().unwrap_or(Path::new(".")).to_path_buf();
        let compiled = lcl_wasm::compile_in(&source, &lcl::resolution::Folder(folder));
        let formatted = lcl_wasm::format(&source);
        answers.insert(
            argument,
            serde_json::json!({ "compile": compiled, "format": formatted }),
        );
    }
    println!(
        "{}",
        serde_json::to_string(&answers).expect("the answers are JSON")
    );
}
