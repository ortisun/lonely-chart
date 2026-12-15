//! The reader of Mermaid files: a strict subset of the flowchart and the sequence diagram,
//! read by the compiler itself, with no Mermaid library (design 23, decision record 29).
//!
//! A view of kind `mermaid` names a file of its package. The compiler reads it with
//! [`read`], which gives a [`Diagram`] of nodes and edges, or of participants, messages and
//! notes, and the [`Finding`]s of what it refused, dropped or changed. [`place`] then gives
//! each part its place, so that lowering emits the parts as native appearances of the plan:
//! a node is a box that can be revealed, spotlit and morphed like any other.
//!
//! The reader works from an allowlist. What is outside it is dropped and reported, never
//! rewritten: a `click`, a link, an `%%{init}%%` directive, a style. No text of the file ever
//! reaches markup or a style sheet: a label is plain text, which the player writes with
//! `textContent`.
//!
//! ```
//! let reading = lcl::mermaid::read("flowchart LR\n  a[Ask] --> b{Valid?}\n  b -->|yes| c(Store)\n");
//! let diagram = reading.diagram.expect("a flowchart");
//! let names: Vec<&str> = diagram.nodes.iter().map(|node| node.id.as_str()).collect();
//! assert_eq!(names, ["a", "b", "c"]);
//! assert_eq!(diagram.edges[1].address(), "b>c");
//! assert_eq!(diagram.edges[1].label.as_deref(), Some("yes"));
//! assert!(reading.findings.is_empty());
//!
//! // A click is dropped, with a finding that names it.
//! let reading = lcl::mermaid::read("flowchart TD\n  a --> b\n  click a \"https://example.com\"\n");
//! assert_eq!(reading.findings[0].problem.what(), "`click`");
//! ```

mod flowchart;
pub(crate) mod label;
mod place;
mod sequence;

pub use crate::drawing::{Head, Line, Part, PartKind, Placed, Shape};
pub use place::place;

/// The largest Mermaid file the compiler reads, in bytes: the same as a bundle holds.
pub const MAX_BYTES: usize = 1024 * 1024;
/// The most lines a Mermaid file may have.
pub const MAX_LINES: usize = 10_000;
/// The longest line, in bytes.
pub const MAX_LINE_BYTES: usize = 8 * 1024;
/// The most nodes a flowchart may have: the most boxes automatic layout arranges as a graph.
pub const MAX_NODES: usize = crate::layout::MOST_BOXES;
/// The most edges a flowchart may have, counted after `&` is expanded.
pub const MAX_EDGES: usize = 2_000;
/// The most participants a sequence diagram may have.
pub const MAX_PARTICIPANTS: usize = 64;
/// The most messages and notes a sequence diagram may have.
pub const MAX_MESSAGES: usize = 2_000;
/// The longest label, in characters, after it is cleaned.
pub const MAX_LABEL_CHARS: usize = 500;
/// The longest name of a node or a participant, in bytes.
pub const MAX_ID_BYTES: usize = 64;

/// A diagram the reader understood.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Diagram {
    /// A flowchart and its direction, or a sequence diagram.
    pub kind: Kind,
    /// The nodes of a flowchart, in the order of their first mention.
    pub nodes: Vec<Node>,
    /// The edges of a flowchart, in the order written, `&` expanded from left to right.
    pub edges: Vec<Edge>,
    /// The participants of a sequence diagram: those declared, in their order, then those a
    /// message or a note brings, in the order they come.
    pub participants: Vec<Participant>,
    /// The messages and the notes of a sequence diagram, from the top down.
    pub rows: Vec<Row>,
    /// Whether the messages are numbered (`autonumber`).
    pub autonumber: bool,
    /// The title the file gives, if any, for a reader of the screen.
    pub title: Option<String>,
    /// The description the file gives with `accDescr`, if any.
    pub description: Option<String>,
}

/// The kind of a diagram.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Kind {
    /// A `flowchart` or a `graph`, with the way its edges point.
    Flowchart(crate::layout::Direction),
    /// A `sequenceDiagram`.
    Sequence,
}

/// A node of a flowchart.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Node {
    /// Its name in the source, such as `validation`.
    pub id: String,
    /// Its label, cleaned, or None when the source gives the name alone.
    pub label: Option<String>,
    /// The shape it is drawn with.
    pub shape: Shape,
}

/// An edge of a flowchart.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Edge {
    /// The name of the node it leaves.
    pub from: String,
    /// The name of the node it enters.
    pub to: String,
    /// Its rank among the edges from `from` to `to`, from 1.
    pub count: usize,
    /// How many edges go from `from` to `to`.
    pub of: usize,
    /// Its label, cleaned.
    pub label: Option<String>,
    /// How its line is drawn.
    pub line: Line,
    /// What its end is drawn with.
    pub head: Head,
}

impl Edge {
    /// Its address: `from>to`, and `#count` after it when more than one edge goes from
    /// `from` to `to`.
    #[must_use]
    pub fn address(&self) -> String {
        address(&self.from, &self.to, self.count, self.of)
    }
}

/// A participant of a sequence diagram.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Participant {
    /// Its name in the source, such as `api`.
    pub id: String,
    /// The label after `as`, cleaned, if any.
    pub label: Option<String>,
    /// Whether it is an `actor`, drawn as an ellipse.
    pub actor: bool,
}

/// A row of a sequence diagram: a message or a note.
#[derive(Clone, Debug, PartialEq, Eq)]
pub enum Row {
    /// A message from a participant to another, or to itself.
    Message(Message),
    /// A note beside a participant or over one or two.
    Note(Note),
}

/// A message of a sequence diagram.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Message {
    /// The name of the participant that sends it.
    pub from: String,
    /// The name of the participant that receives it.
    pub to: String,
    /// Its rank among the messages from `from` to `to`, from 1.
    pub count: usize,
    /// How many messages go from `from` to `to`.
    pub of: usize,
    /// Its text, cleaned.
    pub label: Option<String>,
    /// Solid for a call, dashed for a reply.
    pub line: Line,
    /// Its arrowhead.
    pub head: Head,
}

impl Message {
    /// Its address: `from>to`, and `#count` after it when more than one message goes from
    /// `from` to `to`.
    #[must_use]
    pub fn address(&self) -> String {
        address(&self.from, &self.to, self.count, self.of)
    }
}

/// A note of a sequence diagram.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Note {
    /// The participants it stands by: one, or two for `over a,b`.
    pub over: Vec<String>,
    /// Where it stands: `left of`, `right of` or `over`.
    pub side: Side,
    /// Its text, cleaned.
    pub label: String,
}

/// Where a note stands.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Side {
    /// `left of`.
    Left,
    /// `right of`.
    Right,
    /// `over`.
    Over,
}

/// The address of an edge or a message: `from>to`, then `#count` when `of`, the number of
/// links from `from` to `to`, is more than one. A document then names which one it means.
///
/// ```
/// assert_eq!(lcl::mermaid::address("api", "db", 1, 1), "api>db");
/// assert_eq!(lcl::mermaid::address("api", "db", 1, 2), "api>db#1");
/// assert_eq!(lcl::mermaid::address("api", "db", 2, 2), "api>db#2");
/// ```
#[must_use]
pub fn address(from: &str, to: &str, count: usize, of: usize) -> String {
    if of <= 1 {
        format!("{from}>{to}")
    } else {
        format!("{from}>{to}#{count}")
    }
}

/// What the reader gives for a file: the diagram, unless a finding is an error, and every
/// finding.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Reading {
    /// The diagram, when no finding is an error.
    pub diagram: Option<Diagram>,
    /// What the reader refused, dropped or changed, in the order of the lines.
    pub findings: Vec<Finding>,
}

/// One thing the reader refused, dropped or changed.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Finding {
    /// The line of the file, from 1.
    pub line: usize,
    /// What it is.
    pub problem: Problem,
}

/// The kinds of finding, each reported with its own code by the resolution pass.
#[derive(Clone, Debug, PartialEq, Eq)]
pub enum Problem {
    /// Something the reader does not draw and whose loss would change what the diagram says,
    /// such as a subgraph or an `alt` block (`LCL-R034`, an error).
    Unsupported(String),
    /// A line the reader cannot read, or would read differently from Mermaid (`LCL-R035`,
    /// an error).
    Unreadable(String),
    /// A name that is refused (`LCL-R036`, an error).
    Name(String),
    /// A limit passed (`LCL-R037`, an error).
    Limit(String),
    /// Something dropped, which the diagram does not need to say what it says (`LCL-R038`,
    /// a warning): the words name it, such as `` `click` ``.
    Dropped(&'static str),
    /// A label shown differently from how Mermaid would show it (`LCL-R039`, a warning).
    Label(&'static str),
}

impl Problem {
    /// True for a finding that refuses the file.
    #[must_use]
    pub const fn is_error(&self) -> bool {
        matches!(
            self,
            Self::Unsupported(_) | Self::Unreadable(_) | Self::Name(_) | Self::Limit(_)
        )
    }

    /// The words that say what it is about.
    #[must_use]
    pub fn what(&self) -> &str {
        match self {
            Self::Unsupported(what)
            | Self::Unreadable(what)
            | Self::Name(what)
            | Self::Limit(what) => what,
            Self::Dropped(what) | Self::Label(what) => what,
        }
    }
}

/// The Mermaid files of a document's views, as the resolution pass read them, for lowering.
#[derive(Clone, Debug, Default, PartialEq, Eq)]
pub struct Sources {
    views: std::collections::HashMap<String, Source>,
    /// The images the hooks show, checked and cleaned, by path (design 30, decision 17).
    images: std::collections::BTreeMap<String, crate::image::Image>,
    /// The hooks no line of the document writes: a collapsed subprocess of a BPMN view that
    /// dives into its own diagram, parents before their children (design 30, decision 12).
    drills: Vec<Drill>,
}

/// A hook of a BPMN view that no line of the document writes: a collapsed subprocess whose
/// file has a diagram for it dives into a view drawn from that diagram (design 30, decision
/// 12). The view is named `<view>.<subprocess>` and has no appearance of its own; its parts
/// are in [`Sources::get`] under that name.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Drill {
    /// The view the subprocess is drawn in: a view of the document, or the view of another
    /// drill-down.
    pub view: String,
    /// The address of the subprocess, which is also the hook's name.
    pub part: String,
    /// The view it dives into, `<view of the document>.<subprocess>`.
    pub target: String,
    /// The name of the subprocess, the title of the view it dives into.
    pub title: String,
    /// The `source` of the view of the document the file is read for.
    pub span: crate::span::Span,
}

/// What became of the Mermaid file of one view.
#[derive(Clone, Debug, PartialEq, Eq)]
pub enum Source {
    /// The file was read and its parts placed.
    Placed(Placed),
    /// The package gave the path of the file and not its text, as a browser that passes a
    /// list of paths: the view is lowered with a note that says so.
    NotGiven(String),
}

impl Sources {
    /// What became of the Mermaid file of the view `view`, if it was read.
    #[must_use]
    pub fn get(&self, view: &str) -> Option<&Source> {
        self.views.get(view)
    }

    pub(crate) fn insert(&mut self, view: &str, source: Source) {
        self.views.insert(view.to_owned(), source);
    }

    /// The image at `path` that a hook shows, checked and cleaned, if it was read.
    #[must_use]
    pub fn image(&self, path: &str) -> Option<&crate::image::Image> {
        self.images.get(path)
    }

    /// Every image read, by path.
    pub fn images(&self) -> impl Iterator<Item = (&str, &crate::image::Image)> {
        self.images
            .iter()
            .map(|(path, image)| (path.as_str(), image))
    }

    pub(crate) fn insert_image(&mut self, path: &str, image: crate::image::Image) {
        self.images.insert(path.to_owned(), image);
    }

    /// The hooks of the drill-downs of BPMN views, parents before their children.
    #[must_use]
    pub fn drills(&self) -> &[Drill] {
        &self.drills
    }

    pub(crate) fn push_drill(&mut self, drill: Drill) {
        self.drills.push(drill);
    }
}

/// The diagram kinds of Mermaid the reader knows and refuses by name.
const OTHER_KINDS: &[&str] = &[
    "classDiagram",
    "classDiagram-v2",
    "stateDiagram",
    "stateDiagram-v2",
    "erDiagram",
    "gantt",
    "pie",
    "journey",
    "gitGraph",
    "mindmap",
    "timeline",
    "quadrantChart",
    "requirementDiagram",
    "C4Context",
    "C4Container",
    "C4Component",
    "C4Dynamic",
    "C4Deployment",
    "sankey-beta",
    "xychart-beta",
    "block-beta",
    "packet-beta",
    "kanban",
    "architecture-beta",
    "zenuml",
    "radar-beta",
    "treemap-beta",
];

/// The lines of a file after its front matter, its directives and its comments, each with
/// its number from 1. The findings of what was dropped on the way are pushed to `findings`.
pub(crate) struct Lines<'a> {
    pub(crate) lines: Vec<(usize, &'a str)>,
    pub(crate) title: Option<String>,
}

fn lines<'a>(text: &'a str, findings: &mut Vec<Finding>) -> Option<Lines<'a>> {
    let all: Vec<&str> = text.lines().collect();
    if all.len() > MAX_LINES {
        findings.push(Finding {
            line: MAX_LINES + 1,
            problem: Problem::Limit(format!(
                "the file has {} lines, more than the {MAX_LINES} a Mermaid file may have",
                all.len()
            )),
        });
        return None;
    }
    let mut kept = Vec::new();
    let mut title = None;
    let mut number = 0;
    let mut rest = all.iter();
    // Front matter: `---`, YAML, `---`, before the diagram. Only a title is kept from it.
    if all
        .iter()
        .find(|line| !line.trim().is_empty())
        .map(|line| line.trim())
        == Some("---")
    {
        let mut opened = false;
        for line in rest.by_ref() {
            number += 1;
            let trimmed = line.trim();
            if trimmed == "---" {
                if opened {
                    break;
                }
                opened = true;
                continue;
            }
            if !opened {
                continue;
            }
            if let Some(value) = trimmed.strip_prefix("title:") {
                title = Some(value.trim().trim_matches('"').to_owned());
            } else if !line.starts_with([' ', '\t']) && !trimmed.is_empty() {
                findings.push(Finding {
                    line: number,
                    problem: Problem::Dropped("front matter other than `title`, such as `config`"),
                });
            }
        }
    }
    for line in rest {
        number += 1;
        if line.len() > MAX_LINE_BYTES {
            findings.push(Finding {
                line: number,
                problem: Problem::Limit(format!(
                    "the line has {} bytes, more than the {MAX_LINE_BYTES} a line may have",
                    line.len()
                )),
            });
            return None;
        }
        let trimmed = line.trim();
        if trimmed.starts_with("%%{") {
            findings.push(Finding {
                line: number,
                problem: Problem::Dropped("a `%%{init}%%` directive"),
            });
            continue;
        }
        if trimmed.is_empty() || trimmed.starts_with("%%") {
            continue;
        }
        kept.push((number, trimmed));
    }
    Some(Lines { lines: kept, title })
}

/// Read a Mermaid file: a flowchart or a sequence diagram of the subset of design 23.
///
/// The file is read line by line, with no expression that backtracks, and every count is
/// checked against its limit before anything grows past it.
///
/// ```
/// let reading = lcl::mermaid::read("sequenceDiagram\n  api->>db: SELECT\n  db-->>api: rows\n");
/// let diagram = reading.diagram.expect("a sequence diagram");
/// assert_eq!(diagram.participants.len(), 2);
/// let reading = lcl::mermaid::read("gantt\n  title A plan\n");
/// assert!(reading.diagram.is_none());
/// assert!(reading.findings[0].problem.is_error());
/// ```
#[must_use]
pub fn read(text: &str) -> Reading {
    let mut findings = Vec::new();
    let diagram = lines(text, &mut findings).and_then(|lines| {
        let Some(&(number, first)) = lines.lines.first() else {
            findings.push(Finding {
                line: 1,
                problem: Problem::Unreadable(
                    "the file has no diagram: its first line names none, such as `flowchart LR` or `sequenceDiagram`".to_owned(),
                ),
            });
            return None;
        };
        let word = first
            .split(|c: char| c.is_whitespace() || c == ';')
            .next()
            .unwrap_or("");
        let mut body = lines.lines[1..].to_vec();
        let mut diagram = match word {
            "flowchart" | "graph" => {
                // A flowchart may go on after its direction on the same line: `graph LR; a`.
                let (header, rest) = first.split_once(';').unwrap_or((first, ""));
                if !rest.trim().is_empty() {
                    body.insert(0, (number, rest.trim()));
                }
                flowchart::read(number, header, &body, &mut findings)
            }
            "sequenceDiagram" => sequence::read(&body, &mut findings),
            _ if OTHER_KINDS.contains(&word) => {
                findings.push(Finding {
                    line: number,
                    problem: Problem::Unsupported(format!(
                        "a `{word}` diagram: the reader draws flowcharts and sequence diagrams"
                    )),
                });
                None
            }
            _ => {
                findings.push(Finding {
                    line: number,
                    problem: Problem::Unreadable(format!(
                        "`{}` names no diagram; a Mermaid file starts with `flowchart LR` or `sequenceDiagram`",
                        label::shown(word)
                    )),
                });
                None
            }
        }?;
        if diagram.title.is_none() {
            diagram.title = lines.title;
        }
        Some(diagram)
    });
    findings.sort_by_key(|finding| finding.line);
    let failed = findings.iter().any(|finding| finding.problem.is_error());
    Reading {
        diagram: if failed { None } else { diagram },
        findings,
    }
}

/// Check a name of a node or a participant: ASCII letters, digits and `_`, at most
/// [`MAX_ID_BYTES`], and not a word Mermaid keeps for itself.
pub(crate) fn check_name(name: &str) -> Result<(), String> {
    if name.is_empty() {
        return Err("a name is missing".to_owned());
    }
    if name.len() > MAX_ID_BYTES {
        return Err(format!(
            "the name `{}…` has {} bytes, more than the {MAX_ID_BYTES} a name may have",
            label::shown(name).chars().take(20).collect::<String>(),
            name.len()
        ));
    }
    if !name.bytes().all(|b| b.is_ascii_alphanumeric() || b == b'_') {
        return Err(format!(
            "the name `{}` has a character other than an ASCII letter, a digit or `_`; give it an ASCII name and put the text in its label",
            label::shown(name)
        ));
    }
    if matches!(
        name,
        "end" | "subgraph" | "graph" | "flowchart" | "class" | "style" | "click"
    ) {
        return Err(format!(
            "`{name}` is a word Mermaid keeps for itself, not a name; choose another name"
        ));
    }
    Ok(())
}

/// Keep the first name of each spelling that differs only in case, and refuse the others.
pub(crate) fn check_cases<'a>(
    names: impl Iterator<Item = (&'a str, usize)>,
    findings: &mut Vec<Finding>,
) {
    let mut seen: std::collections::HashMap<String, &str> = std::collections::HashMap::new();
    for (name, line) in names {
        let folded = name.to_ascii_lowercase();
        match seen.get(&folded) {
            Some(first) if *first != name => findings.push(Finding {
                line,
                problem: Problem::Name(format!(
                    "`{name}` and `{first}` differ only in case, so a document could name the wrong one; rename one of them"
                )),
            }),
            Some(_) => {}
            None => {
                seen.insert(folded, name);
            }
        }
    }
}

#[cfg(test)]
mod tests;
