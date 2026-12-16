//! The semantic pass: what holds across a document once its references are bound (codes
//! `LCL-V...`).
//!
//! Four things are checked. A `set-state` asks a component only for a transition it
//! declares, when the state before the action is known when compiling. Derived signals do
//! not read each other in a circle. Every scene of a story can be reached from its first
//! scene. A view shows each entity and each relation once. A group lists each member once
//! and does not hold itself. The pass runs only on a document with no parse, schema or resolution error.
//!
//! ```
//! let source = "lcl: 1.0\ndocument:\n  id: x\n  title: y\nmodel:\n  signals:\n    - id: width\n      value: =height * 2\n    - id: height\n      value: =width / 2\n";
//! let diagnostics = lcl::check(source);
//! assert_eq!(diagnostics[0].code, "LCL-V002");
//! ```

mod declared;
pub mod hooks;

use std::collections::{BTreeMap, HashMap};

use crate::diagnostic::Diagnostic;
use crate::library::{self, Imported};
use crate::schema::definition::CLAIMS;
use crate::schema::nearest;
use crate::span::Span;
use crate::story::{successors, walk};
use crate::syntax::{Node, NodeKind, SyntaxTree};

/// Check a resolved syntax tree and return the diagnostics of the semantic pass. The
/// components of a library of the author's own are not known here: [`crate::compile_in`]
/// reads them from the story's folder.
#[must_use]
pub fn check(tree: &SyntaxTree) -> Vec<Diagnostic> {
    check_with(
        tree,
        &library::Shelf::default(),
        &crate::mermaid::Sources::default(),
    )
}

/// Check as [`check`] does, with the libraries of the author's own already read and the
/// drawings the resolution pass read, whose drill-downs of BPMN views are hooks too.
pub(crate) fn check_with(
    tree: &SyntaxTree,
    shelf: &library::Shelf,
    sources: &crate::mermaid::Sources,
) -> Vec<Diagnostic> {
    let mut diagnostics = Vec::new();
    claims(&tree.root, &mut diagnostics);
    signals(&tree.root, &mut diagnostics);
    declared::check(&tree.root, &mut diagnostics);
    diagnostics.extend(crate::expression::check(tree));
    for view in list(&tree.root, "views") {
        once(view, &mut diagnostics);
        groups(view, &mut diagnostics);
    }
    let imported = library::imported(&tree.root, shelf);
    let components = components(&tree.root, &imported);
    let entities = entities(&tree.root, &components);
    hooks::check(&tree.root, sources, &mut diagnostics);
    for story in list(&tree.root, "stories") {
        let scenes = list(story, "scenes");
        reachability(scenes, &mut diagnostics);
        states(scenes, &entities, &mut diagnostics);
    }
    diagnostics
}

/// Report each record of evidence whose class claims more than its kind can show
/// (`LCL-V016`, decision record 32).
fn claims(root: &Node, diagnostics: &mut Vec<Diagnostic>) {
    for record in list(root, "evidence") {
        let (Some(kind), Some(claim)) = (text(record, "kind"), text(record, "claim")) else {
            continue;
        };
        let classes = crate::evidence::classes(kind);
        if classes.is_empty() || classes.contains(&claim) || !CLAIMS.contains(&claim) {
            continue;
        }
        let Some(node) = record.get("claim") else {
            continue;
        };
        let why = match (kind, claim) {
            ("interface", "source-backed") => {
                " An interface description is written by hand and states what is intended, not what the code does."
            }
            (_, "test-backed") => {
                " Only a test that asserts the claim and passed in a recorded run backs it."
            }
            (_, "source-backed") => " Only a symbol of the source backs a claim as source-backed.",
            (_, "observed") => {
                " Only a capture of the running application shows a claim as observed."
            }
            _ => " Only a written page of the repository documents a claim.",
        };
        let list = classes.join("`, `");
        diagnostics.push(Diagnostic::error(
            "LCL-V016",
            node.span,
            format!("Evidence of the kind `{kind}` cannot be `{claim}`.{why} It takes `{list}`."),
        ));
    }
}

fn list<'a>(node: &'a Node, key: &str) -> &'a [Node] {
    node.get(key).and_then(Node::items).unwrap_or_default()
}

fn text<'a>(node: &'a Node, key: &str) -> Option<&'a str> {
    Some(node.get(key)?.scalar()?.value.as_str())
}

// ---------------------------------------------------------------------- appearances

/// Report a second appearance of one entity, or of one relation, in one view (`LCL-V017`).
/// The player knows a thing on the stage by what it shows, so of two appearances of one
/// entity it would draw only one, and an action that names the entity could not say which.
fn once(view: &Node, diagnostics: &mut Vec<Diagnostic>) {
    let id = text(view, "id").unwrap_or_default();
    let mut seen: HashMap<(&str, &str), Span> = HashMap::new();
    for appearance in list(view, "appearances") {
        for key in ["entity", "relation"] {
            let Some(node) = appearance.get(key) else {
                continue;
            };
            let Some(name) = node.scalar().map(|scalar| scalar.value.as_str()) else {
                continue;
            };
            if let Some(first) = seen.get(&(key, name)) {
                let key_article = if key == "entity" {
                    "an entity"
                } else {
                    "a relation"
                };
                diagnostics.push(
                    Diagnostic::error(
                        "LCL-V017",
                        node.span,
                        format!(
                            "The view `{id}` already shows the {key} `{name}`, and a view shows each {key} once: the player would draw only one of them. Remove this appearance, or make it show {key_article} of its own."
                        ),
                    )
                    .with_related(format!("`{name}` first appears here."), *first),
                );
            } else {
                seen.insert((key, name), node.span);
            }
        }
    }
}

// ---------------------------------------------------------------------- groups

/// A name written in a document, with where it is written.
type Named<'a> = (&'a str, Span);

/// The groups of a view, in the order written: each one's name, the span of its name, and
/// its members with their spans, a reference through the view such as `hosts/sender` read as
/// its name.
fn groups_of(view: &Node) -> Vec<(&str, Span, Vec<Named<'_>>)> {
    list(view, "appearances")
        .iter()
        .filter(|appearance| appearance.get("members").is_some())
        .filter_map(|appearance| {
            let id = appearance.get("id")?;
            let members = list(appearance, "members")
                .iter()
                .filter_map(|member| {
                    let name = member.scalar()?.value.as_str();
                    Some((name.rsplit('/').next().unwrap_or(name), member.span))
                })
                .collect();
            Some((id.scalar()?.value.as_str(), id.span, members))
        })
        .collect()
}

/// A member listed twice in one group (`LCL-V005`), and a group that holds itself, directly
/// or through other groups (`LCL-V004`), which no action could expand to an end.
fn groups(view: &Node, diagnostics: &mut Vec<Diagnostic>) {
    let groups = groups_of(view);
    for (group, _, members) in &groups {
        for (at, (name, span)) in members.iter().enumerate() {
            if let Some((_, first)) = members[..at].iter().find(|(earlier, _)| earlier == name) {
                diagnostics.push(
                    Diagnostic::error(
                        "LCL-V005",
                        *span,
                        format!("The group `{group}` lists `{name}` twice. Remove one of them."),
                    )
                    .with_related(format!("`{name}` is first listed here."), *first),
                );
            }
        }
    }
    let position = |name: &str| groups.iter().position(|(group, _, _)| *group == name);
    for (start, (group, _, members)) in groups.iter().enumerate() {
        // The path of groups from this one back to itself, if there is one.
        let mut stack: Vec<(usize, Vec<usize>)> = members
            .iter()
            .filter_map(|(name, _)| position(name))
            .map(|next| (next, vec![start]))
            .collect();
        let mut seen = vec![false; groups.len()];
        let mut cycle = None;
        while let Some((at, path)) = stack.pop() {
            if at == start {
                cycle = Some(path);
                break;
            }
            if std::mem::replace(&mut seen[at], true) {
                continue;
            }
            for (name, _) in &groups[at].2 {
                if let Some(next) = position(name) {
                    let mut longer = path.clone();
                    longer.push(at);
                    stack.push((next, longer));
                }
            }
        }
        // A cycle is reported once, at the first of its groups in the order written.
        let Some(path) = cycle else { continue };
        if path.iter().any(|&other| other < start) {
            continue;
        }
        let through: Vec<String> = path[1..]
            .iter()
            .map(|&at| format!("`{}`", groups[at].0))
            .collect();
        let next = path.get(1).copied().unwrap_or(start);
        let span = members
            .iter()
            .find(|(name, _)| position(name) == Some(next))
            .map_or(groups[start].1, |(_, span)| *span);
        let message = if through.is_empty() {
            format!("The group `{group}` holds itself. Remove `{group}` from its members.")
        } else {
            format!(
                "The group `{group}` holds itself, through {}. A group cannot hold a group that holds it.",
                through.join(" and ")
            )
        };
        let mut diagnostic = Diagnostic::error("LCL-V004", span, message);
        let last = *path.last().unwrap_or(&start);
        if last != start
            && let Some((_, back)) = groups[last].2.iter().find(|(name, _)| name == group)
        {
            diagnostic = diagnostic.with_related(
                format!("The group `{}` holds `{group}` here.", groups[last].0),
                *back,
            );
        }
        diagnostics.push(diagnostic);
    }
}

// ---------------------------------------------------------------------- signals

/// The names an expression reads: words of lowercase letters, digits and hyphens, where a
/// hyphen joins two parts of one name and a minus sign has spaces around it.
pub(crate) fn names_in(expression: &str) -> Vec<&str> {
    let bytes = expression.as_bytes();
    let mut names = Vec::new();
    let mut at = 0;
    while at < bytes.len() {
        let byte = bytes[at];
        let starts_name = byte.is_ascii_lowercase() && (at == 0 || !is_name_byte(bytes[at - 1]));
        if starts_name {
            let start = at;
            while at < bytes.len()
                && (is_name_byte(bytes[at])
                    || (bytes[at] == b'-'
                        && bytes.get(at + 1).is_some_and(|next| is_name_byte(*next))))
            {
                at += 1;
            }
            names.push(&expression[start..at]);
        } else {
            at += 1;
        }
    }
    names
}

fn is_name_byte(byte: u8) -> bool {
    byte.is_ascii_lowercase() || byte.is_ascii_digit()
}

fn signals(root: &Node, diagnostics: &mut Vec<Diagnostic>) {
    let Some(model) = root.get("model") else {
        return;
    };
    // Each derived signal, in the order written, with the span of its value and the
    // signals it reads.
    let derived: Vec<(&str, Span, Vec<&str>)> = list(model, "signals")
        .iter()
        .filter_map(|signal| {
            let id = text(signal, "id")?;
            let value = signal.get("value")?;
            let expression = value.scalar()?.value.as_str();
            Some((id, value.span, names_in(expression.trim_start_matches('='))))
        })
        .collect();
    let index: HashMap<&str, usize> = derived
        .iter()
        .enumerate()
        .map(|(at, (id, ..))| (*id, at))
        .collect();
    let mut reported = vec![false; derived.len()];
    for start in 0..derived.len() {
        if reported[start] {
            continue;
        }
        let Some(cycle) = cycle_from(start, &derived, &index) else {
            continue;
        };
        for &member in &cycle {
            reported[member] = true;
        }
        diagnostics.push(cycle_diagnostic(&cycle, &derived));
    }
}

/// The signals of a cycle that goes through `start`, in the order they read each other.
fn cycle_from(
    start: usize,
    derived: &[(&str, Span, Vec<&str>)],
    index: &HashMap<&str, usize>,
) -> Option<Vec<usize>> {
    // A depth-first search from `start` that keeps its path, so the cycle is the path.
    let mut path = vec![start];
    let mut next_read = vec![0usize];
    let mut visited = vec![false; derived.len()];
    visited[start] = true;
    while let Some(&current) = path.last() {
        let depth = path.len() - 1;
        let reads = &derived[current].2;
        if next_read[depth] >= reads.len() {
            path.pop();
            next_read.pop();
            continue;
        }
        let name = reads[next_read[depth]];
        next_read[depth] += 1;
        let Some(&target) = index.get(name) else {
            continue;
        };
        if target == start {
            return Some(path);
        }
        if !visited[target] {
            visited[target] = true;
            path.push(target);
            next_read.push(0);
        }
    }
    None
}

fn cycle_diagnostic(cycle: &[usize], derived: &[(&str, Span, Vec<&str>)]) -> Diagnostic {
    let name = |at: usize| derived[at].0;
    let first = cycle[0];
    let span = derived[first].1;
    match cycle {
        [only] => Diagnostic::error(
            "LCL-V002",
            span,
            format!("`{0}` is defined by itself. Give `{0}` a value that does not read it.", name(*only)),
        ),
        [a, b] => Diagnostic::error(
            "LCL-V002",
            span,
            format!(
                "`{}` and `{}` are defined by each other. Give one of them a value that does not read the other.",
                name(*a),
                name(*b)
            ),
        )
        .with_related(format!("`{}` reads `{}` here.", name(*b), name(*a)), derived[*b].1),
        _ => {
            let names: Vec<String> = cycle.iter().map(|&at| format!("`{}`", name(at))).collect();
            let (last, rest) = names.split_last().expect("a cycle has members");
            let mut diagnostic = Diagnostic::error(
                "LCL-V002",
                span,
                format!(
                    "{} and {last} read each other in a circle. Give one of them a value that does not read the next.",
                    rest.join(", ")
                ),
            );
            for (position, &member) in cycle.iter().enumerate().skip(1) {
                let previous = cycle[position - 1];
                diagnostic =
                    diagnostic.with_related(format!("`{}` reads `{}` here.", name(member), name(previous)), derived[member].1);
            }
            diagnostic
        }
    }
}

// ---------------------------------------------------------------------- scenes

fn reachability(scenes: &[Node], diagnostics: &mut Vec<Diagnostic>) {
    if scenes.is_empty() {
        return;
    }
    let mut reached = vec![false; scenes.len()];
    let mut stack = vec![0];
    reached[0] = true;
    while let Some(at) = stack.pop() {
        for next in successors(scenes, at) {
            if !reached[next] {
                reached[next] = true;
                stack.push(next);
            }
        }
    }
    for (scene, _) in scenes
        .iter()
        .zip(&reached)
        .filter(|(_, reached)| !**reached)
    {
        let Some(id) = scene.get("id") else { continue };
        let name = id.scalar().map_or("", |scalar| scalar.value.as_str());
        diagnostics.push(Diagnostic::error(
            "LCL-V003",
            id.span,
            format!(
                "No path through the story reaches `{name}`. Lead to it with `next` or a choice from another scene, or remove it."
            ),
        ));
    }
}

// ---------------------------------------------------------------------- states

/// A component: its states, its declared transitions, its initial state, and where a related
/// note points: the `transitions` of a component of the document, or the import of the
/// library a component comes from.
struct Component<'a> {
    id: String,
    states: Vec<&'a str>,
    transitions: Vec<(&'a str, &'a str)>,
    initial: Option<&'a str>,
    declared_at: Span,
    library: Option<&'a str>,
}

/// The components an entity may name: those of the document by their identifier, and those
/// of each imported library as `alias.identifier`.
fn components<'a>(root: &'a Node, imported: &'a [Imported]) -> HashMap<String, Component<'a>> {
    let own = list(root, "components").iter().filter_map(|component| {
        let mut found = component_of(component, String::new())?;
        found.declared_at = component
            .entries()
            .and_then(|entries| entries.iter().find(|entry| entry.key.name == "transitions"))
            .or_else(|| component.entries().and_then(<[_]>::first))
            .map_or(component.span, |entry| entry.key.span);
        Some(found)
    });
    let from_libraries = imported.iter().flat_map(|import| {
        import.components().iter().filter_map(|component| {
            let mut found = component_of(component, format!("{}.", import.alias))?;
            found.declared_at = import.at;
            found.library = Some(import.name.as_str());
            Some(found)
        })
    });
    own.chain(from_libraries)
        .map(|component| (component.id.clone(), component))
        .collect()
}

/// A component read from its node, with `prefix` before its identifier.
fn component_of(component: &Node, prefix: String) -> Option<Component<'_>> {
    let id = text(component, "id")?;
    let states: Vec<&str> = list(component, "states")
        .iter()
        .filter_map(|state| text(state, "name"))
        .collect();
    let transitions = list(component, "transitions")
        .iter()
        .filter_map(|transition| Some((text(transition, "from")?, text(transition, "to")?)))
        .collect();
    let initial = text(component, "initial").or_else(|| states.first().copied());
    Some(Component {
        id: prefix + id,
        states,
        transitions,
        initial,
        declared_at: component.span,
        library: None,
    })
}

/// The entities that have a component, by identifier.
fn entities<'a>(
    root: &'a Node,
    components: &'a HashMap<String, Component<'a>>,
) -> BTreeMap<&'a str, &'a Component<'a>> {
    let Some(model) = root.get("model") else {
        return BTreeMap::new();
    };
    list(model, "entities")
        .iter()
        .filter_map(|entity| {
            let id = text(entity, "id")?;
            let component = components.get(text(entity, "component")?)?;
            Some((id, component))
        })
        .collect()
}

/// What is known of the state of an entity at one point of a story.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
enum Known<'a> {
    /// No path has reached this point yet.
    Nothing,
    /// Every path that reaches it gives this state.
    State(&'a str),
    /// Paths give different states.
    Unknown,
}

impl Known<'_> {
    fn merge(self, other: Self) -> Self {
        match (self, other) {
            (Self::Nothing, any) | (any, Self::Nothing) => any,
            (Self::State(a), Self::State(b)) if a == b => self,
            _ => Self::Unknown,
        }
    }
}

type States<'a> = BTreeMap<&'a str, Known<'a>>;

fn merge_into<'a>(target: &mut States<'a>, incoming: &States<'a>) -> bool {
    let mut changed = false;
    for (entity, known) in incoming {
        let slot = target.entry(entity).or_insert(Known::Nothing);
        let merged = slot.merge(*known);
        changed |= merged != *slot;
        *slot = merged;
    }
    changed
}

fn states<'a>(
    scenes: &'a [Node],
    entities: &BTreeMap<&'a str, &'a Component<'a>>,
    diagnostics: &mut Vec<Diagnostic>,
) {
    if scenes.is_empty() || entities.is_empty() {
        return;
    }
    let initial: States<'a> = entities
        .iter()
        .map(|(entity, component)| {
            (
                *entity,
                component.initial.map_or(Known::Unknown, Known::State),
            )
        })
        .collect();
    // The state at the start of each scene, computed until nothing changes. A scene that
    // starts from a checkpoint starts from the end of the scene of that name; a checkpoint
    // inside a scene gives an unknown state, which is never wrong.
    let lost: States<'a> = entities
        .keys()
        .map(|entity| (*entity, Known::Unknown))
        .collect();
    let entry = walk(
        scenes,
        BTreeMap::new(),
        initial,
        &lost,
        |at, start| run_scene(&scenes[at], start.clone(), entities, None),
        |target, incoming| {
            let mut merged = target.clone();
            merge_into(&mut merged, incoming);
            merged
        },
    );
    for (at, scene) in scenes.iter().enumerate() {
        let _ = run_scene(scene, entry[at].clone(), entities, Some(diagnostics));
    }
}

/// Run the actions of a scene from `states`, reporting a transition the component does not
/// declare when `diagnostics` is given, and return the states at its end.
fn run_scene<'a>(
    scene: &'a Node,
    mut states: States<'a>,
    entities: &BTreeMap<&'a str, &'a Component<'a>>,
    mut diagnostics: Option<&mut Vec<Diagnostic>>,
) -> States<'a> {
    run_actions(
        list(scene, "actions"),
        &mut states,
        entities,
        &mut diagnostics,
    );
    states
}

fn run_actions<'a>(
    actions: &'a [Node],
    states: &mut States<'a>,
    entities: &BTreeMap<&'a str, &'a Component<'a>>,
    diagnostics: &mut Option<&mut Vec<Diagnostic>>,
) {
    for action in actions {
        let Some(entry) = action.entries().and_then(<[_]>::first) else {
            continue;
        };
        let value = &entry.value;
        match entry.key.name.as_str() {
            "set-state" => {
                let (Some(target), Some(state_node)) = (text(value, "target"), value.get("state"))
                else {
                    continue;
                };
                let Some(state) = state_node.scalar().map(|scalar| scalar.value.as_str()) else {
                    continue;
                };
                let Some(component) = entities.get(target) else {
                    if let Some(diagnostics) = diagnostics.as_deref_mut() {
                        diagnostics.push(Diagnostic::error(
                            "LCL-V001",
                            state_node.span,
                            format!("`{target}` has no component, so it has no state to set."),
                        ));
                    }
                    continue;
                };
                let before = states.get(target).copied().unwrap_or(Known::Unknown);
                if let Some(diagnostics) = diagnostics.as_deref_mut() {
                    check_transition(component, before, state, state_node.span, diagnostics);
                }
                states.insert(target, Known::State(state));
            }
            "together" | "then" => {
                let inner = match value.kind {
                    NodeKind::Mapping { .. } => value.get("actions"),
                    _ => Some(value),
                };
                run_actions(
                    inner.and_then(Node::items).unwrap_or_default(),
                    states,
                    entities,
                    diagnostics,
                );
            }
            _ => {}
        }
    }
}

fn check_transition(
    component: &Component<'_>,
    before: Known<'_>,
    state: &str,
    span: Span,
    diagnostics: &mut Vec<Diagnostic>,
) {
    let id = component.id.as_str();
    if !component.states.contains(&state) {
        let mut message = format!("`{id}` has no state `{state}`.");
        let suggestion = nearest(state, component.states.iter().copied());
        if let Some(suggestion) = suggestion {
            message.push_str(" Did you mean `");
            message.push_str(suggestion);
            message.push_str("`?");
        } else {
            message.push_str(" Its states are `");
            message.push_str(&component.states.join("`, `"));
            message.push_str("`.");
        }
        let mut diagnostic = Diagnostic::error("LCL-V001", span, message);
        diagnostic.fix = suggestion.map(str::to_owned);
        diagnostics.push(diagnostic);
        return;
    }
    let Known::State(from) = before else { return };
    if from == state || component.transitions.contains(&(from, state)) {
        return;
    }
    let reachable: Vec<String> = component
        .transitions
        .iter()
        .filter(|(source, _)| *source == from)
        .map(|(_, to)| format!("`{to}`"))
        .collect();
    let advice = match reachable.split_last() {
        None => format!("From `{from}` it declares no transition."),
        Some((last, [])) => format!("From `{from}` it can go to {last}."),
        Some((last, rest)) => format!("From `{from}` it can go to {} or {last}.", rest.join(", ")),
    };
    diagnostics.push(
        Diagnostic::error(
            "LCL-V001",
            span,
            format!("`{id}` declares no transition from `{from}` to `{state}`. {advice}"),
        )
        .with_related(
            match component.library {
                Some(library) => format!(
                    "The transitions of `{id}` are declared in the library `{library}`, imported here."
                ),
                None => format!("The transitions of `{id}` are declared here."),
            },
            component.declared_at,
        ),
    );
}

#[cfg(test)]
mod tests {
    use super::names_in;

    #[test]
    fn a_hyphen_joins_a_name_and_a_spaced_minus_subtracts() {
        assert_eq!(names_in("960 + h * unit"), ["h", "unit"]);
        assert_eq!(names_in("secant-end-x - 10"), ["secant-end-x"]);
        assert_eq!(
            names_in("540 - (2 * h + h * h) * unit"),
            ["h", "h", "h", "unit"]
        );
        assert_eq!(names_in("x2-y"), ["x2-y"]);
    }
}
