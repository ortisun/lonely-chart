//! Write the list of the official asset sets, `OFFICIAL` in `src/assets.rs`, from the folders of
//! `libraries/assets/`: each folder is a set named `lonely-chart/<folder>`, with its
//! `manifest.yaml` and every `.svg` file, in the order of their names, each compiled in with
//! `include_str!`. A set of a thousand drawings needs no list kept by hand, and a file added to
//! a folder is compiled in by the next build. `make assets` checks that each file has its entry
//! in the manifest, and a test of `assets` that the list holds every file.
//!
//! The manifest compiled in leaves out the keys of an entry that only `make assets` reads,
//! `sha256`, `source` and `author`: a checksum does not compress, and for a set of 1,403 icons
//! the three are most of the bytes the manifest adds to the WebAssembly module.

use std::fmt::Write as _;
use std::path::Path;
use std::{env, fs};

fn main() {
    let manifest_dir = env::var("CARGO_MANIFEST_DIR").expect("cargo sets CARGO_MANIFEST_DIR");
    let root = Path::new(&manifest_dir).join("../../libraries/assets");
    println!("cargo:rerun-if-changed={}", root.display());
    let mut folders: Vec<_> = fs::read_dir(&root)
        .expect("libraries/assets is readable")
        .map(|entry| entry.expect("an entry of libraries/assets").path())
        .filter(|path| path.is_dir())
        .collect();
    folders.sort();
    let out = Path::new(&env::var("OUT_DIR").expect("cargo sets OUT_DIR")).to_path_buf();
    let mut code = String::from("&[\n");
    for folder in folders {
        println!("cargo:rerun-if-changed={}", folder.display());
        let name = folder
            .file_name()
            .expect("a folder name")
            .to_string_lossy()
            .into_owned();
        let absolute = fs::canonicalize(&folder).expect("the folder of a set");
        let mut files: Vec<String> = fs::read_dir(&folder)
            .expect("the folder of a set is readable")
            .map(|entry| {
                entry
                    .expect("a file of a set")
                    .file_name()
                    .to_string_lossy()
                    .into_owned()
            })
            .filter(|file| Path::new(file).extension().is_some_and(|ext| ext == "svg"))
            .collect();
        files.sort();
        let _ = writeln!(code, "    Set {{\n        name: \"lonely-chart/{name}\",");
        let manifest =
            fs::read_to_string(absolute.join("manifest.yaml")).expect("the manifest of a set");
        let compiled = out.join(format!("{name}.manifest.yaml"));
        fs::write(&compiled, compiled_manifest(&manifest)).expect("OUT_DIR is writable");
        let _ = writeln!(
            code,
            "        manifest: include_str!({}),",
            literal(&compiled)
        );
        code.push_str("        files: &[\n");
        for file in files {
            let _ = writeln!(
                code,
                "            ({file:?}, include_str!({})),",
                literal(&absolute.join(&file))
            );
        }
        code.push_str("        ],\n    },\n");
    }
    code.push(']');
    fs::write(out.join("official_sets.rs"), code).expect("OUT_DIR is writable");
}

/// The manifest without the lines of an entry's `sha256`, `source` and `author`, which the
/// compiler does not read. An entry's keys are indented by four spaces in every manifest the
/// tools write, and a value never spans two lines.
fn compiled_manifest(text: &str) -> String {
    let mut kept = String::with_capacity(text.len());
    for line in text.lines().filter(|line| {
        !["    sha256: ", "    source: ", "    author: "]
            .iter()
            .any(|key| line.starts_with(key))
    }) {
        kept.push_str(line);
        kept.push('\n');
    }
    kept
}

/// A path as a Rust string literal, quoted and escaped, for `include_str!`.
fn literal(path: &Path) -> String {
    format!("{:?}", path.to_str().expect("the path of a set is UTF-8"))
}
