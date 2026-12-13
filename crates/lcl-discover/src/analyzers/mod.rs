//! The analyzers: plugins of discovery that read the files the sweep listed and turn them
//! into facts, behind one contract (design 29, Decision 2 and Contract 3).
//!
//! An analyzer claims files by their path and kind, reads each one into facts with the names
//! it could not resolve, then links the names of all the files it read. The analyzers are
//! compiled in, never loaded at run time: a repository is untrusted, and so would be the
//! author of an analyzer it brought. Each file is read by the first analyzer that claims
//! it, and the inventory names that analyzer, or the reason none read the file.
//!
//! ```
//! use lcl_discover::analyzers::{all, Analyzer};
//! let names: Vec<&str> = all().iter().map(|a| a.name()).collect();
//! assert_eq!(names, ["typescript", "openapi", "manifests", "markdown"]);
//! ```

pub mod manifests;
pub mod markdown;
pub mod openapi;
pub mod typescript;

use std::collections::BTreeMap;
use std::time::Duration;

use crate::facts::Facts;
use crate::sweep::{self, Inventory, Reason};
use crate::typescript::Unread;

/// What an analyzer may still spend. Every budget counts things, never time, so whether a
/// file is read never depends on the machine; the time of a parse refuses the whole run.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Budget {
    /// The nodes of syntax trees left to read.
    pub nodes: usize,
    /// The most time one file is parsed.
    pub parse_time: Duration,
}

impl Budget {
    /// Take `count` nodes, or say there are not so many left.
    pub fn take_nodes(&mut self, count: usize) -> bool {
        if count > self.nodes {
            return false;
        }
        self.nodes -= count;
        true
    }
}

/// A reader of one or more kinds of file, which turns the files it claims into facts.
pub trait Analyzer {
    /// The name the inventory writes in `read`, such as `typescript`.
    fn name(&self) -> &'static str;
    /// Whether this analyzer reads the file, from its path and its kind in the sweep.
    fn claims(&self, file: &sweep::File) -> bool;
    /// Read one file and add its facts, with the names it could not resolve, within the
    /// budget.
    ///
    /// # Errors
    ///
    /// [`Unread`] when the file cannot be read: past the budget, with no tree, or slower
    /// than the time allowed, which refuses the run.
    fn read(
        &mut self,
        file: &sweep::File,
        text: &str,
        facts: &mut Facts,
        budget: &mut Budget,
    ) -> Result<(), Unread>;
    /// Resolve the names of all the files it read.
    fn link(&mut self, facts: &mut Facts);
}

/// Every analyzer of discovery, in the order they claim files.
#[must_use]
pub fn all() -> Vec<Box<dyn Analyzer>> {
    vec![
        Box::new(typescript::TypeScript::default()),
        Box::new(openapi::OpenApi),
        Box::new(manifests::Manifests),
        Box::new(markdown::Markdown::default()),
    ]
}

/// What running the analyzers gives.
#[derive(Debug, Default)]
pub struct Analyzed {
    /// The facts of the repository.
    pub facts: Facts,
    /// The analyzer of TypeScript, which keeps the legacy reading of its files.
    pub typescript: typescript::TypeScript,
}

/// Run every analyzer over the texts the sweep gave, mark the inventory, link the names, and
/// give each module its component.
///
/// # Errors
///
/// [`Unread::TooSlow`] with the path of the file, when one file took longer to parse than
/// the budget allows: the run is refused, so the output never depends on the machine.
pub fn run(
    texts: &BTreeMap<String, String>,
    inventory: &mut Inventory,
    budget: &mut Budget,
) -> Result<Analyzed, (String, Unread)> {
    let mut facts = Facts {
        version: crate::facts::VERSION,
        repository: inventory.repository.clone(),
        revision: inventory.revision.clone(),
        ..Facts::default()
    };
    let mut ts = typescript::TypeScript::default();
    let mut others: Vec<Box<dyn Analyzer>> = vec![
        Box::new(openapi::OpenApi),
        Box::new(manifests::Manifests),
        Box::new(markdown::Markdown::default()),
    ];
    let files: Vec<sweep::File> = inventory
        .files
        .iter()
        .filter(|file| file.reason.is_none())
        .cloned()
        .collect();
    for file in &files {
        let Some(text) = texts.get(&file.path) else {
            continue;
        };
        let analyzer: Option<&mut dyn Analyzer> = if ts.claims(file) {
            Some(&mut ts)
        } else {
            others
                .iter_mut()
                .find(|a| a.claims(file))
                .map(|a| &mut **a as &mut dyn Analyzer)
        };
        let Some(analyzer) = analyzer else {
            continue;
        };
        let name = analyzer.name();
        match analyzer.read(file, text, &mut facts, budget) {
            Ok(()) => inventory.mark_read(&file.path, name),
            Err(Unread::TooSlow) => return Err((file.path.clone(), Unread::TooSlow)),
            Err(Unread::Budget) => inventory.mark_unread(&file.path, Reason::Budget),
            Err(Unread::NoTree) => inventory.mark_unread(&file.path, Reason::Unreadable),
        }
    }
    ts.link(&mut facts);
    for analyzer in &mut others {
        analyzer.link(&mut facts);
    }
    fix_from(&mut facts);
    // Each module belongs to the component whose folder holds it most closely.
    let components: Vec<(String, String)> = facts
        .components
        .iter()
        .map(|c| (c.folder.clone(), c.id.clone()))
        .collect();
    for module in &mut facts.modules {
        module.component = components
            .iter()
            .filter(|(folder, _)| folder == "." || module.path.starts_with(&format!("{folder}/")))
            .max_by_key(|(folder, _)| if folder == "." { 0 } else { folder.len() + 1 })
            .map(|(_, id)| id.clone());
    }
    facts.sort();
    Ok(Analyzed {
        facts,
        typescript: ts,
    })
}

/// Give each transition the value its field must hold before, when a guard of its function
/// fixes it: a guard that ends in an error unless `<record>.<field>` equals a literal, in
/// the function itself, or in a function it calls with the literal in the place of the
/// parameter the guard compares with. This reads facts alone, so it holds for every
/// language.
fn fix_from(facts: &mut Facts) {
    use crate::facts::{Argument, Outcome, Target};
    let required = |within: &str, field: &str| -> Option<String> {
        let suffix = format!(".{field}");
        let guards = |symbol: &str| -> Vec<&crate::facts::Guard> {
            facts
                .guards
                .iter()
                .filter(|g| {
                    g.within == symbol
                        && matches!(g.outcome, Outcome::Error { .. })
                        && g.compares.as_ref().is_some_and(|c| {
                            c.left.ends_with(&suffix) && matches!(c.operator.as_str(), "!==" | "!=")
                        })
                })
                .collect()
        };
        for guard in guards(within) {
            if let Some(Argument::Text(value)) = guard.compares.as_ref().map(|c| &c.right) {
                return Some(value.clone());
            }
        }
        for call in facts.calls.iter().filter(|c| c.within == within) {
            let Target::Symbol(callee) = &call.target else {
                continue;
            };
            let Some(symbol) = facts.symbol(callee) else {
                continue;
            };
            for guard in guards(callee) {
                let Some(Argument::Name(parameter)) = guard.compares.as_ref().map(|c| &c.right)
                else {
                    continue;
                };
                let Some(index) = symbol.parameters.iter().position(|p| p.name == *parameter)
                else {
                    continue;
                };
                if let Some(Argument::Text(value)) = call.arguments.get(index) {
                    return Some(value.clone());
                }
            }
        }
        None
    };
    let found: Vec<Option<String>> = facts
        .transitions
        .iter()
        .map(|t| required(&t.within, &t.field))
        .collect();
    for (transition, from) in facts.transitions.iter_mut().zip(found) {
        transition.from = from;
    }
}

/// The line of the first occurrence of `needle` in `text`, from 1, or 1.
#[must_use]
pub fn line_of(text: &str, needle: &str) -> usize {
    text.find(needle)
        .map_or(1, |at| text[..at].matches('\n').count() + 1)
}
