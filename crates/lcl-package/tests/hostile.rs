//! Hostile bundles: each archive here is crafted to break one rule, and the reader refuses it
//! with its code before anything is used (design 1, verification 5; design 21).

// The crafted archives are a few kilobytes, so their sizes and offsets always fit the fields
// of a ZIP; a check on each cast would hide what the builder writes.
#![allow(clippy::cast_possible_truncation)]

use std::fmt::Write as _;

use std::collections::BTreeMap;

use lcl_package::{MANIFEST, Reading, read, sha256, write};

const DOCUMENT: &str = "lcl: 1.0
document: {id: flow, title: A flow, language: en}

model:
  entities:
    - {id: request, title: Request}

views:
  - id: flow
    kind: mermaid
    source: diagrams/flow.mmd
    appearances:
      - {entity: request, node: request}
";

const MERMAID: &[u8] = b"flowchart LR\n  request --> done\n";

fn crc32(bytes: &[u8]) -> u32 {
    let mut crc = !0u32;
    for &byte in bytes {
        crc ^= u32::from(byte);
        for _ in 0..8 {
            crc = (crc >> 1) ^ (0xedb8_8320 & (crc & 1).wrapping_neg());
        }
    }
    !crc
}

/// One entry of a crafted archive, with every field the reader checks open to change.
#[derive(Clone)]
struct Entry {
    name: Vec<u8>,
    content: Vec<u8>,
    deflate: bool,
    flags: u16,
    method: Option<u16>,
    made_by: u16,
    external: u32,
    extra: Vec<u8>,
    crc: Option<u32>,
    size: Option<u32>,
    local_name: Option<Vec<u8>>,
    local_method: Option<u16>,
    after_data: Vec<u8>,
}

fn entry(name: &str, content: &[u8]) -> Entry {
    Entry {
        name: name.as_bytes().to_vec(),
        content: content.to_vec(),
        deflate: false,
        flags: 0x0800,
        method: None,
        made_by: 0x031e,
        external: 0o100_644 << 16,
        extra: Vec::new(),
        crc: None,
        size: None,
        local_name: None,
        local_method: None,
        after_data: Vec::new(),
    }
}

/// What surrounds the entries.
#[derive(Default)]
struct Frame {
    before: Vec<u8>,
    after: Vec<u8>,
    comment: Vec<u8>,
    gap: Vec<u8>,
    disk: u16,
    same_offset: bool,
}

fn craft(entries: &[Entry], frame: &Frame) -> Vec<u8> {
    let mut out = frame.before.clone();
    let mut directory = Vec::new();
    let mut first_offset = None;
    for item in entries {
        let data = if item.deflate {
            miniz_oxide::deflate::compress_to_vec(&item.content, 9)
        } else {
            item.content.clone()
        };
        let method = item.method.unwrap_or(if item.deflate { 8 } else { 0 });
        let crc = item.crc.unwrap_or_else(|| crc32(&item.content));
        let size = item.size.unwrap_or(item.content.len() as u32);
        let compressed = (data.len() + item.after_data.len()) as u32;
        let offset = if frame.same_offset {
            *first_offset.get_or_insert(out.len())
        } else {
            out.len()
        } as u32;
        let header = |record: &mut Vec<u8>, name: &[u8], method: u16, extra: &[u8]| {
            record.extend_from_slice(&20u16.to_le_bytes());
            record.extend_from_slice(&item.flags.to_le_bytes());
            record.extend_from_slice(&method.to_le_bytes());
            record.extend_from_slice(&0u16.to_le_bytes());
            record.extend_from_slice(&0x21u16.to_le_bytes());
            record.extend_from_slice(&crc.to_le_bytes());
            record.extend_from_slice(&compressed.to_le_bytes());
            record.extend_from_slice(&size.to_le_bytes());
            record.extend_from_slice(&(name.len() as u16).to_le_bytes());
            record.extend_from_slice(&(extra.len() as u16).to_le_bytes());
        };
        if !(frame.same_offset && out.len() > frame.before.len()) {
            out.extend_from_slice(&0x0403_4b50u32.to_le_bytes());
            let local_name = item.local_name.clone().unwrap_or_else(|| item.name.clone());
            header(
                &mut out,
                &local_name,
                item.local_method.unwrap_or(method),
                &item.extra,
            );
            out.extend_from_slice(&local_name);
            out.extend_from_slice(&item.extra);
            out.extend_from_slice(&data);
            out.extend_from_slice(&item.after_data);
        }
        directory.extend_from_slice(&0x0201_4b50u32.to_le_bytes());
        directory.extend_from_slice(&item.made_by.to_le_bytes());
        header(&mut directory, &item.name, method, &item.extra);
        directory.extend_from_slice(&0u16.to_le_bytes());
        directory.extend_from_slice(&0u16.to_le_bytes());
        directory.extend_from_slice(&0u16.to_le_bytes());
        directory.extend_from_slice(&item.external.to_le_bytes());
        directory.extend_from_slice(&offset.to_le_bytes());
        directory.extend_from_slice(&item.name);
        directory.extend_from_slice(&item.extra);
    }
    out.extend_from_slice(&frame.gap);
    let at = out.len() as u32;
    out.extend_from_slice(&directory);
    out.extend_from_slice(&0x0605_4b50u32.to_le_bytes());
    out.extend_from_slice(&frame.disk.to_le_bytes());
    out.extend_from_slice(&0u16.to_le_bytes());
    out.extend_from_slice(&(entries.len() as u16).to_le_bytes());
    out.extend_from_slice(&(entries.len() as u16).to_le_bytes());
    out.extend_from_slice(&(directory.len() as u32).to_le_bytes());
    out.extend_from_slice(&at.to_le_bytes());
    out.extend_from_slice(&(frame.comment.len() as u16).to_le_bytes());
    out.extend_from_slice(&frame.comment);
    out.extend_from_slice(&frame.after);
    out
}

/// A manifest that lists the files as they are, with no import.
fn manifest_of(files: &[(&str, &[u8])]) -> Vec<u8> {
    let mut text = String::from(
        "bundle: 1\nkind: presentation\ndocument: document.lcl\nwritten-by: lonely-chart 0.0.0\nfiles:\n",
    );
    for (path, bytes) in files {
        let _ = writeln!(
            text,
            "  - {{path: {path}, size: {}, sha256: {}}}",
            bytes.len(),
            sha256(bytes)
        );
    }
    text.push_str("imports: []\n");
    text.into_bytes()
}

/// The entries of a sound bundle of the flow: manifest, document, Mermaid source.
fn sound() -> Vec<Entry> {
    let files: [(&str, &[u8]); 2] = [
        ("diagrams/flow.mmd", MERMAID),
        ("document.lcl", DOCUMENT.as_bytes()),
    ];
    vec![
        entry(MANIFEST, &manifest_of(&files)),
        entry("diagrams/flow.mmd", MERMAID),
        entry("document.lcl", DOCUMENT.as_bytes()),
    ]
}

/// The codes of a reading, which must have refused the bundle.
fn refused(reading: &Reading) -> Vec<&'static str> {
    assert!(
        reading.bundle.is_none(),
        "taken, with {:?}",
        reading.refusals
    );
    reading
        .refusals
        .iter()
        .map(|refusal| refusal.code)
        .collect()
}

/// Assert that `bytes` is refused, and that the first refusal has `code` and its message
/// holds `words`.
#[track_caller]
fn assert_refused(bytes: &[u8], code: &str, words: &str) {
    let reading = read(bytes);
    let codes = refused(&reading);
    let first = &reading.refusals[0];
    assert_eq!(codes[0], code, "{}", first.message);
    assert!(
        first.message.contains(words),
        "`{words}` not in: {}",
        first.message
    );
}

fn with(change: impl FnOnce(&mut Vec<Entry>)) -> Vec<u8> {
    let mut entries = sound();
    change(&mut entries);
    craft(&entries, &Frame::default())
}

#[test]
fn the_crafted_sound_bundle_is_taken() {
    let reading = read(&craft(&sound(), &Frame::default()));
    let bundle = reading.bundle.expect("the sound bundle");
    assert_eq!(bundle.document(), DOCUMENT.as_bytes());
    let compilation = lcl::compile_in(DOCUMENT, &bundle);
    assert!(
        compilation
            .diagnostics
            .iter()
            .all(|d| d.severity != lcl::Severity::Error),
        "{:?}",
        compilation.diagnostics
    );
}

#[test]
fn an_archive_of_another_form_is_refused() {
    let frame = |change: fn(&mut Frame)| {
        let mut frame = Frame::default();
        change(&mut frame);
        craft(&sound(), &frame)
    };
    assert_refused(
        &frame(|f| f.before = b"MZ a program".to_vec()),
        "LCL-R020",
        "overlap, leave a gap, or data comes before",
    );
    assert_refused(
        &frame(|f| f.after = b"trailing".to_vec()),
        "LCL-R020",
        "last 22 bytes",
    );
    assert_refused(
        &frame(|f| f.comment = b"note".to_vec()),
        "LCL-R020",
        "last 22 bytes",
    );
    assert_refused(
        &frame(|f| f.gap = b"gap".to_vec()),
        "LCL-R020",
        "between the last entry and the central directory",
    );
    assert_refused(&frame(|f| f.disk = 1), "LCL-R020", "several disks");
    assert_refused(&frame(|f| f.same_offset = true), "LCL-R020", "overlap");
    assert_refused(
        b"not an archive at all, but long enough",
        "LCL-R020",
        "last 22 bytes",
    );
}

#[test]
fn an_entry_outside_the_strict_form_is_refused() {
    let first = |change: fn(&mut Entry)| with(|entries| change(&mut entries[1]));
    assert_refused(&first(|e| e.flags |= 0x0001), "LCL-R020", "encrypted");
    assert_refused(&first(|e| e.method = Some(99)), "LCL-R020", "encrypted");
    assert_refused(&first(|e| e.method = Some(12)), "LCL-R020", "method 12");
    assert_refused(&first(|e| e.flags |= 0x0008), "LCL-R020", "data descriptor");
    assert_refused(&first(|e| e.flags |= 0x0020), "LCL-R020", "flags");
    assert_refused(
        &first(|e| e.extra = vec![0x75, 0x70, 0, 0]),
        "LCL-R020",
        "extra field",
    );
    assert_refused(
        &first(|e| e.local_name = Some(b"diagrams/flow.svg".to_vec())),
        "LCL-R020",
        "disagree",
    );
    assert_refused(&first(|e| e.local_method = Some(8)), "LCL-R020", "disagree");
    assert_refused(&first(|e| e.crc = Some(1)), "LCL-R020", "CRC-32");
    assert_refused(&first(|e| e.size = Some(0xffff_ffff)), "LCL-R020", "ZIP64");
    assert_refused(
        &first(|e| {
            e.deflate = true;
            e.size = Some(4);
        }),
        "LCL-R020",
        "more than the 4 bytes",
    );
    assert_refused(
        &first(|e| {
            e.deflate = true;
            e.after_data = b"junk".to_vec();
        }),
        "LCL-R020",
        "bytes follow",
    );
    assert_refused(
        &first(|e| {
            e.size = Some(3);
        }),
        "LCL-R020",
        "two sizes differ",
    );
}

#[test]
fn an_entry_that_is_not_a_regular_file_is_refused() {
    let first = |change: fn(&mut Entry)| with(|entries| change(&mut entries[1]));
    assert_refused(
        &first(|e| e.external = 0o120_777 << 16),
        "LCL-R022",
        "symbolic link",
    );
    assert_refused(
        &first(|e| e.external = 0o010_644 << 16),
        "LCL-R022",
        "special file",
    );
    assert_refused(
        &first(|e| e.external = 0o040_755 << 16),
        "LCL-R022",
        "folder",
    );
    assert_refused(
        &first(|e| {
            e.made_by = 0x0014;
            e.external = 0x10;
        }),
        "LCL-R022",
        "folder",
    );
    assert_refused(&first(|e| e.made_by = 0x0a14), "LCL-R022", "host 10");
}

#[test]
fn a_name_that_leaves_or_tricks_the_folder_is_refused() {
    for name in [
        "../outside.mmd",
        "diagrams/../../outside.mmd",
        "/etc/passwd.mmd",
        "diagrams\\flow.mmd",
        "C:/flow.mmd",
        "//server/share/flow.mmd",
        "flow\0.mmd",
        "flow\n.mmd",
        "flow.mmd.",
        "flow.mmd ",
        "con.mmd",
        "aux/flow.mmd",
        "flow.mmd:stream",
        "fl\u{f6}w.mmd",
        "diagrams/",
        "a/b/c/d/e/f/g/h/i.mmd",
    ] {
        let bytes = with(|entries| entries.push(entry(name, MERMAID)));
        assert_refused(&bytes, "LCL-R021", "refuses");
    }
    let long = format!("{}.mmd", "a".repeat(99));
    assert_refused(
        &with(|entries| entries.push(entry(&long, MERMAID))),
        "LCL-R021",
        "longer than 100",
    );
    let bytes = with(|entries| {
        entries.push(Entry {
            name: vec![0xff, b'.', b'm'],
            ..entry("x", MERMAID)
        });
    });
    assert_refused(&bytes, "LCL-R021", "not text in UTF-8");
}

#[test]
fn entries_that_collide_are_refused() {
    assert_refused(
        &with(|entries| entries.push(entry("diagrams/flow.mmd", MERMAID))),
        "LCL-R023",
        "the same name twice",
    );
    assert_refused(
        &with(|entries| entries.push(entry("Diagrams/Flow.mmd", MERMAID))),
        "LCL-R023",
        "differ only in case",
    );
    assert_refused(
        &with(|entries| entries.push(entry("document.lcl/x.mmd", MERMAID))),
        "LCL-R023",
        "folder named like the file",
    );
}

#[test]
fn an_archive_past_a_limit_is_refused() {
    assert_refused(
        &vec![0; lcl_package::MAX_ARCHIVE_BYTES + 1],
        "LCL-R024",
        "more than the",
    );
    let many: Vec<Entry> = (0..=lcl_package::MAX_ENTRIES)
        .map(|n| entry(&format!("f{n}.mmd"), b""))
        .collect();
    assert_refused(
        &craft(&many, &Frame::default()),
        "LCL-R024",
        "entries, more than",
    );
    assert_refused(
        &with(|entries| {
            entries[1].deflate = true;
            entries[1].size = Some(2 * 1024 * 1024);
        }),
        "LCL-R024",
        "declares",
    );
    // A bomb: ten megabytes of zeros deflate to a few kilobytes.
    let zeros = vec![0u8; 10 * 1024 * 1024];
    let bomb = Entry {
        deflate: true,
        ..entry("bomb.png", &zeros)
    };
    assert_refused(
        &with(|entries| entries.push(bomb)),
        "LCL-R024",
        "archive bomb",
    );
    // Nine images that each declare 15 MiB, compressed just enough to pass the ratio.
    let heavy: Vec<Entry> = (0..9)
        .map(|n| Entry {
            size: Some(15 * 1024 * 1024),
            method: Some(8),
            ..entry(&format!("i{n}.png"), &vec![1; 160 * 1024])
        })
        .collect();
    assert_refused(
        &with(|entries| entries.extend(heavy)),
        "LCL-R024",
        "together",
    );
}

#[test]
fn a_manifest_missing_or_wrong_is_refused() {
    assert_refused(
        &with(|entries| entries.swap(0, 2)),
        "LCL-R025",
        "does not start with",
    );
    let manifest = |text: &str| with(|entries| entries[0] = entry(MANIFEST, text.as_bytes()));
    assert_refused(&manifest("bundle: [1\n"), "LCL-R025", "LCL subset");
    assert_refused(
        &manifest(
            "bundle: 2\nkind: presentation\ndocument: document.lcl\nwritten-by: x\nfiles: []\nimports: []\n",
        ),
        "LCL-R025",
        "newer",
    );
    assert_refused(
        &manifest(
            "bundle: 1\nkind: handout\ndocument: document.lcl\nwritten-by: x\nfiles: []\nimports: []\n",
        ),
        "LCL-R025",
        "reads `presentation` and `library`",
    );
    // The bundle of a library names a library of the author's own, and its file.
    assert_refused(
        &manifest(
            "bundle: 1\nkind: library\ndocument: library.lcl\nwritten-by: x\nfiles: []\nimports: []\n",
        ),
        "LCL-R025",
        "no `library`",
    );
    assert_refused(
        &manifest(
            "bundle: 1\nkind: library\nlibrary: lonely-chart/networking\ndocument: library.lcl\nwritten-by: x\nfiles: []\nimports: []\n",
        ),
        "LCL-R025",
        "not the name of a library of the author's own",
    );
    assert_refused(
        &manifest(
            "bundle: 1\nkind: presentation\nlibrary: acme/billing\ndocument: document.lcl\nwritten-by: x\nfiles: []\nimports: []\n",
        ),
        "LCL-R025",
        "names a `library`",
    );
    assert_refused(
        &manifest("bundle: 1\nkind: presentation\nrun: rm\n"),
        "LCL-R025",
        "the key `run`",
    );
}

#[test]
fn a_manifest_and_an_archive_that_disagree_are_refused() {
    // A file changed after the bundle was written.
    assert_refused(
        &with(|entries| entries[1].content = b"flowchart LR\n  request --> evil\n".to_vec()),
        "LCL-R026",
        "changed after",
    );
    assert_refused(
        &with(|entries| entries[1].content = b"flowchart LR\n".to_vec()),
        "LCL-R026",
        "bytes",
    );
    assert_refused(
        &with(|entries| {
            entries.remove(1);
        }),
        "LCL-R026",
        "does not hold",
    );
    assert_refused(
        &with(|entries| entries.push(entry("extra.mmd", MERMAID))),
        "LCL-R026",
        "does not list",
    );
}

#[test]
fn a_file_of_another_kind_or_content_is_refused() {
    let pushed = |name: &str, content: &[u8]| with(|entries| entries.push(entry(name, content)));
    assert_refused(
        &pushed("run.exe", b"MZ"),
        "LCL-R027",
        "kind a bundle does not hold",
    );
    assert_refused(
        &pushed("photo.png", b"PK\x03\x04 a zip renamed"),
        "LCL-R027",
        "not those of a PNG",
    );
    let mut huge = b"\x89PNG\r\n\x1a\n\x00\x00\x00\x0dIHDR".to_vec();
    huge.extend_from_slice(&[0, 1, 0, 0, 0, 1, 0, 0]);
    assert_refused(&pushed("huge.png", &huge), "LCL-R027", "pixels");
    assert_refused(&pushed("zero.mmd", b"flowchart\0"), "LCL-R027", "NUL");
    assert_refused(&pushed("latin.mmd", b"caf\xe9"), "LCL-R027", "UTF-8");
}

#[test]
fn an_svg_that_could_run_or_load_is_refused() {
    let svg = |text: &str| with(|entries| entries.push(entry("logo.svg", text.as_bytes())));
    assert_refused(
        &svg(r"<svg><script>alert(1)</script></svg>"),
        "LCL-R028",
        "`script`",
    );
    assert_refused(&svg(r#"<svg onload="alert(1)"/>"#), "LCL-R028", "`onload`");
    assert_refused(
        &svg(r#"<svg><image href="https://x/"/></svg>"#),
        "LCL-R028",
        "`image`",
    );
}

#[test]
fn a_file_the_document_does_not_name_is_refused() {
    let files: [(&str, &[u8]); 3] = [
        ("diagrams/flow.mmd", MERMAID),
        ("document.lcl", DOCUMENT.as_bytes()),
        ("stowaway.mmd", MERMAID),
    ];
    let mut entries = sound();
    entries[0] = entry(MANIFEST, &manifest_of(&files));
    entries.push(entry("stowaway.mmd", MERMAID));
    assert_refused(
        &craft(&entries, &Frame::default()),
        "LCL-R029",
        "does not name",
    );
}

/// A bundle of a document that imports `networking`, with a lock written by hand.
fn importing(resolved: &str, sum: &str) -> Vec<u8> {
    let document = "lcl: 1.0\ndocument: {id: net, title: Net, language: en}\nimports:\n  - library: lonely-chart/networking\n    version: 0.1.0\n    as: net\n";
    let manifest = format!(
        "bundle: 1\nkind: presentation\ndocument: document.lcl\nwritten-by: lonely-chart 0.0.0\nfiles:\n  - {{path: document.lcl, size: {}, sha256: {}}}\nimports:\n  - {{library: lonely-chart/networking, version: 0.1.0, resolved: {resolved}, sha256: {sum}}}\n",
        document.len(),
        sha256(document.as_bytes())
    );
    craft(
        &[
            entry(MANIFEST, manifest.as_bytes()),
            entry("document.lcl", document.as_bytes()),
        ],
        &Frame::default(),
    )
}

#[test]
fn a_library_whose_text_changed_is_refused_and_a_newer_one_is_a_warning() {
    let held = lcl::library::find("lonely-chart/networking").expect("an official library");
    let version = held.version().expect("a version");
    let sum = sha256(held.source.as_bytes());
    assert!(
        read(&importing(&version, &sum)).bundle.is_some(),
        "the same text is taken"
    );
    assert_refused(
        &importing(&version, &"0".repeat(64)),
        "LCL-R030",
        "another text",
    );
    let older = read(&importing("0.0.1", &"0".repeat(64)));
    assert!(older.bundle.is_some(), "a warning leaves the bundle usable");
    assert_eq!(
        older.refusals.iter().map(|r| r.code).collect::<Vec<_>>(),
        ["LCL-R031"]
    );
    // The manifest locks no library and the document imports one.
    let document = "lcl: 1.0\ndocument: {id: net, title: Net, language: en}\nimports:\n  - {library: lonely-chart/networking, version: 0.1.0}\n";
    let files: [(&str, &[u8]); 1] = [("document.lcl", document.as_bytes())];
    let bytes = craft(
        &[
            entry(MANIFEST, &manifest_of(&files)),
            entry("document.lcl", document.as_bytes()),
        ],
        &Frame::default(),
    );
    assert_refused(&bytes, "LCL-R026", "does not lock it");
}

fn files(pairs: &[(&str, &[u8])]) -> BTreeMap<String, Vec<u8>> {
    pairs
        .iter()
        .map(|(path, bytes)| ((*path).to_owned(), bytes.to_vec()))
        .collect()
}

#[test]
fn the_writer_packs_what_the_document_names_and_the_same_bytes_each_time() {
    let given = files(&[("diagrams/flow.mmd", MERMAID)]);
    let bytes = write(DOCUMENT, &given, "lonely-chart 0.0.0").expect("packs");
    assert_eq!(
        write(DOCUMENT, &given, "lonely-chart 0.0.0").expect("packs"),
        bytes
    );
    let bundle = read(&bytes).bundle.expect("read back");
    let held: Vec<&str> = bundle.files().map(|(path, _)| path).collect();
    assert_eq!(held, ["diagrams/flow.mmd", "document.lcl"]);
}

#[test]
fn the_writer_refuses_what_the_reader_would() {
    let codes = |given: &[(&str, &[u8])]| -> Vec<&'static str> {
        write(DOCUMENT, &files(given), "x")
            .expect_err("refused")
            .iter()
            .map(|r| r.code)
            .collect()
    };
    assert_eq!(codes(&[]), ["LCL-R026"], "a named file not given");
    assert_eq!(
        codes(&[("diagrams/flow.mmd", MERMAID), ("notes.mmd", MERMAID)]),
        ["LCL-R029"]
    );
    let document = DOCUMENT.replace("diagrams/flow.mmd", "../flow.mmd");
    let refused = write(&document, &files(&[("../flow.mmd", MERMAID)]), "x").expect_err("refused");
    assert_eq!(refused[0].code, "LCL-R021");
    let document = DOCUMENT
        .replace("diagrams/flow.mmd", "logo.svg")
        .replace("mermaid", "image");
    let refused = write(
        &document,
        &files(&[("logo.svg", b"<svg><script/></svg>")]),
        "x",
    )
    .expect_err("refused");
    assert_eq!(refused[0].code, "LCL-R028");
}

/// A story that imports `acme/billing`, a library of the author's own, and the library.
const OWN_DOCUMENT: &str = "lcl: 1.0\ndocument: {id: own, title: Own, language: en}\nimports:\n  - {library: acme/billing, version: 0.1.0}\nmodel:\n  entities:\n    - {id: bill, title: The bill, component: billing.invoice}\n";
const OWN_LIBRARY: &str = "lcl: 1.0\ndocument: {id: billing, title: Billing, version: 0.1.0}\ncomponents:\n  - {id: invoice, title: Invoice, states: [{name: draft}]}\n";
const OWN_PATH: &str = "libraries/acme/billing/library.lcl";

#[test]
fn a_story_carries_its_own_library_and_another_text_of_it_is_refused() {
    let bytes = write(
        OWN_DOCUMENT,
        &files(&[(OWN_PATH, OWN_LIBRARY.as_bytes())]),
        "lonely-chart 0.0.0",
    )
    .expect("a story packs with its library");
    let bundle = read(&bytes).bundle.expect("and reads back");
    let held: Vec<&str> = bundle.files().map(|(path, _)| path).collect();
    assert_eq!(held, ["document.lcl", OWN_PATH]);
    assert_eq!(bundle.imports()[0].library, "acme/billing");
    assert_eq!(bundle.imports()[0].sha256, sha256(OWN_LIBRARY.as_bytes()));
    // The compiler reads the library from the bundle, as from a folder.
    let compilation = lcl::compile_in(OWN_DOCUMENT, &bundle);
    assert!(
        compilation.diagnostics.is_empty(),
        "{:?}",
        compilation.diagnostics
    );
    let plan = compilation.plan.expect("a plan");
    assert_eq!(plan.model.components[0].id, "billing.invoice");

    // The library is not given to the writer.
    let refused = write(OWN_DOCUMENT, &BTreeMap::new(), "x").expect_err("refused");
    assert_eq!(refused[0].code, "LCL-R026");

    // A lock written by hand with another text than the bundle holds.
    let manifest = format!(
        "bundle: 1\nkind: presentation\ndocument: document.lcl\nwritten-by: x\nfiles:\n  - {{path: document.lcl, size: {}, sha256: {}}}\n  - {{path: {OWN_PATH}, size: {}, sha256: {}}}\nimports:\n  - {{library: acme/billing, version: 0.1.0, resolved: 0.1.0, sha256: {}}}\n",
        OWN_DOCUMENT.len(),
        sha256(OWN_DOCUMENT.as_bytes()),
        OWN_LIBRARY.len(),
        sha256(OWN_LIBRARY.as_bytes()),
        "0".repeat(64)
    );
    let crafted = craft(
        &[
            entry(MANIFEST, manifest.as_bytes()),
            entry("document.lcl", OWN_DOCUMENT.as_bytes()),
            entry(OWN_PATH, OWN_LIBRARY.as_bytes()),
        ],
        &Frame::default(),
    );
    assert_refused(&crafted, "LCL-R026", "another text than the bundle holds");
    // The right text, locked at a version the file does not hold.
    let crafted = craft(
        &[
            entry(
                MANIFEST,
                manifest
                    .replace(&"0".repeat(64), &sha256(OWN_LIBRARY.as_bytes()))
                    .replace("resolved: 0.1.0", "resolved: 9.9.9")
                    .as_bytes(),
            ),
            entry("document.lcl", OWN_DOCUMENT.as_bytes()),
            entry(OWN_PATH, OWN_LIBRARY.as_bytes()),
        ],
        &Frame::default(),
    );
    assert_refused(&crafted, "LCL-R026", "at version 9.9.9");

    // A library at a path its document does not import, or of a name that is not one.
    let codes = |path: &str| -> Vec<&'static str> {
        write(
            DOCUMENT,
            &files(&[
                ("diagrams/flow.mmd", MERMAID),
                (path, OWN_LIBRARY.as_bytes()),
            ]),
            "x",
        )
        .expect_err("refused")
        .iter()
        .map(|r| r.code)
        .collect()
    };
    assert_eq!(codes(OWN_PATH), ["LCL-R029"]);
    assert_eq!(codes("libraries/acme/billing/other.lcl"), ["LCL-R029"]);
}

#[test]
fn a_story_carries_its_generated_layer_and_no_other_file_of_that_folder() {
    const LAYERED: &str =
        "lcl: 1.0\ndocument: {id: x, title: y}\ngenerated:\n  - repository: platform\n";
    const LAYER: &str = "lcl: 1.0\ndocument: {id: platform-discovered, title: Discovered}\nrepositories:\n  - {id: platform, revision: 076d833c88aebe2da6ed245dddd7b36daf2badcd}\nmodel:\n  entities:\n    - {id: capture-payment, title: capturePayment}\n";
    let bytes = write(
        LAYERED,
        &files(&[("generated/platform.lcl", LAYER.as_bytes())]),
        "x",
    )
    .expect("a story packs with its layer");
    let bundle = read(&bytes).bundle.expect("and reads back");
    let held: Vec<&str> = bundle.files().map(|(path, _)| path).collect();
    assert_eq!(held, ["document.lcl", "generated/platform.lcl"]);
    // The compiler reads the layer from the bundle, as from a folder.
    let plan = lcl::compile_in(LAYERED, &bundle).plan.expect("a plan");
    assert_eq!(plan.model.entities[0].id, "capture-payment");

    assert_eq!(
        lcl_package::content::Kind::of("generated/platform.lcl"),
        Some(lcl_package::content::Kind::Layer)
    );
    assert_eq!(
        lcl_package::content::Kind::of("generated/deeper/platform.lcl"),
        None
    );
    // A layer the document does not read is refused.
    let refused = write(
        DOCUMENT,
        &files(&[
            ("diagrams/flow.mmd", MERMAID),
            ("generated/platform.lcl", LAYER.as_bytes()),
        ]),
        "x",
    )
    .expect_err("refused");
    assert_eq!(refused[0].code, "LCL-R029");
}

#[test]
fn the_bundle_of_a_library_holds_its_file_alone() {
    let bytes = lcl_package::write_library("acme/billing", OWN_LIBRARY, "lonely-chart 0.0.0")
        .expect("a library packs");
    assert_eq!(
        lcl_package::write_library("acme/billing", OWN_LIBRARY, "lonely-chart 0.0.0")
            .expect("packs"),
        bytes,
        "the same bytes each time"
    );
    let bundle = read(&bytes).bundle.expect("read back");
    assert_eq!(bundle.library(), Some("acme/billing"));
    assert!(bundle.imports().is_empty());

    let manifest = |files: &[(&str, &[u8])], imports: &str| {
        let mut text = String::from(
            "bundle: 1\nkind: library\nlibrary: acme/billing\ndocument: library.lcl\nwritten-by: x\nfiles:\n",
        );
        for (path, bytes) in files {
            let _ = writeln!(
                text,
                "  - {{path: {path}, size: {}, sha256: {}}}",
                bytes.len(),
                sha256(bytes)
            );
        }
        text.push_str(imports);
        text
    };
    // A document beside the library.
    let both: [(&str, &[u8]); 2] = [
        ("document.lcl", OWN_DOCUMENT.as_bytes()),
        ("library.lcl", OWN_LIBRARY.as_bytes()),
    ];
    let crafted = craft(
        &[
            entry(MANIFEST, manifest(&both, "imports: []\n").as_bytes()),
            entry("document.lcl", OWN_DOCUMENT.as_bytes()),
            entry("library.lcl", OWN_LIBRARY.as_bytes()),
        ],
        &Frame::default(),
    );
    assert_refused(&crafted, "LCL-R029", "holds `library.lcl` alone");
    // A lock in the manifest of a library.
    let alone: [(&str, &[u8]); 1] = [("library.lcl", OWN_LIBRARY.as_bytes())];
    let lock = format!(
        "imports:\n  - {{library: lonely-chart/networking, version: 0.1.0, resolved: 0.1.0, sha256: {}}}\n",
        "0".repeat(64)
    );
    let crafted = craft(
        &[
            entry(MANIFEST, manifest(&alone, &lock).as_bytes()),
            entry("library.lcl", OWN_LIBRARY.as_bytes()),
        ],
        &Frame::default(),
    );
    assert_refused(&crafted, "LCL-R026", "a library imports none");
    // A library file that is not text.
    let refused =
        lcl_package::write_library("acme/billing", "lcl: 1.0\0", "x").expect_err("refused");
    assert_eq!(refused[0].code, "LCL-R027");
}

/// The flow of [`DOCUMENT`] in XML, the primary spelling (decision record 43).
fn xml_document() -> String {
    lcl::convert::convert(DOCUMENT, lcl::Syntax::Yaml, lcl::Syntax::Xml).expect("it converts")
}

#[test]
fn a_document_is_kept_under_the_name_of_its_spelling() {
    let xml = xml_document();
    let given = files(&[("diagrams/flow.mmd", MERMAID)]);
    let bytes = write(&xml, &given, "lonely-chart 0.0.0").expect("packs");
    let bundle = read(&bytes).bundle.expect("read back");
    let held: Vec<&str> = bundle.files().map(|(path, _)| path).collect();
    assert_eq!(held, ["diagrams/flow.mmd", "document.lcl.xml"]);
    assert_eq!(bundle.document_name(), "document.lcl.xml");
    assert_eq!(bundle.syntax(), lcl::Syntax::Xml);
    assert_eq!(bundle.document(), xml.as_bytes());
    let in_xml = lcl::compile_as(&xml, bundle.syntax(), &bundle)
        .plan
        .expect("a plan");
    let in_yaml = lcl::compile_in(DOCUMENT, &bundle).plan.expect("a plan");
    assert_eq!(in_xml.to_json(), in_yaml.to_json());

    // A document of YAML keeps the name `document.lcl`.
    let bundle = read(&write(DOCUMENT, &given, "x").expect("packs"))
        .bundle
        .expect("read back");
    assert_eq!(bundle.document_name(), "document.lcl");
    assert_eq!(bundle.syntax(), lcl::Syntax::Yaml);
}

#[test]
fn a_bundle_written_before_record_42_keeps_its_xml_at_document_lcl_and_is_still_read() {
    let xml = xml_document();
    let files: [(&str, &[u8]); 2] = [
        ("diagrams/flow.mmd", MERMAID),
        ("document.lcl", xml.as_bytes()),
    ];
    let old = craft(
        &[
            entry(MANIFEST, &manifest_of(&files)),
            entry("diagrams/flow.mmd", MERMAID),
            entry("document.lcl", xml.as_bytes()),
        ],
        &Frame::default(),
    );
    let reading = read(&old);
    let bundle = reading.bundle.expect("an old bundle is read");
    assert!(reading.refusals.is_empty(), "{:?}", reading.refusals);
    assert_eq!(bundle.document_name(), "document.lcl");
    assert_eq!(
        bundle.syntax(),
        lcl::Syntax::Xml,
        "told apart by its first character"
    );
    let compilation = lcl::compile_as(&xml, bundle.syntax(), &bundle);
    assert!(compilation.plan.is_some(), "{:?}", compilation.diagnostics);

    // A manifest that names a document of another name is refused.
    let renamed = String::from_utf8(manifest_of(&files))
        .unwrap()
        .replace("document: document.lcl\n", "document: story.lcl\n");
    let crafted = craft(
        &[
            entry(MANIFEST, renamed.as_bytes()),
            entry("diagrams/flow.mmd", MERMAID),
            entry("document.lcl", xml.as_bytes()),
        ],
        &Frame::default(),
    );
    assert_refused(
        &crafted,
        "LCL-R025",
        "is not `document.lcl.xml` or `document.lcl`",
    );
}

#[test]
fn a_library_and_a_layer_travel_in_the_spelling_the_folder_holds_and_once() {
    let library =
        lcl::convert::convert(OWN_LIBRARY, lcl::Syntax::Yaml, lcl::Syntax::Xml).expect("converts");
    let xml_path = "libraries/acme/billing/library.lcl.xml";
    let bytes = write(OWN_DOCUMENT, &files(&[(xml_path, library.as_bytes())]), "x")
        .expect("a story packs with its library in XML");
    let bundle = read(&bytes).bundle.expect("and reads back");
    let held: Vec<&str> = bundle.files().map(|(path, _)| path).collect();
    assert_eq!(held, ["document.lcl", xml_path]);
    assert_eq!(bundle.imports()[0].sha256, sha256(library.as_bytes()));
    let plan = lcl::compile_in(OWN_DOCUMENT, &bundle).plan.expect("a plan");
    assert_eq!(plan.model.components[0].id, "billing.invoice");

    // Both spellings of one library are one file twice.
    let refused = write(
        OWN_DOCUMENT,
        &files(&[
            (xml_path, library.as_bytes()),
            (OWN_PATH, OWN_LIBRARY.as_bytes()),
        ]),
        "x",
    )
    .expect_err("refused");
    assert_eq!(refused[0].code, "LCL-R023", "{refused:?}");

    assert_eq!(
        lcl_package::content::Kind::of("generated/platform.lcl.xml"),
        Some(lcl_package::content::Kind::Layer)
    );
    assert_eq!(
        lcl_package::content::Kind::of(xml_path),
        Some(lcl_package::content::Kind::Library)
    );

    // The bundle of a library of XML holds `library.lcl.xml`.
    let packed = lcl_package::write_library("acme/billing", &library, "x").expect("packs");
    let bundle = read(&packed).bundle.expect("reads back");
    assert_eq!(bundle.document_name(), "library.lcl.xml");
    assert_eq!(bundle.syntax(), lcl::Syntax::Xml);
}
