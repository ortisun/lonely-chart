//! The recipes: rules that draw one kind of view from the facts and the flows (design 29,
//! Decision 4 and Contract 3).
//!
//! A recipe reads facts and flows alone, so it knows no language. It gives a view, as a
//! canvas the compiler lays out or a Mermaid file, and the entities and relations that view
//! draws: the participants of every drawing are modules, the records the flows change and
//! the states of their fields, never a function, which labels a message instead. The same
//! module is the same entity in the map, the sequence and the decision, so a change of slide
//! morphs it.
//!
//! ```
//! use lcl_discover::recipes;
//!
//! let names: Vec<&str> = recipes::all().iter().map(|r| r.name()).collect();
//! assert_eq!(names, ["map", "record", "states", "every-request", "sequence", "decision"]);
//! ```

use std::collections::{BTreeMap, BTreeSet};
use std::fmt::Write as _;

use crate::facts::{Argument, Comparison, Facts, Outcome, SymbolKind};
use crate::flows::{Flow, FlowKind, Flows, Step};
use crate::names::{identifier, plain};

/// The most boxes of the map: past it, modules are gathered into their folders.
pub const MOST_MAP: usize = 40;

/// The longest label of a part of a Mermaid file, in characters, well within the 500 the
/// reader allows.
const MOST_LABEL: usize = 200;

/// What a recipe draws one view of.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum Subject {
    /// The whole project.
    Project,
    /// A type of record, by its identifier in the facts.
    Record(String),
    /// A field of a record, by the name of its owner and the field.
    Field(String, String),
    /// A flow, by its identifier.
    Flow(String),
}

/// A rule that draws one kind of view from the facts and the flows.
pub trait Recipe {
    /// The name a view's identifier starts with, such as `sequence`.
    fn name(&self) -> &'static str;
    /// The subjects it draws: none, the project, or some of the flows.
    fn applies(&self, facts: &Facts, flows: &Flows) -> Vec<Subject>;
    /// The view of one subject, with every bound part naming an entity or a relation.
    fn draw(&self, facts: &Facts, flows: &Flows, subject: &Subject) -> Drawn;
}

/// A view a recipe drew, with the entities and relations it draws.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Drawn {
    /// The identifier of the view: `map`, `record-<record>`, `states-<record>-<field>`,
    /// `every-request`, `sequence-<flow>` or `decision-<flow>`.
    pub id: String,
    /// A canvas, or a Mermaid file.
    pub view: View,
    /// The entities its parts draw. Two views that draw one entity give it alike.
    pub entities: Vec<Entity>,
    /// The relations its parts draw.
    pub relations: Vec<Relation>,
    /// Its appearances, in the order they are written.
    pub appearances: Vec<Appearance>,
}

/// What a view is drawn as.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum View {
    /// A canvas the compiler lays out from left to right.
    Canvas,
    /// A Mermaid file, written beside the layer in the folder of the repository.
    Mermaid {
        /// The text of the file.
        text: String,
    },
}

/// An entity a view draws, named so that regeneration keeps it.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Entity {
    /// The identifier it is wanted with: `module-src-server`, `payment-record`,
    /// `payment-status-captured`.
    pub id: String,
    /// Its title.
    pub title: String,
    /// The declarations it rests on.
    pub cites: Vec<Cite>,
}

/// A relation a view draws.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Relation {
    /// The identifier it is wanted with.
    pub id: String,
    /// The entity it leaves.
    pub from: String,
    /// The entity it reaches.
    pub to: String,
    /// What it says: `calls`, `holds`, or the flows that make a transition.
    pub label: String,
    /// The declarations it rests on.
    pub cites: Vec<Cite>,
}

/// A declaration a record of evidence of the kind `source` points at.
#[derive(Debug, Clone, PartialEq, Eq, PartialOrd, Ord)]
pub struct Cite {
    /// The file.
    pub path: String,
    /// The declaration, as `capturePayment` or `PaymentStore.save`.
    pub symbol: String,
    /// Its first and last lines.
    pub lines: (usize, usize),
}

/// One appearance of a view.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Appearance {
    /// What it draws.
    pub part: Part,
    /// The node or participant of a Mermaid file it is.
    pub node: Option<String>,
    /// The edge or message of a Mermaid file it is.
    pub edge: Option<String>,
    /// Its text on a canvas.
    pub text: Option<String>,
}

/// What an appearance draws.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum Part {
    /// An entity, by the identifier it is wanted with.
    Entity(String),
    /// A relation, by the identifier it is wanted with.
    Relation(String),
}

/// The flows that make a transition between two values, and the declarations it rests on.
type Arrow<'a> = (BTreeSet<&'a str>, Vec<Cite>);

/// Every recipe, in the order their views are written.
#[must_use]
pub fn all() -> Vec<Box<dyn Recipe>> {
    vec![
        Box::new(Map),
        Box::new(Record),
        Box::new(States),
        Box::new(EveryRequest),
        Box::new(Sequence),
        Box::new(Decision),
    ]
}

/// Every view every recipe draws for a repository, in the order of [`all`] and of their
/// subjects.
#[must_use]
pub fn draw(facts: &Facts, flows: &Flows) -> Vec<Drawn> {
    let mut out = Vec::new();
    for recipe in all() {
        for subject in recipe.applies(facts, flows) {
            out.push(recipe.draw(facts, flows, &subject));
        }
    }
    out
}

// ---------------------------------------------------------------------------------------
// The parts shared by recipes.

/// A module or a folder of modules, as a participant.
fn module_entity(facts: &Facts, unit: &str) -> Entity {
    let stem = unit
        .rsplit_once('.')
        .filter(|(_, ext)| !ext.contains('/'))
        .map_or(unit, |(stem, _)| stem);
    Entity {
        id: format!(
            "module-{}",
            identifier(stem).unwrap_or_else(|| "root".to_owned())
        ),
        title: plain(unit, 120),
        cites: first_symbol(facts, unit).into_iter().collect(),
    }
}

/// The first declaration with a name in a module or under a folder, which a record of the
/// kind `source` can point at.
fn first_symbol(facts: &Facts, unit: &str) -> Option<Cite> {
    let folder = format!("{unit}/");
    facts
        .symbols
        .iter()
        .filter(|s| s.module == unit || s.module.starts_with(&folder))
        .filter(|s| s.kind != SymbolKind::Anonymous)
        .filter(|s| !facts.modules.iter().any(|m| m.path == s.module && m.test))
        .find_map(|s| cite_symbol(facts, &s.id))
}

/// The record a symbol's declaration gives, or for a function written in place, the
/// declaration that holds it.
fn cite_symbol(facts: &Facts, id: &str) -> Option<Cite> {
    let symbol = facts.symbol(id)?;
    if symbol.kind == SymbolKind::Anonymous {
        return facts
            .symbols
            .iter()
            .filter(|s| s.module == symbol.module && s.kind != SymbolKind::Anonymous)
            .filter(|s| s.place.line <= symbol.place.line && s.place.end >= symbol.place.end)
            .min_by_key(|s| s.place.end - s.place.line)
            .and_then(|s| cite_symbol(facts, &s.id));
    }
    // A method is named with its class already: `PaymentStore.save`.
    let name = symbol.name.clone();
    lcl::evidence::is_symbol(&name).then(|| Cite {
        path: symbol.module.clone(),
        symbol: name,
        lines: (symbol.place.line, symbol.place.end),
    })
}

/// The name of a symbol, for a label: `capturePayment`, `PaymentStore.save`.
fn short(facts: &Facts, id: &str) -> String {
    facts.symbol(id).map_or_else(
        || id.rsplit('#').next().unwrap_or(id).to_owned(),
        |s| s.name.clone(),
    )
}

/// A name of a Mermaid file: `[A-Za-z0-9_]`, at most 64 bytes, never a reserved word, and
/// never one that differs from another only in case.
#[derive(Default)]
struct Names {
    given: BTreeMap<String, String>,
    taken: BTreeSet<String>,
}

impl Names {
    fn of(&mut self, key: &str, prefix: &str) -> String {
        if let Some(name) = self.given.get(key) {
            return name.clone();
        }
        let mut base: String = format!("{prefix}_{key}")
            .chars()
            .map(|c| if c.is_ascii_alphanumeric() { c } else { '_' })
            .collect();
        base.truncate(56);
        let mut name = base.clone();
        let mut n = 2;
        while self.taken.contains(&name.to_ascii_lowercase()) {
            name = format!("{base}_{n}");
            n += 1;
        }
        self.taken.insert(name.to_ascii_lowercase());
        self.given.insert(key.to_owned(), name.clone());
        name
    }
}

/// The address of each edge of a Mermaid file, `from>to` and `from>to#n` for the n-th of a
/// pair (design 23, Decision 9).
#[derive(Default)]
struct Edges(BTreeMap<(String, String), usize>);

impl Edges {
    /// The address of an edge once the file is written: `from>to#1` for the first of a
    /// pair that has several, which the reader asks for.
    fn finish(&self, edge: &str) -> String {
        if edge.contains('#') {
            return edge.to_owned();
        }
        let (from, to) = edge.split_once('>').unwrap_or((edge, ""));
        if self
            .0
            .get(&(from.to_owned(), to.to_owned()))
            .is_some_and(|n| *n > 1)
        {
            format!("{edge}#1")
        } else {
            edge.to_owned()
        }
    }

    fn next(&mut self, from: &str, to: &str) -> String {
        let count = self.0.entry((from.to_owned(), to.to_owned())).or_default();
        *count += 1;
        if *count == 1 {
            format!("{from}>{to}")
        } else {
            format!("{from}>{to}#{count}")
        }
    }
}

/// A label of a Mermaid file: plain text, with nothing the reader takes as syntax, cut at
/// a word past [`MOST_LABEL`] characters.
fn label(text: &str) -> String {
    let clean: String = text
        .chars()
        .map(|c| match c {
            '"' | '`' => '\'',
            ';' | '#' | '|' | '<' | '>' => ' ',
            '[' | '{' => '(',
            ']' | '}' => ')',
            _ => c,
        })
        .collect();
    let all = plain(&clean, usize::MAX);
    if all.chars().count() <= MOST_LABEL {
        return all;
    }
    let cut = plain(&clean, MOST_LABEL - 4);
    let words = cut.rsplit_once(' ').map_or(cut.as_str(), |(head, _)| head);
    format!("{words} ...")
}

/// A literal of a comparison, as a reader says it.
fn literal(argument: &Argument) -> String {
    match argument {
        Argument::Text(text) => text.clone(),
        Argument::Number(number) => number.clone(),
        Argument::Name(name) | Argument::Function(name) => name.clone(),
        Argument::Pattern(pattern) => pattern.clone(),
        Argument::Other => "a value".to_owned(),
    }
}

/// The condition a guard lets pass, from the comparison that refuses: `payment.status !==
/// "authorized"` lets pass `payment.status is authorized`.
fn passes(comparison: &Comparison) -> String {
    let right = literal(&comparison.right);
    let left = &comparison.left;
    // A comparison with no literal, as `book === undefined`, checks that a value exists.
    let missing = matches!(comparison.right, Argument::Other)
        || matches!(&comparison.right, Argument::Name(n) if n == "undefined" || n == "null");
    match comparison.operator.as_str() {
        "===" | "==" if missing => format!("{left} exists"),
        "!==" | "!=" if missing => format!("{left} is missing"),
        "!==" | "!=" => format!("{left} is {right}"),
        "===" | "==" => format!("{left} is not {right}"),
        ">" => format!("{left} at most {right}"),
        ">=" => format!("{left} below {right}"),
        "<" => format!("{left} at least {right}"),
        "<=" => format!("{left} above {right}"),
        "instanceof" => format!("{left} not a {right}"),
        other => format!("not {left} {other} {right}"),
    }
}

/// What a refusal answers: the error and its code, or its status.
fn refusal(outcome: &Outcome) -> Option<String> {
    match outcome {
        Outcome::Error {
            error,
            code,
            status,
        } => Some(
            [error.clone(), code.clone(), status.map(|s| s.to_string())]
                .into_iter()
                .flatten()
                .collect::<Vec<_>>()
                .join(" "),
        )
        .filter(|s| !s.is_empty()),
        Outcome::Branch => None,
    }
}

/// The modules a flow passes, in the order it first meets them.
fn participants(flow: &Flow) -> Vec<&str> {
    let mut out: Vec<&str> = Vec::new();
    for step in &flow.steps {
        for module in std::iter::once(step.from_module.as_str()).chain(step.to_module.as_deref()) {
            if !out.contains(&module) {
                out.push(module);
            }
        }
    }
    out
}

/// The module relation between two modules, as the map names it.
fn calls_relation(facts: &Facts, from: &str, to: &str, cite: Option<Cite>) -> Relation {
    let (a, b) = (module_entity(facts, from), module_entity(facts, to));
    Relation {
        id: format!(
            "{}-calls-{}",
            a.id.trim_start_matches("module-"),
            b.id.trim_start_matches("module-")
        ),
        from: a.id,
        to: b.id,
        label: "calls".to_owned(),
        cites: cite.into_iter().collect(),
    }
}

/// The state entity of a value of a field.
fn state_entity(owner: &str, field: &str, value: &str, cites: Vec<Cite>) -> Entity {
    Entity {
        id: identifier(&format!("{owner} {field} {value}")).unwrap_or_else(|| "state".to_owned()),
        title: plain(value, 80),
        cites,
    }
}

/// The declarations that make each transition to a value of a field.
fn transitions_to<'f>(
    facts: &'f Facts,
    owner: &'f str,
    field: &'f str,
) -> impl Iterator<Item = &'f crate::facts::Transition> + 'f {
    facts
        .transitions
        .iter()
        .filter(move |t| t.owner.as_deref() == Some(owner) && t.field == field)
}

// ---------------------------------------------------------------------------------------
// The map.

/// The modules of the project and who calls whom, gathered into folders past
/// [`MOST_MAP`] boxes.
pub struct Map;

/// The unit a module is drawn as on the map: itself, or its folder `depth` parts deep.
fn unit_of(module: &str, depth: Option<usize>) -> String {
    match depth {
        None => module.to_owned(),
        Some(depth) => {
            let parts: Vec<&str> = module.split('/').collect();
            let keep = depth.min(parts.len().saturating_sub(1)).max(1);
            if parts.len() <= 1 {
                module.to_owned()
            } else {
                parts[..keep].join("/")
            }
        }
    }
}

impl Map {
    /// The modules drawn, and the depth of folder they are gathered at, if any.
    fn units(facts: &Facts) -> (Vec<String>, Option<usize>) {
        let modules: Vec<&str> = facts
            .modules
            .iter()
            .filter(|m| !m.test && facts.symbols.iter().any(|s| s.module == m.path))
            .map(|m| m.path.as_str())
            .collect();
        let mut depth: Option<usize> = None;
        loop {
            let units: BTreeSet<String> = modules.iter().map(|m| unit_of(m, depth)).collect();
            let deepest = modules
                .iter()
                .map(|m| m.split('/').count())
                .max()
                .unwrap_or(1);
            if units.len() <= MOST_MAP || depth == Some(1) {
                return (units.into_iter().collect(), depth);
            }
            depth = Some(depth.map_or(deepest.saturating_sub(1).max(1), |d| d - 1));
        }
    }
}

impl Recipe for Map {
    fn name(&self) -> &'static str {
        "map"
    }

    fn applies(&self, facts: &Facts, _: &Flows) -> Vec<Subject> {
        if Self::units(facts).0.is_empty() {
            Vec::new()
        } else {
            vec![Subject::Project]
        }
    }

    fn draw(&self, facts: &Facts, _: &Flows, _: &Subject) -> Drawn {
        let (units, depth) = Self::units(facts);
        let entities: Vec<Entity> = units.iter().map(|u| module_entity(facts, u)).collect();
        let mut pairs: BTreeMap<(String, String), Option<Cite>> = BTreeMap::new();
        for call in &facts.calls {
            let crate::facts::Target::Symbol(target) = &call.target else {
                continue;
            };
            let (Some(from), Some(to)) = (facts.symbol(&call.within), facts.symbol(target)) else {
                continue;
            };
            let (a, b) = (unit_of(&from.module, depth), unit_of(&to.module, depth));
            if a != b && units.contains(&a) && units.contains(&b) {
                pairs
                    .entry((a, b))
                    .or_insert_with(|| cite_symbol(facts, &call.within));
            }
        }
        let relations: Vec<Relation> = pairs
            .into_iter()
            .map(|((a, b), cite)| calls_relation(facts, &a, &b, cite))
            .collect();
        let mut appearances: Vec<Appearance> = entities
            .iter()
            .map(|e| Appearance {
                part: Part::Entity(e.id.clone()),
                node: None,
                edge: None,
                text: Some(plain(&e.title, 40)),
            })
            .collect();
        appearances.extend(relations.iter().map(|r| Appearance {
            part: Part::Relation(r.id.clone()),
            node: None,
            edge: None,
            text: None,
        }));
        Drawn {
            id: "map".to_owned(),
            view: View::Canvas,
            entities,
            relations,
            appearances,
        }
    }
}

// ---------------------------------------------------------------------------------------
// The record.

/// The record the flows change, with its fields and the records it holds.
pub struct Record;

impl Recipe for Record {
    fn name(&self) -> &'static str {
        "record"
    }

    fn applies(&self, facts: &Facts, flows: &Flows) -> Vec<Subject> {
        // The owner of the transitions of two flows or more.
        let mut by_owner: BTreeMap<&str, BTreeSet<&str>> = BTreeMap::new();
        for flow in &flows.flows {
            for id in flow.steps.iter().flat_map(|s| s.transitions.iter()) {
                if let Some(owner) = facts
                    .transitions
                    .iter()
                    .find(|t| t.id == *id)
                    .and_then(|t| t.owner.as_deref())
                {
                    by_owner.entry(owner).or_default().insert(&flow.id);
                }
            }
        }
        facts
            .types
            .iter()
            .filter(|t| by_owner.get(t.name.as_str()).is_some_and(|f| f.len() >= 2))
            .map(|t| Subject::Record(t.id.clone()))
            .collect()
    }

    fn draw(&self, facts: &Facts, _: &Flows, subject: &Subject) -> Drawn {
        let Subject::Record(id) = subject else {
            unreachable!("the recipe `record` draws a record")
        };
        let mut entities = Vec::new();
        let mut relations = Vec::new();
        let mut appearances = Vec::new();
        let record = |t: &crate::facts::Type| {
            let fields: Vec<&str> = t
                .fields
                .iter()
                .filter(|f| !f.optional)
                .map(|f| f.name.as_str())
                .collect();
            (
                Entity {
                    id: format!(
                        "{}-record",
                        identifier(&t.name).unwrap_or_else(|| "a".to_owned())
                    ),
                    title: t.name.clone(),
                    cites: vec![Cite {
                        path: t.place.path.clone(),
                        symbol: t.name.clone(),
                        lines: (t.place.line, t.place.end),
                    }],
                },
                plain(&format!("{}: {}", t.name, fields.join(", ")), 80),
            )
        };
        let Some(main) = facts.types.iter().find(|t| t.id == *id) else {
            unreachable!("a subject of `record` is a type of the facts")
        };
        let (entity, text) = record(main);
        appearances.push(Appearance {
            part: Part::Entity(entity.id.clone()),
            node: None,
            edge: None,
            text: Some(text),
        });
        let owner = entity.id.clone();
        entities.push(entity);
        for field in &main.fields {
            let Some(held) = field
                .kind
                .as_ref()
                .and_then(|k| facts.types.iter().find(|t| &t.name == k))
            else {
                continue;
            };
            let (entity, text) = record(held);
            if entities.iter().any(|e| e.id == entity.id) {
                continue;
            }
            let relation = Relation {
                id: format!(
                    "{}-holds-{}",
                    owner.trim_end_matches("-record"),
                    entity.id.trim_end_matches("-record")
                ),
                from: owner.clone(),
                to: entity.id.clone(),
                label: plain(&field.name, 40),
                cites: entities[0].cites.clone(),
            };
            appearances.push(Appearance {
                part: Part::Entity(entity.id.clone()),
                node: None,
                edge: None,
                text: Some(text),
            });
            appearances.push(Appearance {
                part: Part::Relation(relation.id.clone()),
                node: None,
                edge: None,
                text: None,
            });
            entities.push(entity);
            relations.push(relation);
        }
        Drawn {
            id: format!(
                "record-{}",
                identifier(&main.name).unwrap_or_else(|| "record".to_owned())
            ),
            view: View::Canvas,
            entities,
            relations,
            appearances,
        }
    }
}

// ---------------------------------------------------------------------------------------
// The states.

/// The values of one field of a record and each transition, labeled by the flows that make
/// it.
pub struct States;

/// The flows whose steps make a transition, by their names.
fn makers<'f>(flows: &'f Flows, transition: &str) -> Vec<&'f str> {
    flows
        .flows
        .iter()
        .filter(|f| {
            f.steps
                .iter()
                .any(|s| s.transitions.iter().any(|t| t == transition))
        })
        .map(|f| f.name.as_str())
        .collect()
}

impl Recipe for States {
    fn name(&self) -> &'static str {
        "states"
    }

    fn applies(&self, facts: &Facts, _: &Flows) -> Vec<Subject> {
        let mut values: BTreeMap<(&str, &str), BTreeSet<&str>> = BTreeMap::new();
        for t in &facts.transitions {
            let Some(owner) = t.owner.as_deref() else {
                continue;
            };
            let set = values.entry((owner, t.field.as_str())).or_default();
            set.insert(&t.to);
            if let Some(from) = &t.from {
                set.insert(from);
            }
        }
        values
            .into_iter()
            .filter(|(_, v)| v.len() >= 3)
            .map(|((owner, field), _)| Subject::Field(owner.to_owned(), field.to_owned()))
            .collect()
    }

    fn draw(&self, facts: &Facts, flows: &Flows, subject: &Subject) -> Drawn {
        let Subject::Field(owner, field) = subject else {
            unreachable!("the recipe `states` draws a field")
        };
        let mut order: Vec<&str> = Vec::new();
        let mut cites: BTreeMap<&str, Vec<Cite>> = BTreeMap::new();
        let mut arrows: BTreeMap<(&str, &str), Arrow<'_>> = BTreeMap::new();
        for t in transitions_to(facts, owner, field) {
            let cite = cite_symbol(facts, &t.within);
            for value in t
                .from
                .as_deref()
                .into_iter()
                .chain(std::iter::once(t.to.as_str()))
            {
                if !order.contains(&value) {
                    order.push(value);
                }
            }
            cites.entry(t.to.as_str()).or_default().extend(cite.clone());
            if let Some(from) = t.from.as_deref()
                && from != t.to
            {
                let arrow = arrows.entry((from, t.to.as_str())).or_default();
                arrow.0.extend(makers(flows, &t.id));
                arrow.1.extend(cite);
            }
        }
        let entities: Vec<Entity> = order
            .iter()
            .map(|value| {
                let mut list = cites.get(value).cloned().unwrap_or_default();
                if list.is_empty() {
                    // A state no transition reaches, only leaves: cite what leaves it.
                    list.extend(
                        transitions_to(facts, owner, field)
                            .filter(|t| t.from.as_deref() == Some(value))
                            .filter_map(|t| cite_symbol(facts, &t.within)),
                    );
                }
                list.sort();
                list.dedup();
                state_entity(owner, field, value, list)
            })
            .collect();
        let id_of = |value: &str| state_entity(owner, field, value, Vec::new()).id;
        let relations: Vec<Relation> = arrows
            .into_iter()
            .map(|((from, to), (names, mut cites))| {
                cites.sort();
                cites.dedup();
                let (a, b) = (id_of(from), id_of(to));
                Relation {
                    id: format!(
                        "{a}-to-{}",
                        b.trim_start_matches(&format!(
                            "{}-",
                            identifier(&format!("{owner} {field}")).unwrap_or_default()
                        ))
                    ),
                    from: a,
                    to: b,
                    label: if names.is_empty() {
                        "becomes".to_owned()
                    } else {
                        plain(&names.into_iter().collect::<Vec<_>>().join(", "), 60)
                    },
                    cites,
                }
            })
            .collect();
        let mut appearances: Vec<Appearance> = entities
            .iter()
            .map(|e| Appearance {
                part: Part::Entity(e.id.clone()),
                node: None,
                edge: None,
                text: Some(plain(&e.title, 40)),
            })
            .collect();
        appearances.extend(relations.iter().map(|r| Appearance {
            part: Part::Relation(r.id.clone()),
            node: None,
            edge: None,
            text: Some(r.label.clone()),
        }));
        Drawn {
            id: format!(
                "states-{}",
                identifier(&format!("{owner} {field}")).unwrap_or_else(|| "field".to_owned())
            ),
            view: View::Canvas,
            entities,
            relations,
            appearances,
        }
    }
}

// ---------------------------------------------------------------------------------------
// The sequences.

/// A Mermaid sequence of steps from the request to the modules it passes.
struct Written {
    text: String,
    entities: Vec<Entity>,
    relations: Vec<Relation>,
    appearances: Vec<Appearance>,
}

/// Writes a sequence diagram of steps, with the request first and the answers last.
fn sequence(
    facts: &Facts,
    request: &str,
    steps: &[&Step],
    answers: &[(String, String)],
) -> Written {
    let mut names = Names::default();
    let mut edges = Edges::default();
    let mut text = String::from("sequenceDiagram\n");
    let _ = writeln!(text, "  actor request as {}", label(request));
    names.taken.insert("request".to_owned());
    let mut modules: Vec<&str> = Vec::new();
    for step in steps {
        for module in std::iter::once(step.from_module.as_str()).chain(step.to_module.as_deref()) {
            if !modules.contains(&module) {
                modules.push(module);
            }
        }
    }
    let mut entities = Vec::new();
    let mut appearances = Vec::new();
    for module in &modules {
        let node = names.of(module, "m");
        let _ = writeln!(text, "  participant {node} as {}", label(module));
        let entity = module_entity(facts, module);
        appearances.push(Appearance {
            part: Part::Entity(entity.id.clone()),
            node: Some(node),
            edge: None,
            text: None,
        });
        entities.push(entity);
    }
    let first = modules.first().map(|m| names.of(m, "m"));
    if let Some(first) = &first {
        let _ = writeln!(text, "  request->>{first}: {}", label(request));
        edges.next("request", first);
    }
    let mut relations: Vec<Relation> = Vec::new();
    for step in steps {
        let from = names.of(&step.from_module, "m");
        let to = step
            .to_module
            .as_deref()
            .map_or_else(|| from.clone(), |m| names.of(m, "m"));
        let mut words = short(facts, &step.to);
        let conditions: Vec<String> = step
            .guards
            .iter()
            .filter(|g| refusal(&g.outcome).is_some())
            .filter_map(|g| g.compares.as_ref())
            // A catch's `instanceof` picks an answer; it refuses nothing.
            .filter(|c| c.operator != "instanceof")
            .map(passes)
            .collect();
        if !conditions.is_empty() {
            let _ = write!(words, ", only if {}", conditions.join(" and "));
        }
        let _ = writeln!(text, "  {from}->>{to}: {}", label(&words));
        let edge = edges.next(&from, &to);
        if let Some(to_module) = step.to_module.as_deref()
            && to_module != step.from_module
        {
            let relation = calls_relation(
                facts,
                &step.from_module,
                to_module,
                cite_symbol(facts, &step.from),
            );
            if !relations.iter().any(|r| r.id == relation.id) {
                appearances.push(Appearance {
                    part: Part::Relation(relation.id.clone()),
                    node: None,
                    edge: Some(edge),
                    text: None,
                });
                relations.push(relation);
            }
        }
    }
    if let Some(first) = &first {
        for (status, why) in answers {
            let _ = writeln!(
                text,
                "  {first}-->>request: {}",
                label(&format!("{status} {why}"))
            );
        }
    }
    for appearance in &mut appearances {
        if let Some(edge) = &appearance.edge {
            appearance.edge = Some(edges.finish(edge));
        }
    }
    Written {
        text,
        entities,
        relations,
        appearances,
    }
}

/// The path every request takes, and the answer each error gives.
pub struct EveryRequest;

impl Recipe for EveryRequest {
    fn name(&self) -> &'static str {
        "every-request"
    }

    fn applies(&self, facts: &Facts, flows: &Flows) -> Vec<Subject> {
        let shared = (!facts.dispatches.is_empty() || !facts.catches.is_empty())
            .then(|| {
                flows
                    .flows
                    .iter()
                    .find(|f| f.kind == FlowKind::EveryRequest && !f.steps.is_empty())
            })
            .flatten();
        shared
            .map(|f| Subject::Flow(f.id.clone()))
            .into_iter()
            .collect()
    }

    fn draw(&self, facts: &Facts, flows: &Flows, subject: &Subject) -> Drawn {
        let Subject::Flow(id) = subject else {
            unreachable!("the recipe `every-request` draws a flow")
        };
        let flow = flows.flow(id).expect("a subject is a flow of the flows");
        let steps: Vec<&Step> = flow.steps.iter().collect();
        // Each error answered by the catch, then each refusal of a step by its status.
        let mut answers: Vec<(String, String)> = Vec::new();
        let catches: Vec<&crate::facts::Catch> = facts
            .catches
            .iter()
            .filter(|c| flow.steps.iter().any(|s| s.to == c.within))
            .collect();
        for catch in &catches {
            for case in &catch.cases {
                let statuses: Vec<String> = case.answers.iter().map(u16::to_string).collect();
                if statuses.is_empty() {
                    continue;
                }
                answers.push((
                    statuses.join(" or "),
                    case.error
                        .clone()
                        .map_or_else(|| "any other error".to_owned(), |e| format!("for a {e}")),
                ));
            }
        }
        for step in &flow.steps {
            for status in &step.answers {
                if !answers
                    .iter()
                    .any(|(s, _)| s.split(" or ").any(|x| x == status.to_string()))
                {
                    answers.push((
                        status.to_string(),
                        format!("from {}", short(facts, &step.to)),
                    ));
                }
            }
        }
        let written = sequence(facts, "any request", &steps, &answers);
        Drawn {
            id: "every-request".to_owned(),
            view: View::Mermaid { text: written.text },
            entities: written.entities,
            relations: written.relations,
            appearances: written.appearances,
        }
    }
}

/// One flow: who calls whom, in order, each guard written on its message.
pub struct Sequence;

impl Recipe for Sequence {
    fn name(&self) -> &'static str {
        "sequence"
    }

    fn applies(&self, _: &Facts, flows: &Flows) -> Vec<Subject> {
        flows
            .flows
            .iter()
            .filter(|f| f.kind == FlowKind::Operation && participants(f).len() >= 3)
            .map(|f| Subject::Flow(f.id.clone()))
            .collect()
    }

    fn draw(&self, facts: &Facts, flows: &Flows, subject: &Subject) -> Drawn {
        let Subject::Flow(id) = subject else {
            unreachable!("the recipe `sequence` draws a flow")
        };
        let flow = flows.flow(id).expect("a subject is a flow of the flows");
        let request = request_of(flow);
        let steps: Vec<&Step> = flow.steps.iter().collect();
        let answers: Vec<(String, String)> = if flow.answers.is_empty() {
            Vec::new()
        } else {
            vec![(
                flow.answers
                    .iter()
                    .map(u16::to_string)
                    .collect::<Vec<_>>()
                    .join(", "),
                "when refused".to_owned(),
            )]
        };
        let written = sequence(facts, &request, &steps, &answers);
        Drawn {
            id: format!("sequence-{}", view_name(flow)),
            view: View::Mermaid { text: written.text },
            entities: written.entities,
            relations: written.relations,
            appearances: written.appearances,
        }
    }
}

/// The request of a flow, as a reader names it: `POST /payments/{id}/capture`.
fn request_of(flow: &Flow) -> String {
    match (&flow.method, &flow.path) {
        (Some(method), Some(path)) => format!("{method} {path}"),
        _ => flow.name.clone(),
    }
}

/// The part of a view's identifier a flow gives: its identifier without `flow-`.
fn view_name(flow: &Flow) -> String {
    flow.id.trim_start_matches("flow-").to_owned()
}

// ---------------------------------------------------------------------------------------
// The decisions.

/// The branches of one flow and the outcome of each.
pub struct Decision;

/// The guards of a flow that refuse, each once, in the order the walk meets them.
fn refusals(flow: &Flow) -> Vec<(&Comparison, String)> {
    let mut seen = BTreeSet::new();
    let mut out = Vec::new();
    for guard in flow.steps.iter().flat_map(|s| s.guards.iter()) {
        if let (Some(compares), Some(why)) = (&guard.compares, refusal(&guard.outcome))
            && seen.insert(guard.guard.as_str())
        {
            out.push((compares, why));
        }
    }
    out
}

/// The transitions a flow makes, by owner and field, of the fields whose states are drawn.
fn outcomes<'f>(
    facts: &'f Facts,
    flow: &Flow,
) -> BTreeMap<(&'f str, &'f str), Vec<&'f crate::facts::Transition>> {
    let drawn: Vec<Subject> = States.applies(facts, &Flows::default());
    let mut out: BTreeMap<(&str, &str), Vec<&crate::facts::Transition>> = BTreeMap::new();
    for id in flow.steps.iter().flat_map(|s| s.transitions.iter()) {
        if let Some(t) = facts.transitions.iter().find(|t| t.id == *id)
            && let Some(owner) = t.owner.as_deref()
            && drawn.contains(&Subject::Field(owner.to_owned(), t.field.clone()))
        {
            let list = out.entry((owner, t.field.as_str())).or_default();
            if !list.iter().any(|known| known.to == t.to) {
                list.push(t);
            }
        }
    }
    out
}

/// What a branch reads, as a question: the comparison it makes, or the values it reads.
fn question(guard: &crate::facts::Guard) -> Option<String> {
    match &guard.compares {
        Some(c) => Some(format!("{} {} {}", c.left, c.operator, literal(&c.right))),
        None if !guard.reads.is_empty() => Some(guard.reads.join(", ")),
        None => None,
    }
}

impl Recipe for Decision {
    fn name(&self) -> &'static str {
        "decision"
    }

    fn applies(&self, facts: &Facts, flows: &Flows) -> Vec<Subject> {
        flows
            .flows
            .iter()
            .filter(|f| f.kind == FlowKind::Operation)
            .filter(|f| refusals(f).len() >= 2 || outcomes(facts, f).values().any(|v| v.len() >= 2))
            .map(|f| Subject::Flow(f.id.clone()))
            .collect()
    }

    fn draw(&self, facts: &Facts, flows: &Flows, subject: &Subject) -> Drawn {
        let Subject::Flow(id) = subject else {
            unreachable!("the recipe `decision` draws a flow")
        };
        let flow = flows.flow(id).expect("a subject is a flow of the flows");
        let mut names = Names::default();
        let mut edges = Edges::default();
        let mut text = String::from("flowchart TD\n");
        let start = names.of("start", "n");
        let _ = writeln!(text, "  {start}([\"{}\"])", label(&request_of(flow)));
        let mut last = start;
        let mut refused: BTreeMap<String, String> = BTreeMap::new();
        for (index, (compares, why)) in refusals(flow).into_iter().enumerate() {
            let node = names.of(&format!("guard {index}"), "g");
            let _ = writeln!(text, "  {node}{{\"{}?\"}}", label(&passes(compares)));
            let after = if last.starts_with("g_") { "|yes| " } else { "" };
            let _ = writeln!(text, "  {last} -->{after}{node}");
            edges.next(&last, &node);
            let answer = refused
                .entry(why.clone())
                .or_insert_with(|| names.of(&format!("refused {why}"), "r"))
                .clone();
            let _ = writeln!(
                text,
                "  {answer}[\"{}\"]",
                label(&format!("refused: {why}"))
            );
            let _ = writeln!(text, "  {node} -->|no| {answer}");
            edges.next(&node, &answer);
            last = node;
        }
        let mut entities = Vec::new();
        let mut appearances = Vec::new();
        let ends = outcomes(facts, flow);
        let yes = if last.starts_with("g_") { "|yes| " } else { "" };
        if ends.is_empty() {
            let done = names.of("done", "n");
            let _ = writeln!(
                text,
                "  {done}([\"{}\"])",
                label(&format!("{} answered", flow.name))
            );
            let _ = writeln!(text, "  {last} -->{yes}{done}");
        }
        for ((owner, field), made) in &ends {
            // A transition made under a branch leaves the diamond of the guard that holds
            // it; the others leave from where the refusals end.
            let mut branch: Option<String> = None;
            if made.len() >= 2
                && let Some(guard) = made.iter().find_map(|t| {
                    let line = t.when?;
                    facts
                        .guards
                        .iter()
                        .find(|g| g.within == t.within && g.place.line == line)
                })
                && let Some(asked) = question(guard)
            {
                let node = names.of(&format!("branch {}", guard.id), "b");
                let _ = writeln!(text, "  {node}{{\"{}?\"}}", label(&asked));
                let _ = writeln!(text, "  {last} -->{yes}{node}");
                edges.next(&last, &node);
                branch = Some(node);
            }
            for t in made {
                let value = t.to.as_str();
                let entity = state_entity(owner, field, value, Vec::new());
                let node = names.of(&entity.id, "s");
                let _ = writeln!(
                    text,
                    "  {node}((\"{}\"))",
                    label(&format!("{field}: {value}"))
                );
                if let Some(from) = &branch {
                    let _ = writeln!(text, "  {from} --> {node}");
                    edges.next(from, &node);
                } else {
                    let _ = writeln!(text, "  {last} -->{yes}{node}");
                    edges.next(&last, &node);
                }
                // The state is the entity the states draw, so the change of slide morphs it.
                let cites: Vec<Cite> = transitions_to(facts, owner, field)
                    .filter(|t| t.to == *value)
                    .filter_map(|t| cite_symbol(facts, &t.within))
                    .collect::<BTreeSet<_>>()
                    .into_iter()
                    .collect();
                let entity = state_entity(owner, field, value, cites);
                appearances.push(Appearance {
                    part: Part::Entity(entity.id.clone()),
                    node: Some(node),
                    edge: None,
                    text: None,
                });
                entities.push(entity);
            }
        }
        Drawn {
            id: format!("decision-{}", view_name(flow)),
            view: View::Mermaid { text },
            entities,
            relations: Vec::new(),
            appearances,
        }
    }
}
