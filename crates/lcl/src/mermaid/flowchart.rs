//! The reader of a flowchart: nodes, edges, chains and `&`, in the subset of design 23.

use std::collections::HashMap;

use super::label::{clean, shown};
use super::{
    Diagram, Edge, Finding, Head, Kind, Line, MAX_EDGES, MAX_NODES, Node, Problem, Shape,
    check_cases, check_name,
};
use crate::layout::Direction;

/// A shape the player does not draw, kept as a rectangle.
const OTHER_SHAPE: &str =
    "a shape the player does not draw, such as `[[ ]]`, `[( )]` or `{{ }}`, drawn as a rectangle";

/// The openers of a node's shape, the longest first, with their closers and shapes. `true`
/// marks a shape the player draws as a rectangle in place of its own.
const SHAPES: &[(&str, &[&str], Shape, bool)] = &[
    ("(((", &[")))"], Shape::Ellipse, true),
    ("((", &["))"], Shape::Ellipse, false),
    ("([", &["])"], Shape::Rounded, false),
    ("[[", &["]]"], Shape::Rectangle, true),
    ("[(", &[")]"], Shape::Rectangle, true),
    ("[/", &["/]", "\\]"], Shape::Rectangle, true),
    ("[\\", &["\\]", "/]"], Shape::Rectangle, true),
    ("{{", &["}}"], Shape::Rectangle, true),
    ("(", &[")"], Shape::Rounded, false),
    ("[", &["]"], Shape::Rectangle, false),
    ("{", &["}"], Shape::Diamond, false),
    (">", &["]"], Shape::Rectangle, true),
];

struct Reader<'f> {
    nodes: Vec<Node>,
    lines: Vec<usize>,
    index: HashMap<String, usize>,
    edges: Vec<Edge>,
    pairs: HashMap<(String, String), usize>,
    findings: &'f mut Vec<Finding>,
    full: bool,
}

/// What a link between two groups of nodes is.
struct Link {
    line: Line,
    head: Head,
    label: Option<String>,
}

#[allow(clippy::too_many_lines)]
pub(super) fn read(
    number: usize,
    header: &str,
    body: &[(usize, &str)],
    findings: &mut Vec<Finding>,
) -> Option<Diagram> {
    let mut words = header.trim_end_matches(';').split_whitespace().skip(1);
    let direction = match words.next() {
        None | Some("TB" | "TD") => Direction::Down,
        Some("BT") => Direction::Up,
        Some("LR") => Direction::Right,
        Some("RL") => Direction::Left,
        Some(other) => {
            findings.push(Finding {
                line: number,
                problem: Problem::Unreadable(format!(
                    "`{}` is not a direction of a flowchart: write `TB`, `TD`, `BT`, `LR` or `RL`",
                    shown(other)
                )),
            });
            return None;
        }
    };
    let mut reader = Reader {
        nodes: Vec::new(),
        lines: Vec::new(),
        index: HashMap::new(),
        edges: Vec::new(),
        pairs: HashMap::new(),
        findings,
        full: false,
    };
    let mut title = None;
    let mut description = None;
    let mut subgraphs = 0usize;
    let mut in_description = false;
    for &(line, text) in body {
        if in_description {
            if text == "}" {
                in_description = false;
            } else if let Some(cleaned) = clean(text, line, reader.findings) {
                description = Some(match description {
                    Some(before) => format!("{before} {cleaned}"),
                    None => cleaned,
                });
            }
            continue;
        }
        for statement in statements(text) {
            let first = statement.split_whitespace().next().unwrap_or("");
            match first {
                "subgraph" => {
                    if subgraphs == 0 {
                        reader.found(line, Problem::Unsupported(
                            "a subgraph: the player does not lay out the groups of a Mermaid file yet; draw the nodes without it".to_owned(),
                        ));
                    }
                    subgraphs += 1;
                }
                "end" if subgraphs > 0 => subgraphs -= 1,
                "direction" if subgraphs > 0 => {}
                "classDef" | "style" | "linkStyle" => reader.found(
                    line,
                    Problem::Dropped("a style: `classDef`, `style` or `linkStyle`"),
                ),
                "class" => {}
                "click" => reader.found(line, Problem::Dropped("`click`")),
                _ if first.starts_with("accTitle") => {
                    if let Some((_, value)) = statement.split_once(':') {
                        title = clean(value, line, reader.findings);
                    }
                }
                _ if first.starts_with("accDescr") => {
                    if let Some((_, value)) = statement.split_once(':') {
                        description = clean(value, line, reader.findings);
                    } else if statement.trim_end().ends_with('{') {
                        in_description = true;
                    }
                }
                _ => reader.chain(statement, line),
            }
            if reader.full {
                return None;
            }
        }
    }
    let names: Vec<(&str, usize)> = reader
        .nodes
        .iter()
        .zip(&reader.lines)
        .map(|(node, &line)| (node.id.as_str(), line))
        .collect();
    let mut cases = Vec::new();
    check_cases(names.into_iter(), &mut cases);
    reader.findings.extend(cases);
    let Reader {
        nodes,
        mut edges,
        pairs,
        ..
    } = reader;
    for edge in &mut edges {
        edge.of = pairs[&(edge.from.clone(), edge.to.clone())];
    }
    Some(Diagram {
        kind: Kind::Flowchart(direction),
        nodes,
        edges,
        participants: Vec::new(),
        rows: Vec::new(),
        autonumber: false,
        title,
        description,
    })
}

/// The statements of a line: its parts between the `;` that stand outside quotes and
/// brackets.
fn statements(text: &str) -> Vec<&str> {
    let mut parts = Vec::new();
    let mut depth = 0i32;
    let mut quoted = false;
    let mut start = 0;
    for (at, c) in text.char_indices() {
        match c {
            '"' => quoted = !quoted,
            '[' | '(' | '{' if !quoted => depth += 1,
            ']' | ')' | '}' if !quoted => depth -= 1,
            ';' if !quoted && depth <= 0 => {
                parts.push(text[start..at].trim());
                start = at + 1;
            }
            _ => {}
        }
    }
    parts.push(text[start..].trim());
    parts.retain(|part| !part.is_empty());
    parts
}

impl Reader<'_> {
    fn found(&mut self, line: usize, problem: Problem) {
        self.findings.push(Finding { line, problem });
    }

    /// A statement of nodes joined by links: `a & b --> c -->|yes| d`.
    fn chain(&mut self, statement: &str, line: usize) {
        let mut cursor = Cursor {
            text: statement,
            at: 0,
        };
        let mut groups: Vec<Vec<usize>> = Vec::new();
        let mut links: Vec<Link> = Vec::new();
        loop {
            let Some(group) = self.group(&mut cursor, line) else {
                return;
            };
            groups.push(group);
            cursor.spaces();
            if cursor.done() {
                break;
            }
            let Some(next) = self.link(&mut cursor, line) else {
                return;
            };
            links.push(next);
            cursor.spaces();
            if cursor.done() {
                self.found(
                    line,
                    Problem::Unreadable("a link ends with no node after it".to_owned()),
                );
                return;
            }
        }
        for (pair, link) in groups.windows(2).zip(links) {
            let (from, to) = (&pair[0], &pair[1]);
            if self.edges.len() + from.len() * to.len() > MAX_EDGES {
                self.found(
                    line,
                    Problem::Limit(format!(
                        "the flowchart has more than the {MAX_EDGES} edges a flowchart may have, counting each edge `&` makes"
                    )),
                );
                self.full = true;
                return;
            }
            for &a in from {
                for &b in to {
                    let key = (self.nodes[a].id.clone(), self.nodes[b].id.clone());
                    let count = self.pairs.entry(key).or_insert(0);
                    *count += 1;
                    self.edges.push(Edge {
                        from: self.nodes[a].id.clone(),
                        to: self.nodes[b].id.clone(),
                        count: *count,
                        of: 0,
                        label: link.label.clone(),
                        line: link.line,
                        head: link.head,
                    });
                }
            }
        }
    }

    /// Nodes joined by `&`.
    fn group(&mut self, cursor: &mut Cursor<'_>, line: usize) -> Option<Vec<usize>> {
        let mut group = vec![self.node(cursor, line)?];
        loop {
            let save = cursor.at;
            cursor.spaces();
            if cursor.eat("&") {
                cursor.spaces();
                group.push(self.node(cursor, line)?);
            } else {
                cursor.at = save;
                return Some(group);
            }
        }
    }

    /// A node: its name, and its shape with its label when it has them.
    fn node(&mut self, cursor: &mut Cursor<'_>, line: usize) -> Option<usize> {
        let rest = cursor.rest();
        let length = rest
            .bytes()
            .take_while(|b| b.is_ascii_alphanumeric() || *b == b'_')
            .count();
        let name = &rest[..length];
        let after = &rest[length..];
        // A name that goes on with a character a name does not have, such as `api-server`
        // or `résumé`, is refused whole.
        let more = after.chars().next().is_some_and(|c| {
            (c == '-' && after[1..].starts_with(|n: char| n.is_ascii_alphanumeric()))
                || (c == '.' && after[1..].starts_with(|n: char| n.is_ascii_alphanumeric()))
                || (!c.is_ascii() && c.is_alphanumeric())
        });
        if more || (length == 0 && rest.starts_with(|c: char| !c.is_ascii() && c.is_alphanumeric()))
        {
            let whole: String = rest
                .chars()
                .take_while(|c| !c.is_whitespace() && !"[({>&;|:\"".contains(*c))
                .collect();
            let whole = whole.trim_end_matches(['-', '.']);
            let problem = check_name(whole)
                .err()
                .unwrap_or_else(|| format!("the name `{}` cannot be read", shown(whole)));
            self.found(line, Problem::Name(problem));
            return None;
        }
        if length == 0 {
            self.found(
                line,
                Problem::Unreadable(format!(
                    "the reader expects the name of a node at `{}`",
                    shown(rest)
                )),
            );
            return None;
        }
        if let Err(problem) = check_name(name) {
            self.found(line, Problem::Name(problem));
            return None;
        }
        cursor.at += length;
        let shape = self.shape(cursor, name, line)?;
        // A class name after `:::` points only at styles, which are dropped.
        if cursor.eat(":::") {
            let class = cursor
                .rest()
                .bytes()
                .take_while(|b| b.is_ascii_alphanumeric() || *b == b'_' || *b == b'-')
                .count();
            cursor.at += class;
        }
        let index = if let Some(&index) = self.index.get(name) {
            index
        } else {
            {
                if self.nodes.len() >= MAX_NODES {
                    self.found(
                        line,
                        Problem::Limit(format!(
                            "the flowchart has more than the {MAX_NODES} nodes a flowchart may have"
                        )),
                    );
                    self.full = true;
                    return None;
                }
                self.index.insert(name.to_owned(), self.nodes.len());
                self.nodes.push(Node {
                    id: name.to_owned(),
                    label: None,
                    shape: Shape::Rectangle,
                });
                self.lines.push(line);
                self.nodes.len() - 1
            }
        };
        // A later definition of a node gives it its label and shape, as in Mermaid.
        if let Some((shape, label)) = shape {
            self.nodes[index].shape = shape;
            self.nodes[index].label = Some(label);
        }
        Some(index)
    }

    /// The shape after a node's name, with its label, or None when there is none.
    #[allow(clippy::option_option)]
    fn shape(
        &mut self,
        cursor: &mut Cursor<'_>,
        name: &str,
        line: usize,
    ) -> Option<Option<(Shape, String)>> {
        let rest = cursor.rest();
        if rest.starts_with("@{") || rest.starts_with('@') {
            self.found(
                line,
                Problem::Unsupported(
                    "a name with `@`, for the shape syntax `@{ }` or a named edge: write the shape with brackets, such as `a[Text]`".to_owned(),
                ),
            );
            return None;
        }
        let Some(&(opener, closers, shape, other)) =
            SHAPES.iter().find(|(opener, ..)| rest.starts_with(opener))
        else {
            return Some(None);
        };
        let inside = &rest[opener.len()..];
        let (raw, length) = if let Some(quoted) = inside.strip_prefix('"') {
            let Some(end) = quoted.find('"') else {
                self.found(
                    line,
                    Problem::Unreadable(format!(
                        "the label of `{name}` opens a quote and does not close it"
                    )),
                );
                return None;
            };
            let after = &quoted[end + 1..];
            let Some(closer) = closers.iter().find(|closer| after.starts_with(*closer)) else {
                self.found(
                    line,
                    Problem::Unreadable(format!(
                        "the label of `{name}` is not closed: write `{}` after its quote",
                        closers[0]
                    )),
                );
                return None;
            };
            (&inside[..end + 2], end + 2 + closer.len())
        } else {
            let found = closers
                .iter()
                .filter_map(|closer| inside.find(closer).map(|at| (at, closer.len())))
                .min();
            let Some((end, closer)) = found else {
                self.found(
                    line,
                    Problem::Unreadable(format!(
                        "the label of `{name}` is not closed: write `{}`",
                        closers[0]
                    )),
                );
                return None;
            };
            let raw = &inside[..end];
            if raw.contains(['"', '[', ']', '(', ')', '{', '}', '|']) {
                self.found(
                    line,
                    Problem::Unreadable(format!(
                        "the label of `{name}` holds a bracket, a quote or `|`, which Mermaid reads otherwise: put the label in double quotes"
                    )),
                );
                return None;
            }
            (raw, end + closer)
        };
        cursor.at += opener.len() + length;
        if other {
            self.found(line, Problem::Dropped(OTHER_SHAPE));
        }
        let label = clean(raw, line, self.findings)?;
        Some(Some((shape, label)))
    }

    /// A link: an arrow with its label, such as `-->`, `-.->|maybe|` or `-- yes -->`.
    fn link(&mut self, cursor: &mut Cursor<'_>, line: usize) -> Option<Link> {
        let rest = cursor.rest();
        let refuse = |reader: &mut Self, what: &str| {
            reader.found(line, Problem::Unsupported(what.to_owned()));
            None
        };
        if rest.starts_with("~~~") {
            return refuse(self, "an invisible link `~~~`");
        }
        if rest.starts_with('<') {
            return refuse(self, "a link with an arrow at both ends, such as `<-->`");
        }
        let (mark, style) = if rest.starts_with("-.") {
            ('.', Line::Dashed)
        } else if rest.starts_with("--") {
            ('-', Line::Solid)
        } else if rest.starts_with("==") {
            ('=', Line::Thick)
        } else {
            self.found(
                line,
                Problem::Unreadable(format!(
                    "the reader expects an arrow such as `-->` at `{}`",
                    shown(rest)
                )),
            );
            return None;
        };
        let (length, head, inline) = match arrow(rest, mark) {
            Arrow::Whole(length, head) => (length, head, None),
            Arrow::Labeled(opening) => {
                let body = &rest[opening..];
                let closing = closing(body, mark);
                let Some((at, length, head)) = closing else {
                    self.found(
                        line,
                        Problem::Unreadable(
                            "a link opens a label, as in `-- text -->`, and no arrow closes it"
                                .to_owned(),
                        ),
                    );
                    return None;
                };
                (opening + at + length, head, Some(&body[..at]))
            }
            Arrow::OtherHead => {
                return refuse(
                    self,
                    "an edge that ends with a circle or a cross, `--o` or `--x`",
                );
            }
            Arrow::Unknown => {
                self.found(
                    line,
                    Problem::Unreadable(format!(
                        "`{}` is not an arrow the reader knows",
                        shown(rest)
                    )),
                );
                return None;
            }
        };
        cursor.at += length;
        let mut raw = inline;
        let save = cursor.at;
        cursor.spaces();
        if raw.is_none() && cursor.eat("|") {
            let inside = cursor.rest();
            let Some(end) = inside.find('|') else {
                self.found(
                    line,
                    Problem::Unreadable(
                        "a label opened with `|` is not closed with `|`".to_owned(),
                    ),
                );
                return None;
            };
            raw = Some(&inside[..end]);
            cursor.at += end + 1;
        } else {
            cursor.at = save;
        }
        let label = match raw {
            Some(raw) => {
                let cleaned = clean(raw, line, self.findings)?;
                (!cleaned.is_empty()).then_some(cleaned)
            }
            None => None,
        };
        Some(Link {
            line: style,
            head,
            label,
        })
    }
}

enum Arrow {
    /// A whole arrow of this many bytes, such as `-->` or `===`.
    Whole(usize, Head),
    /// The opening of an arrow with its label inside, such as `-- `, of this many bytes.
    Labeled(usize),
    /// An arrow that ends with a circle or a cross.
    OtherHead,
    /// Not an arrow.
    Unknown,
}

/// The arrow at the start of `text`, drawn with `mark`: `-` solid, `.` dashed, `=` thick.
fn arrow(text: &str, mark: char) -> Arrow {
    let bytes = text.as_bytes();
    if mark == '.' {
        // `-.->`, `-..->`, `-.-`; or `-. text .->`.
        let dots = bytes[1..].iter().take_while(|&&b| b == b'.').count();
        let after = 1 + dots;
        return match (bytes.get(after), bytes.get(after + 1)) {
            (Some(b'-'), Some(b'>')) => Arrow::Whole(after + 2, Head::Arrow),
            (Some(b'-'), Some(b'o' | b'x')) if !next_is_name(bytes, after + 2) => Arrow::OtherHead,
            (Some(b'-'), _) => Arrow::Whole(after + 1, Head::None),
            (Some(b' '), _) if dots == 1 => Arrow::Labeled(after),
            _ => Arrow::Unknown,
        };
    }
    let symbol = mark as u8;
    let run = bytes.iter().take_while(|&&b| b == symbol).count();
    match bytes.get(run) {
        Some(b'>') => Arrow::Whole(run + 1, Head::Arrow),
        Some(b'o' | b'x') if !next_is_name(bytes, run + 1) => Arrow::OtherHead,
        _ if run >= 3 => Arrow::Whole(run, Head::None),
        Some(b' ') if run == 2 => Arrow::Labeled(run),
        _ => Arrow::Unknown,
    }
}

/// True when a name goes on at `at`, so the `o` or `x` before it began a name.
fn next_is_name(bytes: &[u8], at: usize) -> bool {
    bytes
        .get(at)
        .is_some_and(|b| b.is_ascii_alphanumeric() || *b == b'_')
}

/// The arrow that closes a label written inside it, such as the `-->` of `-- yes -->`: where
/// it starts in `text`, its length and its head.
fn closing(text: &str, mark: char) -> Option<(usize, usize, Head)> {
    let bytes = text.as_bytes();
    let mut at = 0;
    while at < bytes.len() {
        if mark == '.' {
            if bytes[at] == b'.' && bytes.get(at + 1) == Some(&b'-') {
                return Some(if bytes.get(at + 2) == Some(&b'>') {
                    (at, 3, Head::Arrow)
                } else {
                    (at, 2, Head::None)
                });
            }
        } else {
            let symbol = mark as u8;
            if bytes[at] == symbol && bytes.get(at + 1) == Some(&symbol) {
                let run = bytes[at..].iter().take_while(|&&b| b == symbol).count();
                if bytes.get(at + run) == Some(&b'>') {
                    return Some((at, run + 1, Head::Arrow));
                }
                if run >= 3 {
                    return Some((at, run, Head::None));
                }
                at += run;
                continue;
            }
        }
        at += 1;
    }
    None
}

struct Cursor<'a> {
    text: &'a str,
    at: usize,
}

impl<'a> Cursor<'a> {
    fn rest(&self) -> &'a str {
        &self.text[self.at..]
    }

    fn done(&self) -> bool {
        self.at >= self.text.len()
    }

    fn spaces(&mut self) {
        self.at += self.rest().len() - self.rest().trim_start().len();
    }

    fn eat(&mut self, word: &str) -> bool {
        if self.rest().starts_with(word) {
            self.at += word.len();
            true
        } else {
            false
        }
    }
}
