//! The analyzer of `OpenAPI` descriptions in JSON: each operation an entry point declared by
//! the description, which the tracer matches to an entry point of the code by its method and
//! path (design 29, Decision 3).

use super::{Analyzer, Budget, line_of};
use crate::facts::{DeclaredBy, Entry, EntryKind, Facts, Place, token};
use crate::sweep::{self, Kind};
use crate::typescript::Unread;

/// The name of this analyzer in the inventory.
pub const NAME: &str = "openapi";

/// The methods of an operation of `OpenAPI`.
const METHODS: &[&str] = &[
    "get", "put", "post", "delete", "options", "head", "patch", "trace",
];

/// The analyzer of `openapi.json` and `swagger.json`.
#[derive(Debug, Clone, Copy, Default)]
pub struct OpenApi;

impl Analyzer for OpenApi {
    fn name(&self) -> &'static str {
        NAME
    }

    fn claims(&self, file: &sweep::File) -> bool {
        let name = file.path.rsplit('/').next().unwrap_or(&file.path);
        file.kind == Kind::Interface
            && matches!(
                name.to_ascii_lowercase().as_str(),
                "openapi.json" | "swagger.json"
            )
    }

    fn read(
        &mut self,
        file: &sweep::File,
        text: &str,
        facts: &mut Facts,
        _budget: &mut Budget,
    ) -> Result<(), Unread> {
        let value: serde_json::Value = serde_json::from_str(text).map_err(|_| Unread::NoTree)?;
        let Some(paths) = value.get("paths").and_then(serde_json::Value::as_object) else {
            return Ok(());
        };
        for (route, item) in paths {
            let Some(item) = item.as_object() else {
                continue;
            };
            if token(route).is_none() || !route.starts_with('/') {
                continue;
            }
            let at = line_of(text, &format!("\"{route}\""));
            for (method, operation) in item {
                if !METHODS.contains(&method.as_str()) {
                    continue;
                }
                let name = operation
                    .get("operationId")
                    .and_then(serde_json::Value::as_str)
                    .and_then(token);
                facts.entries.push(Entry {
                    id: format!("{}#{} {route}", file.path, method.to_ascii_uppercase()),
                    kind: EntryKind::Http,
                    method: Some(method.to_ascii_uppercase()),
                    path: Some(route.clone()),
                    name,
                    handler: None,
                    declared_by: DeclaredBy::Description,
                    analyzer: NAME,
                    place: Place {
                        path: file.path.clone(),
                        line: at,
                        end: at,
                    },
                });
            }
        }
        Ok(())
    }

    fn link(&mut self, _facts: &mut Facts) {}
}
