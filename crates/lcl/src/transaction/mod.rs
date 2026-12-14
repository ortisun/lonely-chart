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
pub mod proposal;
mod session;
mod xml;

pub use patch::{Change, Patch, diff};
pub(crate) use session::segment_of;
pub use session::{Session, path_at};

use crate::diagnostic::{self, Diagnostic, Severity};
use crate::format::scalar_text;
use crate::lowering::Plan;
use crate::resolution::occurrences;
use crate::schema::key_orders;
use crate::span::Span;
use crate::syntax::{Node, NodeKind, Syntax, SyntaxTree, TokenKind, is_name, parse, parse_as};

/// An ordered list of operations, applied whole or not at all.
#[derive(
    Clone, Debug, Default, PartialEq, serde::Serialize, serde::Deserialize, schemars::JsonSchema,
)]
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
#[derive(
    Clone, Debug, PartialEq, Eq, serde::Serialize, serde::Deserialize, schemars::JsonSchema,
)]
#[serde(tag = "op", rename_all = "lowercase")]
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
        #[serde(default)]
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
        #[serde(default)]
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
        /// The first byte replaced, or the first unit of UTF-16 when the transaction counts
        /// in units ([`Options::utf16`]).
        start: usize,
        /// The byte, or the unit, after the last one replaced.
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
#[derive(
    Clone, Debug, PartialEq, Eq, serde::Serialize, serde::Deserialize, schemars::JsonSchema,
)]
#[serde(rename_all = "lowercase")]
pub enum Value {
    /// A text, written with quotes only when it needs them, as the formatter writes it.
    Text(String),
    /// LCL as written, such as `[960, 540]`, `{id: pod, title: Pod}`, or several lines of a
    /// block. Its indentation is adjusted to its place. It is written in YAML in a document
    /// of either spelling: a document of XML takes it as the same value in XML.
    Source(String),
    /// The value of one field as the document's own spelling writes it, the text that
    /// [`describe`](crate::schema::describe) gives as the key's `value`: in YAML the same as
    /// [`Value::Source`], such as `[560, 270]`; in XML the text of the field's attribute, such
    /// as `560, 270`, `application message` or `#1f6feb`, read as the type of the field at
    /// the path splits it. For a field that holds parts it is the field's element in XML,
    /// such as `<choices><choice label="Again" scene="one"/></choices>`, written where the
    /// field stands with the comments typed in it. [`Operation::Set`] takes it, and
    /// [`Operation::Add`] takes one item of a list of parts the same way, such as
    /// `<choice label="On" scene="two"/>`, the `value` of an item that `describe` gives.
    Written(String),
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

    /// [`Value::Written`].
    ///
    /// ```
    /// use lcl::transaction::{Operation, Transaction, Value, apply};
    ///
    /// let xml = lcl::convert::convert(
    ///     "lcl: 1.0\nviews:\n  - id: v\n    kind: canvas\n    appearances:\n      - {id: box, at: [760, 490]}\n",
    ///     lcl::Syntax::Yaml,
    ///     lcl::Syntax::Xml,
    /// )
    /// .expect("it converts");
    /// let edit = Transaction::new(vec![Operation::set("views/v/appearances/box/at", Value::written("560, 270"))]);
    /// let applied = apply(&xml, &edit).expect("the edit applies");
    /// assert!(applied.source.contains(r#"<appearance id="box" at="560, 270"/>"#));
    ///
    /// // A field that holds parts is its element, laid out as the document lays it out.
    /// let edit = Transaction::new(vec![Operation::set(
    ///     "views/v/appearances",
    ///     Value::written("<appearances>\n  <!-- two boxes -->\n  <appearance id=\"box\" at=\"560, 270\"/>\n  <appearance id=\"other\"/>\n</appearances>"),
    /// )]);
    /// let applied = apply(&applied.source, &edit).expect("the edit applies");
    /// assert!(applied.source.contains(
    ///     "      <appearances>\n        <!-- two boxes -->\n        <appearance id=\"box\" at=\"560, 270\"/>\n        <appearance id=\"other\"/>\n      </appearances>"
    /// ));
    /// ```
    #[must_use]
    pub fn written(written: &str) -> Self {
        Self::Written(written.to_owned())
    }
}

/// A transaction that was applied.
#[derive(Clone, Debug)]
pub struct Applied {
    /// The document after the transaction.
    pub source: String,
    /// The splices the transaction made, in the order they apply, each on the text the one
    /// before it left: what a copy of the text replays to follow the document.
    pub splices: Vec<Operation>,
    /// The diagnostics of every pass on the new document. An error after the parse does not
    /// refuse the transaction: an author passes through invalid states while editing.
    pub diagnostics: Vec<Diagnostic>,
    /// The plan of the new document, when no pass reported an error.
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

/// How [`apply_with`] reads and answers a transaction.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub struct Options {
    /// Accept a result that does not parse when every operation is a splice, as a code editor
    /// needs while its author types: the text changes, the diagnostics of the parse come back,
    /// and there is no plan and no patch (design 10, decision 6).
    pub accept_unparsed: bool,
    /// Count the offsets of splices, given and returned, in units of UTF-16, as a JavaScript
    /// string does, rather than in bytes of UTF-8.
    pub utf16: bool,
}

/// Apply a transaction to a document.
///
/// # Errors
///
/// A [`Refusal`] when an operation cannot apply, such as a path that names nothing, or when
/// the result has an error of the parse. Nothing is applied then.
pub fn apply(source: &str, transaction: &Transaction) -> Result<Applied, Refusal> {
    apply_with(source, transaction, Options::default())
}

/// Apply a transaction to a document, as [`apply`] does, with [`Options`].
///
/// ```
/// use lcl::transaction::{Operation, Options, Transaction, apply_with};
///
/// let source = "lcl: 1.0\ndocument:\n  id: x\n  title: 🧅\n";
/// // The onion is two units of UTF-16 and four bytes: the title ends at unit 38.
/// let typing = Transaction::new(vec![Operation::Splice { start: 38, end: 38, text: "!".into() }]);
/// let options = Options { utf16: true, accept_unparsed: true };
/// let applied = apply_with(source, &typing, options).expect("a splice applies");
/// assert!(applied.source.ends_with("title: 🧅!\n"));
/// assert_eq!(applied.splices, typing.operations);
///
/// // Half a key does not parse; a code editor's splice is accepted, with no plan.
/// let half = Transaction::new(vec![Operation::Splice { start: 40, end: 40, text: "mod".into() }]);
/// let applied = apply_with(&applied.source, &half, options).expect("accepted unparsed");
/// assert!(applied.plan.is_none() && applied.patch.is_none());
/// assert!(!applied.diagnostics.is_empty());
/// ```
///
/// # Errors
///
/// As [`apply`], except that a result that does not parse is accepted when
/// [`Options::accept_unparsed`] is set and every operation is a splice. An operation by path
/// is refused while the document does not parse.
pub fn apply_with(
    source: &str,
    transaction: &Transaction,
    options: Options,
) -> Result<Applied, Refusal> {
    let tree = parse(source);
    let before = crate::run_tree(&tree, None).plan;
    apply_tree(tree, before.as_ref(), transaction, options, None).map(|(applied, _)| applied)
}

/// Apply a transaction to a tree already parsed, whose plan was `before`. Gives the result
/// and the tree of the new text.
pub(crate) fn apply_tree(
    mut tree: SyntaxTree,
    before: Option<&Plan>,
    transaction: &Transaction,
    options: Options,
    package: Option<&dyn crate::resolution::Package>,
) -> Result<(Applied, SyntaxTree), Refusal> {
    let mut undo: Vec<Operation> = Vec::new();
    let mut done: Vec<Operation> = Vec::new();
    for (at, operation) in transaction.operations.iter().enumerate() {
        let refusal = |message: String| Refusal {
            operation: at + 1,
            message,
            diagnostics: Vec::new(),
        };
        if !matches!(operation, Operation::Splice { .. })
            && diagnostic::has_error(&tree.diagnostics)
        {
            return Err(refusal(
                "The document does not parse, so nothing can be found by its path. Correct the \
                 text first."
                    .to_owned(),
            ));
        }
        let resolved = resolve_written(&tree, operation).map_err(refusal)?;
        let typed = typed_part(&tree, operation);
        let operation = resolved.as_ref().unwrap_or(operation);
        let text = if tree.syntax == Syntax::Xml && !matches!(operation, Operation::Splice { .. }) {
            let mut text = through_yaml(&tree, operation).map_err(refusal)?;
            // A field of parts typed as its element keeps what was typed in it, comments
            // included, where the edit put its value.
            if let Some((path, typed)) = typed {
                let path = match path {
                    Typed::Field(path) => path,
                    Typed::Item { list, position } => {
                        let after = parse_as(&text, Syntax::Xml);
                        let found = match (Editor { tree: &after }).find(&list) {
                            Ok(Place::Entry { mapping, index }) => {
                                Some(&mapping.entries().unwrap_or_default()[index].value)
                            }
                            Ok(Place::Item { list, index }) => {
                                list.items().unwrap_or_default().get(index)
                            }
                            _ => None,
                        };
                        let count = found.and_then(Node::items).map_or(0, <[Node]>::len);
                        format!("{list}/#{}", position.unwrap_or(count))
                    }
                };
                text = xml::typed(&text, &path, typed).map_err(refusal)?;
            }
            record(&tree.source, &text, options, &mut done, &mut undo);
            text
        } else {
            splice_one(&tree, operation, options, &mut done, &mut undo).map_err(refusal)?
        };
        tree = parse_as(&text, tree.syntax);
    }
    undo.reverse();
    if diagnostic::has_error(&tree.diagnostics) {
        let only_splices = transaction
            .operations
            .iter()
            .all(|operation| matches!(operation, Operation::Splice { .. }));
        if options.accept_unparsed && only_splices {
            let applied = Applied {
                source: tree.source.clone(),
                splices: done,
                diagnostics: tree.diagnostics.clone(),
                plan: None,
                patch: None,
                inverse: Transaction::new(undo),
            };
            return Ok((applied, tree));
        }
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
    let compilation = crate::run_tree(&tree, package);
    let patch = compilation.plan.as_ref().map(|after| diff(before, after));
    let applied = Applied {
        source: tree.source.clone(),
        splices: done,
        diagnostics: compilation.diagnostics,
        plan: compilation.plan,
        patch,
        inverse: Transaction::new(undo),
    };
    Ok((applied, tree))
}

/// The operation with its [`Value::Written`] read as [`Value::Source`], by the type of the
/// field its path names and the spelling of the document; `None` when it has none.
fn resolve_written(tree: &SyntaxTree, operation: &Operation) -> Result<Option<Operation>, String> {
    match operation {
        Operation::Set {
            path,
            value: Value::Written(text),
        } => {
            let source = match crate::schema::field_at(tree, path) {
                Some((name, ty)) => crate::schema::value::source(
                    text,
                    name,
                    crate::schema::element_at(path, name),
                    &ty,
                    tree.syntax,
                )?,
                // A key the schema does not know holds one value, as the reader of XML reads
                // an attribute it does not know; the editor says what the path names. It is
                // written as it reads inside `{ }`, where the YAML of the document may hold it.
                None if tree.syntax == Syntax::Xml => scalar_text(text, true),
                None => text.clone(),
            };
            Ok(Some(Operation::Set {
                path: path.clone(),
                value: Value::Source(source),
            }))
        }
        Operation::Add {
            path,
            value: Value::Written(text),
            position,
        } => {
            let source = match crate::schema::field_at(tree, path) {
                Some((name, ty)) => {
                    crate::schema::value::item_source(text, name, &ty, tree.syntax)?
                }
                None if tree.syntax == Syntax::Xml => {
                    return Err(format!(
                        "`{path}` is not a list of parts, so an item is not added to it as an element."
                    ));
                }
                None => text.clone(),
            };
            Ok(Some(Operation::Add {
                path: path.clone(),
                value: Value::Source(source),
                position: *position,
            }))
        }
        _ => Ok(None),
    }
}

/// Apply one operation to the text of a tree, recording its splices forward in `done` and
/// backward in `undo`, counted as `options` says. Gives the new text.
fn splice_one(
    tree: &SyntaxTree,
    operation: &Operation,
    options: Options,
    done: &mut Vec<Operation>,
    undo: &mut Vec<Operation>,
) -> Result<String, String> {
    let operation = match (operation, options.utf16) {
        (Operation::Splice { start, end, text }, true) => {
            let byte = |unit: usize| byte_of_unit(&tree.source, unit);
            match (byte(*start), byte(*end)) {
                (Some(start), Some(end)) => Operation::Splice {
                    start,
                    end,
                    text: text.clone(),
                },
                _ => {
                    return Err(format!(
                        "The units {start} to {end} are not a range of characters of the \
                         document."
                    ));
                }
            }
        }
        (operation, _) => operation.clone(),
    };
    let splices = Editor { tree }.splices(&operation)?;
    let mut text = tree.source.clone();
    for splice in splices {
        if splice.start > splice.end
            || splice.end > text.len()
            || !text.is_char_boundary(splice.start)
            || !text.is_char_boundary(splice.end)
        {
            return Err(format!(
                "The bytes {} to {} are not a range of characters of the document.",
                splice.start, splice.end
            ));
        }
        let replaced = &text[splice.start..splice.end];
        let count = |piece: &str| {
            if options.utf16 {
                piece.encode_utf16().count()
            } else {
                piece.len()
            }
        };
        let start = count(&text[..splice.start]);
        undo.push(Operation::Splice {
            start,
            end: start + count(&splice.text),
            text: replaced.to_owned(),
        });
        done.push(Operation::Splice {
            start,
            end: start + count(replaced),
            text: splice.text.clone(),
        });
        text.replace_range(splice.start..splice.end, &splice.text);
    }
    Ok(text)
}

/// Where the text typed for a field that holds parts goes, in a document of XML: the field
/// at its path, or the item an `add` puts in a list.
enum Typed {
    Field(String),
    Item {
        list: String,
        position: Option<usize>,
    },
}

/// The text of XML an operation gives for a field that holds parts, or for an item of a list
/// of parts, with where it goes; `None` for any other operation, and in YAML.
fn typed_part<'o>(tree: &SyntaxTree, operation: &'o Operation) -> Option<(Typed, &'o str)> {
    if tree.syntax != Syntax::Xml {
        return None;
    }
    match operation {
        Operation::Set {
            path,
            value: Value::Written(text),
        } => crate::schema::field_at(tree, path)
            .filter(|(name, ty)| crate::schema::value::holds_parts(name, ty))
            .map(|_| (Typed::Field(path.clone()), text.as_str())),
        Operation::Add {
            path,
            value: Value::Written(text),
            position,
        } => Some((
            Typed::Item {
                list: path.clone(),
                position: *position,
            },
            text.as_str(),
        )),
        _ => None,
    }
}

/// Apply an operation by path to a document of XML: the editor of YAML applies it to the
/// same document written in YAML, which has the same paths, and the result is written in
/// XML again, so its comments stay. On a document in the canonical form only the edited part
/// changes; on a document in another form, only the element that holds the change is
/// written again, in the canonical form ([`xml::localized`]).
fn through_yaml(tree: &SyntaxTree, operation: &Operation) -> Result<String, String> {
    let yaml = crate::convert::write(tree, Syntax::Yaml)?;
    let (mut ignored_done, mut ignored_undo) = (Vec::new(), Vec::new());
    let edited = splice_one(
        &parse_as(&yaml, Syntax::Yaml),
        operation,
        Options::default(),
        &mut ignored_done,
        &mut ignored_undo,
    )?;
    let edited = parse_as(&edited, Syntax::Yaml);
    if diagnostic::has_error(&edited.diagnostics) {
        return Err(
            "The value would leave the document unreadable. Write it as LCL, such as `[960, 540]` or `{id: pod}`."
                .to_owned(),
        );
    }
    let location = crate::xml::schema_location_of(&tree.source);
    let written = crate::xml::write::document(
        &edited,
        location.as_deref().unwrap_or(crate::xml::SCHEMA_LOCATION),
    )?;
    Ok(xml::localized(tree, written))
}

/// Record the change from `old` to `new` as the one splice from the first byte that differs
/// to the last, forward in `done` and backward in `undo`, counted as `options` says.
fn record(
    old: &str,
    new: &str,
    options: Options,
    done: &mut Vec<Operation>,
    undo: &mut Vec<Operation>,
) {
    let mut start = old
        .bytes()
        .zip(new.bytes())
        .take_while(|(a, b)| a == b)
        .count();
    while !old.is_char_boundary(start) || !new.is_char_boundary(start) {
        start -= 1;
    }
    let mut common_end = old[start..]
        .bytes()
        .rev()
        .zip(new[start..].bytes().rev())
        .take_while(|(a, b)| a == b)
        .count();
    while !old.is_char_boundary(old.len() - common_end)
        || !new.is_char_boundary(new.len() - common_end)
    {
        common_end -= 1;
    }
    let (old_end, new_end) = (old.len() - common_end, new.len() - common_end);
    let count = |piece: &str| {
        if options.utf16 {
            piece.encode_utf16().count()
        } else {
            piece.len()
        }
    };
    let at = count(&old[..start]);
    let replaced = &old[start..old_end];
    let inserted = &new[start..new_end];
    undo.push(Operation::Splice {
        start: at,
        end: at + count(inserted),
        text: replaced.to_owned(),
    });
    done.push(Operation::Splice {
        start: at,
        end: at + count(replaced),
        text: inserted.to_owned(),
    });
}

/// The byte where a count of UTF-16 units falls, or `None` past the end or inside a
/// character.
///
/// ```
/// assert_eq!(lcl::transaction::byte_of_unit("a🧅b", 3), Some(5));
/// assert_eq!(lcl::transaction::byte_of_unit("a🧅b", 2), None);
/// ```
#[must_use]
pub fn byte_of_unit(text: &str, unit: usize) -> Option<usize> {
    let mut units = 0;
    for (byte, character) in text.char_indices() {
        if units == unit {
            return Some(byte);
        }
        units += character.len_utf16();
        if units > unit {
            return None;
        }
    }
    (units == unit).then_some(text.len())
}

/// The count of UTF-16 units before a byte, which must fall between characters.
///
/// # Panics
///
/// When `byte` is past the end of `text` or inside a character.
///
/// ```
/// assert_eq!(lcl::transaction::unit_of_byte("a🧅b", 5), 3);
/// ```
#[must_use]
pub fn unit_of_byte(text: &str, byte: usize) -> usize {
    text[..byte].encode_utf16().count()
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
pub(crate) enum Place<'t> {
    /// An entry of a mapping.
    Entry { mapping: &'t Node, index: usize },
    /// An item of a list.
    Item { list: &'t Node, index: usize },
    /// A key that a mapping does not have yet.
    Missing { mapping: &'t Node, key: String },
}

pub(crate) struct Editor<'t> {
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
        if let Some(splices) = self.set_in_short_action(path, value)? {
            return Ok(splices);
        }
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

    /// Set a field of an action written in its short form, `reveal: pod`, which writes only
    /// the field it fills: that field is the value itself, and another field makes the action
    /// its full form, `reveal: {target: pod, duration: 400ms}`, in the order of the schema.
    /// `None` when the path does not name a field of a short action.
    fn set_in_short_action(
        &self,
        path: &str,
        value: &Value,
    ) -> Result<Option<Vec<Splice>>, String> {
        let Some((action_path, field)) = path.rsplit_once('/') else {
            return Ok(None);
        };
        let Some((_, name)) = action_path.rsplit_once('/') else {
            return Ok(None);
        };
        let Some(action) = crate::schema::definition::action_schema(name) else {
            return Ok(None);
        };
        let Ok(Place::Entry { mapping, index }) = self.find(action_path) else {
            return Ok(None);
        };
        let entries = mapping.entries().unwrap_or_default();
        let written = &entries[index].value;
        let short = entries.len() == 1
            && matches!(
                written.kind,
                NodeKind::Scalar(_) | NodeKind::Sequence { .. }
            );
        let (Some(short_field), true) = (action.short, short) else {
            return Ok(None);
        };
        if action.object.field(field).is_none() {
            return Ok(None);
        }
        if field == short_field {
            return self.set(action_path, value).map(Some);
        }
        let mut old = written.span.text(self.source()).to_owned();
        if old.contains('\n') {
            // A short form over several lines, such as a list of targets one a line, goes on
            // the one line of the full form, unless a comment inside it would be lost.
            let commented = self.tree.tokens.iter().any(|token| {
                token.kind == TokenKind::Comment
                    && token.span.start >= written.span.start
                    && token.span.end <= value_end(written)
            });
            if commented {
                return Err(format!(
                    "`{action_path}` is written on several lines with a comment inside, which one line cannot keep, so `{field}` is added to it in the code."
                ));
            }
            old = crate::convert::yaml::inline(written);
        }
        let new = one_line(value, true)?;
        let parts: Vec<String> = action
            .object
            .fields
            .iter()
            .filter_map(|each| {
                if each.name == short_field {
                    Some(format!("{short_field}: {old}"))
                } else if each.name == field {
                    Some(format!("{field}: {new}"))
                } else {
                    None
                }
            })
            .collect();
        let full = Value::Source(format!("{{{}}}", parts.join(", ")));
        self.set(action_path, &full).map(Some)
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
                    // A written value was read as source before the editor sees it.
                    Value::Source(source) | Value::Written(source) => {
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

    pub(crate) fn find(&self, path: &str) -> Result<Place<'t>, String> {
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
                if items.is_empty()
                    && let Some(splice) = self.empty_list_as_block(list, value)
                {
                    return Ok(splice);
                }
                let text = flow_item(&one_line(value, true)?);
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

    /// The splice that writes an empty `[]` as a block list holding `value`, when the `[]` is
    /// the value of a key written in block style and ends its line, so that `entities: []`
    /// becomes `entities:` with the item on the line below, two columns in; `None` for a list
    /// inside a flow mapping or followed by anything but a line break.
    fn empty_list_as_block(&self, list: &Node, value: &Value) -> Option<Splice> {
        let source = self.source();
        let rest = &source[list.span.end..];
        if !rest
            .split('\n')
            .next()
            .unwrap_or_default()
            .trim()
            .is_empty()
        {
            return None;
        }
        let line_start = self.line_start(list.span.start);
        let before = &source[line_start..list.span.start];
        let mut key = before.trim_start_matches(' ');
        let mut column = before.len() - key.len();
        while let Some(after) = key.strip_prefix("- ") {
            key = after.trim_start_matches(' ');
            column = before.len() - key.len();
        }
        let name = key.trim_end().strip_suffix(':')?;
        if !is_name(name) {
            return None;
        }
        let item = column + 2;
        let start = line_start + before.trim_end_matches(' ').len();
        Some(Splice::new(
            start,
            list.span.end,
            format!("\n{}{}", " ".repeat(item), after_dash(value, item)),
        ))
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
        Value::Source(source) | Value::Written(source) if !source.trim().contains('\n') => {
            Ok(source.trim().to_owned())
        }
        Value::Source(_) | Value::Written(_) => {
            Err("A value inside `[ ]` or `{ }` is written on one line.".to_owned())
        }
    }
}

/// An item as it is written inside `[ ]`: a pair such as `reveal: box` in braces, since a
/// pair alone does not read there; anything else as it is.
fn flow_item(text: &str) -> String {
    let opens = text.starts_with(['{', '[', '"', '\'']);
    match text.split_once(": ") {
        Some((key, _)) if !opens && is_name(key) => format!("{{{text}}}"),
        _ => text.to_owned(),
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
        Value::Source(source) | Value::Written(source)
            if !source.trim().contains('\n') && !source.trim().starts_with("- ") =>
        {
            format!(" {}", source.trim())
        }
        // A block of lines, `|` or `>`, keeps its header after the colon and its lines below.
        Value::Source(source) | Value::Written(source) if source.trim().starts_with(['|', '>']) => {
            let trimmed = source.trim();
            let (header, lines) = trimmed.split_once('\n').unwrap_or((trimmed, ""));
            let indent = " ".repeat(column + 2);
            let mut out = format!(" {}", header.trim_end());
            for line in dedent(lines) {
                out.push('\n');
                if !line.is_empty() {
                    out.push_str(&indent);
                    out.push_str(&line);
                }
            }
            out
        }
        Value::Source(source) | Value::Written(source) => {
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
        Value::Source(source) | Value::Written(source) => {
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
pub(crate) fn value_end(node: &Node) -> usize {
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
