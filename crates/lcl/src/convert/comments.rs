//! The comments and blank lines of a tree, placed where a writer of either spelling finds
//! them again.
//!
//! A comment on a line of its own belongs to the first node after it: the next key or item,
//! in the order the text is written. A comment after a value, on the same line, belongs to
//! the last node that starts on that line, and is written on a line of its own before it.
//! Comments on lines that follow each other form one group, written as one comment of XML or
//! as lines of `#` in YAML. A comment after the last node of the file stays
//! at its end. A node remembers whether the author left a blank line before it, so that a
//! writer keeps at most one there.
//!
//! The rule is the same in both directions, so a document written in one spelling, then in
//! the other, then in the first again, keeps its comments where the first writing put them.

use std::collections::{BTreeMap, BTreeSet};

use crate::syntax::{Node, NodeKind, Syntax, SyntaxTree, TokenKind};

/// The comments of a tree, by the node each one belongs to.
#[derive(Debug, Default)]
pub(crate) struct Comments {
    /// The groups of comments before a node, by the offset where the node starts.
    before: BTreeMap<usize, Vec<Vec<String>>>,
    /// The nodes after a blank line, by the offset where the node starts.
    blank: BTreeSet<usize>,
    /// The groups after the last node.
    after: Vec<Vec<String>>,
}

/// Where a key and its value start: the key in YAML, the `<` of its element in XML.
pub(crate) fn entry_start(entry: &crate::syntax::Entry) -> usize {
    entry.key.span.start.min(entry.value.span.start)
}

impl Comments {
    /// The comments of a tree, each placed before the node it belongs to.
    pub(crate) fn of(tree: &SyntaxTree) -> Self {
        let mut starts = BTreeSet::new();
        collect_starts(&tree.root, &mut starts);
        let groups = groups(tree);
        let mut comments = Self::default();
        let source = tree.source.as_str();
        for start in &starts {
            if blank_before(source, *start) {
                comments.blank.insert(*start);
            }
        }
        for (group_start, group_end, lines, trailing) in groups {
            if trailing {
                let line = source[..group_start].rfind('\n').map_or(0, |at| at + 1);
                if let Some(&start) = starts.range(line..group_start).next_back() {
                    comments.before.entry(start).or_default().push(lines);
                    continue;
                }
            }
            match starts.range(group_end..).next() {
                Some(&start) => {
                    if blank_before(source, group_start)
                        && comments.before.get(&start).is_none_or(Vec::is_empty)
                    {
                        comments.blank.insert(start);
                    }
                    comments.before.entry(start).or_default().push(lines);
                }
                None => comments.after.push(lines),
            }
        }
        comments
    }

    /// Take the groups of comments before the node that starts at `start`, once.
    pub(crate) fn take(&mut self, start: usize) -> Vec<Vec<String>> {
        self.before.remove(&start).unwrap_or_default()
    }

    /// Take the groups of comments of every node inside `node`, its own included, for a node
    /// written where no comment can go inside it, such as an attribute or a flow mapping.
    pub(crate) fn take_inside(&mut self, node: &Node) -> Vec<Vec<String>> {
        let mut starts = BTreeSet::new();
        starts.insert(node.span.start);
        collect_starts(node, &mut starts);
        let mut taken = Vec::new();
        for start in starts {
            taken.extend(self.take(start));
        }
        taken
    }

    /// True when a node inside `node`, other than `node` itself, has a comment before it.
    pub(crate) fn has_inside(&self, node: &Node) -> bool {
        let mut starts = BTreeSet::new();
        collect_starts(node, &mut starts);
        starts.remove(&node.span.start);
        starts.iter().any(|start| self.before.contains_key(start))
    }

    /// True when the author left a blank line before the node that starts at `start`.
    pub(crate) fn blank(&self, start: usize) -> bool {
        self.blank.contains(&start)
    }

    /// Every group not taken yet, the ones after the last node last.
    pub(crate) fn rest(&mut self) -> Vec<Vec<String>> {
        let mut rest: Vec<Vec<String>> = std::mem::take(&mut self.before)
            .into_values()
            .flatten()
            .collect();
        rest.append(&mut self.after);
        rest
    }
}

/// The offsets where the keys and items inside a node start.
fn collect_starts(node: &Node, starts: &mut BTreeSet<usize>) {
    match &node.kind {
        NodeKind::Mapping { entries, .. } => {
            for entry in entries {
                starts.insert(entry_start(entry));
                collect_starts(&entry.value, starts);
            }
        }
        NodeKind::Sequence { items, .. } => {
            for item in items {
                starts.insert(item.span.start);
                collect_starts(item, starts);
            }
        }
        NodeKind::Scalar(_) | NodeKind::Empty => {}
    }
}

/// True when a blank line comes before `at`, past white space and the dash of an item.
fn blank_before(source: &str, at: usize) -> bool {
    let bytes = source.as_bytes();
    let mut at = at.min(bytes.len());
    let mut breaks = 0;
    while at > 0 {
        match bytes[at - 1] {
            b'\n' => breaks += 1,
            b' ' | b'\t' | b'\r' => {}
            b'-' if breaks == 0 => {}
            _ => break,
        }
        at -= 1;
    }
    at > 0 && breaks >= 2
}

/// The comments of a tree as groups of lines, with where each group starts and ends, and
/// whether it follows a value on its line.
fn groups(tree: &SyntaxTree) -> Vec<(usize, usize, Vec<String>, bool)> {
    let source = tree.source.as_str();
    let mut found: Vec<(usize, usize, Vec<String>, bool)> = Vec::new();
    for token in &tree.tokens {
        if token.kind != TokenKind::Comment {
            continue;
        }
        let text = token.span.text(source);
        let lines = match tree.syntax {
            Syntax::Yaml => vec![yaml_line(text)],
            Syntax::Xml => xml_lines(text),
        };
        let line = source[..token.span.start]
            .rfind('\n')
            .map_or(0, |at| at + 1);
        let trailing = !source[line..token.span.start]
            .trim_matches([' ', '\t', '\r', '\u{feff}'])
            .is_empty();
        let joins = !trailing
            && found.last().is_some_and(|(_, end, _, last_trailing)| {
                let between = &source[*end..token.span.start];
                !last_trailing && between.trim_matches([' ', '\t', '\r']) == "\n"
            });
        match found.last_mut() {
            Some((_, end, group, _)) if joins => {
                group.extend(lines);
                *end = token.span.end;
            }
            _ => found.push((token.span.start, token.span.end, lines, trailing)),
        }
    }
    found
}

/// The text of a comment of YAML, without its `#` and the one space after it.
fn yaml_line(text: &str) -> String {
    let text = text.strip_prefix('#').unwrap_or(text);
    text.strip_prefix(' ').unwrap_or(text).trim_end().to_owned()
}

/// The lines of a comment of XML, without `<!--` and `-->`, each trimmed, with the blank
/// lines at its start and end removed.
fn xml_lines(text: &str) -> Vec<String> {
    let inner = text
        .strip_prefix("<!--")
        .and_then(|rest| rest.strip_suffix("-->"))
        .unwrap_or(text);
    let mut lines: Vec<String> = inner.lines().map(|line| line.trim().to_owned()).collect();
    while lines.first().is_some_and(String::is_empty) {
        lines.remove(0);
    }
    while lines.last().is_some_and(String::is_empty) {
        lines.pop();
    }
    if lines.is_empty() {
        lines.push(String::new());
    }
    lines
}
