//! The writer of LCL in XML: a tree of either spelling written as the canonical XML of the
//! language.
//!
//! The canonical form: the XML declaration; the root element with the namespace of LCL, the
//! namespace of XML Schema, its `xsi:schemaLocation` and its `version` when the tree has one,
//! one on a line; two
//! spaces of indentation a level; the attributes of an element in the order of the fields of
//! its part, on the line of its start tag; an element with nothing inside written `<a/>`; a
//! comment on its own lines before the element it belongs to, a comment that belongs to an
//! attribute before the element of that attribute; and at most one blank line where the
//! author left one, never as the first line inside an element.

use std::fmt::Write as _;

use super::spelling::{Item, Spelling, Split, element_of, field_spelling};
use super::{NAMESPACE, PLUGIN_NAMESPACE, XSI};
use crate::convert::comments::{Comments, entry_start};
use crate::format::INDENT;
use crate::schema::definition::{self, ObjectSchema};
use crate::syntax::{Entry, Node, NodeKind, SyntaxTree, is_name};

/// Write a tree as canonical XML, with `location` as the place of the XSD in
/// `xsi:schemaLocation`.
///
/// # Errors
///
/// When a value holds a character XML 1.0 cannot hold, such as a control character; the
/// message names the value.
pub(crate) fn document(tree: &SyntaxTree, location: &str) -> Result<String, String> {
    let mut writer = Writer {
        comments: Comments::of(tree),
        out: String::new(),
        problem: None,
    };
    writer
        .out
        .push_str("<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n");
    writer.root(&tree.root, location);
    let rest = writer.comments.rest();
    writer.comments_of(rest, 0);
    match writer.problem {
        Some(problem) => Err(problem),
        None => Ok(writer.out),
    }
}

struct Writer {
    comments: Comments,
    out: String,
    problem: Option<String>,
}

/// A field written as an attribute: its name and its text, before escaping.
struct Attribute {
    name: String,
    value: String,
}

impl Writer {
    fn line(&mut self, indent: usize, text: &str) {
        let _ = writeln!(self.out, "{}{text}", " ".repeat(indent));
    }

    fn comment(&mut self, lines: &[String], indent: usize) {
        let lines: Vec<String> = lines.iter().map(|line| safe_comment(line)).collect();
        match lines.as_slice() {
            [] => {}
            [only] if only.is_empty() => self.line(indent, "<!-- -->"),
            [only] => self.line(indent, &format!("<!-- {only} -->")),
            [first, middle @ .., last] => {
                self.line(indent, &format!("<!-- {first}"));
                for line in middle {
                    if line.is_empty() {
                        self.out.push('\n');
                    } else {
                        self.line(indent + 5, line);
                    }
                }
                self.line(indent + 5, &format!("{last} -->"));
            }
        }
    }

    /// The groups of comments of one place, written as one comment: comments written next to
    /// each other read back as one group, so the canonical form writes them as one.
    fn comments_of(&mut self, groups: Vec<Vec<String>>, indent: usize) {
        let lines: Vec<String> = groups.into_iter().flatten().collect();
        if !lines.is_empty() {
            self.comment(&lines, indent);
        }
    }

    /// The blank line and the comments before a node.
    fn before(&mut self, start: usize, first: bool, indent: usize, extra: Vec<Vec<String>>) {
        let mut groups = self.comments.take(start);
        groups.extend(extra);
        if self.comments.blank(start) && !first {
            self.out.push('\n');
        }
        self.comments_of(groups, indent);
    }

    fn root(&mut self, root: &Node, location: &str) {
        let Some(entries) = root.entries() else {
            return;
        };
        // A document that does not say its version is written without one, so that it still
        // gives `LCL-S001`: the writer never adds what the author did not write.
        let version = entries
            .iter()
            .find(|entry| entry.key.name == "lcl")
            .and_then(|entry| entry.value.scalar())
            .map(|scalar| scalar.value.clone());
        let mut hoisted = Vec::new();
        for entry in entries {
            if entry.key.name == "lcl" {
                hoisted.extend(self.comments.take_inside(&entry.value));
                hoisted.extend(self.comments.take(entry_start(entry)));
            }
        }
        self.comments_of(hoisted, 0);
        let pad = " ".repeat("<lcl ".len());
        let _ = write!(
            self.out,
            "<lcl xmlns=\"{NAMESPACE}\"\n{pad}xmlns:xsi=\"{XSI}\"\n{pad}xsi:schemaLocation=\"{}\"",
            escape_attribute(&format!("{NAMESPACE} {location}")),
        );
        if let Some(version) = version {
            let _ = write!(
                self.out,
                "\n{pad}version=\"{}\"",
                escape_attribute(&version)
            );
        }
        let children: Vec<&Entry> = ordered(entries, Some(&definition::ROOT))
            .into_iter()
            .filter(|entry| entry.key.name != "lcl")
            .collect();
        if children.is_empty() {
            self.out.push_str("/>\n");
            return;
        }
        self.out.push_str(">\n");
        for (at, entry) in children.into_iter().enumerate() {
            self.field(entry, Some(&definition::ROOT), INDENT, at == 0);
        }
        self.out.push_str("</lcl>\n");
    }

    /// A field written as an element of its own, or as a part the schema does not know.
    fn field(&mut self, entry: &Entry, schema: Option<&ObjectSchema>, indent: usize, first: bool) {
        let name = entry.key.name.as_str();
        let spelling = schema.and_then(|schema| field_spelling(schema, name));
        let start = entry_start(entry);
        let value = &entry.value;
        match spelling {
            Some(Spelling::Text) if value.scalar().is_some() => {
                self.before(start, first, indent, Vec::new());
                let text = value
                    .scalar()
                    .map(|scalar| scalar.value.as_str())
                    .unwrap_or_default();
                self.check(name, text);
                let element = if text.is_empty() {
                    format!("<{name}/>")
                } else {
                    format!("<{name}>{}</{name}>", escape_text(text))
                };
                self.line(indent, &element);
            }
            Some(Spelling::Object(part)) if value.entries().is_some() => {
                self.part(name, value, Some(part), indent, start, first, Vec::new());
            }
            Some(Spelling::List(item)) if value.items().is_some() => {
                self.before(start, first, indent, Vec::new());
                self.list(name, value, item, indent);
            }
            Some(Spelling::Extensions) if value.entries().is_some() => {
                self.before(start, first, indent, Vec::new());
                self.extensions(value, indent);
            }
            _ => {
                self.before(start, first, indent, Vec::new());
                self.generic(name, value, indent, None);
            }
        }
    }

    /// A part: an element with its attributes, then its elements.
    #[allow(clippy::too_many_arguments)]
    fn part(
        &mut self,
        name: &str,
        node: &Node,
        schema: Option<&ObjectSchema>,
        indent: usize,
        start: usize,
        first: bool,
        extra: Vec<Vec<String>>,
    ) {
        let entries = node.entries().unwrap_or_default();
        // The element of a view or a record of evidence is named by its kind, so its `kind` is
        // not written again as an attribute: the reader takes it from the name. A kind the
        // schema does not know, such as `<imports>` inside `<views>`, names its element too.
        let kinded = match schema {
            Some(schema) => {
                definition::VIEW_KINDS.iter().any(|kind| {
                    definition::view_schema(kind).is_some_and(|view| std::ptr::eq(view, schema))
                }) || definition::EVIDENCE_KINDS.iter().any(|kind| {
                    definition::evidence_schema(kind)
                        .is_some_and(|record| std::ptr::eq(record, schema))
                })
            }
            None => node
                .get("kind")
                .and_then(Node::scalar)
                .is_some_and(|kind| kind.value == name),
        };
        let mut attributes = Vec::new();
        let mut elements = Vec::new();
        let mut hoisted = extra;
        for entry in ordered(entries, schema) {
            if kinded && entry.key.name == "kind" {
                hoisted.extend(self.comments.take(entry_start(entry)));
                continue;
            }
            let spelling = schema.and_then(|schema| field_spelling(schema, &entry.key.name));
            let split = match spelling {
                Some(Spelling::Attribute(split)) => Some(split),
                None if is_attribute_value(&entry.value) => Some(Split::One),
                _ => None,
            };
            match split {
                Some(split) => {
                    hoisted.extend(self.comments.take(entry_start(entry)));
                    hoisted.extend(self.comments.take_inside(&entry.value));
                    let value = attribute_text(&entry.value, split);
                    self.check(&entry.key.name, &value);
                    attributes.push(Attribute {
                        name: entry.key.name.clone(),
                        value,
                    });
                }
                _ => elements.push(entry),
            }
        }
        self.before(start, first, indent, hoisted);
        self.element(name, &attributes, indent, elements.is_empty());
        if elements.is_empty() {
            return;
        }
        for (at, entry) in elements.into_iter().enumerate() {
            self.field(entry, schema, indent + INDENT, at == 0);
        }
        self.line(indent, &format!("</{name}>"));
    }

    /// A start tag, closed at once when the element holds nothing.
    fn element(&mut self, name: &str, attributes: &[Attribute], indent: usize, empty: bool) {
        let mut tag = format!("<{name}");
        for attribute in attributes {
            let _ = write!(
                tag,
                " {}=\"{}\"",
                attribute.name,
                escape_attribute(&attribute.value)
            );
        }
        tag.push_str(if empty { "/>" } else { ">" });
        self.line(indent, &tag);
    }

    fn list(&mut self, name: &str, list: &Node, item: Item, indent: usize) {
        let items = list.items().unwrap_or_default();
        if items.is_empty() {
            self.line(indent, &format!("<{name}/>"));
            return;
        }
        self.line(indent, &format!("<{name}>"));
        for (at, node) in items.iter().enumerate() {
            self.item(node, item, indent + INDENT, at == 0);
        }
        self.line(indent, &format!("</{name}>"));
    }

    fn item(&mut self, node: &Node, item: Item, indent: usize, first: bool) {
        let start = node.span.start;
        match item {
            Item::Object(schema) if node.entries().is_some() => {
                self.part(
                    element_of(schema),
                    node,
                    Some(schema),
                    indent,
                    start,
                    first,
                    Vec::new(),
                );
            }
            Item::View | Item::Evidence if node.entries().is_some() => {
                let kind = node
                    .get("kind")
                    .and_then(Node::scalar)
                    .map(|scalar| scalar.value.as_str())
                    .filter(|kind| is_name(kind));
                let schema = kind.and_then(|kind| match item {
                    Item::View => definition::view_schema(kind),
                    _ => definition::evidence_schema(kind),
                });
                let name = match (kind, item) {
                    (Some(kind), _) => kind,
                    (None, Item::View) => "view",
                    (None, _) => "record",
                };
                self.part(name, node, schema, indent, start, first, Vec::new());
            }
            Item::Action => self.action(node, indent, first),
            Item::Text(name) if node.scalar().is_some() => {
                self.before(start, first, indent, Vec::new());
                let text = node
                    .scalar()
                    .map(|scalar| scalar.value.as_str())
                    .unwrap_or_default();
                self.check(name, text);
                self.line(indent, &format!("<{name}>{}</{name}>", escape_text(text)));
            }
            _ => {
                self.before(start, first, indent, Vec::new());
                self.generic("item", node, indent, None);
            }
        }
    }

    /// An action: an element named by it. The short form `reveal: pod` is written with the
    /// field it fills, `<reveal target="pod"/>`.
    fn action(&mut self, node: &Node, indent: usize, first: bool) {
        let start = node.span.start;
        let Some([entry]) = node.entries() else {
            self.before(start, first, indent, Vec::new());
            self.generic("item", node, indent, None);
            return;
        };
        let name = entry.key.name.as_str();
        let value = &entry.value;
        let mut hoisted = self.comments.take(entry_start(entry));
        let Some(action) = definition::action_schema(name) else {
            self.before(start, first, indent, hoisted);
            self.generic(name, value, indent, None);
            return;
        };
        if action.short == Some("actions") {
            let inner = value
                .items()
                .or_else(|| value.get("actions").and_then(Node::items))
                .unwrap_or_default();
            if value.entries().is_some() {
                hoisted.extend(self.comments.take(value.span.start));
            }
            self.before(start, first, indent, hoisted);
            if inner.is_empty() {
                self.line(indent, &format!("<{name}/>"));
                return;
            }
            self.line(indent, &format!("<{name}>"));
            for (at, child) in inner.iter().enumerate() {
                self.action(child, indent + INDENT, at == 0);
            }
            self.line(indent, &format!("</{name}>"));
            return;
        }
        if value.entries().is_some() {
            self.part(
                name,
                value,
                Some(&action.object),
                indent,
                start,
                first,
                hoisted,
            );
            return;
        }
        hoisted.extend(self.comments.take_inside(value));
        self.before(start, first, indent, hoisted);
        let mut attributes = Vec::new();
        if let Some(short) = action.short {
            let split = field_spelling(&action.object, short)
                .and_then(|spelling| match spelling {
                    Spelling::Attribute(split) => Some(split),
                    _ => None,
                })
                .unwrap_or(Split::One);
            let text = attribute_text(value, split);
            self.check(short, &text);
            attributes.push(Attribute {
                name: short.to_owned(),
                value: text,
            });
        }
        self.element(name, &attributes, indent, true);
    }

    /// `<ext>`: each plugin's data in an element named by the plugin, in its namespace.
    fn extensions(&mut self, node: &Node, indent: usize) {
        let entries = node.entries().unwrap_or_default();
        if entries.is_empty() {
            self.line(indent, "<ext/>");
            return;
        }
        self.line(indent, "<ext>");
        for (at, entry) in entries.iter().enumerate() {
            self.before(entry_start(entry), at == 0, indent + INDENT, Vec::new());
            let namespace = format!("{PLUGIN_NAMESPACE}{}", entry.key.name);
            self.generic(
                &entry.key.name,
                &entry.value,
                indent + INDENT,
                Some(&namespace),
            );
        }
        self.line(indent, "</ext>");
    }

    /// A value the schema says nothing of, written by its shape: a text as the text of its
    /// element, a list as `<item>` elements, a mapping as attributes and elements.
    fn generic(&mut self, name: &str, node: &Node, indent: usize, namespace: Option<&str>) {
        let declared = namespace.map_or_else(String::new, |namespace| {
            format!(" xmlns=\"{}\"", escape_attribute(namespace))
        });
        match &node.kind {
            NodeKind::Scalar(scalar) => {
                self.check(name, &scalar.value);
                if scalar.value.is_empty() {
                    self.line(indent, &format!("<{name}{declared}/>"));
                } else {
                    self.line(
                        indent,
                        &format!("<{name}{declared}>{}</{name}>", escape_text(&scalar.value)),
                    );
                }
            }
            NodeKind::Sequence { items, .. } => {
                if items.is_empty() {
                    self.line(indent, &format!("<{name}{declared}/>"));
                    return;
                }
                self.line(indent, &format!("<{name}{declared}>"));
                for (at, item) in items.iter().enumerate() {
                    self.before(item.span.start, at == 0, indent + INDENT, Vec::new());
                    self.generic("item", item, indent + INDENT, None);
                }
                self.line(indent, &format!("</{name}>"));
            }
            NodeKind::Mapping { entries, .. } => {
                let mut tag = format!("<{name}{declared}");
                let mut elements = Vec::new();
                let mut hoisted = Vec::new();
                for entry in entries {
                    if let Some(scalar) = entry.value.scalar() {
                        hoisted.extend(self.comments.take(entry_start(entry)));
                        self.check(&entry.key.name, &scalar.value);
                        let _ = write!(
                            tag,
                            " {}=\"{}\"",
                            entry.key.name,
                            escape_attribute(&scalar.value)
                        );
                    } else {
                        elements.push(entry);
                    }
                }
                self.comments_of(hoisted, indent);
                if elements.is_empty() {
                    tag.push_str("/>");
                    self.line(indent, &tag);
                    return;
                }
                tag.push('>');
                self.line(indent, &tag);
                for (at, entry) in elements.into_iter().enumerate() {
                    self.before(entry_start(entry), at == 0, indent + INDENT, Vec::new());
                    self.generic(&entry.key.name, &entry.value, indent + INDENT, None);
                }
                self.line(indent, &format!("</{name}>"));
            }
            NodeKind::Empty => self.line(indent, &format!("<{name}{declared}/>")),
        }
    }

    /// Note the first value that XML 1.0 cannot hold.
    fn check(&mut self, name: &str, value: &str) {
        if self.problem.is_some() {
            return;
        }
        if let Some(c) = value.chars().find(|&c| {
            (c < ' ' && !matches!(c, '\t' | '\n' | '\r')) || c == '\u{fffe}' || c == '\u{ffff}'
        }) {
            self.problem = Some(format!(
                "The value of `{name}` holds the character U+{:04X}, which XML 1.0 cannot hold. Remove it first.",
                u32::from(c)
            ));
        }
    }
}

/// A value of a field the schema does not know that fits an attribute: a text.
const fn is_attribute_value(node: &Node) -> bool {
    matches!(node.kind, NodeKind::Scalar(_))
}

/// The entries of a mapping in the order of the fields of its part; keys the part does not
/// have keep their order, after the others.
pub(crate) fn ordered<'a>(entries: &'a [Entry], schema: Option<&ObjectSchema>) -> Vec<&'a Entry> {
    let mut ordered: Vec<&Entry> = entries.iter().collect();
    if let Some(schema) = schema {
        let rank = |entry: &&Entry| {
            schema
                .fields
                .iter()
                .position(|field| field.name == entry.key.name)
                .unwrap_or(schema.fields.len())
        };
        ordered.sort_by_key(rank);
    }
    ordered
}

/// The text of an attribute: a value, or the values of a list joined as the field splits
/// them.
pub(crate) fn attribute_text(node: &Node, split: Split) -> String {
    match &node.kind {
        NodeKind::Scalar(scalar) => scalar.value.clone(),
        NodeKind::Sequence { items, .. } if split == Split::Pairs => items
            .iter()
            .map(|point| attribute_text(point, Split::Commas).replace(", ", ","))
            .collect::<Vec<_>>()
            .join(" "),
        NodeKind::Sequence { items, .. } => {
            let values: Vec<&str> = items
                .iter()
                .map(|item| item.scalar().map_or("", |scalar| scalar.value.as_str()))
                .collect();
            values.join(if split == Split::Commas { ", " } else { " " })
        }
        _ => String::new(),
    }
}

/// A comment that XML can hold: `--` cannot appear inside one.
fn safe_comment(line: &str) -> String {
    let mut text = line.to_owned();
    while text.contains("--") {
        text = text.replace("--", "- -");
    }
    text
}

/// A value in double quotes: `&`, `<` and `"` as references, and the characters that an
/// attribute would read as a space, as numbers.
pub(crate) fn escape_attribute(value: &str) -> String {
    let mut out = String::with_capacity(value.len());
    for c in value.chars() {
        match c {
            '&' => out.push_str("&amp;"),
            '<' => out.push_str("&lt;"),
            '"' => out.push_str("&quot;"),
            '\n' => out.push_str("&#10;"),
            '\t' => out.push_str("&#9;"),
            '\r' => out.push_str("&#13;"),
            other => out.push(other),
        }
    }
    out
}

/// The text of an element: `&` and `<` as references, `>` after `]]`, and a carriage return
/// as a number, so that it is read back.
pub(crate) fn escape_text(value: &str) -> String {
    let mut out = String::with_capacity(value.len());
    for c in value.chars() {
        match c {
            '&' => out.push_str("&amp;"),
            '<' => out.push_str("&lt;"),
            '>' if out.ends_with("]]") => out.push_str("&gt;"),
            '\r' => out.push_str("&#13;"),
            other => out.push(other),
        }
    }
    out
}
