//! Write the list of the official asset sets, `OFFICIAL` in `src/assets.rs`, from the folders of
//! `libraries/assets/`: each folder is a set named `lonely-chart/<folder>`, with its manifest,
//! `manifest.xml`, or `manifest.yaml` written before decision record 45, and every `.svg`
//! file, in the order of their names, each compiled in with `include_str!`. A set of a thousand
//! drawings needs no list kept by hand, and a file added to a folder is compiled in by the next
//! build. `make assets` checks that each file has its entry in the manifest, and a test of
//! `assets` that the list holds every file. A folder that holds a manifest in both spellings
//! stops the build: the two may differ, and the build would choose without a word which one
//! the compiler reads.
//!
//! The manifest compiled in leaves out the attributes, or the keys, of an entry that only
//! `make assets` reads, `sha256`, `source` and `author`, and the comments: a checksum does not
//! compress, and for a set of 1,430 icons the three are most of the bytes the manifest adds to
//! the binary and to the bundle a page is given.
//!
//! For WebAssembly the list holds each set's name and version only, and no manifest and no
//! file: the page that runs the module gives it a set's drawings when a document imports the
//! set, so the module carries none of them (decision record 42).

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
    println!("cargo:rerun-if-env-changed=TARGET");
    let compiled = !env::var("TARGET")
        .expect("cargo sets TARGET")
        .starts_with("wasm32");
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
        let xml = absolute.join("manifest.xml");
        let yaml = absolute.join("manifest.yaml");
        assert!(
            !(xml.is_file() && yaml.is_file()),
            "libraries/assets/{name} holds its manifest in both spellings, manifest.xml and manifest.yaml. Keep one: remove manifest.yaml once manifest.xml says the same (decision record 45)."
        );
        let is_xml = xml.is_file();
        let manifest = fs::read_to_string(if is_xml { &xml } else { &yaml }).unwrap_or_else(|_| {
            panic!("libraries/assets/{name} has no manifest.xml: every set has its manifest")
        });
        let version = if is_xml {
            root_attribute(&manifest, "version").unwrap_or_else(|| {
                panic!("libraries/assets/{name}/manifest.xml: `<manifest>` has no `version`")
            })
        } else {
            manifest
                .lines()
                .find_map(|line| line.strip_prefix("version: "))
                .expect("a manifest has a version")
                .trim()
                .to_owned()
        };
        let _ = writeln!(
            code,
            "    Set {{\n        name: \"lonely-chart/{name}\",\n        version: {version:?},"
        );
        if !compiled {
            code.push_str("        manifest: \"\",\n        files: &[],\n    },\n");
            continue;
        }
        let (extension, compiled_text) = if is_xml {
            ("xml", compiled_xml(&manifest))
        } else {
            ("yaml", compiled_manifest(&manifest))
        };
        let kept = out.join(format!("{name}.manifest.{extension}"));
        fs::write(&kept, compiled_text).expect("OUT_DIR is writable");
        let _ = writeln!(code, "        manifest: include_str!({}),", literal(&kept));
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

/// The manifest of YAML without the lines of an entry's `sha256`, `source` and `author`, which
/// the compiler does not read. An entry's keys are indented by four spaces in every manifest the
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

/// The manifest of XML without the comments, without the attributes `sha256`, `source` and
/// `author`, which the compiler does not read, and without the place of its XSD. A tag is read up to its `>` outside quotes, so a
/// value that holds `>` is kept whole; anything else is copied as it is.
fn compiled_xml(text: &str) -> String {
    let mut kept = String::with_capacity(text.len());
    let mut rest = text;
    while let Some(at) = rest.find('<') {
        kept.push_str(&rest[..at]);
        rest = &rest[at..];
        if let Some(comment) = rest.strip_prefix("<!--") {
            let end = comment.find("-->").map_or(comment.len(), |end| end + 3);
            rest = &comment[end..];
            // The line the comment stood on goes with it.
            if kept.ends_with('\n') || kept.is_empty() {
                rest = rest.strip_prefix('\n').unwrap_or(rest);
            }
            continue;
        }
        if rest.starts_with("<?") || rest.starts_with("</") || rest.starts_with("<!") {
            let end = rest.find('>').map_or(rest.len(), |end| end + 1);
            kept.push_str(&rest[..end]);
            rest = &rest[end..];
            continue;
        }
        let (name, attributes, close, length) = start_tag(rest);
        kept.push('<');
        kept.push_str(name);
        for (key, raw) in attributes {
            if ![
                "sha256",
                "source",
                "author",
                "xmlns:xsi",
                "xsi:schemaLocation",
            ]
            .contains(&key)
            {
                kept.push(' ');
                kept.push_str(raw);
            }
        }
        kept.push_str(close);
        rest = &rest[length..];
    }
    kept.push_str(rest);
    kept
}

/// The start tag at the beginning of `text`: its name, its attributes as their name and their
/// text as written, its end, `>` or `/>`, and its length in bytes.
fn start_tag(text: &str) -> (&str, Vec<(&str, &str)>, &'static str, usize) {
    let bytes = text.as_bytes();
    let mut at = 1;
    while at < bytes.len()
        && !bytes[at].is_ascii_whitespace()
        && bytes[at] != b'>'
        && bytes[at] != b'/'
    {
        at += 1;
    }
    let name = &text[1..at];
    let mut attributes = Vec::new();
    loop {
        while at < bytes.len() && bytes[at].is_ascii_whitespace() {
            at += 1;
        }
        if at >= bytes.len() {
            return (name, attributes, "", at);
        }
        if bytes[at] == b'>' {
            return (name, attributes, ">", at + 1);
        }
        if text[at..].starts_with("/>") {
            return (name, attributes, "/>", at + 2);
        }
        let start = at;
        while at < bytes.len() && bytes[at] != b'=' && !bytes[at].is_ascii_whitespace() {
            at += 1;
        }
        let key = &text[start..at];
        while at < bytes.len() && (bytes[at] == b'=' || bytes[at].is_ascii_whitespace()) {
            at += 1;
        }
        let quote = bytes.get(at).copied().unwrap_or(b'"');
        let mut end = at + 1;
        while end < bytes.len() && bytes[end] != quote {
            end += 1;
        }
        end = (end + 1).min(bytes.len());
        attributes.push((key, &text[start..end]));
        at = end;
    }
}

/// The value of an attribute of the root element of a manifest of XML, as written: the
/// version is a semantic version, which holds no reference to replace.
fn root_attribute(text: &str, key: &str) -> Option<String> {
    let mut rest = text;
    while let Some(at) = rest.find('<') {
        rest = &rest[at..];
        if let Some(comment) = rest.strip_prefix("<!--") {
            rest = &comment[comment.find("-->")? + 3..];
            continue;
        }
        if rest.starts_with("<?") || rest.starts_with("<!") {
            rest = &rest[rest.find('>')? + 1..];
            continue;
        }
        let (_, attributes, _, _) = start_tag(rest);
        let (_, raw) = attributes.into_iter().find(|(name, _)| *name == key)?;
        let value = raw.split_once('=')?.1.trim();
        return Some(value[1..value.len() - 1].to_owned());
    }
    None
}

/// A path as a Rust string literal, quoted and escaped, for `include_str!`.
fn literal(path: &Path) -> String {
    format!("{:?}", path.to_str().expect("the path of a set is UTF-8"))
}
