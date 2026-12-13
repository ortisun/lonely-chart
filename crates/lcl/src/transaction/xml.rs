//! An edit of a document of XML that changes only the element it edits.
//!
//! An operation by path is applied to the same document written in YAML, which has the same
//! paths, and the result is written as canonical XML. A document already in the canonical
//! form then differs only where the edit was. A document in another form, with its
//! attributes over several lines or its own indentation, would be rewritten whole, so
//! [`localized`] puts back only the smallest element that holds the change, in the canonical
//! form, and keeps every other byte; it checks that the result reads as the canonical
//! document does, and widens to the element around when it does not.
//!
//! A field that holds parts, edited as its text in the inspector, is one element of XML:
//! [`typed`] writes the text where the field stands, with the comments typed in it, and
//! formats that element alone.

use super::Place;
use crate::syntax::{Node, NodeKind, Syntax, SyntaxTree, parse_as};
use crate::xml::lines;

/// One step from a node to a node inside it: a key of a mapping, or an item of a list.
#[derive(Clone, Debug, PartialEq, Eq)]
enum Step {
    Key(String),
    Item(usize),
}

/// The node at the end of a list of steps.
fn node_at<'t>(root: &'t Node, steps: &[Step]) -> Option<&'t Node> {
    let mut node = root;
    for step in steps {
        node = match (step, &node.kind) {
            (Step::Key(key), NodeKind::Mapping { entries, .. }) => {
                &entries.iter().find(|entry| entry.key.name == *key)?.value
            }
            (Step::Item(at), NodeKind::Sequence { items, .. }) => items.get(*at)?,
            _ => return None,
        };
    }
    Some(node)
}

/// Whether a node is an element of the text: its bytes run from a `<` to a `>`.
fn is_element(node: &Node, source: &str) -> bool {
    let text = node.span.text(source);
    text.starts_with('<') && text.ends_with('>')
}

/// The elements that hold the bytes from `start` to `end`, as steps from the root, the
/// innermost first. The root itself is last.
fn holders(root: &Node, source: &str, start: usize, end: usize) -> Vec<Vec<Step>> {
    let mut found = vec![Vec::new()];
    let mut node = root;
    let mut steps = Vec::new();
    loop {
        let inside = |child: &Node| {
            child.span.start <= start && end <= child.span.end && !child.span.is_empty()
        };
        let next = match &node.kind {
            NodeKind::Mapping { entries, .. } => entries
                .iter()
                .find(|entry| inside(&entry.value))
                .map(|entry| (Step::Key(entry.key.name.clone()), &entry.value)),
            NodeKind::Sequence { items, .. } => items
                .iter()
                .enumerate()
                .find(|(_, item)| inside(item))
                .map(|(at, item)| (Step::Item(at), item)),
            _ => None,
        };
        let Some((step, child)) = next else { break };
        steps.push(step);
        if is_element(child, source) {
            found.push(steps.clone());
        }
        node = child;
    }
    found.reverse();
    found
}

/// The canonical form of a text of XML, or `None` when it does not read.
fn canonical(source: &str) -> Option<String> {
    crate::xml::format(source).ok()
}

/// The text of `original` with the element at each of `candidates` in turn replaced by the
/// same element of `canonical`, moved to the indentation of the one it replaces: the first
/// whose canonical form is `canonical`, so it means the same and holds the same comments.
fn put_back(
    original: &SyntaxTree,
    canonical_text: &str,
    canonical_tree: &SyntaxTree,
    candidates: &[Vec<Step>],
) -> Option<String> {
    for steps in candidates {
        let (Some(old), Some(new)) = (
            node_at(&original.root, steps),
            node_at(&canonical_tree.root, steps),
        ) else {
            continue;
        };
        if !is_element(old, &original.source) || !is_element(new, canonical_text) {
            continue;
        }
        let replacement = lines::shift(
            new.span.text(canonical_text),
            &lines::prefix_at(canonical_text, new.span.start),
            &lines::prefix_at(&original.source, old.span.start),
        );
        let mut candidate = String::with_capacity(original.source.len() + replacement.len());
        candidate.push_str(&original.source[..old.span.start]);
        candidate.push_str(&replacement);
        candidate.push_str(&original.source[old.span.end..]);
        if canonical(&candidate).as_deref() == Some(canonical_text) {
            return Some(candidate);
        }
    }
    None
}

/// The bytes where two texts differ: the first, and the end of the difference in each.
fn difference(old: &str, new: &str) -> (usize, usize, usize) {
    let mut start = old
        .bytes()
        .zip(new.bytes())
        .take_while(|(a, b)| a == b)
        .count();
    while !old.is_char_boundary(start) || !new.is_char_boundary(start) {
        start -= 1;
    }
    let mut common = old[start..]
        .bytes()
        .rev()
        .zip(new[start..].bytes().rev())
        .take_while(|(a, b)| a == b)
        .count();
    while !old.is_char_boundary(old.len() - common) || !new.is_char_boundary(new.len() - common) {
        common -= 1;
    }
    (start, old.len() - common, new.len() - common)
}

/// The document `tree` after an edit whose result, written whole in the canonical form, is
/// `written`: `written` itself when the document was already canonical, and otherwise the
/// document with only the element that holds the change rewritten.
pub(super) fn localized(tree: &SyntaxTree, written: String) -> String {
    let Some(before) = canonical(&tree.source) else {
        return written;
    };
    if before == tree.source {
        return written;
    }
    let (start, old_end, _) = difference(&before, &written);
    let before_tree = parse_as(&before, Syntax::Xml);
    let written_tree = parse_as(&written, Syntax::Xml);
    let candidates = holders(&before_tree.root, &before, start, old_end);
    put_back(tree, &written, &written_tree, &candidates).unwrap_or(written)
}

/// The document `source` with the text of XML a person typed for one field that holds parts,
/// or for one item of a list, put where the element at `path` stands: moved to that
/// element's indentation, then that element alone written in the canonical form, with the
/// comments typed in it.
///
/// # Errors
///
/// When `path` names no element, or when the document with the text does not read.
pub(super) fn typed(source: &str, path: &str, text: &str) -> Result<String, String> {
    let tree = parse_as(source, Syntax::Xml);
    let editor = super::Editor { tree: &tree };
    // The actions of `together` and `then` are the value of the action, its element.
    let path = match path.rsplit_once('/') {
        Some((action, "actions")) if crate::schema::element_at(path, "actions") != "actions" => {
            action
        }
        _ => path,
    };
    let node = match editor.find(path)? {
        Place::Entry { mapping, index } => &mapping.entries().unwrap_or_default()[index].value,
        Place::Item { list, index } => &list.items().unwrap_or_default()[index],
        Place::Missing { key, .. } => {
            return Err(format!("`{path}` names nothing: there is no key `{key}`."));
        }
    };
    if !is_element(node, source) {
        return Err(format!("`{path}` is not written as an element of its own."));
    }
    let placed = lines::indent(text.trim(), &lines::prefix_at(source, node.span.start));
    let mut with = String::with_capacity(source.len() + placed.len());
    with.push_str(&source[..node.span.start]);
    with.push_str(&placed);
    with.push_str(&source[node.span.end..]);
    let typed_tree = parse_as(&with, Syntax::Xml);
    if crate::diagnostic::has_error(&typed_tree.diagnostics) {
        return Err(
            "The text would leave the document unreadable, so nothing was changed.".to_owned(),
        );
    }
    let Some(formatted) = canonical(&with) else {
        return Ok(with);
    };
    if formatted == with {
        return Ok(with);
    }
    let formatted_tree = parse_as(&formatted, Syntax::Xml);
    let end = node.span.start + placed.len();
    let candidates = holders(&typed_tree.root, &with, node.span.start, end);
    Ok(put_back(&typed_tree, &formatted, &formatted_tree, &candidates).unwrap_or(formatted))
}

#[cfg(test)]
mod tests {
    use super::{localized, typed};
    use crate::syntax::{Syntax, parse_as};

    const LOOSE: &str = r#"<?xml version="1.0" encoding="UTF-8"?>
<lcl xmlns="https://github.com/ortisun/lonely-chart/lcl/1.0" version="1.0">
    <document   id="x" title="A"/>
    <model>
        <entities>
            <entity id="a"
                    title="A"/>
            <entity id="b" title="B"/>
        </entities>
    </model>
</lcl>
"#;

    #[test]
    fn a_change_in_a_document_of_another_form_rewrites_only_its_element() {
        let tree = parse_as(LOOSE, Syntax::Xml);
        let mut written = crate::xml::format(LOOSE).expect("it reads");
        written = written.replace(r#"title="B""#, r#"title="Bee""#);
        let out = localized(&tree, written);
        assert_eq!(
            out,
            LOOSE.replace(
                r#"<entity id="b" title="B"/>"#,
                r#"<entity id="b" title="Bee"/>"#
            )
        );
    }

    #[test]
    fn a_typed_element_takes_the_place_and_keeps_its_comment() {
        let out = typed(
            LOOSE,
            "model/entities",
            "<entities>\n<!-- the first -->\n<entity title=\"A\" id=\"a\"/>\n</entities>",
        )
        .expect("it applies");
        assert!(out.contains(
            "    <model>\n        <entities>\n          <!-- the first -->\n          <entity id=\"a\" title=\"A\"/>\n        </entities>\n    </model>"
        ), "{out}");
        assert!(out.starts_with(&LOOSE[..LOOSE.find("<model>").expect("a model")]));
    }
}
