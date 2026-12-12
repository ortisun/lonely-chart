//! The writer of LCL in YAML: a tree of either spelling written as YAML, then given to the
//! formatter, so the result is the canonical form of `lonely-chart fmt`.
//!
//! A part is a block mapping. An item of a list whose values all fit on a line, with no
//! comment and no line break inside it, is a flow mapping, `- {id: pod, title: Pod}`; a list of values is a
//! flow list, `[a, b]`; an action is `- reveal: pod` or `- move: {target: pod, to: [1, 2]}`.

use std::fmt::Write as _;

use super::comments::{Comments, entry_start};
use crate::format::{INDENT, scalar_text};
use crate::schema::definition::{self, ObjectSchema};
use crate::syntax::{Entry, Node, NodeKind, SyntaxTree};
use crate::xml::spelling::{Item, Spelling, field_spelling};
use crate::xml::write::ordered;

/// The longest line of a flow mapping; a longer item is written as a block.
const FLOW_WIDTH: usize = 160;

/// Write a tree as YAML in the canonical form.
pub(crate) fn document(tree: &SyntaxTree) -> String {
    let mut writer = Writer {
        comments: Comments::of(tree),
        out: String::new(),
    };
    if let Some(entries) = tree.root.entries() {
        for (at, entry) in ordered(entries, Some(&definition::ROOT))
            .into_iter()
            .enumerate()
        {
            writer.entry(entry, Some(&definition::ROOT), 0, at == 0);
        }
    }
    for group in writer.comments.rest() {
        writer.comment(&group, 0);
    }
    crate::format::format(&writer.out).unwrap_or(writer.out)
}

struct Writer {
    comments: Comments,
    out: String,
}

/// What a list holds, as the writer needs it.
#[derive(Clone, Copy)]
enum Holds {
    Item(Item),
    Values,
}

impl Writer {
    fn line(&mut self, indent: usize, text: &str) {
        let _ = writeln!(self.out, "{}{text}", " ".repeat(indent));
    }

    fn comment(&mut self, lines: &[String], indent: usize) {
        for line in lines {
            if line.is_empty() {
                self.line(indent, "#");
            } else {
                self.line(indent, &format!("# {line}"));
            }
        }
    }

    fn before(&mut self, start: usize, first: bool, indent: usize, extra: Vec<Vec<String>>) {
        let mut groups = self.comments.take(start);
        groups.extend(extra);
        if self.comments.blank(start) && !first {
            self.out.push('\n');
        }
        for group in groups {
            self.comment(&group, indent);
        }
    }

    /// `key: value`, with the value on the line when it fits there.
    fn entry(&mut self, entry: &Entry, schema: Option<&ObjectSchema>, indent: usize, first: bool) {
        let name = entry.key.name.as_str();
        let value = &entry.value;
        let spelling = schema.and_then(|schema| field_spelling(schema, name));
        self.before(entry_start(entry), first, indent, Vec::new());
        match &value.kind {
            NodeKind::Mapping { entries, .. } => {
                let part = match spelling {
                    Some(Spelling::Object(part)) => Some(part),
                    _ => None,
                };
                self.line(indent, &format!("{name}:"));
                for (at, inner) in ordered(entries, part).into_iter().enumerate() {
                    self.entry(inner, part, indent + INDENT, at == 0);
                }
            }
            NodeKind::Sequence { items, .. } => {
                let holds = match spelling {
                    Some(Spelling::List(item)) => Holds::Item(item),
                    _ => Holds::Values,
                };
                if matches!(holds, Holds::Values) && self.flat(value) {
                    let text = inline(value);
                    self.line(indent, &format!("{name}: {text}"));
                } else if items.is_empty() {
                    self.line(indent, &format!("{name}: []"));
                } else {
                    self.line(indent, &format!("{name}:"));
                    self.items(items, holds, indent + INDENT);
                }
            }
            NodeKind::Scalar(scalar) => {
                self.line(
                    indent,
                    &format!("{name}: {}", scalar_text(&scalar.value, false)),
                );
            }
            NodeKind::Empty => self.line(indent, &format!("{name}:")),
        }
    }

    fn items(&mut self, items: &[Node], holds: Holds, indent: usize) {
        for (at, item) in items.iter().enumerate() {
            self.item(item, holds, indent, at == 0);
        }
    }

    fn item(&mut self, item: &Node, holds: Holds, indent: usize, first: bool) {
        let (schema, action) = match holds {
            Holds::Item(Item::Object(schema)) => (Some(schema), false),
            Holds::Item(Item::View) => (
                item.get("kind")
                    .and_then(Node::scalar)
                    .and_then(|kind| definition::view_schema(&kind.value)),
                false,
            ),
            Holds::Item(Item::Evidence) => (
                item.get("kind")
                    .and_then(Node::scalar)
                    .and_then(|kind| definition::evidence_schema(&kind.value)),
                false,
            ),
            Holds::Item(Item::Action) => (None, true),
            Holds::Item(Item::Text(_)) | Holds::Values => (None, false),
        };
        if action {
            self.action(item, indent, first);
            return;
        }
        match &item.kind {
            NodeKind::Mapping { entries, .. } => {
                if self.flat(item) {
                    let hoisted = self.comments.take_inside(item);
                    self.before(item.span.start, first, indent, hoisted);
                    let text = Self::flow_mapping(entries, schema);
                    if text.len() + indent + 2 <= FLOW_WIDTH {
                        self.line(indent, &format!("- {text}"));
                        return;
                    }
                    self.block_item(entries, schema, indent);
                } else {
                    self.before(item.span.start, first, indent, Vec::new());
                    self.block_item(entries, schema, indent);
                }
            }
            NodeKind::Sequence { items, .. } => {
                self.before(item.span.start, first, indent, Vec::new());
                self.line(indent, "-");
                self.items(items, Holds::Values, indent + INDENT);
            }
            NodeKind::Scalar(scalar) => {
                self.before(item.span.start, first, indent, Vec::new());
                self.line(indent, &format!("- {}", scalar_text(&scalar.value, false)));
            }
            NodeKind::Empty => {
                self.before(item.span.start, first, indent, Vec::new());
                self.line(indent, "-");
            }
        }
    }

    /// A mapping as an item of a block list: its first key on the line of the dash.
    fn block_item(&mut self, entries: &[Entry], schema: Option<&ObjectSchema>, indent: usize) {
        let from = self.out.len();
        for (at, entry) in ordered(entries, schema).into_iter().enumerate() {
            self.entry(entry, schema, indent + INDENT, at == 0);
        }
        // The first line that is not a comment takes the dash.
        let written = self.out[from..].to_owned();
        let mut rewritten = String::with_capacity(written.len() + 2);
        let mut dashed = false;
        for line in written.split_inclusive('\n') {
            let trimmed = line.trim_start();
            if !dashed && !trimmed.is_empty() && !trimmed.starts_with('#') {
                let _ = write!(rewritten, "{}- {trimmed}", " ".repeat(indent));
                dashed = true;
            } else {
                rewritten.push_str(line);
            }
        }
        self.out.truncate(from);
        self.out.push_str(&rewritten);
    }

    /// An action: `- name: value`, with the value on the line when it fits there.
    fn action(&mut self, item: &Node, indent: usize, first: bool) {
        let Some([entry]) = item.entries() else {
            self.item(item, Holds::Values, indent, first);
            return;
        };
        let name = entry.key.name.as_str();
        let value = &entry.value;
        let schema = definition::action_schema(name);
        let nested = schema.is_some_and(|action| action.short == Some("actions"));
        if nested {
            let inner = value
                .items()
                .or_else(|| value.get("actions").and_then(Node::items))
                .unwrap_or_default();
            let mut hoisted = self.comments.take(entry_start(entry));
            if value.entries().is_some() {
                hoisted.extend(self.comments.take(value.span.start));
            }
            self.before(item.span.start, first, indent, hoisted);
            if inner.is_empty() {
                self.line(indent, &format!("- {name}: []"));
                return;
            }
            self.line(indent, &format!("- {name}:"));
            self.items(inner, Holds::Item(Item::Action), indent + 2 * INDENT);
            return;
        }
        let part = schema.map(|action| &action.object);
        match &value.kind {
            NodeKind::Mapping { entries, .. } if !self.flat(value) => {
                self.before(item.span.start, first, indent, Vec::new());
                self.line(indent, &format!("- {name}:"));
                for (at, inner) in ordered(entries, part).into_iter().enumerate() {
                    self.entry(inner, part, indent + 2 * INDENT, at == 0);
                }
            }
            NodeKind::Mapping { entries, .. } => {
                let hoisted = self.comments.take_inside(item);
                self.before(item.span.start, first, indent, hoisted);
                let text = Self::flow_mapping(entries, part);
                self.line(indent, &format!("- {name}: {text}"));
            }
            _ => {
                let hoisted = self.comments.take_inside(item);
                self.before(item.span.start, first, indent, hoisted);
                let text = inline(value);
                self.line(indent, &format!("- {name}: {text}"));
            }
        }
    }

    /// True when a value fits on one line and holds no comment: a text, a list of texts, or
    /// a mapping of those, with no line break.
    fn flat(&self, node: &Node) -> bool {
        let flat_value = |value: &Node| match &value.kind {
            NodeKind::Scalar(scalar) => !scalar.value.contains('\n'),
            NodeKind::Empty => true,
            NodeKind::Sequence { items, .. } => items.iter().all(|item| item.scalar().is_some()),
            NodeKind::Mapping { .. } => false,
        };
        let shape = match &node.kind {
            NodeKind::Mapping { entries, .. } => {
                entries.iter().all(|entry| flat_value(&entry.value))
            }
            _ => flat_value(node),
        };
        shape && !self.comments.has_inside(node)
    }

    fn flow_mapping(entries: &[Entry], schema: Option<&ObjectSchema>) -> String {
        let parts: Vec<String> = ordered(entries, schema)
            .into_iter()
            .map(|entry| format!("{}: {}", entry.key.name, inline_in_flow(&entry.value)))
            .collect();
        format!("{{{}}}", parts.join(", "))
    }
}

/// A value written on one line of YAML, as a transaction's `source` writes it: `Pod`,
/// `[760, 490]` or `{target: pod, to: [1, 2]}`.
pub(crate) fn inline(node: &Node) -> String {
    match &node.kind {
        NodeKind::Scalar(scalar) => scalar_text(&scalar.value, false),
        _ => inline_in_flow(node),
    }
}

fn inline_in_flow(node: &Node) -> String {
    match &node.kind {
        NodeKind::Scalar(scalar) => scalar_text(&scalar.value, true),
        NodeKind::Sequence { items, .. } => {
            let parts: Vec<String> = items.iter().map(inline_in_flow).collect();
            format!("[{}]", parts.join(", "))
        }
        NodeKind::Mapping { entries, .. } => {
            let parts: Vec<String> = entries
                .iter()
                .map(|entry| format!("{}: {}", entry.key.name, inline_in_flow(&entry.value)))
                .collect();
            format!("{{{}}}", parts.join(", "))
        }
        NodeKind::Empty => "\"\"".to_owned(),
    }
}
