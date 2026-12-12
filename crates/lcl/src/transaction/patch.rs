//! The patch for the scene: what changed in the plan, so that a player updates what it shows
//! instead of building it again.

use crate::lowering::{Document, Model, Plan, Story, View};

/// The changes from one plan to the next, each keyed by identifier. Empty when the plan did
/// not change, as after an edit of a comment.
#[derive(Clone, Debug, Default, PartialEq)]
pub struct Patch {
    /// The changes in the order of the plan: the document, the model, the views, then the
    /// stories.
    pub changes: Vec<Change>,
}

impl Patch {
    /// True when nothing in the plan changed.
    #[must_use]
    pub const fn is_empty(&self) -> bool {
        self.changes.is_empty()
    }
}

/// One change of a plan. Each replaces a whole part, found by its identifier, with the part
/// as the new plan has it. The smallest part that holds the change is sent.
#[derive(Clone, Debug, PartialEq)]
pub enum Change {
    /// The whole plan: there was none before, a view or a story was added, removed or moved,
    /// so the order of the plan changed, or one of its tables changed: the repositories, the
    /// evidence, or the drawings of the assets placed.
    Plan(Plan),
    /// The document, whose title or language changed.
    Document(Document),
    /// The model, one of whose entities, relations or components changed.
    Model(Model),
    /// A view whose kind or own properties changed, or one of whose appearances was added,
    /// removed or moved.
    View(View),
    /// An appearance whose properties changed, such as its place after a drag.
    Appearance {
        /// The view that holds it.
        view: String,
        /// The appearance as it is now. Its `name` finds it in the view.
        appearance: crate::lowering::Appearance,
    },
    /// A story whose title changed, or one of whose scenes was added, removed or moved.
    Story(Story),
    /// A scene whose steps, duration, checkpoints, next scenes or choices changed.
    Scene {
        /// The story that holds it.
        story: String,
        /// The scene as it is now. Its `id` finds it in the story.
        scene: crate::lowering::Scene,
    },
}

/// The patch that turns `before` into `after`.
///
/// ```
/// use lcl::transaction::{Change, diff};
///
/// let source = "lcl: 1.0\ndocument:\n  id: x\n  title: y\nmodel:\n  entities:\n    - id: a\nviews:\n  - id: v\n    kind: canvas\n    appearances:\n      - {entity: a, at: [10, 10]}\n";
/// let before = lcl::compile(source).plan.expect("a plan");
/// let after = lcl::compile(&source.replace("[10, 10]", "[40, 10]")).plan.expect("a plan");
/// let patch = diff(Some(&before), &after);
/// assert!(matches!(&patch.changes[..], [Change::Appearance { view, .. }] if view == "v"));
/// assert!(diff(Some(&after), &after).is_empty());
/// ```
#[must_use]
pub fn diff(before: Option<&Plan>, after: &Plan) -> Patch {
    let Some(before) = before else {
        return Patch {
            changes: vec![Change::Plan(after.clone())],
        };
    };
    let ids = |views: &[View]| views.iter().map(|view| view.id.clone()).collect::<Vec<_>>();
    let story_ids = |stories: &[Story]| {
        stories
            .iter()
            .map(|story| story.id.clone())
            .collect::<Vec<_>>()
    };
    // The tables have no smaller part to send, and change seldom: with an asset placed for
    // the first time, or a record of evidence added.
    if ids(&before.views) != ids(&after.views)
        || story_ids(&before.stories) != story_ids(&after.stories)
        || before.repositories != after.repositories
        || before.evidence != after.evidence
        || before.assets != after.assets
    {
        return Patch {
            changes: vec![Change::Plan(after.clone())],
        };
    }
    let mut changes = Vec::new();
    if before.document != after.document {
        changes.push(Change::Document(after.document.clone()));
    }
    if before.model != after.model {
        changes.push(Change::Model(after.model.clone()));
    }
    for (old, new) in before.views.iter().zip(&after.views) {
        if old == new {
            continue;
        }
        let names = |view: &View| {
            view.appearances
                .iter()
                .map(|appearance| appearance.name.clone())
                .collect::<Vec<_>>()
        };
        if old.kind != new.kind || old.properties != new.properties || names(old) != names(new) {
            changes.push(Change::View(new.clone()));
            continue;
        }
        for (was, now) in old.appearances.iter().zip(&new.appearances) {
            if was != now {
                changes.push(Change::Appearance {
                    view: new.id.clone(),
                    appearance: now.clone(),
                });
            }
        }
    }
    for (old, new) in before.stories.iter().zip(&after.stories) {
        if old == new {
            continue;
        }
        let scene_ids = |story: &Story| {
            story
                .scenes
                .iter()
                .map(|scene| scene.id.clone())
                .collect::<Vec<_>>()
        };
        if old.title != new.title || scene_ids(old) != scene_ids(new) {
            changes.push(Change::Story(new.clone()));
            continue;
        }
        for (was, now) in old.scenes.iter().zip(&new.scenes) {
            if was != now {
                changes.push(Change::Scene {
                    story: new.id.clone(),
                    scene: now.clone(),
                });
            }
        }
    }
    Patch { changes }
}
