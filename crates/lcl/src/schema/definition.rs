//! The schema of LCL 1.0: which keys each part of a document has, and the type of each.
//!
//! The shape is the one of design 3, contract 4. The schema is data, so the same definition
//! drives validation, the JSON Schema and the editor's completion.

/// The type a field takes. The schema, never the spelling, decides the type of a scalar
/// (design 3, contract 3).
#[derive(Clone, Copy, Debug)]
pub enum Type {
    /// Any text. Never a boolean, a number or nothing.
    Text,
    /// An identifier of the document (design 3, decision 6).
    Identifier,
    /// A name local to its part, such as a state of a component.
    Name,
    /// An identifier, or a view and an identifier joined by `/`.
    Reference,
    /// An identifier, or the alias of an import and an identifier joined by `.`, such as
    /// `networking.packet` (design 1, decision 3).
    Qualified,
    /// A version `MAJOR.MINOR.PATCH`.
    Version,
    Number,
    /// A number in scene units.
    Length,
    /// A number from 0 to 100, such as the opacity of an appearance in percent.
    Percent,
    /// A number with `ms` or `s`.
    Duration,
    /// A number with `deg`.
    Angle,
    /// A quoted hexadecimal color or a token of the theme.
    Color,
    /// `true` or `false`.
    Boolean,
    /// A path relative to the document's folder.
    Path,
    /// A text that starts with `=`.
    Expression,
    /// A number or an expression.
    NumberOrExpression,
    /// `[x, y]`, each a number or an expression.
    Point,
    /// `[width, height]`, each a number or an expression.
    Size,
    /// `[x, y, width, height]`.
    Region,
    /// `[lowest, highest]`.
    Range,
    /// The points of a line drawn by hand, each `[x, y]` of two numbers, two points or more:
    /// `[[0, 0], [12, 4]]`; in XML `0,0 12,4`, as SVG writes them.
    Points,
    /// The bends of a connector, each `[x, y]` of two numbers, one point or more:
    /// `[[600, 200]]`; in XML `600,200`, as [`Type::Points`] writes them.
    Bends,
    /// One of a fixed list of words.
    Choice(&'static [&'static str]),
    /// A reference, or a list of references.
    Targets,
    List(&'static Type),
    Object(&'static ObjectSchema),
    /// A view: an object whose fields depend on its `kind`.
    View,
    /// An action of a scene: a mapping with one key, the name of the action.
    Action,
    /// Data of plugins under their declared names.
    Extensions,
    /// A record of evidence: an object whose fields depend on its `kind` (decision record 32).
    Evidence,
    /// A path inside a repository, relative to its root (`LCL-S030`).
    RepositoryPath,
    /// The full hash of a commit (`LCL-S031`).
    Revision,
    /// `[first, last]`, lines of a file from 1 (`LCL-S032`).
    Lines,
    /// An HTTP method and a path, such as `POST /payments` (`LCL-S033`).
    Operation,
    /// An `https` address with no credentials, query or fragment (`LCL-S034`).
    Url,
    /// Names joined by `.`, such as `PaymentStore.save` (`LCL-S035`).
    Symbol,
    /// The names of a test, from the outermost group to the test: a list of one text or more.
    TestNames,
    /// Operations in the order they were sent, such as the requests a capture saw: a list of
    /// one [`Type::Operation`] or more (decision record 48).
    Operations,
}

/// The keys of one part of a document.
#[derive(Debug)]
pub struct ObjectSchema {
    /// The name of the part, as a message says it: `document`, `entity`, `scene`.
    pub name: &'static str,
    pub fields: &'static [Field],
}

#[derive(Debug)]
pub struct Field {
    pub name: &'static str,
    pub ty: Type,
    pub required: bool,
    /// One of the few keys that matter first: the inspector shows it before the others, and
    /// an agent sets it first (design 2, decision 4).
    pub basic: bool,
}

impl Field {
    /// The same field, marked basic.
    const fn basic(self) -> Self {
        Self {
            basic: true,
            ..self
        }
    }
}

impl ObjectSchema {
    #[must_use]
    pub fn field(&self, name: &str) -> Option<&'static Field> {
        let fields: &'static [Field] = self.fields;
        fields.iter().find(|field| field.name == name)
    }
}

const fn required(name: &'static str, ty: Type) -> Field {
    Field {
        name,
        ty,
        required: true,
        basic: false,
    }
}

const fn optional(name: &'static str, ty: Type) -> Field {
    Field {
        name,
        ty,
        required: false,
        basic: false,
    }
}

pub const EASINGS: &[&str] = &["linear", "ease-in", "ease-out", "ease-in-out"];
pub const SHAPES: &[&str] = &["rectangle", "ellipse", "diamond", "text", "line"];
/// How a connector runs between its boxes: in a straight line, at right angles, or in a curve
/// that leaves and enters as an elbow does.
pub const CONNECTORS: &[&str] = &["straight", "elbow", "curved"];
/// A side of a box where an end of a connector leaves or arrives, fixed rather than chosen by
/// the route, as draw.io fixes an edge to a point of its shape.
pub const SIDES: &[&str] = &["top", "right", "bottom", "left"];
/// How the line of a connector or of a `line` shape is drawn: solid when absent.
pub const LINE_STYLES: &[&str] = &["solid", "dashed", "dotted"];
/// What an end of a connector or of a `line` shape is drawn with: the end of a connector has
/// an arrow when absent, its start and both ends of a line have none. Besides the arrow, the
/// open arrow and the cross of a sequence, the arrowheads of Excalidraw: a triangle, a bar, a
/// circle and a diamond, filled or in outline, and the crow's feet of an entity diagram.
pub const HEADS: &[&str] = &[
    "arrow",
    "open",
    "triangle",
    "triangle-outline",
    "bar",
    "circle",
    "circle-outline",
    "diamond",
    "diamond-outline",
    "crowfoot-one",
    "crowfoot-many",
    "crowfoot-one-or-many",
    "cross",
    "none",
];
/// Where the words of a box stand across it: in its middle when absent.
pub const TEXT_ALIGNS: &[&str] = &["left", "center", "right"];
/// Where the words of a box stand up and down: in its middle when absent, and under a drawing
/// of an asset.
pub const VERTICAL_ALIGNS: &[&str] = &["top", "middle", "bottom"];
/// The corners of a rectangle or a diamond of a canvas: round when absent, as Excalidraw draws
/// them, or sharp.
pub const EDGES: &[&str] = &["sharp", "round"];
/// How the fill of a box of a canvas is drawn: a plain color when absent, or lines of it, one
/// way or both ways, as the fills of Excalidraw.
pub const FILL_STYLES: &[&str] = &["hachure", "cross-hatch", "solid"];
/// How far the lines of a box or a connector of a canvas stray from straight, in the words of
/// Excalidraw: an architect's, clean, when absent; an artist's, drawn twice by hand; or a
/// cartoonist's, looser.
pub const SLOPPINESS: &[&str] = &["architect", "artist", "cartoonist"];
/// The family of the words of an appearance: the theme's text when absent, handwriting, or
/// letters of one width, as code is written.
pub const FONT_FAMILIES: &[&str] = &["hand-drawn", "normal", "code"];
pub const EFFECTS: &[&str] = &["morph", "crossfade", "zoom", "cut"];
pub const VIEW_KINDS: &[&str] = &["canvas", "mermaid", "drawio", "excalidraw", "bpmn", "image"];
/// The kinds of evidence (decision record 32).
pub const EVIDENCE_KINDS: &[&str] = &["source", "interface", "test", "document", "capture"];
/// How strong a claim is (decision record 32); which classes fit which kind is a rule of the
/// semantic pass.
pub const CLAIMS: &[&str] = &[
    "source-backed",
    "test-backed",
    "documented",
    "inferred",
    "unverified",
    "observed",
];
/// The ways the relations of a laid-out canvas view may point (design 8).
pub const LAYOUT_DIRECTIONS: &[&str] = &["down", "right", "up", "left"];

/// The keys of the root, in the order of the canonical form.
pub static ROOT: ObjectSchema = ObjectSchema {
    name: "the file",
    fields: &[
        required("lcl", Type::Text),
        required("document", Type::Object(&DOCUMENT)),
        optional("imports", Type::List(&Type::Object(&IMPORT))),
        optional("generated", Type::List(&Type::Object(&GENERATED))),
        optional("overrides", Type::Object(&OVERRIDES)),
        optional("repositories", Type::List(&Type::Object(&REPOSITORY))),
        optional("evidence", Type::List(&Type::Evidence)),
        optional("components", Type::List(&Type::Object(&COMPONENT))),
        optional("model", Type::Object(&MODEL)),
        optional("views", Type::List(&Type::View)),
        optional("stories", Type::List(&Type::Object(&STORY))),
        optional("ext", Type::Extensions),
    ],
};

pub static DOCUMENT: ObjectSchema = ObjectSchema {
    name: "document",
    fields: &[
        required("id", Type::Identifier),
        required("title", Type::Text).basic(),
        optional("version", Type::Version),
        optional("language", Type::Text),
    ],
};

pub static IMPORT: ObjectSchema = ObjectSchema {
    name: "import",
    fields: &[
        optional("library", Type::Text),
        optional("theme", Type::Text),
        optional("assets", Type::Text),
        required("version", Type::Version),
        optional("as", Type::Identifier),
    ],
};

/// A generated layer the document reads: `generated/<repository>.lcl` in the story's folder,
/// written only by a generator (decision record 34).
pub static GENERATED: ObjectSchema = ObjectSchema {
    name: "generated layer",
    fields: &[required("repository", Type::Identifier)],
};

/// The corrections of a document to the objects of its generated layers, each named by its
/// identifier, with only the keys it changes: the words a person reads, and whether an
/// appearance of a generated view is shown (decision record 34).
pub static OVERRIDES: ObjectSchema = ObjectSchema {
    name: "overrides",
    fields: &[
        optional("evidence", Type::List(&Type::Object(&EVIDENCE_OVERRIDE))),
        optional("model", Type::Object(&MODEL_OVERRIDES)),
        optional("views", Type::List(&Type::Object(&VIEW_OVERRIDE))),
    ],
};

pub static EVIDENCE_OVERRIDE: ObjectSchema = ObjectSchema {
    name: "override of a record",
    fields: &[
        required("id", Type::Identifier),
        optional("note", Type::Text).basic(),
    ],
};

pub static MODEL_OVERRIDES: ObjectSchema = ObjectSchema {
    name: "overrides of the model",
    fields: &[
        optional("entities", Type::List(&Type::Object(&ENTITY_OVERRIDE))),
        optional("relations", Type::List(&Type::Object(&RELATION_OVERRIDE))),
    ],
};

pub static ENTITY_OVERRIDE: ObjectSchema = ObjectSchema {
    name: "override of an entity",
    fields: &[
        required("id", Type::Identifier),
        optional("title", Type::Text).basic(),
        optional("description", Type::Text).basic(),
    ],
};

pub static RELATION_OVERRIDE: ObjectSchema = ObjectSchema {
    name: "override of a relation",
    fields: &[
        required("id", Type::Identifier),
        optional("label", Type::Text).basic(),
    ],
};

pub static VIEW_OVERRIDE: ObjectSchema = ObjectSchema {
    name: "override of a view",
    fields: &[
        required("id", Type::Identifier),
        optional(
            "appearances",
            Type::List(&Type::Object(&APPEARANCE_OVERRIDE)),
        ),
    ],
};

pub static APPEARANCE_OVERRIDE: ObjectSchema = ObjectSchema {
    name: "override of an appearance",
    fields: &[
        optional("entity", Type::Identifier),
        optional("relation", Type::Identifier),
        optional("text", Type::Text).basic(),
        optional("hidden", Type::Boolean).basic(),
    ],
};

/// A repository the evidence points into, at the revision its claims were read at.
pub static REPOSITORY: ObjectSchema = ObjectSchema {
    name: "repository",
    fields: &[
        required("id", Type::Identifier),
        optional("title", Type::Text),
        required("revision", Type::Revision),
        optional("url", Type::Url),
        optional("root", Type::RepositoryPath),
    ],
};

/// The keys every kind of evidence has, before the keys of its kind.
macro_rules! evidence_schema {
    ($name:ident, $kind:literal $(, $field:expr)* $(,)?) => {
        pub static $name: ObjectSchema = ObjectSchema {
            name: concat!("evidence of the kind `", $kind, "`"),
            fields: &[
                required("id", Type::Identifier),
                required("kind", Type::Choice(EVIDENCE_KINDS)),
                required("claim", Type::Choice(CLAIMS)),
                required("repository", Type::Identifier),
                required("path", Type::RepositoryPath),
                $($field,)*
                optional("revision", Type::Revision),
                optional("stale", Type::Revision),
                optional("note", Type::Text),
            ],
        };
    };
}

evidence_schema!(
    SOURCE_EVIDENCE,
    "source",
    required("symbol", Type::Symbol),
    optional("lines", Type::Lines),
);
evidence_schema!(
    INTERFACE_EVIDENCE,
    "interface",
    required("operation", Type::Operation)
);
evidence_schema!(TEST_EVIDENCE, "test", required("test", Type::TestNames));
evidence_schema!(DOCUMENT_EVIDENCE, "document");
// A capture of the running application (decision record 48): `path` is the file of the
// repository that holds the element, `image` the picture beside the story, `route` the page,
// `region` where the element is in the picture, and `requests` what acting on it sent.
evidence_schema!(
    CAPTURE_EVIDENCE,
    "capture",
    required("image", Type::Path),
    required("route", Type::Operation),
    optional("selector", Type::Text),
    optional("region", Type::Region),
    optional("requests", Type::Operations),
);

/// The schema of a record of evidence of a kind.
#[must_use]
pub fn evidence_schema(kind: &str) -> Option<&'static ObjectSchema> {
    match kind {
        "source" => Some(&SOURCE_EVIDENCE),
        "interface" => Some(&INTERFACE_EVIDENCE),
        "test" => Some(&TEST_EVIDENCE),
        "document" => Some(&DOCUMENT_EVIDENCE),
        "capture" => Some(&CAPTURE_EVIDENCE),
        _ => None,
    }
}

pub static COMPONENT: ObjectSchema = ObjectSchema {
    name: "component",
    fields: &[
        required("id", Type::Identifier),
        optional("title", Type::Text),
        optional("initial", Type::Name),
        required("states", Type::List(&Type::Object(&STATE))),
        optional("transitions", Type::List(&Type::Object(&TRANSITION))),
    ],
};

pub static STATE: ObjectSchema = ObjectSchema {
    name: "state",
    fields: &[required("name", Type::Name), optional("text", Type::Text)],
};

pub static TRANSITION: ObjectSchema = ObjectSchema {
    name: "transition",
    fields: &[required("from", Type::Name), required("to", Type::Name)],
};

pub static MODEL: ObjectSchema = ObjectSchema {
    name: "model",
    fields: &[
        optional("entities", Type::List(&Type::Object(&ENTITY))),
        optional("relations", Type::List(&Type::Object(&RELATION))),
        optional("signals", Type::List(&Type::Object(&SIGNAL))),
    ],
};

pub static ENTITY: ObjectSchema = ObjectSchema {
    name: "entity",
    fields: &[
        required("id", Type::Identifier),
        optional("title", Type::Text).basic(),
        optional("description", Type::Text).basic(),
        optional("component", Type::Qualified),
        optional("evidence", Type::List(&Type::Identifier)),
    ],
};

pub static RELATION: ObjectSchema = ObjectSchema {
    name: "relation",
    fields: &[
        required("id", Type::Identifier),
        required("from", Type::Reference),
        required("to", Type::Reference),
        optional("label", Type::Text).basic(),
        optional("evidence", Type::List(&Type::Identifier)),
    ],
};

pub static SIGNAL: ObjectSchema = ObjectSchema {
    name: "signal",
    fields: &[
        required("id", Type::Identifier),
        optional("initial", Type::Number),
        optional("range", Type::Range),
        optional("value", Type::Expression),
    ],
};

pub static CANVAS: ObjectSchema = ObjectSchema {
    name: "view",
    fields: &[
        required("id", Type::Identifier),
        required("kind", Type::Choice(VIEW_KINDS)),
        optional("size", Type::Size).basic(),
        optional("background", Type::Color).basic(),
        optional("layout", Type::Choice(LAYOUT_DIRECTIONS)),
        optional("appearances", Type::List(&Type::Object(&CANVAS_APPEARANCE))),
        optional("hooks", Type::List(&Type::Object(&HOOK))),
    ],
};

pub static CANVAS_APPEARANCE: ObjectSchema = ObjectSchema {
    name: "appearance",
    fields: &[
        optional("entity", Type::Reference),
        optional("relation", Type::Reference),
        optional("id", Type::Identifier),
        optional("members", Type::List(&Type::Reference)),
        optional("shape", Type::Choice(SHAPES)).basic(),
        optional("asset", Type::Qualified),
        optional("at", Type::Point).basic(),
        optional("size", Type::Size).basic(),
        optional("from", Type::Point),
        optional("to", Type::Point),
        optional("points", Type::Points),
        optional("text", Type::Text).basic(),
        optional("text-align", Type::Choice(TEXT_ALIGNS)).basic(),
        optional("vertical-align", Type::Choice(VERTICAL_ALIGNS)).basic(),
        optional("font-family", Type::Choice(FONT_FAMILIES)),
        optional("font-size", Type::Length),
        optional("fill", Type::Color).basic(),
        optional("fill-style", Type::Choice(FILL_STYLES)),
        optional("stroke", Type::Color).basic(),
        optional("stroke-width", Type::Length),
        optional("rotate", Type::Angle),
        optional("sloppiness", Type::Choice(SLOPPINESS)),
        optional("edges", Type::Choice(EDGES)),
        optional("opacity", Type::Percent),
        optional("connector", Type::Choice(CONNECTORS)),
        optional("line", Type::Choice(LINE_STYLES)),
        optional("head", Type::Choice(HEADS)),
        optional("tail", Type::Choice(HEADS)),
        optional("via", Type::Bends),
        optional("from-side", Type::Choice(SIDES)),
        optional("to-side", Type::Choice(SIDES)),
        optional("locked", Type::Boolean),
    ],
};

/// The keys a connector shows in the studio's inspector: the relation it draws, its route,
/// its line, its two ends and its color. Its place comes from the boxes it joins.
pub const CONNECTOR_KEYS: &[&str] = &[
    "relation",
    "connector",
    "line",
    "head",
    "tail",
    "stroke",
    "stroke-width",
    "via",
    "from-side",
    "to-side",
    "locked",
];

/// The keys of [`CONNECTOR_KEYS`] that only a connector takes, so that the inspector of a box
/// leaves them out: its bends and the sides it leaves and enters.
pub const CONNECTOR_ONLY: &[&str] = &["via", "from-side", "to-side"];

/// The keys of [`CONNECTOR_KEYS`] shown first, as the style bar of draw.io or Excalidraw shows
/// the route, the dashes and the arrowheads of an arrow.
pub const CONNECTOR_BASIC: &[&str] = &["connector", "line", "head", "tail", "stroke"];

/// The keys a group may have (design 6, section 8, change c): its name, its members, and the
/// look of its frame. Its place and its size come from its members, unless it is a container
/// (design 11, decision 1): then `at` and `size` give its frame, and `text` its title.
/// `locked` keeps the studio from selecting it on the canvas (design 11, decision 3).
pub const GROUP_KEYS: &[&str] = &[
    "id",
    "members",
    "shape",
    "stroke",
    "stroke-width",
    "fill",
    "at",
    "size",
    "text",
    "locked",
];

/// The one shape a group's frame takes.
pub const GROUP_SHAPE: &str = "rectangle";

pub static MERMAID: ObjectSchema = ObjectSchema {
    name: "view",
    fields: &[
        required("id", Type::Identifier),
        required("kind", Type::Choice(VIEW_KINDS)),
        required("source", Type::Path),
        optional(
            "appearances",
            Type::List(&Type::Object(&MERMAID_APPEARANCE)),
        ),
        optional("hooks", Type::List(&Type::Object(&HOOK))),
    ],
};

/// An appearance of a Mermaid view binds one part of its file (design 23): `node` names a
/// node of a flowchart or a participant of a sequence diagram, `edge` an edge or a message by
/// its address `from>to` or `from>to#n`. `id` names a part that shows no entity or relation.
pub static MERMAID_APPEARANCE: ObjectSchema = ObjectSchema {
    name: "appearance",
    fields: &[
        optional("entity", Type::Reference),
        optional("relation", Type::Reference),
        optional("id", Type::Identifier),
        optional("node", Type::Text),
        optional("edge", Type::Text),
    ],
};

/// A view drawn from a Draw.io file (design 30): `source` names the file, `page` one of its
/// pages by its name or its `id`, the first page when it writes none.
pub static DRAWIO: ObjectSchema = ObjectSchema {
    name: "view",
    fields: &[
        required("id", Type::Identifier),
        required("kind", Type::Choice(VIEW_KINDS)),
        required("source", Type::Path),
        optional("page", Type::Text),
        optional("appearances", Type::List(&Type::Object(&DRAWN_APPEARANCE))),
        optional("hooks", Type::List(&Type::Object(&HOOK))),
    ],
};

/// A view drawn from an Excalidraw file (design 30): `source` names the file, whose one
/// canvas it draws.
pub static EXCALIDRAW: ObjectSchema = ObjectSchema {
    name: "view",
    fields: &[
        required("id", Type::Identifier),
        required("kind", Type::Choice(VIEW_KINDS)),
        required("source", Type::Path),
        optional("appearances", Type::List(&Type::Object(&DRAWN_APPEARANCE))),
        optional("hooks", Type::List(&Type::Object(&HOOK))),
    ],
};

/// A view drawn from a BPMN 2.0 file (design 30): `source` names the file, and `diagram` one
/// of its diagrams by the `id` of its `BPMNDiagram` or of the element its plane draws, the
/// first by default.
pub static BPMN: ObjectSchema = ObjectSchema {
    name: "view",
    fields: &[
        required("id", Type::Identifier),
        required("kind", Type::Choice(VIEW_KINDS)),
        required("source", Type::Path),
        optional("diagram", Type::Text),
        optional("appearances", Type::List(&Type::Object(&DRAWN_APPEARANCE))),
        optional("hooks", Type::List(&Type::Object(&HOOK))),
    ],
};

/// An appearance of a view drawn from a drawing binds one part of its file (design 30,
/// decision 10): `part` names it by the file's own identifier, `tag` by a tag written in the
/// drawing's tool. `id` names a part that shows no entity or relation.
pub static DRAWN_APPEARANCE: ObjectSchema = ObjectSchema {
    name: "appearance",
    fields: &[
        optional("entity", Type::Reference),
        optional("relation", Type::Reference),
        optional("id", Type::Identifier),
        optional("part", Type::Text),
        optional("tag", Type::Identifier),
    ],
};

/// A hook of a view (design 30, decision 11): what it hangs on, `tag` or `part` of a drawn
/// view or `on`, the name of an appearance of any view, and what it opens, `view`, another
/// view drawn whole in a callout beside it, or `dive`, another view entered by a zoom into it.
/// `id` names it for `open`, its `tag`, `part` or `on` when absent.
pub static HOOK: ObjectSchema = ObjectSchema {
    name: "hook",
    fields: &[
        optional("id", Type::Text),
        optional("tag", Type::Identifier),
        optional("part", Type::Text),
        optional("on", Type::Identifier),
        optional("view", Type::Reference),
        optional("dive", Type::Reference),
        optional("image", Type::Path),
        optional("caption", Type::Text),
    ],
};

pub static IMAGE: ObjectSchema = ObjectSchema {
    name: "view",
    fields: &[
        required("id", Type::Identifier),
        required("kind", Type::Choice(VIEW_KINDS)),
        required("source", Type::Path),
        optional("appearances", Type::List(&Type::Object(&IMAGE_APPEARANCE))),
        optional("hooks", Type::List(&Type::Object(&HOOK))),
    ],
};

pub static IMAGE_APPEARANCE: ObjectSchema = ObjectSchema {
    name: "appearance",
    fields: &[
        required("entity", Type::Reference),
        required("region", Type::Region),
    ],
};

pub static STORY: ObjectSchema = ObjectSchema {
    name: "story",
    fields: &[
        required("id", Type::Identifier),
        optional("title", Type::Text).basic(),
        optional("audience", Type::Text).basic(),
        optional("loop", Type::Boolean),
        optional("objectives", Type::List(&Type::Object(&OBJECTIVE))),
        required("scenes", Type::List(&Type::Object(&SCENE))),
    ],
};

pub static OBJECTIVE: ObjectSchema = ObjectSchema {
    name: "objective",
    fields: &[
        required("id", Type::Identifier),
        required("statement", Type::Text).basic(),
    ],
};

pub static SCENE: ObjectSchema = ObjectSchema {
    name: "scene",
    fields: &[
        required("id", Type::Identifier),
        optional("title", Type::Text).basic(),
        optional("view", Type::Reference).basic(),
        optional("covers", Type::List(&Type::Reference)),
        optional("actions", Type::List(&Type::Action)),
        optional("choices", Type::List(&Type::Object(&CHOICE))),
        optional("next", Type::Reference),
        optional("from-checkpoint", Type::Reference),
    ],
};

pub static CHOICE: ObjectSchema = ObjectSchema {
    name: "choice",
    fields: &[
        required("label", Type::Text).basic(),
        required("scene", Type::Reference).basic(),
    ],
};

/// An action: its name, the field that its short form fills, and its fields.
#[derive(Debug)]
pub struct ActionSchema {
    pub name: &'static str,
    /// `reveal: pod` fills `target`; `wait: 200ms` fills `duration`.
    pub short: Option<&'static str>,
    pub object: ObjectSchema,
}

const fn action(
    name: &'static str,
    short: Option<&'static str>,
    fields: &'static [Field],
) -> ActionSchema {
    ActionSchema {
        name,
        short,
        object: ObjectSchema { name, fields },
    }
}

pub static ACTIONS: &[ActionSchema] = &[
    action(
        "reveal",
        Some("target"),
        &[
            required("target", Type::Targets),
            optional("duration", Type::Duration),
            optional("easing", Type::Choice(EASINGS)),
        ],
    ),
    action(
        "hide",
        Some("target"),
        &[
            required("target", Type::Targets),
            optional("duration", Type::Duration),
            optional("easing", Type::Choice(EASINGS)),
        ],
    ),
    action(
        "spotlight",
        Some("target"),
        &[
            required("target", Type::Targets),
            optional("duration", Type::Duration),
        ],
    ),
    action(
        "fade",
        None,
        &[
            required("target", Type::Targets),
            required("to", Type::Number),
            optional("duration", Type::Duration),
            optional("easing", Type::Choice(EASINGS)),
        ],
    ),
    action(
        "move",
        None,
        &[
            required("target", Type::Targets),
            required("to", Type::Point),
            optional("duration", Type::Duration),
            optional("easing", Type::Choice(EASINGS)),
        ],
    ),
    action(
        "zoom",
        None,
        &[
            optional("target", Type::Targets),
            optional("duration", Type::Duration),
            optional("easing", Type::Choice(EASINGS)),
        ],
    ),
    action(
        "pan",
        Some("target"),
        &[
            required("target", Type::Targets),
            optional("duration", Type::Duration),
            optional("easing", Type::Choice(EASINGS)),
        ],
    ),
    action(
        "transition",
        None,
        &[
            required("to", Type::Reference),
            optional("effect", Type::Choice(EFFECTS)),
            optional("duration", Type::Duration),
        ],
    ),
    action(
        "open",
        Some("hook"),
        &[
            required("hook", Type::Text),
            optional("duration", Type::Duration),
            optional("easing", Type::Choice(EASINGS)),
        ],
    ),
    action(
        "close",
        None,
        &[
            optional("duration", Type::Duration),
            optional("easing", Type::Choice(EASINGS)),
        ],
    ),
    action(
        "set-state",
        None,
        &[
            required("target", Type::Reference),
            required("state", Type::Name),
            optional("duration", Type::Duration),
        ],
    ),
    action(
        "set",
        None,
        &[
            required("signal", Type::Reference),
            required("to", Type::NumberOrExpression),
            optional("duration", Type::Duration),
            optional("easing", Type::Choice(EASINGS)),
        ],
    ),
    action(
        "wait",
        Some("duration"),
        &[required("duration", Type::Duration)],
    ),
    action(
        "checkpoint",
        Some("id"),
        &[required("id", Type::Identifier)],
    ),
    action(
        "together",
        Some("actions"),
        &[required("actions", Type::List(&Type::Action))],
    ),
    action(
        "then",
        Some("actions"),
        &[required("actions", Type::List(&Type::Action))],
    ),
];

#[must_use]
pub fn action_schema(name: &str) -> Option<&'static ActionSchema> {
    ACTIONS.iter().find(|action| action.name == name)
}

#[must_use]
pub fn view_schema(kind: &str) -> Option<&'static ObjectSchema> {
    match kind {
        "canvas" => Some(&CANVAS),
        "mermaid" => Some(&MERMAID),
        "drawio" => Some(&DRAWIO),
        "excalidraw" => Some(&EXCALIDRAW),
        "bpmn" => Some(&BPMN),
        "image" => Some(&IMAGE),
        _ => None,
    }
}
