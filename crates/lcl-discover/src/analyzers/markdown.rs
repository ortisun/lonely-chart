//! The analyzer of the documents in Markdown: a heading that names a component is a page that
//! documents it (design 29, Decision 2). A heading names a component when its words, with a
//! leading `the`, `a` or `an` left out, are the words of the component's name:
//! `# The payment platform` names `payment-platform`.
//!
//! The words of a heading are compared with the names of the components and never kept: a
//! page is prose people wrote, and none of it enters a fact.

use super::{Analyzer, Budget};
use crate::facts::{Documented, Facts, Place};
use crate::sweep::{self, Kind};
use crate::typescript::Unread;

/// The name of this analyzer in the inventory.
pub const NAME: &str = "markdown";

/// The analyzer of `.md` files.
#[derive(Debug, Clone, Default)]
pub struct Markdown {
    /// Each heading read: its words in lowercase, letters and digits only, and its place.
    headings: Vec<(String, Place)>,
}

/// The letters and digits of a text, in lowercase, each run of others one space.
fn words(text: &str) -> String {
    text.chars()
        .map(|c| {
            if c.is_alphanumeric() {
                c.to_ascii_lowercase()
            } else {
                ' '
            }
        })
        .collect::<String>()
        .split_whitespace()
        .collect::<Vec<_>>()
        .join(" ")
}

impl Analyzer for Markdown {
    fn name(&self) -> &'static str {
        NAME
    }

    fn claims(&self, file: &sweep::File) -> bool {
        file.kind == Kind::Document
            && std::path::Path::new(&file.path)
                .extension()
                .is_some_and(|e| e.eq_ignore_ascii_case("md"))
    }

    fn read(
        &mut self,
        file: &sweep::File,
        text: &str,
        _facts: &mut Facts,
        _budget: &mut Budget,
    ) -> Result<(), Unread> {
        let mut fenced = false;
        for (index, line) in text.lines().enumerate() {
            if line.trim_start().starts_with("```") {
                fenced = !fenced;
                continue;
            }
            if fenced || !line.starts_with('#') {
                continue;
            }
            let heading = words(line.trim_start_matches('#'));
            let heading = ["the ", "a ", "an "]
                .iter()
                .find_map(|article| heading.strip_prefix(article))
                .map_or_else(|| heading.clone(), str::to_owned);
            if !heading.is_empty() && self.headings.len() < 100_000 {
                self.headings.push((
                    heading,
                    Place {
                        path: file.path.clone(),
                        line: index + 1,
                        end: index + 1,
                    },
                ));
            }
        }
        Ok(())
    }

    fn link(&mut self, facts: &mut Facts) {
        for component in &facts.components {
            let name = words(&component.name);
            if name.is_empty() {
                continue;
            }
            for (heading, place) in &self.headings {
                if *heading == name {
                    facts.documented.push(Documented {
                        component: component.id.clone(),
                        analyzer: NAME,
                        place: place.clone(),
                    });
                }
            }
        }
    }
}
