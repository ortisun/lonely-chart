//! The hooks along a story and across the document (design 30, decision 14): `open` names a
//! hook of the view on screen and `close` follows something open, along every path of a
//! story; the dives of the document form no cycle and no chain deeper than
//! [`MAX_DEPTH`]. Codes `LCL-V023` to `LCL-V026`.

use std::collections::BTreeMap;
use std::fmt::Write as _;

use super::{list, text};
use crate::diagnostic::Diagnostic;
use crate::mermaid::{Drill, Source, Sources};
use crate::resolution::hooks::name_of;
use crate::span::Span;
use crate::syntax::{Node, NodeKind};

/// The most dives a chain may go down (design 30, decision 14).
pub const MAX_DEPTH: usize = 3;

/// A hook as the checks need it: its name, what it opens, and how.
#[derive(Clone, Debug)]
struct Hook<'a> {
    name: &'a str,
    target: &'a str,
    dive: bool,
    span: Span,
}

/// The hooks of each view, by the view's id.
type Hooks<'a> = BTreeMap<&'a str, Vec<Hook<'a>>>;

fn hooks<'a>(root: &'a Node, drills: &'a [Drill]) -> Hooks<'a> {
    let mut found = Hooks::new();
    for view in list(root, "views") {
        let Some(id) = text(view, "id") else {
            continue;
        };
        let of_view = found.entry(id).or_default();
        for hook in list(view, "hooks") {
            // A hook that shows an image or a view beside opens a callout; only a dive
            // changes the view.
            let (target, opens) =
                match (text(hook, "dive"), text(hook, "view"), text(hook, "image")) {
                    (Some(target), _, _) => (target, "dive"),
                    (None, Some(target), _) => (target, "view"),
                    (None, None, Some(target)) => (target, "image"),
                    (None, None, None) => continue,
                };
            let dive = opens == "dive";
            if let Some(name) = name_of(hook) {
                let span = hook.get(opens).map_or(hook.span, |node| node.span);
                of_view.push(Hook {
                    name,
                    target,
                    dive,
                    span,
                });
            }
        }
    }
    // A collapsed subprocess with a diagram of its own dives into it by itself (decision
    // 12); its view and the views below it are reached only by such a dive.
    for drill in drills {
        found.entry(drill.view.as_str()).or_default().push(Hook {
            name: &drill.part,
            target: &drill.target,
            dive: true,
            span: drill.span,
        });
    }
    found
}

/// Check the dives of the document and the hooks each story opens.
pub(super) fn check(root: &Node, sources: &Sources, diagnostics: &mut Vec<Diagnostic>) {
    let hooks = hooks(root, sources.drills());
    dives(&hooks, diagnostics);
    // A BPMN view whose file this compiler was not given may have hooks no line writes, so
    // what is opened in it is not known.
    let unread: Vec<&str> = list(root, "views")
        .iter()
        .filter(|view| text(view, "kind") == Some("bpmn"))
        .filter_map(|view| text(view, "id"))
        .filter(|id| matches!(sources.get(id), Some(Source::NotGiven(_))))
        .collect();
    let known = Known {
        hooks: &hooks,
        unread: &unread,
    };
    for story in list(root, "stories") {
        along(list(story, "scenes"), &known, diagnostics);
    }
}

/// The hooks of the document, and the views whose hooks are not all known.
struct Known<'k, 'a> {
    hooks: &'k Hooks<'a>,
    unread: &'k [&'a str],
}

/// Report a dive that closes a cycle (`LCL-V025`) and one that goes deeper than
/// [`MAX_DEPTH`] (`LCL-V026`), once each.
fn dives(hooks: &Hooks<'_>, diagnostics: &mut Vec<Diagnostic>) {
    let mut cycles: Vec<Vec<&str>> = Vec::new();
    let mut deep: Vec<Span> = Vec::new();
    for start in hooks.keys() {
        let mut chain = vec![*start];
        descend(hooks, &mut chain, &mut cycles, &mut deep, diagnostics);
    }
}

fn descend<'a>(
    hooks: &Hooks<'a>,
    chain: &mut Vec<&'a str>,
    cycles: &mut Vec<Vec<&'a str>>,
    deep: &mut Vec<Span>,
    diagnostics: &mut Vec<Diagnostic>,
) {
    let Some(here) = chain.last().copied() else {
        return;
    };
    for hook in hooks
        .get(here)
        .into_iter()
        .flatten()
        .filter(|hook| hook.dive)
    {
        if let Some(at) = chain.iter().position(|view| *view == hook.target) {
            // One cycle is found from each view it passes through: it is reported once.
            let mut round: Vec<&str> = chain[at..].to_vec();
            round.sort_unstable();
            if !cycles.contains(&round) {
                cycles.push(round);
                let mut path: Vec<String> = chain[at..]
                    .windows(2)
                    .map(|pair| format!("`{}` dives into `{}`", pair[0], pair[1]))
                    .collect();
                path.push(format!("`{here}` back into `{}`", hook.target));
                diagnostics.push(Diagnostic::error(
                    "LCL-V025",
                    hook.span,
                    format!(
                        "The dives of this document go round: {}. A viewer who dives along them never comes back up: remove one of these dives, or show the view beside with `view`.",
                        crate::resolution::join(&path, "and")
                    ),
                ));
            }
            continue;
        }
        if chain.len() > MAX_DEPTH {
            if !deep.contains(&hook.span) {
                deep.push(hook.span);
                let mut path: Vec<String> = chain.iter().map(|view| format!("`{view}`")).collect();
                path.push(format!("`{}`", hook.target));
                diagnostics.push(Diagnostic::error(
                    "LCL-V026",
                    hook.span,
                    format!(
                        "This dive is the {} of a chain, {}, and a chain goes at most {MAX_DEPTH} dives down: a viewer that deep has lost the overview. Dive into `{}` from a view higher up, or show it beside with `view`.",
                        ordinal(chain.len()),
                        path.join(" to "),
                        hook.target
                    ),
                ));
            }
            continue;
        }
        chain.push(hook.target);
        descend(hooks, chain, cycles, deep, diagnostics);
        chain.pop();
    }
}

fn ordinal(number: usize) -> String {
    match number {
        4 => "fourth".to_owned(),
        5 => "fifth".to_owned(),
        6 => "sixth".to_owned(),
        _ => format!("{number}th"),
    }
}

/// Where a story stands at the start of a scene, as far as hooks go.
#[derive(Clone, Debug, PartialEq, Eq)]
enum Where<'a> {
    /// No path has reached the scene yet.
    Unreached,
    /// The view on screen and the views above it the story dived from, the same on every
    /// path.
    Known {
        view: Option<&'a str>,
        above: Vec<&'a str>,
    },
    /// Paths into the scene disagree, so nothing is reported in it.
    Unknown,
}

/// Report an `open` of a hook the view on screen does not have (`LCL-V023`) and a `close`
/// with nothing open (`LCL-V024`), along every path of a story.
fn along(scenes: &[Node], hooks: &Known<'_, '_>, diagnostics: &mut Vec<Diagnostic>) {
    let first = Where::Known {
        view: None,
        above: Vec::new(),
    };
    let entry = crate::story::walk(
        scenes,
        Where::Unreached,
        first,
        &Where::Unknown,
        |at, start| through(&scenes[at], start, hooks, None),
        |known, incoming| match (known, incoming) {
            (Where::Unreached, other) | (other, Where::Unreached) => other.clone(),
            (a, b) if a == b => a.clone(),
            _ => Where::Unknown,
        },
    );
    for (scene, start) in scenes.iter().zip(&entry) {
        let _ = through(scene, start, hooks, Some(diagnostics));
    }
}

/// Where a scene ends, from where it starts, reporting what it opens wrongly when
/// `diagnostics` is given. A callout open at the end of a scene closes.
fn through<'a>(
    scene: &'a Node,
    start: &Where<'a>,
    hooks: &Known<'_, 'a>,
    mut diagnostics: Option<&mut Vec<Diagnostic>>,
) -> Where<'a> {
    let (mut view, mut above) = match start {
        Where::Known { view, above } => (*view, above.clone()),
        _ => (None, Vec::new()),
    };
    let mut known = matches!(start, Where::Known { .. });
    if let Some(entered) = text(scene, "view") {
        view = Some(entered);
        above.clear();
        known = true;
    }
    let mut state = State {
        view,
        above,
        open: false,
        known,
    };
    state.run(list(scene, "actions"), hooks, &mut diagnostics);
    if state.known {
        Where::Known {
            view: state.view,
            above: state.above,
        }
    } else {
        Where::Unknown
    }
}

struct State<'a> {
    view: Option<&'a str>,
    above: Vec<&'a str>,
    /// Whether a callout is open.
    open: bool,
    /// Whether the view is the same on every path; nothing is reported when it is not.
    known: bool,
}

impl<'a> State<'a> {
    fn run(
        &mut self,
        actions: &'a [Node],
        hooks: &Known<'_, 'a>,
        diagnostics: &mut Option<&mut Vec<Diagnostic>>,
    ) {
        for action in actions {
            let Some(entry) = action.entries().and_then(<[_]>::first) else {
                continue;
            };
            let value = &entry.value;
            match entry.key.name.as_str() {
                "transition" => {
                    if let Some(to) = text(value, "to") {
                        self.view = Some(to);
                        self.above.clear();
                        self.open = false;
                    }
                }
                "open" => {
                    let written = match value.kind {
                        NodeKind::Mapping { .. } => value.get("hook"),
                        _ => Some(value),
                    };
                    let Some(node) = written else { continue };
                    let Some(name) = node.scalar().map(|scalar| scalar.value.as_str()) else {
                        continue;
                    };
                    self.open_hook(name, node.span, hooks, diagnostics);
                }
                "close" => {
                    if self.open {
                        self.open = false;
                    } else if let Some(parent) = self.above.pop() {
                        self.view = Some(parent);
                    } else if self.known
                        && let Some(diagnostics) = diagnostics.as_deref_mut()
                    {
                        diagnostics.push(Diagnostic::error(
                            "LCL-V024",
                            entry.key.span,
                            "Nothing is open here to close: `close` closes a view opened beside the drawing by `open`, or rises from a view the story dived into.".to_owned(),
                        ));
                    }
                }
                "together" | "then" => {
                    let inner = match value.kind {
                        NodeKind::Mapping { .. } => value.get("actions"),
                        _ => Some(value),
                    };
                    self.run(
                        inner.and_then(Node::items).unwrap_or_default(),
                        hooks,
                        diagnostics,
                    );
                }
                _ => {}
            }
        }
    }

    fn open_hook(
        &mut self,
        name: &str,
        span: Span,
        known: &Known<'_, 'a>,
        diagnostics: &mut Option<&mut Vec<Diagnostic>>,
    ) {
        let Some(view) = self.view else {
            return;
        };
        let found = known
            .hooks
            .get(view)
            .and_then(|of_view| of_view.iter().find(|hook| hook.name == name));
        let Some(hook) = found else {
            if self.known
                && !known.unread.contains(&view)
                && let Some(diagnostics) = diagnostics.as_deref_mut()
            {
                diagnostics.push(Diagnostic::error(
                    "LCL-V023",
                    span,
                    missing(name, view, known.hooks),
                ));
            }
            // What the story meant to open is not known, so nothing after it is reported.
            self.known = false;
            return;
        };
        if hook.dive {
            self.above.push(view);
            self.view = Some(hook.target);
            self.open = false;
        } else {
            self.open = true;
        }
    }
}

/// The message of an `open` that names no hook of the view on screen.
fn missing(name: &str, view: &str, hooks: &Hooks<'_>) -> String {
    let mut message = format!("The view `{view}`, on screen here, has no hook `{name}`.");
    let elsewhere: Vec<String> = hooks
        .iter()
        .filter(|(other, of_view)| **other != view && of_view.iter().any(|hook| hook.name == name))
        .map(|(other, _)| format!("`{other}`"))
        .collect();
    if !elsewhere.is_empty() {
        let _ = write!(
            message,
            " `{name}` is a hook of {}: open it once the story is in that view.",
            crate::resolution::join(&elsewhere, "and")
        );
    }
    let own: Vec<String> = hooks
        .get(view)
        .into_iter()
        .flatten()
        .map(|hook| format!("`{}`", hook.name))
        .collect();
    if own.is_empty() {
        message.push_str(" It has no hooks.");
    } else {
        let _ = write!(
            message,
            " Its hooks are {}.",
            crate::resolution::join(&own, "and")
        );
    }
    message
}
