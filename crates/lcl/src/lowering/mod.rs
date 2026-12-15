//! The lowering pass: a checked document becomes the scene description and the execution
//! plan that the player runs (codes `LCL-L...`).
//!
//! The scene description is the views and their appearances, each named the way a
//! reference names it. The execution plan is, for each story, its scenes in order: the view
//! a scene starts in, its actions placed on a timeline in milliseconds, its checkpoints and
//! the scenes it leads to. A morph between two views matches the appearances of the
//! entities both views show; when they share none, it lowers to a crossfade with the
//! informational diagnostic `LCL-L001`.
//!
//! The plan crosses a boundary, to a file or to the player, as JSON
//! ([`Plan::to_json`]), in the form of decision record 10: a field `plan` with the version
//! of the form ([`PLAN_VERSION`]), times in milliseconds, angles in degrees, and every
//! default written in. [`plan_schema`] gives its JSON Schema, generated from these types.
//!
//! ```
//! use lcl::lowering::{Action, Effect};
//!
//! let source = "lcl: 1.0\ndocument:\n  id: x\n  title: y\nmodel:\n  entities:\n    - id: pod\nviews:\n  - id: before\n    kind: canvas\n    appearances:\n      - entity: pod\n  - id: after\n    kind: canvas\n    appearances:\n      - entity: pod\nstories:\n  - id: main\n    scenes:\n      - id: one\n        view: before\n        actions:\n          - reveal: pod\n          - transition: {to: after, effect: morph, duration: 1.2s}\n";
//! let compilation = lcl::compile(source);
//! let plan = compilation.plan.expect("a document with no error has a plan");
//! let scene = &plan.stories[0].scenes[0];
//! assert_eq!(scene.duration_ms, 1_700); // 500 ms for the reveal, then 1.2 s
//! let Action::Transition { effect, matched, .. } = &scene.steps[1].action else { panic!() };
//! assert_eq!((*effect, matched.as_slice()), (Effect::Morph, ["pod".to_owned()].as_slice()));
//! ```

use std::collections::{BTreeMap, BTreeSet};

use schemars::JsonSchema;
use serde::{Serialize, Serializer};

use crate::diagnostic::{Diagnostic, Severity};
use crate::mermaid::Sources;
use crate::schema::definition::{ObjectSchema, Type, view_schema};
use crate::schema::short_field;
use crate::story::{successors, walk};
use crate::syntax::{Node, NodeKind, SyntaxTree};

/// The duration of an action that does not write one, in milliseconds.
///
/// Explanatory motion in a story is timed by its author; this is the time of an action
/// whose author did not time it.
pub const DEFAULT_DURATION_MS: u32 = 500;

/// The time of an `open` or a `close` of a callout whose author did not time it (design 30,
/// decision 13): long enough to see the callout grow out of its region.
pub const CALLOUT_DURATION_MS: u32 = 800;

/// The time of a dive or a rise whose author did not time it (design 30, decision 13): the
/// camera crosses a level of the drawing.
pub const DIVE_DURATION_MS: u32 = 1200;

mod json;

pub use json::{PLAN_VERSION, plan_schema};

mod diagram;
mod hooks;

pub use hooks::GAP as CALLOUT_GAP;

/// What the compiler gives the player: the document, its model, the scene description and
/// the execution plan.
#[derive(Clone, Debug, Default, PartialEq, Serialize, JsonSchema)]
pub struct Plan {
    /// What the document is.
    pub document: Document,
    /// The repositories the evidence points into, in the order written (decision record 32).
    pub repositories: Vec<Repository>,
    /// The records of evidence, in the order written, which entities and relations cite.
    pub evidence: Vec<Evidence>,
    /// The things the views show: entities, relations and the components entities use.
    pub model: Model,
    /// The views of the document, in the order written.
    pub views: Vec<View>,
    /// The stories of the document, in the order written.
    pub stories: Vec<Story>,
    /// The drawings of the asset sets that appearances place, each once, in the order of
    /// their first appearance (decision record 35).
    pub assets: Vec<Asset>,
    /// The images the hooks show, each once, by path: what each is, never its bytes, which
    /// travel beside the plan (design 30, decision 18).
    pub images: Vec<Image>,
}

/// An image a hook shows: its path in the package, its type and its size in pixels, read
/// from its header by the compiler (design 30, decision 17).
#[derive(Clone, Debug, PartialEq, Eq, Serialize, JsonSchema)]
pub struct Image {
    /// The path of the file, relative to the document's folder, as the hook writes it.
    pub path: String,
    /// Its type: `image/png`, `image/jpeg` or `image/webp`.
    #[serde(rename = "type")]
    pub kind: String,
    /// Its width, in pixels.
    pub width: u32,
    /// Its height, in pixels.
    pub height: u32,
}

/// The drawing of an asset that an appearance places with `asset` (decision record 35): its
/// name as the document writes it, where it comes from, and its paths, which the renderer
/// fits into the box of the appearance.
#[derive(Clone, Debug, PartialEq, Serialize, JsonSchema)]
pub struct Asset {
    /// The name the appearances write, `alias.identifier`, such as `infrastructure.server`.
    pub id: String,
    /// The asset set it comes from, such as `lonely-chart/infrastructure`.
    pub set: String,
    /// The version of the set the compiler holds.
    pub version: String,
    /// What it shows, which the outline and a screen reader read.
    pub title: String,
    /// Its license, as an SPDX identifier.
    pub license: String,
    /// The text a story that shows it must show, for an asset under CC BY 4.0.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub attribution: Option<String>,
    /// For the mark of a product, its owner and the color the player draws it in, never the
    /// theme's (decision record 38); absent for a drawing in the theme's color.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub mark: Option<crate::assets::Mark>,
    /// For a badge, the name it shows and its color, drawn by the renderer in the frame of
    /// the drawing, which has no paths (decision record 41); absent for a drawing.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub badge: Option<crate::assets::Badge>,
    /// Its frame and its paths.
    pub drawing: crate::assets::Drawing,
}

/// What the document is: its identifier, its title and its language.
#[derive(Clone, Debug, Default, PartialEq, Eq, Serialize, JsonSchema)]
pub struct Document {
    /// The identifier of the document.
    pub id: String,
    /// The title of the document.
    pub title: String,
    /// The language of its text, such as `en`, when it names one.
    pub language: Option<String>,
}

/// The model of the document, which every view shows a part of.
#[derive(Clone, Debug, Default, PartialEq, Serialize, JsonSchema)]
pub struct Model {
    /// The entities, in the order written.
    pub entities: Vec<Entity>,
    /// The relations, in the order written.
    pub relations: Vec<Relation>,
    /// The components the document declares, in the order written, then the components of
    /// imported libraries that an entity uses, named `alias.identifier`, in the order of the
    /// imports.
    pub components: Vec<Component>,
    /// The signals, in the order written: the values a `set` animates and an expression
    /// reads.
    pub signals: Vec<Signal>,
}

/// A value that changes while a story plays: an input, which a `set` animates from its
/// initial value, or a derived signal, whose value is an expression of other signals.
///
/// ```
/// let source = "lcl: 1.0\ndocument: {id: x, title: y}\nmodel:\n  signals:\n    - {id: h, initial: 1, range: [0.05, 1]}\n    - {id: twice, value: =h * 2}\n";
/// let plan = lcl::compile(source).plan.expect("no error");
/// let [h, twice] = &plan.model.signals[..] else { panic!("two signals") };
/// assert_eq!((h.initial, h.range), (Some(1.0), Some([0.05, 1.0])));
/// assert_eq!(twice.value.as_ref().map(|value| value.expression.as_str()), Some("=h * 2"));
/// ```
#[derive(Clone, Debug, PartialEq, Serialize, JsonSchema)]
pub struct Signal {
    /// The identifier of the signal, which an expression reads it by.
    pub id: String,
    /// The value of an input signal before any `set`; 0 when it writes none.
    #[serde(serialize_with = "write_optional_number")]
    pub initial: Option<f64>,
    /// The lowest and the highest value it is meant to take, as a slider would offer them.
    #[serde(serialize_with = "write_optional_point")]
    pub range: Option<[f64; 2]>,
    /// The expression of a derived signal.
    pub value: Option<crate::expression::Binding>,
}

/// A thing the model describes.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, JsonSchema)]
pub struct Entity {
    /// The identifier of the entity.
    pub id: String,
    /// Its title, which the outline of a scene reads.
    pub title: Option<String>,
    /// Its description.
    pub description: Option<String>,
    /// The component it is drawn with, whose states `set-state` changes.
    pub component: Option<String>,
    /// The identifiers of the records of evidence it rests on, empty when it cites none.
    pub evidence: Vec<String>,
}

/// A relation between two entities.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, JsonSchema)]
pub struct Relation {
    /// The identifier of the relation.
    pub id: String,
    /// The entity it starts from.
    pub from: String,
    /// The entity it leads to.
    pub to: String,
    /// The label drawn on it.
    pub label: Option<String>,
    /// The identifiers of the records of evidence it rests on, empty when it cites none.
    pub evidence: Vec<String>,
}

/// A repository the evidence points into, at the revision its claims were read at.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, JsonSchema)]
pub struct Repository {
    /// The identifier of the repository.
    pub id: String,
    /// Its title.
    pub title: Option<String>,
    /// The full hash of the commit its claims were read at.
    pub revision: String,
    /// The `https` address of its home page.
    pub url: Option<String>,
    /// The folder of the repository that the paths of its evidence start from.
    pub root: Option<String>,
}

/// What a record of evidence points at.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, JsonSchema)]
#[serde(rename_all = "kebab-case")]
pub enum EvidenceKind {
    /// A symbol of the source, and perhaps its lines.
    Source,
    /// An operation of an interface description.
    Interface,
    /// A test, by its names.
    Test,
    /// A written page of the repository.
    Document,
    /// A capture of the running application: a picture, the page and an element of it.
    Capture,
}

/// How strong a claim is. The player says that a claim is cited as such, never that it is
/// verified: the compiler checks the form of evidence, not its truth.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, JsonSchema)]
#[serde(rename_all = "kebab-case")]
pub enum Claim {
    /// Backed by a symbol of the source.
    SourceBacked,
    /// Backed by a test that asserts it and passed in a recorded run.
    TestBacked,
    /// Stated by a written page, a comment or an interface description.
    Documented,
    /// Inferred from what the evidence points at, by a person or a program.
    Inferred,
    /// Pointed at, and not checked.
    Unverified,
    /// Seen in a capture of the running application.
    Observed,
}

/// A record of evidence: what it points at, in which repository, and how strong a claim it
/// backs.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, JsonSchema)]
pub struct Evidence {
    /// The identifier of the record.
    pub id: String,
    /// What it points at.
    pub kind: EvidenceKind,
    /// How strong a claim it backs.
    pub claim: Claim,
    /// The identifier of the repository it points into.
    pub repository: String,
    /// The path of the file, relative to the repository's root.
    pub path: String,
    /// The symbol of a source, such as `PaymentStore.save`.
    pub symbol: Option<String>,
    /// The first and the last line, from 1.
    pub lines: Option<[u32; 2]>,
    /// The operation of an interface, such as `POST /payments`.
    pub operation: Option<String>,
    /// The names of a test, from the outermost group to the test.
    pub test: Option<Vec<String>>,
    /// The picture of a capture, relative to the folder of the document that reads it.
    pub image: Option<String>,
    /// The page of a capture, as an operation, such as `GET /`.
    pub route: Option<String>,
    /// How a capture finds its element in the page, such as `[data-test="pay"]`.
    pub selector: Option<String>,
    /// Where the element is in the picture, `[x, y, width, height]` in its pixels.
    pub region: Option<[u32; 4]>,
    /// The operations that acting on the element sent, in order.
    pub requests: Option<Vec<String>>,
    /// The revision it was read at, when it is not the repository's.
    pub revision: Option<String>,
    /// The last revision where it held, when it no longer does.
    pub stale: Option<String>,
    /// A note for the reader.
    pub note: Option<String>,
}

/// A component: a kind of thing with states, such as a packet that gains headers.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, JsonSchema)]
pub struct Component {
    /// The identifier of the component.
    pub id: String,
    /// Its title.
    pub title: Option<String>,
    /// The state an entity starts in: the one the component names, otherwise its first.
    pub initial: Option<String>,
    /// Its states, in the order written.
    pub states: Vec<ComponentState>,
}

/// One state of a component.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, JsonSchema)]
pub struct ComponentState {
    /// The name of the state.
    pub name: String,
    /// The text an entity shows in this state.
    pub text: Option<String>,
}

/// A view of the scene description.
#[derive(Clone, Debug, PartialEq, Serialize, JsonSchema)]
pub struct View {
    /// The identifier of the view.
    pub id: String,
    /// `canvas`, `mermaid` or `image`.
    pub kind: String,
    /// Its other fields, such as `size` or `background`, typed by the schema, in the order of
    /// the schema, then the keys it does not know in the order written.
    #[serde(serialize_with = "write_properties")]
    #[schemars(with = "std::collections::BTreeMap<String, PropertyValue>")]
    pub properties: Vec<(String, PropertyValue)>,
    /// The appearances of the view, in the order written, which is the order they are drawn.
    /// A Mermaid view lists the parts of its file instead (design 23): its boxes, then its
    /// links, each either an appearance the document wrote or a part of the backdrop.
    pub appearances: Vec<Appearance>,
    /// The size a Mermaid view takes when its diagram needs more room than 1920 by 1080, in
    /// scene units, sixteen by nine. Absent for every other view, which is 1920 by 1080 or the
    /// `size` it writes.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub size: Option<[i64; 2]>,
    /// The hooks of the view, in the order written (design 30, decision 11): what `open`
    /// opens on it. Absent when it has none.
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub hooks: Vec<Hook>,
}

/// A hook of a view: a region of it that opens another view, beside it in a callout or by a
/// dive into it (design 30, decisions 11 and 14).
#[derive(Clone, Debug, PartialEq, Eq, Serialize, JsonSchema)]
#[serde(rename_all = "camelCase")]
pub struct Hook {
    /// Its name, which `open` writes: its `id`, or the tag, part or appearance it hangs on.
    pub id: String,
    /// How it opens its view.
    pub kind: HookKind,
    /// The view it opens, or for a hook of kind `image` the path of the image it shows.
    pub target: String,
    /// The region it hangs on, `[x, y, width, height]` in scene units of its view: the
    /// smallest rectangle that holds every part it names.
    pub region: [i64; 4],
    /// The words written over the callout, if any.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub caption: Option<String>,
    /// For a hook of kind `image` or `view`, where its callout stands, `[x, y, width, height]`
    /// in scene units of its view, at the proportions of the image or the view it shows
    /// (design 30, decision 15).
    #[serde(skip_serializing_if = "Option::is_none")]
    pub callout: Option<[i64; 4]>,
}

/// How a hook opens its view.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, JsonSchema)]
#[serde(rename_all = "kebab-case")]
pub enum HookKind {
    /// An image of the package is shown in a callout beside the region.
    Image,
    /// The view is drawn whole in a callout beside the region, over the view on screen.
    View,
    /// The camera dives into the region, and the view grows out of it to fill the screen.
    Dive,
}

/// One showing of an entity, a relation or a shape of its own, inside one view.
#[derive(Clone, Debug, PartialEq, Serialize, JsonSchema)]
pub struct Appearance {
    /// The name a reference gives it after the view's identifier and a slash: its own `id`,
    /// otherwise its entity, otherwise its relation.
    pub name: String,
    /// The entity it shows, if any.
    pub entity: Option<String>,
    /// The relation it shows, if any.
    pub relation: Option<String>,
    /// For a group, the names of its members in the order written: references to other
    /// appearances of the same view (design 6). Absent for every other appearance.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub members: Option<Vec<String>>,
    /// Its other fields, such as `at` or `text`, typed by the schema, in the order of the
    /// schema, then the keys it does not know in the order written: the order of the canonical
    /// form, so formatting a document never changes its plan.
    #[serde(serialize_with = "write_properties")]
    #[schemars(with = "std::collections::BTreeMap<String, PropertyValue>")]
    pub properties: Vec<(String, PropertyValue)>,
    /// Where automatic layout put it, for a box of a canvas view that writes no `at`
    /// (design 8). Absent for every other appearance, so `properties` keeps only what the
    /// document wrote.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub placed: Option<Placed>,
    /// The points a connector passes through, for a relation of a laid-out view whose two
    /// boxes automatic layout placed (design 8): an orthogonal line from the side of the box
    /// of its `from` to the side of the box of its `to`, in scene units. Absent for every
    /// other appearance, and the player draws such a connector from edge to edge.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub route: Option<Vec<[i64; 2]>>,
    /// The part of a Mermaid file or of a drawing it draws (designs 23 and 30). Absent for
    /// every appearance of a canvas or an image view.
    // Boxed, since most appearances have none and it is large.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub part: Option<Box<DiagramPart>>,
}

/// The part of a Mermaid file or of a drawing an appearance draws (designs 23 and 30): what
/// it is, its address in the file, and how it is drawn. Its place is in
/// [`Appearance::placed`] for a box, and in [`Appearance::route`] for a link.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, JsonSchema)]
pub struct DiagramPart {
    /// `node`, `edge`, `participant`, `message` or `note`.
    pub kind: String,
    /// Its address in the file: in a Mermaid file the name of a node or a participant,
    /// `from>to` or `from>to#n` for an edge or a message, `note-n` for the n-th note; in a
    /// drawing the identifier its file gives it.
    pub address: String,
    /// True for a part no appearance of the document names: it is drawn from the first frame
    /// of its view, and no action reaches it. A part the document names starts hidden, as
    /// any appearance does, until a scene reveals it.
    #[serde(skip_serializing_if = "std::ops::Not::not")]
    pub backdrop: bool,
    /// The text it shows: its label in the file, cleaned, otherwise its name. Absent for a
    /// link with no label.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub text: Option<String>,
    /// The shape of a box: `rectangle`, `rounded`, `ellipse`, `diamond`, `note`, `text`,
    /// `frame`, `cylinder`, `circle`, `page` or `bracket`.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub shape: Option<String>,
    /// For a link, the names of the two appearances of this view it joins, from and to.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub joins: Option<[String; 2]>,
    /// For a link, how its line is drawn: `solid`, `dashed`, `dotted` or `thick`.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub line: Option<String>,
    /// For a link, what its last end is drawn with: `arrow`, `open`, `triangle`,
    /// `hollow-triangle`, `diamond`, `hollow-diamond`, `circle`, `hollow-circle`, `bar`,
    /// `slash`, `cross` or `none`.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub head: Option<String>,
    /// For a link of a drawing, what its first end is drawn with, in the words of `head`;
    /// absent when it is drawn with nothing.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub tail: Option<String>,
    /// The tags the drawing gives the part, in lowercase (design 30, decision 8); absent
    /// when it has none.
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub tags: Vec<String>,
    /// For a link of a drawing whose label stands along it, or a BPMN event, gateway or data
    /// whose label stands under it, the box of its label.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub label: Option<Placed>,
    /// For a box whose notation gives its outline a meaning, as BPMN does: `thin`, `thick`,
    /// `double`, `dashed`, `dotted` or `dashed-double`; absent for the theme's outline.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub border: Option<String>,
    /// The markers of BPMN the part carries, in the order they are drawn, such as
    /// `message-catch`, `exclusive`, `user-task` or `collapsed`; absent when it has none.
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub markers: Vec<String>,
    /// For a frame of a BPMN view, where it writes its title: `left`, along its left side, as
    /// a pool or a lane, or `top`, as an expanded subprocess or a group, at the size of the
    /// diagram's other labels. Absent for a frame of another drawing, titled at its top.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub title: Option<String>,
    /// For a participant, the length of its lifeline under its box, in scene units.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub lifeline: Option<i64>,
}

/// The place and the size automatic layout gave a box (design 8), in scene units.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, JsonSchema)]
pub struct Placed {
    /// Its top-left corner.
    pub at: [i64; 2],
    /// Its width and height: its own `size`, or the default of 200 by 80.
    pub size: [i64; 2],
}

/// The size of a box that writes none, in scene units: the same default the player draws.
pub const DEFAULT_SIZE: [i64; 2] = [200, 80];
/// The margin automatic layout keeps from the edges of a view too small for its drawing.
pub const LAYOUT_MARGIN: i64 = 40;

/// The value of a property of a view or an appearance, typed by the schema of LCL.
///
/// A number, a length or an angle is a number (an angle in degrees, a duration in
/// milliseconds); a point, a size, a region or a range is a list; an expression is a
/// [`Binding`](crate::expression::Binding), its text and its tree; a color, a choice or a
/// text is a text. The player reads values, never LCL.
///
/// ```
/// use lcl::lowering::PropertyValue;
///
/// let source = "lcl: 1.0\ndocument:\n  id: x\n  title: y\nviews:\n  - id: v\n    kind: canvas\n    appearances:\n      - {id: box, at: [10, 20.5], rotate: 45deg, text: '7'}\n";
/// let plan = lcl::compile(source).plan.expect("no error");
/// let properties = &plan.views[0].appearances[0].properties;
/// let value = |name: &str| properties.iter().find(|(key, _)| key == name).map(|(_, value)| value);
/// assert_eq!(value("at"), Some(&PropertyValue::List(vec![PropertyValue::Number(10.0), PropertyValue::Number(20.5)])));
/// assert_eq!(value("rotate"), Some(&PropertyValue::Number(45.0)));
/// assert_eq!(value("text"), Some(&PropertyValue::Text("7".to_owned())));
/// ```
#[derive(Clone, Debug, PartialEq, Serialize, JsonSchema)]
#[serde(untagged)]
// The schema takes this description instead of the doc comment, whose example is Rust.
#[schemars(
    transform = plain_references,
    description = "The value of a property of a view or an appearance, typed by the schema of LCL: a number (an angle in degrees, a duration in milliseconds), an expression with its tree, a text (a color, a choice or a text), or a list (a point, a size, a region or a range)."
)]
pub enum PropertyValue {
    /// A number.
    Number(
        #[serde(serialize_with = "write_number")]
        #[schemars(with = "f64")]
        f64,
    ),
    /// An expression, as written and as the tree the runtime evaluates at each frame.
    Expression(crate::expression::Binding),
    /// A text, a color or a word of a choice.
    Text(String),
    /// The items of a point, a size, a region, a range or another list.
    List(Vec<PropertyValue>),
}

/// Drop the description beside each reference of a schema, so that the generated
/// TypeScript names the type referred to instead of copying it under a new name.
pub(crate) fn plain_references(schema: &mut schemars::Schema) {
    fn strip(value: &mut serde_json::Value) {
        match value {
            serde_json::Value::Object(object) => {
                if object.contains_key("$ref") {
                    object.remove("description");
                }
                object.values_mut().for_each(strip);
            }
            serde_json::Value::Array(items) => items.iter_mut().for_each(strip),
            _ => {}
        }
    }
    let mut value = serde_json::Value::from(std::mem::take(schema));
    strip(&mut value);
    *schema = schemars::Schema::try_from(value).expect("a schema stays a schema");
}

/// Write properties as one JSON object, in their order.
fn write_properties<S: Serializer>(
    properties: &[(String, PropertyValue)],
    serializer: S,
) -> Result<S::Ok, S::Error> {
    serializer.collect_map(properties.iter().map(|(key, value)| (key, value)))
}

/// Write a number without a fraction as an integer: `560`, not `560.0`.
#[allow(clippy::trivially_copy_pass_by_ref)] // the signature serde asks for
pub(crate) fn write_number<S: Serializer>(value: &f64, serializer: S) -> Result<S::Ok, S::Error> {
    // Below 2 to the 53, every integer is exact in a double.
    if value.fract() == 0.0 && value.abs() < 9_007_199_254_740_992.0 {
        #[allow(clippy::cast_possible_truncation)]
        let integer = *value as i64;
        serializer.serialize_i64(integer)
    } else {
        serializer.serialize_f64(*value)
    }
}

/// Write a number that may be missing with [`write_number`].
#[allow(clippy::ref_option)] // the signature serde asks for
fn write_optional_number<S: Serializer>(
    value: &Option<f64>,
    serializer: S,
) -> Result<S::Ok, S::Error> {
    match value {
        Some(number) => write_number(number, serializer),
        None => serializer.serialize_none(),
    }
}

/// Write a pair that may be missing with [`write_point`].
#[allow(clippy::ref_option)] // the signature serde asks for
fn write_optional_point<S: Serializer>(
    value: &Option<[f64; 2]>,
    serializer: S,
) -> Result<S::Ok, S::Error> {
    match value {
        Some(pair) => write_point(pair, serializer),
        None => serializer.serialize_none(),
    }
}

/// Write a point with [`write_number`] for each coordinate.
fn write_point<S: Serializer>(value: &[f64; 2], serializer: S) -> Result<S::Ok, S::Error> {
    use serde::ser::SerializeTuple;
    struct Coordinate(f64);
    impl Serialize for Coordinate {
        fn serialize<S: Serializer>(&self, serializer: S) -> Result<S::Ok, S::Error> {
            write_number(&self.0, serializer)
        }
    }
    let mut tuple = serializer.serialize_tuple(2)?;
    for coordinate in value {
        tuple.serialize_element(&Coordinate(*coordinate))?;
    }
    tuple.end()
}

/// The execution plan of one story.
#[derive(Clone, Debug, PartialEq, Serialize, JsonSchema)]
#[serde(rename_all = "camelCase")]
pub struct Story {
    /// The identifier of the story.
    pub id: String,
    /// Its title, when it names one.
    pub title: Option<String>,
    /// The scenes of the story, in the order written. The first one starts the story.
    pub scenes: Vec<Scene>,
}

/// One scene of a story, placed on its own timeline that starts at zero.
#[derive(Clone, Debug, PartialEq, Serialize, JsonSchema)]
#[serde(rename_all = "camelCase")]
pub struct Scene {
    /// The identifier of the scene, which is also the checkpoint at its end.
    pub id: String,
    /// What a viewer reads as the scene's name, when it names one. The player names a scene
    /// without a title after its identifier.
    pub title: Option<String>,
    /// The view the scene starts in: the one it names, otherwise the one every path into it
    /// leaves it in, when they agree.
    pub view: Option<String>,
    /// The time from the start of the scene to its end, in milliseconds.
    pub duration_ms: u32,
    /// The actions, each with its start and duration.
    pub steps: Vec<Step>,
    /// The checkpoints the scene declares, besides the one at its end.
    pub checkpoints: Vec<Checkpoint>,
    /// The scenes this scene leads to: its `next`, its choices, or the scene after it.
    pub next: Vec<String>,
    /// The choices the viewer is offered at its end, in the order written.
    pub choices: Vec<Choice>,
    /// The scene whose end this scene starts from, instead of the end of the scene before
    /// it, when it names one.
    pub from_checkpoint: Option<String>,
}

/// A choice offered at the end of a scene.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, JsonSchema)]
pub struct Choice {
    /// What the viewer reads.
    pub label: String,
    /// The scene it leads to.
    pub scene: String,
}

/// A checkpoint inside a scene: a state the player can restore exactly.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, JsonSchema)]
#[serde(rename_all = "camelCase")]
pub struct Checkpoint {
    /// The identifier of the checkpoint.
    pub id: String,
    /// Its time from the start of the scene, in milliseconds.
    pub at_ms: u32,
}

/// An action placed on the timeline of its scene.
#[derive(Clone, Debug, PartialEq, Serialize, JsonSchema)]
#[serde(rename_all = "camelCase")]
pub struct Step {
    /// The time the action starts, from the start of the scene, in milliseconds.
    pub start_ms: u32,
    /// How long the action lasts, in milliseconds.
    pub duration_ms: u32,
    /// How the action moves through its duration.
    pub easing: Easing,
    /// What the action does. In JSON its fields sit beside the step's, under the key
    /// `action` for its name.
    #[serde(flatten)]
    pub action: Action,
    /// The path of the action of the document that wrote this step, as a transaction names
    /// it: `stories/main/scenes/two-hosts/actions/#2`, or
    /// `stories/main/scenes/two-hosts/actions/#3/together/actions/#1` inside a group. The
    /// compiler always gives it; a step that no text wrote, such as one an engine timeline
    /// stages, has none.
    pub source: Option<String>,
}

/// How an action moves through its duration.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, JsonSchema)]
#[serde(rename_all = "kebab-case")]
pub enum Easing {
    /// The same speed throughout, for continuous things such as a clock or a flow.
    Linear,
    /// Slow at the start, for what leaves.
    EaseIn,
    /// Slow at the end, for what enters.
    EaseOut,
    /// Slow at both ends, for what moves on screen.
    EaseInOut,
}

/// How a transition between two views is drawn.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, JsonSchema)]
#[serde(rename_all = "kebab-case")]
pub enum Effect {
    /// Each appearance of an entity both views show moves to its place in the new view.
    Morph,
    /// The old view fades out as the new one fades in.
    Crossfade,
    /// The camera zooms into the new view.
    Zoom,
    /// The new view replaces the old one at once.
    Cut,
    /// The camera dives into the region of a hook, out of which the new view grows. Opened
    /// by `open` on a hook of kind `dive`, never written as an effect.
    Dive,
    /// The reverse of a dive: the view shrinks back into the region of its hook in the view
    /// it was entered from. Played by `close` after a dive.
    Rise,
}

/// The form of a transition that the player plays when the viewer, or the system, asks for
/// reduced motion (design 2, decision 7).
///
/// Nothing moves in it: a cut stays a cut, and every other effect becomes a short crossfade
/// that highlights the entities a morph would have moved, so the viewer still sees what
/// becomes what.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, JsonSchema)]
#[serde(rename_all = "camelCase")]
pub struct Reduced {
    /// [`Effect::Cut`] or [`Effect::Crossfade`].
    pub effect: Effect,
    /// How long it lasts, in milliseconds: 0 for a cut, [`REDUCED_DURATION_MS`] otherwise.
    pub duration_ms: u32,
    /// The entities to highlight in the new view.
    pub highlight: Vec<String>,
}

/// The duration of the crossfade that replaces a transition under reduced motion, in
/// milliseconds.
pub const REDUCED_DURATION_MS: u32 = 200;

/// A transition with its reduced form.
fn transition(from: Option<&str>, to: &str, effect: Effect, matched: Vec<String>) -> Action {
    let reduced = if effect == Effect::Cut {
        Reduced {
            effect: Effect::Cut,
            duration_ms: 0,
            highlight: Vec::new(),
        }
    } else {
        Reduced {
            effect: Effect::Crossfade,
            duration_ms: REDUCED_DURATION_MS,
            highlight: matched.clone(),
        }
    };
    Action::Transition {
        from: from.map(str::to_owned),
        to: to.to_owned(),
        effect,
        matched,
        reduced,
        anchor: None,
    }
}

/// What an action does. Targets are written as references: `pod` or `view/pod`.
#[derive(Clone, Debug, PartialEq, Serialize, JsonSchema)]
#[serde(tag = "action", rename_all = "kebab-case")]
pub enum Action {
    /// Show the targets.
    Reveal {
        /// What appears.
        targets: Vec<String>,
    },
    /// Hide the targets.
    Hide {
        /// What disappears.
        targets: Vec<String>,
    },
    /// Draw attention to the targets and dim the rest.
    Spotlight {
        /// What is drawn attention to.
        targets: Vec<String>,
    },
    /// Change the opacity of the targets.
    Fade {
        /// What fades.
        targets: Vec<String>,
        /// The opacity at the end, from 0 to 1.
        #[serde(serialize_with = "write_number")]
        #[schemars(with = "f64")]
        to: f64,
    },
    /// Move the targets.
    Move {
        /// What moves.
        targets: Vec<String>,
        /// The point it moves to, in scene units.
        #[serde(serialize_with = "write_point")]
        #[schemars(with = "[f64; 2]")]
        to: [f64; 2],
    },
    /// Move the camera to frame the targets, or the whole view when there are none, framing
    /// them where they are when the zoom ends.
    Zoom {
        /// What the camera frames.
        targets: Vec<String>,
    },
    /// Move the camera at the scale it has, so that its middle goes to the middle of the
    /// targets where they are when the pan ends, kept inside the view (design 6).
    Pan {
        /// What the camera moves to.
        targets: Vec<String>,
    },
    /// Change the view.
    Transition {
        /// The view before, when it is known when compiling.
        from: Option<String>,
        /// The view after.
        to: String,
        /// How the change is drawn.
        effect: Effect,
        /// For a morph, the entities that both views show, in the order of the new view.
        matched: Vec<String>,
        /// What the player plays instead when the viewer asks for reduced motion.
        reduced: Reduced,
        /// For a dive or a rise, the region of the hook, `[x, y, width, height]` in scene
        /// units of the view the dive starts from and the rise returns to.
        #[serde(skip_serializing_if = "Option::is_none")]
        anchor: Option<[i64; 4]>,
    },
    /// Open the callout of a hook of kind `view`: the view it names, drawn whole beside the
    /// region, with the camera framing both (design 30, decision 15). Written `open` in a
    /// document.
    OpenHook {
        /// The view the hook belongs to.
        view: String,
        /// The hook.
        hook: String,
    },
    /// Close the callout of a hook: it shrinks back into its region, and the camera stays.
    /// Written `close` in a document.
    CloseHook {
        /// The view the hook belongs to.
        view: String,
        /// The hook.
        hook: String,
    },
    /// Change the state of an entity that has a component.
    SetState {
        /// The entity.
        target: String,
        /// The state it takes.
        state: String,
    },
    /// Change the value of a signal.
    Set {
        /// The signal.
        signal: String,
        /// The value it takes: a number, or an expression evaluated when the step starts.
        to: PropertyValue,
    },
}

/// Lower a checked syntax tree to its plan, with the diagnostics of the lowering pass. A
/// Mermaid view is lowered with no parts, as no file was read: [`lower_with`] takes them.
#[must_use]
pub fn lower(tree: &SyntaxTree) -> (Plan, Vec<Diagnostic>) {
    lower_with(tree, &Sources::default())
}

/// Lower a checked syntax tree to its plan, with the Mermaid files the resolution pass read
/// for its views.
#[must_use]
pub fn lower_with(tree: &SyntaxTree, sources: &Sources) -> (Plan, Vec<Diagnostic>) {
    lower_in(tree, sources, &crate::library::Shelf::default(), usize::MAX)
}

/// Lower as [`lower_with`] does, with the libraries of the author's own the resolution pass
/// read from the story's folder. A node at or after `generated_from` in the text comes from a
/// generated layer (decision record 34): a step it writes has no `source`, since the studio
/// cannot edit it in the author's document.
pub(crate) fn lower_in(
    tree: &SyntaxTree,
    sources: &Sources,
    shelf: &crate::library::Shelf,
    generated_from: usize,
) -> (Plan, Vec<Diagnostic>) {
    let mut lowering = Lowering {
        source: &tree.source,
        root: &tree.root,
        diagnostics: Vec::new(),
        sources,
        generated_from,
        hooks: BTreeMap::new(),
    };
    let mut views: Vec<View> = list(&tree.root, "views")
        .iter()
        .filter_map(|view| lowering.view(view))
        .collect();
    drill_downs(&mut views, sources);
    hooks::place_callouts(&mut views, sources);
    lowering.hooks = views
        .iter()
        .filter(|view| !view.hooks.is_empty())
        .map(|view| (view.id.clone(), view.hooks.clone()))
        .collect();
    let stories = list(&tree.root, "stories")
        .iter()
        .filter_map(|story| lowering.story(story))
        .collect();
    let assets = assets_of(&tree.root, &views);
    let images = images_of(&views, sources);
    let plan = Plan {
        document: document(&tree.root),
        repositories: repositories(&tree.root),
        evidence: evidence(&tree.root),
        model: model(&tree.root, shelf),
        views,
        stories,
        assets,
        images,
    };
    (plan, lowering.diagnostics)
}

/// The images the hooks of `views` show and the package gave, each once, by path.
fn images_of(views: &[View], sources: &Sources) -> Vec<Image> {
    let mut images: Vec<Image> = views
        .iter()
        .flat_map(|view| &view.hooks)
        .filter(|hook| hook.kind == HookKind::Image)
        .filter_map(|hook| {
            let image = sources.image(&hook.target)?;
            Some(Image {
                path: hook.target.clone(),
                kind: image.kind.mime().to_owned(),
                width: image.width,
                height: image.height,
            })
        })
        .collect();
    images.sort_by(|a, b| a.path.cmp(&b.path));
    images.dedup_by(|a, b| a.path == b.path);
    images
}

/// The drawings the appearances of `views` place, each once in the order of first use, found
/// through the imports of asset sets; a name the resolution pass refused is left out.
fn assets_of(root: &Node, views: &[View]) -> Vec<Asset> {
    let sets: Vec<(&str, &'static crate::assets::Set)> = list(root, "imports")
        .iter()
        .filter(|import| import.get("library").is_none())
        .filter_map(|import| {
            let name = import.get("assets")?.scalar()?.value.as_str();
            Some((
                crate::library::alias(import, name),
                crate::assets::find(name)?,
            ))
        })
        .collect();
    let mut assets: Vec<Asset> = Vec::new();
    for appearance in views.iter().flat_map(|view| &view.appearances) {
        let Some(PropertyValue::Text(name)) = property(appearance, "asset") else {
            continue;
        };
        if assets.iter().any(|asset| &asset.id == name) {
            continue;
        }
        let Some((alias, id)) = name.split_once('.') else {
            continue;
        };
        let Some((_, set)) = sets.iter().find(|(each, _)| *each == alias) else {
            continue;
        };
        let Some(found) = set.asset(id) else { continue };
        assets.push(Asset {
            id: name.clone(),
            set: set.name.to_owned(),
            version: set.version(),
            title: found.title.clone(),
            license: found.license.clone(),
            attribution: found.attribution.clone(),
            mark: found.mark.clone(),
            badge: found.badge.clone(),
            drawing: found.drawing.clone(),
        });
    }
    assets
}

/// A property an appearance writes.
fn property<'p>(appearance: &'p Appearance, key: &str) -> Option<&'p PropertyValue> {
    appearance
        .properties
        .iter()
        .find(|(name, _)| name == key)
        .map(|(_, value)| value)
}

/// Two numbers, such as a size, as whole scene units; `None` when either is an expression.
fn pair(value: Option<&PropertyValue>) -> Option<[i64; 2]> {
    let PropertyValue::List(items) = value? else {
        return None;
    };
    let whole = |item: &PropertyValue| match item {
        // A size of a document is far below the range of an i64.
        #[allow(clippy::cast_possible_truncation)]
        PropertyValue::Number(number) if number.is_finite() => Some(number.round() as i64),
        _ => None,
    };
    match items.as_slice() {
        [a, b] => Some([whole(a)?, whole(b)?]),
        _ => None,
    }
}

fn owned(node: &Node, key: &str) -> Option<String> {
    text(node, key).map(str::to_owned)
}

fn document(root: &Node) -> Document {
    let Some(document) = root.get("document") else {
        return Document::default();
    };
    Document {
        id: owned(document, "id").unwrap_or_default(),
        title: owned(document, "title").unwrap_or_default(),
        language: owned(document, "language"),
    }
}

/// The identifiers of the records of evidence a node cites.
fn cited(node: &Node) -> Vec<String> {
    list(node, "evidence")
        .iter()
        .filter_map(|record| record.scalar().map(|scalar| scalar.value.clone()))
        .collect()
}

fn repositories(root: &Node) -> Vec<Repository> {
    list(root, "repositories")
        .iter()
        .filter_map(|repository| {
            Some(Repository {
                id: owned(repository, "id")?,
                title: owned(repository, "title"),
                revision: owned(repository, "revision")?,
                url: owned(repository, "url"),
                root: owned(repository, "root"),
            })
        })
        .collect()
}

/// A number of the region of a capture as whole pixels: rounded, and kept between 0 and the
/// largest a pixel count holds.
#[allow(clippy::cast_possible_truncation, clippy::cast_sign_loss)]
fn pixels(number: &str) -> Option<u32> {
    let number: f64 = number.trim().parse().ok()?;
    number
        .is_finite()
        .then(|| number.round().clamp(0.0, f64::from(u32::MAX)) as u32)
}

fn evidence(root: &Node) -> Vec<Evidence> {
    list(root, "evidence")
        .iter()
        .filter_map(|record| {
            let kind = match text(record, "kind")? {
                "source" => EvidenceKind::Source,
                "interface" => EvidenceKind::Interface,
                "test" => EvidenceKind::Test,
                "document" => EvidenceKind::Document,
                "capture" => EvidenceKind::Capture,
                _ => return None,
            };
            let claim = match text(record, "claim")? {
                "source-backed" => Claim::SourceBacked,
                "test-backed" => Claim::TestBacked,
                "documented" => Claim::Documented,
                "inferred" => Claim::Inferred,
                "unverified" => Claim::Unverified,
                "observed" => Claim::Observed,
                _ => return None,
            };
            let names = |key: &str| -> Option<Vec<String>> {
                let items = record.get(key)?.items()?;
                Some(
                    items
                        .iter()
                        .filter_map(|item| Some(item.scalar()?.value.clone()))
                        .collect(),
                )
            };
            let lines = names("lines").and_then(|lines| match lines.as_slice() {
                [first, last] => Some([first.parse().ok()?, last.parse().ok()?]),
                _ => None,
            });
            Some(Evidence {
                id: owned(record, "id")?,
                kind,
                claim,
                repository: owned(record, "repository")?,
                path: owned(record, "path")?,
                symbol: owned(record, "symbol"),
                lines,
                operation: owned(record, "operation"),
                test: names("test"),
                image: owned(record, "image"),
                route: owned(record, "route"),
                selector: owned(record, "selector"),
                region: names("region").and_then(|region| {
                    let numbers: Vec<u32> = region
                        .iter()
                        .map(|number| pixels(number))
                        .collect::<Option<_>>()?;
                    <[u32; 4]>::try_from(numbers).ok()
                }),
                requests: names("requests"),
                revision: owned(record, "revision"),
                stale: owned(record, "stale"),
                note: owned(record, "note"),
            })
        })
        .collect()
}

fn model(root: &Node, shelf: &crate::library::Shelf) -> Model {
    let model = root.get("model");
    let part = |key: &str| model.map(|model| list(model, key)).unwrap_or_default();
    Model {
        entities: part("entities")
            .iter()
            .filter_map(|entity| {
                Some(Entity {
                    id: owned(entity, "id")?,
                    title: owned(entity, "title"),
                    description: owned(entity, "description"),
                    component: owned(entity, "component"),
                    evidence: cited(entity),
                })
            })
            .collect(),
        relations: part("relations")
            .iter()
            .filter_map(|relation| {
                Some(Relation {
                    id: owned(relation, "id")?,
                    from: owned(relation, "from")?,
                    to: owned(relation, "to")?,
                    label: owned(relation, "label"),
                    evidence: cited(relation),
                })
            })
            .collect(),
        components: components(root, part("entities"), shelf),
        signals: part("signals")
            .iter()
            .filter_map(|signal| {
                let range =
                    signal.get("range").and_then(Node::items).and_then(|items| {
                        match items.iter().map(number).collect::<Option<Vec<f64>>>()?[..] {
                            [lowest, highest] => Some([lowest, highest]),
                            _ => None,
                        }
                    });
                Some(Signal {
                    id: owned(signal, "id")?,
                    initial: signal.get("initial").and_then(number),
                    range,
                    value: signal
                        .get("value")
                        .and_then(Node::scalar)
                        .and_then(|scalar| crate::expression::Binding::of(&scalar.value)),
                })
            })
            .collect(),
    }
}

/// The components of the document, then those of imported libraries that `entities` use.
fn components(root: &Node, entities: &[Node], shelf: &crate::library::Shelf) -> Vec<Component> {
    let used: Vec<&str> = entities
        .iter()
        .filter_map(|entity| text(entity, "component"))
        .collect();
    let mut components: Vec<Component> = list(root, "components")
        .iter()
        .filter_map(|component| component_of(component, String::new()))
        .collect();
    for import in crate::library::imported(root, shelf) {
        let prefix = format!("{}.", import.alias);
        components.extend(
            import
                .components()
                .iter()
                .filter_map(|component| component_of(component, prefix.clone()))
                .filter(|component| used.contains(&component.id.as_str())),
        );
    }
    components
}

/// A component read from its node, with `prefix` before its identifier.
fn component_of(component: &Node, prefix: String) -> Option<Component> {
    let states: Vec<ComponentState> = list(component, "states")
        .iter()
        .filter_map(|state| {
            Some(ComponentState {
                name: owned(state, "name")?,
                text: owned(state, "text"),
            })
        })
        .collect();
    Some(Component {
        id: prefix + text(component, "id")?,
        title: owned(component, "title"),
        initial: owned(component, "initial")
            .or_else(|| states.first().map(|state| state.name.clone())),
        states,
    })
}

fn list<'a>(node: &'a Node, key: &str) -> &'a [Node] {
    node.get(key).and_then(Node::items).unwrap_or_default()
}

fn text<'a>(node: &'a Node, key: &str) -> Option<&'a str> {
    Some(node.get(key)?.scalar()?.value.as_str())
}

/// The milliseconds of a duration such as `800ms` or `1.2s`, which the schema has checked.
fn milliseconds(duration: &str) -> Option<u32> {
    let (number, scale) = match duration.strip_suffix("ms") {
        Some(number) => (number, 1.0),
        None => (duration.strip_suffix('s')?, 1000.0),
    };
    let value = number.parse::<f64>().ok()? * scale;
    // A duration longer than 49 days is refused rather than wrapped.
    (0.0..=f64::from(u32::MAX)).contains(&value).then(|| {
        #[allow(clippy::cast_possible_truncation, clippy::cast_sign_loss)]
        let rounded = value.round() as u32;
        rounded
    })
}

/// A number written as a scalar.
fn number(node: &Node) -> Option<f64> {
    node.scalar()?.value.parse().ok()
}

/// An action as written: its name and its value, in the short form or in full.
struct Written<'a> {
    name: &'a str,
    value: &'a Node,
}

impl<'a> Written<'a> {
    /// A field of the action. The short form, such as `reveal: pod`, fills one field.
    /// The path of the list of actions of a group whose own path is `path`: under its key
    /// `actions` when it is written as a mapping, the group itself when it is written as the
    /// list alone. An empty `path` stays empty.
    fn list_path(&self, path: &str) -> String {
        if path.is_empty() {
            String::new()
        } else if matches!(self.value.kind, NodeKind::Mapping { .. }) {
            format!("{path}/{}/actions", self.name)
        } else {
            format!("{path}/{}", self.name)
        }
    }

    fn field(&self, key: &str) -> Option<&'a Node> {
        if matches!(self.value.kind, NodeKind::Mapping { .. }) {
            self.value.get(key)
        } else {
            (short_field(self.name) == Some(key)).then_some(self.value)
        }
    }

    /// The words of a field that takes one name or a list of names.
    fn words(&self, key: &str) -> Vec<String> {
        let Some(node) = self.field(key) else {
            return Vec::new();
        };
        let word = |node: &Node| node.scalar().map(|scalar| scalar.value.clone());
        match node.items() {
            Some(items) => items.iter().filter_map(word).collect(),
            None => word(node).into_iter().collect(),
        }
    }

    fn duration(&self) -> Option<u32> {
        milliseconds(&self.field("duration")?.scalar()?.value)
    }

    fn easing(&self) -> Option<Easing> {
        match self.field("easing")?.scalar()?.value.as_str() {
            "linear" => Some(Easing::Linear),
            "ease-in" => Some(Easing::EaseIn),
            "ease-out" => Some(Easing::EaseOut),
            "ease-in-out" => Some(Easing::EaseInOut),
            _ => None,
        }
    }
}

/// What is known of the view at one point of a story.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
enum Known<'a> {
    Nothing,
    View(&'a str),
    Unknown,
}

/// Where a story stands at the start of a scene: the view on screen, and the views it dived
/// from to reach it.
#[derive(Clone, Debug, PartialEq, Eq)]
struct Entry<'a> {
    view: Known<'a>,
    above: Vec<(&'a str, String)>,
}

impl Entry<'_> {
    /// Two paths into one scene: the view as [`Known::merge`] joins it, and the dives only
    /// when both paths took the same ones.
    fn merge(&self, other: &Self) -> Self {
        match (self.view, other.view) {
            (Known::Nothing, _) => other.clone(),
            (_, Known::Nothing) => self.clone(),
            _ => {
                let view = self.view.merge(other.view);
                let same = self.above == other.above && matches!(view, Known::View(_));
                Entry {
                    view,
                    above: if same { self.above.clone() } else { Vec::new() },
                }
            }
        }
    }
}

impl Known<'_> {
    fn merge(self, other: Self) -> Self {
        match (self, other) {
            (Self::Nothing, any) | (any, Self::Nothing) => any,
            (Self::View(a), Self::View(b)) if a == b => self,
            _ => Self::Unknown,
        }
    }

    fn view(self) -> Option<String> {
        match self {
            Self::View(view) => Some(view.to_owned()),
            _ => None,
        }
    }
}

struct Lowering<'a> {
    source: &'a str,
    root: &'a Node,
    diagnostics: Vec<Diagnostic>,
    sources: &'a Sources,
    /// Where the text of the generated layers starts; `usize::MAX` with none.
    generated_from: usize,
    /// The hooks of each view, by its identifier, once the views are lowered.
    hooks: BTreeMap<String, Vec<Hook>>,
}

/// The timeline of a scene while it is built.
struct Timeline<'a> {
    steps: Vec<Step>,
    checkpoints: Vec<Checkpoint>,
    view: Known<'a>,
    /// Each view the story dived from, with the hook it dived through, the nearest last.
    above: Vec<(&'a str, String)>,
    /// The view and the hook of the callout open, if one is.
    open: Option<(String, String)>,
    end_ms: u32,
    /// Whether the camera frames a part of the view: unknown at the start of a scene, which
    /// may keep the camera of the scene before, none after a transition, some after a zoom.
    camera: Option<bool>,
}

/// Add the view of each drill-down of a BPMN view after the views of the document, and its
/// hook to the view it is drawn in (design 30, decision 12): the view keeps the `source` of
/// the view it comes from, writes the subprocess as its `diagram` and its name as its
/// `title`, and every part of it is of the backdrop.
fn drill_downs(views: &mut Vec<View>, sources: &Sources) {
    for drill in sources.drills() {
        let Some(crate::mermaid::Source::Placed(placed)) = sources.get(&drill.target) else {
            continue;
        };
        let Some(parent) = views.iter().position(|view| view.id == drill.view) else {
            continue;
        };
        let Some(hook) = hooks::drill(&views[parent], &drill.part, &drill.target) else {
            continue;
        };
        let source = views[parent]
            .properties
            .iter()
            .find(|(key, _)| key == "source")
            .cloned();
        let (appearances, size) = diagram::parts(Vec::new(), placed);
        let kind = views[parent].kind.clone();
        views[parent].hooks.push(hook);
        views.push(View {
            id: drill.target.clone(),
            kind,
            properties: source
                .into_iter()
                .chain([
                    (
                        "diagram".to_owned(),
                        PropertyValue::Text(drill.part.clone()),
                    ),
                    ("title".to_owned(), PropertyValue::Text(drill.title.clone())),
                ])
                .collect(),
            appearances,
            size,
            hooks: Vec::new(),
        });
    }
}

impl<'a> Lowering<'a> {
    fn view(&mut self, view: &Node) -> Option<View> {
        let id = text(view, "id")?.to_owned();
        let kind = text(view, "kind")?.to_owned();
        let schema = view_schema(&kind);
        let appearance_schema = schema
            .and_then(|schema| schema.field("appearances"))
            .and_then(|field| match field.ty {
                Type::List(Type::Object(object)) => Some(*object),
                _ => None,
            });
        let mut appearances: Vec<Appearance> = list(view, "appearances")
            .iter()
            .filter_map(|appearance| {
                let entity = text(appearance, "entity").map(str::to_owned);
                let relation = text(appearance, "relation").map(str::to_owned);
                let name = text(appearance, "id")
                    .map(str::to_owned)
                    .or_else(|| entity.clone())
                    .or_else(|| relation.clone())?;
                let members = appearance.get("members").map(|members| {
                    members
                        .items()
                        .unwrap_or_default()
                        .iter()
                        .filter_map(|member| member.scalar().map(|scalar| scalar.value.clone()))
                        .collect()
                });
                let properties = self.properties(
                    appearance,
                    appearance_schema,
                    &["id", "entity", "relation", "members"],
                );
                Some(Appearance {
                    name,
                    entity,
                    relation,
                    members,
                    properties,
                    placed: None,
                    route: None,
                    part: None,
                })
            })
            .collect();
        let properties = self.properties(view, schema, &["id", "kind", "appearances", "hooks"]);
        let mut size = None;
        if kind == "canvas" {
            self.lay_out(view, &properties, &mut appearances);
        } else if (kind == "mermaid" || crate::resolution::drawing::is_drawn(&kind))
            && let Some(source) = self.sources.get(&id)
        {
            (appearances, size) = diagram::lower(view, appearances, source);
        }
        let mut lowered = View {
            id,
            kind,
            properties,
            appearances,
            size,
            hooks: Vec::new(),
        };
        if !list(view, "hooks").is_empty() {
            let relations = model(self.root, &crate::library::Shelf::default()).relations;
            lowered.hooks = hooks::of_view(view, &lowered, &relations);
        }
        Some(lowered)
    }

    /// Places the boxes of a canvas view that write no `at` (design 8): every box takes part
    /// in the layout, linked by the relations the view shows, and only those without `at`
    /// take its place, so a box the author placed moves nothing else.
    fn lay_out(
        &mut self,
        view: &Node,
        properties: &[(String, PropertyValue)],
        appearances: &mut [Appearance],
    ) {
        let is_box = |appearance: &Appearance| {
            appearance.members.is_none()
                && appearance.relation.is_none()
                && (appearance.entity.is_some()
                    || property(appearance, "shape")
                        != Some(&PropertyValue::Text("line".to_owned())))
        };
        let boxes: Vec<usize> = (0..appearances.len())
            .filter(|&i| is_box(&appearances[i]))
            .collect();
        if !boxes
            .iter()
            .any(|&i| property(&appearances[i], "at").is_none())
        {
            return;
        }
        let sizes: Vec<[i64; 2]> = boxes
            .iter()
            .map(|&i| pair(property(&appearances[i], "size")).unwrap_or(DEFAULT_SIZE))
            .collect();
        let relations = model(self.root, &crate::library::Shelf::default()).relations;
        let box_of = |entity: &str| {
            boxes
                .iter()
                .position(|&i| appearances[i].entity.as_deref() == Some(entity))
        };
        // Each edge with the index of the appearance of its relation.
        let (connectors, edges): (Vec<usize>, Vec<(usize, usize)>) = appearances
            .iter()
            .enumerate()
            .filter_map(|(i, appearance)| {
                let relation = relations
                    .iter()
                    .find(|r| Some(&r.id) == appearance.relation.as_ref())?;
                Some((i, (box_of(&relation.from)?, box_of(&relation.to)?)))
            })
            .unzip();
        let direction = properties
            .iter()
            .find(|(key, _)| key == "layout")
            .and_then(|(_, value)| match value {
                PropertyValue::Text(word) => crate::layout::Direction::parse(word),
                _ => None,
            })
            .unwrap_or(crate::layout::Direction::Down);
        if boxes.len() > crate::layout::MOST_BOXES {
            let span = view
                .get("appearances")
                .map_or(view.span, |appearances| appearances.span);
            self.diagnostics.push(Diagnostic::new(
                "LCL-L004",
                Severity::Warning,
                span,
                format!(
                    "This view has {} boxes to lay out, more than the {} that automatic layout arranges as a graph, so they are placed on a grid in the order written. Give some of them `at`, or split the view.",
                    boxes.len(),
                    crate::layout::MOST_BOXES
                ),
            ));
        }
        let places = crate::layout::arrange(&sizes, &edges, direction);
        let view_size = properties
            .iter()
            .find(|(key, _)| key == "size")
            .and_then(|(_, value)| pair(Some(value)))
            .unwrap_or([1920, 1080]);
        // Centered in the view when it fits, otherwise from the margin.
        let start = |room: i64, extent: i64| {
            if extent + 2 * LAYOUT_MARGIN <= room {
                (room - extent) / 2
            } else {
                LAYOUT_MARGIN
            }
        };
        let origin = [
            start(view_size[0], places.extent[0]),
            start(view_size[1], places.extent[1]),
        ];
        for (k, &i) in boxes.iter().enumerate() {
            if property(&appearances[i], "at").is_none() {
                appearances[i].placed = Some(Placed {
                    at: [origin[0] + places.at[k][0], origin[1] + places.at[k][1]],
                    size: sizes[k],
                });
            }
        }
        // A route holds only between two boxes drawn where the layout put them.
        for ((&i, &(from, to)), route) in connectors.iter().zip(&edges).zip(places.routes) {
            let laid = |k: usize| appearances[boxes[k]].placed.is_some();
            if let Some(points) = route
                && laid(from)
                && laid(to)
            {
                appearances[i].route = Some(
                    points
                        .into_iter()
                        .map(|[x, y]| [origin[0] + x, origin[1] + y])
                        .collect(),
                );
            }
        }
    }

    /// The fields of a mapping other than `skip`, each typed by its schema, in the order of
    /// the schema with the keys it does not know after, in the order written: the order of the
    /// canonical form, so that a document and its formatted text give the same bytes.
    fn properties(
        &self,
        node: &Node,
        schema: Option<&ObjectSchema>,
        skip: &[&str],
    ) -> Vec<(String, PropertyValue)> {
        let mut entries: Vec<_> = node
            .entries()
            .unwrap_or_default()
            .iter()
            .filter(|entry| !skip.contains(&entry.key.name.as_str()))
            .collect();
        if let Some(schema) = schema {
            entries.sort_by_key(|entry| {
                schema
                    .fields
                    .iter()
                    .position(|field| field.name == entry.key.name)
                    .unwrap_or(schema.fields.len())
            });
        }
        entries
            .into_iter()
            .map(|entry| {
                let ty = schema
                    .and_then(|schema| schema.field(&entry.key.name))
                    .map(|field| field.ty);
                (entry.key.name.clone(), self.typed(&entry.value, ty))
            })
            .collect()
    }

    /// A value typed by the schema, which has checked it.
    fn typed(&self, node: &Node, ty: Option<Type>) -> PropertyValue {
        let scalar = node.scalar().map(|scalar| scalar.value.as_str());
        let as_text = || PropertyValue::Text(self.written(node));
        match (ty, node.items()) {
            (Some(Type::Point | Type::Size | Type::Region | Type::Range), Some(items)) => {
                PropertyValue::List(
                    items
                        .iter()
                        .map(|item| self.typed(item, Some(Type::NumberOrExpression)))
                        .collect(),
                )
            }
            (Some(Type::Points | Type::Bends), Some(items)) => PropertyValue::List(
                items
                    .iter()
                    .map(|item| self.typed(item, Some(Type::Range)))
                    .collect(),
            ),
            (_, Some(items)) => {
                PropertyValue::List(items.iter().map(|item| self.typed(item, None)).collect())
            }
            (Some(Type::Expression | Type::NumberOrExpression), None)
                if scalar.is_some_and(|text| text.starts_with('=')) =>
            {
                scalar
                    .and_then(crate::expression::Binding::of)
                    .map_or_else(as_text, PropertyValue::Expression)
            }
            (
                Some(Type::Number | Type::Length | Type::Percent | Type::NumberOrExpression),
                None,
            ) => number(node).map_or_else(as_text, PropertyValue::Number),
            (Some(Type::Angle), None) => scalar
                .and_then(|value| value.strip_suffix("deg"))
                .and_then(|degrees| degrees.parse().ok())
                .map_or_else(as_text, PropertyValue::Number),
            (Some(Type::Duration), None) => scalar
                .and_then(milliseconds)
                .map_or_else(as_text, |ms| PropertyValue::Number(f64::from(ms))),
            _ => as_text(),
        }
    }

    /// A value as written: the text of a scalar, or the source of a collection.
    fn written(&self, node: &Node) -> String {
        node.scalar().map_or_else(
            || node.span.text(self.source).to_owned(),
            |scalar| scalar.value.clone(),
        )
    }

    /// The entities a view shows, in the order of its appearances.
    fn entities_of(&self, view: &str) -> Vec<&'a str> {
        list(self.root, "views")
            .iter()
            .find(|candidate| text(candidate, "id") == Some(view))
            .map(|view| {
                list(view, "appearances")
                    .iter()
                    .filter_map(|appearance| text(appearance, "entity"))
                    .collect()
            })
            .unwrap_or_default()
    }

    fn story(&mut self, story: &'a Node) -> Option<Story> {
        let id = text(story, "id")?.to_owned();
        let scenes = list(story, "scenes");
        let entry = self.entry_views(scenes);
        let lowered = scenes
            .iter()
            .enumerate()
            .filter_map(|(at, scene)| {
                let actions = format!(
                    "stories/{id}/scenes/{}/actions",
                    crate::transaction::segment_of(scene, at)
                );
                let timeline = self.scene(scene, entry[at].clone(), true, &actions);
                // A scene that names its view starts in it; another starts where it is entered.
                let start = text(scene, "view").map_or(entry[at].view, Known::View);
                Some(Scene {
                    id: text(scene, "id")?.to_owned(),
                    title: owned(scene, "title"),
                    view: start.view(),
                    duration_ms: timeline.end_ms,
                    steps: timeline.steps,
                    checkpoints: timeline.checkpoints,
                    next: successors(scenes, at)
                        .into_iter()
                        .filter_map(|next| text(&scenes[next], "id").map(str::to_owned))
                        .collect(),
                    choices: list(scene, "choices")
                        .iter()
                        .filter_map(|choice| {
                            Some(Choice {
                                label: owned(choice, "label")?,
                                scene: owned(choice, "scene")?,
                            })
                        })
                        .collect(),
                    from_checkpoint: owned(scene, "from-checkpoint"),
                })
            })
            .collect();
        Some(Story {
            id,
            title: owned(story, "title"),
            scenes: lowered,
        })
    }

    /// The view at the start of each scene, followed through the story until nothing
    /// changes, as the semantic pass follows states.
    fn entry_views(&mut self, scenes: &'a [Node]) -> Vec<Entry<'a>> {
        let unknown = Entry {
            view: Known::Unknown,
            above: Vec::new(),
        };
        walk(
            scenes,
            Entry {
                view: Known::Nothing,
                above: Vec::new(),
            },
            unknown.clone(),
            &unknown,
            |at, entered| {
                let timeline = self.scene(&scenes[at], entered.clone(), false, "");
                Entry {
                    view: timeline.view,
                    above: timeline.above,
                }
            },
            Entry::merge,
        )
    }

    /// Lay out the actions of a scene from the view it is entered in, each step naming the
    /// path of its action under `actions`. With `report`, the diagnostics of the pass are kept.
    fn scene(
        &mut self,
        scene: &'a Node,
        entered: Entry<'a>,
        report: bool,
        actions: &str,
    ) -> Timeline<'a> {
        // A scene that names its view starts in it, out of every dive.
        let (view, above) = match text(scene, "view") {
            Some(named) => (Known::View(named), Vec::new()),
            None => (entered.view, entered.above),
        };
        let mut timeline = Timeline {
            steps: Vec::new(),
            checkpoints: Vec::new(),
            view,
            above,
            open: None,
            end_ms: 0,
            camera: None,
        };
        timeline.end_ms = self.sequence(list(scene, "actions"), 0, &mut timeline, report, actions);
        timeline
    }

    /// Lay out actions one after another from `start`, and return the time they end. `path`
    /// is the path of the list that holds them.
    fn sequence(
        &mut self,
        actions: &'a [Node],
        start: u32,
        timeline: &mut Timeline<'a>,
        report: bool,
        path: &str,
    ) -> u32 {
        actions
            .iter()
            .enumerate()
            .fold(start, |at, (index, action)| {
                let item = item_path(path, action, index);
                self.action(action, at, timeline, report, &item)
            })
    }

    /// Lay out one action at `start`, whose path is `path`, and return the time it ends.
    fn action(
        &mut self,
        action: &'a Node,
        start: u32,
        timeline: &mut Timeline<'a>,
        report: bool,
        path: &str,
    ) -> u32 {
        let Some(entry) = action.entries().and_then(<[_]>::first) else {
            return start;
        };
        let written = Written {
            name: entry.key.name.as_str(),
            value: &entry.value,
        };
        match written.name {
            "wait" => start.saturating_add(written.duration().unwrap_or_default()),
            "checkpoint" => {
                if let Some(id) = written.field("id").and_then(Node::scalar) {
                    timeline.checkpoints.push(Checkpoint {
                        id: id.value.clone(),
                        at_ms: start,
                    });
                }
                start
            }
            "together" => {
                let children = written.field("actions").and_then(Node::items);
                let list = written.list_path(path);
                children
                    .unwrap_or_default()
                    .iter()
                    .enumerate()
                    .map(|(index, child)| {
                        let item = item_path(&list, child, index);
                        self.action(child, start, timeline, report, &item)
                    })
                    .max()
                    .unwrap_or(start)
            }
            "then" => {
                let children = written.field("actions").and_then(Node::items);
                let list = written.list_path(path);
                self.sequence(children.unwrap_or_default(), start, timeline, report, &list)
            }
            _ => {
                let Some((action, by_direction)) = self.step(&written, timeline, report) else {
                    return start;
                };
                let by_action = match &action {
                    Action::OpenHook { .. } | Action::CloseHook { .. } => CALLOUT_DURATION_MS,
                    Action::Transition {
                        effect: Effect::Dive | Effect::Rise,
                        ..
                    } => DIVE_DURATION_MS,
                    _ => DEFAULT_DURATION_MS,
                };
                let duration_ms = written.duration().unwrap_or(by_action);
                timeline.steps.push(Step {
                    start_ms: start,
                    duration_ms,
                    easing: written.easing().unwrap_or(by_direction),
                    action,
                    source: (!path.is_empty() && written.value.span.start < self.generated_from)
                        .then(|| path.to_owned()),
                });
                start.saturating_add(duration_ms)
            }
        }
    }

    /// The action of a step, with its easing by direction: ease-out for what enters,
    /// ease-in for what leaves, ease-in-out for what moves or changes on screen.
    fn step(
        &mut self,
        written: &Written<'a>,
        timeline: &mut Timeline<'a>,
        report: bool,
    ) -> Option<(Action, Easing)> {
        let value = written.value;
        let targets = || written.words("target");
        let lowered = match written.name {
            "reveal" => (Action::Reveal { targets: targets() }, Easing::EaseOut),
            "hide" => (Action::Hide { targets: targets() }, Easing::EaseIn),
            "spotlight" => (Action::Spotlight { targets: targets() }, Easing::EaseInOut),
            "zoom" => {
                timeline.camera = Some(true);
                (Action::Zoom { targets: targets() }, Easing::EaseInOut)
            }
            "pan" => {
                if report && timeline.camera == Some(false) {
                    self.diagnostics.push(Diagnostic::new(
                        "LCL-L002",
                        Severity::Warning,
                        value.span,
                        "This pan keeps the camera where it is: after a transition the whole view is shown, and a pan moves only a camera that a zoom has set. Zoom first, or remove the pan.".to_owned(),
                    ));
                }
                (Action::Pan { targets: targets() }, Easing::EaseInOut)
            }
            "fade" => {
                let to = written.field("to").and_then(number).unwrap_or_default();
                let targets = targets();
                (Action::Fade { targets, to }, Easing::EaseInOut)
            }
            "move" => {
                let point = written
                    .field("to")
                    .and_then(Node::items)
                    .unwrap_or_default();
                let at = |index: usize| point.get(index).and_then(number).unwrap_or_default();
                let to = [at(0), at(1)];
                (
                    Action::Move {
                        targets: targets(),
                        to,
                    },
                    Easing::EaseInOut,
                )
            }
            "set-state" => {
                let target = text(value, "target")?.to_owned();
                let state = text(value, "state")?.to_owned();
                (Action::SetState { target, state }, Easing::EaseInOut)
            }
            "set" => {
                let signal = text(value, "signal")?.to_owned();
                let to = self.typed(value.get("to")?, Some(Type::NumberOrExpression));
                (Action::Set { signal, to }, Easing::EaseInOut)
            }
            "transition" => {
                let to = text(value, "to")?;
                let action = self.transition(value, to, timeline, report);
                (action, Easing::EaseInOut)
            }
            "open" => {
                let hook = written.field("hook").and_then(Node::scalar)?;
                return self.open(&hook.value, timeline);
            }
            "close" => return self.close(timeline),
            _ => return None,
        };
        Some(lowered)
    }

    fn transition(
        &mut self,
        value: &'a Node,
        to: &'a str,
        timeline: &mut Timeline<'a>,
        report: bool,
    ) -> Action {
        let from = timeline.view;
        timeline.view = Known::View(to);
        timeline.camera = Some(false);
        // A transition leaves every dive and closes the callout.
        timeline.above.clear();
        timeline.open = None;
        let written = value.get("effect");
        let from = match from {
            Known::View(before) => Some(before),
            _ => None,
        };
        let effect = match written
            .and_then(Node::scalar)
            .map(|scalar| scalar.value.as_str())
        {
            Some("crossfade") => return transition(from, to, Effect::Crossfade, Vec::new()),
            Some("zoom") => return transition(from, to, Effect::Zoom, Vec::new()),
            Some("cut") => return transition(from, to, Effect::Cut, Vec::new()),
            _ => Effect::Morph,
        };
        let Some(before) = from else {
            // The view before depends on the path; the player matches the entities.
            return transition(None, to, effect, Vec::new());
        };
        let matched = self.shared(before, to);
        if !matched.is_empty() {
            return transition(from, to, Effect::Morph, matched);
        }
        // A morph the author asked for is reported; one taken by default is not.
        if report && let Some(written) = written {
            self.diagnostics.push(Diagnostic::new(
                "LCL-L001",
                Severity::Info,
                written.span,
                format!("No entity appears in both `{before}` and `{to}`, so this morph plays as a crossfade."),
            ));
        }
        transition(from, to, Effect::Crossfade, matched)
    }

    /// The entities both views show, in the order of `to`.
    fn shared(&self, before: &str, to: &str) -> Vec<String> {
        let shown: BTreeSet<&str> = self.entities_of(before).into_iter().collect();
        let mut matched: Vec<String> = Vec::new();
        for entity in self.entities_of(to) {
            if shown.contains(entity) && !matched.iter().any(|seen| seen == entity) {
                matched.push(entity.to_owned());
            }
        }
        matched
    }

    /// The identifier of the view `id` as the document writes it, or as a drill-down of a
    /// BPMN view names it.
    fn view_named(&self, id: &str) -> Option<&'a str> {
        let sources: &'a Sources = self.sources;
        list(self.root, "views")
            .iter()
            .filter_map(|view| text(view, "id"))
            .find(|written| *written == id)
            .or_else(|| {
                sources
                    .drills()
                    .iter()
                    .map(|drill| drill.target.as_str())
                    .find(|target| *target == id)
            })
    }

    /// `open` of the hook `name` of the view on screen: a callout, or a dive into its view.
    /// A hook the view does not have was reported by the semantic pass, and lowers to nothing.
    fn open(&self, name: &str, timeline: &mut Timeline<'a>) -> Option<(Action, Easing)> {
        let Known::View(view) = timeline.view else {
            return None;
        };
        let hook = self.hooks.get(view)?.iter().find(|hook| hook.id == name)?;
        if hook.kind != HookKind::Dive {
            timeline.open = Some((view.to_owned(), hook.id.clone()));
            let action = Action::OpenHook {
                view: view.to_owned(),
                hook: hook.id.clone(),
            };
            return Some((action, Easing::EaseOut));
        }
        let to = self.view_named(&hook.target)?;
        timeline.open = None;
        timeline.above.push((view, hook.id.clone()));
        timeline.view = Known::View(to);
        timeline.camera = Some(false);
        let action = anchored(
            transition(Some(view), to, Effect::Dive, self.shared(view, to)),
            hook.region,
        );
        Some((action, Easing::EaseInOut))
    }

    /// `close`: the callout open, otherwise a rise out of the last dive. Nothing open was
    /// reported by the semantic pass, and lowers to nothing.
    fn close(&self, timeline: &mut Timeline<'a>) -> Option<(Action, Easing)> {
        if let Some((view, hook)) = timeline.open.take() {
            return Some((Action::CloseHook { view, hook }, Easing::EaseIn));
        }
        let Known::View(from) = timeline.view else {
            return None;
        };
        let (parent, hook) = timeline.above.pop()?;
        let region = self
            .hooks
            .get(parent)?
            .iter()
            .find(|candidate| candidate.id == hook)?
            .region;
        timeline.view = Known::View(parent);
        timeline.camera = Some(false);
        let action = anchored(
            transition(Some(from), parent, Effect::Rise, self.shared(from, parent)),
            region,
        );
        Some((action, Easing::EaseInOut))
    }
}

/// A transition with the region of the hook it dives into or rises to.
fn anchored(action: Action, region: [i64; 4]) -> Action {
    match action {
        Action::Transition {
            from,
            to,
            effect,
            matched,
            reduced,
            ..
        } => Action::Transition {
            from,
            to,
            effect,
            matched,
            reduced,
            anchor: Some(region),
        },
        other => other,
    }
}

/// The path of an item of the list at `list`, named by the rule of transactions: an empty
/// `list` stays empty, for a layout whose steps are not kept.
fn item_path(list: &str, item: &Node, index: usize) -> String {
    if list.is_empty() {
        String::new()
    } else {
        format!("{list}/{}", crate::transaction::segment_of(item, index))
    }
}

#[cfg(test)]
mod tests {
    use super::{Action, Effect, REDUCED_DURATION_MS, milliseconds};

    /// Every effect the language accepts lowers with a reduced form in which nothing moves, so
    /// that a new effect cannot enter without one. This test is what the roadmap's "a
    /// transition with no reduced-motion form" asks of milestone 3: the didactic pass has no
    /// such finding, because none can happen (design 20, decision 4).
    #[test]
    fn every_effect_of_the_language_has_a_reduced_form() {
        for effect in crate::schema::definition::EFFECTS {
            let source = format!(
                "lcl: 1.0\ndocument:\n  id: x\n  title: y\nviews:\n  - id: first\n    kind: canvas\n  - id: second\n    kind: canvas\nstories:\n  - id: main\n    scenes:\n      - id: one\n        view: first\n        actions:\n          - transition: {{to: second, effect: {effect}}}\n"
            );
            let plan = crate::compile(&source).plan.expect("a plan");
            let Action::Transition { reduced, .. } = &plan.stories[0].scenes[0].steps[0].action
            else {
                panic!("{effect}: not a transition")
            };
            assert!(
                matches!(reduced.effect, Effect::Cut | Effect::Crossfade)
                    && reduced.duration_ms <= REDUCED_DURATION_MS,
                "{effect}: {reduced:?}"
            );
        }
    }

    #[test]
    fn a_duration_is_read_in_milliseconds() {
        assert_eq!(milliseconds("800ms"), Some(800));
        assert_eq!(milliseconds("1.2s"), Some(1_200));
        assert_eq!(milliseconds("0.25ms"), Some(0));
        assert_eq!(milliseconds("5000000s"), None);
    }
}
