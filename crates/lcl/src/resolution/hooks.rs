//! The hooks of the views (design 30, decisions 11 and 17): what each hangs on and what it
//! opens, checked once the drawings are read, with the codes `LCL-R090` to `LCL-R096`.
//!
//! A hook hangs on a tag or a part of a drawn view, or on an appearance of any view by its
//! name, and opens a picture of the package beside it (`image`), another view beside it
//! (`view`) or another view by a zoom into it (`dive`). The places of what it hangs on are
//! worked out by the lowering; this pass checks that they exist and stand still, and reads,
//! checks and cleans each picture.

use std::collections::{HashMap, HashSet};
use std::fmt::Write as _;

use super::drawing::{inside, is_drawn};
use super::{Bytes, Package, leaves_package, list, text};
use crate::diagnostic::Diagnostic;
use crate::mermaid::{Source, Sources};
use crate::schema::nearest;
use crate::span::Span;
use crate::syntax::{Node, NodeKind, SyntaxTree};

/// The most hooks a view may list (design 30, decision 11).
pub(crate) const MAX_HOOKS: usize = 64;

/// The keys a hook hangs on by, one of which it writes.
const ANCHORS: [&str; 3] = ["tag", "part", "on"];

/// The keys of what a hook opens, one of which it writes.
const OPENS: [&str; 3] = ["image", "view", "dive"];

/// The name of a hook: its `id`, or the value of what it hangs on.
#[must_use]
pub(crate) fn name_of(hook: &Node) -> Option<&str> {
    text(hook, "id")
        .or_else(|| ANCHORS.iter().find_map(|key| text(hook, key)))
        .map(|(name, _)| name)
}

/// Check every hook of every view, and read the images they show from `package` into
/// `sources`.
pub(crate) fn check(
    tree: &SyntaxTree,
    package: Option<&dyn Package>,
    sources: &mut Sources,
) -> Vec<Diagnostic> {
    let mut diagnostics = Vec::new();
    let views = list(&tree.root, "views");
    let ids: Vec<&str> = views
        .iter()
        .filter_map(|view| text(view, "id").map(|(id, _)| id))
        .collect();
    let moved = moved(tree);
    for view in views {
        let (Some((id, _)), Some((kind, _))) = (text(view, "id"), text(view, "kind")) else {
            continue;
        };
        let hooks = list(view, "hooks");
        if let Some(extra) = hooks.get(MAX_HOOKS) {
            diagnostics.push(Diagnostic::error(
                "LCL-R092",
                extra.span,
                format!(
                    "The view `{id}` has {} hooks, more than the {MAX_HOOKS} a view may have. Split it into views, each with its own hooks.",
                    hooks.len()
                ),
            ));
        }
        let names: Vec<&str> = list(view, "appearances")
            .iter()
            .filter_map(appearance_name)
            .collect();
        // An appearance whose place or size is an expression of signals moves while a story
        // plays, as one that a `move` names does.
        let bound: Vec<&str> = list(view, "appearances")
            .iter()
            .filter(|appearance| {
                PLACING
                    .iter()
                    .filter_map(|key| appearance.get(key))
                    .any(holds_binding)
            })
            .filter_map(appearance_name)
            .collect();
        let drawing = match sources.get(id) {
            Some(Source::Placed(placed)) if is_drawn(kind) => Some(placed),
            _ => None,
        };
        let path = text(view, "source").map_or("", |(path, _)| path);
        let mut seen: HashMap<&str, Span> = HashMap::new();
        for hook in hooks.iter().take(MAX_HOOKS) {
            let place = Place {
                tree,
                view: id,
                kind,
                path,
                drawing,
                names: &names,
                bound: &bound,
                moved: &moved,
            };
            check_hook(hook, &place, &ids, &mut seen, &mut diagnostics);
        }
    }
    if let Some(package) = package {
        read_images(tree, package, sources, &mut diagnostics);
    }
    diagnostics
}

/// Read, check and clean every image a hook shows (`LCL-R094` to `LCL-R096`), each path once,
/// and hold all of them to the limits of a plan.
fn read_images(
    tree: &SyntaxTree,
    package: &dyn Package,
    sources: &mut Sources,
    diagnostics: &mut Vec<Diagnostic>,
) {
    use crate::image::{MAX_IMAGE_BYTES, MAX_IMAGES_BYTES, MAX_PLAN_PIXELS, thousands};
    let mut seen = HashSet::new();
    let (mut bytes, mut pixels) = (0usize, 0u64);
    for view in list(&tree.root, "views") {
        for hook in list(view, "hooks").iter().take(MAX_HOOKS) {
            let (Some(node), Some((path, _))) = (hook.get("image"), text(hook, "image")) else {
                continue;
            };
            if leaves_package(path).is_some() || !seen.insert(path) {
                continue;
            }
            let refuse = |message: String| Diagnostic::error("LCL-R094", node.span, message);
            let read = match package.bytes(path, MAX_IMAGE_BYTES) {
                Bytes::Read(read) => read,
                Bytes::Refused(reason) => {
                    diagnostics.push(refuse(format!(
                        "The image `{path}` cannot be read: {reason}."
                    )));
                    continue;
                }
                // A browser that listed the folder and gave no bytes, as the studio does:
                // the callout says so in place of the picture (design 30, decision 20).
                Bytes::NotGiven => {
                    diagnostics.push(Diagnostic::new(
                        "LCL-R096",
                        crate::diagnostic::Severity::Warning,
                        node.span,
                        format!(
                            "The image `{path}` was not read here: this compiler was given its path and not its bytes, so its callout shows the caption and says the image is not with the plan. `lonely-chart validate` reads it."
                        ),
                    ));
                    continue;
                }
            };
            let image = match crate::image::check(path, &read) {
                Ok(image) => image,
                Err(reason) => {
                    diagnostics.push(refuse(format!(
                        "The image `{path}` cannot be shown: {reason}."
                    )));
                    continue;
                }
            };
            bytes += image.bytes.len();
            pixels += u64::from(image.width) * u64::from(image.height);
            if bytes > MAX_IMAGES_BYTES {
                diagnostics.push(refuse(format!(
                    "With the image `{path}`, the images of this document have {} bytes, more than the {} a plan may carry: show smaller images, or fewer.",
                    thousands(bytes),
                    thousands(MAX_IMAGES_BYTES)
                )));
                return;
            }
            if pixels > MAX_PLAN_PIXELS {
                diagnostics.push(refuse(format!(
                    "With the image `{path}`, the images of this document have {} pixels, more than the {} a plan may carry, so a browser would hold too much to draw them: show smaller images, or fewer.",
                    thousands(pixels),
                    thousands(MAX_PLAN_PIXELS)
                )));
                return;
            }
            if !image.removed.is_empty() {
                diagnostics.push(Diagnostic::new(
                    "LCL-R095",
                    crate::diagnostic::Severity::Warning,
                    node.span,
                    format!(
                        "The image `{path}` carries {}, which the plan's copy leaves out, so a picture does not carry where, when and with what it was made.",
                        super::join(&image.removed, "and")
                    ),
                ));
            }
            sources.insert_image(path, image);
        }
    }
}

/// What a hook of one view is checked against.
struct Place<'a> {
    tree: &'a SyntaxTree,
    view: &'a str,
    kind: &'a str,
    path: &'a str,
    drawing: Option<&'a crate::drawing::Placed>,
    names: &'a [&'a str],
    bound: &'a [&'a str],
    moved: &'a HashSet<(Option<String>, String)>,
}

/// The name a reference gives an appearance: its `id`, otherwise its entity or relation.
fn appearance_name(appearance: &Node) -> Option<&str> {
    text(appearance, "id")
        .or_else(|| text(appearance, "entity"))
        .or_else(|| text(appearance, "relation"))
        .map(|(name, _)| name)
}

/// The keys of an appearance that place it: a binding in any of them moves it.
const PLACING: [&str; 4] = ["at", "size", "from", "to"];

/// Whether a value is, or holds, an expression of signals: a text that starts with `=`, or
/// one of the numbers of a pair written `960, =y`.
fn holds_binding(node: &Node) -> bool {
    match &node.kind {
        NodeKind::Scalar(scalar) => scalar
            .value
            .split(',')
            .any(|part| part.trim_start().starts_with('=')),
        NodeKind::Sequence { items, .. } => items.iter().any(holds_binding),
        _ => false,
    }
}

fn check_hook<'a>(
    hook: &'a Node,
    place: &Place<'_>,
    ids: &[&str],
    seen: &mut HashMap<&'a str, Span>,
    diagnostics: &mut Vec<Diagnostic>,
) {
    let written = |keys: &[&'static str]| -> Vec<&'static str> {
        keys.iter()
            .copied()
            .filter(|key| hook.get(key).is_some())
            .collect()
    };
    let anchors = written(&ANCHORS);
    let opens = written(&OPENS);
    let refuse = |message: String| Diagnostic::error("LCL-R092", hook.span, message);
    match anchors.as_slice() {
        [] => diagnostics.push(refuse(
            "This hook hangs on nothing: write `tag` or `part` for a part of a drawing, or `on` for an appearance of the view.".to_owned(),
        )),
        [_] => {}
        [first, second, ..] => diagnostics.push(refuse(format!(
            "This hook writes both `{first}` and `{second}`, and a hook hangs on one thing: keep one of them."
        ))),
    }
    match opens.as_slice() {
        [] => diagnostics.push(refuse(
            "This hook opens nothing: write `image` for a picture shown beside it, `view` for a view shown beside it, or `dive` for a view entered by a zoom.".to_owned(),
        )),
        [_] => {}
        [first, second, ..] => diagnostics.push(refuse(format!(
            "This hook writes both `{first}` and `{second}`, and a hook opens one thing: keep one of them."
        ))),
    }
    if let Some(name) = name_of(hook) {
        let span = hook
            .get("id")
            .or_else(|| ANCHORS.iter().find_map(|key| hook.get(key)))
            .map_or(hook.span, |node| node.span);
        if seen.insert(name, span).is_some() {
            diagnostics.push(Diagnostic::error(
                "LCL-R092",
                span,
                format!(
                    "Two hooks of the view `{}` are named `{name}`, so `open` would not say which. Give one of them another `id`.",
                    place.view
                ),
            ));
        }
    }
    if let [anchor] = anchors.as_slice() {
        check_anchor(hook, anchor, place, diagnostics);
    }
    if opens == ["image"] && hook.get("caption").is_none() {
        diagnostics.push(refuse(
            "This hook shows an image and writes no `caption`: the caption is the image's text alternative, read by a screen reader and the outline. Write what the image shows.".to_owned(),
        ));
    }
    if let [opens @ ("view" | "dive")] = opens.as_slice()
        && let Some(node) = hook.get(opens)
        && let Some((target, _)) = text(hook, opens)
    {
        if target == place.view {
            diagnostics.push(Diagnostic::error(
                "LCL-R091",
                node.span,
                format!(
                    "This hook opens `{target}`, its own view: a hook opens another view of the document."
                ),
            ));
        } else if !ids.contains(&target) {
            let mut diagnostic = Diagnostic::error("LCL-R091", node.span, String::new());
            let mut message = format!("The document has no view `{target}` to open.");
            if let Some(near) = nearest(target, ids.iter().copied().filter(|id| *id != place.view))
            {
                let _ = write!(message, " Write `{near}`.");
                diagnostic = diagnostic.with_fix(near);
                diagnostic.span = inside(&place.tree.source, node);
            }
            diagnostic.message = message;
            diagnostics.push(diagnostic);
        }
    }
}

fn check_anchor(hook: &Node, anchor: &str, place: &Place<'_>, diagnostics: &mut Vec<Diagnostic>) {
    let (Some(node), Some((written, _))) = (hook.get(anchor), text(hook, anchor)) else {
        return;
    };
    let missing = |message: String, near: Option<&str>| {
        let mut diagnostic = Diagnostic::error("LCL-R090", node.span, message);
        if let Some(near) = near {
            let _ = write!(diagnostic.message, " Write `{near}`.");
            diagnostic = diagnostic.with_fix(near);
            diagnostic.span = inside(&place.tree.source, node);
        }
        diagnostic
    };
    if anchor == "on" {
        if !place.names.contains(&written) {
            diagnostics.push(missing(
                format!(
                    "The view `{}` has no appearance `{written}` to hang this hook on.",
                    place.view
                ),
                nearest(written, place.names.iter().copied()),
            ));
        } else if place.bound.contains(&written) {
            diagnostics.push(Diagnostic::error(
                "LCL-R093",
                node.span,
                format!(
                    "The appearance `{written}` is placed by an expression of signals, so the place this hook hangs on is not known when compiling. Hang the hook on an appearance that stands still."
                ),
            ));
        } else if place.moved.contains(&(None, written.to_owned()))
            || place
                .moved
                .contains(&(Some(place.view.to_owned()), written.to_owned()))
        {
            diagnostics.push(Diagnostic::error(
                "LCL-R093",
                node.span,
                format!(
                    "The appearance `{written}` moves in a scene, so the place this hook hangs on is not known when compiling. Hang the hook on an appearance that stands still."
                ),
            ));
        }
        return;
    }
    if !is_drawn(place.kind) {
        diagnostics.push(Diagnostic::error(
            "LCL-R090",
            node.span,
            format!(
                "`{anchor}` names a part of a drawing, and the view `{}` is not drawn from a file: hang the hook `on` one of its appearances.",
                place.view
            ),
        ));
        return;
    }
    // A drawing that was not read, or was refused, has been reported already.
    let Some(drawing) = place.drawing else {
        return;
    };
    let path = place.path;
    if anchor == "tag" {
        let mut tags: Vec<&str> = Vec::new();
        for part in &drawing.parts {
            for tag in &part.tags {
                if !tags.contains(&tag.as_str()) {
                    tags.push(tag);
                }
            }
        }
        if !tags.contains(&written) {
            diagnostics.push(missing(
                format!("`{path}` has no part tagged `{written}` to hang this hook on."),
                nearest(written, tags.iter().copied()),
            ));
        }
    } else if !drawing.parts.iter().any(|part| part.address == written) {
        diagnostics.push(missing(
            format!("`{path}` has no part `{written}` to hang this hook on."),
            nearest(
                written,
                drawing
                    .parts
                    .iter()
                    .map(|part| part.address.as_str())
                    .filter(|address| crate::drawing::nameable(address)),
            ),
        ));
    }
}

/// Every appearance a `move` names, by its view when the target writes one (`view/name`).
fn moved(tree: &SyntaxTree) -> HashSet<(Option<String>, String)> {
    let mut found = HashSet::new();
    for story in list(&tree.root, "stories") {
        for scene in list(story, "scenes") {
            collect_moves(list(scene, "actions"), &mut found);
        }
    }
    found
}

fn collect_moves(actions: &[Node], found: &mut HashSet<(Option<String>, String)>) {
    for action in actions {
        let Some(entry) = action.entries().and_then(<[_]>::first) else {
            continue;
        };
        match entry.key.name.as_str() {
            "move" => {
                let Some((targets, _)) = text(&entry.value, "target") else {
                    continue;
                };
                for target in targets.split_whitespace() {
                    let named = match target.split_once('/') {
                        Some((view, name)) => (Some(view.to_owned()), name.to_owned()),
                        None => (None, target.to_owned()),
                    };
                    found.insert(named);
                }
            }
            "together" | "then" => {
                let inner = match entry.value.kind {
                    NodeKind::Mapping { .. } => entry.value.get("actions"),
                    _ => Some(&entry.value),
                };
                collect_moves(inner.and_then(Node::items).unwrap_or_default(), found);
            }
            _ => {}
        }
    }
}
