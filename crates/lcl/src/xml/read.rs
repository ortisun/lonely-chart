//! The reader of LCL in XML: a small reader of XML 1.0 written for this language, then the
//! mapping of its elements onto the tree every pass reads.
//!
//! The reader refuses what an XML document can use against its reader, and what LCL does
//! not need: a document type declaration (`LCL-P019`), and with it every entity it could
//! declare, an entity reference other than the five of XML (`LCL-P020`), and a processing
//! instruction other than the XML declaration (`LCL-P021`). It keeps the limits of the YAML
//! parser: the size of the file (`LCL-P012`), the depth of nesting (`LCL-P011`) and the
//! length of a value (`LCL-P013`). An error of well-formedness stops the reading
//! (`LCL-P018`), since nothing after it can be read with certainty.
//!
//! The mapping follows [`super::spelling`]: an attribute is a field of one line, an element
//! is a part, a list or a text of its own, the element of a view or of a record of evidence
//! is named by its kind, and an action is an element named by the action. An element where
//! the language places none is `LCL-P023`, text where no text belongs `LCL-P024`, and an
//! element outside the namespace of LCL `LCL-P022`.

use std::collections::HashMap;

use super::spelling::{Item, Spelling, Split, element_of, field_spelling};
use super::{NAMESPACE, PLUGIN_NAMESPACE, XSI};
use crate::diagnostic::Diagnostic;
use crate::schema::definition::{self, ObjectSchema};
use crate::span::Span;
use crate::syntax::{
    Entry, Key, MAX_DEPTH, MAX_FILE_BYTES, MAX_SCALAR_BYTES, Node, NodeKind, Scalar, ScalarStyle,
    Syntax, SyntaxTree, Token, TokenKind, file_too_large,
};

const MALFORMED: &str = "LCL-P018";

/// Read a text of XML into the tree of LCL, with the diagnostics of the parse pass.
pub(crate) fn read(source: &str) -> SyntaxTree {
    let mut lexer = Lexer::new(source);
    let element = if source.len() > MAX_FILE_BYTES {
        lexer.diagnostics.push(file_too_large(source.len() as u64));
        None
    } else {
        lexer.document()
    };
    let mut diagnostics = std::mem::take(&mut lexer.diagnostics);
    let root = match (&element, lexer.failed) {
        (Some(element), false) => {
            let mut mapper = Mapper {
                source,
                diagnostics: Vec::new(),
                scopes: Vec::new(),
            };
            let root = mapper.root(element);
            diagnostics.extend(mapper.diagnostics);
            root
        }
        _ => Node {
            span: Span::empty(0),
            kind: NodeKind::Empty,
        },
    };
    crate::diagnostic::sort(&mut diagnostics);
    SyntaxTree {
        syntax: Syntax::Xml,
        source: source.to_owned(),
        tokens: lexer.finish(),
        root,
        diagnostics,
    }
}

/// A text of XML read into its elements by this reader, with its refusals and its limits, for
/// a kind of file that is not a document of LCL and has a reader of its own, such as the
/// manifest of an asset set (`assets::manifest`). `root` is the name the file's root element
/// has, for the messages. The first error is given with its line and column.
pub(crate) fn elements(source: &str, root: &'static str) -> Result<Element, String> {
    elements_at_most(source, root, usize::MAX).map_err(|refusal| {
        format!(
            "line {}, column {}: {}",
            refusal.line, refusal.column, refusal.message
        )
    })
}

/// Why a text of XML was refused by [`elements_at_most`]: the first error, where it is, and
/// its code, so that a reader of another kind of file can say it in its own words.
#[derive(Debug)]
pub(crate) struct Refusal {
    /// The line and the column of the error, counted from 1; 0 when it concerns the whole
    /// file, such as its size or the lack of a root element.
    pub(crate) line: usize,
    pub(crate) column: usize,
    /// The code of the error, such as `LCL-P019` for a document type.
    pub(crate) code: &'static str,
    /// The message of the error, as this reader gives it for a document of LCL.
    pub(crate) message: String,
}

/// The same as [`elements`], stopping with an error past `most` elements, counted while the
/// file is read, so a file of many small elements builds no tree past the limit.
pub(crate) fn elements_at_most(
    source: &str,
    root: &'static str,
    most: usize,
) -> Result<Element, Refusal> {
    let mut lexer = Lexer::new(source);
    lexer.root = root;
    lexer.most_elements = most;
    if source.len() > MAX_FILE_BYTES {
        lexer.diagnostics.push(file_too_large(source.len() as u64));
    }
    let element = if lexer.diagnostics.is_empty() {
        lexer.document()
    } else {
        None
    };
    let mut diagnostics = std::mem::take(&mut lexer.diagnostics);
    crate::diagnostic::sort(&mut diagnostics);
    if let Some(first) = diagnostics
        .iter()
        .find(|diagnostic| diagnostic.severity == crate::Severity::Error)
    {
        let at = crate::span::LineIndex::new(source).position(source, first.span.start);
        return Err(Refusal {
            line: at.line,
            column: at.column,
            code: first.code,
            message: first.message.clone(),
        });
    }
    element.ok_or_else(|| Refusal {
        line: 0,
        column: 0,
        code: MALFORMED,
        message: format!("it has no root element `<{root}>`"),
    })
}

/// One field of a part written alone, as the inspector of the studio gives it back: a text
/// that is one element named by the field, such as `<choices>...</choices>`, read as the
/// field's `spelling` says, its elements in the namespace of LCL unless it declares another.
/// Gives the value, whose spans count from the start of `text`, or the first error with its
/// line and its column.
///
/// The reader of a whole document reads the element the same way, so a field read here and
/// written into its part means what it meant alone.
pub(crate) fn field(text: &str, name: &'static str, spelling: Spelling) -> Result<Node, String> {
    let mut lexer = Lexer::new(text);
    lexer.root = name;
    let element = if text.len() > MAX_FILE_BYTES {
        lexer.diagnostics.push(file_too_large(text.len() as u64));
        None
    } else {
        lexer.document()
    };
    let mut diagnostics = std::mem::take(&mut lexer.diagnostics);
    let first_error = |diagnostics: &mut Vec<Diagnostic>| {
        crate::diagnostic::sort(diagnostics);
        diagnostics
            .iter()
            .find(|diagnostic| diagnostic.severity == crate::Severity::Error)
            .map(|first| {
                let at = crate::span::LineIndex::new(text).position(text, first.span.start);
                format!("Line {}, column {}: {}", at.line, at.column, first.message)
            })
    };
    if let Some(message) = first_error(&mut diagnostics) {
        return Err(message);
    }
    let element = element.ok_or_else(|| format!("The text is not one element `<{name}>`."))?;
    if element.local() != name {
        return Err(format!(
            "`{name}` is written as one element `<{name}>`, and this text is `<{}>`.",
            element.name
        ));
    }
    let mut mapper = Mapper {
        source: text,
        diagnostics: Vec::new(),
        // The text stands where its part is, inside `<lcl>`, in the namespace of LCL.
        scopes: vec![vec![(String::new(), NAMESPACE.to_owned())]],
    };
    let node = if mapper.in_language(&element) {
        mapper.enter(&element);
        let node = mapper.field_element(&element, spelling);
        mapper.leave();
        node
    } else {
        Node {
            span: element.span,
            kind: NodeKind::Empty,
        }
    };
    let mut diagnostics = mapper.diagnostics;
    match first_error(&mut diagnostics) {
        Some(message) => Err(message),
        None => Ok(node),
    }
}

/// The value of `xsi:schemaLocation` on the root element, as written, when the text is XML
/// that reads that far.
pub(crate) fn schema_location(source: &str) -> Option<String> {
    let mut lexer = Lexer::new(source);
    lexer.head_only = true;
    let root = lexer.document()?;
    root.attributes
        .iter()
        .find(|attribute| attribute.name == "xsi:schemaLocation")
        .map(|attribute| attribute.value.clone())
}

// ---------------------------------------------------------------------- the tree of XML

#[derive(Debug)]
pub(crate) struct Attribute {
    /// The name as written, with its prefix.
    pub(crate) name: String,
    name_span: Span,
    /// The value with its references replaced and its white space normalized, as XML reads
    /// an attribute.
    pub(crate) value: String,
    /// The bytes between the quotes.
    value_span: Span,
}

#[derive(Debug)]
pub(crate) enum Child {
    Element(Element),
    Text { value: String, span: Span },
    Comment(Span),
}

#[derive(Debug)]
pub(crate) struct Element {
    /// The name as written, with its prefix.
    pub(crate) name: String,
    pub(crate) name_span: Span,
    /// From `<` to the `>` of the end tag.
    pub(crate) span: Span,
    pub(crate) attributes: Vec<Attribute>,
    pub(crate) children: Vec<Child>,
}

impl Element {
    fn prefix(&self) -> Option<&str> {
        self.name.split_once(':').map(|(prefix, _)| prefix)
    }

    pub(crate) fn local(&self) -> &str {
        self.name
            .split_once(':')
            .map_or(self.name.as_str(), |(_, local)| local)
    }

    pub(crate) fn elements(&self) -> impl Iterator<Item = &Element> {
        self.children.iter().filter_map(|child| match child {
            Child::Element(element) => Some(element),
            _ => None,
        })
    }

    /// The attributes that are fields: neither a declaration of a namespace nor one of the
    /// attributes of XML Schema, such as `xsi:schemaLocation`.
    pub(crate) fn fields(&self) -> impl Iterator<Item = &Attribute> {
        self.attributes.iter().filter(|attribute| {
            attribute.name != "xmlns"
                && !attribute.name.starts_with("xmlns:")
                && !attribute.name.starts_with("xsi:")
        })
    }
}

// ---------------------------------------------------------------------- lexing

struct Lexer<'a> {
    src: &'a str,
    bytes: &'a [u8],
    pos: usize,
    tokens: Vec<Token>,
    diagnostics: Vec<Diagnostic>,
    /// An error of well-formedness stopped the reading.
    failed: bool,
    /// Stop after the start tag of the root element.
    head_only: bool,
    /// The name of the root element, for the messages: `lcl` for a document of LCL.
    root: &'static str,
    /// The most elements to read, past which the reading stops with an error, before the
    /// rest of the tree is built: for a file of a tool, whose parts are counted.
    most_elements: usize,
    /// The elements read so far.
    elements_read: usize,
}

/// True for a character that XML 1.0 allows in a document.
fn is_xml_char(c: char) -> bool {
    matches!(c, '\t' | '\n' | '\r') || (c >= ' ' && c != '\u{fffe}' && c != '\u{ffff}')
}

fn is_space(byte: u8) -> bool {
    matches!(byte, b' ' | b'\t' | b'\n' | b'\r')
}

fn is_name_start(byte: u8) -> bool {
    byte.is_ascii_alphabetic() || byte == b'_' || byte == b':' || byte >= 0x80
}

fn is_name_byte(byte: u8) -> bool {
    is_name_start(byte) || byte.is_ascii_digit() || byte == b'-' || byte == b'.'
}

impl<'a> Lexer<'a> {
    fn new(src: &'a str) -> Self {
        Self {
            src,
            bytes: src.as_bytes(),
            pos: 0,
            tokens: Vec::new(),
            diagnostics: Vec::new(),
            failed: false,
            head_only: false,
            root: "lcl",
            most_elements: usize::MAX,
            elements_read: 0,
        }
    }

    fn emit(&mut self, kind: TokenKind, start: usize, end: usize) {
        if end > start {
            self.tokens.push(Token {
                kind,
                span: Span::new(start, end),
            });
        }
    }

    /// The tokens, covering every byte: the gaps are white space and line breaks, and what a
    /// fatal error left unread is skipped.
    fn finish(self) -> Vec<Token> {
        let mut tokens = Vec::with_capacity(self.tokens.len() * 2);
        let mut at = 0;
        for token in self.tokens {
            if token.span.start < at {
                continue;
            }
            fill(self.src, at, token.span.start, &mut tokens);
            tokens.push(token);
            at = token.span.end;
        }
        fill(self.src, at, self.src.len(), &mut tokens);
        tokens
    }

    fn fail(&mut self, span: Span, message: impl Into<String>) {
        if !self.failed {
            self.diagnostics
                .push(Diagnostic::error(MALFORMED, span, message));
        }
        self.failed = true;
    }

    fn starts(&self, text: &str) -> bool {
        self.src[self.pos..].starts_with(text)
    }

    fn peek(&self) -> Option<u8> {
        self.bytes.get(self.pos).copied()
    }

    fn skip_space(&mut self) {
        while self.peek().is_some_and(is_space) {
            self.pos += 1;
        }
    }

    /// The character at a byte, for a message.
    fn char_at(&self, at: usize) -> Span {
        let width = self.src[at..].chars().next().map_or(0, char::len_utf8);
        Span::new(at, at + width)
    }

    /// Read the whole document and give its root element.
    fn document(&mut self) -> Option<Element> {
        if let Some((at, c)) = self.src.char_indices().find(|&(_, c)| !is_xml_char(c)) {
            let code = u32::from(c);
            self.fail(
                self.char_at(at),
                format!("The text holds the character U+{code:04X}, which XML 1.0 does not allow in a document. Remove it."),
            );
            return None;
        }
        if self.src.starts_with('\u{feff}') {
            self.emit(TokenKind::ByteOrderMark, 0, 3);
            self.pos = 3;
        }
        if self.starts("<?xml") && self.bytes.get(self.pos + 5).is_some_and(|&b| is_space(b)) {
            self.declaration();
        }
        let mut root = None;
        while !self.failed && self.pos < self.bytes.len() {
            if self.starts("<!--") {
                self.comment();
            } else if self.starts("<?") {
                self.instruction();
            } else if self.starts("<!DOCTYPE") {
                self.doctype();
            } else if self.starts("<") && root.is_none() {
                root = self.element(1);
                if self.head_only {
                    return root;
                }
            } else if self.peek().is_some_and(is_space) {
                self.pos += 1;
            } else {
                let start = self.pos;
                let end = self.src[start..]
                    .find(['<', '\n'])
                    .map_or(self.src.len(), |at| start + at);
                let name = self.root;
                let message = if root.is_some() {
                    format!(
                        "A document has one root element, and this is after its end. Remove it, or move it inside `<{name}>`."
                    )
                } else if self.starts("<") {
                    format!("A document has one root element, `<{name}>`.")
                } else {
                    format!(
                        "A document in XML starts with `<?xml version=\"1.0\" encoding=\"UTF-8\"?>` or with its root element, `<{name}>`."
                    )
                };
                self.fail(
                    Span::new(start, end.max(start + 1).min(self.src.len())),
                    message,
                );
            }
        }
        if root.is_none() && !self.failed {
            self.fail(
                Span::empty(self.src.len()),
                if self.root == "lcl" {
                    "The document has no root element. A document of LCL is one element `<lcl>`."
                        .to_owned()
                } else {
                    format!(
                        "The document has no root element. It is one element `<{}>`.",
                        self.root
                    )
                },
            );
        }
        root
    }

    /// `<?xml version="1.0" encoding="UTF-8"?>`: the version must be 1.0 and the encoding
    /// UTF-8, since the compiler reads only UTF-8.
    fn declaration(&mut self) {
        let start = self.pos;
        let Some(end) = self.src[start..].find("?>").map(|at| start + at + 2) else {
            self.fail(
                Span::new(start, start + 5),
                "The XML declaration is not closed with `?>`.",
            );
            return;
        };
        self.emit(TokenKind::Markup, start, end);
        let text = &self.src[start + 5..end - 2];
        for (name, value) in pseudo_attributes(text) {
            let problem = match name {
                "version" if value != "1.0" => Some(format!(
                    "This compiler reads XML 1.0, and the declaration says `{value}`. Write `version=\"1.0\"`."
                )),
                "encoding" if !value.eq_ignore_ascii_case("UTF-8") => Some(format!(
                    "The compiler reads documents in UTF-8, and the declaration says `{value}`. Save the file as UTF-8 and write `encoding=\"UTF-8\"`."
                )),
                "version" | "encoding" | "standalone" => None,
                other => Some(format!(
                    "The XML declaration has no `{other}`: it takes `version`, `encoding` and `standalone`."
                )),
            };
            if let Some(message) = problem {
                self.diagnostics.push(Diagnostic::error(
                    "LCL-P025",
                    Span::new(start, end),
                    message,
                ));
            }
        }
        self.pos = end;
    }

    fn comment(&mut self) -> Option<Span> {
        let start = self.pos;
        let Some(end) = self.src[start + 4..]
            .find("-->")
            .map(|at| start + 4 + at + 3)
        else {
            self.fail(
                Span::new(start, start + 4),
                "This comment is not closed with `-->`.",
            );
            return None;
        };
        if let Some(at) = self.src[start + 4..end - 3].find("--") {
            let at = start + 4 + at;
            self.fail(
                Span::new(at, at + 2),
                "A comment of XML cannot hold `--`. Write it another way, such as `- -`.",
            );
            return None;
        }
        self.emit(TokenKind::Comment, start, end);
        self.pos = end;
        Some(Span::new(start, end))
    }

    /// A processing instruction, refused: the document is data, and no instruction to a
    /// program travels in it (`LCL-P021`).
    fn instruction(&mut self) {
        let start = self.pos;
        let end = self.src[start..]
            .find("?>")
            .map_or(self.src.len(), |at| start + at + 2);
        let target: String = self.src[start + 2..end.min(self.src.len())]
            .chars()
            .take_while(|c| !c.is_whitespace() && *c != '?')
            .collect();
        // The declaration anywhere but at the start is not well-formed XML; another
        // instruction is well-formed, and refused.
        let (code, message) = if target.eq_ignore_ascii_case("xml") {
            (
                MALFORMED,
                "The XML declaration comes first in the file, before anything else, even a space."
                    .to_owned(),
            )
        } else {
            (
                "LCL-P021",
                format!(
                    "The processing instruction `<?{target}` is refused: a document of LCL is data, and carries no instruction to a program. Remove it."
                ),
            )
        };
        self.diagnostics
            .push(Diagnostic::error(code, Span::new(start, end), message));
        self.emit(TokenKind::Skipped, start, end);
        self.pos = end;
    }

    /// A document type declaration, refused with the entities it could declare: they can make
    /// a small file expand without bound, or read a file of the computer that reads it
    /// (`LCL-P019`).
    fn doctype(&mut self) {
        let start = self.pos;
        let mut depth = 0usize;
        let mut at = start;
        let mut end = self.src.len();
        while at < self.bytes.len() {
            match self.bytes[at] {
                b'[' => depth += 1,
                b']' => depth = depth.saturating_sub(1),
                b'>' if depth == 0 => {
                    end = at + 1;
                    break;
                }
                _ => {}
            }
            at += 1;
        }
        self.diagnostics.push(Diagnostic::error(
            "LCL-P019",
            Span::new(start, (start + 9).min(end)),
            "A document type declaration is refused, with the entities it declares: they can make a small file expand without bound or read other files. The XSD of LCL checks a document; remove `<!DOCTYPE ...>`.",
        ));
        self.emit(TokenKind::Skipped, start, end);
        self.pos = end;
    }

    fn name(&mut self) -> Option<(String, Span)> {
        let start = self.pos;
        if !self.peek().is_some_and(is_name_start) {
            return None;
        }
        while self.peek().is_some_and(is_name_byte) {
            self.pos += 1;
        }
        // A byte of a character outside ASCII is part of the name; stop on a boundary.
        while !self.src.is_char_boundary(self.pos) {
            self.pos += 1;
        }
        Some((
            self.src[start..self.pos].to_owned(),
            Span::new(start, self.pos),
        ))
    }

    /// An element and everything inside it. Past [`MAX_DEPTH`] the element is passed over
    /// without recursion, so no nesting can exhaust the stack.
    fn element(&mut self, depth: usize) -> Option<Element> {
        let start = self.pos;
        if depth > MAX_DEPTH {
            self.diagnostics.push(Diagnostic::error(
                "LCL-P011",
                Span::new(start, start + 1),
                format!("This element is nested {depth} levels deep, and the limit is {MAX_DEPTH}. Flatten the structure."),
            ));
            self.pass_over();
            return None;
        }
        self.elements_read += 1;
        if self.elements_read > self.most_elements {
            // A file of too many elements is too large for this reader, as one of too many
            // bytes is.
            self.diagnostics.push(Diagnostic::error(
                "LCL-P012",
                Span::new(start, start + 1),
                format!(
                    "The file holds more than {} elements, the most this reader reads.",
                    self.most_elements
                ),
            ));
            self.failed = true;
            self.pos = self.bytes.len();
            return None;
        }
        let (mut element, closed) = self.start_tag(start, depth)?;
        if closed {
            return Some(element);
        }
        if self.head_only {
            element.span = Span::new(start, self.pos);
            return Some(element);
        }
        self.content(element, start, depth)
    }

    /// The start tag of an element, `<name attribute="value" ...>` or `.../>`, and whether
    /// it closes the element itself.
    fn start_tag(&mut self, start: usize, depth: usize) -> Option<(Element, bool)> {
        self.emit(TokenKind::Markup, start, start + 1);
        self.pos += 1;
        let Some((name, name_span)) = self.name() else {
            self.fail(
                self.char_at(start),
                "`<` starts an element, and no name follows it. Write `&lt;` for the character `<`.",
            );
            return None;
        };
        self.emit(TokenKind::Key, name_span.start, name_span.end);
        let mut element = Element {
            name,
            name_span,
            span: Span::new(start, start),
            attributes: Vec::new(),
            children: Vec::new(),
        };
        let mut seen: HashMap<String, Span> = HashMap::new();
        loop {
            let before = self.pos;
            self.skip_space();
            if self.starts("/>") {
                self.emit(TokenKind::Markup, self.pos, self.pos + 2);
                self.pos += 2;
                element.span = Span::new(start, self.pos);
                return Some((element, true));
            }
            if self.starts(">") {
                self.emit(TokenKind::Markup, self.pos, self.pos + 1);
                self.pos += 1;
                break;
            }
            if self.pos == before && !element.attributes.is_empty() {
                self.fail(
                    self.char_at(self.pos.min(self.src.len().saturating_sub(1))),
                    "Attributes are separated by a space.",
                );
                return None;
            }
            let attribute = self.attribute()?;
            if self.head_only && depth == 1 {
                element.attributes.push(attribute);
                continue;
            }
            if let Some(&first) = seen.get(&attribute.name) {
                self.diagnostics.push(
                    Diagnostic::error(
                        "LCL-P007",
                        attribute.name_span,
                        format!(
                            "The attribute `{}` appears twice in this element. Keep one of them.",
                            attribute.name
                        ),
                    )
                    .with_related(format!("The first `{}` is here.", attribute.name), first),
                );
                continue;
            }
            seen.insert(attribute.name.clone(), attribute.name_span);
            element.attributes.push(attribute);
        }
        Some((element, false))
    }

    /// The end tag of `element`, which started at `start`: `None` when it closes another.
    fn end_tag(&mut self, element: &Element, start: usize) -> Option<()> {
        let close = self.pos;
        self.emit(TokenKind::Markup, close, close + 2);
        self.pos += 2;
        let found = self.name();
        if let Some((_, span)) = &found {
            self.emit(TokenKind::Key, span.start, span.end);
        }
        self.skip_space();
        if found.as_ref().map(|(name, _)| name) != Some(&element.name) || !self.starts(">") {
            let written = found.map_or_else(String::new, |(name, _)| name);
            self.fail(
                Span::new(close, self.pos.max(close + 2)),
                format!(
                    "`</{written}>` does not close `<{}>`, which is open since line {}. Close `<{}>` first.",
                    element.name,
                    crate::span::LineIndex::new(self.src).position(self.src, start).line,
                    element.name
                ),
            );
            return None;
        }
        self.emit(TokenKind::Markup, self.pos, self.pos + 1);
        self.pos += 1;
        Some(())
    }

    /// What an element holds after its start tag, up to and with its end tag.
    fn content(&mut self, mut element: Element, start: usize, depth: usize) -> Option<Element> {
        loop {
            if self.failed {
                return None;
            }
            if self.pos >= self.bytes.len() {
                self.fail(
                    element.name_span,
                    format!(
                        "`<{}>` is not closed. Close it with `</{}>`.",
                        element.name, element.name
                    ),
                );
                return None;
            }
            if self.starts("</") {
                self.end_tag(&element, start)?;
                element.span = Span::new(start, self.pos);
                return Some(element);
            }
            if self.starts("<!--") {
                if let Some(span) = self.comment() {
                    element.children.push(Child::Comment(span));
                }
            } else if self.starts("<![CDATA[") {
                let open = self.pos;
                let Some(end) = self.src[open + 9..].find("]]>").map(|at| open + 9 + at) else {
                    self.fail(
                        Span::new(open, open + 9),
                        "This CDATA section is not closed with `]]>`.",
                    );
                    return None;
                };
                self.emit(TokenKind::Markup, open, open + 9);
                self.emit(TokenKind::Scalar, open + 9, end);
                self.emit(TokenKind::Markup, end, end + 3);
                element.children.push(Child::Text {
                    value: self.src[open + 9..end]
                        .replace("\r\n", "\n")
                        .replace('\r', "\n"),
                    span: Span::new(open + 9, end),
                });
                self.pos = end + 3;
            } else if self.starts("<?") {
                self.instruction();
            } else if self.starts("<!") {
                let at = self.pos;
                let message = if self.starts("<!DOCTYPE") {
                    "A document type declaration is refused, and it comes before the root element in any case."
                } else {
                    "`<!` starts a comment, `<!--`, or a CDATA section, `<![CDATA[`, and neither follows."
                };
                self.fail(Span::new(at, at + 2), message);
                return None;
            } else if self.starts("<") {
                if let Some(child) = self.element(depth + 1) {
                    element.children.push(Child::Element(child));
                }
            } else {
                let text_start = self.pos;
                let end = self.src[text_start..]
                    .find('<')
                    .map_or(self.src.len(), |at| text_start + at);
                if let Some(at) = self.src[text_start..end].find("]]>") {
                    let at = text_start + at;
                    self.fail(
                        Span::new(at, at + 3),
                        "`]]>` cannot appear in text. Write `]]&gt;`.",
                    );
                    return None;
                }
                let raw = &self.src[text_start..end];
                let value = self.decode(raw, text_start, false)?;
                self.emit(TokenKind::Scalar, text_start, end);
                element.children.push(Child::Text {
                    value,
                    span: Span::new(text_start, end),
                });
                self.pos = end;
            }
        }
    }

    /// `name="value"` or `name='value'`.
    fn attribute(&mut self) -> Option<Attribute> {
        let at = self.pos;
        let Some((name, name_span)) = self.name() else {
            self.fail(
                self.char_at(at.min(self.src.len().saturating_sub(1))),
                "An attribute is a name, `=` and a value in quotes, such as `title=\"Sender\"`, and the element ends with `>` or `/>`.",
            );
            return None;
        };
        self.emit(TokenKind::Key, name_span.start, name_span.end);
        self.skip_space();
        if !self.starts("=") {
            self.fail(
                name_span,
                format!("The attribute `{name}` has no value. Write `{name}=\"...\"`."),
            );
            return None;
        }
        self.emit(TokenKind::Markup, self.pos, self.pos + 1);
        self.pos += 1;
        self.skip_space();
        let Some(quote @ (b'"' | b'\'')) = self.peek() else {
            self.fail(
                name_span,
                format!("The value of `{name}` is written in quotes: `{name}=\"...\"`."),
            );
            return None;
        };
        let open = self.pos;
        let Some(close) = self.src[open + 1..]
            .find(char::from(quote))
            .map(|found| open + 1 + found)
        else {
            self.fail(
                Span::new(open, open + 1),
                format!("The value of `{name}` is not closed with its quote."),
            );
            return None;
        };
        let raw = &self.src[open + 1..close];
        if let Some(lt) = raw.find('<') {
            let lt = open + 1 + lt;
            self.fail(
                Span::new(lt, lt + 1),
                "A value cannot hold `<`. Write `&lt;`.",
            );
            return None;
        }
        let value = self.decode(raw, open + 1, true)?;
        self.emit(TokenKind::Markup, open, open + 1);
        self.emit(TokenKind::Scalar, open + 1, close);
        self.emit(TokenKind::Markup, close, close + 1);
        self.pos = close + 1;
        Some(Attribute {
            name,
            name_span,
            value,
            value_span: Span::new(open + 1, close),
        })
    }

    /// Replace the references of a text, and normalize its line breaks; in an attribute, also
    /// turn each literal white space into a space, as XML reads an attribute.
    ///
    /// A refused entity is reported and kept as written, and the text after it is read on,
    /// so that each refused entity has its diagnostic; a text that is not well-formed stops
    /// the reader.
    fn decode(&mut self, raw: &str, start: usize, attribute: bool) -> Option<String> {
        let mut out = String::new();
        let mut from = 0;
        loop {
            match decode(&raw[from..], attribute) {
                Ok(rest) => {
                    out.push_str(&rest);
                    return Some(out);
                }
                Err((at, length, code, message)) => {
                    let span = Span::new(start + from + at, start + from + at + length);
                    if code == MALFORMED {
                        self.fail(span, message);
                        return None;
                    }
                    self.diagnostics
                        .push(Diagnostic::error(code, span, message));
                    // The text before the first problem reads without one.
                    out.push_str(&decode(&raw[from..from + at], attribute).ok()?);
                    out.push_str(&raw[from + at..from + at + length]);
                    from += at + length;
                }
            }
        }
    }

    /// Pass over an element too deep to read, counting its start and end tags.
    fn pass_over(&mut self) {
        let start = self.pos;
        let mut open = 0usize;
        while self.pos < self.bytes.len() {
            if self.starts("<!--") {
                self.pos = self.src[self.pos..]
                    .find("-->")
                    .map_or(self.src.len(), |at| self.pos + at + 3);
            } else if self.starts("</") {
                open = open.saturating_sub(1);
                self.pos = self.src[self.pos..]
                    .find('>')
                    .map_or(self.src.len(), |at| self.pos + at + 1);
                if open == 0 {
                    break;
                }
            } else if self.starts("<") {
                let end = self.tag_end();
                if !self.src[..end].ends_with("/>") {
                    open += 1;
                }
                self.pos = end;
                if open == 0 {
                    break;
                }
            } else {
                // A whole character, so that the position stays on a boundary of UTF-8.
                self.pos += self.src[self.pos..]
                    .chars()
                    .next()
                    .map_or(1, char::len_utf8);
            }
        }
        self.emit(TokenKind::Skipped, start, self.pos);
    }

    /// The byte after the `>` of the tag at the position, quotes respected.
    fn tag_end(&self) -> usize {
        let mut at = self.pos;
        let mut quote = None;
        while at < self.bytes.len() {
            let byte = self.bytes[at];
            match quote {
                Some(open) if byte == open => quote = None,
                None if byte == b'"' || byte == b'\'' => quote = Some(byte),
                None if byte == b'>' => return at + 1,
                Some(_) | None => {}
            }
            at += 1;
        }
        self.bytes.len()
    }
}

/// The text of a value with its references replaced. An error gives where it is, its
/// length, its code and its message.
pub(crate) fn decode(
    raw: &str,
    attribute: bool,
) -> Result<String, (usize, usize, &'static str, String)> {
    let mut out = String::with_capacity(raw.len());
    let mut at = 0;
    let bytes = raw.as_bytes();
    while at < raw.len() {
        let byte = bytes[at];
        if byte == b'&' {
            let Some(end) = raw[at..].find(';').map(|found| at + found) else {
                return Err((at, 1, MALFORMED, "`&` starts a reference such as `&amp;`, and no `;` ends it. Write `&amp;` for the character `&`.".to_owned()));
            };
            let name = &raw[at + 1..end];
            let character = match name {
                "lt" => Some('<'),
                "gt" => Some('>'),
                "amp" => Some('&'),
                "quot" => Some('"'),
                "apos" => Some('\''),
                _ if name.starts_with("#x") => u32::from_str_radix(&name[2..], 16)
                    .ok()
                    .and_then(char::from_u32),
                _ if name.starts_with('#') => name[1..].parse().ok().and_then(char::from_u32),
                _ => {
                    let shown = crate::mermaid::label::shown(name);
                    return Err((
                        at,
                        end + 1 - at,
                        "LCL-P020",
                        format!(
                            "The entity `&{shown};` is refused: XML knows five, `&lt;`, `&gt;`, `&amp;`, `&quot;` and `&apos;`, and a document of LCL declares no other. Write the character itself, or `&#...;` with its number."
                        ),
                    ));
                }
            };
            match character.filter(|&c| is_xml_char(c)) {
                Some(c) => out.push(c),
                None => {
                    return Err((
                        at,
                        end + 1 - at,
                        MALFORMED,
                        format!("`&{name};` names no character that XML 1.0 allows."),
                    ));
                }
            }
            at = end + 1;
        } else if byte == b'\r' {
            at += if bytes.get(at + 1) == Some(&b'\n') {
                2
            } else {
                1
            };
            out.push(if attribute { ' ' } else { '\n' });
        } else if attribute && matches!(byte, b'\n' | b'\t') {
            out.push(' ');
            at += 1;
        } else {
            let c = raw[at..].chars().next().expect("a character");
            out.push(c);
            at += c.len_utf8();
        }
    }
    Ok(out)
}

/// The pseudo-attributes of the XML declaration, `name="value"`.
fn pseudo_attributes(text: &str) -> Vec<(&str, &str)> {
    let mut found = Vec::new();
    let mut rest = text.trim();
    while let Some(equals) = rest.find('=') {
        let name = rest[..equals].trim();
        let after = rest[equals + 1..].trim_start();
        let Some(quote) = after.chars().next().filter(|c| *c == '"' || *c == '\'') else {
            break;
        };
        let Some(close) = after[1..].find(quote) else {
            break;
        };
        found.push((name, &after[1..=close]));
        rest = after[close + 2..].trim_start();
    }
    found
}

/// Tokens of white space and line breaks for the bytes from `start` to `end`.
fn fill(source: &str, start: usize, end: usize, tokens: &mut Vec<Token>) {
    let mut at = start;
    while at < end {
        let rest = &source[at..end];
        let (kind, length) = if rest.starts_with("\r\n") {
            (TokenKind::Newline, 2)
        } else if rest.starts_with('\n') {
            (TokenKind::Newline, 1)
        } else {
            let length = rest.find(['\n', '\r']).unwrap_or(rest.len()).max(1);
            let kind = if rest[..length].bytes().all(is_space) {
                TokenKind::Whitespace
            } else {
                TokenKind::Skipped
            };
            (kind, length)
        };
        tokens.push(Token {
            kind,
            span: Span::new(at, at + length),
        });
        at += length;
    }
}

// ---------------------------------------------------------------------- mapping

struct Mapper<'a> {
    source: &'a str,
    diagnostics: Vec<Diagnostic>,
    /// The namespaces in scope, innermost last: a prefix, or `""` for the default, and its
    /// name.
    scopes: Vec<Vec<(String, String)>>,
}

fn scalar(value: String, span: Span) -> Node {
    Node {
        span,
        kind: NodeKind::Scalar(Scalar {
            value,
            style: ScalarStyle::DoubleQuoted,
        }),
    }
}

fn entry(name: &str, span: Span, value: Node) -> Entry {
    Entry {
        key: Key {
            name: name.to_owned(),
            span,
        },
        value,
        trailing_comment: None,
    }
}

impl Mapper<'_> {
    fn error(&mut self, code: &'static str, span: Span, message: String) {
        self.diagnostics
            .push(Diagnostic::error(code, span, message));
    }

    fn enter(&mut self, element: &Element) {
        let declared = element
            .attributes
            .iter()
            .filter_map(|attribute| {
                if attribute.name == "xmlns" {
                    Some((String::new(), attribute.value.clone()))
                } else {
                    attribute
                        .name
                        .strip_prefix("xmlns:")
                        .map(|prefix| (prefix.to_owned(), attribute.value.clone()))
                }
            })
            .collect();
        self.scopes.push(declared);
    }

    fn leave(&mut self) {
        self.scopes.pop();
    }

    fn resolve(&self, prefix: &str) -> Option<&str> {
        if prefix == "xsi" && self.declared("xsi").is_none() {
            return Some(XSI);
        }
        self.declared(prefix)
    }

    fn declared(&self, prefix: &str) -> Option<&str> {
        self.scopes
            .iter()
            .rev()
            .flatten()
            .find(|(known, _)| known == prefix)
            .map(|(_, name)| name.as_str())
            .filter(|name| !name.is_empty() || !prefix.is_empty())
    }

    /// The namespace of an element, or `None` for no namespace. An undeclared prefix is
    /// reported.
    fn namespace_of(&mut self, element: &Element) -> Option<String> {
        let prefix = element.prefix().unwrap_or("");
        let found = self.resolve(prefix).map(str::to_owned);
        if found.is_none() && !prefix.is_empty() {
            self.error(
                "LCL-P022",
                element.name_span,
                format!("The prefix `{prefix}` of `<{}>` is not declared. Declare it with `xmlns:{prefix}=\"...\"`, or write the element without it.", element.name),
            );
        }
        found
    }

    /// Check the attributes in a namespace: a declaration and `xsi:` pass, any other is
    /// refused, since no part of LCL takes one.
    fn foreign_attributes(&mut self, element: &Element) {
        for attribute in &element.attributes {
            let Some((prefix, _)) = attribute.name.split_once(':') else {
                continue;
            };
            if prefix == "xmlns" {
                continue;
            }
            match self.resolve(prefix) {
                Some(XSI) => {}
                Some(name) => {
                    let name = name.to_owned();
                    self.error(
                        "LCL-P022",
                        attribute.name_span,
                        format!("`{}` is an attribute of the namespace `{name}`, and no part of LCL takes one. The data of a plugin goes under `<ext>`.", attribute.name),
                    );
                }
                None => self.error(
                    "LCL-P022",
                    attribute.name_span,
                    format!(
                        "The prefix `{prefix}` of `{}` is not declared.",
                        attribute.name
                    ),
                ),
            }
        }
    }

    fn root(&mut self, element: &Element) -> Node {
        self.enter(element);
        let namespace = self.namespace_of(element);
        let problem = if element.local() == "lcl" {
            match namespace.as_deref() {
                Some(NAMESPACE) => None,
                None => Some(format!(
                    "`<lcl>` is in no namespace. A document of LCL 1.0 starts with `<lcl xmlns=\"{NAMESPACE}\" version=\"1.0\">`."
                )),
                Some(other) => Some(format!(
                    "`<lcl>` is in the namespace `{other}`, and this compiler reads LCL 1.0, whose namespace is `{NAMESPACE}`."
                )),
            }
        } else {
            Some(format!(
                "A document of LCL is one element `<lcl>`, and this one is `<{}>`.",
                element.name
            ))
        };
        if let Some(message) = problem {
            self.error("LCL-P022", element.name_span, message);
            self.leave();
            return Node {
                span: element.span,
                kind: NodeKind::Empty,
            };
        }
        let node = self.object(element, Some(&definition::ROOT));
        self.leave();
        node
    }

    /// A part of the document: its fields from its attributes and its elements, the fields
    /// of the schema of the part when there is one.
    fn object(&mut self, element: &Element, schema: Option<&'static ObjectSchema>) -> Node {
        let root = schema
            .is_some_and(|schema| std::ptr::eq(schema, std::ptr::from_ref(&definition::ROOT)));
        self.foreign_attributes(element);
        let mut entries: Vec<Entry> = Vec::new();
        for attribute in element.fields() {
            // The version of the root is the field `lcl` of the YAML spelling.
            let field = if root && attribute.name == "version" {
                "lcl"
            } else {
                attribute.name.as_str()
            };
            let spelling = schema.and_then(|schema| field_spelling(schema, field));
            let value = match spelling {
                Some(Spelling::Attribute(split)) => self.attribute_value(attribute, split),
                None => self.attribute_value(attribute, Split::One),
                Some(_) => {
                    self.error(
                        "LCL-P023",
                        attribute.name_span,
                        format!(
                            "`{field}` is an element of `<{}>`, not an attribute. Write `<{field}>...</{field}>` inside it.",
                            element.name
                        ),
                    );
                    continue;
                }
            };
            let made = entry(field, attribute.name_span, value);
            if root && field == "lcl" {
                entries.insert(0, made);
            } else {
                entries.push(made);
            }
        }
        for child in &element.children {
            match child {
                Child::Element(inner) => {
                    if !self.in_language(inner) {
                        continue;
                    }
                    let name = inner.local();
                    let spelling = schema.and_then(|schema| field_spelling(schema, name));
                    let value = match spelling {
                        Some(Spelling::Attribute(_)) => {
                            self.error(
                                "LCL-P023",
                                inner.name_span,
                                format!(
                                    "`{name}` is an attribute of `<{}>`, not an element. Write `{name}=\"...\"` in its start tag.",
                                    element.name
                                ),
                            );
                            continue;
                        }
                        Some(spelling) => self.field_element(inner, spelling),
                        None => self.generic(inner),
                    };
                    entries.push(entry(name, inner.name_span, value));
                }
                Child::Text { value, span } => self.no_text(element, value, *span),
                Child::Comment(_) => {}
            }
        }
        self.duplicates(element, &entries);
        Node {
            span: element.span,
            kind: NodeKind::Mapping {
                flow: false,
                entries,
            },
        }
    }

    /// An element of LCL, or report one of another namespace where LCL places its own.
    fn in_language(&mut self, element: &Element) -> bool {
        self.enter(element);
        let namespace = self.namespace_of(element);
        self.leave();
        if namespace.as_deref() == Some(NAMESPACE) {
            return true;
        }
        let message = match namespace {
            Some(other) => format!(
                "`<{}>` is in the namespace `{other}`, and only the elements of LCL go here. The data of a plugin goes under `<ext>`.",
                element.name
            ),
            None => format!(
                "`<{}>` is in no namespace, and only the elements of LCL go here. Remove `xmlns=\"\"`.",
                element.name
            ),
        };
        self.error("LCL-P022", element.name_span, message);
        false
    }

    fn duplicates(&mut self, element: &Element, entries: &[Entry]) {
        let mut seen: HashMap<&str, Span> = HashMap::new();
        for entry in entries {
            if let Some(&first) = seen.get(entry.key.name.as_str()) {
                let name = &entry.key.name;
                self.diagnostics.push(
                    Diagnostic::error(
                        "LCL-P007",
                        entry.key.span,
                        format!("`<{}>` has `{name}` twice. Keep one of them.", element.name),
                    )
                    .with_related(format!("The first `{name}` is here."), first),
                );
            } else {
                seen.insert(&entry.key.name, entry.key.span);
            }
        }
    }

    fn no_text(&mut self, element: &Element, value: &str, span: Span) {
        let trimmed = value.trim_matches(|c: char| matches!(c, ' ' | '\t' | '\n' | '\r'));
        if trimmed.is_empty() {
            return;
        }
        let start = span.start
            + self.source[span.start..span.end]
                .find(|c: char| !c.is_whitespace())
                .unwrap_or(0);
        let line_end = self.source[start..span.end]
            .find('\n')
            .map_or(span.end, |at| start + at);
        let shown = crate::mermaid::label::shown(trimmed);
        self.error(
            "LCL-P024",
            Span::new(start, line_end),
            format!(
                "`<{}>` holds elements and attributes, not text, and `{shown}` is text. Put it in an attribute or in the element that takes it.",
                element.name
            ),
        );
    }

    fn field_element(&mut self, element: &Element, spelling: Spelling) -> Node {
        match spelling {
            Spelling::Text => self.text_of(element),
            Spelling::Object(schema) => self.object(element, Some(schema)),
            Spelling::List(item) => self.list(element, item),
            Spelling::Extensions => self.extensions(element),
            Spelling::Attribute(_) => self.generic(element),
        }
    }

    /// The text an element holds, as one value: references replaced, every space and line
    /// break kept.
    fn text_of(&mut self, element: &Element) -> Node {
        self.foreign_attributes(element);
        if let Some(attribute) = element.fields().next() {
            self.error(
                "LCL-P024",
                attribute.name_span,
                format!("`<{}>` holds a text and no attribute.", element.name),
            );
        }
        let mut value = String::new();
        let mut span: Option<Span> = None;
        for child in &element.children {
            match child {
                Child::Text { value: text, span: at } => {
                    value.push_str(text);
                    span = Some(span.map_or(*at, |known| Span::new(known.start, at.end)));
                }
                Child::Element(inner) => self.error(
                    "LCL-P024",
                    inner.name_span,
                    format!("`<{}>` holds a text, and no element.", element.name),
                ),
                Child::Comment(at) => self.error(
                    "LCL-P024",
                    *at,
                    format!("`<{}>` holds a text, and a comment inside it would be lost when the document is written again. Move the comment before `<{}>`.", element.name, element.name),
                ),
            }
        }
        let span = span.unwrap_or_else(|| Span::empty(element.span.end));
        self.length(&value, span);
        scalar(value, span)
    }

    fn length(&mut self, value: &str, span: Span) {
        if value.len() > MAX_SCALAR_BYTES {
            self.error(
                "LCL-P013",
                Span::new(span.start, span.start + 1),
                format!(
                    "This text has {} bytes, and the limit is {MAX_SCALAR_BYTES}. Move it into a file of its own.",
                    value.len()
                ),
            );
        }
    }

    /// A list: one element an item, in an element named by the field.
    fn list(&mut self, element: &Element, item: Item) -> Node {
        self.foreign_attributes(element);
        if let Some(attribute) = element.fields().next() {
            self.error(
                "LCL-P023",
                attribute.name_span,
                format!(
                    "`<{}>` is a list: it holds one element an item, and no attribute.",
                    element.name
                ),
            );
        }
        let mut items = Vec::new();
        for child in &element.children {
            match child {
                Child::Element(inner) => {
                    if !self.in_language(inner) {
                        continue;
                    }
                    if let Some(node) = self.item(inner, item, element) {
                        items.push(node);
                    }
                }
                Child::Text { value, span } => self.no_text(element, value, *span),
                Child::Comment(_) => {}
            }
        }
        Node {
            span: element.span,
            kind: NodeKind::Sequence { flow: false, items },
        }
    }

    fn item(&mut self, element: &Element, item: Item, list: &Element) -> Option<Node> {
        let name = element.local();
        match item {
            Item::Object(schema) => {
                let expected = element_of(schema);
                if name != expected {
                    self.error(
                        "LCL-P023",
                        element.name_span,
                        format!(
                            "`<{}>` holds `<{expected}>` elements, and this is `<{}>`.",
                            list.name, element.name
                        ),
                    );
                    return None;
                }
                Some(self.object(element, Some(schema)))
            }
            Item::View => Some(self.kinded(element, definition::view_schema(name))),
            Item::Evidence => Some(self.kinded(element, definition::evidence_schema(name))),
            Item::Action => Some(self.action(element)),
            Item::Text(expected) => {
                if name != expected {
                    self.error(
                        "LCL-P023",
                        element.name_span,
                        format!(
                            "`<{}>` holds `<{expected}>` elements, and this is `<{}>`.",
                            list.name, element.name
                        ),
                    );
                    return None;
                }
                Some(self.text_of(element))
            }
        }
    }

    /// A view or a record of evidence: its element is named by its kind, which comes first.
    /// The writer names the element `<view>` or `<record>` when the kind is no name, `kind`
    /// then an attribute; read back, that attribute is the kind.
    fn kinded(&mut self, element: &Element, schema: Option<&'static ObjectSchema>) -> Node {
        let mut node = self.object(element, schema);
        let generic = schema.is_none() && matches!(element.local(), "view" | "record");
        if let NodeKind::Mapping { entries, .. } = &mut node.kind {
            if generic && entries.iter().any(|entry| entry.key.name == "kind") {
                return node;
            }
            entries.insert(
                0,
                entry(
                    "kind",
                    element.name_span,
                    scalar(element.local().to_owned(), element.name_span),
                ),
            );
        }
        node
    }

    /// An action: an element named by the action. An action whose only field is the one its
    /// short form fills reads as the short form, `reveal: pod`, and `<together>` and `<then>`
    /// hold their actions directly.
    fn action(&mut self, element: &Element) -> Node {
        let name = element.local();
        let value = match definition::action_schema(name) {
            None => self.generic(element),
            Some(action) if action.short == Some("actions") => {
                self.foreign_attributes(element);
                if let Some(attribute) = element.fields().next() {
                    self.error(
                        "LCL-P023",
                        attribute.name_span,
                        format!(
                            "`<{name}>` holds its actions, one element each, and no attribute."
                        ),
                    );
                }
                let mut items = Vec::new();
                for child in &element.children {
                    match child {
                        Child::Element(inner) => {
                            if self.in_language(inner) {
                                items.push(self.action(inner));
                            }
                        }
                        Child::Text { value, span } => self.no_text(element, value, *span),
                        Child::Comment(_) => {}
                    }
                }
                Node {
                    span: element.span,
                    kind: NodeKind::Sequence { flow: false, items },
                }
            }
            Some(action) => {
                let full = self.object(element, Some(&action.object));
                match (&full.kind, action.short) {
                    (NodeKind::Mapping { entries, .. }, Some(short))
                        if entries.len() == 1 && entries[0].key.name == short =>
                    {
                        entries[0].value.clone()
                    }
                    _ => full,
                }
            }
        };
        Node {
            span: element.span,
            kind: NodeKind::Mapping {
                flow: false,
                entries: vec![entry(name, element.name_span, value)],
            },
        }
    }

    /// `<ext>`: one element a plugin, in the plugin's own namespace, holding its data.
    fn extensions(&mut self, element: &Element) -> Node {
        self.foreign_attributes(element);
        if let Some(attribute) = element.fields().next() {
            self.error(
                "LCL-P023",
                attribute.name_span,
                "`<ext>` holds one element a plugin, and no attribute.".to_owned(),
            );
        }
        let mut entries = Vec::new();
        for child in &element.children {
            match child {
                Child::Element(inner) => {
                    self.enter(inner);
                    let namespace = self.namespace_of(inner);
                    self.leave();
                    let local = inner.local();
                    let expected = format!("{PLUGIN_NAMESPACE}{local}");
                    if namespace.as_deref() != Some(expected.as_str()) {
                        let found = namespace.map_or_else(
                            || "no namespace".to_owned(),
                            |name| format!("the namespace `{name}`"),
                        );
                        self.error(
                            "LCL-P022",
                            inner.name_span,
                            format!("The data of the plugin `{local}` is in its own namespace, `{expected}`, and this element is in {found}."),
                        );
                        continue;
                    }
                    self.enter(inner);
                    let value = self.generic(inner);
                    self.leave();
                    entries.push(entry(local, inner.name_span, value));
                }
                Child::Text { value, span } => self.no_text(element, value, *span),
                Child::Comment(_) => {}
            }
        }
        self.duplicates(element, &entries);
        Node {
            span: element.span,
            kind: NodeKind::Mapping {
                flow: false,
                entries,
            },
        }
    }

    /// An element the schema says nothing of, read by its shape: text alone is a value, a
    /// list of `<item>` elements is a list, and anything else a mapping of its attributes and
    /// elements.
    fn generic(&mut self, element: &Element) -> Node {
        let fields: Vec<&Attribute> = element.fields().collect();
        let elements: Vec<&Element> = element.elements().collect();
        if fields.is_empty() && elements.is_empty() {
            let mut value = String::new();
            let mut span: Option<Span> = None;
            for child in &element.children {
                if let Child::Text {
                    value: text,
                    span: at,
                } = child
                {
                    value.push_str(text);
                    span = Some(span.map_or(*at, |known| Span::new(known.start, at.end)));
                }
            }
            let span = span.unwrap_or(element.span);
            self.length(&value, span);
            return scalar(value, span);
        }
        if fields.is_empty() && elements.iter().all(|inner| inner.local() == "item") {
            let items = elements.iter().map(|inner| self.generic(inner)).collect();
            for child in &element.children {
                if let Child::Text { value, span } = child {
                    self.no_text(element, value, *span);
                }
            }
            return Node {
                span: element.span,
                kind: NodeKind::Sequence { flow: false, items },
            };
        }
        let mut entries: Vec<Entry> = fields
            .iter()
            .map(|attribute| {
                entry(
                    &attribute.name,
                    attribute.name_span,
                    self.attribute_value(attribute, Split::One),
                )
            })
            .collect();
        for child in &element.children {
            match child {
                Child::Element(inner) => {
                    let value = self.generic(inner);
                    entries.push(entry(inner.local(), inner.name_span, value));
                }
                Child::Text { value, span } => self.no_text(element, value, *span),
                Child::Comment(_) => {}
            }
        }
        self.duplicates(element, &entries);
        Node {
            span: element.span,
            kind: NodeKind::Mapping {
                flow: false,
                entries,
            },
        }
    }

    /// The value of an attribute, split as its field takes it.
    fn attribute_value(&mut self, attribute: &Attribute, split: Split) -> Node {
        let raw_span = attribute.value_span;
        let raw = &self.source[raw_span.start..raw_span.end];
        let pieces: Vec<(usize, usize)> = match split {
            Split::One => {
                self.length(&attribute.value, raw_span);
                return scalar(attribute.value.clone(), raw_span);
            }
            Split::Words | Split::Targets => words(raw),
            Split::Commas => commas(raw),
            Split::Pairs => {
                let items = pairs(raw)
                    .into_iter()
                    .map(|pair| {
                        let start = pair.first().map_or(0, |piece| piece.0);
                        let end = pair.last().map_or(0, |piece| piece.1);
                        let numbers = pair
                            .into_iter()
                            .map(|(from, to)| {
                                scalar(
                                    raw[from..to].to_owned(),
                                    Span::new(raw_span.start + from, raw_span.start + to),
                                )
                            })
                            .collect();
                        Node {
                            span: Span::new(raw_span.start + start, raw_span.start + end),
                            kind: NodeKind::Sequence {
                                flow: true,
                                items: numbers,
                            },
                        }
                    })
                    .collect();
                return Node {
                    span: raw_span,
                    kind: NodeKind::Sequence { flow: true, items },
                };
            }
        };
        let mut items: Vec<Node> = pieces
            .into_iter()
            .map(|(start, end)| {
                let text = &raw[start..end];
                let value = decode(text, true).unwrap_or_else(|_| text.to_owned());
                scalar(
                    value,
                    Span::new(raw_span.start + start, raw_span.start + end),
                )
            })
            .collect();
        if split == Split::Targets && items.len() <= 1 {
            return items
                .pop()
                .unwrap_or_else(|| scalar(String::new(), raw_span));
        }
        Node {
            span: raw_span,
            kind: NodeKind::Sequence { flow: true, items },
        }
    }
}

/// The pieces of a text between white space, as ranges of bytes.
pub(crate) fn words(raw: &str) -> Vec<(usize, usize)> {
    let mut pieces = Vec::new();
    let mut start = None;
    for (at, byte) in raw.bytes().enumerate() {
        match (is_space(byte), start) {
            (true, Some(from)) => {
                pieces.push((from, at));
                start = None;
            }
            (false, None) => start = Some(at),
            _ => {}
        }
    }
    if let Some(from) = start {
        pieces.push((from, raw.len()));
    }
    pieces
}

/// The numbers of a text of points, `0,0 12,4`, as ranges of bytes, two a point: every piece
/// between white space or commas, taken in pairs. A last number alone is a point of one,
/// which the schema refuses.
pub(crate) fn pairs(raw: &str) -> Vec<Vec<(usize, usize)>> {
    let mut numbers = Vec::new();
    let mut start = None;
    for (at, byte) in raw.bytes().enumerate() {
        let apart = is_space(byte) || byte == b',';
        match (apart, start) {
            (true, Some(from)) => {
                numbers.push((from, at));
                start = None;
            }
            (false, None) => start = Some(at),
            _ => {}
        }
    }
    if let Some(from) = start {
        numbers.push((from, raw.len()));
    }
    numbers.chunks(2).map(<[(usize, usize)]>::to_vec).collect()
}

/// The pieces of a text between commas outside parentheses, each without the white space
/// around it, as ranges of bytes. An empty text has no piece.
pub(crate) fn commas(raw: &str) -> Vec<(usize, usize)> {
    if raw.bytes().all(is_space) {
        return Vec::new();
    }
    let mut pieces = Vec::new();
    let mut depth = 0i64;
    let mut from = 0;
    for (at, byte) in raw.bytes().enumerate() {
        match byte {
            b'(' => depth += 1,
            b')' => depth -= 1,
            b',' if depth <= 0 => {
                pieces.push(trimmed(raw, from, at));
                from = at + 1;
            }
            _ => {}
        }
    }
    pieces.push(trimmed(raw, from, raw.len()));
    pieces
}

fn trimmed(raw: &str, mut start: usize, mut end: usize) -> (usize, usize) {
    let bytes = raw.as_bytes();
    while start < end && is_space(bytes[start]) {
        start += 1;
    }
    while end > start && is_space(bytes[end - 1]) {
        end -= 1;
    }
    (start, end)
}

#[cfg(test)]
mod tests {
    use super::{commas, decode, words};

    #[test]
    fn a_list_is_split_where_its_field_splits_it() {
        assert_eq!(words(" a  b\tc "), [(1, 2), (4, 5), (6, 7)]);
        assert_eq!(commas("760, 100"), [(0, 3), (5, 8)]);
        assert_eq!(commas("=max(w, 10), 490").len(), 2);
        assert!(commas("  ").is_empty());
    }

    #[test]
    fn references_are_replaced_and_an_attribute_has_spaces_for_breaks() {
        assert_eq!(decode("a &amp; b&#10;c\nd", true).unwrap(), "a & b\nc d");
        assert_eq!(decode("a\r\nb", false).unwrap(), "a\nb");
        assert_eq!(decode("&nbsp;", false).unwrap_err().2, "LCL-P020");
        assert_eq!(decode("&#1;", false).unwrap_err().2, "LCL-P018");
    }
}
