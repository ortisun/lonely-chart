//! The reader of Draw.io files (design 30, decisions 3 to 7).
//!
//! A Draw.io file is XML: `<mxfile>` holds a `<diagram>` for each page, and each page holds
//! an `<mxGraphModel>` whose `<root>` lists cells. The cell `0` is the root and its children
//! are the layers; every other cell is a vertex, a box, or an edge, a line. A cell with tags
//! or properties is wrapped in a `<UserObject>` or an `<object>`, which holds its `id`, its
//! `label` and its `tags`.
//!
//! The reader takes the places the file holds: a child is placed from its parent's corner,
//! a line through its points. Where Draw.io computes a route each time it draws, as for an
//! orthogonal connector, the reader routes by the fixed rule of [`super::geometry`]. It draws
//! in the theme's colors, so the colors, the fonts and the shadows of the file are dropped,
//! with a warning, and so is anything it does not know (design 30, decision 5).
//!
//! ```
//! let file = r#"<mxGraphModel><root><mxCell id="0"/><mxCell id="1" parent="0"/>
//!   <mxCell id="a" value="Ask" style="ellipse;" vertex="1" parent="1">
//!     <mxGeometry x="0" y="0" width="80" height="40" as="geometry"/></mxCell>
//!   <mxCell id="b" value="Store" style="rounded=1;" vertex="1" parent="1">
//!     <mxGeometry x="200" y="0" width="80" height="40" as="geometry"/></mxCell>
//!   <mxCell id="ab" style="endArrow=block;endFill=0;" edge="1" parent="1" source="a" target="b">
//!     <mxGeometry relative="1" as="geometry"/></mxCell>
//! </root></mxGraphModel>"#;
//! let placed = lcl::drawing::drawio::read(file, None).placed.expect("a page");
//! let line = &placed.parts[2];
//! assert_eq!(line.joins, Some(["a".to_owned(), "b".to_owned()]));
//! assert_eq!(line.head.word(), "hollow-triangle");
//! // The line leaves the ellipse at its right and enters the box at its left, drawn at
//! // twice the size of the file.
//! assert_eq!(line.route, [[160, 40], [400, 40]]);
//! ```

use std::collections::HashMap;

use super::geometry::{self, Area, End, Outline, Point};
use super::{
    Finding, Head, Line, MAX_COORDINATE, MAX_ELEMENTS, MAX_LABEL_CHARS, MAX_LINE_POINTS,
    MAX_NESTING, MAX_PAGES, MAX_PARTS, MAX_POINTS, Part, PartKind, Placed, Problem, Reading, Shape,
    nameable, quoted,
};
use crate::xml::read::{Child, Element, elements_at_most};

/// Read a Draw.io file and give the parts of one of its pages: `page`, by its `id` or its
/// name, or the first page when `page` is `None`.
#[must_use]
pub fn read(text: &str, page: Option<&str>) -> Reading {
    let mut reader = Reader {
        text,
        lines: crate::span::LineIndex::new(text),
        findings: Vec::new(),
        shared: Vec::new(),
    };
    let placed = reader.file(page);
    let failed = reader.findings.iter().any(|f| f.problem.is_error());
    Reading {
        placed: if failed { None } else { placed },
        findings: reader.findings,
        shared: reader.shared,
    }
}

/// The names of the pages of a Draw.io file, in order, for a message that lists them; empty
/// when the file cannot be read.
#[must_use]
pub fn pages(text: &str) -> Vec<String> {
    let Ok(root) = elements_at_most(text, "mxfile", MAX_ELEMENTS) else {
        return Vec::new();
    };
    root.elements()
        .filter(|element| element.local() == "diagram")
        .map(|diagram| attribute(diagram, "name").unwrap_or_default().to_owned())
        .collect()
}

struct Reader<'a> {
    text: &'a str,
    lines: crate::span::LineIndex,
    findings: Vec<Finding>,
    shared: Vec<String>,
}

/// What a refusal of the reader of XML says of a drawing: a document type, which Draw.io never
/// writes, in words that say why it is refused; a file past the limits of the reader as a
/// limit; anything else as broken XML, with the reader's words.
fn refused(refusal: &crate::xml::read::Refusal) -> Problem {
    let message = refusal.message.trim_end_matches('.');
    match refusal.code {
        "LCL-P019" => Problem::Unreadable(
            "it declares a document type, which a drawing may not: a document type can make a small file expand without bound or read other files of the machine. Draw.io writes none, so save the file from Draw.io again".to_owned(),
        ),
        // Nested too deep, too large, a text too long.
        "LCL-P011" | "LCL-P012" | "LCL-P013" => Problem::Limit(message.to_owned()),
        _ => Problem::Unreadable(format!("its XML is broken: {message}")),
    }
}

fn attribute<'e>(element: &'e Element, name: &str) -> Option<&'e str> {
    element
        .attributes
        .iter()
        .find(|attribute| attribute.name == name)
        .map(|attribute| attribute.value.as_str())
}

/// A style of Draw.io, `key=value;` pairs and named styles, each token matched whole.
struct Style {
    named: Vec<String>,
    keys: Vec<(String, String)>,
}

impl Style {
    fn of(text: &str) -> Self {
        let mut named = Vec::new();
        let mut keys = Vec::new();
        for token in text
            .split(';')
            .map(str::trim)
            .filter(|token| !token.is_empty())
        {
            match token.split_once('=') {
                Some((key, value)) => keys.push((key.trim().to_owned(), value.trim().to_owned())),
                None => named.push(token.to_owned()),
            }
        }
        Self { named, keys }
    }

    fn get(&self, key: &str) -> Option<&str> {
        self.keys
            .iter()
            .rev()
            .find(|(k, _)| k == key)
            .map(|(_, value)| value.as_str())
    }

    fn is(&self, key: &str, value: &str) -> bool {
        self.get(key) == Some(value)
    }

    fn named(&self, name: &str) -> bool {
        self.named.iter().any(|named| named == name)
    }

    fn number(&self, key: &str) -> Option<f64> {
        self.get(key)?.parse::<f64>().ok().filter(|n| n.is_finite())
    }
}

/// The geometry of a cell, as `<mxGeometry>` writes it.
#[derive(Default)]
struct Geometry {
    x: f64,
    y: f64,
    width: f64,
    height: f64,
    relative: bool,
    points: Vec<Point>,
    source: Option<Point>,
    target: Option<Point>,
    offset: Option<Point>,
}

/// One cell of a page, as read.
#[allow(clippy::struct_excessive_bools)]
struct Cell<'e> {
    id: String,
    /// The address a document names it by: its `id`, or a name no document can write when
    /// its `id` is shared or cannot be named.
    address: String,
    parent: Option<String>,
    value: String,
    html: bool,
    style: Style,
    vertex: bool,
    edge: bool,
    source: Option<String>,
    target: Option<String>,
    hidden: bool,
    collapsed: bool,
    geometry: Geometry,
    tags: Vec<String>,
    element: &'e Element,
}

impl Reader<'_> {
    fn line(&self, element: &Element) -> usize {
        self.lines.position(self.text, element.span.start).line
    }

    fn find(&mut self, line: usize, address: Option<&str>, problem: Problem) {
        self.findings.push(Finding {
            line,
            address: address.map(str::to_owned),
            problem,
        });
    }

    fn file(&mut self, page: Option<&str>) -> Option<Placed> {
        let root = match elements_at_most(self.text, "mxfile", MAX_ELEMENTS) {
            Ok(root) => root,
            Err(refusal) => {
                let problem = refused(&refusal);
                self.find(refusal.line, None, problem);
                return None;
            }
        };
        let model = match root.local() {
            "mxfile" => self.page(&root, page)?,
            "mxGraphModel" => {
                if let Some(page) = page {
                    self.find(
                        0,
                        None,
                        Problem::Unreadable(format!(
                            "it has one page and no names of pages, so it has no page `{}`",
                            quoted(page)
                        )),
                    );
                    return None;
                }
                &root
            }
            other => {
                let line = self.line(&root);
                self.find(line, None, Problem::Unsupported(format!(
                    "a root element `<{}>`: a Draw.io file starts with `<mxfile>` or `<mxGraphModel>`; save it from Draw.io as a `.drawio` file",
                    quoted(other)
                )));
                return None;
            }
        };
        let Some(cells) = model.elements().find(|element| element.local() == "root") else {
            let line = self.line(model);
            self.find(
                line,
                None,
                Problem::Unreadable("its page has no `<root>` of cells".to_owned()),
            );
            return None;
        };
        self.cells(cells)
    }

    /// The `<mxGraphModel>` of the page asked for.
    fn page<'e>(&mut self, file: &'e Element, page: Option<&str>) -> Option<&'e Element> {
        let diagrams: Vec<&Element> = file
            .elements()
            .filter(|element| element.local() == "diagram")
            .collect();
        if diagrams.len() > MAX_PAGES {
            self.find(
                0,
                None,
                Problem::Limit(format!(
                    "it has {} pages, and a file may have {MAX_PAGES}",
                    diagrams.len()
                )),
            );
            return None;
        }
        let chosen = match page {
            None => diagrams.first().copied(),
            Some(asked) => {
                let by_id = diagrams.iter().find(|d| attribute(d, "id") == Some(asked));
                let by_name: Vec<&&Element> = diagrams
                    .iter()
                    .filter(|d| attribute(d, "name") == Some(asked))
                    .collect();
                match (by_id, by_name.as_slice()) {
                    (Some(diagram), _) => Some(*diagram),
                    (None, [diagram]) => Some(**diagram),
                    (None, []) => {
                        // A name two pages share is told apart by the pages' ids.
                        fn name_of(d: &Element) -> &str {
                            attribute(d, "name").unwrap_or_default()
                        }
                        let names: Vec<String> = diagrams
                            .iter()
                            .map(|d| {
                                let name = name_of(d);
                                if diagrams
                                    .iter()
                                    .filter(|other| name_of(other) == name)
                                    .count()
                                    > 1
                                {
                                    format!(
                                        "`{}` (id `{}`)",
                                        quoted(name),
                                        quoted(attribute(d, "id").unwrap_or_default())
                                    )
                                } else {
                                    format!("`{}`", quoted(name))
                                }
                            })
                            .collect();
                        self.find(
                            0,
                            None,
                            Problem::Unreadable(format!(
                                "it has no page `{}`; its pages are {}",
                                quoted(asked),
                                crate::resolution::join(&names, "and")
                            )),
                        );
                        return None;
                    }
                    (None, several) => {
                        let ids: Vec<String> = several
                            .iter()
                            .map(|d| {
                                format!("`{}`", quoted(attribute(d, "id").unwrap_or_default()))
                            })
                            .collect();
                        self.find(
                            0,
                            None,
                            Problem::Unreadable(format!(
                                "{} pages are named `{}`; name the page by its id, {}",
                                several.len(),
                                quoted(asked),
                                crate::resolution::join(&ids, "or")
                            )),
                        );
                        return None;
                    }
                }
            }
        };
        let Some(diagram) = chosen else {
            self.find(0, None, Problem::Unreadable("it has no page".to_owned()));
            return None;
        };
        if let Some(model) = diagram
            .elements()
            .find(|element| element.local() == "mxGraphModel")
        {
            return Some(model);
        }
        let compressed = diagram
            .children
            .iter()
            .any(|child| matches!(child, Child::Text { value, .. } if !value.trim().is_empty()));
        let line = self.line(diagram);
        self.find(line, None, if compressed {
            Problem::Unsupported(
                "a compressed page, which this reader does not read: in Draw.io, choose File, then Properties, turn off Compressed, and save the file again".to_owned(),
            )
        } else {
            Problem::Unreadable("its page holds no `<mxGraphModel>`".to_owned())
        });
        None
    }

    /// Every cell of a page, read, placed and made into parts.
    #[allow(clippy::too_many_lines)]
    fn cells(&mut self, root: &Element) -> Option<Placed> {
        let mut cells: Vec<Cell<'_>> = Vec::new();
        for element in root.elements() {
            match element.local() {
                "mxCell" => cells.push(self.cell(element, None)?),
                "UserObject" | "object" => {
                    let Some(inner) = element.elements().find(|e| e.local() == "mxCell") else {
                        let line = self.line(element);
                        self.find(
                            line,
                            attribute(element, "id"),
                            Problem::Unreadable(format!(
                                "the `<{}>` `{}` wraps no `<mxCell>`",
                                element.local(),
                                quoted(attribute(element, "id").unwrap_or_default())
                            )),
                        );
                        return None;
                    };
                    cells.push(self.cell(inner, Some(element))?);
                }
                other => {
                    let line = self.line(element);
                    self.find(
                        line,
                        None,
                        Problem::Unsupported(format!(
                            "an element `<{}>` among the cells of a page",
                            quoted(other)
                        )),
                    );
                    return None;
                }
            }
        }
        let shapes = cells.iter().filter(|cell| cell.vertex || cell.edge).count();
        if shapes > MAX_PARTS {
            self.find(
                0,
                None,
                Problem::Limit(format!(
                    "its page has {shapes} shapes and lines, and a page may have {MAX_PARTS}"
                )),
            );
            return None;
        }
        // Addresses: a shared `id` or one a document cannot write gets a name of its own.
        let mut seen: HashMap<String, usize> = HashMap::new();
        for (index, cell) in cells.iter_mut().enumerate() {
            let count = seen.entry(cell.id.clone()).or_insert(0);
            *count += 1;
            if *count > 1 {
                if !self.shared.contains(&cell.id) {
                    self.shared.push(cell.id.clone());
                }
                cell.address = format!("{}~{count}", cell.id);
            } else if !nameable(&cell.id) && (cell.vertex || cell.edge) {
                cell.address = format!("cell~{index}");
            }
        }
        for id in self.shared.clone() {
            let line = cells
                .iter()
                .find(|cell| cell.id == id)
                .map_or(0, |cell| self.line(cell.element));
            self.find(
                line,
                Some(&id),
                Problem::Name(format!(
                    "two cells have the `id` `{}`, so a document cannot name either",
                    quoted(&id)
                )),
            );
        }
        for cell in &cells {
            if (cell.vertex || cell.edge) && !nameable(&cell.id) && !self.shared.contains(&cell.id)
            {
                let line = self.line(cell.element);
                self.find(line, None, Problem::Name(format!(
                    "the cell `{}` is drawn, but a document cannot name it: an address has letters, digits, `_`, `.`, `:` and `-`, at most 128 bytes",
                    quoted(&cell.id)
                )));
            }
        }
        let by_id: HashMap<&str, usize> = cells
            .iter()
            .enumerate()
            .rev()
            .map(|(index, cell)| (cell.id.as_str(), index))
            .collect();
        // Where each vertex stands, from its parents' corners, and whether it is shown.
        let count = cells.len();
        let mut boxes: Vec<Option<Area>> = vec![None; count];
        let mut shown = vec![true; count];
        let mut is_layer = vec![false; count];
        for index in 0..count {
            let mut chain = Vec::new();
            let mut at = index;
            loop {
                if chain.len() > MAX_NESTING {
                    let line = self.line(cells[index].element);
                    self.find(line, Some(&cells[index].address), Problem::Limit(format!(
                        "the cell `{}` is nested more than {MAX_NESTING} levels deep, or its parents form a cycle",
                        quoted(&cells[index].id)
                    )));
                    return None;
                }
                chain.push(at);
                let Some(parent) = &cells[at].parent else {
                    break;
                };
                let Some(&next) = by_id.get(parent.as_str()) else {
                    let line = self.line(cells[at].element);
                    self.find(
                        line,
                        Some(&cells[at].address),
                        Problem::Unreadable(format!(
                            "the cell `{}` names the parent `{}`, which does not exist",
                            quoted(&cells[at].id),
                            quoted(parent)
                        )),
                    );
                    return None;
                };
                at = next;
            }
            // chain: the cell, its parent, ..., the root. The root and the layers are no
            // parts; a hidden cell hides what it holds, and so does a collapsed one.
            is_layer[index] = chain.len() <= 2;
            shown[index] = chain.iter().all(|&c| !cells[c].hidden)
                && chain[1..].iter().all(|&c| !cells[c].collapsed);
        }
        for index in 0..count {
            if cells[index].vertex && !is_layer[index] {
                boxes[index] = Self::place(&cells, &by_id, index);
            }
        }
        // Check every number of a placed box against the limit.
        for (index, area) in boxes.iter().enumerate() {
            if let Some(area) = area
                && [area.x, area.y, area.width, area.height]
                    .iter()
                    .any(|n| !n.is_finite() || n.abs() > MAX_COORDINATE)
            {
                let line = self.line(cells[index].element);
                self.find(
                    line,
                    Some(&cells[index].address),
                    Problem::Limit(format!(
                        "the cell `{}` stands farther than {MAX_COORDINATE} from the origin",
                        quoted(&cells[index].id)
                    )),
                );
                return None;
            }
        }
        let mut parts = Vec::new();
        let mut links = Vec::new();
        let mut labels: HashMap<usize, Vec<usize>> = HashMap::new();
        for (index, cell) in cells.iter().enumerate() {
            if cell.vertex
                && let Some(parent) = cell.parent.as_deref().and_then(|p| by_id.get(p))
                && cells[*parent].edge
            {
                labels.entry(*parent).or_default().push(index);
            }
        }
        let mut points_in_all = 0usize;
        for (index, cell) in cells.iter().enumerate() {
            if !shown[index] || is_layer[index] {
                continue;
            }
            self.dropped(cell);
            if cell.vertex {
                let parent_is_edge = cell
                    .parent
                    .as_deref()
                    .and_then(|p| by_id.get(p))
                    .is_some_and(|&p| cells[p].edge);
                if parent_is_edge || cell.style.named("group") {
                    continue;
                }
                let Some(area) = boxes[index] else { continue };
                let shape = self.shape(cell);
                let text = self.label(cell)?;
                parts.push(Part {
                    kind: PartKind::Node,
                    address: cell.address.clone(),
                    text,
                    shape: Some(shape),
                    at: [area.x.whole(), area.y.whole()],
                    size: [area.width.whole(), area.height.whole()],
                    tags: cell.tags.clone(),
                    ..Part::default()
                });
            } else if cell.edge {
                let Some(link) =
                    self.link(&cells, &by_id, &boxes, &shown, index, labels.get(&index))?
                else {
                    continue;
                };
                points_in_all += link.route.len();
                if points_in_all > MAX_POINTS {
                    self.find(
                        0,
                        None,
                        Problem::Limit(format!(
                            "its lines pass through more than {MAX_POINTS} points"
                        )),
                    );
                    return None;
                }
                links.push(link);
            }
        }
        parts.extend(links);
        Some(settle(parts))
    }

    fn cell<'e>(&mut self, cell: &'e Element, wrapper: Option<&'e Element>) -> Option<Cell<'e>> {
        let outer = wrapper.unwrap_or(cell);
        let id = attribute(outer, "id")
            .or_else(|| attribute(cell, "id"))
            .unwrap_or_default()
            .to_owned();
        let value = wrapper
            .and_then(|w| attribute(w, "label"))
            .or_else(|| attribute(cell, "value"))
            .unwrap_or_default()
            .to_owned();
        let style = Style::of(attribute(cell, "style").unwrap_or_default());
        let mut tags = Vec::new();
        if let Some(wrapper) = wrapper {
            let line = self.line(wrapper);
            if let Some(field) = attribute(wrapper, "tags") {
                let (found, refused) = super::tags::field(field);
                tags = found;
                for why in refused {
                    self.find(line, Some(&id), Problem::Name(why));
                }
            }
            for attribute in &wrapper.attributes {
                let (what, how) = match attribute.name.as_str() {
                    "id" | "label" | "tags" => continue,
                    "link" => ("a link", "kept out of the player"),
                    "tooltip" => ("a tooltip", "kept out of the player"),
                    "placeholders" => ("placeholders in its label", "drawn with them as written"),
                    _ => ("properties of its own", "kept out of the player"),
                };
                self.find(line, Some(&id), Problem::Dropped(what, how));
            }
        }
        let geometry = match cell.elements().find(|e| e.local() == "mxGeometry") {
            Some(element) => self.geometry(element, &id)?,
            None => Geometry::default(),
        };
        Some(Cell {
            address: id.clone(),
            id,
            parent: attribute(cell, "parent").map(str::to_owned),
            html: style.is("html", "1"),
            value,
            vertex: attribute(cell, "vertex") == Some("1"),
            edge: attribute(cell, "edge") == Some("1"),
            source: attribute(cell, "source").map(str::to_owned),
            target: attribute(cell, "target").map(str::to_owned),
            hidden: attribute(cell, "visible") == Some("0"),
            collapsed: attribute(cell, "collapsed") == Some("1"),
            style,
            geometry,
            tags,
            element: cell,
        })
    }

    fn geometry(&mut self, element: &Element, id: &str) -> Option<Geometry> {
        let mut bad = None;
        let mut number = |e: &Element, name: &str| -> f64 {
            match attribute(e, name) {
                None => 0.0,
                Some(text) => match text.trim().parse::<f64>() {
                    Ok(n) if n.is_finite() && n.abs() <= MAX_COORDINATE => n,
                    _ => {
                        bad.get_or_insert_with(|| format!("`{name}=\"{}\"`", quoted(text)));
                        0.0
                    }
                },
            }
        };
        let mut geometry = Geometry {
            x: number(element, "x"),
            y: number(element, "y"),
            width: number(element, "width"),
            height: number(element, "height"),
            relative: attribute(element, "relative") == Some("1"),
            ..Geometry::default()
        };
        for child in element.elements() {
            match (child.local(), attribute(child, "as")) {
                ("mxPoint", Some("sourcePoint")) => {
                    geometry.source = Some([number(child, "x"), number(child, "y")]);
                }
                ("mxPoint", Some("targetPoint")) => {
                    geometry.target = Some([number(child, "x"), number(child, "y")]);
                }
                ("mxPoint", Some("offset")) => {
                    geometry.offset = Some([number(child, "x"), number(child, "y")]);
                }
                ("Array", Some("points")) => {
                    for point in child.elements().filter(|e| e.local() == "mxPoint") {
                        geometry
                            .points
                            .push([number(point, "x"), number(point, "y")]);
                    }
                }
                _ => {}
            }
        }
        if let Some(what) = bad {
            let line = self.line(element);
            self.find(line, Some(id), Problem::Limit(format!(
                "the cell `{}` has {what}, which is not a number within {MAX_COORDINATE} of zero",
                quoted(id)
            )));
            return None;
        }
        if geometry.points.len() > MAX_LINE_POINTS {
            let line = self.line(element);
            self.find(line, Some(id), Problem::Limit(format!(
                "the line `{}` passes through {} points, and a line may pass through {MAX_LINE_POINTS}",
                quoted(id),
                geometry.points.len()
            )));
            return None;
        }
        Some(geometry)
    }

    /// Where a vertex stands: its own place from its parent's corner, or at fractions of its
    /// parent's size when it is placed relatively.
    fn place(cells: &[Cell<'_>], by_id: &HashMap<&str, usize>, index: usize) -> Option<Area> {
        let cell = &cells[index];
        let geometry = &cell.geometry;
        let parent = cell
            .parent
            .as_deref()
            .and_then(|p| by_id.get(p))
            .copied()
            .filter(|&p| cells[p].vertex);
        let (mut x, mut y) = (geometry.x, geometry.y);
        if let Some(parent) = parent {
            let corner = Self::place(cells, by_id, parent)?;
            if geometry.relative {
                x = corner.x + geometry.x * corner.width;
                y = corner.y + geometry.y * corner.height;
            } else {
                x += corner.x;
                y += corner.y;
            }
            if let Some([dx, dy]) = geometry.offset {
                x += dx;
                y += dy;
            }
        }
        Some(Area {
            x,
            y,
            width: geometry.width,
            height: geometry.height,
            outline: outline(&cell.style),
        })
    }

    /// The shape a vertex is drawn with, with a warning for one this reader does not draw.
    fn shape(&mut self, cell: &Cell<'_>) -> Shape {
        let style = &cell.style;
        let name = style
            .get("shape")
            .map(str::to_owned)
            .or_else(|| style.named.first().cloned())
            .unwrap_or_default();
        match name.as_str() {
            "" | "rectangle" | "label" => {
                if style.is("container", "1") {
                    Shape::Frame
                } else if style.is("rounded", "1") {
                    Shape::Rounded
                } else {
                    Shape::Rectangle
                }
            }
            "ellipse" => Shape::Ellipse,
            "rhombus" => Shape::Diamond,
            "text" => Shape::Text,
            "swimlane" => Shape::Frame,
            "note" => Shape::Note,
            "cylinder3" | "cylinder" | "datastore" => Shape::Cylinder,
            _ => {
                let line = self.line(cell.element);
                self.find(
                    line,
                    Some(&cell.address),
                    Problem::Dropped(
                        "a shape this reader does not draw",
                        "drawn as a rectangle with its label",
                    ),
                );
                if style.is("rounded", "1") {
                    Shape::Rounded
                } else {
                    Shape::Rectangle
                }
            }
        }
    }

    /// The label of a cell as text, or `None` with an error past the limit.
    fn label(&mut self, cell: &Cell<'_>) -> Option<String> {
        let text = if cell.html {
            html_text(&cell.value)
        } else {
            plain_text(&cell.value)
        };
        if text.chars().count() > MAX_LABEL_CHARS {
            let line = self.line(cell.element);
            self.find(line, Some(&cell.address), Problem::Limit(format!(
                "the label of the cell `{}` has {} characters, and a label may have {MAX_LABEL_CHARS}",
                quoted(&cell.id),
                text.chars().count()
            )));
            return None;
        }
        Some(text)
    }

    /// What a cell's style says that this reader drops: one finding for each kind.
    fn dropped(&mut self, cell: &Cell<'_>) {
        let style = &cell.style;
        let line = self.line(cell.element);
        let colored = [
            "fillColor",
            "strokeColor",
            "fontColor",
            "gradientColor",
            "labelBackgroundColor",
            "labelBorderColor",
            "swimlaneFillColor",
        ]
        .iter()
        .any(|key| {
            style
                .get(key)
                .is_some_and(|v| v != "none" && v != "default")
        });
        let checks: [(bool, &'static str, &'static str); 5] = [
            (
                colored,
                "colors written in the file",
                "drawn in the theme's colors",
            ),
            (
                ["fontSize", "fontFamily", "fontStyle"]
                    .iter()
                    .any(|key| style.get(key).is_some()),
                "fonts written in the file",
                "drawn in the theme's font",
            ),
            (
                style.is("shadow", "1") || style.is("glass", "1"),
                "a shadow or a glass effect",
                "drawn flat",
            ),
            (
                style.number("rotation").is_some_and(|r| r != 0.0)
                    || style.is("flipH", "1")
                    || style.is("flipV", "1"),
                "a rotation or a flip",
                "drawn upright",
            ),
            (
                style.is("curved", "1"),
                "a curved line",
                "drawn with straight segments",
            ),
        ];
        for (found, what, how) in checks {
            if found {
                self.find(line, Some(&cell.address), Problem::Dropped(what, how));
            }
        }
    }

    /// A line between two parts, routed, with its ends and its label; `None` inside with an
    /// error, and `Some(None)` for a line with an end at no place, which is dropped.
    #[allow(clippy::too_many_lines, clippy::option_option)]
    fn link(
        &mut self,
        cells: &[Cell<'_>],
        by_id: &HashMap<&str, usize>,
        boxes: &[Option<Area>],
        shown: &[bool],
        index: usize,
        label_cells: Option<&Vec<usize>>,
    ) -> Option<Option<Part>> {
        let cell = &cells[index];
        let style = &cell.style;
        let line_number = self.line(cell.element);
        // The frame of the edge's points: its parent's corner when its parent is a vertex.
        let origin = cell
            .parent
            .as_deref()
            .and_then(|p| by_id.get(p))
            .and_then(|&p| boxes[p])
            .map_or([0.0, 0.0], |area| [area.x, area.y]);
        let shift = |[x, y]: Point| [x + origin[0], y + origin[1]];
        let end_of = |id: Option<&String>,
                      point: Option<Point>,
                      fx: &str,
                      fy: &str|
         -> Option<(End, Option<usize>)> {
            let found = id
                .and_then(|id| by_id.get(id.as_str()))
                .copied()
                .filter(|&i| shown[i]);
            match found.and_then(|i| boxes[i].map(|area| (i, area))) {
                Some((i, area)) => {
                    let fixed = match (style.number(fx), style.number(fy)) {
                        (Some(x), Some(y)) => Some(area.at(x, y)),
                        _ => None,
                    };
                    Some((End::Box { area, fixed }, Some(i)))
                }
                None => point.map(|p| (End::Point(shift(p)), None)),
            }
        };
        let start = end_of(cell.source.as_ref(), cell.geometry.source, "exitX", "exitY");
        let end = end_of(
            cell.target.as_ref(),
            cell.geometry.target,
            "entryX",
            "entryY",
        );
        let (Some((start, from)), Some((end, to))) = (start, end) else {
            self.find(
                line_number,
                Some(&cell.address),
                Problem::Dropped("an end that joins no shape and no point", "not drawn"),
            );
            return Some(None);
        };
        let points: Vec<Point> = cell.geometry.points.iter().copied().map(shift).collect();
        let orthogonal = matches!(
            style.get("edgeStyle"),
            Some("orthogonalEdgeStyle" | "elbowEdgeStyle" | "segmentEdgeStyle")
        );
        if style.get("edgeStyle").is_some_and(|s| {
            !matches!(
                s,
                "orthogonalEdgeStyle" | "elbowEdgeStyle" | "segmentEdgeStyle" | "none"
            )
        }) {
            self.find(
                line_number,
                Some(&cell.address),
                Problem::Dropped(
                    "a style of connector this reader does not route",
                    "drawn straight",
                ),
            );
        }
        let route = if orthogonal {
            geometry::orthogonal(start, &points, end)
        } else {
            geometry::straight(start, &points, end)
        };
        let head = self.end(
            style.get("endArrow").unwrap_or("classic"),
            style.get("endFill"),
            cell,
        );
        let tail = self.end(
            style.get("startArrow").unwrap_or("none"),
            style.get("startFill"),
            cell,
        );
        let line = if style.is("dashed", "1") {
            let first = style
                .get("dashPattern")
                .and_then(|p| p.split_whitespace().next())
                .and_then(|n| n.parse::<f64>().ok());
            if first.is_some_and(|n| n <= 2.0) {
                Line::Dotted
            } else {
                Line::Dashed
            }
        } else if style.number("strokeWidth").is_some_and(|w| w >= 3.0) {
            Line::Thick
        } else {
            Line::Solid
        };
        // The label: the edge's own value where its geometry says, otherwise the first
        // child label.
        let own = if cell.html {
            html_text(&cell.value)
        } else {
            plain_text(&cell.value)
        };
        let mut text = String::new();
        let mut label = None;
        let mut extra = 0usize;
        if !own.is_empty() {
            label = Some(label_box(&route, &own, &cell.geometry));
            text = own;
        }
        for &child in label_cells.into_iter().flatten() {
            let child_cell = &cells[child];
            if !shown[child] {
                continue;
            }
            let words = if child_cell.html {
                html_text(&child_cell.value)
            } else {
                plain_text(&child_cell.value)
            };
            if words.is_empty() {
                continue;
            }
            if text.is_empty() {
                label = Some(label_box(&route, &words, &child_cell.geometry));
                text = words;
            } else {
                extra += 1;
            }
        }
        if extra > 0 {
            self.find(
                line_number,
                Some(&cell.address),
                Problem::Dropped("a second label", "drawn with its first label only"),
            );
        }
        if text.chars().count() > MAX_LABEL_CHARS {
            self.find(
                line_number,
                Some(&cell.address),
                Problem::Limit(format!(
                    "the label of the line `{}` has more than {MAX_LABEL_CHARS} characters",
                    quoted(&cell.id)
                )),
            );
            return None;
        }
        let joins = match (from, to) {
            (Some(a), Some(b)) => Some([cells[a].address.clone(), cells[b].address.clone()]),
            _ => None,
        };
        Some(Some(Part {
            kind: PartKind::Edge,
            address: cell.address.clone(),
            text,
            route: route.iter().map(|[x, y]| [x.whole(), y.whole()]).collect(),
            joins,
            line,
            head,
            tail,
            tags: cell.tags.clone(),
            label,
            ..Part::default()
        }))
    }

    /// What an end of a line is drawn with, from Draw.io's name of it and its fill.
    fn end(&mut self, name: &str, fill: Option<&str>, cell: &Cell<'_>) -> Head {
        let filled = fill != Some("0");
        match name {
            "none" | "" => Head::None,
            "classic" | "classicThin" => {
                if filled {
                    Head::Arrow
                } else {
                    Head::HollowTriangle
                }
            }
            "block" | "blockThin" => {
                if filled {
                    Head::Triangle
                } else {
                    Head::HollowTriangle
                }
            }
            "open" | "openThin" | "openAsync" => Head::Open,
            "diamond" | "diamondThin" => {
                if filled {
                    Head::Diamond
                } else {
                    Head::HollowDiamond
                }
            }
            "oval" => {
                if filled {
                    Head::Circle
                } else {
                    Head::HollowCircle
                }
            }
            "dash" => Head::Bar,
            "cross" => Head::Cross,
            _ => {
                let line = self.line(cell.element);
                self.find(
                    line,
                    Some(&cell.address),
                    Problem::Dropped(
                        "an end this reader does not draw",
                        "drawn with no end there",
                    ),
                );
                Head::None
            }
        }
    }
}

/// A number of a drawing, already checked to be within [`MAX_COORDINATE`] of zero or the
/// sum of a few such, rounded to a whole number once, when a part is written.
trait Whole {
    fn whole(self) -> i64;
}

impl Whole for f64 {
    #[allow(clippy::cast_possible_truncation)]
    fn whole(self) -> i64 {
        self.round() as i64
    }
}

/// The outline a line is clipped to, from a vertex's style.
fn outline(style: &Style) -> Outline {
    let name = style
        .get("shape")
        .or_else(|| style.named.first().map(String::as_str))
        .unwrap_or_default();
    match name {
        "ellipse" => Outline::Ellipse,
        "rhombus" => Outline::Diamond,
        _ => Outline::Rectangle,
    }
}

/// The box of a label along a route: at the fraction its geometry's `x` gives, from -1 at
/// the start to 1 at the end, `y` across the route, and its `offset`; sized for its lines as
/// the player draws a label of a line, at 22 units.
fn label_box(route: &[Point], text: &str, geometry: &Geometry) -> ([i64; 2], [i64; 2]) {
    let fraction = if geometry.relative {
        f64::midpoint(geometry.x, 1.0)
    } else {
        0.5
    };
    let (point, across) = geometry::along(route, fraction);
    let offset = geometry.offset.unwrap_or([0.0, 0.0]);
    let cx = point[0] + across[0] * geometry.y + offset[0];
    let cy = point[1] + across[1] * geometry.y + offset[1];
    let longest = text
        .split('\n')
        .map(|line| line.chars().count())
        .max()
        .unwrap_or(0);
    let lines = i64::try_from(text.split('\n').count()).unwrap_or(1);
    let width = i64::try_from(longest).unwrap_or(500) * 13 + 16;
    // A line of 22 units at 1.2 lines apart, and a little room.
    let height = lines * 27 + 3;
    (
        [cx.whole() - width / 2, cy.whole() - height / 2],
        [width, height],
    )
}

/// How much larger the player draws a Draw.io drawing than the file: Draw.io writes its
/// labels at 12 pixels, and the player at 24 units, so at twice the size a label takes the
/// room in its box that it takes in Draw.io.
pub const SCALE: i64 = 2;

/// Move every part so that the drawing's bounds start at zero, at [`SCALE`] times the size
/// of the file, and give its extent. A label keeps its size and its middle moves.
fn settle(mut parts: Vec<Part>) -> Placed {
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
    let shift = |[x, y]: [i64; 2]| [(x - low[0]) * SCALE, (y - low[1]) * SCALE];
    for part in &mut parts {
        if !part.kind.is_link() {
            part.at = shift(part.at);
            part.size = [part.size[0] * SCALE, part.size[1] * SCALE];
        }
        part.route = part.route.iter().copied().map(shift).collect();
        if let Some((at, size)) = part.label {
            let [x, y] = shift([at[0] + size[0] / 2, at[1] + size[1] / 2]);
            part.label = Some(([x - size[0] / 2, y - size[1] / 2], size));
        }
    }
    Placed {
        parts,
        extent: [(high[0] - low[0]) * SCALE, (high[1] - low[1]) * SCALE],
    }
}

/// A plain label as text: its lines kept, each with its runs of spaces made one, its hidden
/// characters removed, and empty lines dropped. The player wraps each line to its box.
fn plain_text(value: &str) -> String {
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

/// A label written as HTML as text: `<br>`, `<div>` and `<p>` break a line, every other tag
/// is removed, entities are decoded once, `&nbsp;` as a space, and hidden characters are
/// removed. A line break written in the HTML's source is a space, as a browser shows it. No
/// markup survives; the renderer writes the text with `textContent` in any case.
fn html_text(value: &str) -> String {
    let mut out = String::new();
    let spaced = value.replace(['\n', '\r'], " ");
    let mut rest = spaced.as_str();
    while let Some(open) = rest.find('<') {
        out.push_str(&rest[..open]);
        let Some(close) = rest[open..].find('>') else {
            // A `<` with no `>` is text.
            out.push_str(&rest[open..]);
            rest = "";
            break;
        };
        let tag = rest[open + 1..open + close].trim().to_ascii_lowercase();
        let name = tag
            .trim_start_matches('/')
            .split(|c: char| c.is_whitespace() || c == '/')
            .next()
            .unwrap_or("");
        if matches!(name, "br" | "div" | "p") {
            out.push('\n');
        }
        rest = &rest[open + close + 1..];
    }
    out.push_str(rest);
    plain_text(&decode(&out))
}

/// The entities of HTML a label of Draw.io holds, decoded once: the five of XML, `&nbsp;`,
/// and numeric references. Any other is left as written.
fn decode(text: &str) -> String {
    let mut out = String::new();
    let mut rest = text;
    while let Some(amp) = rest.find('&') {
        out.push_str(&rest[..amp]);
        let after = &rest[amp + 1..];
        let end = after.find(';').filter(|&end| end <= 10);
        let Some(end) = end else {
            out.push('&');
            rest = after;
            continue;
        };
        let name = &after[..end];
        let decoded = match name {
            "amp" => Some('&'),
            "lt" => Some('<'),
            "gt" => Some('>'),
            "quot" => Some('"'),
            "apos" => Some('\''),
            "nbsp" => Some(' '),
            _ => name.strip_prefix('#').and_then(|number| {
                let value = match number.strip_prefix(['x', 'X']) {
                    Some(hex) => u32::from_str_radix(hex, 16).ok(),
                    None => number.parse::<u32>().ok(),
                };
                value.and_then(char::from_u32)
            }),
        };
        if let Some(c) = decoded {
            out.push(c);
            rest = &after[end + 1..];
        } else {
            out.push('&');
            rest = after;
        }
    }
    out.push_str(rest);
    out
}

#[cfg(test)]
mod tests;
