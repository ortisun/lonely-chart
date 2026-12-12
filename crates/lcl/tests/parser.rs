//! The parser on its own: values, lossless edits and hostile input (design 1, verifications
//! 1, 2 and 4).

use lcl::syntax::{NodeKind, ScalarStyle, TokenKind};
use lcl::{Span, parse};

fn fixture(name: &str) -> String {
    let path = format!(
        "{}/../../tests/fixtures/{name}/document.lcl",
        env!("CARGO_MANIFEST_DIR")
    );
    std::fs::read_to_string(path).unwrap()
}

fn value(source: &str, path: &[&str]) -> String {
    let tree = parse(source);
    let mut node = &tree.root;
    for key in path {
        node = node.get(key).unwrap_or_else(|| panic!("no key {key}"));
    }
    node.scalar().expect("a scalar").value.clone()
}

#[test]
fn scalars_are_read_with_their_quotes_escapes_and_folding() {
    let source = fixture("valid/02-comments-and-layout");
    let tree = parse(&source);
    assert!(tree.diagnostics.is_empty(), "{:?}", tree.diagnostics);
    assert_eq!(
        value(&source, &["document", "title"]),
        "Comments, quotes and layout"
    );
    let entities = tree
        .root
        .get("model")
        .unwrap()
        .get("entities")
        .unwrap()
        .items()
        .unwrap();
    let sender = &entities[0];
    assert_eq!(
        sender.get("title").unwrap().scalar().unwrap().value,
        "Sender \u{2192} network"
    );
    let literal = sender.get("description").unwrap().scalar().unwrap();
    assert_eq!(literal.style, ScalarStyle::Literal);
    assert_eq!(
        literal.value,
        "A literal block scalar keeps its line breaks.\n  And its inner indentation.\n"
    );
    let folded = entities[1].get("description").unwrap().scalar().unwrap();
    assert_eq!(folded.style, ScalarStyle::Folded);
    assert_eq!(
        folded.value,
        "A folded block scalar joins these lines with a space."
    );
    assert_eq!(
        entities[1].get("title").unwrap().scalar().unwrap().value,
        "Receiver"
    );
}

#[test]
fn a_sequence_at_the_indentation_of_its_key_belongs_to_the_key() {
    let source = fixture("valid/02-comments-and-layout");
    let tree = parse(&source);
    let views = tree.root.get("views").unwrap().items().unwrap();
    assert_eq!(views.len(), 1);
    assert_eq!(
        views[0].get("appearances").unwrap().items().unwrap().len(),
        3
    );
}

#[test]
fn every_value_is_text_until_a_schema_reads_it() {
    let source = fixture("valid/07-scalars-typed-by-schema");
    assert_eq!(value(&source, &["document", "title"]), "no");
    assert_eq!(value(&source, &["lcl"]), "1.0");
    let tree = parse(&source);
    let titles: Vec<String> = tree
        .root
        .get("model")
        .unwrap()
        .get("entities")
        .unwrap()
        .items()
        .unwrap()
        .iter()
        .map(|entity| entity.get("title").unwrap().scalar().unwrap().value.clone())
        .collect();
    assert_eq!(
        titles,
        ["1.0", "null", "on", "=MC² for beginners", "#1 in the list"]
    );
}

#[test]
fn an_empty_value_keeps_the_comment_that_follows_it() {
    let source = fixture("invalid/25-color-read-as-comment");
    let tree = parse(&source);
    let appearance = &tree.root.get("views").unwrap().items().unwrap()[0]
        .get("appearances")
        .unwrap()
        .items()
        .unwrap()[0];
    let entry = appearance
        .entries()
        .unwrap()
        .iter()
        .find(|entry| entry.key.name == "fill")
        .unwrap();
    assert!(entry.value.is_empty());
    assert_eq!(
        entry.trailing_comment.map(|span| span.text(&source)),
        Some("#1F6FEB")
    );
}

#[test]
fn an_edit_of_one_value_changes_only_its_bytes() {
    let source = fixture("valid/02-comments-and-layout");
    let tree = parse(&source);
    let title = tree.root.get("document").unwrap().get("title").unwrap();
    let edited = tree.replace(title.span, "'Comments and layout, edited'");
    assert!(edited.diagnostics.is_empty());
    let before = &source[..title.span.start];
    let after = &source[title.span.end..];
    assert!(edited.source.starts_with(before) && edited.source.ends_with(after));
    assert_eq!(
        edited
            .root
            .get("document")
            .unwrap()
            .get("title")
            .unwrap()
            .scalar()
            .unwrap()
            .value,
        "Comments and layout, edited"
    );
    assert_eq!(edited.to_text(), edited.source);
}

#[test]
fn deep_nesting_is_refused_without_exhausting_the_stack() {
    for depth in [65, 1_000, 100_000] {
        let source = format!("a: {}{}\n", "[".repeat(depth), "]".repeat(depth));
        let tree = parse(&source);
        assert_eq!(
            tree.diagnostics
                .iter()
                .filter(|d| d.code == "LCL-P011")
                .count(),
            1,
            "depth {depth}"
        );
        assert_eq!(tree.to_text(), source);
    }
    let mut block = String::new();
    for level in 0..200 {
        block.push_str(&" ".repeat(level));
        block.push_str("k:\n");
    }
    let tree = parse(&block);
    assert!(tree.diagnostics.iter().any(|d| d.code == "LCL-P011"));
    assert_eq!(tree.to_text(), block);
}

#[test]
fn a_file_over_the_size_limit_is_refused_before_it_is_read() {
    let source = "a: b\n".repeat(lcl::syntax::MAX_FILE_BYTES / 5 + 1);
    let tree = parse(&source);
    assert_eq!(tree.diagnostics[0].code, "LCL-P012");
    assert_eq!(tree.to_text(), source);
}

#[test]
fn text_that_is_not_utf8_is_reported() {
    let tree = lcl::parse_bytes(b"lcl: 1.0\ndocument:\n  title: caf\xe9\n");
    assert_eq!(tree.diagnostics[0].code, "LCL-P015");
    assert_eq!(tree.diagnostics[0].span, Span::empty(31));
}

#[test]
fn flow_collections_and_their_keys_are_read() {
    let tree = parse("a: {id: x, at: [1, =h * 2], text: \"one, two\"}\n");
    assert!(tree.diagnostics.is_empty(), "{:?}", tree.diagnostics);
    let a = tree.root.get("a").unwrap();
    assert!(matches!(a.kind, NodeKind::Mapping { flow: true, .. }));
    let at: Vec<&str> = a
        .get("at")
        .unwrap()
        .items()
        .unwrap()
        .iter()
        .map(|n| n.scalar().unwrap().value.as_str())
        .collect();
    assert_eq!(at, ["1", "=h * 2"]);
    assert_eq!(a.get("text").unwrap().scalar().unwrap().value, "one, two");
}

/// A small generator of text, so the test needs no dependency and gives the same inputs on
/// every run.
struct Random(u64);

impl Random {
    fn next(&mut self) -> u64 {
        self.0 ^= self.0 << 13;
        self.0 ^= self.0 >> 7;
        self.0 ^= self.0 << 17;
        self.0
    }
}

#[test]
fn any_text_parses_without_panic_and_comes_back_whole() {
    let pieces = [
        "a", "key", ": ", ":", "- ", "-", "\n", "\r\n", "  ", "\t", "#", " # c", "[", "]", "{",
        "}", ",", "'", "\"", "\\", "|", ">-", "&x ", "*x", "!!str ", "---", "...", "%Y", "? ", "é",
        "→", "=1 + h", "0.5s", "\u{feff}",
    ];
    let mut random = Random(0x2545_f491_4f6c_dd1d);
    for _ in 0..5_000 {
        let length = usize::try_from(random.next() % 40).unwrap();
        let source: String = (0..length)
            .map(|_| pieces[usize::try_from(random.next() % pieces.len() as u64).unwrap()])
            .collect();
        let tree = parse(&source);
        assert_eq!(tree.to_text(), source, "{source:?}");
        let mut at = 0;
        for token in &tree.tokens {
            assert_eq!(token.span.start, at, "{source:?}");
            at = token.span.end;
        }
        assert_eq!(at, source.len(), "{source:?}");
        for diagnostic in &tree.diagnostics {
            assert!(
                diagnostic.span.end <= source.len()
                    && source.is_char_boundary(diagnostic.span.start),
                "{source:?}"
            );
        }
        let _ = tree
            .tokens
            .iter()
            .filter(|token| token.kind == TokenKind::Skipped)
            .count();
    }
}

fn codes(source: &str) -> Vec<&'static str> {
    parse(source)
        .diagnostics
        .iter()
        .map(|diagnostic| diagnostic.code)
        .collect()
}

#[test]
fn a_complex_key_is_reported_once_with_its_value_line() {
    assert_eq!(codes("a:\n  ? [x, y]\n  : 1\n  b: 2\n"), ["LCL-P006"]);
}

#[test]
fn the_lines_that_continue_an_open_collection_are_not_reported_again() {
    assert_eq!(codes("size: [1920,\n  1080]\nnext: 1\n"), ["LCL-P010"]);
    assert_eq!(
        codes("a: {x: [1,\n    2],\n    y: 3}\nb: 1\n"),
        ["LCL-P010"]
    );
    let tree = parse("size: [1920,\n  1080]\nnext: 1\n");
    assert!(tree.root.get("next").is_some());
}

#[test]
fn a_continued_text_gets_no_fix_when_one_line_would_change_its_meaning() {
    let tree = parse("a:\n  b: 1\n    c: 2\n");
    let continued = tree
        .diagnostics
        .iter()
        .find(|d| d.code == "LCL-P009")
        .unwrap();
    assert_eq!(continued.fix, None);
    let tree = parse("title: one\n  two\n");
    assert_eq!(tree.diagnostics[0].fix.as_deref(), Some("one two"));
}

/// A document of `count + 1` errors: `title` continues on the next line without a block
/// indicator (`LCL-P009`), and each of `count` lines indented by a tab holds a `: ` inside that
/// text (`LCL-P016`).
fn with_tab_errors(count: usize) -> String {
    let mut text = String::from("lcl: 1.0\ntitle: x\n");
    for line in 0..count {
        text.extend(["\tk", &line.to_string(), ": v\n"]);
    }
    text
}

#[test]
fn a_document_reports_at_most_the_limit_of_diagnostics_and_says_how_many_more_it_has() {
    let diagnostics = lcl::check(&with_tab_errors(150)); // 151 errors
    assert_eq!(diagnostics.len(), lcl::MAX_DIAGNOSTICS + 1);
    assert!(
        diagnostics[..lcl::MAX_DIAGNOSTICS]
            .iter()
            .all(|diagnostic| diagnostic.code != "LCL-P017")
    );
    let last = diagnostics.last().expect("a last diagnostic");
    assert_eq!(last.code, "LCL-P017");
    assert_eq!(last.severity, lcl::Severity::Info);
    assert_eq!(
        last.message,
        "This document has 51 more problems that are not shown. Correct the ones above and check it again."
    );
    // It points where the first problem not shown starts, after every problem shown.
    assert!(last.span.start > diagnostics[lcl::MAX_DIAGNOSTICS - 1].span.start);
}

#[test]
fn a_document_at_the_limit_of_diagnostics_reports_them_all() {
    let diagnostics = lcl::check(&with_tab_errors(lcl::MAX_DIAGNOSTICS - 1));
    assert_eq!(diagnostics.len(), lcl::MAX_DIAGNOSTICS);
    assert!(
        diagnostics
            .iter()
            .all(|diagnostic| diagnostic.code != "LCL-P017")
    );
}

/// A valid document with `warnings` unknown entries under `ext:`, a warning each
/// (`LCL-S011`), and after them a story that reveals a name that does not exist, one error.
fn with_warnings_then_an_error(warnings: usize) -> String {
    let mut text = String::from(
        "lcl: 1.0\ndocument:\n  id: hidden\n  title: An error past the limit\n  language: en\n\nmodel:\n  entities:\n    - {id: draft, title: Draft}\n\next:\n",
    );
    for entry in 0..warnings {
        text.extend(["  plugin-", &entry.to_string(), ": {}\n"]);
    }
    text.push_str("\nstories:\n  - id: main\n    scenes:\n      - id: one\n        actions:\n          - {reveal: nothing-named-this}\n");
    text
}

#[test]
fn the_limit_of_diagnostics_never_hides_an_error() {
    let diagnostics = lcl::check(&with_warnings_then_an_error(120));
    assert_eq!(diagnostics.len(), lcl::MAX_DIAGNOSTICS + 1);
    let errors = diagnostics
        .iter()
        .filter(|diagnostic| diagnostic.severity == lcl::Severity::Error)
        .count();
    assert_eq!(errors, 1, "the error after 120 warnings is kept");
    // The kept ones are still in the order of their place in the file, the count last.
    let kept = &diagnostics[..lcl::MAX_DIAGNOSTICS];
    assert!(
        kept.windows(2)
            .all(|pair| pair[0].span.start <= pair[1].span.start)
    );
    assert_eq!(
        diagnostics
            .last()
            .map(|diagnostic| diagnostic.message.as_str()),
        Some(
            "This document has 21 more problems that are not shown. Correct the ones above and check it again."
        )
    );
}

/// Each escape whose digits would end inside a character of several bytes, as the fuzzer
/// made with a byte-order mark after `\u` (seed 2026, mutant 34,749).
#[test]
fn an_escape_cut_by_a_character_of_several_bytes_is_refused_without_a_panic() {
    for escape in [
        "\\u\u{feff}",
        "\\x\u{e9}",
        "\\U0\u{2192}1",
        "\\u12\u{1f600}",
    ] {
        let source = format!("title: \"a {escape} b\"\n");
        let tree = parse(&source);
        let refused = tree
            .diagnostics
            .iter()
            .find(|diagnostic| {
                diagnostic
                    .message
                    .contains("is not an escape that YAML knows")
            })
            .unwrap_or_else(|| panic!("{escape:?}: {:?}", tree.diagnostics));
        assert!(
            source.is_char_boundary(refused.span.start)
                && source.is_char_boundary(refused.span.end),
            "{escape:?}: {:?}",
            refused.span
        );
    }
}
