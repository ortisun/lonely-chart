//! What the viewer has been shown, along every path of a story: the new things of a scene
//! (`LCL-D004`), an action on something not shown (`LCL-D005`), a camera on something not
//! shown (`LCL-D006`), and a connector revealed with a hidden end (`LCL-D007`).
//!
//! Each scene is read once into steps over numbered things, and what is seen is held in sets
//! of bits, so that the walk over the paths of a story, which runs each scene until nothing
//! changes, does no work in proportion to the text.

use std::collections::{BTreeSet, HashMap};

use super::{NEW_ELEMENTS_LIMIT, list, scalar, text, words};
use crate::diagnostic::{Diagnostic, Severity};
use crate::span::Span;
use crate::story::walk;
use crate::syntax::{Node, NodeKind};

/// A set of numbered things.
#[derive(Clone, Debug, PartialEq, Eq)]
struct Bits(Vec<u64>);

impl Bits {
    fn new(size: usize) -> Self {
        Self(vec![0; size.div_ceil(64)])
    }

    fn has(&self, at: usize) -> bool {
        self.0[at / 64] & (1 << (at % 64)) != 0
    }

    fn set(&mut self, at: usize) {
        self.0[at / 64] |= 1 << (at % 64);
    }

    fn unset(&mut self, at: usize) {
        self.0[at / 64] &= !(1 << (at % 64));
    }

    fn and(&self, other: &Self) -> Self {
        Self(self.0.iter().zip(&other.0).map(|(a, b)| a & b).collect())
    }

    fn or(&self, other: &Self) -> Self {
        Self(self.0.iter().zip(&other.0).map(|(a, b)| a | b).collect())
    }
}

/// The things a story can show, each by a number: entities, relations and the appearances
/// and groups of the views.
struct Things<'a> {
    names: Vec<&'a str>,
    index: HashMap<&'a str, usize>,
    /// The members of each group; empty for what is not a group.
    members: Vec<Vec<usize>>,
    /// The ends and the label of each relation.
    relation: Vec<Option<(usize, usize, Option<&'a str>)>>,
    /// Whether each thing is an entity of the model.
    entity: Vec<bool>,
    /// The component of each entity that has one.
    component: Vec<Option<&'a str>>,
    /// The names of the views, which qualify a target as `view/name`.
    views: BTreeSet<&'a str>,
}

impl<'a> Things<'a> {
    fn of(root: &'a Node) -> Self {
        let mut things = Self {
            names: Vec::new(),
            index: HashMap::new(),
            members: Vec::new(),
            relation: Vec::new(),
            entity: Vec::new(),
            component: Vec::new(),
            views: list(root, "views")
                .iter()
                .filter_map(|view| text(view, "id"))
                .collect(),
        };
        let model = root.get("model");
        let of_model = |key| model.map(|model| list(model, key)).unwrap_or_default();
        for entity in of_model("entities") {
            if let Some(id) = text(entity, "id") {
                let at = things.number(id);
                things.entity[at] = true;
                things.component[at] = text(entity, "component");
            }
        }
        for relation in of_model("relations") {
            if let (Some(id), Some(from), Some(to)) = (
                text(relation, "id"),
                text(relation, "from"),
                text(relation, "to"),
            ) {
                let (from, to) = (things.number(from), things.number(to));
                let at = things.number(id);
                things.relation[at] = Some((from, to, text(relation, "label")));
            }
        }
        // A group of one name in several views holds the members of each.
        for view in list(root, "views") {
            for appearance in list(view, "appearances") {
                let (Some(name), Some(members)) = (
                    text(appearance, "id"),
                    appearance.get("members").and_then(Node::items),
                ) else {
                    continue;
                };
                let group = things.number(name);
                for member in members.iter().filter_map(scalar) {
                    let member = things.number(member);
                    if !things.members[group].contains(&member) {
                        things.members[group].push(member);
                    }
                }
            }
        }
        things
    }

    /// The number of a name, given a new one when the name has none.
    fn number(&mut self, name: &'a str) -> usize {
        if let Some(&at) = self.index.get(name) {
            return at;
        }
        let at = self.names.len();
        self.names.push(name);
        self.index.insert(name, at);
        self.members.push(Vec::new());
        self.relation.push(None);
        self.entity.push(false);
        self.component.push(None);
        at
    }

    /// A thing and, for a group, every member it holds, groups inside it included.
    fn expand(&self, at: usize) -> Vec<usize> {
        let mut found = vec![at];
        let mut next = 0;
        while next < found.len() {
            for &member in &self.members[found[next]] {
                if !found.contains(&member) {
                    found.push(member);
                }
            }
            next += 1;
        }
        found
    }

    /// Whether a thing is shown, or revealed `alongside` it: itself, or every member of a
    /// group.
    fn visible(&self, at: usize, shown: &Bits, alongside: &Bits) -> bool {
        shown.has(at)
            || alongside.has(at)
            || (!self.members[at].is_empty()
                && self.members[at]
                    .iter()
                    .all(|&member| self.visible(member, shown, alongside)))
    }
}

/// A target of an action, as written and by its number.
struct Target<'a> {
    name: &'a str,
    span: Span,
    at: usize,
    /// The target and, for a group, its members.
    expanded: Vec<usize>,
}

/// One action of a scene, read once.
struct Step<'a> {
    name: &'a str,
    targets: Vec<Target<'a>>,
    /// A fade to nothing, which takes its targets off the screen.
    fades_out: bool,
    /// What is revealed in the same `together` as this step.
    alongside: Bits,
    /// What is revealed later in the scene.
    later: Bits,
}

/// The steps of a scene, and its name for a message.
struct Scene<'a> {
    id: Option<(&'a str, Span)>,
    steps: Vec<Step<'a>>,
}

fn flatten<'a>(
    actions: &'a [Node],
    together: Option<usize>,
    next: &mut usize,
    found: &mut Vec<(&'a str, &'a Node, usize)>,
) {
    for action in actions {
        let Some(entry) = action.entries().and_then(<[_]>::first) else {
            continue;
        };
        let name = entry.key.name.as_str();
        let value = &entry.value;
        // Each action outside a `together` is a step of its own.
        let group = together.unwrap_or_else(|| {
            *next += 1;
            *next
        });
        if matches!(name, "together" | "then") {
            let inner = match value.kind {
                NodeKind::Mapping { .. } => value.get("actions"),
                _ => Some(value),
            };
            let group = (name == "together").then_some(group);
            flatten(
                inner.and_then(Node::items).unwrap_or_default(),
                group,
                next,
                found,
            );
        } else {
            found.push((name, value, group));
        }
    }
}

impl<'a> Scene<'a> {
    fn read(scene: &'a Node, things: &mut Things<'a>) -> Self {
        let mut found = Vec::new();
        flatten(list(scene, "actions"), None, &mut 0, &mut found);
        let mut steps: Vec<(Step<'a>, usize, Vec<usize>)> = Vec::new();
        for (name, value, together) in found {
            let targets = targets(name, value, things);
            let revealed = if name == "reveal" {
                targets.iter().flat_map(|t| t.expanded.clone()).collect()
            } else {
                Vec::new()
            };
            let fades_out = name == "fade"
                && value
                    .get("to")
                    .and_then(Node::scalar)
                    .and_then(|to| to.value.parse::<f64>().ok())
                    .is_some_and(|to| to <= 0.0);
            let step = Step {
                name,
                targets,
                fades_out,
                alongside: Bits::new(0),
                later: Bits::new(0),
            };
            steps.push((step, together, revealed));
        }
        let size = things.names.len();
        let mut later = Bits::new(size);
        for at in (0..steps.len()).rev() {
            steps[at].0.later = later.clone();
            for &thing in &steps[at].2 {
                later.set(thing);
            }
        }
        for at in 0..steps.len() {
            let mut alongside = Bits::new(size);
            for (_, together, revealed) in &steps {
                if *together == steps[at].1 {
                    for &thing in revealed {
                        alongside.set(thing);
                    }
                }
            }
            steps[at].0.alongside = alongside;
        }
        Self {
            id: text(scene, "id").zip(scene.get("id").map(|id| id.span)),
            steps: steps.into_iter().map(|(step, _, _)| step).collect(),
        }
    }
}

/// The targets an action names. A target qualified by its view, `view/name`, is the
/// appearance `name` of that view.
fn targets<'a>(name: &str, value: &'a Node, things: &mut Things<'a>) -> Vec<Target<'a>> {
    let short = matches!(name, "reveal" | "hide" | "spotlight" | "pan");
    let node = match value.kind {
        NodeKind::Mapping { .. } => value.get("target"),
        _ if short => Some(value),
        _ => None,
    };
    let Some(node) = node else {
        return Vec::new();
    };
    let items: Vec<&Node> = match node.items() {
        Some(items) => items.iter().collect(),
        None => vec![node],
    };
    items
        .into_iter()
        .filter_map(|item| {
            let written = scalar(item)?;
            let name = match written.split_once('/') {
                Some((view, rest)) if things.views.contains(view) => rest,
                _ => written,
            };
            let at = things.number(name);
            Some(Target {
                name,
                span: item.span,
                at,
                expanded: things.expand(at),
            })
        })
        .collect()
}

/// What the viewer has been shown at one point of a story.
#[derive(Clone, Debug, PartialEq, Eq)]
struct Seen {
    /// Shown now on every path.
    shown: Bits,
    /// Shown now on at least one path.
    maybe: Bits,
    /// Met at least once on every path.
    met: Bits,
}

impl Seen {
    fn new(size: usize) -> Self {
        Self {
            shown: Bits::new(size),
            maybe: Bits::new(size),
            met: Bits::new(size),
        }
    }

    fn show(&mut self, at: usize) {
        self.shown.set(at);
        self.maybe.set(at);
        self.met.set(at);
    }

    fn hide(&mut self, target: &Target<'_>) {
        for &at in &target.expanded {
            self.shown.unset(at);
            self.maybe.unset(at);
        }
    }

    /// The words that say a thing is shown on some paths but not on all.
    fn hint(&self, at: usize) -> &'static str {
        if self.maybe.has(at) {
            " on some of the paths that lead here"
        } else {
            ""
        }
    }
}

/// Two paths meet: what holds on both, and what is shown on either. A scene no path has
/// reached yet holds everything.
fn meet(a: Option<&Seen>, b: Option<&Seen>) -> Option<Seen> {
    match (a, b) {
        (None, other) | (other, None) => other.cloned(),
        (Some(a), Some(b)) => Some(Seen {
            shown: a.shown.and(&b.shown),
            maybe: a.maybe.or(&b.maybe),
            met: a.met.and(&b.met),
        }),
    }
}

/// Check what each scene of a story shows and uses, along every path.
pub(super) fn check(root: &Node, story: &Node, diagnostics: &mut Vec<Diagnostic>) {
    let mut things = Things::of(root);
    let read: Vec<Scene<'_>> = list(story, "scenes")
        .iter()
        .map(|scene| Scene::read(scene, &mut things))
        .collect();
    // A scene read later can name a thing the scenes before it did not, so every set takes
    // the size of the whole.
    let size = things.names.len();
    let scenes = read
        .into_iter()
        .map(|mut scene| {
            for step in &mut scene.steps {
                step.alongside.0.resize(size.div_ceil(64), 0);
                step.later.0.resize(size.div_ceil(64), 0);
            }
            scene
        })
        .collect::<Vec<_>>();
    let entry = walk(
        list(story, "scenes"),
        None,
        Some(Seen::new(size)),
        &Some(Seen::new(size)),
        |at, start: &Option<Seen>| {
            start
                .clone()
                .map(|seen| run(&scenes[at], seen, &things, None))
        },
        |a, b| meet(a.as_ref(), b.as_ref()),
    );
    for (scene, seen) in scenes.iter().zip(entry) {
        if let Some(seen) = seen {
            let _ = run(scene, seen, &things, Some(diagnostics));
        }
    }
}

/// What makes a thing new in a scene: the relations of one label are one idea used again,
/// and the entities of one component revealed in one step are one kind.
#[derive(PartialEq)]
enum Kind<'a> {
    Label(&'a str),
    Component(&'a str, usize),
    Thing(usize),
}

/// Run the steps of a scene from what was seen at its start, report when `diagnostics` is
/// given, and return what is seen at its end.
fn run(
    scene: &Scene<'_>,
    mut seen: Seen,
    things: &Things<'_>,
    diagnostics: Option<&mut Vec<Diagnostic>>,
) -> Seen {
    let report = diagnostics.is_some();
    let mut new: Vec<(Kind<'_>, usize)> = Vec::new();
    let mut findings: Vec<(&'static str, Span, String)> = Vec::new();
    for (at, step) in scene.steps.iter().enumerate() {
        match step.name {
            "reveal" => {
                for target in &step.targets {
                    for &thing in &target.expanded {
                        if report {
                            reveal(
                                target,
                                thing,
                                at,
                                things,
                                &seen,
                                step,
                                &mut new,
                                &mut findings,
                            );
                        }
                        seen.show(thing);
                    }
                }
            }
            "hide" => step.targets.iter().for_each(|target| seen.hide(target)),
            "spotlight" | "move" | "set-state" | "fade" => {
                for target in &step.targets {
                    if report
                        && !things.visible(target.at, &seen.shown, &step.alongside)
                        && !step.later.has(target.at)
                    {
                        let action = match step.name {
                            "set-state" => "The state set on",
                            "spotlight" => "The spotlight on",
                            "move" => "The move of",
                            _ => "The fade of",
                        };
                        findings.push((
                            "LCL-D005",
                            target.span,
                            format!(
                                "{action} `{}` acts on something not shown{}, so the viewer sees nothing change there. Reveal `{}` before it.",
                                target.name,
                                seen.hint(target.at),
                                target.name
                            ),
                        ));
                    }
                    if step.fades_out {
                        seen.hide(target);
                    }
                }
            }
            "zoom" | "pan" => {
                for target in &step.targets {
                    if report && !things.visible(target.at, &seen.shown, &step.alongside) {
                        let camera = if step.name == "zoom" {
                            "The zoom frames"
                        } else {
                            "The pan follows"
                        };
                        findings.push((
                            "LCL-D006",
                            target.span,
                            format!(
                                "{camera} `{}`, which is not shown when the camera stops{}, so the viewer sees an empty area. Reveal `{}` first.",
                                target.name,
                                seen.hint(target.at),
                                target.name
                            ),
                        ));
                    }
                }
            }
            _ => {}
        }
    }
    let Some(diagnostics) = diagnostics else {
        return seen;
    };
    for (code, span, message) in findings {
        diagnostics.push(Diagnostic::new(code, Severity::Warning, span, message));
    }
    if new.len() > NEW_ELEMENTS_LIMIT
        && let Some((id, span)) = scene.id
    {
        let names: Vec<&str> = new.iter().map(|(_, at)| things.names[*at]).collect();
        diagnostics.push(Diagnostic::new(
            "LCL-D004",
            Severity::Warning,
            span,
            format!(
                "The scene `{id}` shows {} new things, more than the {NEW_ELEMENTS_LIMIT} a viewer can take in at once. Split the scene, or show some of them in an earlier scene. New here: {}.",
                names.len(),
                words(&names)
            ),
        ));
    }
    seen
}

/// One thing a reveal shows: check that a connector has both ends, and count it when it is
/// new.
#[allow(clippy::too_many_arguments)] // the state of the scene it reads, kept apart from what it writes
fn reveal<'a>(
    target: &Target<'_>,
    thing: usize,
    at: usize,
    things: &Things<'a>,
    seen: &Seen,
    step: &Step<'_>,
    new: &mut Vec<(Kind<'a>, usize)>,
    findings: &mut Vec<(&'static str, Span, String)>,
) {
    let kind = if let Some((from, to, label)) = things.relation[thing] {
        if let Some(end) = [from, to]
            .into_iter()
            .find(|&end| !things.visible(end, &seen.shown, &step.alongside))
        {
            findings.push((
                "LCL-D007",
                target.span,
                format!(
                    "The connector `{}` is revealed while its end `{}` is hidden{}, so it points at nothing. Reveal `{}` first, or in the same step.",
                    things.names[thing],
                    things.names[end],
                    seen.hint(end),
                    things.names[end]
                ),
            ));
        }
        Some(label.map_or(Kind::Thing(thing), Kind::Label))
    } else {
        match (things.entity[thing], things.component[thing]) {
            (true, Some(component)) => Some(Kind::Component(component, at)),
            (true, None) => Some(Kind::Thing(thing)),
            // A group frame or a shape of the view only: it frames or copies what the model
            // holds, and is not new.
            (false, _) => None,
        }
    };
    if let Some(kind) = kind
        && !seen.met.has(thing)
        && !new.iter().any(|(known, _)| *known == kind)
    {
        new.push((kind, thing));
    }
}
