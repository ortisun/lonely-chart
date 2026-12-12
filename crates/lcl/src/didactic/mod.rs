//! The didactic pass: what a story teaches, checked without a model (codes `LCL-D...`).
//!
//! The pass runs after the semantic pass, on a document with no error, and gives warnings and
//! infos only, never an error, so a story that teaches badly still compiles and plays
//! (decision record 26). It follows every path of each story with the walk that the
//! semantic pass and lowering share, and checks what the research on multimedia learning
//! asks of a story (design 20):
//!
//! *   **Objectives.** Each objective of a story is covered by a scene (`LCL-D001`), on every
//!     path a viewer can take to the end (`LCL-D002`), and each scene of a story with
//!     objectives names the one it serves (`LCL-D003`).
//! *   **New elements.** A scene shows at most [`NEW_ELEMENTS_LIMIT`] things of the model the
//!     viewer has not met (`LCL-D004`), counting the relations of one label once and the
//!     entities of one component revealed together once.
//! *   **Shown before used.** An action acts on something the viewer can see (`LCL-D005`), a
//!     camera frames something shown (`LCL-D006`), and a connector appears with both of its
//!     ends (`LCL-D007`).
//!
//! ```
//! let source = "lcl: 1.0\ndocument:\n  id: x\n  title: y\nstories:\n  - id: main\n    objectives:\n      - {id: why, statement: Say why}\n    scenes:\n      - {id: one}\n";
//! let codes: Vec<&str> = lcl::check(source).iter().map(|d| d.code).collect();
//! assert_eq!(codes, ["LCL-D001", "LCL-D003"]);
//! ```

mod shown;

use std::collections::BTreeSet;

use crate::diagnostic::{Diagnostic, Severity};
use crate::story::{successors, walk};
use crate::syntax::{Node, SyntaxTree};

/// The most things of the model a scene shows for the first time before `LCL-D004` warns.
/// A diagram stays on screen and reveals come one after another, so the limit sits above the
/// four chunks working memory holds unaided (Cowan, 2001) and at the seven a viewer can
/// follow with that support (design 20, decision 3).
pub const NEW_ELEMENTS_LIMIT: usize = 7;

/// Check a resolved syntax tree and return the diagnostics of the didactic pass.
#[must_use]
pub fn check(tree: &SyntaxTree) -> Vec<Diagnostic> {
    let mut diagnostics = Vec::new();
    for story in list(&tree.root, "stories") {
        objectives(story, &mut diagnostics);
        shown::check(&tree.root, story, &mut diagnostics);
    }
    diagnostics
}

fn list<'a>(node: &'a Node, key: &str) -> &'a [Node] {
    node.get(key).and_then(Node::items).unwrap_or_default()
}

fn text<'a>(node: &'a Node, key: &str) -> Option<&'a str> {
    node.get(key)
        .and_then(Node::scalar)
        .map(|scalar| scalar.value.as_str())
}

fn scalar(node: &Node) -> Option<&str> {
    node.scalar().map(|scalar| scalar.value.as_str())
}

/// The words of a list for a message: `a`, `a` and `b`, `a`, `b` and `c`.
fn words(names: &[&str]) -> String {
    let quoted: Vec<String> = names.iter().map(|name| format!("`{name}`")).collect();
    match quoted.as_slice() {
        [] => String::new(),
        [one] => one.clone(),
        [rest @ .., last] => format!("{} and {last}", rest.join(", ")),
    }
}

// ------------------------------------------------------------------- objectives

fn covers(scene: &Node) -> Vec<&str> {
    list(scene, "covers").iter().filter_map(scalar).collect()
}

fn objectives(story: &Node, diagnostics: &mut Vec<Diagnostic>) {
    let stated = list(story, "objectives");
    if stated.is_empty() {
        return;
    }
    let scenes = list(story, "scenes");
    for scene in scenes {
        if covers(scene).is_empty()
            && let (Some(id), Some(span)) = (text(scene, "id"), scene.get("id").map(|n| n.span))
        {
            diagnostics.push(Diagnostic::new(
                "LCL-D003",
                Severity::Info,
                span,
                format!(
                    "The scene `{id}` covers no objective. Name the objective it serves in `covers`, or ask whether the story needs it."
                ),
            ));
        }
    }
    // The objectives covered on every path from the first scene to the start of each scene.
    let all: BTreeSet<&str> = stated.iter().filter_map(|o| text(o, "id")).collect();
    let entry = walk(
        scenes,
        None,
        Some(BTreeSet::new()),
        &Some(BTreeSet::new()),
        |at, start: &Option<BTreeSet<&str>>| {
            start.as_ref().map(|met| {
                let mut met = met.clone();
                met.extend(covers(&scenes[at]));
                met
            })
        },
        |a, b| meet(a.as_ref(), b.as_ref()),
    );
    // What a viewer has met at each end of the story.
    let mut missed: BTreeSet<&str> = BTreeSet::new();
    for (at, scene) in scenes.iter().enumerate() {
        if !successors(scenes, at).is_empty() {
            continue;
        }
        if let Some(met) = &entry[at] {
            let mut met = met.clone();
            met.extend(covers(scene));
            missed.extend(all.difference(&met));
        }
    }
    for objective in stated {
        let (Some(id), Some(span)) = (text(objective, "id"), objective.get("id").map(|n| n.span))
        else {
            continue;
        };
        let covering: Vec<&str> = scenes
            .iter()
            .filter(|scene| covers(scene).contains(&id))
            .filter_map(|scene| text(scene, "id"))
            .collect();
        if covering.is_empty() {
            diagnostics.push(Diagnostic::new(
                "LCL-D001",
                Severity::Warning,
                span,
                format!(
                    "No scene covers the objective `{id}`. Add it to the `covers` of the scene that teaches it, or remove the objective."
                ),
            ));
        } else if missed.contains(id) {
            let (only, verb) = if covering.len() == 1 {
                ("the scene", "covers")
            } else {
                ("the scenes", "cover")
            };
            diagnostics.push(Diagnostic::new(
                "LCL-D002",
                Severity::Info,
                span,
                format!(
                    "A viewer can finish the story without meeting the objective `{id}`: only {only} {} {verb} it, on a path not every viewer takes. Cover it on every path if every viewer needs it.",
                    words(&covering)
                ),
            ));
        }
    }
}

/// Two paths meet: what holds on both. A scene no path has reached yet holds everything.
fn meet<T: Ord + Clone>(a: Option<&BTreeSet<T>>, b: Option<&BTreeSet<T>>) -> Option<BTreeSet<T>> {
    match (a, b) {
        (None, other) | (other, None) => other.cloned(),
        (Some(a), Some(b)) => Some(a.intersection(b).cloned().collect()),
    }
}
