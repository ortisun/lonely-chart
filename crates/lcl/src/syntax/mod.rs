//! The syntax of LCL: the subset of YAML of design 3, read into a tree that keeps every byte.
//!
//! [`parse`] returns a [`SyntaxTree`]: the source text, the tokens that cover every byte of
//! it, a tree of nodes with their spans, and the diagnostics of the parse stage (codes
//! `LCL-P...`). Writing the tree back is writing its source, so a round trip loses nothing.
//! An edit replaces the bytes of a span and parses again ([`SyntaxTree::replace`]), so only
//! the bytes of the edited value change.
//!
//! The parser types nothing: every scalar is text until the schema reads it, so `title: no`
//! keeps the text `no` (design 3, contract 3).
//!
//! ```
//! let source = "document:\n  title: no # stays text\n";
//! let tree = lcl::parse(source);
//! assert!(tree.diagnostics.is_empty());
//! let title = tree.root.get("document").and_then(|d| d.get("title")).unwrap();
//! assert_eq!(title.scalar().unwrap().value, "no");
//!
//! let edited = tree.replace(title.span, "'Yes and no'");
//! assert_eq!(edited.source, "document:\n  title: 'Yes and no' # stays text\n");
//! ```

mod parser;

use crate::diagnostic::Diagnostic;
use crate::span::Span;

pub use parser::{MAX_DEPTH, MAX_FILE_BYTES, MAX_SCALAR_BYTES, file_too_large, is_name};

/// The kinds of token. Every byte of a source belongs to exactly one token.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum TokenKind {
    /// The byte order mark at the start of a file.
    ByteOrderMark,
    /// Spaces and tabs.
    Whitespace,
    /// `\n` or `\r\n`.
    Newline,
    /// `#` and the rest of its line.
    Comment,
    /// The name of a key.
    Key,
    /// The `:` after a key.
    Colon,
    /// The `-` of an item of a block sequence.
    Dash,
    /// A scalar, or one line of a plain scalar over several lines.
    Scalar,
    /// `|` or `>` with its indicators.
    BlockScalarHeader,
    /// One line of a block scalar, with its indentation.
    BlockScalarContent,
    /// `[` or `{`.
    FlowOpen,
    /// `]` or `}`.
    FlowClose,
    /// The `,` between items of a flow collection.
    Comma,
    /// `&name`, refused with `LCL-P001`.
    Anchor,
    /// `*name`, refused with `LCL-P002`.
    Alias,
    /// `!tag`, refused with `LCL-P003`.
    Tag,
    /// `---` or `...`, refused with `LCL-P005`.
    DocumentMarker,
    /// A line that starts with `%`, refused with `LCL-P004`.
    Directive,
    /// Bytes the parser passed over after an error.
    Skipped,
}

/// A piece of the source. The tokens of a tree follow each other with no gap.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Token {
    /// What the bytes are.
    pub kind: TokenKind,
    /// Where they are.
    pub span: Span,
}

/// How a scalar was written. The formatter keeps the style of a value it does not change.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum ScalarStyle {
    /// No quotes: `title: Sender`.
    Plain,
    /// `'...'`, where `''` is one quote.
    SingleQuoted,
    /// `"..."`, with the escapes of YAML.
    DoubleQuoted,
    /// `|`: the line breaks are kept.
    Literal,
    /// `>`: lines are joined by a space, and an empty line is a line break.
    Folded,
}

/// A scalar: its value after quotes, escapes and folding are applied, and how it was written.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Scalar {
    /// The text the author meant.
    pub value: String,
    /// How it was written.
    pub style: ScalarStyle,
}

/// A key of a mapping. A key is a plain name (design 3, decision 4).
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Key {
    /// The name, without quotes.
    pub name: String,
    /// Where the key is written, with its quotes when it has some.
    pub span: Span,
}

/// One `key: value` of a mapping.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Entry {
    /// The key.
    pub key: Key,
    /// The value, which is [`NodeKind::Empty`] when nothing follows the colon.
    pub value: Node,
    /// A comment on the line of the key when the value is empty. A schema uses it to explain
    /// a value that YAML read as a comment, such as `fill: #1F6FEB`.
    pub trailing_comment: Option<Span>,
}

/// What a node holds.
#[derive(Clone, Debug, PartialEq, Eq)]
pub enum NodeKind {
    /// Keys and their values, in the order written.
    Mapping {
        /// True for `{ ... }` on one line.
        flow: bool,
        /// The entries.
        entries: Vec<Entry>,
    },
    /// Items, in the order written.
    Sequence {
        /// True for `[ ... ]` on one line.
        flow: bool,
        /// The items.
        items: Vec<Node>,
    },
    /// A text.
    Scalar(Scalar),
    /// A key with no value, or a node the parser refused.
    Empty,
}

/// A value of the document and the span of its text.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Node {
    /// From the first to the last byte of the value, comments after it excluded.
    pub span: Span,
    /// What it holds.
    pub kind: NodeKind,
}

impl Node {
    /// The entries, when this node is a mapping.
    #[must_use]
    pub fn entries(&self) -> Option<&[Entry]> {
        match &self.kind {
            NodeKind::Mapping { entries, .. } => Some(entries),
            _ => None,
        }
    }

    /// The items, when this node is a sequence.
    #[must_use]
    pub fn items(&self) -> Option<&[Node]> {
        match &self.kind {
            NodeKind::Sequence { items, .. } => Some(items),
            _ => None,
        }
    }

    /// The scalar, when this node is one.
    #[must_use]
    pub fn scalar(&self) -> Option<&Scalar> {
        match &self.kind {
            NodeKind::Scalar(scalar) => Some(scalar),
            _ => None,
        }
    }

    /// The value of the key `name`, when this node is a mapping that has it.
    #[must_use]
    pub fn get(&self, name: &str) -> Option<&Node> {
        self.entries()?
            .iter()
            .find(|entry| entry.key.name == name)
            .map(|entry| &entry.value)
    }

    /// True for a missing value or a node the parser refused.
    #[must_use]
    pub fn is_empty(&self) -> bool {
        matches!(self.kind, NodeKind::Empty)
    }
}

/// A source text read by the parser.
#[derive(Clone, Debug)]
pub struct SyntaxTree {
    /// The text that was read.
    pub source: String,
    /// The tokens, in order, covering every byte of `source`.
    pub tokens: Vec<Token>,
    /// The root value, a mapping in a valid document.
    pub root: Node,
    /// The diagnostics of the parse stage, in the order of their spans.
    pub diagnostics: Vec<Diagnostic>,
}

impl SyntaxTree {
    /// The source written back from the tokens. It always equals [`SyntaxTree::source`].
    #[must_use]
    pub fn to_text(&self) -> String {
        self.tokens
            .iter()
            .map(|token| token.span.text(&self.source))
            .collect()
    }

    /// A new tree with the bytes of `span` replaced by `text`. Every other byte is kept.
    ///
    /// # Panics
    ///
    /// When `span` is not inside the source or not on character boundaries.
    #[must_use]
    pub fn replace(&self, span: Span, text: &str) -> Self {
        let mut source = String::with_capacity(self.source.len() + text.len());
        source.push_str(&self.source[..span.start]);
        source.push_str(text);
        source.push_str(&self.source[span.end..]);
        parse(&source)
    }
}

/// Read a source text into a syntax tree, with the diagnostics of the parse stage.
///
/// It never fails and never panics: a construct the subset refuses becomes a diagnostic,
/// and the parser goes on, so one pass reports every refusal.
#[must_use]
pub fn parse(source: &str) -> SyntaxTree {
    parser::Parser::new(source).run()
}
