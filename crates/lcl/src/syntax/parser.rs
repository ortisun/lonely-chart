//! The parser of the LCL subset of YAML (design 3).
//!
//! It reads block mappings and sequences by indentation, flow collections on one line, the
//! three styles of scalar, block scalars and comments. It reports every construct that the
//! subset refuses and goes on, so an author sees every refusal in one pass (design 3,
//! decision 2). The limits of design 3, contract 2, are checked as the text is read.

// A parser by recursive descent reads one construct a function, and a few constructs are long.
#![allow(clippy::too_many_lines)]

use std::collections::{BTreeMap, HashMap, HashSet};

use super::{Entry, Key, Node, NodeKind, Scalar, ScalarStyle, SyntaxTree, Token, TokenKind};
use crate::diagnostic::Diagnostic;
use crate::span::Span;

/// The deepest nesting of collections, where the root mapping is level 1.
pub const MAX_DEPTH: usize = 64;
/// The largest file, in bytes.
pub const MAX_FILE_BYTES: usize = 8 * 1024 * 1024;
/// The longest scalar, in bytes.
pub const MAX_SCALAR_BYTES: usize = 1024 * 1024;

/// The diagnostic `LCL-P012` of a file of `size` bytes, larger than [`MAX_FILE_BYTES`]. A
/// reader that learns the size of a file before reading it gives this instead of reading a
/// file the parser would refuse.
///
/// ```
/// let diagnostic = lcl::syntax::file_too_large(9_000_000);
/// assert_eq!(diagnostic.code, "LCL-P012");
/// assert_eq!(
///     diagnostic.message,
///     "The file has 9000000 bytes, and the limit is 8388608. Split the document into layers."
/// );
/// ```
#[must_use]
pub fn file_too_large(size: u64) -> Diagnostic {
    let message = format!(
        "The file has {size} bytes, and the limit is {MAX_FILE_BYTES}. Split the document into layers."
    );
    Diagnostic::error("LCL-P012", Span::empty(0), message)
}

const UNEXPECTED: &str = "LCL-P016";

pub(super) struct Parser<'a> {
    src: &'a str,
    bytes: &'a [u8],
    /// The end of the text that is parsed. A document marker after content moves it back.
    end: usize,
    pos: usize,
    content_seen: bool,
    tokens: BTreeMap<usize, Token>,
    diagnostics: Vec<Diagnostic>,
    reported: HashSet<(&'static str, usize)>,
    anchors: HashMap<String, (Span, Span)>,
    /// True after a `?` line, so that its `: value` line is not reported a second time.
    after_complex_key: bool,
    /// The start of the line of the last `LCL-P010`, so that a collection around an open one
    /// is not reported as well.
    open_flow_line: Option<usize>,
}

#[derive(Clone, Copy, PartialEq, Eq)]
enum Chomp {
    Clip,
    Strip,
    Keep,
}

fn is_blank(byte: u8) -> bool {
    byte == b' ' || byte == b'\t'
}

/// True when `name` is a plain name: lowercase letters a to z, digits and hyphens, starting
/// with a letter (design 3, decisions 4 and 6).
#[must_use]
pub fn is_name(name: &str) -> bool {
    let mut chars = name.chars();
    chars.next().is_some_and(|first| first.is_ascii_lowercase())
        && chars.all(|c| c.is_ascii_lowercase() || c.is_ascii_digit() || c == '-')
}

impl<'a> Parser<'a> {
    pub(super) fn new(src: &'a str) -> Self {
        Self {
            src,
            bytes: src.as_bytes(),
            end: src.len(),
            pos: 0,
            content_seen: false,
            tokens: BTreeMap::new(),
            diagnostics: Vec::new(),
            reported: HashSet::new(),
            anchors: HashMap::new(),
            after_complex_key: false,
            open_flow_line: None,
        }
    }

    pub(super) fn run(mut self) -> SyntaxTree {
        if self.src.len() > MAX_FILE_BYTES {
            self.report(file_too_large(self.src.len() as u64));
            self.end = 0;
            return self.finish(Node {
                span: Span::empty(0),
                kind: NodeKind::Empty,
            });
        }
        let mut from = 0;
        if self.src.starts_with('\u{feff}') {
            self.emit(TokenKind::ByteOrderMark, 0, 3);
            from = 3;
        }
        self.pos = from;
        let root = self.parse_block_node(from, -1, 1, false);
        let mut line = if root.is_empty() {
            self.end
        } else {
            self.next_line_start(self.pos)
        };
        while let Some(start) = self.next_content_line(line) {
            let at = self.enter_line(start);
            let content_end = self.trimmed_line_end(at);
            self.report(Diagnostic::error(
                UNEXPECTED,
                Span::new(at, content_end),
                "This line does not fit the structure above it. Check its indentation.",
            ));
            line = self.next_line_start(start);
        }
        self.finish(root)
    }

    fn finish(mut self, root: Node) -> SyntaxTree {
        let mut tokens = Vec::with_capacity(self.tokens.len() * 2);
        let mut at = 0;
        let found: Vec<Token> = std::mem::take(&mut self.tokens).into_values().collect();
        for token in found {
            if token.span.start < at {
                continue;
            }
            fill(self.src, at, token.span.start, &mut tokens);
            tokens.push(token);
            at = token.span.end;
        }
        fill(self.src, at, self.src.len(), &mut tokens);
        crate::diagnostic::sort(&mut self.diagnostics);
        SyntaxTree {
            syntax: super::Syntax::Yaml,
            source: self.src.to_owned(),
            tokens,
            root,
            diagnostics: self.diagnostics,
        }
    }

    // ------------------------------------------------------------------ lines

    fn peek(&self, at: usize) -> Option<u8> {
        (at < self.end).then(|| self.bytes[at])
    }

    /// The end of the content of the line that holds `at`, before `\r\n` or `\n`.
    fn line_end(&self, at: usize) -> usize {
        let mut end = self.bytes[at.min(self.end)..self.end]
            .iter()
            .position(|&byte| byte == b'\n')
            .map_or(self.end, |offset| at + offset);
        if end > at && self.bytes[end - 1] == b'\r' {
            end -= 1;
        }
        end
    }

    /// The start of the line after the one that holds `at`.
    fn next_line_start(&self, at: usize) -> usize {
        self.bytes[at.min(self.end)..self.end]
            .iter()
            .position(|&byte| byte == b'\n')
            .map_or(self.end, |offset| at + offset + 1)
    }

    fn line_start(&self, at: usize) -> usize {
        self.bytes[..at]
            .iter()
            .rposition(|&byte| byte == b'\n')
            .map_or(0, |offset| offset + 1)
    }

    fn indent(&self, line: usize) -> usize {
        self.bytes[line..self.end]
            .iter()
            .take_while(|&&byte| is_blank(byte))
            .count()
    }

    /// The end of the line's content without trailing blanks.
    fn trimmed_line_end(&self, at: usize) -> usize {
        let mut end = self.line_end(at);
        while end > at && is_blank(self.bytes[end - 1]) {
            end -= 1;
        }
        end
    }

    /// The start of the next line, from `line` on, that holds content. Blank lines and
    /// comment lines are passed over; document markers and directives are reported.
    fn next_content_line(&mut self, mut line: usize) -> Option<usize> {
        while line < self.end {
            let indent = self.indent(line);
            let start = line + indent;
            let end = self.trimmed_line_end(start);
            let rest = &self.src[start..end];
            if rest.is_empty() {
            } else if rest.starts_with('#') {
                self.emit(TokenKind::Comment, start, end);
            } else if indent == 0 && is_marker(rest) {
                self.emit(TokenKind::DocumentMarker, start, start + 3);
                let marker = &rest[..3];
                if self.content_seen {
                    self.report(Diagnostic::error(
                        "LCL-P005",
                        Span::new(start, start + 3),
                        format!("A file holds one document. Move the document after `{marker}` into a file of its own."),
                    ));
                } else {
                    // Before the document, a marker separates nothing: the file still holds
                    // one document, and removing the marker is the whole fix.
                    self.report(
                        Diagnostic::error(
                            "LCL-P005",
                            Span::new(start, start + 3),
                            format!(
                                "An LCL file needs no `{marker}` before its document. Remove it."
                            ),
                        )
                        .with_fix(""),
                    );
                }
                if self.content_seen {
                    self.end = line;
                    return None;
                }
            } else if indent == 0 && rest.starts_with('%') {
                self.emit(TokenKind::Directive, start, end);
                self.report(Diagnostic::error(
                    "LCL-P004",
                    Span::new(start, end),
                    "Directives are not part of LCL. The version of the language is in `lcl:`. Remove this line.",
                ));
            } else {
                self.content_seen = true;
                return Some(line);
            }
            line = self.next_line_start(line);
        }
        None
    }

    /// Move to the first character of a content line, reporting each tab of its indentation.
    fn enter_line(&mut self, line: usize) -> usize {
        let indent = self.indent(line);
        for at in line..line + indent {
            if self.bytes[at] == b'\t' {
                self.report(
                    Diagnostic::error(
                        "LCL-P008",
                        Span::new(at, at + 1),
                        "This line is indented with a tab. LCL, like YAML, indents with spaces only.",
                    )
                    .with_fix("  "),
                );
            }
        }
        line + indent
    }

    fn is_dash(&self, at: usize) -> bool {
        self.peek(at) == Some(b'-')
            && self
                .peek(at + 1)
                .is_none_or(|next| matches!(next, b' ' | b'\t' | b'\n' | b'\r'))
    }

    /// True when a `key:` starts at `at`.
    fn key_at(&self, at: usize) -> bool {
        let end = self.line_end(at);
        match self.peek(at) {
            None | Some(b'[' | b'{' | b'#' | b'|' | b'>') => return false,
            Some(b'?') => {
                return self
                    .peek(at + 1)
                    .is_none_or(|next| is_blank(next) || next == b'\n');
            }
            Some(b'-') if self.is_dash(at) => return false,
            Some(quote @ (b'"' | b'\'')) => {
                let Some(close) = self.bytes[at + 1..end]
                    .iter()
                    .position(|&byte| byte == quote)
                else {
                    return false;
                };
                let after = at + 1 + close + 1;
                return self.peek(after) == Some(b':')
                    && (after + 1 >= end || is_blank(self.bytes[after + 1]));
            }
            _ => {}
        }
        self.find_colon(at, end).is_some()
    }

    /// The offset of the `:` that ends a plain key starting at `at`, before `end`.
    fn find_colon(&self, at: usize, end: usize) -> Option<usize> {
        (at..end).find_map(|i| match self.bytes[i] {
            b'#' if i > at && is_blank(self.bytes[i - 1]) => Some(None),
            b':' if i + 1 >= end || is_blank(self.bytes[i + 1]) => Some(Some(i)),
            _ => None,
        })?
    }

    // ------------------------------------------------------------------ block

    /// A node whose text starts on a later line, from the line `from` on. It belongs to a
    /// parent at indentation `parent` and must be indented more, except a sequence under a
    /// key, which YAML allows at the key's indentation.
    fn parse_block_node(
        &mut self,
        from: usize,
        parent: isize,
        depth: usize,
        same_indent_sequence: bool,
    ) -> Node {
        let Some(line) = self.next_content_line(from) else {
            return Node {
                span: Span::empty(self.pos),
                kind: NodeKind::Empty,
            };
        };
        let indent = self.indent(line);
        let deeper = isize::try_from(indent).is_ok_and(|indent| indent > parent);
        let same = same_indent_sequence
            && isize::try_from(indent).is_ok_and(|indent| indent == parent)
            && self.is_dash(line + indent);
        if !deeper && !same {
            return Node {
                span: Span::empty(self.pos),
                kind: NodeKind::Empty,
            };
        }
        self.pos = self.enter_line(line);
        if self.is_dash(self.pos) {
            self.parse_block_sequence(indent, depth)
        } else if self.key_at(self.pos) {
            self.parse_block_mapping(indent, depth)
        } else {
            self.parse_value(parent, depth, true).0
        }
    }

    fn too_deep_block(&mut self, start: usize, indent: usize, depth: usize) -> Node {
        self.report(Diagnostic::error(
            "LCL-P011",
            Span::new(start, start + 1),
            format!("This collection is nested {depth} levels deep, and the limit is {MAX_DEPTH}. Flatten the structure."),
        ));
        self.pos = self.line_end(start);
        loop {
            let from = self.next_line_start(self.pos);
            match self.next_content_line(from) {
                Some(line) if self.indent(line) >= indent => self.pos = self.line_end(line),
                _ => break,
            }
        }
        Node {
            span: Span::new(start, self.pos),
            kind: NodeKind::Empty,
        }
    }

    /// Find the next line at `indent` that `accept` takes, reporting lines indented deeper.
    fn next_sibling(&mut self, indent: usize, accept: impl Fn(&Self, usize) -> bool) -> bool {
        loop {
            let from = self.next_line_start(self.pos);
            let Some(line) = self.next_content_line(from) else {
                return false;
            };
            let found = self.indent(line);
            if found == indent && accept(self, line + found) {
                self.pos = self.enter_line(line);
                return true;
            }
            if found <= indent {
                return false;
            }
            let at = self.enter_line(line);
            let end = self.trimmed_line_end(at);
            self.report(Diagnostic::error(
                UNEXPECTED,
                Span::new(at, end),
                "This line is indented more than the lines around it. Check its indentation.",
            ));
            self.pos = end;
        }
    }

    fn parse_block_mapping(&mut self, indent: usize, depth: usize) -> Node {
        let start = self.pos;
        if depth > MAX_DEPTH {
            return self.too_deep_block(start, indent, depth);
        }
        let mut entries: Vec<Entry> = Vec::new();
        let mut seen: HashMap<String, Span> = HashMap::new();
        let mut end = start;
        loop {
            if let Some(key) = self.parse_key() {
                let (value, trailing_comment) = self.parse_value(
                    isize::try_from(indent).unwrap_or(isize::MAX),
                    depth + 1,
                    true,
                );
                end = end.max(key.span.end).max(value.span.end);
                self.check_duplicate(&mut seen, &key);
                entries.push(Entry {
                    key,
                    value,
                    trailing_comment,
                });
            } else {
                self.pos = self.line_end(self.pos);
            }
            end = end.max(self.trimmed_end_before(self.pos));
            if !self.next_sibling(indent, |parser, at| !parser.is_dash(at)) {
                break;
            }
        }
        Node {
            span: Span::new(start, end),
            kind: NodeKind::Mapping {
                flow: false,
                entries,
            },
        }
    }

    fn trimmed_end_before(&self, at: usize) -> usize {
        let mut end = at;
        while end > 0 && matches!(self.bytes[end - 1], b' ' | b'\t' | b'\r' | b'\n') {
            end -= 1;
        }
        end
    }

    fn check_duplicate(&mut self, seen: &mut HashMap<String, Span>, key: &Key) {
        if let Some(&first) = seen.get(&key.name) {
            self.report(
                Diagnostic::error(
                    "LCL-P007",
                    key.span,
                    format!(
                        "The key `{}` appears twice in this mapping. Keep one of them.",
                        key.name
                    ),
                )
                .with_related(format!("The first `{}` is here.", key.name), first),
            );
        } else {
            seen.insert(key.name.clone(), key.span);
        }
    }

    /// Read a block key at the current position and its colon. Reports and returns None for a
    /// line that is not `key: value`.
    fn parse_key(&mut self) -> Option<Key> {
        let at = self.pos;
        let end = self.line_end(at);
        let after_complex_key = std::mem::take(&mut self.after_complex_key);
        match self.peek(at) {
            // The value of a complex key, already reported with it.
            Some(b':') if after_complex_key => {
                self.pos = end;
                return None;
            }
            Some(b'?') => {
                self.after_complex_key = true;
                let content_end = self.trimmed_line_end(at);
                self.report(Diagnostic::error(
                    "LCL-P006",
                    Span::new(at, content_end),
                    "Complex keys are not part of LCL. A key is a plain name followed by `:`.",
                ));
                return None;
            }
            Some(b'"' | b'\'') => {
                let node = self.parse_quoted();
                if self.peek(self.pos) != Some(b':') {
                    return self.not_a_key(at);
                }
                let name = node
                    .scalar()
                    .map(|scalar| scalar.value.clone())
                    .unwrap_or_default();
                let mut diagnostic = Diagnostic::error(
                    "LCL-P014",
                    node.span,
                    "A key is a plain name, written without quotes.",
                );
                if is_name(&name) {
                    diagnostic = diagnostic.with_fix(name.clone());
                }
                self.report(diagnostic);
                self.tokens.remove(&node.span.start);
                self.emit(TokenKind::Key, node.span.start, node.span.end);
                self.emit(TokenKind::Colon, self.pos, self.pos + 1);
                self.pos += 1;
                return Some(Key {
                    name,
                    span: node.span,
                });
            }
            _ => {}
        }
        let Some(colon) = self.find_colon(at, end) else {
            return self.not_a_key(at);
        };
        let name = self.src[at..colon].trim_end().to_owned();
        let span = Span::new(at, at + name.len());
        if !is_name(&name) {
            self.report(Diagnostic::error(
                "LCL-P014",
                span,
                format!(
                    "`{name}` is not a plain name. A key has lowercase letters from a to z, digits and hyphens, and starts with a letter."
                ),
            ));
        }
        self.emit(TokenKind::Key, span.start, span.end);
        self.emit(TokenKind::Colon, colon, colon + 1);
        self.pos = colon + 1;
        Some(Key { name, span })
    }

    fn not_a_key(&mut self, at: usize) -> Option<Key> {
        let end = self.trimmed_line_end(at);
        self.report(Diagnostic::error(
            UNEXPECTED,
            Span::new(at, end),
            "This line is not `key: value`. Each line of a mapping starts with a key followed by `:`.",
        ));
        None
    }

    fn parse_block_sequence(&mut self, indent: usize, depth: usize) -> Node {
        let start = self.pos;
        if depth > MAX_DEPTH {
            return self.too_deep_block(start, indent, depth);
        }
        let mut items = Vec::new();
        let mut end = start;
        loop {
            self.emit(TokenKind::Dash, self.pos, self.pos + 1);
            self.pos += 1;
            let (item, _) = self.parse_value(
                isize::try_from(indent).unwrap_or(isize::MAX),
                depth + 1,
                false,
            );
            end = end
                .max(item.span.end)
                .max(self.trimmed_end_before(self.pos))
                .max(start + 1);
            items.push(item);
            if !self.next_sibling(indent, Self::is_dash) {
                break;
            }
        }
        Node {
            span: Span::new(start, end),
            kind: NodeKind::Sequence { flow: false, items },
        }
    }

    fn skip_blanks(&mut self) {
        while self.peek(self.pos).is_some_and(is_blank) {
            self.pos += 1;
        }
    }

    /// The value after `key:` or after `- `, and a comment on that line when the value is
    /// empty. `parent` is the indentation of the mapping or the sequence.
    fn parse_value(
        &mut self,
        parent: isize,
        depth: usize,
        in_mapping: bool,
    ) -> (Node, Option<Span>) {
        self.skip_blanks();
        let mut anchor: Option<(String, Span)> = None;
        loop {
            match self.peek(self.pos) {
                Some(b'&') => {
                    let span = self.read_word(self.pos);
                    let name = self.src[span.start + 1..span.end].to_owned();
                    self.emit(TokenKind::Anchor, span.start, span.end);
                    self.report(
                        Diagnostic::error(
                            "LCL-P001",
                            span,
                            format!(
                                "Anchors are not part of LCL. Remove `&{name}` and write the value in each place that uses it."
                            ),
                        )
                        .with_fix(""),
                    );
                    anchor = Some((name, span));
                }
                Some(b'!') => {
                    let span = self.read_word(self.pos);
                    let tag = span.text(self.src).to_owned();
                    self.emit(TokenKind::Tag, span.start, span.end);
                    self.report(
                        Diagnostic::error(
                            "LCL-P003",
                            span,
                            format!("Tags are not part of LCL, because a value takes its type from its field. Remove `{tag}`."),
                        )
                        .with_fix(""),
                    );
                }
                _ => break,
            }
            let word = self.read_word(self.pos);
            self.pos = word.end;
            self.skip_blanks();
        }
        let line_end = self.line_end(self.pos);
        let column = self.pos - self.line_start(self.pos);
        let mut comment = None;
        let node = match self.peek(self.pos).filter(|_| self.pos < line_end) {
            None | Some(b'#') => {
                if self.pos < line_end {
                    let end = self.trimmed_line_end(self.pos);
                    self.emit(TokenKind::Comment, self.pos, end);
                    comment = Some(Span::new(self.pos, end));
                }
                let from = self.next_line_start(self.pos);
                self.pos = line_end;
                let node = self.parse_block_node(from, parent, depth, in_mapping);
                if !node.is_empty() {
                    comment = None;
                }
                node
            }
            Some(b'*') => self.parse_alias(),
            Some(b'|' | b'>') => self.parse_block_scalar(parent),
            Some(b'[' | b'{') => {
                let node = self.parse_flow(depth);
                self.finish_line();
                node
            }
            Some(b'"' | b'\'') => {
                let node = self.parse_quoted();
                self.finish_line();
                node
            }
            Some(b'-') if self.is_dash(self.pos) && in_mapping => {
                let end = self.trimmed_line_end(self.pos);
                self.report(Diagnostic::error(
                    UNEXPECTED,
                    Span::new(self.pos, end),
                    "A sequence starts on the line after its key, with each item on its own line.",
                ));
                self.pos = line_end;
                Node {
                    span: Span::new(self.pos, self.pos),
                    kind: NodeKind::Empty,
                }
            }
            Some(b'-') if self.is_dash(self.pos) => self.parse_block_sequence(column, depth),
            Some(_) if !in_mapping && self.key_at(self.pos) => {
                self.parse_block_mapping(column, depth)
            }
            Some(_) => self.parse_plain_block(parent),
        };
        if let Some((name, span)) = anchor {
            self.anchors.insert(name, (span, node.span));
        }
        (node, comment)
    }

    /// The span of an anchor, a tag or an alias: from `at` to the next blank, comma or bracket.
    fn read_word(&self, at: usize) -> Span {
        let end = (at + 1..self.end)
            .find(|&i| {
                matches!(
                    self.bytes[i],
                    b' ' | b'\t' | b'\r' | b'\n' | b',' | b']' | b'}'
                )
            })
            .unwrap_or(self.end);
        Span::new(at, end)
    }

    fn parse_alias(&mut self) -> Node {
        let span = self.read_word(self.pos);
        let name = self.src[span.start + 1..span.end].to_owned();
        self.emit(TokenKind::Alias, span.start, span.end);
        let mut diagnostic = Diagnostic::error(
            "LCL-P002",
            span,
            "Aliases are not part of LCL. Write the value here.",
        );
        if let Some(&(anchor, value)) = self.anchors.get(&name) {
            let text = value.text(self.src).to_owned();
            diagnostic.message =
                format!("Aliases are not part of LCL. Write the value here: `{text}`.");
            diagnostic = diagnostic
                .with_related(format!("The anchor `{name}` is defined here."), anchor)
                .with_fix(text);
        }
        self.report(diagnostic);
        self.pos = span.end;
        if !self.in_flow_context() {
            self.finish_line();
        }
        Node {
            span,
            kind: NodeKind::Empty,
        }
    }

    fn in_flow_context(&self) -> bool {
        matches!(self.peek(self.pos), Some(b',' | b']' | b'}'))
    }

    /// After a value on a line, only blanks and a comment may follow.
    fn finish_line(&mut self) {
        self.skip_blanks();
        let end = self.trimmed_line_end(self.pos);
        if self.pos >= end {
            return;
        }
        if self.bytes[self.pos] == b'#' && self.pos > 0 && is_blank(self.bytes[self.pos - 1]) {
            self.emit(TokenKind::Comment, self.pos, end);
        } else {
            let text = self.src[self.pos..end].to_owned();
            self.report(Diagnostic::error(
                UNEXPECTED,
                Span::new(self.pos, end),
                format!("`{text}` follows the value on the same line. Remove it, or start a comment with ` #`."),
            ));
        }
        self.pos = end;
    }

    fn parse_plain_block(&mut self, parent: isize) -> Node {
        let start = self.pos;
        let (first_end, comment) = self.plain_line(start, true);
        let mut pieces = vec![self.src[start..first_end].to_owned()];
        let mut last_end = first_end;
        let mut blank_lines = 0;
        let mut continued = false;
        let mut line = self.next_line_start(start);
        if let Some(comment) = comment {
            self.emit(TokenKind::Comment, comment.start, comment.end);
            self.pos = comment.end;
        } else {
            while line < self.end {
                let indent = self.indent(line);
                let at = line + indent;
                let end = self.trimmed_line_end(at);
                if at == end {
                    blank_lines += 1;
                } else if self.bytes[at] == b'#'
                    || isize::try_from(indent).is_ok_and(|indent| indent <= parent)
                    || (indent == 0 && is_marker(&self.src[at..end]))
                {
                    break;
                } else {
                    let (piece_end, comment) = self.plain_line(at, false);
                    for _ in 0..blank_lines {
                        pieces.push(String::new());
                    }
                    blank_lines = 0;
                    pieces.push(self.src[at..piece_end].to_owned());
                    self.emit(TokenKind::Scalar, at, piece_end);
                    last_end = piece_end;
                    continued = true;
                    if let Some(comment) = comment {
                        self.emit(TokenKind::Comment, comment.start, comment.end);
                        break;
                    }
                }
                line = self.next_line_start(line);
            }
            self.pos = self.line_end(last_end);
        }
        self.emit(TokenKind::Scalar, start, first_end);
        let value = fold_plain(&pieces);
        if continued {
            let one_line = pieces
                .iter()
                .filter(|piece| !piece.is_empty())
                .cloned()
                .collect::<Vec<_>>()
                .join(" ");
            let mut diagnostic = Diagnostic::error(
                "LCL-P009",
                Span::new(start, last_end),
                "This text continues on the next line without a block indicator. Write it on one line, or start a block with `>-`.",
            );
            // Joined on one line, the text must still read as one plain text.
            if !one_line.contains(": ") && !one_line.contains(" #") {
                diagnostic = diagnostic.with_fix(one_line);
            }
            self.report(diagnostic);
        }
        self.check_scalar_length(Span::new(start, last_end), value.len());
        Node {
            span: Span::new(start, last_end),
            kind: NodeKind::Scalar(Scalar {
                value,
                style: ScalarStyle::Plain,
            }),
        }
    }

    /// The end of a plain scalar on one line, and the span of a comment after it. Reports a
    /// `: ` inside the text when `first` (a continuation line is checked the same way).
    fn plain_line(&mut self, at: usize, first: bool) -> (usize, Option<Span>) {
        let end = self.line_end(at);
        let mut stop = end;
        let mut comment = None;
        for i in at..end {
            match self.bytes[i] {
                b'#' if i > at && is_blank(self.bytes[i - 1]) => {
                    stop = i;
                    comment = Some(Span::new(i, self.trimmed_line_end(i)));
                    break;
                }
                b':' if i + 1 >= end || is_blank(self.bytes[i + 1]) => {
                    let _ = first;
                    self.report(Diagnostic::error(
                        UNEXPECTED,
                        Span::new(i, i + 1),
                        "A `: ` inside a text starts a mapping. Quote the text.",
                    ));
                }
                _ => {}
            }
        }
        let mut text_end = stop;
        while text_end > at && is_blank(self.bytes[text_end - 1]) {
            text_end -= 1;
        }
        (text_end, comment)
    }

    fn check_scalar_length(&mut self, span: Span, length: usize) {
        if length > MAX_SCALAR_BYTES {
            self.report(Diagnostic::error(
                "LCL-P013",
                Span::new(span.start, span.start + 1),
                format!("This text has {length} bytes, and the limit is {MAX_SCALAR_BYTES}. Move it into a file of its own."),
            ));
        }
    }

    fn parse_block_scalar(&mut self, parent: isize) -> Node {
        let start = self.pos;
        let literal = self.bytes[start] == b'|';
        let mut chomp = Chomp::Clip;
        let mut explicit = None;
        let mut at = start + 1;
        while let Some(byte) = self.peek(at) {
            match byte {
                b'-' => chomp = Chomp::Strip,
                b'+' => chomp = Chomp::Keep,
                b'1'..=b'9' => explicit = Some(usize::from(byte - b'0')),
                _ => break,
            }
            at += 1;
        }
        self.emit(TokenKind::BlockScalarHeader, start, at);
        self.pos = at;
        self.finish_line();
        let base = usize::try_from(parent.max(0)).unwrap_or(0);
        let mut content_indent =
            explicit.map(|digits| if parent < 0 { digits } else { base + digits });
        let mut lines: Vec<String> = Vec::new();
        let mut trailing_blank = 0;
        let mut end = at;
        let mut line = self.next_line_start(start);
        while line < self.end {
            let indent = self.bytes[line..self.end]
                .iter()
                .take_while(|&&byte| byte == b' ')
                .count();
            let line_end = self.line_end(line);
            let blank = self.src[line..line_end].trim().is_empty();
            if blank {
                trailing_blank += 1;
                line = self.next_line_start(line);
                continue;
            }
            let needed = *content_indent.get_or_insert(indent);
            if indent < needed || isize::try_from(indent).is_ok_and(|indent| indent <= parent) {
                break;
            }
            for _ in 0..trailing_blank {
                lines.push(String::new());
            }
            trailing_blank = 0;
            lines.push(self.src[line + needed..line_end].to_owned());
            self.emit(TokenKind::BlockScalarContent, line, line_end);
            end = line_end;
            line = self.next_line_start(line);
        }
        self.pos = end.max(self.pos);
        let mut value = if literal {
            lines.join("\n")
        } else {
            fold_block(&lines)
        };
        if !value.is_empty() {
            match chomp {
                Chomp::Strip => {}
                Chomp::Clip => value.push('\n'),
                Chomp::Keep => value.push_str(&"\n".repeat(1 + trailing_blank)),
            }
        }
        self.check_scalar_length(Span::new(start, end), value.len());
        let style = if literal {
            ScalarStyle::Literal
        } else {
            ScalarStyle::Folded
        };
        Node {
            span: Span::new(start, end),
            kind: NodeKind::Scalar(Scalar { value, style }),
        }
    }

    // ------------------------------------------------------------------ quoted

    fn parse_quoted(&mut self) -> Node {
        let start = self.pos;
        let quote = self.bytes[start];
        let line_end = self.line_end(start);
        let mut value = String::new();
        let mut at = start + 1;
        let mut closed = false;
        while at < line_end {
            let c = self.src[at..].chars().next().unwrap_or('\0');
            if quote == b'\'' && c == '\'' {
                if self.peek(at + 1) == Some(b'\'') {
                    value.push('\'');
                    at += 2;
                    continue;
                }
                closed = true;
                at += 1;
                break;
            }
            if quote == b'"' && c == '"' {
                closed = true;
                at += 1;
                break;
            }
            if quote == b'"' && c == '\\' {
                at = self.escape(at, line_end, &mut value);
                continue;
            }
            value.push(c);
            at += c.len_utf8();
        }
        if !closed {
            self.report(Diagnostic::error(
                UNEXPECTED,
                Span::new(start, line_end),
                "This quoted text is not closed on its line. Close it, or use a block scalar for text over several lines.",
            ));
        }
        self.emit(TokenKind::Scalar, start, at);
        self.pos = at;
        self.check_scalar_length(Span::new(start, at), value.len());
        let style = if quote == b'"' {
            ScalarStyle::DoubleQuoted
        } else {
            ScalarStyle::SingleQuoted
        };
        Node {
            span: Span::new(start, at),
            kind: NodeKind::Scalar(Scalar { value, style }),
        }
    }

    /// Read the escape at `at` (a backslash) into `value`, and return the offset after it.
    fn escape(&mut self, at: usize, line_end: usize, value: &mut String) -> usize {
        let Some(&letter) = self.bytes.get(at + 1).filter(|_| at + 1 < line_end) else {
            return at + 1;
        };
        let simple = match letter {
            b'0' => Some('\0'),
            b'a' => Some('\u{7}'),
            b'b' => Some('\u{8}'),
            b't' | b'\t' => Some('\t'),
            b'n' => Some('\n'),
            b'v' => Some('\u{b}'),
            b'f' => Some('\u{c}'),
            b'r' => Some('\r'),
            b'e' => Some('\u{1b}'),
            b' ' => Some(' '),
            b'"' => Some('"'),
            b'/' => Some('/'),
            b'\\' => Some('\\'),
            b'N' => Some('\u{85}'),
            b'_' => Some('\u{a0}'),
            b'L' => Some('\u{2028}'),
            b'P' => Some('\u{2029}'),
            _ => None,
        };
        if let Some(c) = simple {
            value.push(c);
            return at + 2;
        }
        let digits = match letter {
            b'x' => 2,
            b'u' => 4,
            b'U' => 8,
            _ => 0,
        };
        let hex_end = at + 2 + digits;
        // `get` gives nothing when the digits would end inside a character of several bytes,
        // which is not an escape either.
        let decoded = (digits > 0 && hex_end <= line_end)
            .then(|| self.src.get(at + 2..hex_end))
            .flatten()
            .and_then(|digits| u32::from_str_radix(digits, 16).ok())
            .and_then(char::from_u32);
        if let Some(c) = decoded {
            value.push(c);
            return hex_end;
        }
        let shown_end = if digits > 0 {
            // The shown text ends after the last character the digits reach; the end of the
            // line is a boundary, so this stops there at the latest.
            let mut end = hex_end.min(line_end);
            while !self.src.is_char_boundary(end) {
                end += 1;
            }
            end
        } else {
            at + 1 + self.src[at + 1..].chars().next().map_or(1, char::len_utf8)
        };
        let text = self.src[at..shown_end].to_owned();
        self.report(Diagnostic::error(
            UNEXPECTED,
            Span::new(at, shown_end),
            format!("`{text}` is not an escape that YAML knows. Write `\\\\` for a backslash."),
        ));
        shown_end
    }

    // ------------------------------------------------------------------ flow

    fn parse_flow(&mut self, depth: usize) -> Node {
        let start = self.pos;
        let mapping = self.bytes[start] == b'{';
        let close = if mapping { b'}' } else { b']' };
        let line_end = self.line_end(start);
        if depth > MAX_DEPTH {
            self.report(Diagnostic::error(
                "LCL-P011",
                Span::new(start, start + 1),
                format!("This collection is nested {depth} levels deep, and the limit is {MAX_DEPTH}. Flatten the structure."),
            ));
            let mut level = 0usize;
            let mut at = start;
            while at < line_end {
                match self.bytes[at] {
                    b'[' | b'{' => level += 1,
                    b']' | b'}' => {
                        level -= 1;
                        if level == 0 {
                            at += 1;
                            break;
                        }
                    }
                    _ => {}
                }
                at += 1;
            }
            self.pos = at;
            return Node {
                span: Span::new(start, at),
                kind: NodeKind::Empty,
            };
        }
        self.emit(TokenKind::FlowOpen, start, start + 1);
        self.pos = start + 1;
        let mut entries: Vec<Entry> = Vec::new();
        let mut items: Vec<Node> = Vec::new();
        let mut seen: HashMap<String, Span> = HashMap::new();
        loop {
            self.skip_blanks();
            if self.pos >= line_end || self.bytes[self.pos] == b'#' {
                let line = self.line_start(start);
                if self.open_flow_line != Some(line) {
                    self.open_flow_line = Some(line);
                    self.report(Diagnostic::error(
                        "LCL-P010",
                        Span::new(start, self.trimmed_line_end(start)),
                        "This collection continues on the next line. Close it on its line, or write it as a block with one item a line.",
                    ));
                    self.pos = line_end;
                    self.skip_flow_continuation(start);
                }
                break;
            }
            let byte = self.bytes[self.pos];
            if byte == close {
                self.emit(TokenKind::FlowClose, self.pos, self.pos + 1);
                self.pos += 1;
                break;
            }
            if byte == b',' {
                self.report(Diagnostic::error(
                    UNEXPECTED,
                    Span::new(self.pos, self.pos + 1),
                    "This collection has an empty item. Remove the extra `,`.",
                ));
                self.emit(TokenKind::Comma, self.pos, self.pos + 1);
                self.pos += 1;
                continue;
            }
            if mapping {
                let entry = self.parse_flow_entry(depth, close, line_end);
                self.check_duplicate(&mut seen, &entry.key);
                entries.push(entry);
            } else {
                items.push(self.parse_flow_value(depth + 1, close, line_end));
            }
            self.skip_blanks();
            match self.peek(self.pos).filter(|_| self.pos < line_end) {
                Some(b',') => {
                    self.emit(TokenKind::Comma, self.pos, self.pos + 1);
                    self.pos += 1;
                }
                Some(found) if found == close => {}
                None | Some(b'#') => {}
                Some(_) => {
                    let stop = (self.pos..line_end)
                        .find(|&i| self.bytes[i] == b',' || self.bytes[i] == close)
                        .unwrap_or(line_end);
                    let closer = char::from(close);
                    self.report(Diagnostic::error(
                        UNEXPECTED,
                        Span::new(self.pos, stop),
                        format!("Expected `,` or `{closer}` here."),
                    ));
                    self.pos = stop;
                }
            }
        }
        let span = Span::new(start, self.pos);
        let kind = if mapping {
            NodeKind::Mapping {
                flow: true,
                entries,
            }
        } else {
            NodeKind::Sequence { flow: true, items }
        };
        Node { span, kind }
    }

    /// After a collection that continues on the next line (`LCL-P010`), pass over the lines
    /// that continue it, so they are not reported again: the lines indented more than the
    /// line where it starts, up to the one that closes its last bracket.
    fn skip_flow_continuation(&mut self, start: usize) {
        // From the start of the line, so that the collections around this one count too.
        let line_start = self.line_start(start);
        let indent = self.indent(line_start);
        let mut open = bracket_balance(&self.src[line_start..self.pos]);
        while open > 0 {
            let line = self.next_line_start(self.pos);
            if line >= self.end || self.indent(line) <= indent {
                break;
            }
            self.pos = self.line_end(line);
            open += bracket_balance(&self.src[line..self.pos]);
        }
    }

    fn parse_flow_entry(&mut self, depth: usize, close: u8, line_end: usize) -> Entry {
        let at = self.pos;
        let key = if matches!(self.bytes[at], b'"' | b'\'') {
            let node = self.parse_quoted();
            let name = node
                .scalar()
                .map(|scalar| scalar.value.clone())
                .unwrap_or_default();
            let mut diagnostic = Diagnostic::error(
                "LCL-P014",
                node.span,
                "A key is a plain name, written without quotes.",
            );
            if is_name(&name) {
                diagnostic = diagnostic.with_fix(name.clone());
            }
            self.report(diagnostic);
            self.tokens.remove(&node.span.start);
            self.emit(TokenKind::Key, node.span.start, node.span.end);
            Key {
                name,
                span: node.span,
            }
        } else {
            let stop = (at..line_end)
                .find(|&i| {
                    let byte = self.bytes[i];
                    byte == b','
                        || byte == close
                        || (byte == b':'
                            && (i + 1 >= line_end
                                || matches!(self.bytes[i + 1], b' ' | b'\t' | b',' | b']' | b'}')))
                })
                .unwrap_or(line_end);
            let name = self.src[at..stop].trim_end().to_owned();
            let span = Span::new(at, at + name.len());
            if !is_name(&name) {
                self.report(Diagnostic::error(
                    "LCL-P014",
                    span,
                    format!(
                        "`{name}` is not a plain name. A key has lowercase letters from a to z, digits and hyphens, and starts with a letter."
                    ),
                ));
            }
            self.emit(TokenKind::Key, span.start, span.end);
            self.pos = stop;
            Key { name, span }
        };
        self.skip_blanks();
        let value = if self.peek(self.pos) == Some(b':') {
            self.emit(TokenKind::Colon, self.pos, self.pos + 1);
            self.pos += 1;
            self.skip_blanks();
            self.parse_flow_value(depth + 1, close, line_end)
        } else {
            Node {
                span: Span::empty(self.pos),
                kind: NodeKind::Empty,
            }
        };
        Entry {
            key,
            value,
            trailing_comment: None,
        }
    }

    fn parse_flow_value(&mut self, depth: usize, close: u8, line_end: usize) -> Node {
        loop {
            match self.peek(self.pos).filter(|_| self.pos < line_end) {
                Some(b'&') => {
                    let span = self.read_word(self.pos);
                    let name = self.src[span.start + 1..span.end].to_owned();
                    self.emit(TokenKind::Anchor, span.start, span.end);
                    self.report(
                        Diagnostic::error(
                            "LCL-P001",
                            span,
                            format!("Anchors are not part of LCL. Remove `&{name}` and write the value in each place that uses it."),
                        )
                        .with_fix(""),
                    );
                    self.pos = span.end;
                    self.skip_blanks();
                }
                Some(b'!') => {
                    let span = self.read_word(self.pos);
                    let tag = span.text(self.src).to_owned();
                    self.emit(TokenKind::Tag, span.start, span.end);
                    self.report(
                        Diagnostic::error(
                            "LCL-P003",
                            span,
                            format!("Tags are not part of LCL, because a value takes its type from its field. Remove `{tag}`."),
                        )
                        .with_fix(""),
                    );
                    self.pos = span.end;
                    self.skip_blanks();
                }
                _ => break,
            }
        }
        match self.peek(self.pos).filter(|_| self.pos < line_end) {
            Some(b'[' | b'{') => self.parse_flow(depth),
            Some(b'"' | b'\'') => self.parse_quoted(),
            Some(b'*') => self.parse_alias(),
            Some(byte) if byte == close || byte == b',' => Node {
                span: Span::empty(self.pos),
                kind: NodeKind::Empty,
            },
            None => Node {
                span: Span::empty(self.pos),
                kind: NodeKind::Empty,
            },
            Some(_) => {
                let start = self.pos;
                let mut stop = line_end;
                for i in start..line_end {
                    let byte = self.bytes[i];
                    if byte == b','
                        || byte == b']'
                        || byte == b'}'
                        || (byte == b'#' && i > start && is_blank(self.bytes[i - 1]))
                    {
                        stop = i;
                        break;
                    }
                    if byte == b':' && (i + 1 >= line_end || is_blank(self.bytes[i + 1])) {
                        self.report(Diagnostic::error(
                            UNEXPECTED,
                            Span::new(i, i + 1),
                            "A `: ` inside a text starts a mapping. Quote the text.",
                        ));
                    }
                }
                let mut end = stop;
                while end > start && is_blank(self.bytes[end - 1]) {
                    end -= 1;
                }
                self.emit(TokenKind::Scalar, start, end);
                self.pos = end;
                let value = self.src[start..end].to_owned();
                self.check_scalar_length(Span::new(start, end), value.len());
                Node {
                    span: Span::new(start, end),
                    kind: NodeKind::Scalar(Scalar {
                        value,
                        style: ScalarStyle::Plain,
                    }),
                }
            }
        }
    }

    // ------------------------------------------------------------------ output

    fn emit(&mut self, kind: TokenKind, start: usize, end: usize) {
        if start < end {
            self.tokens.insert(
                start,
                Token {
                    kind,
                    span: Span::new(start, end),
                },
            );
        }
    }

    fn report(&mut self, diagnostic: Diagnostic) {
        if self
            .reported
            .insert((diagnostic.code, diagnostic.span.start))
        {
            self.diagnostics.push(diagnostic);
        }
    }
}

/// The brackets a line opens minus those it closes, outside quotes and comments.
fn bracket_balance(text: &str) -> isize {
    let mut balance = 0;
    let mut quote = None;
    let mut previous = b' ';
    for &byte in text.as_bytes() {
        match (quote, byte) {
            (Some(open), _) if byte == open => quote = None,
            (None, b'"' | b'\'') => quote = Some(byte),
            (None, b'#') if is_blank(previous) => break,
            (None, b'[' | b'{') => balance += 1,
            (None, b']' | b'}') => balance -= 1,
            _ => {}
        }
        previous = byte;
    }
    balance
}

fn is_marker(rest: &str) -> bool {
    (rest.starts_with("---") || rest.starts_with("..."))
        && rest.as_bytes().get(3).is_none_or(|&next| is_blank(next))
}

/// Join the lines of a plain scalar as YAML folds them: a line break is a space, and an
/// empty line is a line break.
fn fold_plain(pieces: &[String]) -> String {
    let mut value = String::new();
    let mut after_text = false;
    for piece in pieces {
        if piece.is_empty() {
            value.push('\n');
            after_text = false;
        } else {
            if after_text {
                value.push(' ');
            }
            value.push_str(piece);
            after_text = true;
        }
    }
    value
}

/// Join the lines of a folded block scalar: lines of text are joined by a space, an empty
/// line is a line break, and a line indented more keeps its line breaks.
fn fold_block(lines: &[String]) -> String {
    #[derive(PartialEq)]
    enum Last {
        Start,
        Text,
        Indented,
        Empty,
    }
    let mut value = String::new();
    let mut last = Last::Start;
    for line in lines {
        if line.is_empty() {
            value.push('\n');
            last = Last::Empty;
        } else if line.starts_with(' ') || line.starts_with('\t') {
            if last == Last::Text || last == Last::Indented {
                value.push('\n');
            }
            value.push_str(line);
            last = Last::Indented;
        } else {
            match last {
                Last::Text => value.push(' '),
                Last::Indented => value.push('\n'),
                Last::Start | Last::Empty => {}
            }
            value.push_str(line);
            last = Last::Text;
        }
    }
    value
}

/// Cover `start..end` with whitespace, newline and skipped tokens.
fn fill(source: &str, start: usize, end: usize, tokens: &mut Vec<Token>) {
    let bytes = source.as_bytes();
    let mut at = start;
    while at < end {
        let byte = bytes[at];
        let (kind, length) = if byte == b'\n' {
            (TokenKind::Newline, 1)
        } else if byte == b'\r' && bytes.get(at + 1) == Some(&b'\n') && at + 1 < end {
            (TokenKind::Newline, 2)
        } else if matches!(byte, b' ' | b'\t' | b'\r') {
            let length = bytes[at..end]
                .iter()
                .take_while(|&&b| matches!(b, b' ' | b'\t' | b'\r'))
                .count();
            (TokenKind::Whitespace, length)
        } else {
            let length = bytes[at..end]
                .iter()
                .take_while(|&&b| !matches!(b, b' ' | b'\t' | b'\r' | b'\n'))
                .count();
            (TokenKind::Skipped, length)
        };
        tokens.push(Token {
            kind,
            span: Span::new(at, at + length),
        });
        at += length;
    }
}
