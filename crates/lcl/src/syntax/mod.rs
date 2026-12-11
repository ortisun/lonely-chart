//! The syntax of LCL: the subset of YAML of design 3, read into a tree that keeps every byte.
//!
//! [`parse`] returns a [`SyntaxTree`]: the source text, the tokens that cover every byte of
//! it, a tree of nodes with their spans, and the diagnostics of the parse stage (codes
//! `LCL-P...`). Writing the tree back is writing its source, so a round trip loses nothing.
//! An edit replaces the bytes of a span and parses again ([`SyntaxTree::replace`]), so only
//! the bytes of the edited value change.

mod parser;

use crate::diagnostic::Diagnostic;
use crate::span::Span;

pub use parser::{MAX_DEPTH, MAX_FILE_BYTES, MAX_SCALAR_BYTES};

/// The kinds of token. Every byte of a source belongs to exactly one token.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum TokenKind {
    ByteOrderMark,
    Whitespace,
    Newline,
    Comment,
    Key,
    Colon,
    Dash,
    Scalar,
    BlockScalarHeader,
    BlockScalarContent,
    FlowOpen,
    FlowClose,
    Comma,
    Anchor,
    Alias,
    Tag,
    DocumentMarker,
    Directive,
    /// Bytes the parser passed over after an error.
    Skipped,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Token {
    pub kind: TokenKind,
    pub span: Span,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum ScalarStyle {
    Plain,
    SingleQuoted,
    DoubleQuoted,
    Literal,
    Folded,
}

/// A scalar: its value after quotes, escapes and folding are applied, and how it was written.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Scalar {
    pub value: String,
    pub style: ScalarStyle,
}

/// A key of a mapping. A key is a plain name (design 3, decision 4).
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Key {
    pub name: String,
    pub span: Span,
}

#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Entry {
    pub key: Key,
    pub value: Node,
    /// A comment on the line of the key when the value is empty. A schema uses it to explain
    /// a value that YAML read as a comment, such as `fill: #1F6FEB`.
    pub trailing_comment: Option<Span>,
}

#[derive(Clone, Debug, PartialEq, Eq)]
pub enum NodeKind {
    Mapping {
        flow: bool,
        entries: Vec<Entry>,
    },
    Sequence {
        flow: bool,
        items: Vec<Node>,
    },
    Scalar(Scalar),
    /// A key with no value, or a node the parser refused.
    Empty,
}

#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Node {
    pub span: Span,
    pub kind: NodeKind,
}

impl Node {
    #[must_use]
    pub fn entries(&self) -> Option<&[Entry]> {
        match &self.kind {
            NodeKind::Mapping { entries, .. } => Some(entries),
            _ => None,
        }
    }

    #[must_use]
    pub fn items(&self) -> Option<&[Node]> {
        match &self.kind {
            NodeKind::Sequence { items, .. } => Some(items),
            _ => None,
        }
    }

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

    #[must_use]
    pub fn is_empty(&self) -> bool {
        matches!(self.kind, NodeKind::Empty)
    }
}

/// A source text read by the parser.
#[derive(Clone, Debug)]
pub struct SyntaxTree {
    pub source: String,
    pub tokens: Vec<Token>,
    pub root: Node,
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
#[must_use]
pub fn parse(source: &str) -> SyntaxTree {
    parser::Parser::new(source).run()
}
