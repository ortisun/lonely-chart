//! The written form of a plan: JSON, as decision record 10 decides.

use schemars::JsonSchema;
use serde::Serialize;

use super::{Asset, Document, Evidence, Image, Model, Plan, Repository, Story, View};

/// The version of the form of a written plan, in its field `plan`.
///
/// It is `0` while the form may still change, and becomes `1` when the first golden
/// presentation plays from it; after that, a change to the form raises it and comes with a
/// migration of stored plans (decision record 10).
pub const PLAN_VERSION: u32 = 0;

/// A plan as it is written: its version, then its views and its stories.
#[derive(Serialize, JsonSchema)]
#[schemars(
    title = "Plan",
    description = "The compiled plan of a Lonely Chart Language document: the scene description and the execution plan."
)]
struct Written<'a> {
    /// The version of the form of the plan.
    plan: u32,
    /// What the document is.
    document: &'a Document,
    /// The repositories the evidence points into, in the order written.
    repositories: &'a [Repository],
    /// The records of evidence that entities and relations cite, in the order written.
    evidence: &'a [Evidence],
    /// The entities, relations and components that the views show.
    model: &'a Model,
    /// The views of the document, in the order written.
    views: &'a [View],
    /// The stories of the document, in the order written.
    stories: &'a [Story],
    /// The drawings of the asset sets that appearances place, each once; absent when none
    /// does (decision record 35).
    #[serde(default, skip_serializing_if = "<[Asset]>::is_empty")]
    assets: &'a [Asset],
    /// The images the hooks show, each once, by path: what each is, never its bytes; absent
    /// when none does (design 30, decision 18).
    #[serde(default, skip_serializing_if = "<[Image]>::is_empty")]
    images: &'a [Image],
}

impl Plan {
    /// The plan as JSON, indented by two spaces and ended by a line feed.
    ///
    /// The same plan always gives the same bytes: keys come in the order of the types, and
    /// properties in the order written.
    ///
    /// # Panics
    ///
    /// Never: a plan holds only text keys and finite numbers, which JSON always takes.
    ///
    /// ```
    /// let source = "lcl: 1.0\ndocument:\n  id: x\n  title: y\nmodel:\n  entities:\n    - id: pod\nviews:\n  - id: v\n    kind: canvas\n    appearances:\n      - {entity: pod, at: [100, 80]}\nstories:\n  - id: main\n    scenes:\n      - id: one\n        view: v\n        actions:\n          - reveal: pod\n";
    /// let json = lcl::compile(source).plan.expect("no error").to_json();
    /// assert!(json.starts_with("{\n  \"plan\": 0,\n  \"document\": {\n    \"id\": \"x\","));
    /// assert!(json.contains("\"at\": [\n              100,\n              80\n            ]"));
    /// assert!(json.contains("\"easing\": \"ease-out\",\n              \"action\": \"reveal\""));
    /// ```
    #[must_use]
    pub fn to_json(&self) -> String {
        let written = Written {
            plan: PLAN_VERSION,
            document: &self.document,
            repositories: &self.repositories,
            evidence: &self.evidence,
            model: &self.model,
            views: &self.views,
            stories: &self.stories,
            assets: &self.assets,
            images: &self.images,
        };
        let mut json =
            serde_json::to_string_pretty(&written).expect("a plan has only strings as keys");
        json.push('\n');
        json
    }
}

/// The JSON Schema of a written plan, generated from the Rust types, indented by two spaces
/// and ended by a line feed.
///
/// The repository keeps it in `packages/contracts/plan.schema.json`, and a test fails when
/// the two differ, so that a change to the form is seen in review.
///
/// # Panics
///
/// Never: a generated schema is plain JSON.
///
/// ```
/// let schema = lcl::lowering::plan_schema();
/// assert!(schema.contains("\"title\": \"Plan\""));
/// ```
#[must_use]
pub fn plan_schema() -> String {
    let schema = schemars::schema_for!(Written<'static>);
    let mut json = serde_json::to_string_pretty(&schema).expect("a schema is plain JSON");
    json.push('\n');
    json
}
