//! The paths of a story: which scene follows which, and a walk that carries what is known at
//! the start of each scene along every path until nothing changes.
//!
//! The semantic pass carries the states of components, lowering the view a scene is entered
//! in, and the didactic pass what the viewer has been shown. Each gives the walk a value for
//! the start of the first scene, the change a scene makes, and how two paths meet.

use crate::syntax::Node;

fn text<'a>(node: &'a Node, key: &str) -> Option<&'a str> {
    node.get(key)
        .and_then(Node::scalar)
        .map(|scalar| scalar.value.as_str())
}

fn position(scenes: &[Node], id: &str) -> Option<usize> {
    scenes
        .iter()
        .position(|scene| text(scene, "id") == Some(id))
}

/// The scenes that can follow the scene at `at`: the one its `next` names, otherwise those
/// its choices name, otherwise the scene written after it.
pub(crate) fn successors(scenes: &[Node], at: usize) -> Vec<usize> {
    let scene = &scenes[at];
    if let Some(next) = text(scene, "next") {
        return position(scenes, next).into_iter().collect();
    }
    let choices = scene
        .get("choices")
        .and_then(Node::items)
        .unwrap_or_default();
    if !choices.is_empty() {
        return choices
            .iter()
            .filter_map(|choice| text(choice, "scene").and_then(|id| position(scenes, id)))
            .collect();
    }
    if at + 1 < scenes.len() {
        vec![at + 1]
    } else {
        Vec::new()
    }
}

/// What holds at the start of each scene, over every path from the first scene.
///
/// `unreached` is the value of a scene no path has reached yet, and `first` the value at the
/// start of the first scene. `through` gives the value at the end of a scene from the value at
/// its start. `meet` joins the values of two paths into one scene, and must reach a fixed
/// point. A scene that starts `from-checkpoint` starts from the end of the scene of that
/// name, and from `lost` when no scene has that name.
pub(crate) fn walk<S: Clone + PartialEq>(
    scenes: &[Node],
    unreached: S,
    first: S,
    lost: &S,
    mut through: impl FnMut(usize, &S) -> S,
    meet: impl Fn(&S, &S) -> S,
) -> Vec<S> {
    let mut entry = vec![unreached; scenes.len()];
    if scenes.is_empty() {
        return entry;
    }
    entry[0] = first;
    let mut changed = true;
    while changed {
        changed = false;
        for at in 0..scenes.len() {
            let exit = through(at, &entry[at]);
            for next in successors(scenes, at) {
                let incoming = match text(&scenes[next], "from-checkpoint") {
                    Some(from) => position(scenes, from)
                        .map_or_else(|| lost.clone(), |from| through(from, &entry[from])),
                    None => exit.clone(),
                };
                let merged = meet(&entry[next], &incoming);
                if merged != entry[next] {
                    entry[next] = merged;
                    changed = true;
                }
            }
        }
    }
    entry
}
