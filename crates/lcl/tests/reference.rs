//! The examples of `docs/reference/diagnostics.md` are run: under each code of a built pass,
//! every `yaml` or `xml` block is compiled, in the spelling its first character says, and
//! what the compiler reports must equal the `text` block
//! that follows it. A page whose examples drift from the compiler fails this test. Each
//! example is compiled as a document alone in an empty folder, so a path names no file,
//! unless an `mmd` block comes before it: that block is then the text of every Mermaid file
//! the example names. A block written ```` ```yaml title="<path>" ```` or
//! ```` ```xml title="<path>" ```` before it is the one file of its folder, at that path, such
//! as a library of the author's own, a Draw.io file or an SVG drawing; a block written
//! ```` ```base64 title="<path>" ```` is the one file of its folder, its bytes in base 64, such
//! as a picture, and one written ```` ```listed title="<path>" ```` a file the folder lists
//! without giving what it holds, as a browser that listed a folder. The example of
//! `LCL-R063` is compiled as the WebAssembly module compiles it before a page gives it a set:
//! with the sets compiled in hidden.

use std::fmt::Write as _;
use std::path::Path;

use lcl::resolution::Package;
use lcl::{Diagnostic, LineIndex};

/// The folder of an example: it holds no file.
struct Empty;

impl Package for Empty {
    fn contains(&self, _path: &str) -> bool {
        false
    }
}

/// The folder of an example that follows an `mmd` block: every `.mmd` path is that text.
struct Mermaid<'a>(&'a str);

impl Package for Mermaid<'_> {
    fn contains(&self, path: &str) -> bool {
        Path::new(path)
            .extension()
            .is_some_and(|extension| extension.eq_ignore_ascii_case("mmd"))
    }

    fn text(&self, path: &str, limit: usize) -> lcl::resolution::Text {
        if self.contains(path) {
            lcl::resolution::Text::of(self.0.as_bytes(), limit)
        } else {
            lcl::resolution::Text::NotGiven
        }
    }
}

/// The folder of an example that follows a block with a title: it holds that one file.
struct One<'a> {
    path: &'a str,
    text: &'a str,
    bytes: Vec<u8>,
    /// False for a file the folder lists without giving its text or its bytes.
    given: bool,
}

impl Package for One<'_> {
    fn contains(&self, path: &str) -> bool {
        path == self.path
    }

    fn text(&self, path: &str, limit: usize) -> lcl::resolution::Text {
        if self.given && self.contains(path) {
            lcl::resolution::Text::of(self.text.as_bytes(), limit)
        } else {
            lcl::resolution::Text::NotGiven
        }
    }

    fn bytes(&self, path: &str, limit: usize) -> lcl::resolution::Bytes {
        if self.given && self.contains(path) {
            lcl::resolution::Bytes::of(&self.bytes, limit)
        } else {
            lcl::resolution::Bytes::NotGiven
        }
    }
}

/// The bytes of a text in base 64, its line breaks left out.
fn decode(text: &str) -> Vec<u8> {
    const ALPHABET: &[u8] = b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    let (mut bytes, mut bits, mut count) = (Vec::new(), 0u32, 0);
    for character in text
        .bytes()
        .filter(|c| !c.is_ascii_whitespace() && *c != b'=')
    {
        let value = ALPHABET
            .iter()
            .position(|&a| a == character)
            .expect("base 64");
        bits = (bits << 6) | u32::try_from(value).expect("under 64");
        count += 6;
        if count >= 8 {
            count -= 8;
            bytes.push(u8::try_from((bits >> count) & 0xFF).expect("a byte"));
        }
    }
    bytes
}

/// The form the reference shows a diagnostic in.
fn show(source: &str, index: &LineIndex, diagnostic: &Diagnostic) -> String {
    let at = index.position(source, diagnostic.span.start);
    let mut text = format!(
        "{} {} at {}:{}: {}\n",
        diagnostic.severity.as_str(),
        diagnostic.code,
        at.line,
        at.column,
        diagnostic.message
    );
    for related in &diagnostic.related {
        let at = index.position(source, related.span.start);
        let _ = writeln!(
            text,
            "  related at {}:{}: {}",
            at.line, at.column, related.message
        );
    }
    match diagnostic.fix.as_deref() {
        Some("") => text.push_str("  fix: remove it\n"),
        Some(replacement) => {
            let replacement = replacement.replace('\n', "\\n");
            let _ = writeln!(text, "  fix: replace it with `{replacement}`");
        }
        None => {}
    }
    text
}

fn pass_of(code: &str) -> &'static str {
    match code.as_bytes().get(4) {
        Some(b'P') => "parse",
        Some(b'S') => "schema",
        Some(b'R') => "resolution",
        Some(b'V') => "semantic",
        Some(b'D') => "didactic",
        _ => "lowering",
    }
}

/// The fenced blocks of the page, each with the code of the entry it is in.
fn blocks(page: &str) -> Vec<(String, String, String)> {
    let mut found = Vec::new();
    let mut code = String::new();
    let mut lines = page.lines();
    while let Some(line) = lines.next() {
        if let Some(rest) = line.strip_prefix("### `") {
            rest.split('`')
                .next()
                .unwrap_or_default()
                .clone_into(&mut code);
        } else if let Some(language) = line.strip_prefix("```") {
            let mut body = String::new();
            for inner in lines.by_ref() {
                if inner == "```" {
                    break;
                }
                body.push_str(inner);
                body.push('\n');
            }
            found.push((code.clone(), language.to_owned(), body));
        } else if line.starts_with("## ") {
            code.clear();
        }
    }
    found
}

#[test]
fn every_example_of_a_built_stage_gives_what_the_page_shows() {
    let path = Path::new(env!("CARGO_MANIFEST_DIR")).join("../../docs/reference/diagnostics.md");
    let page = std::fs::read_to_string(path).expect("the reference of diagnostics exists");
    let found = blocks(&page);
    let mut checked = 0;
    let mut failures = String::new();
    for (at, pair) in found.windows(2).enumerate() {
        let [
            (code, language, source),
            (next_code, next_language, expected),
        ] = pair
        else {
            continue;
        };
        let before = at
            .checked_sub(1)
            .and_then(|before| found.get(before))
            .filter(|(before_code, _, _)| before_code == code);
        let mermaid = before
            .filter(|(_, before_language, _)| before_language == "mmd")
            .map(|(_, _, text)| text.as_str());
        let one = before.and_then(|(_, before_language, text)| {
            if let Some(path) = before_language
                .strip_prefix("base64 title=\"")
                .and_then(|rest| rest.strip_suffix('"'))
            {
                let bytes = decode(text);
                return Some(One {
                    path,
                    text: "",
                    bytes,
                    given: true,
                });
            }
            if let Some(path) = before_language
                .strip_prefix("listed title=\"")
                .and_then(|rest| rest.strip_suffix('"'))
            {
                return Some(One {
                    path,
                    text: "",
                    bytes: Vec::new(),
                    given: false,
                });
            }
            let path = before_language
                .strip_prefix("yaml title=\"")
                .or_else(|| before_language.strip_prefix("xml title=\""))?
                .strip_suffix('"')?;
            Some(One {
                path,
                text,
                bytes: text.as_bytes().to_vec(),
                given: true,
            })
        });
        let document = language == "yaml" || language == "xml";
        if code.is_empty() || !document || next_language != "text" || code != next_code {
            continue;
        }
        if !lcl::PASSES.contains(&pass_of(code)) {
            continue;
        }
        let index = LineIndex::new(source);
        lcl::assets::hide_compiled(code == "LCL-R063");
        let diagnostics = match (mermaid, &one) {
            (Some(text), _) => lcl::check_in(source, &Mermaid(text)),
            (None, Some(one)) => lcl::check_in(source, one),
            (None, None) => lcl::check_in(source, &Empty),
        };
        lcl::assets::hide_compiled(false);
        let actual: String = diagnostics
            .iter()
            .map(|d| show(source, &index, d))
            .collect();
        if !diagnostics.iter().any(|d| d.code == code) {
            let _ = writeln!(
                failures,
                "{code}: the example does not give {code}:\n{source}"
            );
        }
        if &actual != expected {
            let _ = writeln!(
                failures,
                "{code}:\n{source}--- the page shows\n{expected}--- the compiler gives\n{actual}"
            );
        }
        checked += 1;
    }
    assert!(failures.is_empty(), "{failures}");
    assert!(checked >= 14, "only {checked} examples were found");
}
