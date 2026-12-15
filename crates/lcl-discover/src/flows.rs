//! The tracer: the flows of a repository, followed from the entry points its code declares
//! through the facts alone (design 29, Decision 3).
//!
//! A flow starts where something enters the system: a route a framework registers, or a
//! branch of a dispatch that the method and the path of a request decide. The steps every
//! request takes before its dispatch, reading the body, finding the route, turning errors
//! into answers, form one flow of their own, `every-request`, traced once. From its entry
//! point a flow follows the call sites in the order of the source, depth first, to at most
//! [`MOST_DEPTH`] calls deep and [`MOST_STEPS`] steps; a walk that cannot go on ends in a
//! [`Gap`] drawn where it happens, never in a guess. The tracer knows no language: a new
//! analyzer gives it new flows with no change here.
//!
//! ```
//! use lcl_discover::facts::Facts;
//! use lcl_discover::flows::trace;
//! // No entry point, no flow.
//! assert!(trace(&Facts::default()).flows.is_empty());
//! ```

use std::collections::{BTreeMap, BTreeSet};

use schemars::JsonSchema;
use serde::Serialize;

use crate::facts::{
    Argument, Call, Comparison, DeclaredBy, Entry, Facts, Guard, Outcome, Place, SymbolKind, Target,
};

/// The version of the form of the flows, raised when a key changes meaning.
pub const VERSION: u32 = 1;
/// The most calls deep a walk goes.
pub const MOST_DEPTH: usize = 6;
/// The most steps of one flow.
pub const MOST_STEPS: usize = 40;

/// Every flow of a repository, and the operations of its description no flow matched.
#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize, JsonSchema)]
pub struct Flows {
    /// The version of this form, [`VERSION`].
    pub version: u32,
    /// The flows: `every-request` first when there is one, then in the order of their entry
    /// points.
    pub flows: Vec<Flow>,
    /// The operations of an interface description that no entry point of the code matched:
    /// gaps of the coverage, never flows drawn from the description alone.
    pub unmatched: Vec<Unmatched>,
}

/// One flow: where it enters, the steps it takes, what it answers, where it stops.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, JsonSchema)]
pub struct Flow {
    /// Its identifier, `flow-<name>`, made from its entry point so that regeneration keeps
    /// it.
    pub id: String,
    /// Its name: the case of the dispatch that leads to it (`capture`), the `operationId` of
    /// its operation, or the function that handles its route.
    pub name: String,
    /// What it is.
    pub kind: FlowKind,
    /// The method of its request.
    pub method: Option<String>,
    /// The path of its request, as a template: `/payments/{id}/capture`.
    pub path: Option<String>,
    /// The `operationId` of the operation of the description it matches.
    pub operation: Option<String>,
    /// How its entry point is known.
    pub matched: Match,
    /// The entry points it comes from, by identifier.
    pub entries: Vec<String>,
    /// The symbol its first step leaves from.
    pub start: String,
    /// Its steps, in the order of the walk.
    pub steps: Vec<Step>,
    /// The statuses it may answer with, from its guards and the catch that answers its
    /// errors, in order.
    pub answers: Vec<u16>,
    /// Where its walk could not go on.
    pub gaps: Vec<Gap>,
}

/// What a flow is.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, JsonSchema)]
#[serde(rename_all = "kebab-case")]
pub enum FlowKind {
    /// The steps every request takes before its dispatch, and the answers to its errors.
    EveryRequest,
    /// The flow of one entry point.
    Operation,
}

/// How the entry point of a flow is known.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, JsonSchema)]
#[serde(rename_all = "kebab-case")]
pub enum Match {
    /// The code declares it, a route with its method and path, or a server; a description
    /// that names the same method and path agrees.
    Code,
    /// An operation of the description, matched by its method and path to a branch of the
    /// code that they decide.
    Matched,
    /// An operation of the description joined to a function by its name alone.
    Inferred,
}

/// One step of a flow: a call from one symbol to another, or to what keeps data.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, JsonSchema)]
pub struct Step {
    /// The call, by identifier.
    pub call: String,
    /// What the step is.
    pub kind: StepKind,
    /// The symbol that calls.
    pub from: String,
    /// The symbol called; for a store or a system outside, what the analyzer named.
    pub to: String,
    /// The module of the symbol that calls.
    pub from_module: String,
    /// The module of the symbol called, when it is one of the repository.
    pub to_module: Option<String>,
    /// How many calls deep it is, from 1.
    pub depth: usize,
    /// The guards of the symbol called and of the helpers of its module, each with the
    /// literal arguments of the call in the place of its parameters.
    pub guards: Vec<FlowGuard>,
    /// The transitions the symbol called and its helpers make, by identifier.
    pub transitions: Vec<String>,
    /// The statuses this step may answer with.
    pub answers: Vec<u16>,
    /// Where the call rests.
    pub place: Place,
}

/// What a step is.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, JsonSchema)]
#[serde(rename_all = "kebab-case")]
pub enum StepKind {
    /// A call of a symbol of the repository.
    Call,
    /// A call that keeps data, by a library an analyzer knows.
    Store,
    /// A call that reaches a system outside.
    Outside,
    /// The call by which a router of the repository hands a request to the handler of its
    /// route: each route is a flow of its own.
    Routes,
}

/// A guard met on a flow.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, JsonSchema)]
pub struct FlowGuard {
    /// The guard, by identifier.
    pub guard: String,
    /// Its comparison, with a parameter compared replaced by the literal the call passed:
    /// `payment.status !== "authorized"`.
    pub compares: Option<Comparison>,
    /// What happens when its condition holds.
    pub outcome: Outcome,
    /// Where it rests.
    pub place: Place,
}

/// Where a walk could not go on.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, JsonSchema)]
pub struct Gap {
    /// Why.
    pub kind: GapKind,
    /// The call it stopped at.
    pub call: String,
    /// The name called.
    pub callee: String,
    /// Where it rests.
    pub place: Place,
}

/// Why a walk stopped.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, JsonSchema)]
#[serde(rename_all = "kebab-case")]
pub enum GapKind {
    /// A call the analyzer could not resolve, such as a call through a variable.
    Unresolved,
    /// The depth or the steps ran out.
    Bound,
    /// A call back into a symbol already on the walk.
    Cycle,
    /// A call into a file no analyzer read.
    OutsideCoverage,
}

/// An operation of a description that no entry point of the code matched.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, JsonSchema)]
pub struct Unmatched {
    /// The entry point of the description, by identifier.
    pub entry: String,
    /// Its method.
    pub method: Option<String>,
    /// Its path.
    pub path: Option<String>,
    /// Its `operationId`.
    pub name: Option<String>,
    /// Where it rests.
    pub place: Place,
}

impl Flows {
    /// The flows as JSON, in the form `discovery.schema.json` gives them under `Flows`.
    ///
    /// # Panics
    ///
    /// Never: every value of the flows has a form of JSON.
    #[must_use]
    pub fn to_json(&self) -> String {
        let mut text = serde_json::to_string_pretty(self).expect("flows are JSON");
        text.push('\n');
        text
    }

    /// The flow of an identifier.
    #[must_use]
    pub fn flow(&self, id: &str) -> Option<&Flow> {
        self.flows.iter().find(|flow| flow.id == id)
    }
}

/// A request a flow is traced for: its method and the parts of its path.
#[derive(Debug, Clone)]
struct Request {
    method: String,
    parts: Vec<String>,
}

impl Request {
    fn new(method: &str, path: &str) -> Self {
        Self {
            method: method.to_ascii_uppercase(),
            parts: path
                .split('/')
                .filter(|part| !part.is_empty())
                .map(str::to_owned)
                .collect(),
        }
    }

    /// Whether a part of the path is this literal; a parameter, `{id}`, is no literal.
    fn has_literal(&self, value: &str) -> bool {
        self.parts
            .iter()
            .any(|part| !part.starts_with('{') && part == value)
    }
}

/// What a request decides in one symbol: the blocks it does not enter, and the line after
/// which the symbol is left because a branch taken ends in a `return`.
#[derive(Debug, Default)]
struct Decided {
    /// Whether the symbol holds a decision of the request: a comparison of the method or of
    /// the number of parts of the path, or a dispatch on a value.
    decides: bool,
    /// Whether a decision was made: the request chose a branch.
    made: bool,
    /// The case of a dispatch the request chose, by its value.
    case: Option<String>,
    /// The blocks not entered.
    skipped: BTreeSet<u32>,
    /// The guards whose condition the request decided: they route, they do not answer.
    routing: BTreeSet<String>,
    /// The line after which nothing of the symbol is reached.
    leaves_after: Option<usize>,
    /// The first line of a decision, before which the symbol's own steps are shared by every
    /// request.
    first: Option<usize>,
}

/// The facts, indexed for the walks.
struct Index<'a> {
    facts: &'a Facts,
    /// The calls of each symbol, in the order of the source.
    calls: BTreeMap<&'a str, Vec<&'a Call>>,
    /// The guards of each symbol.
    guards: BTreeMap<&'a str, Vec<&'a Guard>>,
    /// The module of each symbol.
    modules: BTreeMap<&'a str, &'a str>,
    /// The symbols that decide a request: they hold a dispatch, a comparison of the method
    /// or of the length of a path, or a call that hands a request to its route.
    dispatchers: BTreeSet<String>,
    /// The classes whose methods register routes, with the names of the parameters those
    /// methods receive a handler through: a call of that name inside the class hands a
    /// request to the handler of its route.
    routers: BTreeMap<String, BTreeSet<String>>,
    /// The handlers of entry points.
    handlers: BTreeSet<String>,
    /// The reaches of stores and systems outside, by call.
    reaches: BTreeMap<&'a str, (StepKind, &'a str)>,
    /// The checks: functions that call no other function of the repository, refuse with an
    /// error, and return no record, such as `requireStatus`. They fold into the step that
    /// calls them, whatever their module.
    checks: BTreeSet<String>,
    /// The quiet helpers: functions that call nothing, check nothing and change no record,
    /// such as `ok(body)`. They are never a step. A function that returns the type of one of
    /// its parameters changes a record, and is not quiet.
    quiet: BTreeSet<String>,
}

fn column(id: &str) -> (usize, usize, usize) {
    // `<path>:<line>:<column>` and an optional `~<n>`.
    let (rest, extra) = id.split_once('~').unwrap_or((id, "0"));
    let mut parts = rest.rsplitn(3, ':');
    let col = parts.next().and_then(|c| c.parse().ok()).unwrap_or(0);
    let line = parts.next().and_then(|l| l.parse().ok()).unwrap_or(0);
    (line, col, extra.parse().unwrap_or(0))
}

/// Whether a comparison is of the method of a request.
fn is_method(comparison: &Comparison) -> Option<(&str, bool)> {
    let name = comparison.left.rsplit('.').next()?;
    let Argument::Text(value) = &comparison.right else {
        return None;
    };
    let equal = match comparison.operator.as_str() {
        "===" | "==" => true,
        "!==" | "!=" => false,
        _ => return None,
    };
    (name.eq_ignore_ascii_case("method")
        && value.len() <= 7
        && value.chars().all(|c| c.is_ascii_uppercase()))
    .then_some((value.as_str(), equal))
}

/// Whether a comparison is of the number of parts of a path: `parts.length === 1`.
fn is_length(comparison: &Comparison) -> Option<(usize, bool)> {
    if !comparison.left.ends_with(".length") {
        return None;
    }
    let Argument::Number(value) = &comparison.right else {
        return None;
    };
    let equal = match comparison.operator.as_str() {
        "===" | "==" => true,
        "!==" | "!=" => false,
        _ => return None,
    };
    Some((value.parse().ok()?, equal))
}

impl<'a> Index<'a> {
    #[allow(clippy::too_many_lines)]
    fn new(facts: &'a Facts) -> Self {
        let mut calls: BTreeMap<&str, Vec<&Call>> = BTreeMap::new();
        for call in &facts.calls {
            calls.entry(call.within.as_str()).or_default().push(call);
        }
        for list in calls.values_mut() {
            list.sort_by_key(|call| (call.order, column(&call.id).2));
        }
        let mut guards: BTreeMap<&str, Vec<&Guard>> = BTreeMap::new();
        for guard in &facts.guards {
            guards.entry(guard.within.as_str()).or_default().push(guard);
        }
        let modules = facts
            .symbols
            .iter()
            .map(|s| (s.id.as_str(), s.module.as_str()))
            .collect();
        let handlers: BTreeSet<String> = facts
            .entries
            .iter()
            .filter_map(|e| e.handler.clone())
            .collect();
        // A class registers routes when the call of a route entry point reaches its method;
        // the parameter its handler is passed through names the call that runs it.
        let mut routers: BTreeMap<String, BTreeSet<String>> = BTreeMap::new();
        for entry in facts
            .entries
            .iter()
            .filter(|e| e.method.is_some() && e.declared_by == DeclaredBy::Code)
        {
            let Some(call) = entry
                .id
                .strip_suffix("~route")
                .and_then(|id| facts.calls.iter().find(|c| c.id == id))
            else {
                continue;
            };
            let Target::Symbol(method) = &call.target else {
                continue;
            };
            let Some(symbol) = facts.symbol(method) else {
                continue;
            };
            let Some(class) = symbol.within.clone() else {
                continue;
            };
            let at = call
                .arguments
                .iter()
                .rposition(|a| matches!(a, Argument::Name(_) | Argument::Function(_)));
            if let Some(parameter) = at.and_then(|i| symbol.parameters.get(i)) {
                routers
                    .entry(class)
                    .or_default()
                    .insert(parameter.name.clone());
            }
        }
        let mut dispatchers = BTreeSet::new();
        for dispatch in &facts.dispatches {
            dispatchers.insert(dispatch.within.clone());
        }
        for guard in &facts.guards {
            if guard
                .compares
                .as_ref()
                .is_some_and(|c| is_method(c).is_some() || is_length(c).is_some())
            {
                dispatchers.insert(guard.within.clone());
            }
        }
        for call in &facts.calls {
            if Self::hands_to_route(facts, &routers, call) {
                dispatchers.insert(call.within.clone());
            }
        }
        let mut reaches = BTreeMap::new();
        for reach in &facts.stores {
            reaches.insert(
                reach.call.as_str(),
                (StepKind::Store, reach.target.as_str()),
            );
        }
        for reach in &facts.outsides {
            reaches.insert(
                reach.call.as_str(),
                (StepKind::Outside, reach.target.as_str()),
            );
        }
        let quiet: BTreeSet<String> = facts
            .symbols
            .iter()
            .filter(|symbol| {
                // A function that returns the type of one of its parameters changes a
                // record, as `chargeFine(member: Member): Member`, and is a step.
                let changes = symbol.returns.as_ref().is_some_and(|returns| {
                    symbol
                        .parameters
                        .iter()
                        .any(|p| p.kind.as_ref() == Some(returns))
                });
                symbol.kind == SymbolKind::Function
                    && !changes
                    && !calls.contains_key(symbol.id.as_str())
                    && !guards.contains_key(symbol.id.as_str())
                    && !facts.transitions.iter().any(|t| t.within == symbol.id)
            })
            .map(|symbol| symbol.id.clone())
            .collect();
        let checks = facts
            .symbols
            .iter()
            .filter(|symbol| {
                symbol.returns.is_none()
                    && guards.get(symbol.id.as_str()).is_some_and(|list| {
                        list.iter()
                            .any(|g| matches!(g.outcome, Outcome::Error { .. }))
                    })
                    && calls
                        .get(symbol.id.as_str())
                        .into_iter()
                        .flatten()
                        .all(|call| match &call.target {
                            Target::Symbol(id) => {
                                facts.symbol(id).is_none_or(|s| s.kind == SymbolKind::Class)
                            }
                            _ => true,
                        })
            })
            .map(|symbol| symbol.id.clone())
            .collect();
        Self {
            facts,
            calls,
            guards,
            modules,
            dispatchers,
            routers,
            handlers,
            reaches,
            checks,
            quiet,
        }
    }

    /// Whether a call hands a request to the handler of its route: a call, inside a class
    /// that registers routes, of the name its registration methods receive a handler by,
    /// `route.handler(...)`, which no analyzer resolves.
    fn hands_to_route(
        facts: &Facts,
        routers: &BTreeMap<String, BTreeSet<String>>,
        call: &Call,
    ) -> bool {
        !matches!(call.target, Target::Symbol(_))
            && facts
                .symbol(&call.within)
                .and_then(|s| s.within.as_ref())
                .and_then(|class| routers.get(class))
                .is_some_and(|names| names.contains(&call.callee))
    }

    fn module(&self, symbol: &str) -> &'a str {
        self.modules.get(symbol).copied().unwrap_or_default()
    }

    /// What a request decides in a symbol; with no request, only whether it decides.
    fn decide(&self, symbol: &str, request: Option<&Request>) -> Decided {
        let mut decided = Decided::default();
        let note = |decided: &mut Decided, line: usize| {
            decided.decides = true;
            decided.first = Some(decided.first.map_or(line, |f| f.min(line)));
        };
        for guard in self.guards.get(symbol).into_iter().flatten() {
            let Some(comparison) = &guard.compares else {
                continue;
            };
            let holds = if let Some((method, equal)) = is_method(comparison) {
                request.map(|r| (r.method == method) == equal)
            } else if let Some((count, equal)) = is_length(comparison) {
                request.map(|r| (r.parts.len() == count) == equal)
            } else {
                continue;
            };
            note(&mut decided, guard.place.line);
            let Some(holds) = holds else {
                continue;
            };
            decided.made = true;
            decided.routing.insert(guard.id.clone());
            if !holds {
                decided.skipped.insert(guard.block);
            } else if guard.outcome == Outcome::Branch {
                // The branch is taken, and ends the symbol.
                let end = guard.place.end;
                decided.leaves_after = Some(decided.leaves_after.map_or(end, |l| l.min(end)));
            }
        }
        for dispatch in self.facts.dispatches.iter().filter(|d| d.within == symbol) {
            note(&mut decided, dispatch.place.line);
            let Some(request) = request else {
                continue;
            };
            let chosen = dispatch.cases.iter().find(|case| {
                request.has_literal(&case.value) || case.value.eq_ignore_ascii_case(&request.method)
            });
            if let Some(chosen) = chosen {
                decided.made = true;
                decided.case = Some(chosen.value.clone());
                for case in &dispatch.cases {
                    if case.block != chosen.block {
                        decided.skipped.insert(case.block);
                    }
                }
            }
        }
        if self
            .calls
            .get(symbol)
            .into_iter()
            .flatten()
            .any(|c| Self::hands_to_route(self.facts, &self.routers, c))
        {
            decided.decides = true;
        }
        decided
    }
}

/// The literal a call passes in the place of a parameter, so a guard reads it.
fn substituted(
    guard: &Guard,
    callee: Option<&crate::facts::Symbol>,
    call: &Call,
) -> Option<Comparison> {
    let mut comparison = guard.compares.clone()?;
    if let (Argument::Name(parameter), Some(symbol)) = (&comparison.right, callee)
        && let Some(index) = symbol.parameters.iter().position(|p| p.name == *parameter)
        && let Some(value @ (Argument::Text(_) | Argument::Number(_))) = call.arguments.get(index)
    {
        comparison.right = value.clone();
    }
    Some(comparison)
}

/// A walk of one flow.
#[allow(clippy::struct_excessive_bools)]
struct Walk<'i, 'a> {
    index: &'i Index<'a>,
    request: Option<Request>,
    /// Whether the steps are kept: a flow of an operation keeps them from its first
    /// dispatcher on, `every-request` until it.
    recording: bool,
    every_request: bool,
    steps: Vec<Step>,
    gaps: Vec<Gap>,
    answers: Vec<u16>,
    stack: Vec<String>,
    /// Whether a decision of the request was made on the walk.
    decided: bool,
    /// The case of a dispatch that chose the flow.
    case: Option<String>,
    /// Whether the walk left its first dispatcher, which ends a flow of an operation.
    done: bool,
    /// Where each guard of each step is checked, so that the guards of a step read in the
    /// order they run: the line of a guard of the symbol called, or for a guard of a helper
    /// folded into it, the line of the call to that helper.
    order: Vec<Vec<usize>>,
    /// The line of the call that folded the helper walked now into its step, if any.
    folded_at: Option<usize>,
}

impl<'i, 'a> Walk<'i, 'a> {
    fn new(index: &'i Index<'a>, request: Option<Request>, recording: bool) -> Self {
        Self {
            index,
            every_request: request.is_none() && recording,
            request,
            recording,
            steps: Vec::new(),
            gaps: Vec::new(),
            answers: Vec::new(),
            stack: Vec::new(),
            decided: false,
            case: None,
            done: false,
            order: Vec::new(),
            folded_at: None,
        }
    }

    fn answer(&mut self, status: u16) {
        if !self.answers.contains(&status) {
            self.answers.push(status);
        }
    }

    /// The statuses an error of a class is answered with, by the catches.
    fn caught(&self, error: &str) -> Vec<u16> {
        let mut out = Vec::new();
        for catch in &self.index.facts.catches {
            for case in &catch.cases {
                if case.error.as_deref() == Some(error) {
                    out.extend(case.answers.iter().copied());
                }
            }
        }
        out
    }

    fn outcome_answers(&self, outcome: &Outcome) -> Vec<u16> {
        match outcome {
            Outcome::Error {
                status: Some(status),
                ..
            } => vec![*status],
            Outcome::Error {
                error: Some(error), ..
            } => self.caught(error),
            _ => Vec::new(),
        }
    }

    /// Walk the calls of a symbol. `step` is the index of the step that entered it, which
    /// its guards and transitions, and those of the helpers it collapses, are given to.
    #[allow(clippy::too_many_lines)]
    fn visit(
        &mut self,
        symbol: &str,
        depth: usize,
        step: Option<usize>,
        entered_by: Option<&Call>,
    ) {
        if self.done {
            return;
        }
        self.stack.push(symbol.to_owned());
        let decided = self.index.decide(symbol, self.request.as_ref());
        let dispatcher = decided.decides;
        // A flow of an operation starts at its first dispatcher; `every-request` stops
        // following at the first decision inside one.
        let starts_here = !self.recording && dispatcher && !self.every_request;
        if decided.made {
            self.decided = true;
        }
        if decided.case.is_some() && self.case.is_none() {
            self.case.clone_from(&decided.case);
        }
        let callee = self.index.facts.symbol(symbol);
        // The guards of the symbol, read with the literals of the call that entered it.
        let mut guards = Vec::new();
        if self.every_request && self.recording {
            for guard in self.index.guards.get(symbol).into_iter().flatten() {
                let routes = guard
                    .compares
                    .as_ref()
                    .is_some_and(|c| is_method(c).is_some() || is_length(c).is_some());
                if routes && matches!(guard.outcome, Outcome::Error { .. }) {
                    for status in self.outcome_answers(&guard.outcome) {
                        self.answer(status);
                    }
                }
            }
        }
        // A catch answers the errors before it.
        if self.recording || starts_here {
            let caught: Vec<u16> = self
                .index
                .facts
                .catches
                .iter()
                .filter(|c| c.within == symbol)
                .flat_map(|c| c.cases.iter().flat_map(|case| case.answers.iter().copied()))
                .collect();
            for status in caught {
                self.answer(status);
                if let Some(at) = step.and_then(|i| self.steps.get_mut(i))
                    && !at.answers.contains(&status)
                {
                    at.answers.push(status);
                }
            }
        }
        for guard in self.index.guards.get(symbol).into_iter().flatten() {
            if decided.routing.contains(&guard.id)
                || guard.blocks.iter().any(|b| decided.skipped.contains(b))
                || decided.leaves_after.is_some_and(|l| guard.place.line > l)
                || (self.every_request
                    && dispatcher
                    && decided.first.is_some_and(|f| guard.place.line >= f))
                || (!self.every_request
                    && dispatcher
                    && decided.first.is_some_and(|f| guard.place.line < f))
            {
                continue;
            }
            if matches!(guard.outcome, Outcome::Error { .. }) && (self.recording || starts_here) {
                for status in self.outcome_answers(&guard.outcome) {
                    self.answer(status);
                }
            }
            let compares = match entered_by {
                Some(call) => substituted(guard, callee, call),
                None => guard.compares.clone(),
            };
            guards.push(FlowGuard {
                guard: guard.id.clone(),
                compares,
                outcome: guard.outcome.clone(),
                place: guard.place.clone(),
            });
        }
        let transitions: Vec<String> = self
            .index
            .facts
            .transitions
            .iter()
            .filter(|t| {
                t.within == symbol
                    && !t.blocks.iter().any(|b| decided.skipped.contains(b))
                    && decided.leaves_after.is_none_or(|l| t.place.line <= l)
            })
            .map(|t| t.id.clone())
            .collect();
        if let Some(index) = step
            && let Some(at) = self.steps.get_mut(index)
        {
            if self.order.len() <= index {
                self.order.resize(index + 1, Vec::new());
            }
            self.order[index].extend(
                guards
                    .iter()
                    .map(|g| self.folded_at.unwrap_or(g.place.line)),
            );
            at.guards.extend(guards);
            at.transitions.extend(transitions);
        }
        if starts_here {
            self.recording = true;
        }
        let calls: Vec<&Call> = self.index.calls.get(symbol).cloned().unwrap_or_default();
        for call in calls {
            if self.done {
                break;
            }
            if call.blocks.iter().any(|b| decided.skipped.contains(b))
                || decided.leaves_after.is_some_and(|l| call.place.line > l)
            {
                continue;
            }
            if dispatcher {
                let before = decided.first.is_some_and(|f| call.place.line < f);
                if self.every_request && decided.first.is_some_and(|f| call.place.line >= f) {
                    continue;
                }
                if !self.every_request && self.recording && before {
                    continue;
                }
            }
            // A call that builds an error answer, `error(404, ...)`, is an answer, not a step.
            if let Some(status) = call.arguments.iter().find_map(|a| match a {
                Argument::Number(n) => n.parse::<u16>().ok().filter(|s| (400..600).contains(s)),
                _ => None,
            }) {
                if self.recording {
                    self.answer(status);
                }
                continue;
            }
            self.follow(call, symbol, depth, step);
        }
        self.stack.pop();
        if starts_here {
            // The flow of an operation ends where its dispatcher returns.
            self.done = true;
        }
    }

    #[allow(clippy::too_many_lines)]
    fn follow(&mut self, call: &Call, symbol: &str, depth: usize, step: Option<usize>) {
        let from_module = self.index.module(symbol).to_owned();
        let gap = |kind: GapKind| Gap {
            kind,
            call: call.id.clone(),
            callee: call.callee.clone(),
            place: call.place.clone(),
        };
        if Index::hands_to_route(self.index.facts, &self.index.routers, call) {
            if self.every_request && self.recording {
                self.push(Step {
                    call: call.id.clone(),
                    kind: StepKind::Routes,
                    from: symbol.to_owned(),
                    to: call.callee.clone(),
                    from_module,
                    to_module: None,
                    depth: depth + 1,
                    guards: Vec::new(),
                    transitions: Vec::new(),
                    answers: Vec::new(),
                    place: call.place.clone(),
                });
            }
            return;
        }
        match &call.target {
            Target::Library(name) => {
                if name.starts_with("./") || name.starts_with("../") {
                    if self.recording {
                        self.gaps.push(gap(GapKind::OutsideCoverage));
                    }
                } else if let Some((kind, target)) = self.index.reaches.get(call.id.as_str())
                    && self.recording
                {
                    self.push(Step {
                        call: call.id.clone(),
                        kind: *kind,
                        from: symbol.to_owned(),
                        to: (*target).to_owned(),
                        from_module,
                        to_module: None,
                        depth: depth + 1,
                        guards: Vec::new(),
                        transitions: Vec::new(),
                        answers: Vec::new(),
                        place: call.place.clone(),
                    });
                }
            }
            Target::Unresolved => {
                if !self.recording {
                    return;
                }
                self.gaps.push(gap(GapKind::Unresolved));
            }
            Target::Symbol(id) => {
                let Some(callee) = self.index.facts.symbol(id) else {
                    return;
                };
                if callee.kind == SymbolKind::Class {
                    return;
                }
                if self.stack.iter().any(|s| s == id) {
                    if self.recording {
                        self.gaps.push(gap(GapKind::Cycle));
                    }
                    return;
                }
                let to_module = callee.module.clone();
                // A function written in place, and a helper of the same module that decides
                // nothing and handles no entry point, collapse into the step that entered.
                if self.index.quiet.contains(id) {
                    return;
                }
                let collapse = callee.kind == SymbolKind::Anonymous
                    || (step.is_some() && self.index.checks.contains(id))
                    || (to_module == from_module
                        && step.is_some()
                        && !self.index.dispatchers.contains(id)
                        && !self.index.handlers.contains(id));
                if collapse {
                    let outer = self.folded_at;
                    self.folded_at = outer.or(Some(call.place.line));
                    self.visit(id, depth, step, Some(call));
                    self.folded_at = outer;
                    return;
                }
                let starts =
                    !self.recording && !self.every_request && self.index.dispatchers.contains(id);
                if !self.recording && !starts {
                    self.visit(id, depth, None, Some(call));
                    return;
                }
                if depth + 1 > MOST_DEPTH || self.steps.len() >= MOST_STEPS {
                    self.gaps.push(gap(GapKind::Bound));
                    return;
                }
                let index = self.steps.len();
                self.push(Step {
                    call: call.id.clone(),
                    kind: StepKind::Call,
                    from: symbol.to_owned(),
                    to: id.clone(),
                    from_module,
                    to_module: Some(to_module),
                    depth: depth + 1,
                    guards: Vec::new(),
                    transitions: Vec::new(),
                    answers: Vec::new(),
                    place: call.place.clone(),
                });
                self.visit(id, depth + 1, Some(index), Some(call));
            }
        }
    }

    fn push(&mut self, step: Step) {
        if self.steps.len() < MOST_STEPS {
            self.steps.push(step);
        }
    }

    /// The answers of each step, from its guards, in the order of the steps.
    fn finish(&mut self) {
        // The guards of a step, in the order they run, the same line keeping the order met.
        for (index, lines) in self.order.iter().enumerate() {
            if let Some(step) = self.steps.get_mut(index)
                && lines.len() == step.guards.len()
            {
                let mut paired: Vec<(usize, FlowGuard)> =
                    lines.iter().copied().zip(step.guards.drain(..)).collect();
                paired.sort_by_key(|(line, _)| *line);
                step.guards = paired.into_iter().map(|(_, g)| g).collect();
            }
        }
        for index in 0..self.steps.len() {
            let mut answers = self.steps[index].answers.clone();
            for guard in &self.steps[index].guards {
                for status in self.outcome_answers(&guard.outcome) {
                    if !answers.contains(&status) {
                        answers.push(status);
                    }
                }
            }
            self.steps[index].answers = answers;
        }
    }
}

/// The name of a flow made into the part of an identifier: `capturePayment` gives
/// `capture-payment`.
fn slug(name: &str) -> String {
    crate::names::identifier(name).unwrap_or_else(|| "flow".to_owned())
}

/// Trace every flow of the facts.
#[must_use]
#[allow(clippy::too_many_lines)]
pub fn trace(facts: &Facts) -> Flows {
    let index = Index::new(facts);
    let mut flows = Vec::new();
    let mut unmatched = Vec::new();
    let mut taken: BTreeSet<String> = BTreeSet::new();
    let mut unique = |name: &str| {
        let base = format!("flow-{}", slug(name));
        let mut id = base.clone();
        let mut n = 2;
        while !taken.insert(id.clone()) {
            id = format!("{base}-{n}");
            n += 1;
        }
        id
    };
    let servers: Vec<&Entry> = facts
        .entries
        .iter()
        .filter(|e| e.method.is_none() && e.declared_by == DeclaredBy::Code && e.handler.is_some())
        .collect();
    let routes: Vec<&Entry> = facts
        .entries
        .iter()
        .filter(|e| e.method.is_some() && e.declared_by == DeclaredBy::Code && e.handler.is_some())
        .collect();
    let operations: Vec<&Entry> = facts
        .entries
        .iter()
        .filter(|e| e.declared_by == DeclaredBy::Description)
        .collect();

    // The shared path of every request, from each server.
    for server in &servers {
        let handler = server.handler.clone().unwrap_or_default();
        let mut walk = Walk::new(&index, None, true);
        walk.visit(&handler, 0, None, None);
        walk.finish();
        if walk.steps.is_empty() && walk.gaps.is_empty() {
            continue;
        }
        flows.push(Flow {
            id: unique("every-request"),
            name: "every-request".to_owned(),
            kind: FlowKind::EveryRequest,
            method: None,
            path: None,
            operation: None,
            matched: Match::Code,
            entries: vec![server.id.clone()],
            start: handler,
            steps: walk.steps,
            answers: walk.answers,
            gaps: walk.gaps,
        });
    }

    // Each route the code registers.
    let mut described: BTreeSet<&str> = BTreeSet::new();
    for route in &routes {
        let handler = route.handler.clone().unwrap_or_default();
        let operation = operations
            .iter()
            .find(|o| o.method == route.method && o.path == route.path);
        if let Some(operation) = operation {
            described.insert(operation.id.as_str());
        }
        let mut walk = Walk::new(&index, None, true);
        walk.every_request = false;
        walk.visit(&handler, 0, None, None);
        walk.finish();
        let name = operation
            .and_then(|o| o.name.clone())
            .unwrap_or_else(|| handler.rsplit('#').next().unwrap_or(&handler).to_owned());
        let mut entries = vec![route.id.clone()];
        entries.extend(operation.map(|o| o.id.clone()));
        flows.push(Flow {
            id: unique(&name),
            name,
            kind: FlowKind::Operation,
            method: route.method.clone(),
            path: route.path.clone(),
            operation: operation.and_then(|o| o.name.clone()),
            matched: Match::Code,
            entries,
            start: handler,
            steps: walk.steps,
            answers: walk.answers,
            gaps: walk.gaps,
        });
    }

    // Each operation of a description, through the branches of the code its method and
    // path decide.
    for operation in operations
        .iter()
        .filter(|o| !described.contains(o.id.as_str()))
    {
        let (Some(method), Some(path)) = (&operation.method, &operation.path) else {
            continue;
        };
        let mut traced = None;
        for server in &servers {
            let handler = server.handler.clone().unwrap_or_default();
            let mut walk = Walk::new(&index, Some(Request::new(method, path)), false);
            walk.visit(&handler, 0, None, None);
            walk.finish();
            if walk.decided && !walk.steps.is_empty() {
                traced = Some((server, handler, walk));
                break;
            }
        }
        if let Some((server, handler, walk)) = traced {
            let name = walk
                .case
                .clone()
                .or_else(|| operation.name.clone())
                .unwrap_or_else(|| format!("{method} {path}"));
            let start = walk.steps.first().map_or(handler, |s| s.from.clone());
            flows.push(Flow {
                id: unique(&name),
                name,
                kind: FlowKind::Operation,
                method: Some(method.clone()),
                path: Some(path.clone()),
                operation: operation.name.clone(),
                matched: Match::Matched,
                entries: vec![server.id.clone(), operation.id.clone()],
                start,
                steps: walk.steps,
                answers: walk.answers,
                gaps: walk.gaps,
            });
            continue;
        }
        // A function of the operation's name, joined by the name alone.
        let named = operation.name.as_ref().and_then(|name| {
            facts
                .symbols
                .iter()
                .find(|s| s.name == *name && s.kind == SymbolKind::Function)
        });
        if let Some(symbol) = named {
            let mut walk = Walk::new(&index, None, true);
            walk.every_request = false;
            walk.visit(&symbol.id, 0, None, None);
            walk.finish();
            let name = operation.name.clone().unwrap_or_default();
            flows.push(Flow {
                id: unique(&name),
                name,
                kind: FlowKind::Operation,
                method: Some(method.clone()),
                path: Some(path.clone()),
                operation: operation.name.clone(),
                matched: Match::Inferred,
                entries: vec![operation.id.clone()],
                start: symbol.id.clone(),
                steps: walk.steps,
                answers: walk.answers,
                gaps: walk.gaps,
            });
            continue;
        }
        unmatched.push(Unmatched {
            entry: operation.id.clone(),
            method: operation.method.clone(),
            path: operation.path.clone(),
            name: operation.name.clone(),
            place: operation.place.clone(),
        });
    }
    Flows {
        version: VERSION,
        flows,
        unmatched,
    }
}
