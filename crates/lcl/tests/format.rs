//! The formatter: the canonical form keeps the meaning, the comments and the blank lines of a
//! document, and formatting twice changes nothing.

use std::fmt::Write as _;
use std::path::{Path, PathBuf};

use lcl::format::format;
use lcl::syntax::{Node, NodeKind, parse};

/// Every document of the fixtures, in both spellings: `document.lcl.xml`, and `document.lcl`
/// for the fixtures kept in YAML.
fn fixtures() -> Vec<PathBuf> {
    let root = Path::new(env!("CARGO_MANIFEST_DIR")).join("../../tests/fixtures");
    let mut files = Vec::new();
    for kind in ["valid", "invalid"] {
        for entry in std::fs::read_dir(root.join(kind)).expect("the folder exists") {
            let folder = entry.expect("an entry").path();
            for name in ["document.lcl", "document.lcl.xml"] {
                let file = folder.join(name);
                if file.exists() {
                    files.push(file);
                }
            }
        }
    }
    files.sort();
    files
}

/// What a document means, without its layout: mappings by key, whatever their order,
/// sequences in order, and scalars by their text, whatever their quotes.
fn meaning(node: &Node) -> String {
    let mut out = String::new();
    match &node.kind {
        NodeKind::Mapping { entries, .. } => {
            let mut parts: Vec<String> = entries
                .iter()
                .map(|entry| format!("{}={}", entry.key.name, meaning(&entry.value)))
                .collect();
            parts.sort();
            let _ = write!(out, "{{{}}}", parts.join(";"));
        }
        NodeKind::Sequence { items, .. } => {
            let parts: Vec<String> = items.iter().map(meaning).collect();
            let _ = write!(out, "[{}]", parts.join(";"));
        }
        NodeKind::Scalar(scalar) => {
            let _ = write!(out, "{:?}", scalar.value);
        }
        NodeKind::Empty => out.push('~'),
    }
    out
}

fn comments(source: &str) -> Vec<String> {
    let tree = parse(source);
    let mut found: Vec<String> = tree
        .tokens
        .iter()
        .filter(|token| token.kind == lcl::syntax::TokenKind::Comment)
        .map(|token| token.span.text(&tree.source).trim_end().to_owned())
        .collect();
    found.sort();
    found
}

/// The formatted text keeps the meaning and the comments, and formats to itself.
fn assert_canonical(source: &str, name: &str) -> String {
    let formatted = format(source).unwrap_or_else(|errors| panic!("{name}: {errors:?}"));
    let again = format(&formatted).expect("a formatted document parses");
    assert_eq!(
        again, formatted,
        "{name}: formatting twice changes the text"
    );
    let before = parse(source);
    let after = parse(&formatted);
    assert!(
        after
            .diagnostics
            .iter()
            .all(|d| d.severity != lcl::Severity::Error),
        "{name}: {:?}",
        after.diagnostics
    );
    assert_eq!(
        meaning(&after.root),
        meaning(&before.root),
        "{name}: the meaning changed\n{formatted}"
    );
    assert_eq!(
        comments(&formatted),
        comments(source),
        "{name}: a comment was lost"
    );
    formatted
}

#[test]
fn every_fixture_that_parses_keeps_its_meaning_and_its_comments() {
    let mut formatted = 0;
    for file in fixtures() {
        let source = std::fs::read_to_string(&file).expect("the fixture reads");
        if format(&source).is_err() {
            continue;
        }
        let name = file
            .parent()
            .and_then(Path::file_name)
            .unwrap()
            .to_string_lossy()
            .into_owned();
        let text = assert_canonical(&source, &name);
        let codes =
            |text: &str| -> Vec<&'static str> { lcl::check(text).iter().map(|d| d.code).collect() };
        assert_eq!(
            codes(&text),
            codes(&source),
            "{name}: the diagnostics changed"
        );
        assert_eq!(
            lcl::compile(&text).plan.is_some(),
            lcl::compile(&source).plan.is_some(),
            "{name}"
        );
        formatted += 1;
    }
    // The fixtures the parser refuses are not formatted: 13 to 19, and 41, all of YAML. The
    // others are 107 documents and the twin of XML of fixture 2.
    assert_eq!(formatted, 109);
}

#[test]
fn a_hand_written_document_takes_the_canonical_form() {
    let fixture = Path::new(env!("CARGO_MANIFEST_DIR"))
        .join("../../tests/fixtures/valid/02-comments-and-layout/document.lcl");
    let source = std::fs::read_to_string(fixture).expect("the fixture reads");
    let expected = include_str!("format/02-comments-and-layout.lcl");
    assert_eq!(format(&source).expect("it parses"), expected);
}

#[test]
fn keys_take_the_order_of_the_schema_with_their_comments() {
    let source = "\
# The story first, by habit.
stories:
  - scenes:
      - actions: [] # nothing yet
        id: one
    id: main

document:
  title: Order # a title
  id: order
lcl: 1.0
";
    // The blank line the author left before `document:` moves with it.
    let expected = "\
lcl: 1.0

document:
  id: order
  title: Order # a title
# The story first, by habit.
stories:
  - id: main
    scenes:
      - id: one
        actions: [] # nothing yet
";
    assert_eq!(assert_canonical(source, "order"), expected);
}

#[test]
fn the_title_of_a_scene_comes_right_after_its_identifier() {
    let source = "\
lcl: 1.0
document: {id: titled, title: Titled}
stories:
  - id: main
    scenes:
      - id: one
        actions: []
        title: What TCP/IP implements
";
    let expected = "\
lcl: 1.0
document: {id: titled, title: Titled}
stories:
  - id: main
    scenes:
      - id: one
        title: What TCP/IP implements
        actions: []
";
    assert_eq!(assert_canonical(source, "scene title"), expected);
}

#[test]
fn quotes_are_kept_only_where_the_parser_needs_them() {
    let source = "lcl: 1.0\ndocument:\n  id: 'quotes'\n  title: \"A \\u2192 B\"\nviews:\n  - id: v\n    kind: canvas\n    background: \"#FFFFFF\"\n    appearances:\n      - {id: note, text: 'one, two'}\n      - {id: other, text: \"key: value\"}\n";
    let formatted = assert_canonical(source, "quotes");
    assert!(formatted.contains("  id: quotes\n"), "{formatted}");
    assert!(formatted.contains("  title: A → B\n"), "{formatted}");
    assert!(formatted.contains("background: \"#FFFFFF\""), "{formatted}");
    assert!(
        formatted.contains("{id: note, text: \"one, two\"}"),
        "{formatted}"
    );
    assert!(
        formatted.contains("{id: other, text: \"key: value\"}"),
        "{formatted}"
    );
}

#[test]
fn a_block_scalar_keeps_its_lines_and_its_inner_indentation() {
    let source = "lcl: 1.0\ndocument:\n    id: x\n    title: y\n    description: |\n        First line.\n\n\n          Indented, after two blank lines.\n";
    let formatted = assert_canonical(source, "block");
    assert!(
        formatted.ends_with(
            "  description: |\n    First line.\n\n\n      Indented, after two blank lines.\n"
        ),
        "{formatted:?}"
    );
}

#[test]
fn a_block_scalar_keeps_the_blank_lines_at_its_start_and_those_its_chomping_keeps() {
    // Found by the fuzzer: a blank line before the first line of a block is a line feed of
    // its value, and the formatter dropped it.
    // With `+`, the blank lines after the last line are line feeds of the value too, before
    // the next key and at the end of the file.
    for (header, after) in [
        (">-", ""),
        ("|", ""),
        ("|+", "\n\n  language: en\n"),
        ("|+", "\n\n"),
    ] {
        let source = format!(
            "lcl: 1.0\ndocument:\n  id: x\n  title: y\n  description: {header}\n\n\n    The text.\n{after}"
        );
        assert_canonical(&source, &format!("{header} then {after:?}"));
    }
}

#[test]
fn a_document_the_parser_refuses_is_not_formatted() {
    let errors = format("lcl: 1.0\ndocument:\n\tid: x\n").expect_err("a tab is refused");
    assert_eq!(errors[0].code, "LCL-P008");
}

/// A small generator of text, so the test needs no dependency and gives the same inputs on
/// every run.
struct Random(u64);

impl Random {
    fn next(&mut self) -> usize {
        self.0 ^= self.0 << 13;
        self.0 ^= self.0 >> 7;
        self.0 ^= self.0 << 17;
        usize::try_from(self.0 % 1_000_003).expect("small")
    }
}

#[test]
fn any_text_the_parser_accepts_formats_to_the_same_meaning() {
    let pieces = [
        "a",
        "key",
        "id",
        "title",
        ": ",
        "- ",
        "\n",
        "\n",
        "  ",
        "    ",
        " # c",
        "\n# own\n",
        "[",
        "]",
        "{",
        "}",
        ", ",
        "'q'",
        "\"d\\n\"",
        "|\n",
        ">-\n",
        "é",
        "→",
        "=1 + h",
        "0.5s",
        "x y",
        "#",
        "''",
        "\n\n",
    ];
    let mut random = Random(0x9e37_79b9_7f4a_7c15);
    let mut accepted = 0;
    for _ in 0..20_000 {
        let length = random.next() % 30;
        let source: String = (0..length)
            .map(|_| pieces[random.next() % pieces.len()])
            .collect();
        if format(&source).is_ok() {
            assert_canonical(&source, &format!("{source:?}"));
            accepted += 1;
        }
    }
    assert!(accepted > 500, "only {accepted} random texts parsed");
}
