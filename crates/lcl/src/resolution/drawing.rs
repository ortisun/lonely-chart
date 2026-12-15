//! The drawings of the views: read through the package, reported, and bound to the
//! appearances that name their parts by `part` or by `tag` (design 30, codes `LCL-R080` to
//! `LCL-R089`).

use std::collections::HashMap;
use std::fmt::Write as _;

use super::{Package, Text, leaves_package, list, text};
use crate::diagnostic::{Diagnostic, Severity};
use crate::drawing::{Finding, PartKind, Placed, Problem, Reading, quoted};
use crate::mermaid::{Source, Sources};
use crate::schema::nearest;
use crate::span::Span;
use crate::syntax::{Node, SyntaxTree};

/// The kinds of view drawn from a drawing, with the name of their tool for the messages and
/// the most bytes their file may have.
pub(crate) const DRAWN: &[(&str, &str, usize)] = &[
    ("drawio", "Draw.io", 8 * 1024 * 1024),
    ("excalidraw", "Excalidraw", 16 * 1024 * 1024),
    ("bpmn", "BPMN", 8 * 1024 * 1024),
];

/// True for a kind of view drawn from a drawing.
pub(crate) fn is_drawn(kind: &str) -> bool {
    DRAWN.iter().any(|(known, ..)| *known == kind)
}

/// Read the drawing of every view drawn from one that the package holds, into `sources`, and
/// check the appearances that bind its parts. Without a package nothing is read.
pub(crate) fn read(
    tree: &SyntaxTree,
    package: Option<&dyn Package>,
    sources: &mut Sources,
) -> Vec<Diagnostic> {
    let mut diagnostics = Vec::new();
    let Some(package) = package else {
        return diagnostics;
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
        let Some((kind, _)) = text(view, "kind") else {
            continue;
        };
        let Some(&(_, tool, limit)) = DRAWN.iter().find(|(known, ..)| *known == kind) else {
            continue;
        };
        let (Some((id, _)), Some((path, span))) = (text(view, "id"), text(view, "source")) else {
            continue;
        };
        if leaves_package(path).is_some() || !package.contains(path) {
            continue;
        }
        match package.text(path, limit) {
            Text::Refused(why) => diagnostics.push(Diagnostic::error(
                "LCL-R080",
                span,
                format!("The {tool} file `{path}` cannot be read: {why}."),
            )),
            Text::NotGiven => {
                diagnostics.push(Diagnostic::new(
                    "LCL-R087",
                    Severity::Warning,
                    span,
                    format!(
                        "The {tool} file `{path}` was not read here: this compiler was given its path and not its text, so the view is drawn as a note and its `part` and `tag` are not checked. `lonely-chart validate` reads it."
                    ),
                ));
                sources.insert(id, Source::NotGiven(path.to_owned()));
            }
            Text::Read(content) => {
                // A Draw.io view names a page of its file, a BPMN view a diagram.
                let chooser = if kind == "bpmn" { "diagram" } else { "page" };
                let page = text(view, chooser).map(|(page, _)| page);
                let reading: Reading = match kind {
                    "excalidraw" => crate::drawing::excalidraw::read(&content),
                    "bpmn" => crate::drawing::bpmn::read(&content, page),
                    _ => crate::drawing::drawio::read(&content, page),
                };
                let at = text(view, chooser).map_or(span, |(_, page_span)| page_span);
                report(path, span, at, &reading.findings, &mut diagnostics);
                if let Some(placed) = reading.placed {
                    bind(
                        tree,
                        view,
                        path,
                        &placed,
                        &reading.shared,
                        &relations,
                        &mut diagnostics,
                    );
                    let replaced = replaced(view, &placed);
                    let drills = reading
                        .drill_downs
                        .into_iter()
                        .filter(|drill| !replaced.contains(&drill.address))
                        .collect();
                    let at = Drilled {
                        root: id,
                        path,
                        span,
                    };
                    drill(&at, id, &placed, drills, sources, &mut diagnostics);
                    sources.insert(id, Source::Placed(placed));
                }
            }
        }
    }
    diagnostics
}

/// The view of the document a file of drill-downs is read for.
struct Drilled<'a> {
    root: &'a str,
    path: &'a str,
    span: Span,
}

/// Add the view of each drill-down below `parent` to `sources`, with its hook, and report
/// what its reader found (design 30, decision 12).
fn drill(
    at: &Drilled<'_>,
    parent: &str,
    shown: &Placed,
    drill_downs: Vec<crate::drawing::DrillDown>,
    sources: &mut Sources,
    diagnostics: &mut Vec<Diagnostic>,
) {
    for drill_down in drill_downs {
        let address = drill_down.address;
        let reading = drill_down.reading;
        report(at.path, at.span, at.span, &reading.findings, diagnostics);
        let Some(placed) = reading.placed else {
            continue;
        };
        let target = format!("{}.{address}", at.root);
        let title = shown
            .parts
            .iter()
            .find(|part| part.address == address)
            .map(|part| part.text.replace('\n', " "))
            .filter(|text| !text.is_empty())
            .unwrap_or_else(|| address.clone());
        sources.push_drill(crate::mermaid::Drill {
            view: parent.to_owned(),
            part: address,
            target: target.clone(),
            title,
            span: at.span,
        });
        drill(
            at,
            &target,
            &placed,
            reading.drill_downs,
            sources,
            diagnostics,
        );
        sources.insert(&target, Source::Placed(placed));
    }
}

/// The parts of a view's drawing that a hook the document writes hangs on alone, by its
/// `part`, by a tag that marks that part alone, or `on` the appearance that draws it, and the
/// part a hook is named after: a drill-down of one of them gives way to the document's hook
/// (design 30, decision 12).
fn replaced(view: &Node, placed: &Placed) -> Vec<String> {
    let mut found = Vec::new();
    let drawn_by = |name: &str| {
        list(view, "appearances").iter().find_map(|appearance| {
            let named = text(appearance, "id")
                .or_else(|| text(appearance, "entity"))
                .or_else(|| text(appearance, "relation"))
                .map(|(named, _)| named)?;
            if named != name {
                return None;
            }
            text(appearance, "part")
                .map(|(part, _)| part.to_owned())
                .or_else(|| {
                    let (tag, _) = text(appearance, "tag")?;
                    alone(placed, tag)
                })
        })
    };
    for hook in list(view, "hooks") {
        if let Some((part, _)) = text(hook, "part") {
            found.push(part.to_owned());
        }
        if let Some(part) = text(hook, "tag").and_then(|(tag, _)| alone(placed, tag)) {
            found.push(part);
        }
        if let Some(part) = text(hook, "on").and_then(|(on, _)| drawn_by(on)) {
            found.push(part);
        }
        if let Some(name) = super::hooks::name_of(hook) {
            found.push(name.to_owned());
        }
    }
    found
}

/// The address of the one part `tag` marks, if it marks one.
fn alone(placed: &Placed, tag: &str) -> Option<String> {
    let mut marked = placed
        .parts
        .iter()
        .filter(|part| part.tags.iter().any(|t| t == tag));
    let first = marked.next()?;
    marked.next().is_none().then(|| first.address.clone())
}

/// Where a finding is in the file, for the start of a message.
fn place(path: &str, line: usize) -> String {
    if line == 0 {
        format!("`{path}`")
    } else {
        format!("Line {line} of `{path}`")
    }
}

/// The findings of a reader as diagnostics on the view's `source`, or on its `page` or its
/// `diagram` for one that cannot be found. A part dropped is reported once for each kind of thing, with
/// the number of parts and the first three.
fn report(
    path: &str,
    span: Span,
    page_span: Span,
    findings: &[Finding],
    diagnostics: &mut Vec<Diagnostic>,
) {
    let mut dropped: Vec<(&'static str, &'static str, usize, Vec<String>)> = Vec::new();
    for finding in findings {
        let at = place(path, finding.line);
        match &finding.problem {
            Problem::Unsupported(what) => diagnostics.push(Diagnostic::error(
                "LCL-R081",
                span,
                format!("{at} holds {what}."),
            )),
            Problem::Unreadable(what) => {
                let on_page = what.contains("page") || what.contains("no diagram `");
                diagnostics.push(Diagnostic::error(
                    "LCL-R082",
                    if on_page { page_span } else { span },
                    format!("{at} cannot be read: {what}."),
                ));
            }
            Problem::Name(what) => diagnostics.push(Diagnostic::new(
                "LCL-R083",
                Severity::Warning,
                span,
                format!("{at}: {what}."),
            )),
            Problem::Limit(what) => diagnostics.push(Diagnostic::error(
                "LCL-R084",
                span,
                format!("{at}: {what}."),
            )),
            Problem::Dropped(what, how) => {
                let address = finding.address.as_deref().map(quoted);
                match dropped.iter_mut().find(|(known, ..)| known == what) {
                    Some((_, _, count, first)) => {
                        *count += 1;
                        if first.len() < 3
                            && let Some(address) = address
                        {
                            first.push(address);
                        }
                    }
                    None => dropped.push((what, how, 1, address.into_iter().collect())),
                }
            }
        }
    }
    for (what, how, count, first) in dropped {
        let named: Vec<String> = first.iter().map(|address| format!("`{address}`")).collect();
        let message = match (count, named.as_slice()) {
            (1, [one]) => format!("The part {one} of `{path}` has {what}: it is {how}."),
            (1, _) => format!("A part of `{path}` has {what}: it is {how}."),
            (_, []) => format!("{count} parts of `{path}` have {what}: they are {how}."),
            _ if named.len() == count => format!(
                "The parts {} of `{path}` have {what}: they are {how}.",
                super::join(&named, "and")
            ),
            _ => format!(
                "{count} parts of `{path}` have {what}, such as {}: they are {how}.",
                super::join(&named, "and")
            ),
        };
        diagnostics.push(Diagnostic::new(
            "LCL-R085",
            Severity::Warning,
            span,
            message,
        ));
    }
}

/// The span of a scalar without its quotes, for a fix that replaces its text.
pub(super) fn inside(source: &str, node: &Node) -> Span {
    let span = node.span;
    match source.as_bytes().get(span.start) {
        Some(b'"' | b'\'') if span.end >= span.start + 2 => Span::new(span.start + 1, span.end - 1),
        _ => span,
    }
}

/// Check the appearances of a drawn view against the parts of its drawing.
#[allow(clippy::too_many_lines)]
fn bind(
    tree: &SyntaxTree,
    view: &Node,
    path: &str,
    placed: &Placed,
    shared: &[String],
    relations: &HashMap<&str, (&str, &str)>,
    diagnostics: &mut Vec<Diagnostic>,
) {
    let refuse = |span: Span, message: String| Diagnostic::error("LCL-R089", span, message);
    let addresses: Vec<&str> = placed
        .parts
        .iter()
        .map(|part| part.address.as_str())
        .collect();
    let mut tagged: HashMap<&str, Vec<&str>> = HashMap::new();
    let mut tags_in_order: Vec<&str> = Vec::new();
    for part in &placed.parts {
        for tag in &part.tags {
            let parts = tagged.entry(tag.as_str()).or_default();
            if parts.is_empty() {
                tags_in_order.push(tag.as_str());
            }
            parts.push(part.address.as_str());
        }
    }
    let kind_of: HashMap<&str, PartKind> = placed
        .parts
        .iter()
        .map(|part| (part.address.as_str(), part.kind))
        .collect();
    let joins_of: HashMap<&str, &[String; 2]> = placed
        .parts
        .iter()
        .filter_map(|part| Some((part.address.as_str(), part.joins.as_ref()?)))
        .collect();
    let mut bound: HashMap<&str, Span> = HashMap::new();
    let mut entity_of: HashMap<&str, &str> = HashMap::new();
    let mut lines: Vec<(&str, &str, Span)> = Vec::new();
    // An appearance that binds nothing leaves its box without its entity; a line that joins
    // such a box is then not checked against its relation, which would only repeat the error.
    let mut unbound = 0usize;
    for appearance in list(view, "appearances") {
        unbound += 1;
        let part = appearance.get("part");
        let tag = appearance.get("tag");
        let entity = text(appearance, "entity").map(|(name, _)| name);
        let relation = text(appearance, "relation").map(|(name, _)| name);
        let named = entity.is_some() || relation.is_some() || appearance.get("id").is_some();
        let (node, written, by_tag) = match (part, tag) {
            (None, None) => {
                diagnostics.push(refuse(appearance.span, format!(
                    "This appearance names no part of `{path}`: give it `part`, the identifier of a part in the file, or `tag`, a tag written on a part in the drawing's tool."
                )));
                continue;
            }
            (Some(_), Some(tag)) => {
                diagnostics.push(refuse(
                    tag.span,
                    "This appearance names a part both by `part` and by `tag`: write one of them."
                        .to_owned(),
                ));
                continue;
            }
            (Some(part), None) => (part, part.scalar().map_or("", |s| s.value.as_str()), false),
            (None, Some(tag)) => (tag, tag.scalar().map_or("", |s| s.value.as_str()), true),
        };
        if !named {
            diagnostics.push(refuse(appearance.span, format!(
                "This appearance of `{written}` has no name, so no action can reach it: give it `entity`, `relation` or `id`."
            )));
            continue;
        }
        // The address of the part it names.
        let address = if by_tag {
            match tagged.get(written).map(Vec::as_slice) {
                Some([one]) => *one,
                Some(several) => {
                    let named: Vec<String> = several
                        .iter()
                        .take(10)
                        .map(|a| format!("`{}`", quoted(a)))
                        .collect();
                    diagnostics.push(refuse(node.span, format!(
                        "The tag `{written}` marks {} parts of `{path}`, {}, and an appearance draws one. Name one of them with `part`, or tag one shape alone.",
                        several.len(),
                        super::join(&named, "and")
                    )));
                    continue;
                }
                None => {
                    let mut diagnostic = Diagnostic::error("LCL-R088", node.span, String::new());
                    let mut message = format!("`{path}` has no part tagged `{written}`.");
                    if addresses.contains(&written) {
                        let _ = write!(
                            message,
                            " Its part with the identifier `{written}` is named with `part`: write `part` in place of `tag`."
                        );
                    } else if let Some(near) = nearest(written, tags_in_order.iter().copied()) {
                        let _ = write!(message, " Write `{near}`.");
                        diagnostic = diagnostic.with_fix(near);
                        diagnostic.span = inside(&tree.source, node);
                    } else if tags_in_order.is_empty() {
                        message.push_str(" It has no tags: write them in the drawing's tool, or name the part with `part`.");
                    } else if tags_in_order.len() <= 10 {
                        let named: Vec<String> =
                            tags_in_order.iter().map(|t| format!("`{t}`")).collect();
                        let _ = write!(message, " Its tags are {}.", super::join(&named, "and"));
                    }
                    diagnostic.message = message;
                    diagnostics.push(diagnostic);
                    continue;
                }
            }
        } else if shared.iter().any(|id| id == written) {
            diagnostics.push(refuse(node.span, format!(
                "Two parts of `{path}` have the identifier `{written}`, so it does not say which one this appearance draws. Give one of them another identifier in the drawing's tool, or a tag."
            )));
            continue;
        } else if let Some(address) = addresses.iter().find(|a| **a == written) {
            address
        } else {
            let mut diagnostic = Diagnostic::error("LCL-R088", node.span, String::new());
            let mut message = format!("`{path}` has no part `{written}`.");
            let nameable = addresses
                .iter()
                .copied()
                .filter(|a| crate::drawing::nameable(a));
            if tagged.contains_key(written) {
                let _ = write!(
                    message,
                    " `{written}` is a tag of the drawing, which is named with `tag`: write `tag` in place of `part`."
                );
            } else if let Some(near) = nearest(written, nameable) {
                let _ = write!(message, " Write `{near}`.");
                diagnostic = diagnostic.with_fix(near);
                diagnostic.span = inside(&tree.source, node);
            } else {
                message.push_str(" A part is named by the identifier its file gives it, which the drawing's tool shows in the properties of the shape.");
            }
            diagnostic.message = message;
            diagnostics.push(diagnostic);
            continue;
        };
        let is_link = kind_of.get(address).is_some_and(|kind| kind.is_link());
        if is_link && entity.is_some() {
            diagnostics.push(refuse(node.span, format!(
                "An entity is drawn by a box, and `{written}` is a line of `{path}`: name a box, or write `relation` in place of `entity`."
            )));
            continue;
        }
        if !is_link && relation.is_some() {
            diagnostics.push(refuse(node.span, format!(
                "A relation is drawn by a line, and `{written}` is a box of `{path}`: name a line that joins the boxes of its entities."
            )));
            continue;
        }
        if let Some(&first) = bound.get(address) {
            diagnostics.push(
                refuse(node.span, format!(
                    "The part `{}` of `{path}` is drawn by another appearance already: one part is drawn once.",
                    quoted(address)
                ))
                .with_related("It is drawn here first.", first),
            );
            continue;
        }
        bound.insert(address, node.span);
        if let Some(entity) = entity {
            entity_of.insert(address, entity);
        }
        if let Some(relation) = relation {
            lines.push((address, relation, node.span));
        }
        unbound -= 1;
    }
    // A relation is drawn by a line whose two ends are bound to the boxes of its entities,
    // either way round.
    for (address, relation, span) in lines {
        let Some(&(from, to)) = relations.get(relation) else {
            continue;
        };
        let Some(joins) = joins_of.get(address) else {
            diagnostics.push(refuse(span, format!(
                "The line `{}` of `{path}` has an end that joins no part, so it cannot draw the relation `{relation}`: connect both of its ends in the drawing's tool, or name it with `id`.",
                quoted(address)
            )));
            continue;
        };
        let ends = (
            entity_of.get(joins[0].as_str()),
            entity_of.get(joins[1].as_str()),
        );
        if unbound > 0 && (ends.0.is_none() || ends.1.is_none()) {
            continue;
        }
        let fits = match ends {
            (Some(&a), Some(&b)) => (a, b) == (from, to) || (a, b) == (to, from),
            _ => false,
        };
        if !fits {
            let shown = |end: &str| match entity_of.get(end) {
                Some(entity) => format!("`{}` (the entity `{entity}`)", quoted(end)),
                None => format!("`{}` (no entity)", quoted(end)),
            };
            diagnostics.push(refuse(span, format!(
                "The line `{}` joins {} and {}, but the relation `{relation}` goes from `{from}` to `{to}`: bind the two boxes to `{from}` and `{to}`, or draw another relation.",
                quoted(address),
                shown(&joins[0]),
                shown(&joins[1])
            )));
        }
    }
}
