//! The reader of Excalidraw files (design 30, decisions 3 to 8).
//!
//! An Excalidraw file is JSON: an object of `"type": "excalidraw"` and `"version": 2` whose
//! `elements` lists every shape, text, arrow and stroke of the drawing, each at its own place
//! on the canvas. A text inside a box or on an arrow names its container with `containerId`;
//! an arrow names the shapes it joins in `startBinding` and `endBinding`; the points of an
//! arrow, a line or a stroke are written from the element's `x` and `y`.
//!
//! The reader keeps the places the file holds and draws in the theme's look: the hand-drawn
//! strokes, the fill patterns and the font are the tool's style, as the theme is the
//! player's, and are not reported. Colors, rotations, curves, images and embedded pages are
//! dropped with a warning (design 30, decision 5). A tag is a word `#tag` in the link of an
//! element, or in the name of a frame, which the frame's title leaves out (decision 8). The
//! images of `files` and the state of the editor in `appState` are skipped unread.
//!
//! ```
//! let file = r##"{"type": "excalidraw", "version": 2, "elements": [
//!   {"id": "ask", "type": "ellipse", "x": 0, "y": 0, "width": 160, "height": 80,
//!    "link": "#request"},
//!   {"id": "pay", "type": "rectangle", "x": 400, "y": 0, "width": 160, "height": 80,
//!    "roundness": {"type": 3}},
//!   {"id": "pay-label", "type": "text", "x": 420, "y": 28, "width": 120, "height": 25,
//!    "containerId": "pay", "text": "Pay back", "originalText": "Pay back"},
//!   {"id": "go", "type": "arrow", "x": 165, "y": 40, "width": 230, "height": 0,
//!    "points": [[0, 0], [230, 0]], "endArrowhead": "triangle",
//!    "startBinding": {"elementId": "ask"}, "endBinding": {"elementId": "pay"}}
//! ]}"##;
//! let placed = lcl::drawing::excalidraw::read(file).placed.expect("a drawing");
//! assert_eq!(placed.parts[0].tags, ["request"]);
//! assert_eq!(placed.parts[1].text, "Pay back");
//! assert_eq!(placed.parts[1].shape.map(lcl::drawing::Shape::word), Some("rounded"));
//! let arrow = &placed.parts[2];
//! assert_eq!(arrow.joins, Some(["ask".to_owned(), "pay".to_owned()]));
//! assert_eq!(arrow.head.word(), "triangle");
//! assert_eq!(arrow.route, [[165, 40], [395, 40]]);
//! ```

use std::collections::HashMap;

use serde::Deserialize;
use serde::de::IgnoredAny;

use super::geometry::{self, Point};
use super::{
    Finding, Head, Line, MAX_COORDINATE, MAX_LABEL_CHARS, MAX_LINE_POINTS, MAX_NESTING, MAX_PARTS,
    MAX_POINTS, Part, PartKind, Placed, Problem, Reading, Shape, Whole, nameable, plain_text,
    quoted, settle, tags,
};

/// The most points a stroke drawn by hand may hold; it is then thinned to
/// [`MAX_LINE_POINTS`], keeping its first and its last point (design 30, decision 7).
pub const MAX_STROKE_POINTS: usize = 10_000;

/// How high the band over a frame is that holds its title: Excalidraw writes a frame's name
/// above the frame, so the reader grows the frame upward by this much and the player draws
/// the title there, clear of what the frame holds.
pub const FRAME_TITLE: i64 = 40;

/// How much larger the player draws an Excalidraw drawing than the file: not at all, since
/// Excalidraw writes its text at 20 pixels and the player at about 24 units.
pub const SCALE: i64 = 1;

/// Read an Excalidraw file and give the parts of its drawing.
#[must_use]
pub fn read(text: &str) -> Reading {
    let mut reader = Reader {
        lines: element_lines(text),
        findings: Vec::new(),
        shared: Vec::new(),
    };
    let placed = reader.file(text);
    let failed = reader.findings.iter().any(|f| f.problem.is_error());
    Reading {
        placed: if failed { None } else { placed },
        findings: reader.findings,
        shared: reader.shared,
        drill_downs: Vec::new(),
    }
}

/// The file as Excalidraw writes it; what the reader does not draw is skipped unread.
#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct File {
    #[serde(rename = "type")]
    kind: Option<String>,
    version: Option<serde_json::Number>,
    #[serde(default)]
    elements: Vec<Element>,
    #[serde(rename = "appState")]
    _app_state: Option<IgnoredAny>,
    #[serde(rename = "files")]
    _files: Option<IgnoredAny>,
}

/// An element of the drawing, with the keys the reader reads.
#[derive(Deserialize, Default)]
#[serde(rename_all = "camelCase", default)]
struct Element {
    id: String,
    #[serde(rename = "type")]
    kind: String,
    x: f64,
    y: f64,
    width: f64,
    height: f64,
    angle: f64,
    stroke_color: Option<String>,
    background_color: Option<String>,
    stroke_width: f64,
    stroke_style: Option<String>,
    opacity: Option<f64>,
    roundness: Option<IgnoredAny>,
    group_ids: Vec<IgnoredAny>,
    is_deleted: bool,
    link: Option<String>,
    text: Option<String>,
    original_text: Option<String>,
    container_id: Option<String>,
    points: Vec<[f64; 2]>,
    start_binding: Option<Binding>,
    end_binding: Option<Binding>,
    start_arrowhead: Option<String>,
    end_arrowhead: Option<String>,
    name: Option<String>,
}

/// The part an end of an arrow is bound to.
#[derive(Deserialize, Default)]
#[serde(rename_all = "camelCase", default)]
struct Binding {
    element_id: String,
}

/// The kinds of element this reader knows: drawn, or dropped with a warning.
const KNOWN: &[&str] = &[
    "rectangle",
    "ellipse",
    "diamond",
    "text",
    "arrow",
    "line",
    "freedraw",
    "frame",
    "magicframe",
    "image",
    "embeddable",
    "iframe",
];

/// The colors Excalidraw writes when the author chose none.
const PLAIN: &[&str] = &["#1e1e1e", "#000000", "#000", "transparent"];

struct Reader {
    /// The line on which each element starts, in the order of the file.
    lines: Vec<usize>,
    findings: Vec<Finding>,
    shared: Vec<String>,
}

/// What the reader knows of one element that is not deleted.
struct Item<'a> {
    element: &'a Element,
    /// Its line in the file, or 0 when the scan could not tell.
    line: usize,
    /// Its address: its `id`, or a name of its own when the `id` is shared or cannot be
    /// written.
    address: String,
    tags: Vec<String>,
    /// The text of a label bound to it, and the text element that holds it.
    label: Option<(String, usize)>,
}

impl Reader {
    fn find(&mut self, line: usize, address: Option<&str>, problem: Problem) {
        self.findings.push(Finding {
            line,
            address: address.map(str::to_owned),
            problem,
        });
    }

    fn file(&mut self, text: &str) -> Option<Placed> {
        let file: File = match serde_json::from_str(text) {
            Ok(file) => file,
            Err(error) => {
                self.find(error.line(), None, Problem::Unreadable(broken(&error)));
                return None;
            }
        };
        match file.kind.as_deref() {
            Some("excalidraw") => {}
            Some("excalidrawlib") => {
                self.find(0, None, Problem::Unsupported(
                    "a library of Excalidraw, the shapes an author draws with, and not a drawing: draw with it in Excalidraw, then save the drawing".to_owned(),
                ));
                return None;
            }
            other => {
                self.find(
                    0,
                    None,
                    Problem::Unreadable(format!(
                        "it is not an Excalidraw drawing, whose `type` is `excalidraw`{}",
                        other.map_or_else(
                            || ", and it has no `type`".to_owned(),
                            |kind| format!(", and its `type` is `{}`", quoted(kind))
                        )
                    )),
                );
                return None;
            }
        }
        let version = file.version.as_ref().map(ToString::to_string);
        if version.as_deref() != Some("2") {
            self.find(
                0,
                None,
                Problem::Unsupported(format!(
                    "{}, and this reader reads version 2, which Excalidraw writes",
                    version.map_or_else(
                        || "no `version` of Excalidraw's format".to_owned(),
                        |v| format!("version {} of Excalidraw's format", quoted(&v))
                    )
                )),
            );
            return None;
        }
        self.elements(&file.elements)
    }

    #[allow(clippy::too_many_lines)]
    fn elements(&mut self, elements: &[Element]) -> Option<Placed> {
        let mut items: Vec<Item<'_>> = Vec::new();
        for (index, element) in elements.iter().enumerate() {
            if element.is_deleted {
                continue;
            }
            let line = self.lines.get(index).copied().unwrap_or(0);
            if !KNOWN.contains(&element.kind.as_str()) {
                self.find(
                    line,
                    Some(&element.id),
                    Problem::Unsupported(format!(
                        "an element of type `{}`, which this reader does not draw",
                        quoted(&element.kind)
                    )),
                );
                return None;
            }
            items.push(Item {
                element,
                line,
                address: element.id.clone(),
                tags: Vec::new(),
                label: None,
            });
        }
        if items.len() > MAX_PARTS {
            self.find(
                0,
                None,
                Problem::Limit(format!(
                    "it has {} elements, and a drawing may have {MAX_PARTS}",
                    items.len()
                )),
            );
            return None;
        }
        for item in &items {
            if !self.numbers(item) {
                return None;
            }
        }
        self.addresses(&mut items);
        let by_id: HashMap<&str, usize> = items
            .iter()
            .enumerate()
            .rev()
            .map(|(index, item)| (item.element.id.as_str(), index))
            .collect();
        // Tags, then the labels a text bound to a box or a line gives it, with the text's tags.
        for item in &mut items {
            item.tags = self.tags_of(item);
        }
        let mut bound_texts = vec![false; items.len()];
        for index in 0..items.len() {
            let element = items[index].element;
            if element.kind != "text" {
                continue;
            }
            let Some(container) = element
                .container_id
                .as_deref()
                .and_then(|id| holder(&items, id, element))
            else {
                continue;
            };
            if !matches!(
                items[container].element.kind.as_str(),
                "rectangle" | "ellipse" | "diamond" | "arrow" | "line"
            ) {
                continue;
            }
            let text = self.text_of(&items[index])?;
            bound_texts[index] = true;
            items[container].label = Some((text, index));
            let tags = items[index].tags.clone();
            for tag in tags {
                if !items[container].tags.contains(&tag) {
                    items[container].tags.push(tag);
                }
            }
        }
        let mut boxes = Vec::new();
        let mut links = Vec::new();
        let mut points_in_all = 0usize;
        for (index, item) in items.iter().enumerate() {
            if bound_texts[index] {
                continue;
            }
            self.dropped(item);
            let element = item.element;
            match element.kind.as_str() {
                "arrow" | "line" | "freedraw" => {
                    let link = self.link(item, &items, &by_id)?;
                    points_in_all += link.route.len();
                    if points_in_all > MAX_POINTS {
                        self.find(
                            0,
                            None,
                            Problem::Limit(format!(
                                "its lines and strokes pass through more than {MAX_POINTS} points"
                            )),
                        );
                        return None;
                    }
                    links.push(link);
                }
                kind => {
                    let (shape, text) = match kind {
                        "rectangle" if element.roundness.is_some() => (Shape::Rounded, label(item)),
                        "rectangle" => (Shape::Rectangle, label(item)),
                        "ellipse" => (Shape::Ellipse, label(item)),
                        "diamond" => (Shape::Diamond, label(item)),
                        "text" => (Shape::Text, self.text_of(item)?),
                        "frame" | "magicframe" => (
                            Shape::Frame,
                            plain_text(&tags::without(element.name.as_deref().unwrap_or("Frame"))),
                        ),
                        // An image, an embedded page: a box where it stands, with nothing in it.
                        _ => (Shape::Rectangle, String::new()),
                    };
                    let band = if shape == Shape::Frame {
                        FRAME_TITLE
                    } else {
                        0
                    };
                    boxes.push(Part {
                        kind: PartKind::Node,
                        address: item.address.clone(),
                        text,
                        shape: Some(shape),
                        at: [element.x.whole(), element.y.whole() - band],
                        size: [element.width.whole(), element.height.whole() + band],
                        tags: item.tags.clone(),
                        ..Part::default()
                    });
                }
            }
        }
        boxes.extend(links);
        Some(settle(boxes, SCALE))
    }

    /// Check the numbers of an element against the limits; false with an error past one.
    fn numbers(&mut self, item: &Item<'_>) -> bool {
        let element = item.element;
        let id = quoted(&element.id);
        let far = |n: f64| !n.is_finite() || n.abs() > MAX_COORDINATE;
        let corner = [element.x, element.y];
        if [element.x, element.y, element.width, element.height]
            .into_iter()
            .any(far)
            || element
                .points
                .iter()
                .any(|[px, py]| far(corner[0] + px) || far(corner[1] + py))
        {
            self.find(
                item.line,
                Some(&item.address),
                Problem::Limit(format!(
                    "the element `{id}` stands farther than {MAX_COORDINATE} from the origin"
                )),
            );
            return false;
        }
        let most = if element.kind == "freedraw" {
            MAX_STROKE_POINTS
        } else {
            MAX_LINE_POINTS
        };
        if element.points.len() > most {
            self.find(
                item.line,
                Some(&item.address),
                Problem::Limit(format!(
                    "the {} `{id}` passes through {} points, and it may pass through {most}",
                    if element.kind == "freedraw" {
                        "stroke"
                    } else {
                        "line"
                    },
                    element.points.len()
                )),
            );
            return false;
        }
        if element.group_ids.len() > MAX_NESTING {
            self.find(
                item.line,
                Some(&item.address),
                Problem::Limit(format!(
                    "the element `{id}` is in {} groups inside one another, and an element may be in {MAX_NESTING}",
                    element.group_ids.len()
                )),
            );
            return false;
        }
        true
    }

    /// Give each element an address a document can write, and report the ones it cannot.
    fn addresses(&mut self, items: &mut [Item<'_>]) {
        let mut seen: HashMap<String, usize> = HashMap::new();
        for (index, item) in items.iter_mut().enumerate() {
            let id = &item.element.id;
            let count = seen.entry(id.clone()).or_insert(0);
            *count += 1;
            if *count > 1 {
                if !self.shared.contains(id) {
                    self.shared.push(id.clone());
                }
                item.address = format!("{id}~{count}");
            } else if !nameable(id) {
                item.address = format!("element~{index}");
            }
        }
        for id in self.shared.clone() {
            let line = items
                .iter()
                .find(|item| item.element.id == id)
                .map_or(0, |item| item.line);
            self.find(
                line,
                Some(&id),
                Problem::Name(format!(
                    "two elements have the `id` `{}`, so a document cannot name either",
                    quoted(&id)
                )),
            );
        }
        for item in items.iter() {
            let id = &item.element.id;
            if !nameable(id) && !self.shared.contains(id) {
                self.find(item.line, None, Problem::Name(format!(
                    "the element `{}` is drawn, but a document cannot name it: an address has letters, digits, `_`, `.`, `:` and `-`, at most 128 bytes",
                    quoted(id)
                )));
            }
        }
    }

    /// The tags of an element: the words `#tag` of its link, or of the name of a frame. A
    /// link that is more than its tags is dropped, and a word that is not a tag reported.
    fn tags_of(&mut self, item: &Item<'_>) -> Vec<String> {
        let element = item.element;
        let field = if matches!(element.kind.as_str(), "frame" | "magicframe") {
            element.name.as_deref()
        } else {
            element.link.as_deref()
        };
        let Some(field) = field.filter(|field| !field.trim().is_empty()) else {
            return Vec::new();
        };
        let (found, refused) = tags::hashed(field);
        for why in refused {
            self.find(item.line, Some(&item.address), Problem::Name(why));
        }
        let is_link = !matches!(element.kind.as_str(), "frame" | "magicframe");
        if is_link && !tags::without(field).is_empty() {
            self.find(
                item.line,
                Some(&item.address),
                Problem::Dropped("a link", "kept out of the player"),
            );
        }
        found
    }

    /// The text of a text element as the author wrote it, before Excalidraw wrapped it; `None`
    /// with an error past the limit of a label.
    fn text_of(&mut self, item: &Item<'_>) -> Option<String> {
        let element = item.element;
        let text = plain_text(
            element
                .original_text
                .as_deref()
                .or(element.text.as_deref())
                .unwrap_or_default(),
        );
        if text.chars().count() > MAX_LABEL_CHARS {
            self.find(
                item.line,
                Some(&item.address),
                Problem::Limit(format!(
                    "the text `{}` has {} characters, and a label may have {MAX_LABEL_CHARS}",
                    quoted(&element.id),
                    text.chars().count()
                )),
            );
            return None;
        }
        Some(text)
    }

    /// What an element has that this reader drops: one finding for each kind.
    fn dropped(&mut self, item: &Item<'_>) {
        let element = item.element;
        let plain = |color: &Option<String>| {
            color
                .as_deref()
                .is_none_or(|color| PLAIN.contains(&color.to_ascii_lowercase().as_str()))
        };
        let curved = element.roundness.is_some()
            && matches!(element.kind.as_str(), "arrow" | "line")
            && element.points.len() > 2;
        let checks: [(bool, &'static str, &'static str); 5] = [
            (
                !plain(&element.stroke_color)
                    || !plain(&element.background_color)
                    || element.opacity.is_some_and(|opacity| opacity < 100.0),
                "colors written in the file",
                "drawn in the theme's colors",
            ),
            (element.angle != 0.0, "a rotation", "drawn upright"),
            (curved, "a curved line", "drawn with straight segments"),
            (
                element.kind == "image",
                "an image",
                "drawn as an empty box, since the player does not open the images of a drawing",
            ),
            (
                matches!(element.kind.as_str(), "embeddable" | "iframe"),
                "an embedded page",
                "drawn as an empty box, since the player opens no page of a drawing",
            ),
        ];
        for (found, what, how) in checks {
            if found {
                self.find(item.line, Some(&item.address), Problem::Dropped(what, how));
            }
        }
    }

    /// A line, an arrow or a stroke through its points, with its ends, the parts it joins
    /// and its label; `None` with an error.
    fn link(
        &mut self,
        item: &Item<'_>,
        items: &[Item<'_>],
        by_id: &HashMap<&str, usize>,
    ) -> Option<Part> {
        let element = item.element;
        let corner: Point = [element.x, element.y];
        let mut route: Vec<Point> = element
            .points
            .iter()
            .map(|[px, py]| [corner[0] + px, corner[1] + py])
            .collect();
        if element.kind == "freedraw" {
            route = geometry::thin(&route, MAX_LINE_POINTS);
        }
        if route.len() < 2 {
            self.find(
                item.line,
                Some(&item.address),
                Problem::Unreadable(format!(
                    "the {} `{}` has fewer than two points",
                    if element.kind == "freedraw" {
                        "stroke"
                    } else {
                        "line"
                    },
                    quoted(&element.id)
                )),
            );
            return None;
        }
        let line = match element.stroke_style.as_deref() {
            Some("dashed") => Line::Dashed,
            Some("dotted") => Line::Dotted,
            _ if element.stroke_width >= 4.0 => Line::Thick,
            _ => Line::Solid,
        };
        let (head, tail) = if element.kind == "freedraw" {
            (Head::None, Head::None)
        } else {
            (
                self.end(element.end_arrowhead.as_deref(), item),
                self.end(element.start_arrowhead.as_deref(), item),
            )
        };
        // An end bound to a part that is drawn joins it; a line with a free end joins none.
        let end = |binding: &Option<Binding>| {
            let bound = binding.as_ref()?;
            let &index = by_id.get(bound.element_id.as_str())?;
            let target = &items[index];
            (!matches!(target.element.kind.as_str(), "arrow" | "line" | "freedraw")
                && target.element.container_id.is_none())
            .then(|| target.address.clone())
        };
        let joins = match (end(&element.start_binding), end(&element.end_binding)) {
            (Some(from), Some(to)) => Some([from, to]),
            _ => None,
        };
        let (text, label) = match &item.label {
            Some((text, at)) => {
                let holder = items[*at].element;
                (
                    text.clone(),
                    Some((
                        [holder.x.whole(), holder.y.whole()],
                        [holder.width.whole(), holder.height.whole()],
                    )),
                )
            }
            None => (String::new(), None),
        };
        Some(Part {
            kind: PartKind::Edge,
            address: item.address.clone(),
            text,
            route: route.iter().map(|&[x, y]| [x.whole(), y.whole()]).collect(),
            joins,
            line,
            head,
            tail,
            tags: item.tags.clone(),
            label,
            ..Part::default()
        })
    }

    /// What an arrowhead of Excalidraw is drawn with, with a warning for one this reader does
    /// not draw.
    fn end(&mut self, name: Option<&str>, item: &Item<'_>) -> Head {
        match name {
            None => Head::None,
            Some("arrow") => Head::Open,
            Some("triangle") => Head::Triangle,
            Some("triangle_outline") => Head::HollowTriangle,
            Some("circle" | "dot") => Head::Circle,
            Some("circle_outline") => Head::HollowCircle,
            Some("diamond") => Head::Diamond,
            Some("diamond_outline") => Head::HollowDiamond,
            Some("bar") => Head::Bar,
            Some(_) => {
                self.find(
                    item.line,
                    Some(&item.address),
                    Problem::Dropped("an end this reader does not draw", "drawn with none"),
                );
                Head::None
            }
        }
    }
}

/// The element a text is bound to: of the elements with the `id` it names, the first whose
/// box holds the middle of the text, otherwise the first, so a text keeps its own shape when
/// two shapes share an `id`.
fn holder(items: &[Item<'_>], id: &str, text: &Element) -> Option<usize> {
    let middle = [text.x + text.width / 2.0, text.y + text.height / 2.0];
    let named = || {
        items
            .iter()
            .enumerate()
            .filter(move |(_, item)| item.element.id == id)
    };
    named()
        .find(|(_, item)| {
            let element = item.element;
            (element.x..=element.x + element.width).contains(&middle[0])
                && (element.y..=element.y + element.height).contains(&middle[1])
        })
        .or_else(|| named().next())
        .map(|(index, _)| index)
}

/// The label a box shows: the text bound to it, or nothing.
fn label(item: &Item<'_>) -> String {
    item.label
        .as_ref()
        .map(|(text, _)| text.clone())
        .unwrap_or_default()
}

/// What a refusal of the JSON reader says, without the place, which the finding gives.
fn broken(error: &serde_json::Error) -> String {
    let full = error.to_string();
    let message = full
        .rsplit_once(" at line ")
        .map_or(full.as_str(), |(message, _)| message);
    if let Some(key) = message
        .strip_prefix("duplicate field `")
        .and_then(|rest| rest.strip_suffix('`'))
    {
        return format!("it writes the key `{}` twice in one object", quoted(key));
    }
    match error.classify() {
        serde_json::error::Category::Data => format!(
            "it does not hold what an Excalidraw file holds: {}",
            quoted(message)
        ),
        _ => format!("its JSON is broken: {}", quoted(message)),
    }
}

/// The line on which each element of the array `elements` starts, in the order of the file,
/// from a scan of the JSON that follows its strings and its nesting. The scan reads what the
/// reader of JSON then reads in full; on a file it cannot follow it gives fewer lines, and a
/// finding about an element past them gives no line.
fn element_lines(text: &str) -> Vec<usize> {
    let bytes = text.as_bytes();
    let mut lines = Vec::new();
    let mut line = 1;
    let mut depth = 0usize;
    let mut after_elements = false;
    let mut in_elements = false;
    let mut at = 0;
    while at < bytes.len() {
        match bytes[at] {
            b'\n' => line += 1,
            b'"' => {
                let start = at + 1;
                at += 1;
                while at < bytes.len() && bytes[at] != b'"' {
                    if bytes[at] == b'\\' {
                        at += 1;
                    } else if bytes[at] == b'\n' {
                        line += 1;
                    }
                    at += 1;
                }
                if depth == 1 {
                    after_elements = text.get(start..at) == Some("elements");
                }
            }
            b',' if depth == 1 => after_elements = false,
            open @ (b'{' | b'[') => {
                if in_elements && depth == 2 && open == b'{' {
                    lines.push(line);
                }
                if depth == 1 && open == b'[' && after_elements {
                    in_elements = true;
                }
                depth += 1;
            }
            b'}' | b']' => {
                depth = depth.saturating_sub(1);
                if depth == 1 {
                    in_elements = false;
                }
            }
            _ => {}
        }
        at += 1;
    }
    lines
}

#[cfg(test)]
mod tests;
