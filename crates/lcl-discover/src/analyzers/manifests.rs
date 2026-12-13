//! The analyzer of the manifests of a build: each one a component, named as its manifest
//! names it, holding the folder of the manifest, with the packages it depends on (design 29,
//! Decision 2).
//!
//! The manifests of TOML and of Go are read line by line for the few keys discovery needs,
//! so no parser of those formats is a dependency; a key written another way is not read.
//!
//! ```
//! use lcl_discover::analyzers::manifests::toml_name;
//! assert_eq!(toml_name("[package]\nname = \"lcl\"\n", "package"), Some("lcl".to_owned()));
//! ```

use super::{Analyzer, Budget, line_of};
use crate::facts::{Component, ComponentKind, Facts, From, Place, token};
use crate::sweep::{self, Kind};
use crate::typescript::Unread;

/// The name of this analyzer in the inventory.
pub const NAME: &str = "manifests";

/// The analyzer of `package.json`, `Cargo.toml`, `pyproject.toml` and `go.mod`.
#[derive(Debug, Clone, Copy, Default)]
pub struct Manifests;

impl Analyzer for Manifests {
    fn name(&self) -> &'static str {
        NAME
    }

    fn claims(&self, file: &sweep::File) -> bool {
        let name = file.path.rsplit('/').next().unwrap_or(&file.path);
        file.kind == Kind::Manifest
            && matches!(
                name,
                "package.json" | "Cargo.toml" | "pyproject.toml" | "go.mod"
            )
    }

    fn read(
        &mut self,
        file: &sweep::File,
        text: &str,
        facts: &mut Facts,
        _budget: &mut Budget,
    ) -> Result<(), Unread> {
        let name_of_file = file.path.rsplit('/').next().unwrap_or(&file.path);
        let folder = file
            .path
            .rsplit_once('/')
            .map_or_else(|| ".".to_owned(), |(folder, _)| folder.to_owned());
        let (name, kind, dependencies, needle) = match name_of_file {
            "package.json" => {
                let value: serde_json::Value =
                    serde_json::from_str(text).map_err(|_| Unread::NoTree)?;
                let name = value
                    .get("name")
                    .and_then(serde_json::Value::as_str)
                    .map(str::to_owned);
                let runs = value.get("bin").is_some()
                    || value.get("scripts").and_then(|s| s.get("start")).is_some();
                let dependencies = value
                    .get("dependencies")
                    .and_then(serde_json::Value::as_object)
                    .map(|d| d.keys().filter_map(|k| token(k)).collect())
                    .unwrap_or_default();
                let kind = if runs {
                    ComponentKind::Service
                } else {
                    ComponentKind::Library
                };
                (name, kind, dependencies, "\"name\"")
            }
            "Cargo.toml" => {
                let runs = text.contains("[[bin]]") || text.contains("[package.metadata.bin]");
                (
                    toml_name(text, "package"),
                    if runs {
                        ComponentKind::Service
                    } else {
                        ComponentKind::Library
                    },
                    toml_keys(text, "dependencies"),
                    "name",
                )
            }
            "pyproject.toml" => (
                toml_name(text, "project").or_else(|| toml_name(text, "tool.poetry")),
                ComponentKind::Library,
                Vec::new(),
                "name",
            ),
            "go.mod" => (
                text.lines().find_map(|l| {
                    l.trim()
                        .strip_prefix("module ")
                        .map(|m| m.trim().to_owned())
                }),
                ComponentKind::Library,
                text.lines()
                    .filter_map(|l| {
                        let l = l.trim().trim_start_matches("require ").trim();
                        let first = l.split_whitespace().next()?;
                        (first.contains('.') && first.contains('/')).then(|| first.to_owned())
                    })
                    .filter_map(|d| token(&d))
                    .collect(),
                "module",
            ),
            _ => return Ok(()),
        };
        let Some(name) = name.and_then(|n| token(&n)) else {
            return Ok(());
        };
        let at = line_of(text, needle);
        facts.components.push(Component {
            id: format!("component:{folder}"),
            name,
            kind,
            from: From::Manifest,
            folder,
            dependencies,
            analyzer: NAME,
            place: Place {
                path: file.path.clone(),
                line: at,
                end: at,
            },
        });
        Ok(())
    }

    fn link(&mut self, _facts: &mut Facts) {}
}

/// The string value of `name` in a table of TOML.
#[must_use]
pub fn toml_name(text: &str, table: &str) -> Option<String> {
    let mut inside = false;
    for line in text.lines() {
        let line = line.trim();
        if line.starts_with('[') {
            inside = line == format!("[{table}]");
            continue;
        }
        if inside
            && let Some((key, value)) = line.split_once('=')
            && key.trim() == "name"
        {
            return Some(value.trim().trim_matches('"').trim_matches('\'').to_owned());
        }
    }
    None
}

/// The keys of a table of TOML.
fn toml_keys(text: &str, table: &str) -> Vec<String> {
    let mut inside = false;
    let mut out = Vec::new();
    for line in text.lines() {
        let line = line.trim();
        if line.starts_with('[') {
            inside = line == format!("[{table}]");
            continue;
        }
        if inside
            && let Some((key, _)) = line.split_once('=')
            && let Some(key) = token(key.trim())
        {
            out.push(key);
        }
    }
    out
}
