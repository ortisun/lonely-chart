//! The parts of a drawing a view is drawn from, and the readers of the files of drawing tools
//! (design 30, decision record 47).
//!
//! A view of kind `mermaid`, `drawio`, `excalidraw` or `bpmn` is drawn from a file of its
//! package. Each format has a reader that gives the same thing: [`Placed`], the [`Part`]s of
//! the drawing with their places, their addresses and their tags, so that binding, lowering
//! and drawing are shared. A Mermaid file is placed by [`crate::mermaid::place`]; the other
//! formats hold their own places, which their readers take from the file.
//!
//! Every reader works from an allowlist: what it knows is drawn, what is on its list of
//! things to drop is dropped with a [`Finding`], and anything else is refused. No text of a
//! file reaches markup or a style sheet: a label is plain text, which the player writes with
//! `textContent`.
//!
//! ```
//! let file = r#"<mxfile><diagram name="Page-1" id="p1"><mxGraphModel><root>
//!   <mxCell id="0"/><mxCell id="1" parent="0"/>
//!   <UserObject label="Gateway" tags="gateway edge-service" id="gw">
//!     <mxCell style="rounded=1;whiteSpace=wrap;html=1;" vertex="1" parent="1">
//!       <mxGeometry x="100" y="100" width="120" height="60" as="geometry"/>
//!     </mxCell>
//!   </UserObject>
//! </root></mxGraphModel></diagram></mxfile>"#;
//! let reading = lcl::drawing::drawio::read(file, None);
//! let placed = reading.placed.expect("a page");
//! assert_eq!(placed.parts[0].address, "gw");
//! assert_eq!(placed.parts[0].tags, ["gateway", "edge-service"]);
//! assert_eq!(placed.parts[0].shape.map(lcl::drawing::Shape::word), Some("rounded"));
//! ```

pub mod bpmn;
pub mod drawio;
pub mod excalidraw;
mod geometry;
pub(crate) mod tags;

/// The shapes of the parts of a diagram, as the player draws them.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Shape {
    /// A rectangle: Mermaid's `id` and `[text]`, a Draw.io vertex, and the shapes a reader
    /// does not draw, drawn as rectangles with a warning.
    Rectangle,
    /// A box with rounded corners: Mermaid's `(text)` and `([text])`, Draw.io's `rounded=1`.
    Rounded,
    /// An ellipse: Mermaid's `((text))` and an `actor`, Draw.io's `ellipse`.
    Ellipse,
    /// A diamond, a decision: Mermaid's `{text}`, Draw.io's `rhombus`.
    Diamond,
    /// A note: of a sequence diagram, or Draw.io's `shape=note`.
    Note,
    /// Text with no shape around it.
    Text,
    /// A frame that holds other parts, with its title: a Draw.io container or swimlane.
    Frame,
    /// A cylinder, a store of data: Draw.io's `shape=cylinder3` or `shape=datastore`, a
    /// BPMN data store.
    Cylinder,
    /// A circle: a BPMN event, whose [`Border`] says which.
    Circle,
    /// A page with a folded corner: a BPMN data object.
    Page,
    /// An open bracket at the left of its text: a BPMN text annotation.
    Bracket,
}

impl Shape {
    /// The word the plan writes for it.
    #[must_use]
    pub const fn word(self) -> &'static str {
        match self {
            Self::Rectangle => "rectangle",
            Self::Rounded => "rounded",
            Self::Ellipse => "ellipse",
            Self::Diamond => "diamond",
            Self::Note => "note",
            Self::Text => "text",
            Self::Frame => "frame",
            Self::Cylinder => "cylinder",
            Self::Circle => "circle",
            Self::Page => "page",
            Self::Bracket => "bracket",
        }
    }
}

/// How the outline of a box is drawn, when a notation gives its outline a meaning, as BPMN
/// does: a start event is thin, an end event thick, an intermediate event double (design 30,
/// decision 5).
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Border {
    /// One thin line: a start event.
    Thin,
    /// One thick line: an end event, a call activity.
    Thick,
    /// Two thin lines: an intermediate event, a transaction.
    Double,
    /// One dashed line: a start event that does not interrupt, a group.
    Dashed,
    /// One dotted line: an event subprocess.
    Dotted,
    /// Two dashed lines: an intermediate event that does not interrupt.
    DashedDouble,
}

impl Border {
    /// The word the plan writes for it.
    #[must_use]
    pub const fn word(self) -> &'static str {
        match self {
            Self::Thin => "thin",
            Self::Thick => "thick",
            Self::Double => "double",
            Self::Dashed => "dashed",
            Self::Dotted => "dotted",
            Self::DashedDouble => "dashed-double",
        }
    }
}

/// Where a frame writes its title: at its top, or along its left side, as a BPMN pool or
/// lane does.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Side {
    /// Along the top, read from left to right.
    Top,
    /// Along the left side, read from bottom to top.
    Left,
}

impl Side {
    /// The word the plan writes for it.
    #[must_use]
    pub const fn word(self) -> &'static str {
        match self {
            Self::Top => "top",
            Self::Left => "left",
        }
    }
}

/// The markers of BPMN a part may carry, a closed set (design 30, contract 2): an event's
/// definition, `-catch` outlined and `-throw` filled; a gateway's kind; a task's kind, at its
/// top-left corner; an activity's loop, instances, compensation, collapsed subprocess or ad
/// hoc subprocess, at its bottom; and a data object's input or output.
pub const MARKERS: &[&str] = &[
    "message-catch",
    "message-throw",
    "timer-catch",
    "error-catch",
    "error-throw",
    "escalation-catch",
    "escalation-throw",
    "cancel-catch",
    "cancel-throw",
    "compensate-catch",
    "compensate-throw",
    "conditional-catch",
    "link-catch",
    "link-throw",
    "signal-catch",
    "signal-throw",
    "terminate-throw",
    "multiple-catch",
    "multiple-throw",
    "parallel-multiple-catch",
    "exclusive",
    "parallel",
    "inclusive",
    "event-based",
    "complex",
    "user-task",
    "service-task",
    "send-task",
    "receive-task",
    "manual-task",
    "business-rule-task",
    "script-task",
    "loop",
    "parallel-instances",
    "sequential-instances",
    "compensation",
    "collapsed",
    "ad-hoc",
    "data-input",
    "data-output",
];

/// How the line of a link is drawn.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum Line {
    /// A solid line: `-->` in a flowchart, `->>` in a sequence diagram.
    #[default]
    Solid,
    /// A dashed line: `-.->` in a flowchart, a reply `-->>` in a sequence diagram, Draw.io's
    /// `dashed=1`.
    Dashed,
    /// A dotted line: Draw.io's `dashed=1` with a pattern of short dashes.
    Dotted,
    /// A thick line: `==>`, or a Draw.io line of a width of 3 or more.
    Thick,
}

impl Line {
    /// The word the plan writes for it.
    #[must_use]
    pub const fn word(self) -> &'static str {
        match self {
            Self::Solid => "solid",
            Self::Dashed => "dashed",
            Self::Dotted => "dotted",
            Self::Thick => "thick",
        }
    }
}

/// What an end of a link is drawn with (design 30, contract 2).
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum Head {
    /// A filled arrowhead: `-->`, `->>`, Draw.io's `classic`.
    Arrow,
    /// An open arrowhead, two strokes: `-)`, Draw.io's `open`.
    Open,
    /// A filled triangle: Draw.io's `block`.
    Triangle,
    /// A hollow triangle, as UML's inheritance: Draw.io's `block` with no fill.
    HollowTriangle,
    /// A filled diamond, as UML's composition.
    Diamond,
    /// A hollow diamond, as UML's aggregation.
    HollowDiamond,
    /// A filled circle.
    Circle,
    /// A hollow circle.
    HollowCircle,
    /// A bar across the line.
    Bar,
    /// A slash across the line.
    Slash,
    /// A cross: `-x`.
    Cross,
    /// Nothing: `---`, `->`.
    #[default]
    None,
}

impl Head {
    /// The word the plan writes for it.
    #[must_use]
    pub const fn word(self) -> &'static str {
        match self {
            Self::Arrow => "arrow",
            Self::Open => "open",
            Self::Triangle => "triangle",
            Self::HollowTriangle => "hollow-triangle",
            Self::Diamond => "diamond",
            Self::HollowDiamond => "hollow-diamond",
            Self::Circle => "circle",
            Self::HollowCircle => "hollow-circle",
            Self::Bar => "bar",
            Self::Slash => "slash",
            Self::Cross => "cross",
            Self::None => "none",
        }
    }
}

/// The kinds of part of a diagram.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum PartKind {
    /// A box: a node of a flowchart, a shape of a drawing.
    #[default]
    Node,
    /// A line between parts: an edge of a flowchart, a connector of a drawing.
    Edge,
    /// A participant of a sequence diagram.
    Participant,
    /// A message of a sequence diagram.
    Message,
    /// A note of a sequence diagram.
    Note,
}

impl PartKind {
    /// The word the plan writes for it.
    #[must_use]
    pub const fn word(self) -> &'static str {
        match self {
            Self::Node => "node",
            Self::Edge => "edge",
            Self::Participant => "participant",
            Self::Message => "message",
            Self::Note => "note",
        }
    }

    /// True for a link between two other parts: an edge or a message.
    #[must_use]
    pub const fn is_link(self) -> bool {
        matches!(self, Self::Edge | Self::Message)
    }
}

/// One part of a diagram, with its place.
#[derive(Clone, Debug, Default, PartialEq, Eq)]
pub struct Part {
    /// What it is.
    pub kind: PartKind,
    /// Its address in the source: in a Mermaid file the name of a node or a participant,
    /// `from>to` or `from>to#n` for an edge or a message, `note-n` for the n-th note; in a
    /// drawing, the file's own identifier of the part.
    pub address: String,
    /// The text it shows: its label, otherwise its name; empty for a link with no label.
    pub text: String,
    /// The shape of a box; `None` for a link.
    pub shape: Option<Shape>,
    /// The top-left corner of a box, from the top-left corner of the diagram.
    pub at: [i64; 2],
    /// The width and the height of a box; zero for a link.
    pub size: [i64; 2],
    /// The points a link passes through, from its first end to its last.
    pub route: Vec<[i64; 2]>,
    /// The addresses of the two parts a link joins, from and to; `None` for a box, and for a
    /// line of a drawing with an end that joins no part.
    pub joins: Option<[String; 2]>,
    /// How the line of a link is drawn.
    pub line: Line,
    /// What the last end of a link is drawn with.
    pub head: Head,
    /// What the first end of a link is drawn with.
    pub tail: Head,
    /// For a participant, the length of its lifeline under its box.
    pub lifeline: Option<i64>,
    /// The tags its file gives it, in lowercase, in the order written (design 30,
    /// decision 8).
    pub tags: Vec<String>,
    /// The box of its label when the label stands apart from the part: the label of a line
    /// of a drawing, or of a BPMN event, gateway or data, under it, as `at` and `size`.
    pub label: Option<([i64; 2], [i64; 2])>,
    /// How its outline is drawn, when its notation gives the outline a meaning; `None` for
    /// the theme's outline.
    pub border: Option<Border>,
    /// Its markers, words of [`MARKERS`], in the order they are drawn.
    pub markers: Vec<&'static str>,
    /// Where a frame writes its title, when not at its top.
    pub title: Option<Side>,
}

/// The parts of a diagram with their places, and the size of the drawing.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Placed {
    /// The boxes first, in the order of the source, then the links, in the order of the
    /// source.
    pub parts: Vec<Part>,
    /// The width and the height of the drawing.
    pub extent: [i64; 2],
}

/// One thing a reader of a drawing refused, dropped or changed (design 30, decision 5).
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Finding {
    /// The line of the file it is about, from 1, or 0 for the file as a whole.
    pub line: usize,
    /// The address of the part it is about, if it is about one.
    pub address: Option<String>,
    /// What it is.
    pub problem: Problem,
}

/// The kinds of finding of a reader of a drawing, each reported with its own code by the
/// resolution pass.
#[derive(Clone, Debug, PartialEq, Eq)]
pub enum Problem {
    /// Something the reader does not draw and whose loss would change what the drawing says
    /// (`LCL-R081`, an error).
    Unsupported(String),
    /// A file or a part the reader cannot read (`LCL-R082`, an error).
    Unreadable(String),
    /// An identifier or a tag a document cannot name (`LCL-R083`, a warning): the part is
    /// drawn, and the words say why it cannot be named.
    Name(String),
    /// A limit passed (`LCL-R084`, an error).
    Limit(String),
    /// Something dropped, which the drawing does not need to say what it says (`LCL-R085`,
    /// a warning, one for each kind in a view): what the part has, which finishes "The part
    /// has …", and how it is drawn, which finishes "It is …".
    Dropped(&'static str, &'static str),
}

impl Problem {
    /// True for a finding that refuses the file.
    #[must_use]
    pub const fn is_error(&self) -> bool {
        matches!(
            self,
            Self::Unsupported(_) | Self::Unreadable(_) | Self::Limit(_)
        )
    }
}

/// What a reader gives for a file: the parts, unless a finding is an error, and every
/// finding.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Reading {
    /// The parts of the page or the diagram read, with their places.
    pub placed: Option<Placed>,
    /// What the reader refused, dropped or changed.
    pub findings: Vec<Finding>,
    /// The addresses two parts share: a document that names one is refused, since it could
    /// not say which part it means (design 30, decision 6).
    pub shared: Vec<String>,
    /// The collapsed subprocesses of a BPMN diagram that the file draws in a diagram of
    /// their own, the drill-downs a modeler writes, in the order of the parts, each read:
    /// each dives into its diagram by itself (design 30, decision 12). Empty for the other
    /// formats.
    pub drill_downs: Vec<DrillDown>,
}

/// A collapsed subprocess of a BPMN diagram and the diagram the file draws inside it.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct DrillDown {
    /// The address of the subprocess in the diagram that shows it collapsed.
    pub address: String,
    /// Its own diagram, read as a view's is, with its own drill-downs.
    pub reading: Reading,
}

/// The longest address of a part a document can name, in bytes.
pub const MAX_ADDRESS_BYTES: usize = 128;
/// The most parts a page or a diagram may have.
pub const MAX_PARTS: usize = 2_000;
/// The most points a line may pass through.
pub const MAX_LINE_POINTS: usize = 500;
/// The most points a whole drawing may hold.
pub const MAX_POINTS: usize = 20_000;
/// The longest label, in characters, after it is cleaned.
pub const MAX_LABEL_CHARS: usize = 500;
/// The deepest nesting of parts inside parts.
pub const MAX_NESTING: usize = 32;
/// The most pages or diagrams a file may have.
pub const MAX_PAGES: usize = 64;
/// The farthest a coordinate, a width or a height may be from zero.
pub const MAX_COORDINATE: f64 = 1_000_000.0;
/// The most elements a file of XML may hold, counted while it is read.
pub const MAX_ELEMENTS: usize = 50_000;

/// True when `address` is one a document can write: at most [`MAX_ADDRESS_BYTES`] bytes of
/// letters, digits, `_`, `.`, `:` and `-`.
///
/// ```
/// assert!(lcl::drawing::nameable("WIyWlLk6GJQsqaUBKTNV-1"));
/// assert!(lcl::drawing::nameable("Activity_0x9k2"));
/// assert!(!lcl::drawing::nameable("a cell"));
/// assert!(!lcl::drawing::nameable(""));
/// ```
#[must_use]
pub fn nameable(address: &str) -> bool {
    !address.is_empty()
        && address.len() <= MAX_ADDRESS_BYTES
        && address
            .bytes()
            .all(|byte| byte.is_ascii_alphanumeric() || matches!(byte, b'_' | b'.' | b':' | b'-'))
}

/// An identifier of a file as a message may quote it: its control characters escaped and at
/// most 64 characters of it, so a hostile identifier cannot write to a terminal.
pub(crate) fn quoted(identifier: &str) -> String {
    let mut out = String::new();
    for (count, c) in identifier.chars().enumerate() {
        if count == 64 {
            out.push('…');
            break;
        }
        if c.is_control() || crate::mermaid::label::hidden(c) {
            out.extend(c.escape_unicode());
        } else {
            out.push(c);
        }
    }
    out
}

/// A number of a drawing, already checked to be within [`MAX_COORDINATE`] of zero or the
/// sum of a few such, rounded to a whole number once, when a part is written.
pub(crate) trait Whole {
    fn whole(self) -> i64;
}

impl Whole for f64 {
    #[allow(clippy::cast_possible_truncation)]
    fn whole(self) -> i64 {
        self.round() as i64
    }
}

/// A refusal of the reader of XML as a finding of a drawing: a document type, a limit of the
/// reader, or XML that is broken. `advice` ends the words about a document type, saying that
/// the drawing's tool writes none.
pub(crate) fn refused(refusal: &crate::xml::read::Refusal, advice: &str) -> Problem {
    let message = refusal.message.trim_end_matches('.');
    match refusal.code {
        "LCL-P019" => Problem::Unreadable(format!(
            "it declares a document type, which a drawing may not: a document type can make a small file expand without bound or read other files of the machine. {advice}"
        )),
        // Nested too deep, too large, a text too long.
        "LCL-P011" | "LCL-P012" | "LCL-P013" => Problem::Limit(message.to_owned()),
        _ => Problem::Unreadable(format!("its XML is broken: {message}")),
    }
}

/// Move every part so that the drawing's bounds start at zero, at `scale` times the size of
/// the file, and give its extent. A label keeps its size and its middle moves.
pub(crate) fn settle(mut parts: Vec<Part>, scale: i64) -> Placed {
    let mut low = [i64::MAX, i64::MAX];
    let mut high = [i64::MIN, i64::MIN];
    let mut take = |[x, y]: [i64; 2]| {
        low = [low[0].min(x), low[1].min(y)];
        high = [high[0].max(x), high[1].max(y)];
    };
    for part in &parts {
        if part.kind.is_link() {
            part.route.iter().copied().for_each(&mut take);
        } else {
            take(part.at);
            take([part.at[0] + part.size[0], part.at[1] + part.size[1]]);
        }
        if let Some((at, size)) = part.label {
            take(at);
            take([at[0] + size[0], at[1] + size[1]]);
        }
    }
    if parts.is_empty() {
        return Placed {
            parts,
            extent: [0, 0],
        };
    }
    let shift = |[x, y]: [i64; 2]| [(x - low[0]) * scale, (y - low[1]) * scale];
    for part in &mut parts {
        if !part.kind.is_link() {
            part.at = shift(part.at);
            part.size = [part.size[0] * scale, part.size[1] * scale];
        }
        part.route = part.route.iter().copied().map(shift).collect();
        if let Some((at, size)) = part.label {
            let [x, y] = shift([at[0] + size[0] / 2, at[1] + size[1] / 2]);
            part.label = Some(([x - size[0] / 2, y - size[1] / 2], size));
        }
    }
    Placed {
        parts,
        extent: [(high[0] - low[0]) * scale, (high[1] - low[1]) * scale],
    }
}

/// A plain label as text: its lines kept, each with its runs of spaces made one, its hidden
/// characters removed, and empty lines dropped. The player wraps each line to its box.
pub(crate) fn plain_text(value: &str) -> String {
    value
        .split(['\n', '\r'])
        .map(|line| {
            let shown: String = line
                .chars()
                .filter(|&c| !crate::mermaid::label::hidden(c))
                .collect();
            shown.split_whitespace().collect::<Vec<_>>().join(" ")
        })
        .filter(|line| !line.is_empty())
        .collect::<Vec<_>>()
        .join("\n")
}
