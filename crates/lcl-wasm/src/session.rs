//! A document kept open for a studio: [`Editing`] holds an [`lcl::transaction::Session`] and
//! answers in JSON, with offsets in units of UTF-16, as a JavaScript string counts.

use lcl::lowering;
use lcl::transaction::{Change, Operation, Options, Session, Transaction};
use schemars::JsonSchema;
use serde::{Deserialize, Serialize};

use crate::{Files, Place, report};

/// A transaction as a studio sends it to [`Editing::apply`]. Every offset of a `splice` is
/// counted in units of UTF-16.
#[derive(Deserialize, JsonSchema)]
#[serde(rename_all = "camelCase")]
pub struct TransactionInput {
    /// The operations, in the order they apply.
    pub operations: Vec<Operation>,
    /// Accept a text that does not parse when every operation is a splice, as a code editor
    /// needs while its author types (design 10, decision 6). Refused when absent.
    #[serde(default, skip_serializing_if = "std::ops::Not::not")]
    pub accept_unparsed: bool,
}

/// The answer of [`Editing::apply`]: exactly one of its two fields is given.
#[derive(Serialize, JsonSchema)]
pub struct ApplyAnswer<'a> {
    /// The transaction was applied.
    pub applied: Option<Applied<'a>>,
    /// The transaction was refused, and the document is unchanged.
    pub refused: Option<Refused>,
}

/// A transaction that was applied.
#[derive(Serialize, JsonSchema)]
pub struct Applied<'a> {
    /// The splices it made, in the order they apply, each on the text the one before left:
    /// a copy of the text that replays them stays equal to the document.
    pub splices: Vec<Operation>,
    /// The transaction that undoes it, to send back for an undo.
    pub inverse: Transaction,
    /// The diagnostics of the document as it is now.
    pub diagnostics: Vec<crate::Reported>,
    /// What changed in the plan since the last plan that compiled, or `null` when the
    /// document has an error and the canvas keeps the last plan.
    pub patch: Option<Vec<PatchChange<'a>>>,
}

/// A transaction that was refused.
#[derive(Serialize, JsonSchema)]
pub struct Refused {
    /// The position of the operation refused, counted from 1, or 0 for the result as a whole.
    pub operation: usize,
    /// What went wrong and what to do, in words for a person.
    pub message: String,
    /// The messages of the errors of the parse, when the result could not be read.
    pub problems: Vec<String>,
}

/// One change of a patch, which replaces a whole part of the plan found by its identifier.
/// Each part has the form `plan.schema.json` gives it.
#[derive(Serialize, JsonSchema)]
#[serde(tag = "change", rename_all = "lowercase")]
pub enum PatchChange<'a> {
    /// The whole plan, with its version.
    Plan {
        /// The plan.
        #[schemars(with = "serde_json::Map<String, serde_json::Value>")]
        plan: WholePlan<'a>,
    },
    /// The document's own part.
    Document {
        /// The document.
        #[schemars(with = "serde_json::Map<String, serde_json::Value>")]
        document: &'a lowering::Document,
    },
    /// The model.
    Model {
        /// The model.
        #[schemars(with = "serde_json::Map<String, serde_json::Value>")]
        model: &'a lowering::Model,
    },
    /// A view, found by its `id`.
    View {
        /// The view.
        #[schemars(with = "serde_json::Map<String, serde_json::Value>")]
        view: &'a lowering::View,
    },
    /// An appearance of a view, found by its `name`.
    Appearance {
        /// The view that holds it.
        view: &'a str,
        /// The appearance.
        #[schemars(with = "serde_json::Map<String, serde_json::Value>")]
        appearance: &'a lowering::Appearance,
    },
    /// A story, found by its `id`.
    Story {
        /// The story.
        #[schemars(with = "serde_json::Map<String, serde_json::Value>")]
        story: &'a lowering::Story,
    },
    /// A scene of a story, found by its `id`.
    Scene {
        /// The story that holds it.
        story: &'a str,
        /// The scene.
        #[schemars(with = "serde_json::Map<String, serde_json::Value>")]
        scene: &'a lowering::Scene,
    },
}

/// A whole plan in a patch, written as `lonely-chart build` writes it, every table included.
#[derive(Serialize)]
pub struct WholePlan<'a> {
    plan: u32,
    document: &'a lowering::Document,
    repositories: &'a [lowering::Repository],
    evidence: &'a [lowering::Evidence],
    model: &'a lowering::Model,
    views: &'a [lowering::View],
    stories: &'a [lowering::Story],
    #[serde(skip_serializing_if = "<[lowering::Asset]>::is_empty")]
    assets: &'a [lowering::Asset],
}

/// The answer of [`Editing::locate`]: where a path is written, or `null` fields when it
/// names nothing.
#[derive(Serialize, JsonSchema)]
pub struct Located {
    /// Where the key or the item starts.
    pub start: Option<Place>,
    /// Where it ends.
    pub end: Option<Place>,
}

/// The answer of [`Editing::path_at`].
#[derive(Serialize, JsonSchema)]
pub struct PathAt {
    /// The path of the innermost key or item that holds the place, or `null`.
    pub path: Option<String>,
}

/// The answer of [`Editing::describe`].
#[derive(Serialize, JsonSchema)]
pub struct Described {
    /// What the part may hold, or `null` when the path names no part.
    pub description: Option<lcl::schema::Description>,
}

/// A document open in a studio, with the files of its folder.
///
/// ```
/// let source = "lcl: 1.0\ndocument:\n  id: x\n  title: Old\n";
/// let (mut editing, opened) = lcl_wasm::Editing::open(source, &[]);
/// assert!(opened.contains("\"title\": \"Old\""));
/// let answer: serde_json::Value = serde_json::from_str(&editing.apply(
///     r#"{"operations": [{"op": "set", "path": "document/title", "value": {"text": "New"}}]}"#,
/// ))?;
/// assert_eq!(answer["applied"]["splices"][0], serde_json::json!({"op": "splice", "start": 36, "end": 39, "text": "New"}));
/// assert_eq!(answer["applied"]["patch"][0]["change"], "document");
/// assert_eq!(editing.source(), "lcl: 1.0\ndocument:\n  id: x\n  title: New\n");
/// let undo = serde_json::json!({"operations": answer["applied"]["inverse"]["operations"]});
/// editing.apply(&undo.to_string());
/// assert_eq!(editing.source(), source);
/// # Ok::<(), serde_json::Error>(())
/// ```
pub struct Editing {
    session: Session,
    files: Vec<String>,
    texts: Vec<(String, String)>,
}

impl Editing {
    /// Open a document with the paths of the files of its folder. Gives the session and the
    /// answer of [`crate::compile()`] for the document.
    #[must_use]
    pub fn open(source: &str, files: &[&str]) -> (Self, String) {
        Self::open_with(source, files, &[])
    }

    /// Open a document as [`Editing::open`] does, with the texts of some of its files, as
    /// [`crate::compile_with()`] takes them. Every transaction reads the same texts.
    ///
    /// ```
    /// let source = "lcl: 1.0\ndocument:\n  id: x\n  title: y\nviews:\n  - id: flow\n    kind: mermaid\n    source: flow.mmd\n";
    /// let (_, opened) = lcl_wasm::Editing::open_with(source, &["flow.mmd"], &[("flow.mmd", "flowchart LR\n  a --> b\n")]);
    /// assert!(opened.starts_with("{\"diagnostics\":[],"));
    /// ```
    #[must_use]
    pub fn open_with(source: &str, files: &[&str], texts: &[(&str, &str)]) -> (Self, String) {
        let files: Vec<String> = files.iter().map(|&file| file.to_owned()).collect();
        let texts: Vec<(String, String)> = texts
            .iter()
            .map(|&(path, text)| (path.to_owned(), text.to_owned()))
            .collect();
        let listed: Vec<&str> = files.iter().map(String::as_str).collect();
        let given: Vec<(&str, &str)> = texts
            .iter()
            .map(|(p, t)| (p.as_str(), t.as_str()))
            .collect();
        let session = Session::open(
            source,
            Some(&Files {
                paths: &listed,
                texts: &given,
            }),
        );
        let answer = crate::compile_with(source, &listed, &given);
        (
            Self {
                session,
                files,
                texts,
            },
            answer,
        )
    }

    /// The text of the document as it is now.
    #[must_use]
    pub fn source(&self) -> &str {
        self.session.source()
    }

    /// Apply a transaction, a [`TransactionInput`] in JSON. Gives an [`ApplyAnswer`] in JSON.
    ///
    /// # Panics
    ///
    /// Never in practice: the answer is always written as JSON.
    #[must_use]
    pub fn apply(&mut self, input: &str) -> String {
        let input = match serde_json::from_str::<TransactionInput>(input) {
            Ok(input) => input,
            Err(error) => {
                return refused(Refused {
                    operation: 0,
                    message: format!("The transaction is not in the form a studio sends: {error}."),
                    problems: Vec::new(),
                });
            }
        };
        let options = Options {
            accept_unparsed: input.accept_unparsed,
            utf16: true,
        };
        let listed: Vec<&str> = self.files.iter().map(String::as_str).collect();
        let given: Vec<(&str, &str)> = self
            .texts
            .iter()
            .map(|(p, t)| (p.as_str(), t.as_str()))
            .collect();
        let transaction = Transaction::new(input.operations);
        let applied = match self.session.apply(
            &transaction,
            options,
            Some(&Files {
                paths: &listed,
                texts: &given,
            }),
        ) {
            Ok(applied) => applied,
            Err(refusal) => {
                return refused(Refused {
                    operation: refusal.operation,
                    message: refusal.message,
                    problems: refusal
                        .diagnostics
                        .into_iter()
                        .map(|diagnostic| diagnostic.message)
                        .collect(),
                });
            }
        };
        let answer = ApplyAnswer {
            applied: Some(Applied {
                diagnostics: report(
                    self.session.source(),
                    &applied.diagnostics,
                    Some(self.session.tree()),
                ),
                patch: applied
                    .patch
                    .as_ref()
                    .map(|patch| patch.changes.iter().map(change).collect()),
                splices: applied.splices.clone(),
                inverse: applied.inverse.clone(),
            }),
            refused: None,
        };
        serde_json::to_string(&answer).expect("the answer is plain JSON")
    }

    /// Where a path is written, as a [`Located`] in JSON.
    ///
    /// # Panics
    ///
    /// Never in practice: the answer is always written as JSON.
    #[must_use]
    pub fn locate(&self, path: &str) -> String {
        let source = self.session.source();
        let located = match self.session.locate(path) {
            Some(span) => Located {
                start: Some(crate::place_of(source, span.start)),
                end: Some(crate::place_of(source, span.end)),
            },
            None => Located {
                start: None,
                end: None,
            },
        };
        serde_json::to_string(&located).expect("the answer is plain JSON")
    }

    /// What the part at `path` may hold, as a [`Described`] in JSON: its keys, their types,
    /// which are basic and their values, for the inspector.
    ///
    /// ```
    /// let source = "lcl: 1.0\ndocument:\n  id: x\n  title: Old\n";
    /// let (editing, _) = lcl_wasm::Editing::open(source, &[]);
    /// assert!(editing.describe("document").contains("\"value\":\"Old\""));
    /// assert_eq!(editing.describe("document/title"), "{\"description\":null}");
    /// ```
    ///
    /// # Panics
    ///
    /// Never in practice: the answer is always written as JSON.
    #[must_use]
    pub fn describe(&self, path: &str) -> String {
        serde_json::to_string(&Described {
            description: self.session.describe(path),
        })
        .expect("the answer is plain JSON")
    }

    /// The path that holds the place at `index`, counted in units of UTF-16, as a [`PathAt`]
    /// in JSON.
    ///
    /// # Panics
    ///
    /// Never in practice: the answer is always written as JSON.
    #[must_use]
    pub fn path_at(&self, index: usize) -> String {
        let source = self.session.source();
        let path = lcl::transaction::byte_of_unit(source, index)
            .and_then(|byte| self.session.path_at(byte));
        serde_json::to_string(&PathAt { path }).expect("the answer is plain JSON")
    }
}

fn refused(refused: Refused) -> String {
    let answer = ApplyAnswer {
        applied: None,
        refused: Some(refused),
    };
    serde_json::to_string(&answer).expect("the answer is plain JSON")
}

fn change(change: &Change) -> PatchChange<'_> {
    match change {
        Change::Plan(plan) => PatchChange::Plan {
            plan: WholePlan {
                plan: lowering::PLAN_VERSION,
                document: &plan.document,
                repositories: &plan.repositories,
                evidence: &plan.evidence,
                model: &plan.model,
                views: &plan.views,
                stories: &plan.stories,
                assets: &plan.assets,
            },
        },
        Change::Document(document) => PatchChange::Document { document },
        Change::Model(model) => PatchChange::Model { model },
        Change::View(view) => PatchChange::View { view },
        Change::Appearance { view, appearance } => PatchChange::Appearance {
            view: view.as_str(),
            appearance,
        },
        Change::Story(story) => PatchChange::Story { story },
        Change::Scene { story, scene } => PatchChange::Scene {
            story: story.as_str(),
            scene,
        },
    }
}
