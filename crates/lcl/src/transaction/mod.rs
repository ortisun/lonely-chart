//! Transactions: edits of a document that keep its layout, applied whole or not at all, each
//! with its inverse (design 1, contract 3; design 5).
//!
//! A transaction is an ordered list of operations. Each operation names what it changes by a
//! path of keys and identifiers, such as `model/entities/validation/title`, never by a
//! position alone, so that two people's edits keep their meaning. Every operation becomes
//! splices of the text, so a comment, a blank line or a quote the operation does not touch
//! stays as it was. The inverse is the splices undone in reverse order, which gives back the
//! exact bytes. A transaction that leaves the document unparseable is refused; one that
//! leaves a later error is applied, with its diagnostic.
//!
//! ```
//! use lcl::transaction::{Operation, Transaction, Value, apply};
//!
//! let source = "lcl: 1.0\ndocument:\n  id: x\n  title: Old   # kept\nmodel:\n  entities:\n    - id: pod\n";
//! let edit = Transaction::new(vec![
//!     Operation::set("document/title", Value::text("New title")),
//!     Operation::rename("pod", "container"),
//! ]);
//! let applied = apply(source, &edit).expect("the edit applies");
//! assert_eq!(applied.source, "lcl: 1.0\ndocument:\n  id: x\n  title: New title   # kept\nmodel:\n  entities:\n    - id: container\n");
//! let undone = apply(&applied.source, &applied.inverse).expect("the inverse applies");
//! assert_eq!(undone.source, source);
//! ```

mod patch;

pub use patch::{Change, Patch, diff};

use crate::diagnostic::{self, Diagnostic, Severity};
use crate::format::scalar_text;
use crate::lowering::Plan;
use crate::resolution::occurrences;
use crate::schema::key_orders;
use crate::span::Span;
use crate::syntax::{Node, NodeKind, SyntaxTree, TokenKind, is_name, parse};

/// An ordered list of operations, applied whole or not at all.
#[derive(Clone, Debug, Default, PartialEq)]
pub struct Transaction {
    /// The operations, in the order they apply. Each sees the document as the ones before it
    /// left it.
    pub operations: Vec<Operation>,
}

impl Transaction {
    /// A transaction of these operations.
    #[must_use]
    pub const fn new(operations: Vec<Operation>) -> Self {
        Self { operations }
    }
}

/// One change of a document.
///
/// A path is made of segments joined by `/`. In a mapping, a segment is a key. In a list, it
/// is the name of an item (its `id`, or for an appearance its entity or relation, or for a
/// list of names the name itself), or `#n` for the item at position `n`, counted from 1.
#[derive(Clone, Debug, PartialEq, Eq)]
pub enum Operation {
    /// Give the value at `path` a new value. A key that does not exist is added, at its place
    /// in the order of the schema.
    Set {
        /// What to change, such as `model/entities/pod/title`.
        path: String,
        /// The new value.
        value: Value,
    },
    /// Add an item to the list at `path`, at `position` counted from 1, or at its end. When
    /// the list does not exist yet, its key is added with the item in it.
    Add {
        /// The list, such as `model/entities`.
        path: String,
        /// The item.
        value: Value,
        /// Where it goes, counted from 1; at the end when absent.
        position: Option<usize>,
    },
    /// Remove the key or the item at `path`, with the comments on the lines just above it.
    Remove {
        /// What to remove.
        path: String,
    },
    /// Move the item at `path` into the list at `to`, at `position` or at its end. The list
    /// may be the one it is in.
    Move {
        /// The item.
        path: String,
        /// The list it goes to.
        to: String,
        /// Where it goes, counted from 1; at the end when absent.
        position: Option<usize>,
    },
    /// Give a thing a new identifier, and change every reference to it.
    Rename {
        /// The identifier it has.
        from: String,
        /// The identifier it takes.
        to: String,
    },
    /// Replace the bytes from `start` to `end` with `text`. A code editor sends its typing
    /// this way, and an inverse is made of these.
    Splice {
        /// The first byte replaced.
        start: usize,
        /// The byte after the last one replaced.
        end: usize,
        /// The text put in their place.
        text: String,
    },
}

impl Operation {
    /// [`Operation::Set`].
    #[must_use]
    pub fn set(path: &str, value: Value) -> Self {
        Self::Set {
            path: path.to_owned(),
            value,
        }
    }

    /// [`Operation::Add`] at the end of the list.
    #[must_use]
    pub fn add(path: &str, value: Value) -> Self {
        Self::Add {
            path: path.to_owned(),
            value,
            position: None,
        }
    }

    /// [`Operation::Remove`].
    #[must_use]
    pub fn remove(path: &str) -> Self {
        Self::Remove {
            path: path.to_owned(),
        }
    }

    /// [`Operation::Rename`].
    #[must_use]
    pub fn rename(from: &str, to: &str) -> Self {
        Self::Rename {
            from: from.to_owned(),
            to: to.to_owned(),
        }
    }
}

/// A value an operation writes.
#[derive(Clone, Debug, PartialEq, Eq)]
pub enum Value {
    /// A text, written with quotes only when it needs them, as the formatter writes it.
    Text(String),
    /// LCL as written, such as `[960, 540]`, `{id: pod, title: Pod}`, or several lines of a
    /// block. Its indentation is adjusted to its place.
    Source(String),
}

impl Value {
    /// [`Value::Text`].
    #[must_use]
    pub fn text(text: &str) -> Self {
        Self::Text(text.to_owned())
    }

    /// [`Value::Source`].
    #[must_use]
    pub fn source(source: &str) -> Self {
        Self::Source(source.to_owned())
    }
}

/// A transaction that was applied.
#[derive(Clone, Debug)]
pub struct Applied {
    /// The document after the transaction.
    pub source: String,
    /// The diagnostics of every stage on the new document. An error after the parse does not
    /// refuse the transaction: an author passes through invalid states while editing.
    pub diagnostics: Vec<Diagnostic>,
    /// The plan of the new document, when no stage reported an error.
    pub plan: Option<Plan>,
    /// What changed in the plan, for the scene a player shows. Absent when the new document
    /// has an error: the player keeps the last scene that compiled.
    pub patch: Option<Patch>,
    /// The transaction that undoes this one, exactly.
    pub inverse: Transaction,
}

/// A transaction that was refused, and why. The document is unchanged.
#[derive(Clone, Debug, PartialEq)]
pub struct Refusal {
    /// The position of the operation that was refused, counted from 1, or 0 when the
    /// result as a whole was refused.
    pub operation: usize,
    /// What went wrong and what to do, in words for a person.
    pub message: String,
    /// The errors of the parse, when the result could not be read.
    pub diagnostics: Vec<Diagnostic>,
}

/// Apply a transaction to a document.
///
/// # Errors
///
/// A [`Refusal`] when an operation cannot apply, such as a path that names nothing, or when
/// the result has an error of the parse. Nothing is applied then.
pub fn apply(source: &str, transaction: &Transaction) -> Result<Applied, Refusal> {
    let mut tree = parse(source);
    let before = crate::run_tree(&tree, None).plan;
    let mut undo: Vec<Operation> = Vec::new();
    for (at, operation) in transaction.operations.iter().enumerate() {
        let refusal = |message: String| Refusal {
            operation: at + 1,
            message,
            diagnostics: Vec::new(),
        };
        let splices = Editor { tree: &tree }.splices(operation).map_err(refusal)?;
        let mut text = tree.source.clone();
        for splice in splices {
            if splice.start > splice.end
                || splice.end > text.len()
                || !text.is_char_boundary(splice.start)
                || !text.is_char_boundary(splice.end)
            {
                return Err(refusal(format!(
                    "The bytes {} to {} are not a range of characters of the document.",
                    splice.start, splice.end
                )));
            }
            undo.push(Operation::Splice {
                start: splice.start,
                end: splice.start + splice.text.len(),
                text: text[splice.start..splice.end].to_owned(),
            });
            text.replace_range(splice.start..splice.end, &splice.text);
        }
        tree = parse(&text);
    }
    if diagnostic::has_error(&tree.diagnostics) {
        let errors = tree
            .diagnostics
            .into_iter()
            .filter(|d| d.severity == Severity::Error)
            .collect();
        return Err(Refusal {
            operation: 0,
            message: "The document would not parse after this transaction, so nothing was changed."
                .to_owned(),
            diagnostics: errors,
        });
    }
    undo.reverse();
    let compilation = crate::run_tree(&tree, None);
    let patch = compilation
        .plan
        .as_ref()
        .map(|after| diff(before.as_ref(), after));
    Ok(Applied {
        source: tree.source,
        diagnostics: compilation.diagnostics,
        plan: compilation.plan,
        patch,
        inverse: Transaction::new(undo),
    })
}

/// A replacement of bytes, before it becomes an operation of the inverse.
struct Splice {
    start: usize,
    end: usize,
    text: String,
}

impl Splice {
    fn new(start: usize, end: usize, text: impl Into<String>) -> Self {
        Self {
            start,
            end,
            text: text.into(),
        }
    }
}

/// Where a path leads.
enum Place<'t> {
    /// An entry of a mapping.
    Entry { mapping: &'t Node, index: usize },
    /// An item of a list.
    Item { list: &'t Node, index: usize },
    /// A key that a mapping does not have yet.
    Missing { mapping: &'t Node, key: String },
}

struct Editor<'t> {
    tree: &'t SyntaxTree,
}

impl<'t> Editor<'t> {
    fn source(&self) -> &'t str {
        &self.tree.source
    }

    // ------------------------------------------------------------------ operations

    fn splices(&self, operation: &Operation) -> Result<Vec<Splice>, String> {
        match operation {
            Operation::Splice { start, end, text } => {
                Ok(vec![Splice::new(*start, *end, text.clone())])
            }
            Operation::Set { path, value } => self.set(path, value),
            Operation::Add {
                path,
                value,
                position,
            } => self.add(path, value, *position),
            Operation::Remove { path } => match self.find(path)? {
                Place::Missing { key, .. } => {
                    Err(format!("`{path}` names nothing: there is no key `{key}`."))
                }
                place => Ok(vec![self.removal(&place)]),
            },
            Operation::Move { path, to, position } => self.relocate(path, to, *position),
            Operation::Rename { from, to } => self.rename(from, to),
        }
    }

    fn set(&self, path: &str, value: &Value) -> Result<Vec<Splice>, String> {
        match self.find(path)? {
            Place::Entry { mapping, index } => {
                let entry = &mapping.entries().unwrap_or_default()[index];
                if is_flow(mapping) {
                    let text = one_line(value, true)?;
                    return Ok(vec![match entry.value.kind {
                        NodeKind::Empty => Splice::new(
                            self.colon_end(entry.key.span),
                            self.colon_end(entry.key.span),
                            format!(" {text}"),
                        ),
                        _ => Splice::new(entry.value.span.start, entry.value.span.end, text),
                    }]);
                }
                let start = self.colon_end(entry.key.span);
                let end = value_end(&entry.value).max(start);
                let column = self.column(entry.key.span.start);
                let text = after_colon(value, column);
                let old = entry.value.span.text(self.source());
                if !matches!(entry.value.kind, NodeKind::Empty)
                    && !old.contains('\n')
                    && !text.contains('\n')
                {
                    // One line for one line: the spaces the author put after the colon stay.
                    let text = text.trim_start();
                    return Ok(vec![Splice::new(
                        entry.value.span.start,
                        entry.value.span.end,
                        text,
                    )]);
                }
                Ok(vec![Splice::new(start, end, text)])
            }
            Place::Item { list, index } => {
                let item = &list.items().unwrap_or_default()[index];
                if is_flow(list) {
                    return Ok(vec![Splice::new(
                        item.span.start,
                        item.span.end,
                        one_line(value, true)?,
                    )]);
                }
                let dash = self.column(self.dash_before(item.span.start));
                let text = after_dash(value, dash);
                let body = text.strip_prefix("- ").unwrap_or(&text).to_owned();
                Ok(vec![Splice::new(
                    item.span.start,
                    value_end(item).max(item.span.start),
                    body,
                )])
            }
            Place::Missing { mapping, key } => Ok(vec![self.new_key(mapping, &key, value)?]),
        }
    }

    fn add(
        &self,
        path: &str,
        value: &Value,
        position: Option<usize>,
    ) -> Result<Vec<Splice>, String> {
        let list = match self.find(path)? {
            Place::Missing { mapping, key } => {
                // The list does not exist: its key is added with the item in it.
                let text = match value {
                    Value::Text(text) => format!("- {}", scalar_text(text, false)),
                    Value::Source(source) => {
                        let lines = dedent(source);
                        let mut out = format!("- {}", lines[0]);
                        for line in &lines[1..] {
                            out.push('\n');
                            if !line.is_empty() {
                                out.push_str("  ");
                                out.push_str(line);
                            }
                        }
                        out
                    }
                };
                return Ok(vec![self.new_key(mapping, &key, &Value::Source(text))?]);
            }
            Place::Entry { mapping, index } => &mapping.entries().unwrap_or_default()[index].value,
            Place::Item { list, index } => &list.items().unwrap_or_default()[index],
        };
        Ok(vec![self.insertion(list, path, value, position)?])
    }

    fn relocate(
        &self,
        path: &str,
        to: &str,
        position: Option<usize>,
    ) -> Result<Vec<Splice>, String> {
        let Place::Item { list, index } = self.find(path)? else {
            return Err(format!(
                "`{path}` is not an item of a list, so it cannot be moved."
            ));
        };
        let items = list.items().unwrap_or_default();
        let item = &items[index];
        let target = match self.find(to)? {
            Place::Entry { mapping, index } => &mapping.entries().unwrap_or_default()[index].value,
            Place::Item { list, index } => &list.items().unwrap_or_default()[index],
            Place::Missing { key, .. } => {
                return Err(format!("`{to}` names nothing: there is no key `{key}`."));
            }
        };
        if target.span.start >= item.span.start && target.span.end <= item.span.end {
            return Err(format!(
                "`{path}` cannot move into `{to}`, which is inside it."
            ));
        }
        let removal = self.removal(&Place::Item { list, index });
        // A position counts the items of the list the item ends in.
        let same = std::ptr::eq(target, list);
        let length = target.items().map_or(0, <[Node]>::len) - usize::from(same);
        let wanted = position_index(position, length)?;
        let original = if same && wanted >= index {
            wanted + 1
        } else {
            wanted
        };
        let insertion = if let (
            NodeKind::Sequence { flow: false, .. },
            NodeKind::Sequence {
                flow: false,
                items: into,
            },
        ) = (&list.kind, &target.kind)
        {
            // The lines of the item, with its comments, moved to the column of the list.
            let raw = &self.source()[removal.start..removal.end];
            let from = self.column(self.dash_before(item.span.start));
            let column = self.column(self.dash_before(into[0].span.start));
            let mut text = shift(raw, from, column);
            if !text.ends_with('\n') {
                text.push('\n');
            }
            let at = match into.get(original) {
                Some(next) => self.cut_start(self.dash_before(next.span.start)),
                None => self.next_line(value_end(into.last().expect("a block list has items"))),
            };
            if at == self.source().len() && !self.source().ends_with('\n') {
                Splice::new(at, at, format!("\n{}", text.trim_end_matches('\n')))
            } else {
                Splice::new(at, at, text)
            }
        } else {
            let written = item.span.text(self.source()).to_owned();
            if written.contains('\n') {
                return Err(format!(
                    "`{path}` is written on several lines, so it cannot go into a list written on one line."
                ));
            }
            self.insertion(target, to, &Value::Source(written), Some(original + 1))?
        };
        if insertion.start > removal.start && insertion.start < removal.end {
            return Err(format!(
                "`{path}` cannot move into `{to}`, which is inside it."
            ));
        }
        // The later splice first, so that the earlier one's offsets stay true.
        let mut splices = vec![removal, insertion];
        splices.sort_by_key(|splice| std::cmp::Reverse(splice.start));
        Ok(splices)
    }

    fn rename(&self, from: &str, to: &str) -> Result<Vec<Splice>, String> {
        if !is_name(to) {
            return Err(format!(
                "`{to}` is not an identifier: use lowercase letters, digits and hyphens, starting with a letter."
            ));
        }
        let found = occurrences(self.tree);
        if found.iter().any(|(name, _)| name == to) {
            return Err(format!(
                "`{to}` already names something in this document. Choose another identifier."
            ));
        }
        let mut spans: Vec<Span> = found
            .into_iter()
            .filter(|(name, _)| name == from)
            .map(|(_, span)| span)
            .collect();
        if spans.is_empty() {
            return Err(format!("Nothing in this document is named `{from}`."));
        }
        spans.sort_by_key(|span| std::cmp::Reverse(span.start));
        spans.dedup();
        Ok(spans
            .into_iter()
            .map(|span| Splice::new(span.start, span.end, to))
            .collect())
    }

    // ------------------------------------------------------------------ paths

    fn find(&self, path: &str) -> Result<Place<'t>, String> {
        let segments: Vec<&str> = path
            .split('/')
            .filter(|segment| !segment.is_empty())
            .collect();
        let Some((last, walk)) = segments.split_last() else {
            return Err("A path names at least one key, such as `document/title`.".to_owned());
        };
        let mut node = &self.tree.root;
        for (at, segment) in walk.iter().enumerate() {
            node = match Self::step(node, segment, &segments[..at])? {
                Place::Entry { mapping, index } => {
                    &mapping.entries().unwrap_or_default()[index].value
                }
                Place::Item { list, index } => &list.items().unwrap_or_default()[index],
                Place::Missing { key, .. } if at == 0 => {
                    return Err(format!("The document has no key `{key}`."));
                }
                Place::Missing { key, .. } => {
                    return Err(format!(
                        "`{}` has no key `{key}`.",
                        segments[..at].join("/")
                    ));
                }
            };
        }
        Self::step(node, last, walk)
    }

    /// Where one segment leads from a node.
    fn step(node: &'t Node, segment: &str, walked: &[&str]) -> Result<Place<'t>, String> {
        let walked = if walked.is_empty() {
            "The document".to_owned()
        } else {
            format!("`{}`", walked.join("/"))
        };
        match &node.kind {
            NodeKind::Mapping { entries, .. } => Ok(
                match entries.iter().position(|entry| entry.key.name == segment) {
                    Some(index) => Place::Entry {
                        mapping: node,
                        index,
                    },
                    None => Place::Missing {
                        mapping: node,
                        key: segment.to_owned(),
                    },
                },
            ),
            NodeKind::Sequence { items, .. } => match item_index(items, segment) {
                Some(index) => Ok(Place::Item { list: node, index }),
                None => Err(format!("{walked} has no item `{segment}`.")),
            },
            _ => Err(format!(
                "{walked} holds a single value, so it has no `{segment}`."
            )),
        }
    }

    // ------------------------------------------------------------------ text

    /// The byte after the `:` of a key.
    fn colon_end(&self, key: Span) -> usize {
        self.tree
            .tokens
            .iter()
            .find(|token| token.kind == TokenKind::Colon && token.span.start >= key.end)
            .map_or(key.end, |token| token.span.end)
    }

    /// The column of a byte, counted from 0.
    fn column(&self, at: usize) -> usize {
        let line_start = self.source()[..at]
            .rfind('\n')
            .map_or(0, |newline| newline + 1);
        self.source()[line_start..at].chars().count()
    }

    fn line_start(&self, at: usize) -> usize {
        self.source()[..at]
            .rfind('\n')
            .map_or(0, |newline| newline + 1)
    }

    /// The byte after the line break of the line that holds `at`, or the end of the text.
    fn next_line(&self, at: usize) -> usize {
        self.source()[at..]
            .find('\n')
            .map_or(self.source().len(), |newline| at + newline + 1)
    }

    /// Where the text of a key or an item starts when it is cut: at the start of its line
    /// when it is the first thing on it, with the comments just above it; otherwise at its
    /// first byte.
    fn cut_start(&self, first: usize) -> usize {
        let line_start = self.line_start(first);
        if !self.source()[line_start..first].trim().is_empty() {
            // Something, such as the `-` of an item, comes before it on its line.
            return first;
        }
        let mut start = line_start;
        while start > 0 {
            let previous = self.line_start(start - 1);
            if self.source()[previous..start].trim_start().starts_with('#') {
                start = previous;
            } else {
                break;
            }
        }
        start
    }

    /// The splice that removes a key or an item.
    fn removal(&self, place: &Place<'_>) -> Splice {
        match *place {
            Place::Entry { mapping, index } => {
                let entries = mapping.entries().unwrap_or_default();
                let entry = &entries[index];
                if is_flow(mapping) {
                    let spans: Vec<Span> = entries
                        .iter()
                        .map(|entry| {
                            Span::new(
                                entry.key.span.start,
                                entry.value.span.end.max(entry.key.span.end),
                            )
                        })
                        .collect();
                    return flow_removal(&spans, index);
                }
                let start = self.cut_start(entry.key.span.start);
                let end = match entries.get(index + 1) {
                    Some(next) if start == entry.key.span.start => next.key.span.start,
                    Some(next) => self.cut_start(next.key.span.start),
                    None => self.next_line(value_end(&entry.value).max(entry.key.span.end)),
                };
                Splice::new(start, end, "")
            }
            Place::Item { list, index } => {
                let items = list.items().unwrap_or_default();
                if is_flow(list) {
                    let spans: Vec<Span> = items.iter().map(|item| item.span).collect();
                    return flow_removal(&spans, index);
                }
                let dash = |item: &Node| self.dash_before(item.span.start);
                let item = &items[index];
                let start = self.cut_start(dash(item));
                let end = match items.get(index + 1) {
                    Some(next) => self.cut_start(dash(next)),
                    None => self.next_line(value_end(item).max(item.span.start)),
                };
                Splice::new(start, end, "")
            }
            Place::Missing { mapping, .. } => {
                Splice::new(mapping.span.start, mapping.span.start, "")
            }
        }
    }

    /// The `-` of a block item.
    fn dash_before(&self, at: usize) -> usize {
        self.tree
            .tokens
            .iter()
            .rev()
            .find(|token| token.kind == TokenKind::Dash && token.span.end <= at)
            .map_or(at, |token| token.span.start)
    }

    /// The splice that adds an item to a list.
    fn insertion(
        &self,
        list: &Node,
        path: &str,
        value: &Value,
        position: Option<usize>,
    ) -> Result<Splice, String> {
        match &list.kind {
            NodeKind::Sequence { flow: true, items } => {
                let text = one_line(value, true)?;
                let index = position_index(position, items.len())?;
                Ok(match items.get(index) {
                    Some(next) => {
                        Splice::new(next.span.start, next.span.start, format!("{text}, "))
                    }
                    None => match items.last() {
                        Some(final_item) => Splice::new(
                            final_item.span.end,
                            final_item.span.end,
                            format!(", {text}"),
                        ),
                        None => Splice::new(list.span.start + 1, list.span.start + 1, text),
                    },
                })
            }
            NodeKind::Sequence { flow: false, items } => {
                let index = position_index(position, items.len())?;
                let column = self.column(self.dash_before(items[0].span.start));
                let mut text = format!("{}{}\n", " ".repeat(column), after_dash(value, column));
                let at = if let Some(next) = items.get(index) {
                    self.cut_start(self.dash_before(next.span.start))
                } else {
                    let end = value_end(items.last().expect("a block list has items"));
                    let next = self.next_line(end);
                    if next == self.source().len() && !self.source().ends_with('\n') {
                        text = format!("\n{}", text.trim_end_matches('\n'));
                    }
                    next
                };
                Ok(Splice::new(at, at, text))
            }
            NodeKind::Empty => Err(format!(
                "`{path}` has no value yet. Set it to a list first, such as `[]`."
            )),
            _ => Err(format!(
                "`{path}` is not a list, so nothing can be added to it."
            )),
        }
    }

    /// The splice that adds a key to a mapping, at its place in the order of the schema.
    fn new_key(&self, mapping: &Node, key: &str, value: &Value) -> Result<Splice, String> {
        if !is_name(key) {
            return Err(format!(
                "`{key}` is not a key: use lowercase letters, digits and hyphens."
            ));
        }
        let entries = mapping.entries().unwrap_or_default();
        if is_flow(mapping) {
            let text = one_line(value, true)?;
            return Ok(match entries.last() {
                Some(last) => {
                    let end = last.value.span.end.max(last.key.span.end);
                    Splice::new(end, end, format!(", {key}: {text}"))
                }
                None => Splice::new(
                    mapping.span.start + 1,
                    mapping.span.start + 1,
                    format!("{key}: {text}"),
                ),
            });
        }
        let Some(first) = entries.first() else {
            return Err("The mapping has no key to place the new one beside.".to_owned());
        };
        let column = self.column(first.key.span.start);
        let line = format!("{key}:{}", after_colon(value, column));
        let orders = key_orders(self.tree);
        let order = orders.get(&mapping.span.start);
        let rank = |name: &str| {
            order
                .and_then(|order| order.iter().position(|known| *known == name))
                .unwrap_or(usize::MAX)
        };
        let before = entries
            .iter()
            .find(|entry| rank(&entry.key.name) > rank(key));
        let indent = " ".repeat(column);
        if let Some(next) = before {
            let at = self.cut_start(next.key.span.start);
            if at == next.key.span.start {
                // The next key is on the line of a `-`: the new key takes its place there.
                return Ok(Splice::new(at, at, format!("{line}\n{indent}")));
            }
            return Ok(Splice::new(at, at, format!("{indent}{line}\n")));
        }
        let last = entries.last().expect("there is a first entry");
        let end = self.next_line(value_end(&last.value).max(last.key.span.end));
        if end == self.source().len() && !self.source().ends_with('\n') {
            Ok(Splice::new(end, end, format!("\n{indent}{line}")))
        } else {
            Ok(Splice::new(end, end, format!("{indent}{line}\n")))
        }
    }
}

fn is_flow(node: &Node) -> bool {
    matches!(
        node.kind,
        NodeKind::Mapping { flow: true, .. } | NodeKind::Sequence { flow: true, .. }
    )
}

/// The item of a list that a segment names.
fn item_index(items: &[Node], segment: &str) -> Option<usize> {
    if let Some(number) = segment.strip_prefix('#') {
        let position: usize = number.parse().ok()?;
        return (1..=items.len()).contains(&position).then(|| position - 1);
    }
    items.iter().position(|item| {
        let name = |key: &str| {
            item.get(key)
                .and_then(Node::scalar)
                .map(|scalar| scalar.value.as_str())
        };
        let named = name("id")
            .or_else(|| name("entity"))
            .or_else(|| name("relation"));
        named == Some(segment) || item.scalar().is_some_and(|scalar| scalar.value == segment)
    })
}

/// The index where an item goes, from a position counted from 1.
fn position_index(position: Option<usize>, len: usize) -> Result<usize, String> {
    match position {
        None => Ok(len),
        Some(position) if (1..=len + 1).contains(&position) => Ok(position - 1),
        Some(position) => Err(format!(
            "The list has {len} items, so an item cannot go at position {position}."
        )),
    }
}

/// The splice that removes an item of a collection written on one line, with one comma.
fn flow_removal(spans: &[Span], index: usize) -> Splice {
    let span = spans[index];
    match (
        spans.get(index + 1),
        index.checked_sub(1).map(|previous| spans[previous]),
    ) {
        (Some(next), _) => Splice::new(span.start, next.start, ""),
        (None, Some(previous)) => Splice::new(previous.end, span.end, ""),
        (None, None) => Splice::new(span.start, span.end, ""),
    }
}

/// A value on one line.
fn one_line(value: &Value, in_flow: bool) -> Result<String, String> {
    match value {
        Value::Text(text) => Ok(scalar_text(text, in_flow)),
        Value::Source(source) if !source.trim().contains('\n') => Ok(source.trim().to_owned()),
        Value::Source(_) => Err("A value inside `[ ]` or `{ }` is written on one line.".to_owned()),
    }
}

/// The lines of a source, without the indentation they share and without trailing blank
/// lines.
fn dedent(source: &str) -> Vec<String> {
    let lines: Vec<&str> = source
        .trim_end()
        .lines()
        .skip_while(|line| line.trim().is_empty())
        .collect();
    let shared = lines
        .iter()
        .filter(|line| !line.trim().is_empty())
        .map(|line| line.len() - line.trim_start_matches(' ').len())
        .min()
        .unwrap_or(0);
    lines
        .iter()
        .map(|line| line.get(shared..).unwrap_or_default().trim_end().to_owned())
        .collect()
}

/// The text after the `:` of a key at `column`: a space and the value, or its lines below.
fn after_colon(value: &Value, column: usize) -> String {
    match value {
        Value::Text(text) => format!(" {}", scalar_text(text, false)),
        Value::Source(source)
            if !source.trim().contains('\n') && !source.trim().starts_with("- ") =>
        {
            format!(" {}", source.trim())
        }
        Value::Source(source) => {
            let indent = " ".repeat(column + 2);
            let mut out = String::new();
            for line in dedent(source) {
                out.push('\n');
                if !line.is_empty() {
                    out.push_str(&indent);
                    out.push_str(&line);
                }
            }
            out
        }
    }
}

/// The text after the `- ` of an item whose dash is at `column`.
fn after_dash(value: &Value, column: usize) -> String {
    match value {
        Value::Text(text) => format!("- {}", scalar_text(text, false)),
        Value::Source(source) => {
            let lines = dedent(source);
            let indent = " ".repeat(column + 2);
            let mut out = format!("- {}", lines.first().map_or("", String::as_str));
            for line in lines.iter().skip(1) {
                out.push('\n');
                if !line.is_empty() {
                    out.push_str(&indent);
                    out.push_str(line);
                }
            }
            out
        }
    }
}

/// Move the lines of `raw` from the column `from` to the column `to`.
fn shift(raw: &str, from: usize, to: usize) -> String {
    let mut out = String::new();
    for line in raw.split_inclusive('\n') {
        if line.trim().is_empty() {
            out.push_str(line.trim_start_matches(' '));
            continue;
        }
        let spaces = line.len() - line.trim_start_matches(' ').len();
        out.push_str(&" ".repeat(to + spaces.saturating_sub(from)));
        out.push_str(&line[spaces..]);
    }
    out
}

/// The end of a value's text: the end of its last line for a block, without the line break
/// and without a comment that follows it.
fn value_end(node: &Node) -> usize {
    match &node.kind {
        NodeKind::Mapping {
            flow: false,
            entries,
        } => entries.last().map_or(node.span.end, |entry| {
            value_end(&entry.value).max(entry.key.span.end)
        }),
        NodeKind::Sequence { flow: false, items } => items.last().map_or(node.span.end, value_end),
        _ => node.span.end,
    }
}
