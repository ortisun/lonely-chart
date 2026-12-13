//! The syntax of LCL, read into a tree that keeps every byte.
//!
//! LCL has two spellings of one language ([decision record 39]): XML, the primary one, whose
//! contract is the XSD of `packages/contracts/`, and the subset of YAML of design 3, which
//! stays accepted. Both are read into the same [`Node`] tree, so every later pass is shared.
//! On disk the extension decides ([`Syntax::of_path`]); for a text with no name, its first
//! character does ([`Syntax::of_text`]), and the two rules agree on every valid document.
//!
//! [`parse`] returns a [`SyntaxTree`]: the source text, the tokens that cover every byte of
//! it, a tree of nodes with their spans, and the diagnostics of the parse pass (codes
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
//!
//! // The same field in XML: an attribute, read into the same tree.
//! let xml = lcl::parse("<lcl xmlns='https://github.com/ortisun/lonely-chart/lcl/1.0' version='1.0'>\n  <document id='x' title='no'/>\n</lcl>\n");
//! assert_eq!(xml.syntax, lcl::Syntax::Xml);
//! let title = xml.root.get("document").and_then(|d| d.get("title")).unwrap();
//! assert_eq!(title.scalar().unwrap().value, "no");
//! assert_eq!(xml.to_text(), xml.source);
//! ```
//!
//! [decision record 39]: https://github.com/ortisun/lonely-chart/blob/develop/docs/architecture/decisions/0039-xml-is-the-primary-syntax-of-lcl-and-its-xsd-the-normative-contract.md

mod parser;

use std::path::Path;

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
    /// The punctuation of XML markup: `<`, `</`, `>`, `/>`, `=`, the quotes of an attribute,
    /// the XML declaration and the declarations of namespaces.
    Markup,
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

/// The two spellings of LCL ([decision record 39]). Both read into the same tree.
///
/// ```
/// use lcl::Syntax;
///
/// assert_eq!(Syntax::of_path("story/document.lcl.xml".as_ref()), Some(Syntax::Xml));
/// assert_eq!(Syntax::of_path("story/document.lcl".as_ref()), Some(Syntax::Yaml));
/// assert_eq!(Syntax::of_path("notes.xml".as_ref()), None);
/// assert_eq!(Syntax::of_text("\u{feff}  <lcl/>"), Syntax::Xml);
/// assert_eq!(Syntax::of_text("lcl: 1.0\n"), Syntax::Yaml);
/// assert_eq!(Syntax::Xml.stem("document.lcl.xml"), Some("document"));
/// ```
///
/// [decision record 39]: https://github.com/ortisun/lonely-chart/blob/develop/docs/architecture/decisions/0039-xml-is-the-primary-syntax-of-lcl-and-its-xsd-the-normative-contract.md
#[derive(
    Clone, Copy, Debug, Default, PartialEq, Eq, Hash, serde::Serialize, schemars::JsonSchema,
)]
#[serde(rename_all = "lowercase")]
pub enum Syntax {
    /// The subset of YAML of design 3, in a file `<name>.lcl`. Also accepted.
    #[default]
    Yaml,
    /// XML in the namespace of LCL, checked by its XSD, in a file `<name>.lcl.xml`. The
    /// primary spelling: new documents are written in it.
    Xml,
}

impl Syntax {
    /// Both spellings, the primary one first.
    pub const ALL: [Self; 2] = [Self::Xml, Self::Yaml];

    /// The end of the name of a file in this spelling: `.lcl.xml` or `.lcl`.
    #[must_use]
    pub const fn extension(self) -> &'static str {
        match self {
            Self::Yaml => ".lcl",
            Self::Xml => ".lcl.xml",
        }
    }

    /// The name of the spelling, as a message says it: `XML` or `YAML`.
    #[must_use]
    pub const fn name(self) -> &'static str {
        match self {
            Self::Yaml => "YAML",
            Self::Xml => "XML",
        }
    }

    /// The spelling a file name gives: `.lcl.xml` is XML, `.lcl` is YAML, anything else is
    /// no document. The name must have something before its extension.
    #[must_use]
    pub fn of_path(path: &Path) -> Option<Self> {
        let name = path.file_name()?.to_str()?;
        Self::ALL
            .into_iter()
            .find(|syntax| syntax.stem(name).is_some())
    }

    /// The spelling of a text with no name: XML when its first character, after a byte order
    /// mark and white space, is `<`. A document in YAML starts with `lcl:` or a comment, and
    /// no key of YAML starts with `<`, so the two rules agree on every valid document.
    #[must_use]
    pub fn of_text(text: &str) -> Self {
        let text = text.strip_prefix('\u{feff}').unwrap_or(text);
        if text.trim_start().starts_with('<') {
            Self::Xml
        } else {
            Self::Yaml
        }
    }

    /// The name of a file without the extension of this spelling, when it has it and
    /// something before it.
    #[must_use]
    pub fn stem(self, name: &str) -> Option<&str> {
        name.strip_suffix(self.extension())
            .filter(|stem| !stem.is_empty())
    }
}

/// A source text read by the parser.
#[derive(Clone, Debug)]
pub struct SyntaxTree {
    /// The spelling the text was read in.
    pub syntax: Syntax,
    /// The text that was read.
    pub source: String,
    /// The tokens, in order, covering every byte of `source`.
    pub tokens: Vec<Token>,
    /// The root value, a mapping in a valid document.
    pub root: Node,
    /// The diagnostics of the parse pass, in the order of their spans.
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
        parse_as(&source, self.syntax)
    }
}

/// Read a source text into a syntax tree, with the diagnostics of the parse pass, in the
/// spelling its first character gives ([`Syntax::of_text`]).
///
/// It never fails and never panics: a construct the spelling refuses becomes a diagnostic,
/// and the reader goes on where it can, so one pass reports every refusal.
#[must_use]
pub fn parse(source: &str) -> SyntaxTree {
    parse_as(source, Syntax::of_text(source))
}

/// Read a source text in a given spelling, as the extension of its file says.
///
/// ```
/// use lcl::Syntax;
///
/// let tree = lcl::syntax::parse_as("lcl: 1.0\n", Syntax::Xml);
/// assert_eq!(tree.diagnostics[0].code, "LCL-P018"); // YAML is not XML
/// ```
#[must_use]
pub fn parse_as(source: &str, syntax: Syntax) -> SyntaxTree {
    match syntax {
        Syntax::Yaml => parser::Parser::new(source).run(),
        Syntax::Xml => crate::xml::read(source),
    }
}
