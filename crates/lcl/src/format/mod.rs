//! The formatter: a document rewritten in the one canonical form of LCL (design 1, decision
//! 11; design 4).
//!
//! The canonical form orders the keys of each mapping as the schema lists them, indents by
//! two spaces, writes a value without quotes when the parser reads it back unchanged and in
//! double quotes otherwise, keeps flow collections on one line with one space after each
//! comma and colon, keeps every comment beside what it describes, and keeps at most one
//! blank line where the author left one. Formatting is idempotent: a formatted document
//! formats to itself. A file whose root is not a mapping is left as written.
//!
//! ```
//! let source = "document:\n    title: 'A story'\n    id: x\nlcl: 1.0   # the version\n";
//! let formatted = lcl::format::format(source).expect("the document parses");
//! assert_eq!(formatted, "lcl: 1.0 # the version\ndocument:\n  id: x\n  title: A story\n");
//! assert_eq!(lcl::format::format(&formatted).as_deref(), Ok(formatted.as_str()));
//! ```

use std::collections::HashMap;
use std::fmt::Write as _;

use crate::diagnostic::{self, Diagnostic};
use crate::schema::key_orders;
use crate::span::LineIndex;
use crate::syntax::{Entry, Node, NodeKind, ScalarStyle, Syntax, SyntaxTree, TokenKind};

/// The number of spaces of one level of indentation.
pub const INDENT: usize = 2;

/// Rewrite a document in the canonical form of its spelling, which its first character
/// gives ([`Syntax::of_text`]): the canonical XML of [`crate::xml::format`], or the
/// canonical YAML below.
///
/// # Errors
///
/// When the parser reports an error, the document is not formatted, because a part the
/// parser refused cannot be written back faithfully; the errors are returned.
pub fn format(source: &str) -> Result<String, Vec<Diagnostic>> {
    format_as(source, Syntax::of_text(source))
}

/// Rewrite a document in the canonical form of a given spelling, as the extension of its
/// file says.
///
/// # Errors
///
/// As [`format()`].
pub fn format_as(source: &str, syntax: Syntax) -> Result<String, Vec<Diagnostic>> {
    if syntax == Syntax::Xml {
        return crate::xml::format(source);
    }
    let tree = crate::syntax::parse_as(source, Syntax::Yaml);
    if diagnostic::has_error(&tree.diagnostics) {
        let errors = tree
            .diagnostics
            .into_iter()
            .filter(|d| d.severity == diagnostic::Severity::Error);
        return Err(errors.collect());
    }
    // A file whose root is not a mapping is not a document: the schema reports it with
    // `LCL-S001`, and the formatter leaves it as written.
    if !matches!(tree.root.kind, NodeKind::Mapping { flow: false, .. }) {
        return Ok(source.to_owned());
    }
    Ok(Printer::new(&tree).print())
}

/// One line of the output, before comments and blank lines are placed.
struct Line {
    indent: usize,
    text: String,
    /// The line of the source, counted from 0, that this line comes from. A comment on that
    /// line is written at its end, and a comment on a line of its own before it is written
    /// above it.
    origin: Option<usize>,
}

/// A comment of the source.
struct Comment {
    line: usize,
    text: String,
    /// Alone on its line, rather than after a value.
    own_line: bool,
}

struct Printer<'a> {
    tree: &'a SyntaxTree,
    index: LineIndex,
    orders: HashMap<usize, Vec<&'static str>>,
    lines: Vec<Line>,
}

impl<'a> Printer<'a> {
    fn new(tree: &'a SyntaxTree) -> Self {
        Self {
            tree,
            index: LineIndex::new(&tree.source),
            orders: key_orders(tree),
            lines: Vec::new(),
        }
    }

    fn line_of(&self, at: usize) -> usize {
        self.index.position(&self.tree.source, at).line - 1
    }

    fn print(mut self) -> String {
        self.mapping(&self.tree.root, 0);
        let lines = std::mem::take(&mut self.lines);
        self.place(lines)
    }

    // ------------------------------------------------------------------ structure

    /// The entries of a block mapping at `indent`, in the canonical order.
    fn mapping(&mut self, node: &'a Node, indent: usize) {
        for entry in self.ordered(node) {
            self.entry(entry, indent);
        }
    }

    /// The entries of a mapping in the order of its part of the schema; keys the schema does
    /// not know keep their order, after the known ones.
    fn ordered(&self, node: &'a Node) -> Vec<&'a Entry> {
        let mut entries: Vec<&Entry> = node.entries().unwrap_or_default().iter().collect();
        if let Some(order) = self.orders.get(&node.span.start) {
            let rank = |entry: &&Entry| {
                order
                    .iter()
                    .position(|name| *name == entry.key.name)
                    .unwrap_or(order.len())
            };
            entries.sort_by_key(rank);
        }
        entries
    }

    fn entry(&mut self, entry: &'a Entry, indent: usize) {
        let origin = Some(self.line_of(entry.key.span.start));
        let key = &entry.key.name;
        let value = &entry.value;
        match &value.kind {
            NodeKind::Mapping { flow: false, .. } => {
                self.push(indent, format!("{key}:"), origin);
                self.mapping(value, indent + INDENT);
            }
            NodeKind::Sequence { flow: false, items } => {
                self.push(indent, format!("{key}:"), origin);
                self.items(items, indent + INDENT);
            }
            NodeKind::Scalar(scalar)
                if matches!(scalar.style, ScalarStyle::Literal | ScalarStyle::Folded) =>
            {
                let header = self.block_header(value);
                self.push(indent, format!("{key}: {header}"), origin);
                self.block_content(value, indent, &header);
            }
            NodeKind::Empty => self.push(indent, format!("{key}:"), origin),
            _ => {
                let text = self.inline(value, false);
                self.push(indent, format!("{key}: {text}"), origin);
            }
        }
    }

    /// The items of a block sequence at `indent`.
    fn items(&mut self, items: &'a [Node], indent: usize) {
        for item in items {
            let origin = Some(self.line_of(item.span.start));
            match &item.kind {
                NodeKind::Mapping { flow: false, .. } => {
                    // The first entry goes on the line of the dash.
                    let first = self.lines.len();
                    self.mapping(item, indent + INDENT);
                    if let Some(line) = self.lines.get_mut(first) {
                        line.indent = indent;
                        line.text.insert_str(0, "- ");
                    }
                }
                NodeKind::Sequence {
                    flow: false,
                    items: inner,
                } => {
                    self.push(indent, "-".to_owned(), origin);
                    self.items(inner, indent + INDENT);
                }
                NodeKind::Scalar(scalar)
                    if matches!(scalar.style, ScalarStyle::Literal | ScalarStyle::Folded) =>
                {
                    let header = self.block_header(item);
                    self.push(indent, format!("- {header}"), origin);
                    self.block_content(item, indent, &header);
                }
                NodeKind::Empty => self.push(indent, "-".to_owned(), origin),
                _ => {
                    let text = self.inline(item, false);
                    self.push(indent, format!("- {text}"), origin);
                }
            }
        }
    }

    fn push(&mut self, indent: usize, text: String, origin: Option<usize>) {
        self.lines.push(Line {
            indent,
            text,
            origin,
        });
    }

    // ------------------------------------------------------------------ values

    /// A scalar or a flow collection, written on one line.
    fn inline(&self, node: &'a Node, in_flow: bool) -> String {
        match &node.kind {
            NodeKind::Scalar(scalar) => scalar_text(&scalar.value, in_flow),
            NodeKind::Sequence { items, .. } => {
                let items: Vec<String> = items.iter().map(|item| self.inline(item, true)).collect();
                format!("[{}]", items.join(", "))
            }
            NodeKind::Mapping { .. } => {
                let entries: Vec<String> = self
                    .ordered(node)
                    .into_iter()
                    .map(|entry| format!("{}: {}", entry.key.name, self.inline(&entry.value, true)))
                    .collect();
                format!("{{{}}}", entries.join(", "))
            }
            NodeKind::Empty => String::new(),
        }
    }

    /// The header of a block scalar, such as `|` or `>-`, as written.
    fn block_header(&self, node: &Node) -> String {
        self.tokens_in(node, TokenKind::BlockScalarHeader)
            .next()
            .map_or_else(|| "|".to_owned(), |text| text.trim().to_owned())
    }

    /// The lines of a block scalar, moved to the indentation of their new parent and keeping
    /// their indentation relative to each other.
    fn block_content(&mut self, node: &Node, parent: usize, header: &str) {
        // The lines from the first line of content to the last, blank lines between them
        // included: they are part of the value.
        let source = self.tree.source.as_str();
        let contents: Vec<_> = self
            .tree
            .tokens
            .iter()
            .filter(|token| {
                token.kind == TokenKind::BlockScalarContent
                    && token.span.start >= node.span.start
                    && token.span.end <= node.span.end
            })
            .collect();
        let (Some(first), Some(last)) = (contents.first(), contents.last()) else {
            return;
        };
        let start = source[..first.span.start]
            .rfind('\n')
            .map_or(0, |newline| newline + 1);
        // Blank lines between the header and the first line of content are line feeds at the
        // start of the value.
        let header_end = self
            .tree
            .tokens
            .iter()
            .find(|token| {
                token.kind == TokenKind::BlockScalarHeader
                    && token.span.start >= node.span.start
                    && token.span.end <= first.span.start
            })
            .and_then(|header| {
                source[header.span.end..start]
                    .find('\n')
                    .map(|at| header.span.end + at + 1)
            })
            .unwrap_or(start);
        for _ in source[header_end..start].matches('\n') {
            self.push(0, String::new(), None);
        }
        let lines: Vec<&str> = source[start..last.span.end]
            .split('\n')
            .map(|line| line.strip_suffix('\r').unwrap_or(line))
            .collect();
        let written = lines
            .iter()
            .filter(|line| !line.trim().is_empty())
            .map(|line| line.len() - line.trim_start_matches(' ').len())
            .min()
            .unwrap_or(0);
        // An explicit indentation indicator, such as `|2`, fixes the indentation of the content.
        let step = header
            .chars()
            .find_map(|character| character.to_digit(10))
            .map_or(INDENT, |digit| digit as usize);
        for line in lines {
            // Spaces past the indentation of a blank line are part of the value.
            let rest = line.get(written..).unwrap_or_default();
            if rest.is_empty() {
                self.push(0, String::new(), None);
            } else {
                self.push(parent + step, rest.to_owned(), None);
            }
        }
        // With the chomping indicator `+`, the blank lines after the last line of content are
        // line feeds at the end of the value.
        if header.contains('+') {
            let after = source[last.span.end..]
                .find('\n')
                .map_or(source.len(), |at| last.span.end + at + 1);
            let kept = source[after..]
                .split_inclusive('\n')
                .take_while(|line| line.trim().is_empty() && line.ends_with('\n'))
                .count();
            for _ in 0..kept {
                self.push(0, String::new(), None);
            }
        }
    }

    fn tokens_in(
        &self,
        node: &Node,
        kind: TokenKind,
    ) -> impl Iterator<Item = &'a str> + use<'a, '_> {
        let span = node.span;
        let source = self.tree.source.as_str();
        self.tree
            .tokens
            .iter()
            .filter(move |token| {
                token.kind == kind && token.span.start >= span.start && token.span.end <= span.end
            })
            .map(move |token| token.span.text(source))
    }

    // ------------------------------------------------------------------ comments and blank lines

    fn comments(&self) -> Vec<Comment> {
        let source = self.tree.source.as_str();
        let mut comments = Vec::new();
        let mut alone = true;
        for token in &self.tree.tokens {
            match token.kind {
                TokenKind::Newline => alone = true,
                TokenKind::Whitespace | TokenKind::ByteOrderMark => {}
                TokenKind::Comment => comments.push(Comment {
                    line: self.line_of(token.span.start),
                    text: token.span.text(source).trim_end().to_owned(),
                    own_line: alone,
                }),
                _ => alone = false,
            }
        }
        comments
    }

    /// Write the lines with the comments placed beside what they describe and the blank lines
    /// of the author, at most one in a row.
    fn place(&self, mut lines: Vec<Line>) -> String {
        let blank: Vec<bool> = self
            .tree
            .source
            .lines()
            .map(|line| line.trim().is_empty())
            .collect();
        let blank_before = |line: usize| line > 0 && blank.get(line - 1).copied().unwrap_or(false);
        // Comments after a value go at the end of the line they were on.
        let mut above: Vec<Comment> = Vec::new();
        for comment in self.comments() {
            let owner = (!comment.own_line)
                .then(|| {
                    lines
                        .iter_mut()
                        .rfind(|line| line.origin == Some(comment.line))
                })
                .flatten();
            match owner {
                Some(line) => {
                    line.text.push(' ');
                    line.text.push_str(&comment.text);
                }
                None => above.push(comment),
            }
        }
        // A comment on a line of its own goes above the next line of the source after it.
        let mut placed: Vec<Vec<Comment>> = (0..lines.len()).map(|_| Vec::new()).collect();
        let mut at_end = Vec::new();
        for comment in above {
            let next = lines
                .iter()
                .enumerate()
                .filter(|(_, line)| line.origin.is_some_and(|origin| origin > comment.line))
                .min_by_key(|(_, line)| line.origin)
                .map(|(at, _)| at);
            match next {
                Some(at) => placed[at].push(comment),
                None => at_end.push(comment),
            }
        }
        let mut out = String::new();
        let write = |out: &mut String, indent: usize, text: &str, source_line: Option<usize>| {
            if source_line.is_some_and(blank_before) && !out.is_empty() && !out.ends_with("\n\n") {
                out.push('\n');
            }
            if text.is_empty() {
                // A blank line inside a block scalar is part of its value.
                out.push('\n');
                return;
            }
            let _ = writeln!(out, "{}{text}", " ".repeat(indent));
        };
        for (line, comments) in lines.iter().zip(placed) {
            for comment in comments {
                write(&mut out, line.indent, &comment.text, Some(comment.line));
            }
            write(&mut out, line.indent, &line.text, line.origin);
        }
        let kept = if at_end.is_empty() {
            lines
                .iter()
                .rev()
                .take_while(|line| line.text.is_empty())
                .count()
        } else {
            0
        };
        for comment in at_end {
            write(&mut out, 0, &comment.text, Some(comment.line));
        }
        // Blank lines at the end of the file go, except those of a value: the blank lines a
        // block with `+` keeps, when it is the last thing in the file.
        while out.ends_with(&"\n".repeat(kept + 2)) {
            out.pop();
        }
        out
    }
}

/// A scalar in the canonical form: without quotes when the parser reads it back as the same
/// text, otherwise in double quotes.
pub(crate) fn scalar_text(value: &str, in_flow: bool) -> String {
    if reads_back_plain(value, in_flow) {
        value.to_owned()
    } else {
        double_quoted(value)
    }
}

/// Whether `value`, written without quotes, is read back by the parser as the same text.
/// The parser itself decides, so the formatter and the parser cannot disagree.
fn reads_back_plain(value: &str, in_flow: bool) -> bool {
    if value.is_empty() || value.contains(['\n', '\r', '\t']) || value != value.trim() {
        return false;
    }
    let probe = if in_flow {
        format!("k: [{value}]\n")
    } else {
        format!("k: {value}\n")
    };
    let tree = crate::syntax::parse_as(&probe, Syntax::Yaml);
    if !tree.diagnostics.is_empty() {
        return false;
    }
    let read = tree.root.get("k").and_then(|node| {
        if in_flow {
            node.items()?.first()
        } else {
            Some(node)
        }
    });
    let comments = tree
        .tokens
        .iter()
        .any(|token| token.kind == TokenKind::Comment);
    !comments
        && read
            .and_then(Node::scalar)
            .is_some_and(|scalar| scalar.style == ScalarStyle::Plain && scalar.value == value)
}

fn double_quoted(value: &str) -> String {
    let mut out = String::with_capacity(value.len() + 2);
    out.push('"');
    for character in value.chars() {
        match character {
            '\\' => out.push_str("\\\\"),
            '"' => out.push_str("\\\""),
            '\n' => out.push_str("\\n"),
            '\t' => out.push_str("\\t"),
            '\r' => out.push_str("\\r"),
            control if control.is_control() => {
                let _ = write!(out, "\\u{:04X}", u32::from(control));
            }
            other => out.push(other),
        }
    }
    out.push('"');
    out
}

#[cfg(test)]
mod tests {
    use super::scalar_text;

    #[test]
    fn a_value_is_quoted_only_when_the_parser_would_read_it_otherwise() {
        assert_eq!(scalar_text("Sender", false), "Sender");
        assert_eq!(
            scalar_text("Comments, quotes and layout", false),
            "Comments, quotes and layout"
        );
        assert_eq!(scalar_text("a, b", true), "\"a, b\"");
        assert_eq!(scalar_text("#1F6FEB", false), "\"#1F6FEB\"");
        assert_eq!(scalar_text("key: value", false), "\"key: value\"");
        assert_eq!(scalar_text("", false), "\"\"");
        assert_eq!(scalar_text("say \"hi\"\n", false), "\"say \\\"hi\\\"\\n\"");
    }
}
