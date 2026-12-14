//! The lowering of a Mermaid view (design 23): every part of its file becomes an appearance,
//! either one the document wrote, which the story reaches, or one of the backdrop.

use std::collections::{HashMap, HashSet};

use super::{Appearance, DEFAULT_SIZE, DiagramPart, LAYOUT_MARGIN, Placed, PropertyValue};
use crate::mermaid::{PartKind, Source};
use crate::syntax::Node;

/// The size of a view that writes none.
const VIEW: [i64; 2] = [1920, 1080];

/// The appearances of a Mermaid view from its file, and the size it takes when its drawing
/// needs more than 1920 by 1080.
pub(super) fn lower(
    view: &Node,
    written: Vec<Appearance>,
    source: &Source,
) -> (Vec<Appearance>, Option<[i64; 2]>) {
    match source {
        Source::Placed(placed) => parts(written, placed),
        Source::NotGiven(path) => {
            let kind = view
                .get("kind")
                .and_then(Node::scalar)
                .map_or("", |scalar| scalar.value.as_str());
            let tool = crate::resolution::drawing::DRAWN
                .iter()
                .find(|(known, ..)| *known == kind)
                .map_or("Mermaid", |(_, tool, _)| *tool);
            unread(written, path, tool)
        }
    }
}

fn text_of<'p>(appearance: &'p Appearance, key: &str) -> Option<&'p str> {
    appearance
        .properties
        .iter()
        .find_map(|(name, value)| match value {
            PropertyValue::Text(text) if name == key => Some(text.as_str()),
            _ => None,
        })
}

/// The room a drawing of `extent` takes: the view's size, grown at sixteen by nine when the
/// drawing and its margins need more, and the corner the drawing starts at, centered.
fn room(extent: [i64; 2]) -> ([i64; 2], Option<[i64; 2]>) {
    let need = [extent[0] + 2 * LAYOUT_MARGIN, extent[1] + 2 * LAYOUT_MARGIN];
    let size = if need[0] <= VIEW[0] && need[1] <= VIEW[1] {
        VIEW
    } else {
        let width = need[0].max((need[1] * 16 + 8) / 9);
        let width = (width + 15) / 16 * 16;
        [width, width / 16 * 9]
    };
    let origin = [(size[0] - extent[0]) / 2, (size[1] - extent[1]) / 2];
    (origin, (size != VIEW).then_some(size))
}

pub(super) fn parts(
    written: Vec<Appearance>,
    placed: &crate::mermaid::Placed,
) -> (Vec<Appearance>, Option<[i64; 2]>) {
    let (origin, size) = room(placed.extent);
    let links: HashSet<&str> = placed
        .parts
        .iter()
        .filter(|part| part.kind.is_link())
        .map(|part| part.address.as_str())
        .collect();
    // Each appearance the document wrote, by the address of the part it names. An edge
    // written `a>b#1` names `a>b` when the pair has one link.
    let mut by_address: HashMap<String, Appearance> = HashMap::new();
    for appearance in written {
        let address = text_of(&appearance, "node")
            .or_else(|| text_of(&appearance, "edge"))
            .map(|address| match address.strip_suffix("#1") {
                Some(base) if links.contains(base) => base.to_owned(),
                _ => address.to_owned(),
            })
            // A drawn view's appearance names its part by its identifier, or by a tag the
            // resolution pass checked to mark one part.
            .or_else(|| text_of(&appearance, "part").map(str::to_owned))
            .or_else(|| {
                let tag = text_of(&appearance, "tag")?;
                placed
                    .parts
                    .iter()
                    .find(|part| part.tags.iter().any(|t| t == tag))
                    .map(|part| part.address.clone())
            });
        if let Some(address) = address {
            by_address.insert(address, appearance);
        }
    }
    let names: HashMap<&str, String> = placed
        .parts
        .iter()
        .map(|part| {
            let name = by_address
                .get(&part.address)
                .map_or_else(|| format!("~{}", part.address), |a| a.name.clone());
            (part.address.as_str(), name)
        })
        .collect();
    let shift = |[x, y]: [i64; 2]| [origin[0] + x, origin[1] + y];
    let appearances = placed
        .parts
        .iter()
        .map(|part| {
            let mut appearance = by_address
                .remove(&part.address)
                .unwrap_or_else(|| Appearance {
                    name: names[part.address.as_str()].clone(),
                    entity: None,
                    relation: None,
                    members: None,
                    properties: Vec::new(),
                    placed: None,
                    route: None,
                    part: None,
                });
            let backdrop = appearance.name.starts_with('~');
            let link = part.kind.is_link();
            if link {
                appearance.route = (!part.route.is_empty())
                    .then(|| part.route.iter().copied().map(shift).collect());
            } else {
                appearance.placed = Some(Placed {
                    at: shift(part.at),
                    size: part.size,
                });
            }
            appearance.part = Some(Box::new(DiagramPart {
                kind: part.kind.word().to_owned(),
                address: part.address.clone(),
                backdrop,
                text: (!part.text.is_empty()).then(|| part.text.clone()),
                shape: part.shape.map(|shape| shape.word().to_owned()),
                joins: part
                    .joins
                    .as_ref()
                    .map(|[from, to]| [names[from.as_str()].clone(), names[to.as_str()].clone()]),
                line: link.then(|| part.line.word().to_owned()),
                head: link.then(|| part.head.word().to_owned()),
                lifeline: (part.kind == PartKind::Participant)
                    .then_some(part.lifeline)
                    .flatten(),
                tail: (link && part.tail != crate::drawing::Head::None)
                    .then(|| part.tail.word().to_owned()),
                tags: part.tags.clone(),
                label: part.label.map(|(at, size)| Placed {
                    at: shift(at),
                    size,
                }),
                border: part.border.map(|border| border.word().to_owned()),
                markers: part
                    .markers
                    .iter()
                    .map(|&marker| marker.to_owned())
                    .collect(),
                title: part.title.map(|side| side.word().to_owned()),
            }));
            appearance
        })
        .collect();
    (appearances, size)
}

/// A view whose file was not read: a note that says so, and the appearances the document
/// wrote in a row under it, so that a story still plays.
fn unread(
    mut written: Vec<Appearance>,
    path: &str,
    tool: &str,
) -> (Vec<Appearance>, Option<[i64; 2]>) {
    // The boxes: a Mermaid node, or a part of a drawing that draws an entity or stands
    // alone, since the parts of an unread drawing cannot be told apart.
    let boxes: Vec<usize> = (0..written.len())
        .filter(|&i| {
            text_of(&written[i], "node").is_some()
                || ((text_of(&written[i], "part").is_some()
                    || text_of(&written[i], "tag").is_some())
                    && written[i].relation.is_none())
        })
        .collect();
    let sizes = vec![DEFAULT_SIZE; boxes.len()];
    let places = crate::layout::arrange(&sizes, &[], crate::layout::Direction::Right);
    let left = (VIEW[0] - places.extent[0]).max(2 * LAYOUT_MARGIN) / 2;
    for (k, &i) in boxes.iter().enumerate() {
        written[i].placed = Some(Placed {
            at: [left + places.at[k][0], 480 + places.at[k][1]],
            size: DEFAULT_SIZE,
        });
    }
    let note = Appearance {
        name: "~unread".to_owned(),
        entity: None,
        relation: None,
        members: None,
        properties: Vec::new(),
        placed: Some(Placed {
            at: [360, 240],
            size: [1200, 80],
        }),
        route: None,
        part: Some(Box::new(DiagramPart {
            kind: "note".to_owned(),
            address: "unread".to_owned(),
            backdrop: true,
            text: Some(format!("The {tool} file {path} was not read here")),
            shape: Some("note".to_owned()),
            joins: None,
            line: None,
            head: None,
            lifeline: None,
            tail: None,
            tags: Vec::new(),
            label: None,
            border: None,
            markers: Vec::new(),
            title: None,
        })),
    };
    written.insert(0, note);
    (written, None)
}
