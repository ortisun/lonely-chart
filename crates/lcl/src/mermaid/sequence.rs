//! The reader of a sequence diagram: participants, messages and notes, in the subset of
//! design 23.

use std::collections::HashMap;

use super::label::{clean, shown};
use super::{
    Diagram, Finding, Head, Kind, Line, MAX_MESSAGES, MAX_PARTICIPANTS, Message, Note, Participant,
    Problem, Row, Side, check_cases, check_name,
};

/// The arrows of a message, the longest first, with their line and head.
const ARROWS: &[(&str, Line, Head)] = &[
    ("-->>", Line::Dashed, Head::Arrow),
    ("->>", Line::Solid, Head::Arrow),
    ("--x", Line::Dashed, Head::Cross),
    ("-x", Line::Solid, Head::Cross),
    ("--)", Line::Dashed, Head::Open),
    ("-)", Line::Solid, Head::Open),
    ("-->", Line::Dashed, Head::None),
    ("->", Line::Solid, Head::None),
];

/// The blocks whose frame the player does not draw, and whose loss would change what the
/// diagram says.
const BLOCKS: &[&str] = &[
    "loop", "alt", "else", "opt", "par", "and", "critical", "option", "break",
];

struct Reader<'f> {
    participants: Vec<Participant>,
    lines: Vec<usize>,
    index: HashMap<String, usize>,
    rows: Vec<Row>,
    pairs: HashMap<(String, String), usize>,
    findings: &'f mut Vec<Finding>,
    full: bool,
}

#[allow(clippy::too_many_lines)]
pub(super) fn read(body: &[(usize, &str)], findings: &mut Vec<Finding>) -> Option<Diagram> {
    let mut reader = Reader {
        participants: Vec::new(),
        lines: Vec::new(),
        index: HashMap::new(),
        rows: Vec::new(),
        pairs: HashMap::new(),
        findings,
        full: false,
    };
    let mut autonumber = false;
    let mut title = None;
    let mut description = None;
    // The blocks open: `true` for one whose frame the reader refused, `false` for one it
    // dropped, such as `rect` and `box`.
    let mut open: Vec<bool> = Vec::new();
    let mut refused = false;
    for &(line, text) in body {
        let first = text.split_whitespace().next().unwrap_or("");
        let rest = text[first.len()..].trim();
        match first {
            "participant" | "actor" => reader.declare(rest, first == "actor", line),
            "create" | "destroy" => reader.found(
                line,
                Problem::Unsupported(
                    "`create` and `destroy`: the player does not draw a participant that comes or goes".to_owned(),
                ),
            ),
            "autonumber" => autonumber = true,
            "activate" | "deactivate" => reader.found(
                line,
                Problem::Dropped("an activation: `activate`, `deactivate`, `+` or `-`"),
            ),
            "rect" => {
                reader.found(line, Problem::Dropped("a `rect` background"));
                open.push(false);
            }
            "box" => {
                reader.found(line, Problem::Dropped("a `box` around participants"));
                open.push(false);
            }
            _ if BLOCKS.contains(&first) => {
                if !refused {
                    reader.found(line, Problem::Unsupported(format!(
                        "the block `{first}`: the player does not draw the frames of `loop`, `alt`, `opt`, `par`, `critical` and `break` yet; draw its messages without it"
                    )));
                    refused = true;
                }
                if !matches!(first, "else" | "and" | "option") {
                    open.push(true);
                }
            }
            "end" => {
                if open.pop().is_none() {
                    reader.found(
                        line,
                        Problem::Unreadable("`end` closes no block".to_owned()),
                    );
                }
            }
            "title" => title = clean(rest.trim_start_matches(':'), line, reader.findings),
            "link" | "links" => reader.found(line, Problem::Dropped("a link: `link` or `links`")),
            _ if first.eq_ignore_ascii_case("note") => reader.note(rest, line),
            _ if first.starts_with("accTitle") => {
                if let Some((_, value)) = text.split_once(':') {
                    title = clean(value, line, reader.findings);
                }
            }
            _ if first.starts_with("accDescr") => {
                if let Some((_, value)) = text.split_once(':') {
                    description = clean(value, line, reader.findings);
                }
            }
            _ => reader.message(text, line),
        }
        if reader.full {
            return None;
        }
    }
    let names: Vec<(&str, usize)> = reader
        .participants
        .iter()
        .zip(&reader.lines)
        .map(|(participant, &line)| (participant.id.as_str(), line))
        .collect();
    let mut cases = Vec::new();
    check_cases(names.into_iter(), &mut cases);
    reader.findings.extend(cases);
    let Reader {
        participants,
        mut rows,
        pairs,
        ..
    } = reader;
    for row in &mut rows {
        if let Row::Message(message) = row {
            message.of = pairs[&(message.from.clone(), message.to.clone())];
        }
    }
    Some(Diagram {
        kind: Kind::Sequence,
        nodes: Vec::new(),
        edges: Vec::new(),
        participants,
        rows,
        autonumber,
        title,
        description,
    })
}

impl Reader<'_> {
    fn found(&mut self, line: usize, problem: Problem) {
        self.findings.push(Finding { line, problem });
    }

    /// `participant api` or `actor you as You`.
    fn declare(&mut self, text: &str, actor: bool, line: usize) {
        let (name, label) = match text.split_once(" as ") {
            Some((name, label)) => (name.trim(), Some(label)),
            None => (text.trim(), None),
        };
        if name.contains('@') {
            self.found(
                line,
                Problem::Unsupported(
                    "a participant written with `@{ }`: declare it with `participant` or `actor`"
                        .to_owned(),
                ),
            );
            return;
        }
        let label = match label {
            Some(raw) => match clean(raw, line, self.findings) {
                Some(label) => Some(label),
                None => return,
            },
            None => None,
        };
        if let Some(index) = self.participant(name, line) {
            let participant = &mut self.participants[index];
            participant.actor = actor;
            if label.is_some() {
                participant.label = label;
            }
        }
    }

    /// The index of a participant, made on its first mention.
    fn participant(&mut self, name: &str, line: usize) -> Option<usize> {
        if let Some(&index) = self.index.get(name) {
            return Some(index);
        }
        if let Err(problem) = check_name(name) {
            self.found(line, Problem::Name(problem));
            return None;
        }
        if self.participants.len() >= MAX_PARTICIPANTS {
            self.found(
                line,
                Problem::Limit(format!(
                    "the sequence diagram has more than the {MAX_PARTICIPANTS} participants a sequence diagram may have"
                )),
            );
            self.full = true;
            return None;
        }
        self.index.insert(name.to_owned(), self.participants.len());
        self.participants.push(Participant {
            id: name.to_owned(),
            label: None,
            actor: false,
        });
        self.lines.push(line);
        Some(self.participants.len() - 1)
    }

    fn row(&mut self, row: Row, line: usize) {
        if self.rows.len() >= MAX_MESSAGES {
            self.found(
                line,
                Problem::Limit(format!(
                    "the sequence diagram has more than the {MAX_MESSAGES} messages and notes a sequence diagram may have"
                )),
            );
            self.full = true;
            return;
        }
        self.rows.push(row);
    }

    /// `left of api: text`, `right of api: text`, `over api: text` or `over api,db: text`,
    /// after the word `Note`.
    fn note(&mut self, text: &str, line: usize) {
        let Some((place, raw)) = text.split_once(':') else {
            self.found(
                line,
                Problem::Unreadable("a note has no `:` before its text".to_owned()),
            );
            return;
        };
        let place = place.trim();
        let (side, names) = if let Some(names) = place.strip_prefix("left of ") {
            (Side::Left, names)
        } else if let Some(names) = place.strip_prefix("right of ") {
            (Side::Right, names)
        } else if let Some(names) = place.strip_prefix("over ") {
            (Side::Over, names)
        } else {
            self.found(
                line,
                Problem::Unreadable(format!(
                    "`{}` is not where a note stands: write `left of`, `right of` or `over`",
                    shown(place)
                )),
            );
            return;
        };
        let names: Vec<&str> = names.split(',').map(str::trim).collect();
        if names.len() > 2 || (side != Side::Over && names.len() > 1) {
            self.found(
                line,
                Problem::Unreadable(
                    "a note stands by one participant, or over two written `over a,b`".to_owned(),
                ),
            );
            return;
        }
        let mut over = Vec::new();
        for name in names {
            let Some(index) = self.participant(name, line) else {
                return;
            };
            over.push(self.participants[index].id.clone());
        }
        let Some(label) = clean(raw, line, self.findings) else {
            return;
        };
        self.row(Row::Note(Note { over, side, label }), line);
    }

    /// `api->>db: text`, with any of the eight arrows, and `+` or `-` after it.
    fn message(&mut self, text: &str, line: usize) {
        if text.contains("<<-") {
            self.found(
                line,
                Problem::Unsupported(
                    "a message with an arrow at both ends, `<<->>` or `<<-->>`".to_owned(),
                ),
            );
            return;
        }
        let found = text.char_indices().find_map(|(at, c)| {
            (c == '-').then(|| {
                ARROWS
                    .iter()
                    .find(|(arrow, ..)| text[at..].starts_with(arrow))
                    .map(|&(arrow, line, head)| (at, arrow.len(), line, head))
            })?
        });
        let Some((at, length, style, head)) = found else {
            self.found(
                line,
                Problem::Unreadable(format!(
                    "`{}` is not a statement of a sequence diagram the reader knows",
                    shown(text)
                )),
            );
            return;
        };
        let from = text[..at].trim();
        let mut after = text[at + length..].trim_start();
        if let Some(rest) = after.strip_prefix(['+', '-']) {
            self.found(
                line,
                Problem::Dropped("an activation: `activate`, `deactivate`, `+` or `-`"),
            );
            after = rest.trim_start();
        }
        let (to, raw) = match after.split_once(':') {
            Some((to, raw)) => (to.trim(), Some(raw)),
            None => (after.trim(), None),
        };
        let Some(from) = self.participant(from, line) else {
            return;
        };
        let Some(to) = self.participant(to, line) else {
            return;
        };
        let label = match raw {
            Some(raw) => match clean(raw, line, self.findings) {
                Some(label) => (!label.is_empty()).then_some(label),
                None => return,
            },
            None => None,
        };
        let from = self.participants[from].id.clone();
        let to = self.participants[to].id.clone();
        let count = self.pairs.entry((from.clone(), to.clone())).or_insert(0);
        *count += 1;
        let count = *count;
        self.row(
            Row::Message(Message {
                from,
                to,
                count,
                of: 0,
                label,
                line: style,
                head,
            }),
            line,
        );
    }
}
