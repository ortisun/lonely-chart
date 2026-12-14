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
    /// Its text as the value of a transaction writes it, which a copy pastes: the text
    /// between `start` and `end` in a document of YAML, and the same part on one line of
    /// YAML in a document of XML.
    pub text: Option<String>,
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

/// The answer of [`asset_sets`]: every official asset set, for the drawer of a studio.
#[derive(Serialize, JsonSchema)]
pub struct AssetSets {
    /// The sets, in the order the compiler holds them.
    pub sets: Vec<OfferedSet>,
}

/// An asset set as a drawer offers it.
#[derive(Serialize, JsonSchema)]
pub struct OfferedSet {
    /// Its name, as an import writes it, such as `lonely-chart/shapes`.
    pub name: String,
    /// The version the compiler holds, which a new import asks for.
    pub version: String,
    /// The alias its assets are written after: the one the document imports it under, otherwise
    /// the part of the name after the last `/`.
    pub alias: String,
    /// True when the document already imports it, so placing an asset adds no import.
    pub imported: bool,
    /// True when the compiler has its drawings. A page gives them with [`crate::provide_set`]
    /// when a document imports the set or a drawer opens; until then `assets` is empty
    /// (decision record 42).
    pub loaded: bool,
    /// Its assets, in the order of its manifest; none while the set is not loaded.
    pub assets: Vec<OfferedAsset>,
}

/// An asset as a drawer offers it: what it shows, its license, and its drawing as paths.
#[derive(Serialize, JsonSchema)]
pub struct OfferedAsset {
    /// Its identifier in the set; a document writes `<alias>.<id>`.
    pub id: String,
    /// What it shows, in words.
    pub title: String,
    /// The words a search finds it by.
    pub tags: Vec<String>,
    /// Its SPDX license.
    pub license: String,
    /// The text a story that shows it must show, or `null`.
    pub attribution: Option<String>,
    /// For the mark of a product, its owner and the color a drawer draws it in, or `null`
    /// for a drawing in the theme's color.
    #[schemars(with = "Option<OfferedMark>")]
    pub mark: Option<lcl::assets::Mark>,
    /// For a badge, the name it shows and its color, or `null` for a drawing.
    #[schemars(with = "Option<OfferedBadge>")]
    pub badge: Option<lcl::assets::Badge>,
    /// Its drawing, the same as a plan carries; a badge's holds only its frame.
    #[schemars(with = "OfferedDrawing")]
    pub drawing: lcl::assets::Drawing,
}

/// The form of [`lcl::assets::Drawing`] in the answers of the compiler, under a name of its own
/// so that the TypeScript types of the plan and of the answers, exported together, do not
/// both declare `Drawing`. A test compares the two forms.
#[derive(JsonSchema)]
#[allow(dead_code)]
pub struct OfferedDrawing {
    /// The `viewBox` of its file: x, y, width, height.
    pub view_box: [f64; 4],
    /// The width of its strokes in the file.
    pub stroke_width: f64,
    /// Its paths, in the order of the file.
    pub paths: Vec<OfferedPath>,
}

/// The form of [`lcl::assets::Mark`] in the answers of the compiler, under a name of its own
/// for the reason [`OfferedDrawing`] gives.
#[derive(JsonSchema)]
#[allow(dead_code)]
pub struct OfferedMark {
    /// The company or foundation that owns the mark, when its set records it.
    pub owner: Option<String>,
    /// The color the mark is drawn in: `#` and six uppercase hexadecimal digits.
    pub color: String,
    /// The address of the owner's rules for the mark, when it publishes them.
    pub guidelines: Option<String>,
}

/// The form of [`lcl::assets::Badge`] in the answers of the compiler, under a name of its own
/// for the reason [`OfferedDrawing`] gives.
#[derive(JsonSchema)]
#[allow(dead_code)]
pub struct OfferedBadge {
    /// The name the badge shows.
    pub name: String,
    /// The product's brand color, `#` and six uppercase hexadecimal digits, or absent for a
    /// badge drawn in the theme's colors.
    pub color: Option<String>,
}

/// The form of [`lcl::assets::AssetPath`] in the answers of the compiler.
#[derive(JsonSchema)]
#[allow(dead_code)]
pub struct OfferedPath {
    /// Path data of the absolute commands `M`, `L`, `C` and `Z` only.
    pub d: String,
    /// True when the path is filled with the color of the drawing.
    pub filled: bool,
    /// True when the path is stroked with the color of the drawing.
    pub stroked: bool,
    /// The color it is filled with, in a drawing that keeps its colors (decision record 46).
    pub fill: Option<String>,
    /// The color it is stroked with, in a drawing that keeps its colors.
    pub stroke: Option<String>,
    /// The opacity of its fill, when less than 1.
    pub fill_opacity: Option<f64>,
    /// The opacity of its stroke, when less than 1.
    pub stroke_opacity: Option<f64>,
    /// The width of its stroke in the units of the `viewBox`, in a drawing that keeps its colors.
    pub stroke_width: Option<f64>,
    /// True when it is filled by the rule `evenodd`.
    pub even_odd: Option<bool>,
}

/// Every official asset set, as JSON [`AssetSets`], with what the document `source` imports:
/// each set's alias and whether it is imported. The drawer of a studio reads it to show the
/// drawings and to write an asset under the alias the document already uses.
///
/// # Panics
///
/// Never in practice: the answer is always written as JSON.
///
/// ```
/// let source = "lcl: 1.0\nimports:\n  - {assets: lonely-chart/shapes, version: 0.1.0, as: forms}\n";
/// let answer: serde_json::Value = serde_json::from_str(&lcl_wasm::asset_sets(source))?;
/// let shapes = answer["sets"].as_array().unwrap().iter().find(|set| set["name"] == "lonely-chart/shapes").unwrap();
/// assert_eq!(shapes["alias"], "forms");
/// assert_eq!(shapes["imported"], true);
/// assert_eq!(shapes["assets"][0]["id"], "rectangle");
/// assert!(shapes["assets"][0]["drawing"]["paths"][0]["d"].as_str().unwrap().starts_with('M'));
/// # Ok::<(), serde_json::Error>(())
/// ```
#[must_use]
pub fn asset_sets(source: &str) -> String {
    let imported = lcl::assets::imported(source);
    let sets = lcl::assets::OFFICIAL
        .iter()
        .map(|set| {
            let import = imported.iter().find(|each| each.name == set.name);
            OfferedSet {
                name: set.name.to_owned(),
                version: set.version(),
                alias: import.map_or_else(
                    || set.name.rsplit('/').next().unwrap_or(set.name).to_owned(),
                    |import| import.alias.clone(),
                ),
                imported: import.is_some(),
                loaded: set.is_loaded(),
                assets: set
                    .assets()
                    .iter()
                    .map(|asset| OfferedAsset {
                        id: asset.id.clone(),
                        title: asset.title.clone(),
                        tags: asset.tags.clone(),
                        license: asset.license.clone(),
                        attribution: asset.attribution.clone(),
                        mark: asset.mark.clone(),
                        badge: asset.badge.clone(),
                        drawing: asset.drawing.clone(),
                    })
                    .collect(),
            }
        })
        .collect();
    serde_json::to_string(&AssetSets { sets }).expect("the answer is plain JSON")
}

/// The answer of [`asset_imports`]: what the document imports of each official set, without
/// the drawings, so a drawer that keeps the sets learns after each edit which are imported.
#[derive(Serialize, JsonSchema)]
pub struct AssetImports {
    /// The sets, in the order of [`AssetSets`].
    pub sets: Vec<SetImport>,
}

/// What a document imports of one official set.
#[derive(Serialize, JsonSchema)]
pub struct SetImport {
    /// Its name, such as `lonely-chart/shapes`.
    pub name: String,
    /// The alias its assets are written after, as in [`OfferedSet`].
    pub alias: String,
    /// True when the document imports it.
    pub imported: bool,
}

/// What the document `source` imports of each official set, as JSON [`AssetImports`]: the
/// alias and the import of [`asset_sets`] without the assets, a few hundred bytes where the
/// sets with their drawings are megabytes.
///
/// # Panics
///
/// Never in practice: the answer is always written as JSON.
///
/// ```
/// let source = "lcl: 1.0\nimports:\n  - {assets: lonely-chart/shapes, version: 0.1.0, as: forms}\n";
/// let answer: serde_json::Value = serde_json::from_str(&lcl_wasm::asset_imports(source))?;
/// let shapes = answer["sets"].as_array().unwrap().iter().find(|set| set["name"] == "lonely-chart/shapes").unwrap();
/// assert_eq!(shapes["alias"], "forms");
/// assert_eq!(shapes["imported"], true);
/// assert!(shapes.get("assets").is_none());
/// # Ok::<(), serde_json::Error>(())
/// ```
#[must_use]
pub fn asset_imports(source: &str) -> String {
    let imported = lcl::assets::imported(source);
    let sets = lcl::assets::OFFICIAL
        .iter()
        .map(|set| {
            let import = imported.iter().find(|each| each.name == set.name);
            SetImport {
                name: set.name.to_owned(),
                alias: import.map_or_else(
                    || set.name.rsplit('/').next().unwrap_or(set.name).to_owned(),
                    |import| import.alias.clone(),
                ),
                imported: import.is_some(),
            }
        })
        .collect();
    serde_json::to_string(&AssetImports { sets }).expect("the answer is plain JSON")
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
                text: self.session.text_of(path),
            },
            None => Located {
                start: None,
                end: None,
                text: None,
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

    /// Compile the open document again, as it is, for a set given to the compiler since the
    /// last transaction: the document that waited for the set's drawings (`LCL-R063`) gets its
    /// plan. Gives an [`ApplyAnswer`] in JSON with no splice and an empty inverse, so the
    /// history of the document does not change, and the whole plan as its patch.
    ///
    /// # Panics
    ///
    /// Never in practice: the answer is always written as JSON.
    #[must_use]
    pub fn refresh(&mut self) -> String {
        let listed: Vec<&str> = self.files.iter().map(String::as_str).collect();
        let given: Vec<(&str, &str)> = self
            .texts
            .iter()
            .map(|(p, t)| (p.as_str(), t.as_str()))
            .collect();
        let source = self.session.source().to_owned();
        self.session = Session::open(
            &source,
            Some(&Files {
                paths: &listed,
                texts: &given,
            }),
        );
        let whole = self.session.plan().cloned().map(Change::Plan);
        let answer = ApplyAnswer {
            applied: Some(Applied {
                diagnostics: report(
                    self.session.source(),
                    self.session.diagnostics(),
                    Some(self.session.tree()),
                ),
                patch: whole.as_ref().map(|whole| vec![change(whole)]),
                splices: Vec::new(),
                inverse: Transaction::new(Vec::new()),
            }),
            refused: None,
        };
        serde_json::to_string(&answer).expect("the answer is plain JSON")
    }

    /// Every official asset set, as [`asset_sets`] gives it for the open document.
    #[must_use]
    pub fn asset_sets(&self) -> String {
        asset_sets(self.session.source())
    }

    /// What the open document imports of each set, as [`asset_imports`] gives it.
    #[must_use]
    pub fn asset_imports(&self) -> String {
        asset_imports(self.session.source())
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
