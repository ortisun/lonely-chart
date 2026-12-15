//! The reader of BPMN 2.0 files (design 30, decisions 1 to 8).
//!
//! A BPMN file is XML: `<definitions>` holds the model, the processes with their events,
//! activities, gateways, flows and data, and a collaboration with its pools and message
//! flows; then one `<BPMNDiagram>` or more, each a plane whose `<BPMNShape>` and `<BPMNEdge>`
//! give a place to an element of the model. The reader draws one diagram, the first or the
//! one a view names with `diagram`, where the file places each part, at twice its size.
//!
//! Names are matched by namespace and local name, never by prefix, so `bpmn:`, `bpmn2:`,
//! `semantic:` or no prefix read the same. An element or an attribute of another namespace,
//! as `camunda:` or `zeebe:`, is skipped without a word, and so is every expression, script
//! and condition: a story over a process illustrates it and never executes it. The notation
//! keeps its meaning: an event is a circle whose outline says which, a gateway a diamond with
//! its marker, a task a rounded box with its kind's marker (design 30, decision 5). A tag is
//! a word `#tag` at the start of a word of an element's `<documentation>` (decision 8).
//!
//! ```
//! let file = r#"<?xml version="1.0" encoding="UTF-8"?>
//! <bpmn:definitions xmlns:bpmn="http://www.omg.org/spec/BPMN/20100524/MODEL"
//!     xmlns:bpmndi="http://www.omg.org/spec/BPMN/20100524/DI"
//!     xmlns:dc="http://www.omg.org/spec/DD/20100524/DC"
//!     xmlns:di="http://www.omg.org/spec/DD/20100524/DI" id="refund">
//!   <bpmn:process id="Process_1">
//!     <bpmn:startEvent id="Start" name="Asked"/>
//!     <bpmn:userTask id="Review" name="Review it">
//!       <bpmn:documentation>#review</bpmn:documentation>
//!     </bpmn:userTask>
//!     <bpmn:sequenceFlow id="Flow" sourceRef="Start" targetRef="Review"/>
//!   </bpmn:process>
//!   <bpmndi:BPMNDiagram id="Diagram">
//!     <bpmndi:BPMNPlane id="Plane" bpmnElement="Process_1">
//!       <bpmndi:BPMNShape id="Start_di" bpmnElement="Start">
//!         <dc:Bounds x="100" y="100" width="36" height="36"/>
//!       </bpmndi:BPMNShape>
//!       <bpmndi:BPMNShape id="Review_di" bpmnElement="Review">
//!         <dc:Bounds x="200" y="78" width="100" height="80"/>
//!       </bpmndi:BPMNShape>
//!       <bpmndi:BPMNEdge id="Flow_di" bpmnElement="Flow">
//!         <di:waypoint x="136" y="118"/>
//!         <di:waypoint x="200" y="118"/>
//!       </bpmndi:BPMNEdge>
//!     </bpmndi:BPMNPlane>
//!   </bpmndi:BPMNDiagram>
//! </bpmn:definitions>"#;
//! let placed = lcl::drawing::bpmn::read(file, None).placed.expect("a diagram");
//! let start = &placed.parts[0];
//! assert_eq!(start.shape.map(lcl::drawing::Shape::word), Some("circle"));
//! assert_eq!(start.border.map(lcl::drawing::Border::word), Some("thin"));
//! let review = &placed.parts[1];
//! assert_eq!(review.markers, ["user-task"]);
//! assert_eq!(review.tags, ["review"]);
//! assert_eq!(placed.parts[2].joins, Some(["Start".to_owned(), "Review".to_owned()]));
//! ```

use std::collections::HashMap;

use super::{
    Border, DrillDown, Finding, Head, Line, MARKERS, MAX_COORDINATE, MAX_LABEL_CHARS,
    MAX_LINE_POINTS, MAX_NESTING, MAX_PAGES, MAX_PARTS, MAX_POINTS, Part, PartKind, Placed,
    Problem, Reading, Shape, Side, Whole, nameable, plain_text, quoted, refused, settle, tags,
};
use crate::xml::read::{Child, Element, elements_at_most};

/// How much larger the player draws a BPMN diagram than the file: twice, since a modeler
/// writes its text at 12 pixels and the player at about 24 units.
pub const SCALE: i64 = 2;

/// The longest text of a text annotation, in characters, after it is cleaned; a label of
/// any other part may have [`MAX_LABEL_CHARS`].
pub const MAX_ANNOTATION_CHARS: usize = 2_000;

/// The namespace of the model of BPMN 2.0.
const MODEL: &str = "http://www.omg.org/spec/BPMN/20100524/MODEL";
/// The namespace of the diagrams of BPMN 2.0.
const BPMNDI: &str = "http://www.omg.org/spec/BPMN/20100524/DI";
/// The namespaces of the bounds and the waypoints of a diagram.
const DC: &str = "http://www.omg.org/spec/DD/20100524/DC";
const DI: &str = "http://www.omg.org/spec/DD/20100524/DI";
/// The namespaces of the colors bpmn.io and other modelers write on a shape.
const COLORS: &[&str] = &[
    "http://bpmn.io/schema/bpmn/biocolor/1.0",
    "http://www.omg.org/spec/BPMN/non-normative/color/1.0",
];

/// The most levels of drill-downs read below a view's diagram, as many as a chain of dives
/// may go (design 30, decisions 12 and 14).
pub const MAX_DRILL_DEPTH: usize = crate::semantic::hooks::MAX_DEPTH;

/// The size of a label under a part that the diagram gives no box, as bpmn-js places it.
const LABEL_SIZE: [i64; 2] = [90, 20];

/// The elements a choreography or a conversation is made of, which this reader refuses.
const REFUSED: &[&str] = &[
    "choreography",
    "conversation",
    "callConversation",
    "subConversation",
    "globalConversation",
    "conversationLink",
    "choreographyTask",
    "subChoreography",
    "callChoreography",
    "globalChoreographyTask",
];

/// Read a BPMN file and give the parts of one of its diagrams: the one whose `id`, or the
/// `id` of the element its plane draws, is `diagram`, otherwise the first.
#[must_use]
pub fn read(text: &str, diagram: Option<&str>) -> Reading {
    let mut reader = Reader {
        lines: crate::span::LineIndex::new(text),
        text,
        findings: Vec::new(),
        shared: Vec::new(),
        drill_downs: Vec::new(),
    };
    let placed = reader.file(diagram);
    let failed = reader.findings.iter().any(|f| f.problem.is_error());
    Reading {
        drill_downs: if failed {
            Vec::new()
        } else {
            reader.drill_downs
        },
        placed: if failed { None } else { placed },
        findings: reader.findings,
        shared: reader.shared,
    }
}

/// An element of the file with its namespace resolved.
struct Node<'a> {
    element: &'a Element,
    /// Its namespace, or `None` for an undeclared prefix or no namespace.
    namespace: Option<String>,
    /// True when it has an attribute in a namespace of colors.
    colored: bool,
    children: Vec<Node<'a>>,
}

impl<'a> Node<'a> {
    /// Resolve the namespaces of `element` and of everything inside it, given the
    /// declarations in scope, innermost last.
    fn new(element: &'a Element, scope: &mut Vec<(String, String)>) -> Self {
        let before = scope.len();
        for attribute in &element.attributes {
            if attribute.name == "xmlns" {
                scope.push((String::new(), attribute.value.clone()));
            } else if let Some(prefix) = attribute.name.strip_prefix("xmlns:") {
                scope.push((prefix.to_owned(), attribute.value.clone()));
            }
        }
        let resolve = |prefix: &str| {
            scope
                .iter()
                .rev()
                .find(|(known, _)| known == prefix)
                .map(|(_, uri)| uri.clone())
        };
        let namespace = resolve(
            element
                .name
                .split_once(':')
                .map_or("", |(prefix, _)| prefix),
        );
        let colored = element.attributes.iter().any(|attribute| {
            attribute
                .name
                .split_once(':')
                .filter(|(prefix, _)| *prefix != "xmlns")
                .and_then(|(prefix, _)| resolve(prefix))
                .is_some_and(|uri| COLORS.contains(&uri.as_str()))
        });
        let children = element
            .elements()
            .map(|child| Node::new(child, scope))
            .collect();
        scope.truncate(before);
        Node {
            element,
            namespace,
            colored,
            children,
        }
    }

    fn is(&self, namespace: &str, local: &str) -> bool {
        self.namespace.as_deref() == Some(namespace) && self.element.local() == local
    }

    fn local(&self) -> &str {
        self.element.local()
    }

    fn in_model(&self) -> bool {
        self.namespace.as_deref() == Some(MODEL)
    }

    /// The value of an attribute written with no prefix, as BPMN writes its own.
    fn attribute(&self, name: &str) -> Option<&str> {
        self.element
            .attributes
            .iter()
            .find(|attribute| attribute.name == name)
            .map(|attribute| attribute.value.as_str())
    }

    fn child(&self, namespace: &str, local: &str) -> Option<&Node<'a>> {
        self.children
            .iter()
            .find(|child| child.is(namespace, local))
    }

    fn children_of<'s>(
        &'s self,
        namespace: &'s str,
        local: &'s str,
    ) -> impl Iterator<Item = &'s Node<'a>> + 's {
        self.children
            .iter()
            .filter(move |child| child.is(namespace, local))
    }

    /// The text inside, its pieces joined.
    fn text(&self) -> String {
        self.element
            .children
            .iter()
            .filter_map(|child| match child {
                Child::Text { value, .. } => Some(value.as_str()),
                _ => None,
            })
            .collect()
    }
}

/// An element of the model, with the element that holds it.
struct Modeled<'n, 'a> {
    node: &'n Node<'a>,
    parent: Option<&'n Node<'a>>,
}

/// What a box of the diagram looks like.
struct Look {
    shape: Shape,
    border: Option<Border>,
    markers: Vec<&'static str>,
    /// True when its label stands under it rather than inside.
    outside: bool,
    title: Option<Side>,
    /// The most characters of its label.
    most: usize,
}

struct Reader<'t> {
    lines: crate::span::LineIndex,
    text: &'t str,
    findings: Vec<Finding>,
    shared: Vec<String>,
    /// The collapsed subprocesses of the diagram read that have a diagram of their own.
    drill_downs: Vec<DrillDown>,
}

impl Reader<'_> {
    fn find(&mut self, line: usize, address: Option<&str>, problem: Problem) {
        self.findings.push(Finding {
            line,
            address: address.map(str::to_owned),
            problem,
        });
    }

    fn line(&self, node: &Node<'_>) -> usize {
        self.lines.position(self.text, node.element.span.start).line
    }

    #[allow(clippy::too_many_lines)]
    fn file(&mut self, diagram: Option<&str>) -> Option<Placed> {
        let root = match elements_at_most(self.text, "definitions", super::MAX_ELEMENTS) {
            Ok(root) => root,
            Err(refusal) => {
                let problem = refused(
                    &refusal,
                    "A BPMN modeler writes none, so save the file from the modeler again",
                );
                self.find(refusal.line, None, problem);
                return None;
            }
        };
        let root = Node::new(&root, &mut Vec::new());
        if !root.is(MODEL, "definitions") {
            let line = self.line(&root);
            self.find(
                line,
                None,
                Problem::Unreadable(format!(
                    "it is not a BPMN 2.0 file: its root element is `<{}>`, and a BPMN file's is `<definitions>` in the namespace `{MODEL}`",
                    root.element.name
                )),
            );
            return None;
        }
        let mut model: HashMap<String, Modeled<'_, '_>> = HashMap::new();
        if !self.model(&root, None, 0, &mut model) {
            return None;
        }
        let diagrams: Vec<&Node<'_>> = root.children_of(BPMNDI, "BPMNDiagram").collect();
        if diagrams.is_empty() {
            self.find(
                0,
                None,
                Problem::Unsupported(
                    "no diagram, no `<BPMNDiagram>`, so nothing in it has a place: open it in a BPMN modeler, which lays it out, and save it".to_owned(),
                ),
            );
            return None;
        }
        if diagrams.len() > MAX_PAGES {
            self.find(
                0,
                None,
                Problem::Limit(format!(
                    "it has {} diagrams, and a file may have {MAX_PAGES}",
                    diagrams.len()
                )),
            );
            return None;
        }
        let plane_of = |diagram: &Node<'_>| {
            diagram
                .child(BPMNDI, "BPMNPlane")
                .and_then(|plane| plane.attribute("bpmnElement"))
                .map(str::to_owned)
        };
        let chosen = match diagram {
            None => diagrams[0],
            Some(wanted) => {
                if let Some(found) = diagrams.iter().find(|each| {
                    each.attribute("id") == Some(wanted)
                        || plane_of(each).as_deref() == Some(wanted)
                }) {
                    found
                } else {
                    let names: Vec<String> = diagrams
                        .iter()
                        .map(|each| {
                            let id = quoted(each.attribute("id").unwrap_or_default());
                            match plane_of(each) {
                                Some(drawn) => format!("`{id}`, of `{}`", quoted(&drawn)),
                                None => format!("`{id}`"),
                            }
                        })
                        .collect();
                    self.find(
                        0,
                        None,
                        Problem::Unreadable(format!(
                            "it has no diagram `{}`; its diagrams are {}",
                            quoted(wanted),
                            crate::resolution::join(&names, "and")
                        )),
                    );
                    return None;
                }
            }
        };
        let Some(plane) = chosen.child(BPMNDI, "BPMNPlane") else {
            let line = self.line(chosen);
            self.find(
                line,
                None,
                Problem::Unreadable("its diagram has no `<BPMNPlane>`".to_owned()),
            );
            return None;
        };
        let placed = self.plane(plane, &model)?;
        let mut visited: Vec<String> = plane_of(chosen).into_iter().collect();
        self.drill_downs = self.drill(&diagrams, &model, &placed, 1, &mut visited);
        Some(placed)
    }

    /// The drill-downs of `placed`, a diagram `depth` dives below the view's: each collapsed
    /// subprocess that another diagram of the file draws inside, as bpmn-js writes one, read
    /// with its own findings and its own drill-downs. One deeper than [`MAX_DRILL_DEPTH`],
    /// or one read already, which only a file written by hand can make, is not followed.
    fn drill(
        &mut self,
        diagrams: &[&Node<'_>],
        model: &HashMap<String, Modeled<'_, '_>>,
        placed: &Placed,
        depth: usize,
        visited: &mut Vec<String>,
    ) -> Vec<DrillDown> {
        let mut found = Vec::new();
        for part in &placed.parts {
            if !part.markers.contains(&"collapsed")
                || !model.get(&part.address).is_some_and(|element| {
                    matches!(
                        element.node.local(),
                        "subProcess" | "transaction" | "adHocSubProcess"
                    )
                })
                || visited.contains(&part.address)
            {
                continue;
            }
            let Some(plane) = diagrams
                .iter()
                .filter_map(|each| each.child(BPMNDI, "BPMNPlane"))
                .find(|plane| plane.attribute("bpmnElement") == Some(part.address.as_str()))
            else {
                continue;
            };
            if depth > MAX_DRILL_DEPTH {
                self.find(
                    0,
                    Some(&part.address),
                    Problem::Dropped(
                        "a diagram of its own deeper than a viewer dives, three levels below the view",
                        "drawn collapsed, and opens nothing",
                    ),
                );
                continue;
            }
            visited.push(part.address.clone());
            let findings = std::mem::take(&mut self.findings);
            let shared = std::mem::take(&mut self.shared);
            let inner = self.plane(plane, model);
            let failed = self.findings.iter().any(|f| f.problem.is_error());
            let deeper = match (&inner, failed) {
                (Some(inner), false) => self.drill(diagrams, model, inner, depth + 1, visited),
                _ => Vec::new(),
            };
            found.push(DrillDown {
                address: part.address.clone(),
                reading: Reading {
                    placed: if failed { None } else { inner },
                    findings: std::mem::replace(&mut self.findings, findings),
                    shared: std::mem::replace(&mut self.shared, shared),
                    drill_downs: deeper,
                },
            });
        }
        found
    }

    /// Index every element of the model by its `id`, refusing a choreography, a conversation
    /// or a nesting past the limit; false when the file is refused.
    fn model<'n, 'a>(
        &mut self,
        node: &'n Node<'a>,
        parent: Option<&'n Node<'a>>,
        depth: usize,
        model: &mut HashMap<String, Modeled<'n, 'a>>,
    ) -> bool {
        if !node.in_model() {
            return true;
        }
        if REFUSED.contains(&node.local()) {
            let line = self.line(node);
            self.find(
                line,
                None,
                Problem::Unsupported(format!(
                    "a `<{}>`, part of a choreography or a conversation, which this reader does not draw",
                    node.local()
                )),
            );
            return false;
        }
        let deeper = matches!(
            node.local(),
            "subProcess" | "transaction" | "adHocSubProcess" | "lane"
        );
        let depth = depth + usize::from(deeper);
        if depth > MAX_NESTING {
            let line = self.line(node);
            self.find(
                line,
                None,
                Problem::Limit(format!(
                    "its subprocesses and lanes are nested more than {MAX_NESTING} deep"
                )),
            );
            return false;
        }
        if let Some(id) = node.attribute("id") {
            model
                .entry(id.to_owned())
                .or_insert(Modeled { node, parent });
        }
        node.children
            .iter()
            .all(|child| self.model(child, Some(node), depth, model))
    }

    /// The parts of a plane: its shapes, then its edges, in the order the file writes them.
    #[allow(clippy::too_many_lines)]
    fn plane(
        &mut self,
        plane: &Node<'_>,
        model: &HashMap<String, Modeled<'_, '_>>,
    ) -> Option<Placed> {
        let drawn: Vec<&Node<'_>> = plane
            .children
            .iter()
            .filter(|child| child.is(BPMNDI, "BPMNShape") || child.is(BPMNDI, "BPMNEdge"))
            .collect();
        if drawn.len() > MAX_PARTS {
            self.find(
                0,
                None,
                Problem::Limit(format!(
                    "its diagram has {} shapes and edges, and a diagram may have {MAX_PARTS}",
                    drawn.len()
                )),
            );
            return None;
        }
        // The address of each part: the `id` of the element it draws; a second shape of one
        // element is drawn, and neither can be named.
        let mut seen: HashMap<&str, usize> = HashMap::new();
        let mut twice: Vec<(usize, String)> = Vec::new();
        let mut addresses = Vec::new();
        let mut elements = Vec::new();
        for (index, di) in drawn.iter().enumerate() {
            let line = self.line(di);
            let Some(id) = di.attribute("bpmnElement") else {
                self.find(
                    line,
                    None,
                    Problem::Unreadable(format!(
                        "the `<{}>` `{}` names no element with `bpmnElement`",
                        di.local(),
                        quoted(di.attribute("id").unwrap_or_default())
                    )),
                );
                return None;
            };
            let Some(element) = model.get(id) else {
                self.find(
                    line,
                    None,
                    Problem::Unreadable(format!(
                        "the `<{}>` `{}` draws `{}`, which the model of the file does not hold",
                        di.local(),
                        quoted(di.attribute("id").unwrap_or_default()),
                        quoted(id)
                    )),
                );
                return None;
            };
            let count = seen.entry(id).or_insert(0);
            *count += 1;
            let address = if *count > 1 {
                if !self.shared.iter().any(|known| known == id) {
                    self.shared.push(id.to_owned());
                    twice.push((line, id.to_owned()));
                }
                format!("{id}~{count}")
            } else if nameable(id) {
                id.to_owned()
            } else {
                self.find(line, None, Problem::Name(format!(
                    "the element `{}` is drawn, but a document cannot name it: an address has letters, digits, `_`, `.`, `:` and `-`, at most 128 bytes",
                    quoted(id)
                )));
                format!("element~{index}")
            };
            addresses.push(address);
            elements.push(element);
        }
        for (line, id) in twice {
            self.find(
                line,
                Some(&id),
                Problem::Name(format!(
                    "the element `{}` is drawn twice, so a document cannot name it",
                    quoted(&id)
                )),
            );
        }
        let first: HashMap<&str, &str> = drawn
            .iter()
            .zip(&addresses)
            .rev()
            .filter_map(|(di, address)| Some((di.attribute("bpmnElement")?, address.as_str())))
            .collect();
        let mut boxes = Vec::new();
        let mut links = Vec::new();
        let mut points_in_all = 0usize;
        for ((di, element), address) in drawn.iter().zip(&elements).zip(&addresses) {
            let line = self.line(di);
            if di.colored || element.node.colored {
                self.find(
                    line,
                    Some(address),
                    Problem::Dropped("colors written in the file", "drawn in the theme's colors"),
                );
            }
            let tags = self.tags_of(element.node, address);
            if di.is(BPMNDI, "BPMNShape") {
                let look = self.look(element, di, address)?;
                let [x, y, width, height] = self.bounds(di, address)?;
                let text = self.label(element, model, address, look.most)?;
                let label = if look.outside && !text.is_empty() {
                    Some(
                        match di
                            .child(BPMNDI, "BPMNLabel")
                            .and_then(|l| l.child(DC, "Bounds"))
                        {
                            Some(bounds) => {
                                let [lx, ly, lw, lh] = self.numbers(bounds, address)?;
                                ([lx.whole(), ly.whole()], [lw.whole(), lh.whole()])
                            }
                            None => (
                                [
                                    (x + width / 2.0).whole() - LABEL_SIZE[0] / 2,
                                    (y + height).whole(),
                                ],
                                LABEL_SIZE,
                            ),
                        },
                    )
                } else {
                    None
                };
                boxes.push(Part {
                    kind: PartKind::Node,
                    address: address.clone(),
                    text,
                    shape: Some(look.shape),
                    at: [x.whole(), y.whole()],
                    size: [width.whole(), height.whole()],
                    tags,
                    label,
                    border: look.border,
                    markers: look.markers,
                    title: look.title,
                    ..Part::default()
                });
            } else {
                let (line_style, head, tail) = self.flow(element, address, model)?;
                let mut route = Vec::new();
                for waypoint in di.children_of(DI, "waypoint") {
                    let x = self.number(waypoint, "x", address)?;
                    let y = self.number(waypoint, "y", address)?;
                    route.push([x.whole(), y.whole()]);
                }
                if route.len() < 2 {
                    self.find(
                        line,
                        Some(address),
                        Problem::Unreadable(format!(
                            "the edge of `{}` has {} waypoints, and a line has two at least",
                            quoted(address),
                            route.len()
                        )),
                    );
                    return None;
                }
                if route.len() > MAX_LINE_POINTS {
                    self.find(
                        line,
                        Some(address),
                        Problem::Limit(format!(
                            "the edge of `{}` has {} waypoints, and a line may have {MAX_LINE_POINTS}",
                            quoted(address),
                            route.len()
                        )),
                    );
                    return None;
                }
                points_in_all += route.len();
                if points_in_all > MAX_POINTS {
                    self.find(
                        line,
                        None,
                        Problem::Limit(format!(
                            "its diagram has more than {MAX_POINTS} waypoints in all"
                        )),
                    );
                    return None;
                }
                let joins = ends(element).and_then(|[from, to]| {
                    Some([
                        (*first.get(from.as_str())?).to_owned(),
                        (*first.get(to.as_str())?).to_owned(),
                    ])
                });
                let text = self.label(element, model, address, MAX_LABEL_CHARS)?;
                let label = match di
                    .child(BPMNDI, "BPMNLabel")
                    .and_then(|l| l.child(DC, "Bounds"))
                {
                    Some(bounds) if !text.is_empty() => {
                        let [lx, ly, lw, lh] = self.numbers(bounds, address)?;
                        Some(([lx.whole(), ly.whole()], [lw.whole(), lh.whole()]))
                    }
                    _ => None,
                };
                links.push(Part {
                    kind: PartKind::Edge,
                    address: address.clone(),
                    text,
                    route,
                    joins,
                    line: line_style,
                    head,
                    tail,
                    tags,
                    label,
                    ..Part::default()
                });
            }
        }
        boxes.extend(links);
        Some(settle(boxes, SCALE))
    }

    /// The tags of an element: the words `#tag` of its `<documentation>`.
    fn tags_of(&mut self, node: &Node<'_>, address: &str) -> Vec<String> {
        let mut found = Vec::new();
        for documentation in node.children_of(MODEL, "documentation") {
            let (tags, refused) = tags::hashed(&documentation.text());
            for why in refused {
                let line = self.line(documentation);
                self.find(line, Some(address), Problem::Name(why));
            }
            for tag in tags {
                if !found.contains(&tag) {
                    found.push(tag);
                }
            }
        }
        found
    }

    /// The label of an element: its `name`, the text of an annotation, or the value of a
    /// group's category; `None` with an error past its limit.
    fn label(
        &mut self,
        element: &Modeled<'_, '_>,
        model: &HashMap<String, Modeled<'_, '_>>,
        address: &str,
        most: usize,
    ) -> Option<String> {
        let node = element.node;
        let raw = match node.local() {
            "textAnnotation" => node
                .child(MODEL, "text")
                .map(Node::text)
                .unwrap_or_default(),
            "group" => node
                .attribute("categoryValueRef")
                .and_then(|id| model.get(id))
                .and_then(|value| value.node.attribute("value"))
                .unwrap_or_default()
                .to_owned(),
            _ => node.attribute("name").unwrap_or_default().to_owned(),
        };
        let text = plain_text(&raw);
        let count = text.chars().count();
        if count > most {
            let line = self.line(node);
            self.find(
                line,
                Some(address),
                Problem::Limit(format!(
                    "the label of `{}` has {count} characters, and it may have {most}",
                    quoted(address)
                )),
            );
            return None;
        }
        Some(text)
    }

    /// The bounds of a shape, each within the limit of a coordinate.
    fn bounds(&mut self, di: &Node<'_>, address: &str) -> Option<[f64; 4]> {
        let Some(bounds) = di.child(DC, "Bounds") else {
            let line = self.line(di);
            self.find(
                line,
                Some(address),
                Problem::Unreadable(format!(
                    "the shape of `{}` has no `<dc:Bounds>`",
                    quoted(address)
                )),
            );
            return None;
        };
        self.numbers(bounds, address)
    }

    fn numbers(&mut self, bounds: &Node<'_>, address: &str) -> Option<[f64; 4]> {
        Some([
            self.number(bounds, "x", address)?,
            self.number(bounds, "y", address)?,
            self.number(bounds, "width", address)?,
            self.number(bounds, "height", address)?,
        ])
    }

    /// A number of the diagram: finite and within [`MAX_COORDINATE`] of zero.
    fn number(&mut self, node: &Node<'_>, name: &str, address: &str) -> Option<f64> {
        let written = node.attribute(name).unwrap_or_default();
        match written.trim().parse::<f64>() {
            Ok(value) if value.is_finite() && value.abs() <= MAX_COORDINATE => Some(value),
            _ => {
                let line = self.line(node);
                self.find(
                    line,
                    Some(address),
                    Problem::Limit(format!(
                        "the part `{}` has `{name}` = `{}`, which is not a number within {MAX_COORDINATE} of zero",
                        quoted(address),
                        quoted(written)
                    )),
                );
                None
            }
        }
    }

    /// The look of a shape: the BPMN notation of the element it draws (design 30, decision
    /// 5); `None` with an error for an element this reader does not draw.
    fn look(&mut self, element: &Modeled<'_, '_>, di: &Node<'_>, address: &str) -> Option<Look> {
        let node = element.node;
        let look = event_look(node)
            .or_else(|| activity_look(node, di))
            .or_else(|| other_look(node, di));
        if look.is_none() {
            let line = self.line(di);
            self.find(
                line,
                Some(address),
                Problem::Unsupported(format!(
                    "a shape of a `<{}>`, `{}`, which this reader does not draw",
                    node.local(),
                    quoted(address)
                )),
            );
        }
        debug_assert!(
            look.iter()
                .flat_map(|look| &look.markers)
                .all(|marker| MARKERS.contains(marker))
        );
        look
    }

    /// How a flow is drawn: its line, its last end and its first end (design 30, decision
    /// 5); `None` with an error for an element that is not a flow.
    fn flow(
        &mut self,
        element: &Modeled<'_, '_>,
        address: &str,
        model: &HashMap<String, Modeled<'_, '_>>,
    ) -> Option<(Line, Head, Head)> {
        let node = element.node;
        let flow = match node.local() {
            "sequenceFlow" => {
                let id = node.attribute("id").unwrap_or_default();
                let source = node.attribute("sourceRef").and_then(|id| model.get(id));
                let source_local = source.map_or("", |source| source.node.local());
                let tail =
                    if source.is_some_and(|source| source.node.attribute("default") == Some(id)) {
                        Head::Slash
                    } else if node.child(MODEL, "conditionExpression").is_some()
                        && is_activity(source_local)
                    {
                        Head::HollowDiamond
                    } else {
                        Head::None
                    };
                (Line::Solid, Head::Arrow, tail)
            }
            "messageFlow" => (Line::Dashed, Head::HollowTriangle, Head::HollowCircle),
            "association" => match node.attribute("associationDirection") {
                Some("One") => (Line::Dotted, Head::Open, Head::None),
                Some("Both") => (Line::Dotted, Head::Open, Head::Open),
                _ => (Line::Dotted, Head::None, Head::None),
            },
            "dataInputAssociation" | "dataOutputAssociation" => {
                (Line::Dotted, Head::Open, Head::None)
            }
            local => {
                let line = self.line(node);
                self.find(
                    line,
                    Some(address),
                    Problem::Unsupported(format!(
                        "an edge of a `<{local}>`, `{}`, which this reader does not draw",
                        quoted(address)
                    )),
                );
                return None;
            }
        };
        Some(flow)
    }
}

impl Look {
    /// A look whose label is written inside the shape, at most [`MAX_LABEL_CHARS`] long.
    fn inside(shape: Shape, border: Option<Border>, markers: Vec<&'static str>) -> Self {
        Self {
            shape,
            border,
            markers,
            outside: false,
            title: None,
            most: MAX_LABEL_CHARS,
        }
    }

    /// A look whose label stands outside the shape, under it by default.
    fn outside(shape: Shape, border: Option<Border>, markers: Vec<&'static str>) -> Self {
        Self {
            outside: true,
            ..Self::inside(shape, border, markers)
        }
    }

    /// A frame titled along `side`.
    fn titled(side: Side, border: Option<Border>, markers: Vec<&'static str>) -> Self {
        Self {
            title: Some(side),
            ..Self::inside(Shape::Frame, border, markers)
        }
    }
}

/// The look of an event: a circle whose outline says where it stands in the process and
/// whose marker says what it catches or throws; `None` for an element that is not an event.
fn event_look(node: &Node<'_>) -> Option<Look> {
    let says = |name: &str, value: &str| node.attribute(name) == Some(value);
    let (border, direction) = match node.local() {
        "startEvent" if says("isInterrupting", "false") => (Border::Dashed, "catch"),
        "startEvent" => (Border::Thin, "catch"),
        "endEvent" => (Border::Thick, "throw"),
        "boundaryEvent" if says("cancelActivity", "false") => (Border::DashedDouble, "catch"),
        "intermediateCatchEvent" | "boundaryEvent" => (Border::Double, "catch"),
        "intermediateThrowEvent" => (Border::Double, "throw"),
        _ => return None,
    };
    Some(Look::outside(
        Shape::Circle,
        Some(border),
        event(node, direction),
    ))
}

/// The look of an activity: a rounded box with the marker of its kind and of its loop, or
/// a titled frame for an expanded subprocess; `None` for an element that is not an activity.
fn activity_look(node: &Node<'_>, di: &Node<'_>) -> Option<Look> {
    let local = node.local();
    let kind = match local {
        "task" => None,
        "userTask" => Some("user-task"),
        "serviceTask" => Some("service-task"),
        "sendTask" => Some("send-task"),
        "receiveTask" => Some("receive-task"),
        "manualTask" => Some("manual-task"),
        "businessRuleTask" => Some("business-rule-task"),
        "scriptTask" => Some("script-task"),
        "callActivity" => {
            return Some(Look::inside(
                Shape::Rounded,
                Some(Border::Thick),
                activity(node),
            ));
        }
        "subProcess" | "transaction" | "adHocSubProcess" => {
            let border = if local == "transaction" {
                Some(Border::Double)
            } else if node.attribute("triggeredByEvent") == Some("true") {
                Some(Border::Dotted)
            } else {
                None
            };
            let mut markers = activity(node);
            let expanded = di.attribute("isExpanded") == Some("true");
            if !expanded {
                markers.push("collapsed");
            }
            if local == "adHocSubProcess" {
                markers.push("ad-hoc");
            }
            return Some(if expanded {
                Look::titled(Side::Top, border, markers)
            } else {
                Look::inside(Shape::Rounded, border, markers)
            });
        }
        _ => return None,
    };
    let mut markers: Vec<&'static str> = kind.into_iter().collect();
    markers.extend(activity(node));
    Some(Look::inside(Shape::Rounded, None, markers))
}

/// The look of a gateway, a data element, an annotation, a pool, a lane or a group; `None`
/// for an element this reader does not draw.
fn other_look(node: &Node<'_>, di: &Node<'_>) -> Option<Look> {
    let gateway = |marker: &'static str| Some(Look::outside(Shape::Diamond, None, vec![marker]));
    match node.local() {
        "exclusiveGateway" if di.attribute("isMarkerVisible") == Some("true") => {
            gateway("exclusive")
        }
        "exclusiveGateway" => Some(Look::outside(Shape::Diamond, None, Vec::new())),
        "parallelGateway" => gateway("parallel"),
        "inclusiveGateway" => gateway("inclusive"),
        "eventBasedGateway" => gateway("event-based"),
        "complexGateway" => gateway("complex"),
        "dataObjectReference" | "dataObject" => Some(Look::outside(Shape::Page, None, Vec::new())),
        "dataInput" => Some(Look::outside(Shape::Page, None, vec!["data-input"])),
        "dataOutput" => Some(Look::outside(Shape::Page, None, vec!["data-output"])),
        "dataStoreReference" => Some(Look::outside(Shape::Cylinder, None, Vec::new())),
        "textAnnotation" => Some(Look {
            most: MAX_ANNOTATION_CHARS,
            ..Look::inside(Shape::Bracket, None, Vec::new())
        }),
        "participant"
            if node.attribute("processRef").is_none()
                || di.attribute("isExpanded") == Some("false") =>
        {
            Some(Look::inside(Shape::Rectangle, None, Vec::new()))
        }
        "participant" | "lane" => Some(Look::titled(side(di), None, Vec::new())),
        "group" => Some(Look::titled(Side::Top, Some(Border::Dashed), Vec::new())),
        _ => None,
    }
}

/// The `id`s of the two elements a flow joins, from and to: a data association joins the
/// activity that holds it.
fn ends(element: &Modeled<'_, '_>) -> Option<[String; 2]> {
    let node = element.node;
    let parent = || {
        element
            .parent
            .and_then(|parent| parent.attribute("id"))
            .map(str::to_owned)
    };
    let reference = |local: &str| {
        node.children_of(MODEL, local)
            .next()
            .map(|child| child.text().trim().to_owned())
    };
    match node.local() {
        "dataOutputAssociation" => Some([parent()?, reference("targetRef")?]),
        "dataInputAssociation" => Some([reference("sourceRef")?, parent()?]),
        _ => Some([
            node.attribute("sourceRef")?.to_owned(),
            node.attribute("targetRef")?.to_owned(),
        ]),
    }
}

/// True for an element that does work: a task of any kind, a subprocess, a call.
fn is_activity(local: &str) -> bool {
    local.ends_with("Task")
        || matches!(
            local,
            "task" | "subProcess" | "transaction" | "adHocSubProcess" | "callActivity"
        )
}

/// Where a pool or a lane writes its title: along its left side, unless its shape says it
/// is drawn upright.
fn side(di: &Node<'_>) -> Side {
    if di.attribute("isHorizontal") == Some("false") {
        Side::Top
    } else {
        Side::Left
    }
}

/// The marker of an event: its definition, outlined for one that catches and filled for one
/// that throws; several definitions are `multiple`, or `parallel-multiple` when all must
/// happen.
fn event(node: &Node<'_>, direction: &str) -> Vec<&'static str> {
    let kinds: Vec<&str> = node
        .children
        .iter()
        .filter(|child| child.in_model())
        .filter_map(|child| child.local().strip_suffix("EventDefinition"))
        .collect();
    let word = match kinds.as_slice() {
        [] => return Vec::new(),
        [one] => format!("{one}-{direction}"),
        _ if node.attribute("parallelMultiple") == Some("true") => {
            format!("parallel-multiple-{direction}")
        }
        _ => format!("multiple-{direction}"),
    };
    MARKERS
        .iter()
        .find(|known| **known == word)
        .map(|&known| vec![known])
        .unwrap_or_default()
}

/// The markers at the bottom of an activity: its loop or its instances, then compensation.
fn activity(node: &Node<'_>) -> Vec<&'static str> {
    let mut markers = Vec::new();
    if node.child(MODEL, "standardLoopCharacteristics").is_some() {
        markers.push("loop");
    } else if let Some(many) = node.child(MODEL, "multiInstanceLoopCharacteristics") {
        markers.push(if many.attribute("isSequential") == Some("true") {
            "sequential-instances"
        } else {
            "parallel-instances"
        });
    }
    if node.attribute("isForCompensation") == Some("true") {
        markers.push("compensation");
    }
    markers
}

#[cfg(test)]
mod tests;
