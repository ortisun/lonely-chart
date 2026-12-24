//! The schema pass: the keys, the types and the values of a document (codes `LCL-S...`).
//!
//! The parser keeps every value as text. This pass walks the syntax tree with the schema of
//! LCL 1.0, written as data in `schema/definition.rs`, and checks each key against the part
//! it is in and each value against the type of its field, so `title: no` is text and
//! `loop: yes` is refused (design 3, contract 3). It runs only on a tree with no parse error.
//!
//! ```
//! let source = "lcl: 1.0\ndocument:\n  id: kiosk\n  title: A kiosk\nstories:\n  - id: main\n    loop: yes\n    scenes: []\n";
//! let diagnostics = lcl::check(source);
//! assert_eq!(diagnostics[0].code, "LCL-S010");
//! assert_eq!(diagnostics[0].fix.as_deref(), Some("true"));
//! ```

pub(crate) mod definition;
mod describe;
mod language;
pub(crate) mod value;

pub use describe::{Description, KeyDescription, describe};
pub(crate) use describe::{element_at, field_at};
pub use language::{ActionPart, Key, Part, actions, parts};

use std::fmt::Write as _;

use definition::{ObjectSchema, Type};

use std::collections::HashMap;

use crate::diagnostic::{Diagnostic, Severity};
use crate::evidence;
use crate::expression::{self, Written};
use crate::span::Span;
use crate::syntax::{Entry, Node, NodeKind, ScalarStyle, Syntax, SyntaxTree, is_name};

/// The versions of the language this compiler reads, as `lcl:` writes them.
pub const SUPPORTED_VERSIONS: &[&str] = &["1.0"];

/// Check a syntax tree against the schema of LCL 1.0 and return the diagnostics of the
/// schema pass, in no particular order.
#[must_use]
pub fn check(tree: &SyntaxTree) -> Vec<Diagnostic> {
    let mut checker = Checker::new(tree);
    checker.root(&tree.root);
    checker.diagnostics
}

/// The canonical order of the keys of each mapping that the schema knows, by the byte where
/// the mapping starts: the order of the fields of its part of the schema.
pub(crate) fn key_orders(tree: &SyntaxTree) -> HashMap<usize, Vec<&'static str>> {
    let mut checker = Checker::new(tree);
    checker.root(&tree.root);
    checker.orders
}

/// The expressions of a document, each in a field that the schema types as an expression,
/// in the order they are written.
pub(crate) fn expressions(tree: &SyntaxTree) -> Vec<Written> {
    let mut checker = Checker::new(tree);
    checker.root(&tree.root);
    checker.expressions
}

struct Checker<'a> {
    source: &'a str,
    /// The spelling of the document, in which a message writes the values it gives as hints.
    syntax: Syntax,
    diagnostics: Vec<Diagnostic>,
    orders: HashMap<usize, Vec<&'static str>>,
    expressions: Vec<Written>,
}

/// Where a value sits, for the words of a message: the field that holds it.
#[derive(Clone, Copy)]
struct Field<'a> {
    name: &'a str,
}

impl<'a> Checker<'a> {
    fn new(tree: &'a SyntaxTree) -> Self {
        Self {
            source: &tree.source,
            syntax: tree.syntax,
            diagnostics: Vec::new(),
            orders: HashMap::new(),
            expressions: Vec::new(),
        }
    }

    /// Read an expression the schema accepted, report it with `LCL-S040` when it cannot be
    /// read, and keep it for the later passes.
    fn expression(&mut self, node: &Node) {
        let Some(written) = Written::of(node, self.source) else {
            return;
        };
        if let Some(diagnostic) = expression::syntax(&written) {
            self.diagnostics.push(diagnostic);
        }
        self.expressions.push(written);
    }

    fn error(&mut self, code: &'static str, span: Span, message: String) -> &mut Diagnostic {
        self.diagnostics
            .push(Diagnostic::error(code, span, message));
        self.diagnostics
            .last_mut()
            .expect("a diagnostic was just pushed")
    }

    fn text(&self, span: Span) -> &str {
        span.text(self.source)
    }

    // ------------------------------------------------------------------ the root

    fn root(&mut self, root: &Node) {
        let Some(entries) = root.entries() else {
            let message = if root.is_empty() {
                "The file is empty. A document starts with `lcl: 1.0` and `document:`.".to_owned()
            } else {
                "A document is a mapping of keys, starting with `lcl: 1.0`.".to_owned()
            };
            self.error("LCL-S001", Span::empty(root.span.start), message);
            return;
        };
        match entries.iter().position(|entry| entry.key.name == "lcl") {
            None => {
                let first = &entries[0].key;
                let name = &first.name;
                let fix = format!("lcl: 1.0\n{}", self.text(first.span));
                self.error(
                    "LCL-S001",
                    first.span,
                    format!(
                        "The file does not say its version of LCL. Add `lcl: 1.0` before `{name}`."
                    ),
                )
                .fix = Some(fix);
            }
            Some(at) => {
                let entry = &entries[at];
                if at > 0 {
                    self.error(
                        "LCL-S003",
                        entry.key.span,
                        "`lcl` is the first key of the file, so that a tool reads the version before the rest. Move it to the top.".to_owned(),
                    );
                }
                self.version(entry);
            }
        }
        self.object(root, &definition::ROOT, Field { name: "the file" });
    }

    fn version(&mut self, entry: &Entry) {
        let Some(scalar) = entry.value.scalar() else {
            self.error(
                "LCL-S002",
                value_span(entry),
                "`lcl` takes the version of the language, such as `1.0`.".to_owned(),
            );
            return;
        };
        if !SUPPORTED_VERSIONS.contains(&scalar.value.as_str()) {
            let supported = SUPPORTED_VERSIONS.join("`, `");
            self.error(
                "LCL-S002",
                entry.value.span,
                format!(
                    "This compiler reads LCL `{supported}`, and the file is written in `{}`.",
                    scalar.value
                ),
            );
        }
    }

    // ------------------------------------------------------------------ objects

    /// Check a mapping against the keys of one part of a document.
    fn object(&mut self, node: &Node, schema: &'static ObjectSchema, field: Field<'_>) {
        self.orders.insert(
            node.span.start,
            schema.fields.iter().map(|field| field.name).collect(),
        );
        let Some(entries) = node.entries() else {
            self.wrong_type(
                node,
                field,
                &format!("a mapping of the keys of {}", article(schema.name)),
            );
            return;
        };
        for entry in entries {
            match schema.field(&entry.key.name) {
                Some(known) => {
                    if !(schema.name == "the file" && known.name == "lcl") {
                        self.value(entry, &known.ty, Field { name: known.name });
                    }
                }
                None => self.unknown_key(entry, schema),
            }
        }
        for required in schema.fields.iter().filter(|field| field.required) {
            if schema.name == "the file" && required.name == "lcl" {
                continue;
            }
            // A key written under its former name is reported once, as unknown with a fix.
            let renamed = RENAMED.iter().any(|(old, new)| {
                *new == required.name && entries.iter().any(|entry| entry.key.name == *old)
            });
            if !renamed && !entries.iter().any(|entry| entry.key.name == required.name) {
                self.missing(node, entries, required.name, schema.name);
            }
        }
        let canvas_appearance =
            std::ptr::eq(schema, std::ptr::from_ref(&definition::CANVAS_APPEARANCE));
        if canvas_appearance && entries.iter().any(|entry| entry.key.name == "members") {
            self.group(node, entries);
            return;
        }
        if canvas_appearance
            && !entries
                .iter()
                .any(|entry| matches!(entry.key.name.as_str(), "entity" | "relation" | "id"))
        {
            self.error(
                "LCL-S005",
                where_missing(node, entries),
                "This appearance names nothing it shows. Give it `entity`, `relation`, or its own `id`.".to_owned(),
            );
        }
        if canvas_appearance && entries.iter().any(|entry| entry.key.name == "asset") {
            self.asset(entries);
        }
        if std::ptr::eq(schema, std::ptr::from_ref(&definition::IMPORT)) {
            let kinds: Vec<&Entry> = entries
                .iter()
                .filter(|entry| matches!(entry.key.name.as_str(), "library" | "theme" | "assets"))
                .collect();
            if let [first, _, ..] = kinds[..] {
                let names: Vec<String> = kinds
                    .iter()
                    .map(|entry| format!("`{}`", entry.key.name))
                    .collect();
                self.error(
                    "LCL-S018",
                    kinds[1].key.span,
                    format!(
                        "An import brings one thing, and this one names {}. Write one import for `{}` and another for each of the others.",
                        names.join(" and "),
                        first.key.name
                    ),
                );
            }
        }
    }

    /// Check the keys of an appearance drawn by an asset (decision record 35): the drawing
    /// replaces its `shape`, it is a box, so it has no ends of a line, and it takes its colors
    /// from its `stroke` (`LCL-S017`).
    fn asset(&mut self, entries: &[Entry]) {
        for entry in entries {
            let message = match entry.key.name.as_str() {
                "shape" => {
                    "An appearance is drawn by its `shape` or by an `asset`, not both. Remove one."
                }
                "relation" => {
                    "An asset is drawn in a box, and a relation is drawn as a line between two. Draw the asset as an appearance of its own, with its own `id`."
                }
                "from" | "to" | "connector" | "line" | "head" | "tail" | "via" | "from-side"
                | "to-side" => {
                    "An asset is drawn in a box, so it has no `from`, `to`, `connector`, `line`, `head`, `tail`, `via`, `from-side` or `to-side`. Give it `at` and `size`."
                }
                "fill" => {
                    "The drawing of an asset decides what it fills, so it has no `fill`. Use `stroke` for its color."
                }
                _ => continue,
            };
            self.error("LCL-S017", entry.key.span, message.to_owned());
        }
    }

    /// Check the keys of a group: it has an `id`, and only the keys of
    /// [`definition::GROUP_KEYS`], because its place and its size come from its members and
    /// its frame is a rectangle (`LCL-S013`). A container, a group with its own place, has
    /// both `at` and `size` (design 11, decision 1).
    fn group(&mut self, node: &Node, entries: &[Entry]) {
        if !entries.iter().any(|entry| entry.key.name == "id") {
            self.missing(node, entries, "id", "group");
        }
        let at = entries.iter().find(|entry| entry.key.name == "at");
        let size = entries.iter().find(|entry| entry.key.name == "size");
        if let (Some(given), None) | (None, Some(given)) = (at, size) {
            let (has, lacks) = if given.key.name == "at" {
                ("at", "size")
            } else {
                ("size", "at")
            };
            self.error(
                "LCL-S013",
                given.key.span,
                format!(
                    "A container takes its place and its size together, so a group with `{has}` needs `{lacks}` too. Give it `{lacks}`, or remove `{has}` to take its bounds from its members."
                ),
            );
        }
        for entry in entries {
            let name = entry.key.name.as_str();
            // A key no appearance has is already reported as unknown.
            if definition::CANVAS_APPEARANCE.field(name).is_none() {
                continue;
            }
            if !definition::GROUP_KEYS.contains(&name) {
                let reason = match name {
                    "entity" | "relation" => {
                        "A group shows no entity or relation of its own: it names appearances that do"
                    }
                    "from" | "to" | "rotate" => {
                        "A group takes its place and its size from its members"
                    }
                    _ => "A group has only a name, its members and the look of its frame",
                };
                self.error(
                    "LCL-S013",
                    entry.key.span,
                    format!("{reason}, so it has no `{name}`. Remove the key, or give it to the members."),
                );
                continue;
            }
            if name == "shape"
                && let Some(scalar) = entry.value.scalar()
                && scalar.value != definition::GROUP_SHAPE
                && definition::SHAPES.contains(&scalar.value.as_str())
            {
                let shape = &scalar.value;
                self.error(
                    "LCL-S013",
                    entry.value.span,
                    format!(
                        "The frame of a group is a rectangle, so its `shape` cannot be `{shape}`."
                    ),
                )
                .fix = Some(definition::GROUP_SHAPE.to_owned());
            }
        }
    }

    fn unknown_key(&mut self, entry: &Entry, schema: &ObjectSchema) {
        let name = &entry.key.name;
        // A view of another kind than a canvas places its own content (design 8).
        if schema.name == "view" && name == "layout" {
            self.error(
                "LCL-S016",
                entry.key.span,
                "`layout` arranges the appearances of a canvas view, and this view is not a canvas: Mermaid lays out its own source, and an image is drawn as it is. Remove `layout`, or make the view a canvas.".to_owned(),
            );
            return;
        }
        let owner = if schema.name == "the file" {
            "The file".to_owned()
        } else if schema.name.starts_with("evidence of") {
            format!("E{}", &schema.name[1..])
        } else {
            format!("`{}`", schema.name)
        };
        let names = schema.fields.iter().map(|field| field.name);
        let mut message = format!("{owner} has no key `{name}`.");
        let renamed = RENAMED
            .iter()
            .find(|(old, new)| old == name && schema.field(new).is_some())
            .map(|(_, new)| *new);
        if let Some(new) = renamed {
            let _ = write!(message, " The key is now `{new}`.");
            self.error("LCL-S004", entry.key.span, message).fix = Some(new.to_owned());
            return;
        }
        let suggestion = nearest(name, names);
        if let Some(suggestion) = suggestion {
            let _ = write!(message, " Did you mean `{suggestion}`?");
        }
        let diagnostic = self.error("LCL-S004", entry.key.span, message);
        diagnostic.fix = suggestion.map(str::to_owned);
    }

    fn missing(&mut self, node: &Node, entries: &[Entry], key: &str, part: &str) {
        self.error(
            "LCL-S005",
            where_missing(node, entries),
            if part == "the file" {
                format!("`{key}` is missing, and the file needs it.")
            } else {
                format!(
                    "`{key}` is missing, and {} {part} needs it.",
                    if part.starts_with("evidence of") {
                        "all"
                    } else {
                        "every"
                    }
                )
            },
        );
    }

    // ------------------------------------------------------------------ values

    fn value(&mut self, entry: &Entry, ty: &Type, field: Field<'_>) {
        if entry.value.is_empty() {
            if let (Type::Color, Some(comment)) = (ty, entry.trailing_comment)
                && is_hex_color(self.text(comment))
            {
                let text = self.text(comment).to_owned();
                let name = field.name;
                self.error(
                    "LCL-S012",
                    comment,
                    format!(
                        "`{name}` has no value: after a space, `#` starts a comment, so `{text}` was read as a comment. Quote the color."
                    ),
                )
                .fix = Some(format!("\"{text}\""));
                return;
            }
            let name = field.name;
            self.error(
                "LCL-S006",
                entry.key.span,
                format!(
                    "`{name}` has no value. Write its value after the colon, or remove the key."
                ),
            );
            return;
        }
        self.node(&entry.value, ty, field);
    }

    /// Checks a scalar written as a version, a number, a length or a percent.
    fn figure(&mut self, node: &Node, ty: &Type, field: Field<'_>) {
        let (expected, check): (&str, fn(&str) -> bool) = match ty {
            Type::Version => ("a version such as `1.0.0`", is_version),
            Type::Percent => ("a number from 0 to 100", is_percent),
            _ => ("a number", is_number),
        };
        self.scalar_matching(node, field, expected, check);
    }

    fn node(&mut self, node: &Node, ty: &Type, field: Field<'_>) {
        if self.split_expression(node) {
            return;
        }
        match ty {
            Type::Text | Type::Path => {
                if node.scalar().is_none() {
                    self.wrong_type(node, field, "text");
                }
            }
            Type::Identifier | Type::Name => self.identifier(node, field),
            Type::Reference => self.reference(node, field),
            Type::Qualified => self.qualified(node, field),
            Type::Version | Type::Number | Type::Length | Type::Percent => {
                self.figure(node, ty, field);
            }
            Type::Duration => self.with_unit(node, field, "a duration", &["ms", "s"]),
            Type::Angle => self.with_unit(node, field, "an angle", &["deg"]),
            Type::Color => self.color(node, field),
            Type::Boolean => self.boolean(node, field),
            Type::Expression => {
                self.scalar_matching(
                    node,
                    field,
                    "an expression, which starts with `=`",
                    |text| text.starts_with('='),
                );
                self.expression(node);
            }
            Type::NumberOrExpression => {
                self.scalar_matching(
                    node,
                    field,
                    "a number or an expression",
                    is_number_or_expression,
                );
                self.expression(node);
            }
            Type::Point => {
                let expected = self.spelled("a point `[x, y]`", "a point `x, y`");
                self.tuple(node, field, 2, expected, is_number_or_expression);
            }
            Type::Size => {
                let expected = self.spelled("a size `[width, height]`", "a size `width, height`");
                self.tuple(node, field, 2, expected, is_number_or_expression);
            }
            Type::Region => {
                let expected = self.spelled(
                    "a region `[x, y, width, height]`",
                    "a region `x, y, width, height`",
                );
                self.tuple(node, field, 4, expected, is_number_or_expression);
            }
            Type::Range => {
                let expected =
                    self.spelled("a range `[lowest, highest]`", "a range `lowest, highest`");
                self.tuple(node, field, 2, expected, is_number);
            }
            Type::Points => self.points(node, field, 2),
            Type::Bends => self.points(node, field, 1),
            Type::Choice(words) => self.choice(node, field, words),
            Type::Targets => match &node.kind {
                NodeKind::Sequence { items, .. } => {
                    for item in items {
                        self.reference(item, field);
                    }
                }
                _ => self.reference(node, field),
            },
            Type::List(inner) => match &node.kind {
                NodeKind::Sequence { items, .. } => {
                    for item in items {
                        self.node(item, inner, field);
                    }
                }
                _ => self.wrong_type(node, field, "a list"),
            },
            Type::Object(schema) => self.object(node, schema, field),
            Type::View => self.view(node, field),
            Type::Action => self.action(node, field),
            Type::Extensions => self.extensions(node, field),
            Type::Evidence => self.evidence(node, field),
            Type::RepositoryPath => self.repository_path(node, field),
            Type::Revision => self.revision(node, field),
            Type::Lines => self.lines(node, field),
            Type::Operation => self.operation(node, field),
            Type::Url => self.url(node, field),
            Type::Symbol => self.symbol(node, field),
            Type::TestNames => {
                let names = node.items().filter(|items| !items.is_empty());
                if !names.is_some_and(|items| items.iter().all(|item| item.scalar().is_some())) {
                    let expected = self.spelled(
                        "the names of a test, from the outermost group to the test, as a list such as `[payments, a captured payment cannot be captured again]`",
                        "the names of a test, from the outermost group to the test, one `<name>` each, such as `<name>payments</name><name>a captured payment cannot be captured again</name>`",
                    );
                    self.wrong_type(node, field, expected);
                }
            }
            Type::Operations => self.operations(node, field),
        }
    }

    /// A record of evidence, checked by the schema of its kind (decision record 32).
    fn evidence(&mut self, node: &Node, field: Field<'_>) {
        let Some(entries) = node.entries() else {
            self.wrong_type(node, field, "a mapping of the keys of a record of evidence");
            return;
        };
        let kind = node.get("kind");
        match kind
            .and_then(Node::scalar)
            .and_then(|scalar| definition::evidence_schema(&scalar.value))
        {
            Some(schema) => self.object(node, schema, field),
            None => match kind {
                Some(kind) => self.choice(kind, Field { name: "kind" }, definition::EVIDENCE_KINDS),
                None => self.missing(node, entries, "kind", "record of evidence"),
            },
        }
    }

    /// The text of a scalar for a message, with hidden characters removed.
    fn shown(node: &Node) -> Option<String> {
        node.scalar()
            .map(|scalar| crate::mermaid::label::shown(&scalar.value))
    }

    fn repository_path(&mut self, node: &Node, field: Field<'_>) {
        let Some(scalar) = node.scalar() else {
            self.wrong_type(node, field, "a path inside the repository");
            return;
        };
        if let Some(problem) = evidence::path_problem(&scalar.value) {
            let name = field.name;
            let text = Self::shown(node).unwrap_or_default();
            self.error(
                "LCL-S030",
                node.span,
                format!("`{name}` takes a path inside the repository, relative to its root, and `{text}` {problem}."),
            )
            .fix = evidence::path_fix(&scalar.value);
        }
    }

    fn revision(&mut self, node: &Node, field: Field<'_>) {
        let Some(scalar) = node.scalar() else {
            self.wrong_type(node, field, "the full hash of a commit");
            return;
        };
        if let Some(problem) = evidence::revision_problem(&scalar.value) {
            let name = field.name;
            let text = Self::shown(node).unwrap_or_default();
            let fix = (problem == "has capitals").then(|| scalar.value.to_ascii_lowercase());
            self.error(
                "LCL-S031",
                node.span,
                format!("`{name}` takes the full hash of a commit, 40 or 64 lowercase hexadecimal characters, and `{text}` {problem}. A branch moves and a short hash can come to name another commit, so a reviewer could open other code."),
            )
            .fix = fix;
        }
    }

    fn lines(&mut self, node: &Node, field: Field<'_>) {
        let pair = node
            .items()
            .filter(|items| items.len() == 2)
            .and_then(|items| {
                Some((
                    items[0].scalar()?.value.as_str(),
                    items[1].scalar()?.value.as_str(),
                ))
            });
        let problem = match pair {
            Some((first, last)) => evidence::lines_problem(first, last),
            None => Some("this is not a list of two".to_owned()),
        };
        if let Some(problem) = problem {
            let name = field.name;
            let fix = pair
                .filter(|(first, last)| {
                    evidence::lines_problem(first, last).is_some()
                        && evidence::lines_problem(last, first).is_none()
                })
                .map(|(first, last)| format!("[{last}, {first}]"));
            self.error(
                "LCL-S032",
                node.span,
                format!(
                    "`{name}` takes `{}`, whole numbers of lines from 1 with the first not after the last, and {problem}.",
                    self.spelled("[first, last]", "first, last")
                ),
            )
            .fix = fix;
        }
    }

    fn operation(&mut self, node: &Node, field: Field<'_>) {
        let Some(scalar) = node.scalar() else {
            self.wrong_type(node, field, "an operation such as `POST /payments`");
            return;
        };
        if !evidence::is_operation(&scalar.value) {
            let name = field.name;
            let text = Self::shown(node).unwrap_or_default();
            let methods = evidence::METHODS.join("`, `");
            self.error(
                "LCL-S033",
                node.span,
                format!("`{name}` takes a method in capitals, one space and a path from `/`, such as `POST /payments`, and `{text}` is not one. The methods are `{methods}`."),
            )
            .fix = evidence::operation_fix(&scalar.value);
        }
    }

    /// Operations in the order they were sent, each checked as [`Self::operation`] does.
    fn operations(&mut self, node: &Node, field: Field<'_>) {
        if let Some(items) = node.items().filter(|items| !items.is_empty()) {
            for item in items {
                self.operation(item, field);
            }
        } else {
            let expected = self.spelled(
                "operations in the order they were sent, as a list such as `[POST /payments, POST /payments/{id}/capture]`",
                "operations in the order they were sent, one `<operation>` each, such as `<operation>POST /payments</operation>`",
            );
            self.wrong_type(node, field, expected);
        }
    }

    fn url(&mut self, node: &Node, field: Field<'_>) {
        let Some(scalar) = node.scalar() else {
            self.wrong_type(node, field, "an `https` address");
            return;
        };
        if let Some(problem) = evidence::url_problem(&scalar.value) {
            let name = field.name;
            let text = Self::shown(node).unwrap_or_default();
            self.error(
                "LCL-S034",
                node.span,
                format!("`{name}` takes the `https` address of the repository's home page, and `{text}` {problem}."),
            );
        }
    }

    fn symbol(&mut self, node: &Node, field: Field<'_>) {
        let Some(scalar) = node.scalar() else {
            self.wrong_type(node, field, "names joined by `.`");
            return;
        };
        if !evidence::is_symbol(&scalar.value) {
            let name = field.name;
            let text = Self::shown(node).unwrap_or_default();
            self.error(
                "LCL-S035",
                node.span,
                format!("`{name}` takes names joined by `.`, such as `PaymentStore.save`, each a letter, `_`, `$` or `#` followed by letters, digits, `_` or `$`, and `{text}` is not one."),
            );
        }
    }

    /// Report a value whose shape is not the one its field takes.
    /// The hint of a message in the document's spelling: `yaml` or `xml`.
    const fn spelled(&self, yaml: &'static str, xml: &'static str) -> &'static str {
        match self.syntax {
            Syntax::Yaml => yaml,
            Syntax::Xml => xml,
        }
    }

    /// Checks the `points` of a line drawn by hand: two points or more, each two numbers.
    /// Checks a list of points `[x, y]` of two numbers each, at least `least` of them: the
    /// points of a line drawn by hand, or the bends of a connector.
    fn points(&mut self, node: &Node, field: Field<'_>, least: usize) {
        let fits = node.items().is_some_and(|points| {
            points.len() >= least
                && points.iter().all(|point| {
                    point.items().is_some_and(|numbers| {
                        numbers.len() == 2
                            && numbers.iter().all(|number| {
                                number
                                    .scalar()
                                    .is_some_and(|scalar| is_number(&scalar.value))
                            })
                    })
                })
        });
        if !fits {
            let expected = if least >= 2 {
                self.spelled(
                    "points `[[x, y], [x, y], ...]`, two numbers each and two points or more",
                    "points `x,y x,y ...`, two numbers each and two points or more",
                )
            } else {
                self.spelled(
                    "bends `[[x, y], ...]`, two numbers each and one point or more",
                    "bends `x,y ...`, two numbers each and one point or more",
                )
            };
            self.wrong_type(node, field, expected);
        }
    }

    fn wrong_type(&mut self, node: &Node, field: Field<'_>, expected: &str) {
        let found = match &node.kind {
            NodeKind::Mapping { .. } => "this is a mapping".to_owned(),
            // In XML a list of values is the text of one attribute, which the message quotes.
            NodeKind::Sequence { .. }
                if self.syntax == Syntax::Xml && !self.text(node.span).contains('<') =>
            {
                let text = self.text(node.span);
                let text = crate::xml::read::decode(text, true).unwrap_or_else(|_| text.to_owned());
                format!("`{text}` is not one")
            }
            NodeKind::Sequence { items, .. } if items.is_empty() => "this list is empty".to_owned(),
            NodeKind::Sequence { .. } => "this is a list".to_owned(),
            NodeKind::Scalar(scalar) => format!("`{}` is not one", scalar.value),
            NodeKind::Empty => "it has none".to_owned(),
        };
        let name = field.name;
        self.error(
            "LCL-S006",
            node.span,
            format!("`{name}` takes {expected}, and {found}."),
        );
    }

    fn scalar_matching(
        &mut self,
        node: &Node,
        field: Field<'_>,
        expected: &str,
        accept: impl Fn(&str) -> bool,
    ) {
        match node.scalar() {
            Some(scalar) if accept(&scalar.value) => {}
            _ => self.wrong_type(node, field, expected),
        }
    }

    fn identifier(&mut self, node: &Node, field: Field<'_>) {
        let Some(scalar) = node.scalar() else {
            self.wrong_type(node, field, "an identifier");
            return;
        };
        if !is_name(&scalar.value) {
            self.not_an_identifier(node.span, &scalar.value);
        }
    }

    fn not_an_identifier(&mut self, span: Span, text: &str) {
        let mut message = format!(
            "`{text}` is not an identifier. An identifier has lowercase letters from a to z, digits and hyphens, and starts with a letter."
        );
        let suggestion = to_identifier(text).filter(|suggestion| suggestion != text);
        if let Some(suggestion) = &suggestion {
            let _ = write!(message, " Write `{suggestion}`.");
        }
        self.error("LCL-S009", span, message).fix = suggestion;
    }

    /// An identifier, or a view and an identifier joined by `/`.
    fn reference(&mut self, node: &Node, field: Field<'_>) {
        let Some(scalar) = node.scalar() else {
            self.wrong_type(node, field, "a reference");
            return;
        };
        let parts: Vec<&str> = scalar.value.split('/').collect();
        if parts.len() > 2 || !parts.iter().all(|part| is_name(part)) {
            if parts.len() == 1 {
                self.not_an_identifier(node.span, &scalar.value);
            } else {
                let text = &scalar.value;
                self.error(
                    "LCL-S009",
                    node.span,
                    format!("`{text}` is not a reference. A reference is an identifier, or a view and an identifier joined by `/`."),
                );
            }
        }
    }

    fn qualified(&mut self, node: &Node, field: Field<'_>) {
        let Some(scalar) = node.scalar() else {
            self.wrong_type(node, field, "a reference");
            return;
        };
        let parts: Vec<&str> = scalar.value.split('.').collect();
        if parts.len() > 2 || !parts.iter().all(|part| is_name(part)) {
            if parts.len() == 1 {
                self.not_an_identifier(node.span, &scalar.value);
            } else {
                let text = &scalar.value;
                self.error(
                    "LCL-S009",
                    node.span,
                    format!("`{text}` is not a reference. A reference is an identifier, or the alias of an import and an identifier joined by `.`, such as `networking.packet`."),
                );
            }
        }
    }

    fn with_unit(&mut self, node: &Node, field: Field<'_>, what: &str, units: &[&str]) {
        let Some(scalar) = node.scalar() else {
            self.wrong_type(node, field, what);
            return;
        };
        let text = scalar.value.as_str();
        let digits = text.trim_end_matches(|c: char| c.is_ascii_alphabetic());
        let unit = &text[digits.len()..];
        if !is_number(digits) {
            self.wrong_type(
                node,
                field,
                &format!("{what} such as `{}`", example_with_unit(units)),
            );
            return;
        }
        let name = field.name;
        if unit.is_empty() {
            // The unit is not certain, so the advice offers the two readings of the number,
            // not one value written two ways.
            let advice = if units.contains(&"ms") {
                format!("Write `{digits}ms` for milliseconds or `{digits}s` for seconds.")
            } else {
                format!("Write `{digits}{}`.", units[0])
            };
            self.error(
                "LCL-S007",
                node.span,
                format!("`{name}` takes {what} with its unit, and `{text}` has none. {advice}"),
            );
        } else if !units.contains(&unit) {
            let known = units.join("` or `");
            self.error(
                "LCL-S008",
                node.span,
                format!("`{unit}` is not a unit of {what}. Write `{known}`."),
            );
        }
    }

    fn color(&mut self, node: &Node, field: Field<'_>) {
        let Some(scalar) = node.scalar() else {
            self.wrong_type(node, field, self.spelled(COLOR, COLOR_XML));
            return;
        };
        let quoted = matches!(
            scalar.style,
            ScalarStyle::SingleQuoted | ScalarStyle::DoubleQuoted
        );
        if quoted && is_hex_color(&scalar.value) || THEME_COLORS.contains(&scalar.value.as_str()) {
            return;
        }
        if !is_name(&scalar.value) {
            self.wrong_type(node, field, self.spelled(COLOR, COLOR_XML));
            return;
        }
        // A word that names no color of the theme would reach the drawing unchanged, where
        // the browser draws nothing for it.
        let name = field.name;
        let word = &scalar.value;
        let words = THEME_COLORS
            .iter()
            .filter(|color| !SHADES.iter().any(|shade| color.starts_with(shade)))
            .copied()
            .collect::<Vec<_>>()
            .join("`, `");
        self.error(
            "LCL-S014",
            node.span,
            format!(
                "`{name}` takes a color, and `{word}` is not a color of the theme. Write {} such as `{}`, one of `{words}`, or a shade of a color of the palette, `faint-`, `pale-`, `soft-` or `deep-` before it, such as `pale-blue`.",
                self.spelled("a quoted hexadecimal color", "a hexadecimal color"),
                self.spelled("\"#6B7280\"", "#6B7280")
            ),
        );
    }

    /// Report an expression of a flow list that a comma split in two, such as
    /// `[=max(w, 10), 490]`, read as `=max(w` and `10)`, and say to quote it. A quoted
    /// expression is still an expression, because the field decides the type. Gives true when
    /// it reported one, so that the type of the list is not judged as well.
    fn split_expression(&mut self, node: &Node) -> bool {
        let NodeKind::Sequence { flow: true, items } = &node.kind else {
            return false;
        };
        let mut reported = false;
        let mut at = 0;
        while at < items.len() {
            let opened = items[at].scalar().filter(|scalar| {
                scalar.style == ScalarStyle::Plain && scalar.value.starts_with('=')
            });
            let Some(first) = opened else {
                at += 1;
                continue;
            };
            let mut depth = parenthesis_depth(&first.value);
            if depth <= 0 {
                at += 1;
                continue;
            }
            let mut last = at;
            while depth > 0 && last + 1 < items.len() {
                last += 1;
                depth += items[last]
                    .scalar()
                    .map_or(0, |scalar| parenthesis_depth(&scalar.value));
            }
            let start = items[at].span;
            let whole = Span::new(start.start, items[last].span.end);
            let piece = &first.value;
            let joined = self.text(whole).to_owned();
            let advice = if depth == 0 {
                format!("Quote the expression, as `\"{joined}\"`.")
            } else {
                "Close the parenthesis, and quote an expression that holds a comma.".to_owned()
            };
            self.error(
                "LCL-S015",
                start,
                format!("`{piece}` opens a parenthesis that it does not close: in a list, a comma ends an element, so the expression was split. {advice}"),
            );
            reported = true;
            at = last + 1;
        }
        reported
    }

    fn boolean(&mut self, node: &Node, field: Field<'_>) {
        let Some(scalar) = node.scalar() else {
            self.wrong_type(node, field, "`true` or `false`");
            return;
        };
        if scalar.value == "true" || scalar.value == "false" {
            return;
        }
        let name = field.name;
        let text = &scalar.value;
        let fix = match text.to_ascii_lowercase().as_str() {
            "yes" | "y" | "on" | "true" => Some("true"),
            "no" | "n" | "off" | "false" => Some("false"),
            _ => None,
        };
        self.error(
            "LCL-S010",
            node.span,
            format!("`{name}` takes `true` or `false`, and `{text}` is neither."),
        )
        .fix = fix.map(str::to_owned);
    }

    fn tuple(
        &mut self,
        node: &Node,
        field: Field<'_>,
        length: usize,
        expected: &str,
        accept: fn(&str) -> bool,
    ) {
        let fits = node.items().is_some_and(|items| {
            items.len() == length
                && items
                    .iter()
                    .all(|item| item.scalar().is_some_and(|scalar| accept(&scalar.value)))
        });
        if !fits {
            self.wrong_type(node, field, expected);
            return;
        }
        for item in node.items().unwrap_or(&[]) {
            self.expression(item);
        }
    }

    fn choice(&mut self, node: &Node, field: Field<'_>, words: &[&str]) {
        let Some(scalar) = node.scalar() else {
            self.wrong_type(node, field, "one word");
            return;
        };
        if words.contains(&scalar.value.as_str()) {
            return;
        }
        let name = field.name;
        let text = &scalar.value;
        let list = words.join("`, `");
        let mut message =
            format!("`{name}` takes one of `{list}`, and `{text}` is not one of them.");
        let suggestion = nearest(text, words.iter().copied());
        if let Some(suggestion) = suggestion {
            let _ = write!(message, " Did you mean `{suggestion}`?");
        }
        self.error("LCL-S006", node.span, message).fix = suggestion.map(str::to_owned);
    }

    fn view(&mut self, node: &Node, field: Field<'_>) {
        let Some(entries) = node.entries() else {
            self.wrong_type(node, field, "a mapping of the keys of a view");
            return;
        };
        let kind = node
            .get("kind")
            .and_then(Node::scalar)
            .map(|scalar| scalar.value.as_str());
        match kind.and_then(definition::view_schema) {
            Some(schema) => self.object(node, schema, field),
            None if kind.is_some() => {
                let kind_node = node.get("kind").expect("the kind was read from it");
                self.choice(kind_node, Field { name: "kind" }, definition::VIEW_KINDS);
            }
            None => {
                if node.get("kind").is_some_and(|kind| !kind.is_empty()) {
                    self.wrong_type(
                        node.get("kind").expect("checked"),
                        Field { name: "kind" },
                        "one word",
                    );
                } else {
                    self.missing(node, entries, "kind", "view");
                }
            }
        }
    }

    fn action(&mut self, node: &Node, field: Field<'_>) {
        let entries = match node.entries() {
            Some(entries) if entries.len() == 1 => entries,
            _ => {
                let expected = self.spelled(
                    "one action, such as `reveal: pod`",
                    "one action, such as `<reveal target=\"pod\"/>`",
                );
                self.wrong_type(node, field, expected);
                return;
            }
        };
        let entry = &entries[0];
        let name = entry.key.name.as_str();
        let Some(action) = definition::action_schema(name) else {
            let mut message = format!("`{name}` is not an action.");
            let suggestion = nearest(name, definition::ACTIONS.iter().map(|action| action.name));
            if let Some(suggestion) = suggestion {
                let _ = write!(message, " Did you mean `{suggestion}`?");
            }
            self.error("LCL-S004", entry.key.span, message).fix = suggestion.map(str::to_owned);
            return;
        };
        let written_in_full = matches!(entry.value.kind, NodeKind::Mapping { .. });
        match action.short {
            Some(short) if !written_in_full => {
                let ty = &action
                    .object
                    .field(short)
                    .expect("the short field is a field")
                    .ty;
                self.value(entry, ty, Field { name: action.name });
            }
            _ => self.value(
                entry,
                &Type::Object(&action.object),
                Field { name: action.name },
            ),
        }
    }

    fn extensions(&mut self, node: &Node, field: Field<'_>) {
        let Some(entries) = node.entries() else {
            self.wrong_type(node, field, "a mapping of the names of plugins");
            return;
        };
        for entry in entries {
            let name = &entry.key.name;
            self.diagnostics.push(Diagnostic::new(
                "LCL-S011",
                Severity::Warning,
                entry.key.span,
                format!(
                    "No installed plugin declares `{name}`, so its data is kept and not checked."
                ),
            ));
        }
    }
}

/// The span to report a value that is wrong or missing after `key:`.
fn value_span(entry: &Entry) -> Span {
    if entry.value.is_empty() {
        entry.key.span
    } else {
        entry.value.span
    }
}

/// Where to report a key missing from a mapping: a flow mapping as a whole, the first key of
/// a block mapping, so that the span stays on one line.
fn where_missing(node: &Node, entries: &[Entry]) -> Span {
    match (&node.kind, entries.first()) {
        (NodeKind::Mapping { flow: false, .. }, Some(first)) => first.key.span,
        _ => node.span,
    }
}

/// `a` or `an` before a part of a document.
fn article(name: &str) -> String {
    if name.starts_with("the ") {
        return name.to_owned();
    }
    let vowel = name.starts_with(['a', 'e', 'i', 'o', 'u']);
    format!("{} {name}", if vowel { "an" } else { "a" })
}

fn is_number(text: &str) -> bool {
    let digits = text.strip_prefix('-').unwrap_or(text);
    let (whole, fraction) = digits.split_once('.').unwrap_or((digits, "0"));
    !whole.is_empty()
        && !fraction.is_empty()
        && whole.bytes().all(|byte| byte.is_ascii_digit())
        && fraction.bytes().all(|byte| byte.is_ascii_digit())
}

fn is_number_or_expression(text: &str) -> bool {
    is_number(text) || text.starts_with('=')
}

fn is_version(text: &str) -> bool {
    let parts: Vec<&str> = text.split('.').collect();
    parts.len() == 3
        && parts
            .iter()
            .all(|part| !part.is_empty() && part.bytes().all(|byte| byte.is_ascii_digit()))
}

/// The words a document may write for a color, each a color of the theme that the renderer
/// resolves in the current theme. `libraries/themes/colors.json` gives the token each one
/// names, and a test keeps the two lists equal.
///
/// ```
/// assert!(lcl::schema::THEME_COLORS.contains(&"accent"));
/// assert!(!lcl::schema::THEME_COLORS.contains(&"grey"));
/// ```
pub const THEME_COLORS: &[&str] = &[
    "foreground",
    "background",
    "muted",
    "accent",
    "blue",
    "orange",
    "teal",
    "vermilion",
    "purple",
    "sky",
    "yellow",
    "gray",
    "pale-blue",
    "pale-orange",
    "pale-teal",
    "pale-vermilion",
    "pale-purple",
    "pale-sky",
    "pale-yellow",
    "pale-gray",
    "faint-blue",
    "faint-orange",
    "faint-teal",
    "faint-vermilion",
    "faint-purple",
    "faint-sky",
    "faint-yellow",
    "faint-gray",
    "soft-blue",
    "soft-orange",
    "soft-teal",
    "soft-vermilion",
    "soft-purple",
    "soft-sky",
    "soft-yellow",
    "soft-gray",
    "deep-blue",
    "deep-orange",
    "deep-teal",
    "deep-vermilion",
    "deep-purple",
    "deep-sky",
    "deep-yellow",
    "deep-gray",
];

/// The prefixes of the shades of a color of the palette among [`THEME_COLORS`], from the
/// lightest fill to the strongest line, as the color picker of the studio offers them.
const SHADES: &[&str] = &["faint-", "pale-", "soft-", "deep-"];

/// Keys that were renamed while the language is at a version 0 of its form: a key written
/// under its former name gets `LCL-S004` with the new name as its fix, and no `LCL-S005` for
/// the new one. An image view named its file `asset` until every view took `source`.
const RENAMED: &[(&str, &str)] = &[("asset", "source")];

/// What a color field takes, as a message says it.
const COLOR: &str = "a color: a quoted hexadecimal color such as `\"#1F6FEB\"`, or a color of the theme such as `accent`";
/// [`COLOR`] in XML, where an attribute holds a hexadecimal color with no quotes of its own.
const COLOR_XML: &str =
    "a color: a hexadecimal color such as `#1F6FEB`, or a color of the theme such as `accent`";

/// How many more parentheses a text opens than it closes.
fn parenthesis_depth(text: &str) -> i64 {
    text.chars().fold(0, |depth, c| match c {
        '(' => depth + 1,
        ')' => depth - 1,
        _ => depth,
    })
}

/// A number from 0 to 100, as an opacity in percent.
fn is_percent(text: &str) -> bool {
    is_number(text)
        && text
            .parse::<f64>()
            .is_ok_and(|value| (0.0..=100.0).contains(&value))
}

fn is_hex_color(text: &str) -> bool {
    text.strip_prefix('#').is_some_and(|hex| {
        matches!(hex.len(), 3 | 4 | 6 | 8) && hex.bytes().all(|byte| byte.is_ascii_hexdigit())
    })
}

fn example_with_unit(units: &[&str]) -> String {
    format!("400{}", units[0])
}

/// The identifier a text most likely meant: lowercase, accents removed, spaces as hyphens.
fn to_identifier(text: &str) -> Option<String> {
    let mut identifier = String::new();
    for c in text.chars().flat_map(char::to_lowercase) {
        let plain = match c {
            'a'..='z' | '0'..='9' => c,
            'à' | 'á' | 'â' | 'ã' | 'ä' | 'å' => 'a',
            'ç' => 'c',
            'è' | 'é' | 'ê' | 'ë' => 'e',
            'ì' | 'í' | 'î' | 'ï' => 'i',
            'ñ' => 'n',
            'ò' | 'ó' | 'ô' | 'õ' | 'ö' => 'o',
            'ù' | 'ú' | 'û' | 'ü' => 'u',
            'ý' | 'ÿ' => 'y',
            ' ' | '_' | '-' | '.' => '-',
            _ => continue,
        };
        if plain == '-' && (identifier.is_empty() || identifier.ends_with('-')) {
            continue;
        }
        identifier.push(plain);
    }
    let identifier = identifier.trim_end_matches('-').to_owned();
    is_name(&identifier).then_some(identifier)
}

/// The field that the short form of an action fills, such as `target` for `reveal: pod`.
pub(crate) fn short_field(action: &str) -> Option<&'static str> {
    definition::action_schema(action).and_then(|action| action.short)
}

/// The known name closest to `name`, when it is close enough to be a misspelling: at most
/// two edits, counting a swap of two neighbors as one, and fewer edits than its length.
/// Of two names as close, the first in alphabetical order, so that the answer never depends on
/// the order of `known`, which can come from a hash map.
pub(crate) fn nearest<'a>(name: &str, known: impl Iterator<Item = &'a str>) -> Option<&'a str> {
    known
        .map(|candidate| (distance(name, candidate), candidate))
        .filter(|&(edits, candidate)| edits <= 2 && edits < name.len().min(candidate.len()))
        .min()
        .map(|(_, candidate)| candidate)
}

/// The optimal string alignment distance between two words.
fn distance(a: &str, b: &str) -> usize {
    let a: Vec<char> = a.chars().collect();
    let b: Vec<char> = b.chars().collect();
    let mut table = vec![vec![0usize; b.len() + 1]; a.len() + 1];
    for (i, row) in table.iter_mut().enumerate() {
        row[0] = i;
    }
    for (j, cell) in table[0].iter_mut().enumerate() {
        *cell = j;
    }
    for i in 1..=a.len() {
        for j in 1..=b.len() {
            let cost = usize::from(a[i - 1] != b[j - 1]);
            let mut best = (table[i - 1][j] + 1)
                .min(table[i][j - 1] + 1)
                .min(table[i - 1][j - 1] + cost);
            if i > 1 && j > 1 && a[i - 1] == b[j - 2] && a[i - 2] == b[j - 1] {
                best = best.min(table[i - 2][j - 2] + 1);
            }
            table[i][j] = best;
        }
    }
    table[a.len()][b.len()]
}

#[cfg(test)]
mod tests {
    use super::{distance, is_number, nearest, to_identifier};

    #[test]
    fn a_swap_of_two_letters_is_one_edit() {
        assert_eq!(distance("langauge", "language"), 1);
        assert_eq!(
            nearest("langauge", ["id", "title", "language"].into_iter()),
            Some("language")
        );
        assert_eq!(nearest("xyz", ["id", "title"].into_iter()), None);
        // Found by the fuzzer: `quest` is two edits from both, and the order of a hash map
        // chose between them.
        for known in [["request", "query"], ["query", "request"]] {
            assert_eq!(nearest("quest", known.into_iter()), Some("query"));
        }
    }

    #[test]
    fn an_identifier_is_proposed_without_accents() {
        assert_eq!(to_identifier("Introdução").as_deref(), Some("introducao"));
        assert_eq!(to_identifier("Data Link").as_deref(), Some("data-link"));
        assert_eq!(to_identifier("42"), None);
    }

    #[test]
    fn numbers_are_written_with_digits_and_one_point() {
        assert!(is_number("0.05") && is_number("-3") && is_number("1920"));
        assert!(!is_number("1e3") && !is_number(".5") && !is_number("5.") && !is_number("800ms"));
    }
}
