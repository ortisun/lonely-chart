//! The places of the parts of a diagram (design 23, section 4).
//!
//! A flowchart is laid out by [`crate::layout::arrange`], the layout of canvas views, in the
//! direction the file gives, so its edges get orthogonal routes. A sequence diagram is laid
//! out in a fixed way: the participants in a row at the top, each with its lifeline under
//! it, and the messages and the notes in rows from the top down, as time goes down.
//!
//! The compiler has no fonts, so the width of a label is estimated from its number of
//! characters, as the player sizes its letters: about 0.56 of their size wide.

use std::collections::HashMap;

use super::{Diagram, Kind, Row, Shape, Side};

/// How the line of a link is drawn.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Line {
    /// A solid line: `-->` in a flowchart, `->>` in a sequence diagram.
    Solid,
    /// A dashed line: `-.->` in a flowchart, a reply `-->>` in a sequence diagram.
    Dashed,
    /// A thick line: `==>`.
    Thick,
}

impl Line {
    /// The word the plan writes for it.
    #[must_use]
    pub const fn word(self) -> &'static str {
        match self {
            Self::Solid => "solid",
            Self::Dashed => "dashed",
            Self::Thick => "thick",
        }
    }
}

/// What the end of a link is drawn with.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Head {
    /// A filled arrowhead: `-->`, `->>`.
    Arrow,
    /// An open arrowhead, for an asynchronous message: `-)`.
    Open,
    /// A cross: `-x`.
    Cross,
    /// Nothing: `---`, `->`.
    None,
}

impl Head {
    /// The word the plan writes for it.
    #[must_use]
    pub const fn word(self) -> &'static str {
        match self {
            Self::Arrow => "arrow",
            Self::Open => "open",
            Self::Cross => "cross",
            Self::None => "none",
        }
    }
}

/// The kinds of part of a diagram.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum PartKind {
    /// A node of a flowchart.
    Node,
    /// An edge of a flowchart.
    Edge,
    /// A participant of a sequence diagram, with its lifeline.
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
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Part {
    /// What it is.
    pub kind: PartKind,
    /// Its address in the source: the name of a node or a participant, `from>to` or
    /// `from>to#n` for an edge or a message, `note-n` for the n-th note.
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
    /// The addresses of the two parts a link joins, from and to.
    pub joins: Option<[String; 2]>,
    /// How the line of a link is drawn.
    pub line: Line,
    /// What the end of a link is drawn with.
    pub head: Head,
    /// For a participant, the length of its lifeline under its box.
    pub lifeline: Option<i64>,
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

/// The width of a letter of a box's label, in scene units, as the player draws it at 24.
const LETTER: i64 = 14;
/// The width of a letter of a link's label, which the player draws at 22.
const LINK_LETTER: i64 = 13;
/// The height of a box.
const BOX_HEIGHT: i64 = 80;
/// The height of a row of a sequence diagram.
const ROW: i64 = 70;
/// The least gap between two participants.
const COLUMN_GAP: i64 = 80;

fn letters(text: &str) -> i64 {
    i64::try_from(text.chars().count()).unwrap_or(i64::MAX / 64)
}

/// The size of a box that shows `text` in `shape`.
fn box_size(text: &str, shape: Shape) -> [i64; 2] {
    let width = letters(text) * LETTER + 60;
    let round = |value: i64| (value + 19) / 20 * 20;
    match shape {
        // The label of a diamond or an ellipse stands in its middle, where it is narrower.
        Shape::Diamond => [round(width * 3 / 2).clamp(200, 560), 140],
        Shape::Ellipse => [round(width * 5 / 4).clamp(180, 480), 100],
        Shape::Note => [round(width).clamp(140, 420), 56],
        Shape::Rectangle | Shape::Rounded => [round(width).clamp(160, 420), BOX_HEIGHT],
    }
}

fn boxed(
    kind: PartKind,
    address: &str,
    text: &str,
    shape: Shape,
    at: [i64; 2],
    size: [i64; 2],
) -> Part {
    Part {
        kind,
        address: address.to_owned(),
        text: text.to_owned(),
        shape: Some(shape),
        at,
        size,
        route: Vec::new(),
        joins: None,
        line: super::Line::Solid,
        head: super::Head::None,
        lifeline: None,
    }
}

/// Give each part of a diagram its place.
///
/// ```
/// let diagram = lcl::mermaid::read("flowchart LR\n  a --> b\n").diagram.expect("read");
/// let placed = lcl::mermaid::place(&diagram);
/// let [a, b, edge] = placed.parts.as_slice() else { panic!() };
/// assert!(b.at[0] > a.at[0] + a.size[0]); // b stands to the right of a
/// assert_eq!(edge.joins, Some(["a".to_owned(), "b".to_owned()]));
/// assert_eq!(edge.route.first(), Some(&[a.at[0] + a.size[0], a.at[1] + a.size[1] / 2]));
/// ```
#[must_use]
pub fn place(diagram: &Diagram) -> Placed {
    match diagram.kind {
        Kind::Flowchart(direction) => flowchart(diagram, direction),
        Kind::Sequence => sequence(diagram),
    }
}

fn flowchart(diagram: &Diagram, direction: crate::layout::Direction) -> Placed {
    let texts: Vec<&str> = diagram
        .nodes
        .iter()
        .map(|node| node.label.as_deref().unwrap_or(&node.id))
        .collect();
    let sizes: Vec<[i64; 2]> = diagram
        .nodes
        .iter()
        .zip(&texts)
        .map(|(node, text)| box_size(text, node.shape))
        .collect();
    let index: HashMap<&str, usize> = diagram
        .nodes
        .iter()
        .enumerate()
        .map(|(i, node)| (node.id.as_str(), i))
        .collect();
    let edges: Vec<(usize, usize)> = diagram
        .edges
        .iter()
        .map(|edge| (index[edge.from.as_str()], index[edge.to.as_str()]))
        .collect();
    // An edge's label stands over the half of the gap where the edge enters its box, so the
    // gap grows to twice the longest label, within reason.
    let longest = diagram
        .edges
        .iter()
        .filter_map(|edge| edge.label.as_deref().map(letters))
        .max()
        .unwrap_or(0);
    let gap = if longest == 0 {
        crate::layout::LAYER_GAP
    } else {
        (2 * longest * LINK_LETTER + 80).clamp(crate::layout::LAYER_GAP + 40, 400)
    };
    let places = crate::layout::arrange_spaced(&sizes, &edges, direction, gap);
    let mut parts: Vec<Part> = diagram
        .nodes
        .iter()
        .enumerate()
        .map(|(i, node)| {
            boxed(
                PartKind::Node,
                &node.id,
                texts[i],
                node.shape,
                places.at[i],
                sizes[i],
            )
        })
        .collect();
    let mut extent = places.extent;
    for ((edge, &(from, to)), route) in diagram.edges.iter().zip(&edges).zip(places.routes) {
        let route = match route {
            Some(route) => route,
            // An edge from a node to itself loops out of its side and back.
            None if from == to => {
                let [x, y] = places.at[from];
                let [w, h] = sizes[from];
                extent[0] = extent[0].max(x + w + 50);
                vec![
                    [x + w, y + h / 3],
                    [x + w + 40, y + h / 3],
                    [x + w + 40, y + 2 * h / 3],
                    [x + w, y + 2 * h / 3],
                ]
            }
            None => Vec::new(),
        };
        parts.push(Part {
            kind: PartKind::Edge,
            address: edge.address(),
            text: edge.label.clone().unwrap_or_default(),
            shape: None,
            at: [0, 0],
            size: [0, 0],
            route,
            joins: Some([edge.from.clone(), edge.to.clone()]),
            line: edge.line,
            head: edge.head,
            lifeline: None,
        });
    }
    Placed { parts, extent }
}

#[allow(clippy::too_many_lines)]
fn sequence(diagram: &Diagram) -> Placed {
    let participants = &diagram.participants;
    let texts: Vec<&str> = participants
        .iter()
        .map(|p| p.label.as_deref().unwrap_or(&p.id))
        .collect();
    let sizes: Vec<[i64; 2]> = participants
        .iter()
        .zip(&texts)
        .map(|(p, text)| {
            let shape = if p.actor {
                Shape::Ellipse
            } else {
                Shape::Rectangle
            };
            let [w, _] = box_size(text, shape);
            [w.min(360), BOX_HEIGHT]
        })
        .collect();
    let column: HashMap<&str, usize> = participants
        .iter()
        .enumerate()
        .map(|(i, p)| (p.id.as_str(), i))
        .collect();
    // The labels of the messages, numbered when the file asks for it.
    let mut number = 0;
    let labels: Vec<String> = diagram
        .rows
        .iter()
        .map(|row| match row {
            Row::Message(message) => {
                number += 1;
                let text = message.label.clone().unwrap_or_default();
                if diagram.autonumber {
                    if text.is_empty() {
                        number.to_string()
                    } else {
                        format!("{number}. {text}")
                    }
                } else {
                    text
                }
            }
            Row::Note(note) => note.label.clone(),
        })
        .collect();
    // The middle of each column, from the left: far enough from the one before for both
    // boxes, and for the label of every message between it and a column before it.
    let mut middle: Vec<i64> = Vec::with_capacity(participants.len());
    for k in 0..participants.len() {
        let mut at = if k == 0 {
            sizes[0][0] / 2
        } else {
            middle[k - 1] + sizes[k - 1][0] / 2 + sizes[k][0] / 2 + COLUMN_GAP
        };
        for (row, label) in diagram.rows.iter().zip(&labels) {
            if let Row::Message(message) = row {
                let (a, b) = (column[message.from.as_str()], column[message.to.as_str()]);
                let (low, high) = (a.min(b), a.max(b));
                if high == k && low < k {
                    at = at.max(middle[low] + letters(label) * LINK_LETTER + 60);
                }
            }
        }
        middle.push(at);
    }
    let mut parts: Vec<Part> = participants
        .iter()
        .enumerate()
        .map(|(i, p)| {
            let shape = if p.actor {
                Shape::Ellipse
            } else {
                Shape::Rectangle
            };
            boxed(
                PartKind::Participant,
                &p.id,
                texts[i],
                shape,
                [middle[i] - sizes[i][0] / 2, 0],
                sizes[i],
            )
        })
        .collect();
    let mut links = Vec::new();
    let mut y = BOX_HEIGHT + ROW;
    let mut notes = 0;
    for (row, label) in diagram.rows.iter().zip(labels) {
        match row {
            Row::Message(message) => {
                let (a, b) = (column[message.from.as_str()], column[message.to.as_str()]);
                let route = if a == b {
                    // A message to itself loops out to the right and back, a row and a half.
                    let x = middle[a];
                    let points = vec![[x, y], [x + 60, y], [x + 60, y + 34], [x, y + 34]];
                    y += ROW / 2;
                    points
                } else {
                    vec![[middle[a], y], [middle[b], y]]
                };
                links.push(Part {
                    kind: PartKind::Message,
                    address: message.address(),
                    text: label,
                    shape: None,
                    at: [0, 0],
                    size: [0, 0],
                    route,
                    joins: Some([message.from.clone(), message.to.clone()]),
                    line: message.line,
                    head: message.head,
                    lifeline: None,
                });
            }
            Row::Note(note) => {
                notes += 1;
                let [width, height] = box_size(&label, Shape::Note);
                let first = middle[column[note.over[0].as_str()]];
                let last = note
                    .over
                    .last()
                    .map_or(first, |name| middle[column[name.as_str()]]);
                let (left, width) = match note.side {
                    Side::Right => (first + 16, width),
                    Side::Left => (first - 16 - width, width),
                    Side::Over => {
                        let span = (last - first).abs() + 80;
                        let width = width.max(span);
                        (i64::midpoint(first, last) - width / 2, width)
                    }
                };
                parts.push(boxed(
                    PartKind::Note,
                    &format!("note-{notes}"),
                    &label,
                    Shape::Note,
                    [left, y - height / 2],
                    [width, height],
                ));
            }
        }
        y += ROW;
    }
    let bottom = y - ROW / 2;
    for part in parts.iter_mut().filter(|p| p.kind == PartKind::Participant) {
        part.lifeline = Some(bottom - BOX_HEIGHT);
    }
    parts.extend(links);
    // A note to the left of the first column may stand left of zero: move everything right.
    let least = parts
        .iter()
        .flat_map(|p| std::iter::once(p.at[0]).chain(p.route.iter().map(|q| q[0])))
        .min()
        .unwrap_or(0)
        .min(0);
    let mut width = 0;
    for part in &mut parts {
        if part.shape.is_some() {
            part.at[0] -= least;
            width = width.max(part.at[0] + part.size[0]);
        }
        for point in &mut part.route {
            point[0] -= least;
            width = width.max(point[0] + 60);
        }
    }
    Placed {
        parts,
        extent: [width, bottom],
    }
}
