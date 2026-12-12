//! The Mermaid files of the views: read through the package, reported, and bound to the
//! appearances that name their parts (design 23, codes `LCL-R033` to `LCL-R042`).

use std::collections::HashMap;
use std::fmt::Write as _;

use super::{Package, Text, leaves_package, list, text};
use crate::diagnostic::{Diagnostic, Severity};
use crate::mermaid::{MAX_BYTES, PartKind, Placed, Problem, Source, Sources};
use crate::schema::nearest;
use crate::span::Span;
use crate::syntax::{Node, SyntaxTree};

/// Read the Mermaid file of every view of kind `mermaid` that the package holds, and check
/// the appearances that bind its parts. Without a package nothing is read, as paths are then
/// checked only for their shape.
pub(crate) fn read(tree: &SyntaxTree, package: Option<&dyn Package>) -> (Sources, Vec<Diagnostic>) {
    let mut sources = Sources::default();
    let mut diagnostics = Vec::new();
    let Some(package) = package else {
        return (sources, diagnostics);
    };
    let relations: HashMap<&str, (&str, &str)> = tree
        .root
        .get("model")
        .map(|model| {
            list(model, "relations")
                .iter()
                .filter_map(|relation| {
                    Some((
                        text(relation, "id")?.0,
                        (text(relation, "from")?.0, text(relation, "to")?.0),
                    ))
                })
                .collect()
        })
        .unwrap_or_default();
    for view in list(&tree.root, "views") {
        if text(view, "kind").map(|(kind, _)| kind) != Some("mermaid") {
            continue;
        }
        let (Some((id, _)), Some((path, span))) = (text(view, "id"), text(view, "source")) else {
            continue;
        };
        if leaves_package(path).is_some() || !package.contains(path) {
            continue;
        }
        match package.text(path, MAX_BYTES) {
            Text::Refused(why) => diagnostics.push(Diagnostic::error(
                "LCL-R033",
                span,
                format!("The Mermaid file `{path}` cannot be read: {why}."),
            )),
            Text::NotGiven => {
                diagnostics.push(Diagnostic::new(
                    "LCL-R042",
                    Severity::Warning,
                    span,
                    format!(
                        "The Mermaid file `{path}` was not read here: this compiler was given its path and not its text, so the view is drawn as a note and its `node` and `edge` are not checked. `lonely-chart validate` reads it."
                    ),
                ));
                sources.insert(id, Source::NotGiven(path.to_owned()));
            }
            Text::Read(content) => {
                let reading = crate::mermaid::read(&content);
                report(path, span, &reading.findings, &mut diagnostics);
                if let Some(diagram) = reading.diagram {
                    let placed = crate::mermaid::place(&diagram);
                    bind(tree, view, path, &placed, &relations, &mut diagnostics);
                    sources.insert(id, Source::Placed(placed));
                }
            }
        }
    }
    (sources, diagnostics)
}

/// The findings of the reader as diagnostics on the view's `source`. A warning is given once
/// for each kind of thing dropped or changed, at its first line, with the number of others.
fn report(
    path: &str,
    span: Span,
    findings: &[crate::mermaid::Finding],
    diagnostics: &mut Vec<Diagnostic>,
) {
    let mut warned: Vec<(&'static str, &str, usize, usize)> = Vec::new();
    for finding in findings {
        let line = finding.line;
        let (code, message) = match &finding.problem {
            Problem::Unsupported(what) => {
                ("LCL-R034", format!("Line {line} of `{path}` uses {what}."))
            }
            Problem::Unreadable(what) => (
                "LCL-R035",
                format!("Line {line} of `{path}` cannot be read: {what}."),
            ),
            Problem::Name(what) => ("LCL-R036", format!("Line {line} of `{path}`: {what}.")),
            Problem::Limit(what) => ("LCL-R037", format!("Line {line} of `{path}`: {what}.")),
            Problem::Dropped(what) => {
                count(&mut warned, "LCL-R038", what, line);
                continue;
            }
            Problem::Label(what) => {
                count(&mut warned, "LCL-R039", what, line);
                continue;
            }
        };
        diagnostics.push(Diagnostic::error(code, span, message));
    }
    for (code, what, line, more) in warned {
        let also = match more {
            0 => String::new(),
            1 => ", and on 1 more line".to_owned(),
            more => format!(", and on {more} more lines"),
        };
        let message = if code == "LCL-R038" {
            format!(
                "Line {line} of `{path}`: {what} is dropped{also}. The player draws the diagram without it, and nothing of it reaches the page."
            )
        } else {
            format!("Line {line} of `{path}`: {what}{also}.")
        };
        diagnostics.push(Diagnostic::new(code, Severity::Warning, span, message));
    }
}

fn count<'a>(
    warned: &mut Vec<(&'static str, &'a str, usize, usize)>,
    code: &'static str,
    what: &'a str,
    line: usize,
) {
    match warned
        .iter_mut()
        .find(|(c, w, ..)| *c == code && *w == what)
    {
        Some(entry) => entry.3 += 1,
        None => warned.push((code, what, line, 0)),
    }
}

/// The span of a scalar without its quotes, for a fix that replaces its text.
fn inside(source: &str, node: &Node) -> Span {
    let span = node.span;
    match source.as_bytes().get(span.start) {
        Some(b'"' | b'\'') if span.end >= span.start + 2 => Span::new(span.start + 1, span.end - 1),
        _ => span,
    }
}

/// Check the appearances of a Mermaid view against the parts of its file.
#[allow(clippy::too_many_lines)]
fn bind(
    tree: &SyntaxTree,
    view: &Node,
    path: &str,
    placed: &Placed,
    relations: &HashMap<&str, (&str, &str)>,
    diagnostics: &mut Vec<Diagnostic>,
) {
    let sequence = placed
        .parts
        .iter()
        .any(|part| part.kind == PartKind::Participant);
    let (box_word, link_word) = if sequence {
        ("participant", "message")
    } else {
        ("node", "edge")
    };
    let a_link = if sequence { "a message" } else { "an edge" };
    let boxes: Vec<&str> = placed
        .parts
        .iter()
        .filter(|part| matches!(part.kind, PartKind::Node | PartKind::Participant))
        .map(|part| part.address.as_str())
        .collect();
    let links: HashMap<&str, &[String; 2]> = placed
        .parts
        .iter()
        .filter_map(|part| Some((part.address.as_str(), part.joins.as_ref()?)))
        .collect();
    // The addresses of the links between each pair, for an address that leaves out `#n`.
    let mut pairs: HashMap<String, Vec<&str>> = HashMap::new();
    for &address in links.keys() {
        let base = address.split('#').next().unwrap_or(address);
        pairs.entry(base.to_owned()).or_default().push(address);
    }
    for addresses in pairs.values_mut() {
        addresses.sort_by_key(|address| {
            address
                .split_once('#')
                .and_then(|(_, n)| n.parse::<usize>().ok())
                .unwrap_or(1)
        });
    }
    let mut bound: HashMap<String, Span> = HashMap::new();
    let mut entity_of: HashMap<&str, &str> = HashMap::new();
    let mut edges: Vec<(&str, &str, Span)> = Vec::new();
    for appearance in list(view, "appearances") {
        let node = appearance.get("node");
        let edge = appearance.get("edge");
        let entity = text(appearance, "entity").map(|(name, _)| name);
        let relation = text(appearance, "relation").map(|(name, _)| name);
        let named = entity.is_some() || relation.is_some() || appearance.get("id").is_some();
        let refuse = |span: Span, message: String| Diagnostic::error("LCL-R041", span, message);
        let (part, written, is_link) = match (node, edge) {
            (None, None) => {
                diagnostics.push(refuse(appearance.span, format!(
                    "This appearance names no part of `{path}`: give it `node`, the name of a {box_word}, or `edge`, the address of {a_link} such as `a>b`."
                )));
                continue;
            }
            (Some(_), Some(edge)) => {
                diagnostics.push(refuse(edge.span, format!(
                    "This appearance names both a {box_word} and {a_link}: one appearance draws one part. Split it in two."
                )));
                continue;
            }
            (Some(node), None) => (node, node.scalar().map_or("", |s| s.value.as_str()), false),
            (None, Some(edge)) => (edge, edge.scalar().map_or("", |s| s.value.as_str()), true),
        };
        if !named {
            diagnostics.push(refuse(appearance.span, format!(
                "This appearance of the {} `{written}` has no name, so no action can reach it: give it `entity`, `relation` or `id`.",
                if is_link { link_word } else { box_word }
            )));
            continue;
        }
        if is_link && entity.is_some() {
            diagnostics.push(refuse(part.span, format!(
                "An entity is drawn by a {box_word}, and `{written}` is {a_link}: write `node` with the name of a {box_word}, or `relation` in place of `entity`."
            )));
            continue;
        }
        if !is_link && relation.is_some() {
            diagnostics.push(refuse(part.span, format!(
                "A relation is drawn by {a_link}, and `node` names a {box_word}: write `edge` with the address of {a_link}, such as `a>b`."
            )));
            continue;
        }
        let address = if is_link {
            match find_link(written, &links, &pairs) {
                Ok(address) => address,
                Err(message) => {
                    let mut diagnostic =
                        Diagnostic::error("LCL-R040", part.span, format!("`{path}` {message}"));
                    // A link written the other way round is certain to mean the reverse
                    // when the file has exactly that link and none the way written. A near
                    // address is offered for a typo, never to choose among several links.
                    let several = message.contains("does not say which");
                    let reversed = written
                        .split_once('>')
                        .map(|(from, to)| format!("{to}>{from}"))
                        .filter(|reverse| !several && links.contains_key(reverse.as_str()));
                    if let Some(reverse) = reversed {
                        let (from, to) = reverse.split_once('>').unwrap_or_default();
                        diagnostic.message = format!(
                            "`{path}` has no link `{written}`: its link goes from `{from}` to `{to}`. Write `{reverse}`."
                        );
                        diagnostic = diagnostic.with_fix(&reverse);
                        diagnostic.span = inside(&tree.source, part);
                    } else if let Some(near) = nearest(written, links.keys().copied())
                        && !several
                    {
                        let _ = write!(diagnostic.message, " Write `{near}`.");
                        diagnostic = diagnostic.with_fix(near);
                        diagnostic.span = inside(&tree.source, part);
                    }
                    diagnostics.push(diagnostic);
                    continue;
                }
            }
        } else if boxes.contains(&written) {
            written
        } else {
            let mut message = format!("`{path}` has no {box_word} `{written}`.");
            let mut diagnostic = Diagnostic::error("LCL-R040", part.span, String::new());
            if let Some(near) = nearest(written, boxes.iter().copied()) {
                let _ = write!(message, " Write `{near}`.");
                diagnostic = diagnostic.with_fix(near);
                diagnostic.span = inside(&tree.source, part);
            } else if boxes.len() <= 10 {
                let named: Vec<String> = boxes.iter().map(|name| format!("`{name}`")).collect();
                let _ = write!(
                    message,
                    " Its {box_word}s are {}.",
                    super::join(&named, "and")
                );
            } else {
                let _ = write!(
                    message,
                    " Its {box_word}s are named in its source, such as `{}`.",
                    boxes.first().copied().unwrap_or("a")
                );
            }
            diagnostic.message = message;
            diagnostics.push(diagnostic);
            continue;
        };
        if let Some(&first) = bound.get(address) {
            diagnostics.push(
                refuse(part.span, format!(
                    "The {} `{address}` of `{path}` is drawn by another appearance already: one part is drawn once.",
                    if is_link { link_word } else { box_word }
                ))
                .with_related("It is drawn here first.", first),
            );
            continue;
        }
        bound.insert(address.to_owned(), part.span);
        if let Some(entity) = entity {
            entity_of.insert(address, entity);
        }
        if let Some(relation) = relation
            && is_link
        {
            edges.push((address, relation, part.span));
        }
    }
    // A relation drawn by a link joins the parts that draw its two entities, either way, so a
    // reply can draw it too.
    for (address, relation, span) in edges {
        let (Some(&(from, to)), Some(joins)) = (relations.get(relation), links.get(address)) else {
            continue;
        };
        let ends = (
            entity_of.get(joins[0].as_str()),
            entity_of.get(joins[1].as_str()),
        );
        let fits = match ends {
            (Some(&a), Some(&b)) => (a, b) == (from, to) || (a, b) == (to, from),
            _ => false,
        };
        if !fits {
            let shown = |end: &str| match entity_of.get(end) {
                Some(entity) => format!("`{end}` (the entity `{entity}`)"),
                None => format!("`{end}` (no entity)"),
            };
            diagnostics.push(Diagnostic::error(
                "LCL-R041",
                span,
                format!(
                    "The {link_word} `{address}` joins {} and {}, but the relation `{relation}` goes from `{from}` to `{to}`: bind the two {box_word}s to `{from}` and `{to}`, or draw another relation.",
                    shown(&joins[0]),
                    shown(&joins[1])
                ),
            ));
        }
    }
}

/// The address of the link an appearance names: as written; `a>b` for `a>b#1` when the pair
/// has one link; and an error when `a>b` leaves out which of several links it means.
fn find_link<'a>(
    written: &'a str,
    links: &HashMap<&'a str, &[String; 2]>,
    pairs: &HashMap<String, Vec<&'a str>>,
) -> Result<&'a str, String> {
    if let Some((&address, _)) = links.get_key_value(written) {
        return Ok(address);
    }
    if let Some(base) = written.strip_suffix("#1")
        && let Some((&address, _)) = links.get_key_value(base)
    {
        return Ok(address);
    }
    if let Some(several) = pairs.get(written)
        && several.len() > 1
    {
        let (from, to) = written.split_once('>').unwrap_or((written, ""));
        let named: Vec<String> = several
            .iter()
            .map(|address| format!("`{address}`"))
            .collect();
        return Err(format!(
            "has {} links from `{from}` to `{to}`, so `{written}` does not say which: write {}.",
            several.len(),
            super::join_or(&named)
        ));
    }
    Err(format!(
        "has no link `{written}`. A link is named `from>to`, with `#n` for the n-th of several between the same two."
    ))
}
